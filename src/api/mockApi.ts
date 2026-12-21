import { format } from 'date-fns'
import { fromMinutes, overlaps, toMinutes } from '../lib/time'

export type Room = { id: string; name: string; capacity: number }

export type Booking = {
  id: string
  roomId: string
  title: string
  date: string
  start: string
  end: string
  attendees: string[]
}

export type NewBooking = Omit<Booking, 'id'>

const settings = { delay: true, failureRate: 0.1, conflictRate: 0.2 }

export function configureMockApi(options: Partial<typeof settings>) {
  Object.assign(settings, options)
}

const rooms: Room[] = [
  { id: 'r1', name: 'Huddle', capacity: 4 },
  { id: 'r2', name: 'Boardroom', capacity: 10 },
  { id: 'r3', name: 'Auditorium', capacity: 40 },
]

const today = format(new Date(), 'yyyy-MM-dd')

let bookings: Booking[] = [
  { id: 'b1', roomId: 'r1', title: 'Standup', date: today, start: '10:00', end: '11:00', attendees: ['ana@example.com', 'ben@example.com'] },
  { id: 'b2', roomId: 'r1', title: 'Design review', date: today, start: '14:00', end: '15:30', attendees: ['cara@example.com'] },
  { id: 'b3', roomId: 'r2', title: 'Planning', date: today, start: '09:30', end: '11:00', attendees: ['ana@example.com', 'dev@example.com'] },
]

let nextId = 100

function wait() {
  if (!settings.delay) return Promise.resolve()
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 500))
}

export async function getRooms(): Promise<Room[]> {
  await wait()
  return [...rooms]
}

export async function getBookings(roomId: string, date: string): Promise<Booking[]> {
  await wait()
  return bookings
    .filter((b) => b.roomId === roomId && b.date === date)
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
}

export async function createBooking(input: NewBooking): Promise<Booking> {
  await wait()
  if (Math.random() < settings.failureRate) {
    throw new Error('The booking service is unavailable, please try again')
  }
  const conflict = bookings.find(
    (b) => b.roomId === input.roomId && b.date === input.date && overlaps(b, input),
  )
  if (conflict) {
    throw new Error(`Room was just booked for "${conflict.title}" (${conflict.start}–${conflict.end})`)
  }
  const booking = { ...input, id: `b${nextId++}` }
  bookings = [...bookings, booking]
  return booking
}

export async function cancelBooking(id: string): Promise<void> {
  await wait()
  if (Math.random() < settings.failureRate) {
    throw new Error('Could not cancel the booking, please try again')
  }
  bookings = bookings.filter((b) => b.id !== id)
}

export type Person = { email: string; name: string }

export type GroupBookingRequest = { date: string; start: string; end: string; attendees: string[] }

export type GroupBooking = Booking & { roomName: string }

const people: Person[] = [
  { email: 'ana@example.com', name: 'Ana' },
  { email: 'ben@example.com', name: 'Ben' },
  { email: 'cara@example.com', name: 'Cara' },
  { email: 'dev@example.com', name: 'Dev' },
  { email: 'eli@example.com', name: 'Eli' },
  { email: 'fay@example.com', name: 'Fay' },
]

bookings = [
  ...bookings,
  { id: 'p1', roomId: 'personal', title: 'Focus time', date: today, start: '13:00', end: '14:00', attendees: ['ben@example.com'] },
  { id: 'p2', roomId: 'personal', title: 'Call', date: today, start: '13:15', end: '13:45', attendees: ['ben@example.com'] },
  { id: 'p3', roomId: 'personal', title: 'Lunch', date: today, start: '12:00', end: '13:00', attendees: ['eli@example.com', 'fay@example.com'] },
  { id: 'p4', roomId: 'personal', title: '1:1', date: today, start: '16:00', end: '16:30', attendees: ['dev@example.com'] },
]

export function seedBusyPeople(date: string, peopleCount: number, bookingsPerPerson: number) {
  for (let p = 0; p < peopleCount; p++) {
    const email = `person${p + 1}@example.com`
    if (!people.some((person) => person.email === email)) {
      people.push({ email, name: `Person ${p + 1}` })
    }
    for (let b = 0; b < bookingsPerPerson; b++) {
      const start = 9 * 60 + ((p * 47 + b * 29) % (8 * 60))
      const length = 15 + ((p + b) % 4) * 15
      bookings.push({
        id: `g${nextId++}`,
        roomId: 'personal',
        title: 'Generated',
        date,
        start: fromMinutes(start),
        end: fromMinutes(Math.min(start + length, 18 * 60)),
        attendees: [email],
      })
    }
  }
}

seedBusyPeople(today, 24, 3)

export async function getPeople(): Promise<Person[]> {
  await wait()
  return [...people]
}

export async function getBookingsForPeople(emails: string[], date: string): Promise<Booking[]> {
  await wait()
  return bookings.filter((b) => b.date === date && b.attendees.some((a) => emails.includes(a)))
}

export async function bookForGroup(request: GroupBookingRequest): Promise<GroupBooking> {
  await wait()
  if (Math.random() < settings.conflictRate && request.attendees.length > 0) {
    bookings = [
      ...bookings,
      { id: `b${nextId++}`, roomId: 'personal', title: 'Booked elsewhere', date: request.date, start: request.start, end: request.end, attendees: [request.attendees[0]] },
    ]
  }
  const busy = bookings.find(
    (b) => b.date === request.date && overlaps(b, request) && b.attendees.some((a) => request.attendees.includes(a)),
  )
  if (busy) {
    throw new Error(`Conflict: ${busy.attendees.join(', ')} just got busy ${busy.start}–${busy.end}. Free slots were recalculated.`)
  }
  const room = [...rooms]
    .sort((a, b) => a.capacity - b.capacity)
    .find(
      (r) =>
        r.capacity >= request.attendees.length &&
        !bookings.some((b) => b.roomId === r.id && b.date === request.date && overlaps(b, request)),
    )
  if (!room) {
    throw new Error(`Conflict: no room for ${request.attendees.length} people is free ${request.start}–${request.end}`)
  }
  const booking: Booking = { ...request, id: `b${nextId++}`, roomId: room.id, title: 'Group meeting' }
  bookings = [...bookings, booking]
  return { ...booking, roomName: room.name }
}
