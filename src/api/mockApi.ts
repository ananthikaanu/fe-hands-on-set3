import { format } from 'date-fns'
import { overlaps, toMinutes } from '../lib/time'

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

const settings = { delay: true, failureRate: 0.1 }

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
