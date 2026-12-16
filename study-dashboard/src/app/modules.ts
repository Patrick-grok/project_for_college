import type { ModuleDefinition } from '@/core/module'
import { registerModules } from '@/core/registry'
import { dashboardModule } from '@/modules/dashboard'
import { settingsModule } from '@/modules/settings'
import { subjectsModule } from '@/modules/subjects'
import { deadlinesModule } from '@/modules/deadlines'
import { notesModule } from '@/modules/notes'

export const modules: ModuleDefinition[] = [
  dashboardModule,
  subjectsModule,
  deadlinesModule,
  notesModule,
  settingsModule,
]

registerModules(modules)
