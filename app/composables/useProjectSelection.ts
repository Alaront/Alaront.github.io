import { projects } from '~/content'
import type { Project } from '~/content/types'

export function useProjectSelection() {
  const selectedIndex = useState<number>('selected-project-index', () => 0)
  const { locale, t } = useI18n()

  const selected = computed<Project>(
    () => projects[selectedIndex.value] ?? projects[0]!,
  )

  const select = (index: number) => {
    selectedIndex.value = Math.max(0, Math.min(projects.length - 1, index))
  }

  const next = () => select(selectedIndex.value + 1)
  const previous = () => select(selectedIndex.value - 1)

  const description = (project: Project) => {
    const code = locale.value === 'ru' ? 'ru' : 'en'
    return project.description[code] === 'OWNER-TODO'
      ? t('projects.descriptionTodo')
      : project.description[code]
  }

  return {
    projects,
    selectedIndex,
    selected,
    select,
    next,
    previous,
    description,
  }
}
