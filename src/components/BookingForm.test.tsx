import { fireEvent, render, screen } from '@testing-library/react'
import BookingForm from './BookingForm'

const bookings = [{ title: 'Standup', start: '10:00', end: '11:00' }]

function fill(start: string, end: string) {
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Sync' } })
  fireEvent.change(screen.getByLabelText('Start'), { target: { value: start } })
  fireEvent.change(screen.getByLabelText('End'), { target: { value: end } })
  fireEvent.click(screen.getByRole('button', { name: 'Book' }))
}

test('blocks a booking that overlaps an existing one', async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(<BookingForm bookings={bookings} onSubmit={onSubmit} />)
  fill('10:30', '11:30')
  expect(await screen.findByText('Overlaps "Standup" (10:00–11:00)')).toBeInTheDocument()
  expect(onSubmit).not.toHaveBeenCalled()
})

test('allows a back-to-back booking', async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(<BookingForm bookings={bookings} onSubmit={onSubmit} />)
  fill('11:00', '12:00')
  await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled())
  expect(onSubmit.mock.calls[0][0]).toMatchObject({ title: 'Sync', start: '11:00', end: '12:00' })
})

test('rejects bookings longer than 4 hours', async () => {
  render(<BookingForm bookings={[]} onSubmit={vi.fn()} />)
  fill('09:00', '13:15')
  expect(await screen.findByText('A booking can be at most 4 hours')).toBeInTheDocument()
})

test('shows the API reason and keeps the typed values', async () => {
  const onSubmit = vi.fn().mockRejectedValue(new Error('Room was just booked'))
  render(<BookingForm bookings={[]} onSubmit={onSubmit} />)
  fill('13:00', '14:00')
  expect(await screen.findByText('Room was just booked')).toBeInTheDocument()
  expect(screen.getByLabelText('Title')).toHaveValue('Sync')
  expect(screen.getByLabelText('Start')).toHaveValue('13:00')
})

test('flags invalid and duplicate attendee emails', async () => {
  render(<BookingForm bookings={[]} onSubmit={vi.fn()} />)
  const add = screen.getByRole('button', { name: 'Add attendee' })
  fireEvent.click(add)
  fireEvent.click(add)
  fireEvent.click(add)
  fireEvent.change(await screen.findByLabelText('Attendee 3 email'), { target: { value: 'nope' } })
  fireEvent.change(screen.getByLabelText('Attendee 1 email'), { target: { value: 'a@example.com' } })
  fireEvent.change(screen.getByLabelText('Attendee 2 email'), { target: { value: 'A@example.com' } })
  fill('09:00', '10:00')
  expect(await screen.findByText('Email already added')).toBeInTheDocument()
  expect(screen.getByText('Enter a valid email')).toBeInTheDocument()
})
