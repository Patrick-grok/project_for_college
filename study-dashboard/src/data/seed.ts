import type { Semester, Subject } from './types'

export const SEED_SEMESTER: Pick<Semester, 'name' | 'startDate' | 'endDate'> = {
  name: 'Осенний семестр 2026-27',
  startDate: '2026-09-01',
  endDate: '2027-01-31',
}

export const SEED_SUBJECTS: Array<Pick<Subject, 'name' | 'teachers'>> = [
  { name: 'DevOps', teachers: ['Агарзаев Короглу Ибрагимович'] },
  { name: 'Алгоритмы и структуры данных', teachers: ['Магомедова Рабия Магомедовна'] },
  {
    name: 'Английский язык, уровень A2-B1',
    teachers: ['Магомедова Тамила Магомедовна', 'Булатова Зухра Алескендеровна'],
  },
  { name: 'Проектная деятельность (курсовые проекты)', teachers: [] },
  { name: 'Разработка веб-приложений (React)', teachers: ['Салихов Динямудин Насирович'] },
  {
    name: 'Разработка на Node.js с использованием фреймворков',
    teachers: ['Гарунов Зайнулабид Омариевич'],
  },
  { name: 'Разработка на языке Python для React', teachers: ['Гарунов Зайнулабид Омариевич'] },
  { name: 'Тестирование. Проектирование тестов', teachers: ['Чанаканова Джамиля Чанакановна'] },
  { name: 'Учебная практика Front', teachers: ['Салихов Динямудин Насирович'] },
  { name: 'Физическая культура', teachers: ['Рамазанов Магомедсаид Расулович'] },
]
