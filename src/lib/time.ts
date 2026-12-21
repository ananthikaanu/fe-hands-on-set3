import { addMinutes, format, parse } from 'date-fns'

export type TimeRange = { start: string; end: string }

export const DAY_START = '09:00'
export const DAY_END = '18:00'
export const SLOT_MINUTES = 15
export const MAX_BOOKING_MINUTES = 240

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function fromMinutes(total: number): string {
  return format(addMinutes(parse('00:00', 'HH:mm', new Date(0)), total), 'HH:mm')
}

export function overlaps(a: TimeRange, b: TimeRange): boolean {
  return toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end)
}

export function findOverlap<T extends TimeRange>(range: TimeRange, existing: T[]): T | undefined {
  return existing.find((item) => overlaps(range, item))
}

export function slotOptions(): string[] {
  const options: string[] = []
  for (let m = toMinutes(DAY_START); m <= toMinutes(DAY_END); m += SLOT_MINUTES) {
    options.push(fromMinutes(m))
  }
  return options
}
