export type Locale = 'en' | 'ru'

export interface LocalizedString {
  en: string
  ru: string
}

export interface AboutContent {
  role: LocalizedString
  does: LocalizedString
  experience: LocalizedString
  stack: LocalizedString
  likes: LocalizedString
}

export interface SkillGroup {
  key: string
  label: string
  items: string[]
}

export interface Project {
  hash: string
  name: string
  branch: 'work' | 'personal'
  role: LocalizedString
  stack: string[]
  demo: string | null
  code: string | null
  description: LocalizedString
  images: string[]
}

export interface ContactsContent {
  email: string
  github: string
  habr: string
}
