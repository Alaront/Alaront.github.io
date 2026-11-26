import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createJiti } from 'jiti'

const root = process.cwd()
const output = resolve(root, '.output/public')
const siteUrl = (
  process.env.NUXT_PUBLIC_SITE_URL || 'https://alaront.github.io'
).replace(/\/+$/, '')
const env = process.env.NUXT_PUBLIC_ENV || 'production'
const strict = process.env.CHECK_SEO_STRICT === '1'

const errors = []
const check = (condition, message) => {
  if (!condition) errors.push(message)
}

const readJson = (path) =>
  JSON.parse(readFileSync(resolve(root, path), 'utf8'))
const readOutput = (path) => {
  const file = resolve(output, path)
  if (!existsSync(file)) {
    errors.push(`Missing generated file: ${path}`)
    return ''
  }
  return readFileSync(file, 'utf8')
}

const jiti = createJiti(import.meta.url)
const { about, backendSkills, contacts, frontendSkills, projects } =
  await jiti.import('../app/content/index.ts')

const locales = {
  en: readJson('i18n/locales/en.json'),
  ru: readJson('i18n/locales/ru.json'),
}

const normalizeMessage = (value) => value.replaceAll("{'|'}", '|')

const pageUrl = (code) => `${siteUrl}${code === 'ru' ? '/ru/' : '/'}`

const contentStrings = (code) => {
  const values = [
    ...Object.values(about).map((value) => value[code]),
    ...frontendSkills.flatMap((group) => [group.label, ...group.items]),
    ...backendSkills.flatMap((group) => [group.label, ...group.items]),
    ...projects.flatMap((project) => [
      project.name,
      project.hash,
      project.role[code],
      ...project.stack,
      ...(project.demo ? [project.demo] : []),
      ...(project.code ? [project.code] : []),
      ...(project.description[code] === 'OWNER-TODO'
        ? []
        : [project.description[code]]),
    ]),
    contacts.email,
    contacts.github,
    contacts.habr,
  ]

  return values.filter((value) => typeof value === 'string' && value.length > 0)
}

const titlePattern = /<title>([^<]*)<\/title>/
const descriptionPattern =
  /<meta name="description" content="([^"]*)"\/?>/
const canonicalPattern =
  /<link rel="canonical" href="([^"]+)"/
const alternatePattern =
  /<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g
const ldJsonPattern =
  /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g

const titles = new Set()
const descriptions = new Set()

for (const code of ['en', 'ru']) {
  const html = readOutput(code === 'ru' ? 'ru/index.html' : 'index.html')
  const messages = locales[code]
  const prefix = `[${code}]`

  check(
    new RegExp(`<html[^>]*lang="${code}"`).test(html),
    `${prefix} <html lang="${code}"> is missing`,
  )

  const h1Count = (html.match(/<h1\b/g) || []).length
  check(h1Count === 1, `${prefix} expected exactly one <h1>, got ${h1Count}`)

  const title = html.match(titlePattern)?.[1] || ''
  check(
    title === normalizeMessage(messages.meta.title),
    `${prefix} title does not match i18n meta.title`,
  )
  titles.add(title)

  const description = html.match(descriptionPattern)?.[1] || ''
  check(
    description === messages.meta.description,
    `${prefix} description does not match i18n meta.description`,
  )
  descriptions.add(description)

  const canonical = html.match(canonicalPattern)?.[1] || ''
  check(
    canonical === pageUrl(code),
    `${prefix} canonical should be ${pageUrl(code)}, got ${canonical || 'none'}`,
  )

  const alternates = {}
  for (const match of html.matchAll(alternatePattern)) {
    alternates[match[1]] = match[2]
  }
  check(
    alternates.en === `${siteUrl}/`,
    `${prefix} hreflang en should point to ${siteUrl}/`,
  )
  check(
    alternates.ru === `${siteUrl}/ru/`,
    `${prefix} hreflang ru should point to ${siteUrl}/ru/`,
  )
  check(
    alternates['x-default'] === `${siteUrl}/`,
    `${prefix} hreflang x-default should point to ${siteUrl}/`,
  )

  check(
    html.includes(`content="${code === 'ru' ? 'ru_RU' : 'en_US'}"`),
    `${prefix} og:locale is missing`,
  )
  check(
    html.includes(`content="${pageUrl(code)}"`) ||
      html.includes(`content="${pageUrl(code).replace(/\/$/, '')}"`),
    `${prefix} og:url is missing`,
  )
  check(
    html.includes(`content="${siteUrl}/og-image.png"`),
    `${prefix} og:image is missing`,
  )

  const graphs = [...html.matchAll(ldJsonPattern)]
    .map((match) => {
      try {
        return JSON.parse(match[1])
      } catch (error) {
        errors.push(`${prefix} invalid JSON-LD: ${error.message}`)
        return null
      }
    })
    .filter(Boolean)

  const nodes = graphs.flatMap((graph) => graph['@graph'] || [graph])
  const person = nodes.find((node) => node['@type'] === 'Person')
  const website = nodes.find((node) => node['@type'] === 'WebSite')

  check(Boolean(person), `${prefix} JSON-LD Person is missing`)
  check(
    person?.name === messages.meta.personName,
    `${prefix} JSON-LD Person name is not localized`,
  )
  check(
    website?.inLanguage === code,
    `${prefix} JSON-LD WebSite inLanguage is not ${code}`,
  )

  for (const value of contentStrings(code)) {
    check(
      html.includes(value),
      `${prefix} content value is missing from SSR HTML: ${value}`,
    )
  }
}

check(titles.size === 2, 'English and Russian titles must be unique')
check(descriptions.size === 2, 'English and Russian descriptions must be unique')

const sitemap = readOutput('sitemap.xml')
check(
  sitemap.includes(`<loc>${siteUrl}/</loc>`),
  'sitemap.xml is missing the English URL',
)
check(
  sitemap.includes(`<loc>${siteUrl}/ru/</loc>`),
  'sitemap.xml is missing the Russian URL',
)
check(
  (sitemap.match(/hreflang="x-default"/g) || []).length >= 2,
  'sitemap.xml is missing x-default alternatives',
)

const robots = readOutput('robots.txt')
if (env === 'staging') {
  check(/Disallow:\s*\//.test(robots), 'staging robots.txt must disallow /')
} else {
  check(/Allow:\s*\//.test(robots), 'production robots.txt must allow /')
  check(
    /Sitemap:\s*\S*sitemap\.xml/.test(robots),
    'production robots.txt must reference sitemap.xml',
  )
}

check(existsSync(resolve(output, 'og-image.png')), 'og-image.png is missing')
check(existsSync(resolve(output, 'favicon.svg')), 'favicon.svg is missing')

if (strict) {
  const todoValues = [
    ...projects.flatMap((project) => [
      ...Object.values(project.description),
      ...project.images,
    ]),
    ...Object.values(about).flatMap((value) => Object.values(value)),
  ]
  check(
    !todoValues.some((value) => value.includes('OWNER-TODO')),
    'OWNER-TODO placeholders remain in production content',
  )
  check(
    !readOutput('index.html').includes('Description coming soon') &&
      !readOutput('ru/index.html').includes('Описание скоро появится'),
    'Placeholder project descriptions remain in production HTML',
  )
}

if (errors.length > 0) {
  console.error(`SEO check failed with ${errors.length} error(s):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log('SEO check passed for en and ru pages.')
