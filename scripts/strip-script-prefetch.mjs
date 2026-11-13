import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = '.output/public'
const files = await readdir(root, { recursive: true })
let removed = 0

for (const file of files) {
  if (!file.endsWith('.html')) continue
  const path = join(root, file)
  const html = await readFile(path, 'utf8')
  const next = html.replace(
    /<link rel="prefetch" as="script"[^>]*>\s*/g,
    () => {
      removed++
      return ''
    },
  )
  if (next !== html) await writeFile(path, next)
}

console.log(`Removed ${removed} script prefetch hints`)
