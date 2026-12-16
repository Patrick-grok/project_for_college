import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'
import type { ISODate } from '@/data/types'

export function todayISO(): ISODate {
  return format(new Date(), 'yyyy-MM-dd')
}

export function daysUntil(date: ISODate, today: ISODate = todayISO()): number {
  return differenceInCalendarDays(parseISO(date), parseISO(today))
}

export function formatDate(date: string, pattern = 'd MMMM yyyy'): string {
  return format(parseISO(date), pattern, { locale: ru })
}

export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last === 1) return forms[0]
  if (last >= 2 && last <= 4) return forms[1]
  return forms[2]
}

export function relativeDays(days: number): string {
  if (days === 0) return 'сегодня'
  if (days === 1) return 'завтра'
  if (days === -1) return 'вчера'
  const word = plural(Math.abs(days), ['день', 'дня', 'дней'])
  return days > 0 ? `через ${Math.abs(days)} ${word}` : `${Math.abs(days)} ${word} назад`
}
