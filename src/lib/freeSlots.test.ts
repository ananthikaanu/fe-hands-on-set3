import { findFreeSlots } from './freeSlots'

const t = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
const slot = (start: string, end: string) => ({ start: t(start), end: t(end) })

describe('findFreeSlots', () => {
  it('returns the whole working day when nobody is busy', () => {
    expect(findFreeSlots([], 30)).toEqual([slot('09:00', '18:00')])
  })

  it('returns nothing when the day is fully booked', () => {
    expect(findFreeSlots([slot('08:00', '12:00'), slot('11:00', '19:00')], 15)).toEqual([])
  })

  it('handles one booking inside another', () => {
    expect(findFreeSlots([slot('10:00', '12:00'), slot('10:30', '11:00')], 30)).toEqual([
      slot('09:00', '10:00'),
      slot('12:00', '18:00'),
    ])
  })

  it('handles unsorted bookings', () => {
    expect(findFreeSlots([slot('15:00', '16:00'), slot('09:00', '10:00')], 60)).toEqual([
      slot('10:00', '15:00'),
      slot('16:00', '18:00'),
    ])
  })

  it('keeps a gap of exactly the duration and drops shorter ones', () => {
    expect(
      findFreeSlots([slot('09:30', '10:00'), slot('10:29', '17:30')], 30),
    ).toEqual([slot('09:00', '09:30'), slot('17:30', '18:00')])
  })

  it('matches the acceptance example', () => {
    const busy = [
      slot('10:00', '11:00'),
      slot('09:30', '10:30'),
      slot('13:00', '14:00'),
      slot('13:15', '13:45'),
    ]
    expect(findFreeSlots(busy, 30)).toEqual([
      slot('09:00', '09:30'),
      slot('11:00', '13:00'),
      slot('14:00', '18:00'),
    ])
  })

  it('stays fast for 30 people with 20 bookings each', () => {
    const busy = Array.from({ length: 600 }, (_, i) => ({
      start: 540 + ((i * 37) % 500),
      end: 540 + ((i * 37) % 500) + 5,
    }))
    const started = performance.now()
    findFreeSlots(busy, 1)
    expect(performance.now() - started).toBeLessThan(50)
  })
})
