export type Interval = { start: number; end: number }

export const DAY_START = 9 * 60
export const DAY_END = 18 * 60

export function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start)
  const merged: Interval[] = []
  for (const current of sorted) {
    const last = merged[merged.length - 1]
    if (last && current.start <= last.end) {
      last.end = Math.max(last.end, current.end)
    } else {
      merged.push({ ...current })
    }
  }
  return merged
}

export function findFreeSlots(
  busy: Interval[],
  duration: number,
  dayStart = DAY_START,
  dayEnd = DAY_END,
): Interval[] {
  const clipped = busy
    .map((b) => ({ start: Math.max(b.start, dayStart), end: Math.min(b.end, dayEnd) }))
    .filter((b) => b.start < b.end)
  const free: Interval[] = []
  let cursor = dayStart
  for (const block of mergeIntervals(clipped)) {
    if (block.start - cursor >= duration) free.push({ start: cursor, end: block.start })
    cursor = Math.max(cursor, block.end)
  }
  if (dayEnd - cursor >= duration) free.push({ start: cursor, end: dayEnd })
  return free
}

