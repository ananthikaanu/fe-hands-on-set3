import { findOverlap, fromMinutes, overlaps, slotOptions, toMinutes } from './time'

const booked = [{ start: '10:00', end: '11:00' }]

test('blocks a booking that partially overlaps an existing one', () => {
  expect(findOverlap({ start: '10:30', end: '11:30' }, booked)).toBe(booked[0])
})

test('allows a back-to-back booking', () => {
  expect(findOverlap({ start: '11:00', end: '12:00' }, booked)).toBeUndefined()
  expect(overlaps({ start: '09:00', end: '10:00' }, booked[0])).toBe(false)
})

test('blocks a booking that completely covers an existing one', () => {
  expect(overlaps({ start: '09:00', end: '12:00' }, { start: '10:00', end: '10:30' })).toBe(true)
})

test('blocks a booking inside an existing one', () => {
  expect(overlaps({ start: '10:15', end: '10:45' }, booked[0])).toBe(true)
})

test('converts between HH:mm and minutes', () => {
  expect(toMinutes('09:15')).toBe(555)
  expect(fromMinutes(555)).toBe('09:15')
})

test('lists 15-minute slots from 09:00 to 18:00', () => {
  const slots = slotOptions()
  expect(slots[0]).toBe('09:00')
  expect(slots[1]).toBe('09:15')
  expect(slots.at(-1)).toBe('18:00')
  expect(slots).toHaveLength(37)
})
