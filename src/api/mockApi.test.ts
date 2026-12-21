import { format } from 'date-fns'
import { bookForGroup, configureMockApi, getBookingsForPeople, getPeople, seedBusyPeople } from './mockApi'

const date = '2030-01-15'

beforeEach(() => configureMockApi({ delay: false, failureRate: 0, conflictRate: 0 }))

test('returns every booking for the requested people, including overlapping ones', async () => {
  const today = format(new Date(), 'yyyy-MM-dd')
  const bookings = await getBookingsForPeople(['ben@example.com'], today)
  expect(bookings.map((b) => `${b.start}-${b.end}`)).toEqual(
    expect.arrayContaining(['10:00-11:00', '13:00-14:00', '13:15-13:45']),
  )
})

test('can generate 30 people with 20 bookings each', async () => {
  seedBusyPeople(date, 30, 20)
  const emails = Array.from({ length: 30 }, (_, i) => `person${i + 1}@example.com`)
  expect(await getBookingsForPeople(emails, date)).toHaveLength(600)
  expect((await getPeople()).length).toBeGreaterThanOrEqual(30)
})

test('books the smallest room that fits and reports conflicts', async () => {
  const attendees = ['ana@example.com', 'ben@example.com', 'cara@example.com', 'dev@example.com', 'eli@example.com']
  const booked = await bookForGroup({ date: '2030-02-01', start: '09:00', end: '09:30', attendees })
  expect(booked.roomName).toBe('Boardroom')
  await expect(
    bookForGroup({ date: '2030-02-01', start: '09:15', end: '09:45', attendees: ['ana@example.com'] }),
  ).rejects.toThrow(/Conflict/)
})

test('sometimes returns a conflict', async () => {
  configureMockApi({ delay: false, failureRate: 0, conflictRate: 1 })
  await expect(
    bookForGroup({ date: '2030-03-01', start: '09:00', end: '09:30', attendees: ['fay@example.com'] }),
  ).rejects.toThrow(/Conflict/)
})
