import type { SkillGroup } from './types'

export const frontendSkills: SkillGroup[] = [
  { key: 'core', label: 'Core', items: ['HTML', 'CSS'] },
  { key: 'language', label: 'Language', items: ['JavaScript', 'TypeScript'] },
  { key: 'build', label: 'Build', items: ['webpack', 'gulp', 'vite'] },
  { key: 'frameworks', label: 'Frameworks', items: ['Vue', 'React'] },
  { key: 'state', label: 'State', items: ['Vuex', 'Pinia'] },
]

export const backendSkills: SkillGroup[] = [
  { key: 'runtime', label: 'Runtime', items: ['PHP', 'Node.js'] },
  { key: 'frameworks', label: 'Frameworks', items: ['Laravel', 'Express'] },
  { key: 'database', label: 'Database', items: ['SQL'] },
  { key: 'orm', label: 'ORM', items: ['Sequelize'] },
]
