import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import BookingForm, { type BookingFormValues } from '../components/BookingForm'
import { cancelBooking, createBooking, getBookings, getRooms, type Booking } from '../api/mockApi'

const today = format(new Date(), 'yyyy-MM-dd')

export default function RoomBooking() {
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const [cancelError, setCancelError] = useState('')

  const roomsQuery = useQuery({ queryKey: ['rooms'], queryFn: getRooms })
  const requestedRoom = params.get('room')
  const roomId =
    roomsQuery.data?.find((room) => room.id === requestedRoom)?.id ?? roomsQuery.data?.[0]?.id ?? ''
  const date = params.get('date') ?? today
  const bookingsKey = ['bookings', roomId, date]

  const bookingsQuery = useQuery({
    queryKey: bookingsKey,
    queryFn: () => getBookings(roomId, date),
    enabled: roomId !== '',
  })

  const update = (key: 'room' | 'date', value: string) => {
    const next = new URLSearchParams(params)
    next.set('room', roomId)
    next.set('date', date)
    next.set(key, value)
    setParams(next)
  }

  const create = useMutation({
    mutationFn: (values: BookingFormValues) =>
      createBooking({
        roomId,
        date,
        title: values.title.trim(),
        start: values.start,
        end: values.end,
        attendees: values.attendees.map((a) => a.email.trim()),
      }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookingsKey }),
  })

  const cancel = useMutation({
    mutationFn: cancelBooking,
    onMutate: async (id: string) => {
      setCancelError('')
      await queryClient.cancelQueries({ queryKey: bookingsKey })
      const previous = queryClient.getQueryData<Booking[]>(bookingsKey)
      queryClient.setQueryData<Booking[]>(bookingsKey, (old) => old?.filter((b) => b.id !== id))
      return { previous }
    },
    onError: (error, _id, context) => {
      queryClient.setQueryData(bookingsKey, context?.previous)
      setCancelError(error.message)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookingsKey }),
  })

  const onCancel = (booking: Booking) => {
    if (window.confirm(`Cancel "${booking.title}" (${booking.start}–${booking.end})?`)) {
      cancel.mutate(booking.id)
    }
  }

  const bookings = bookingsQuery.data ?? []

  return (
    <section>
      <h1>Room Booking</h1>
      <div className="filters">
        <label>
          Room
          <select value={roomId} onChange={(e) => update('room', e.target.value)}>
            {roomsQuery.data?.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name} ({room.capacity})
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input type="date" value={date} onChange={(e) => e.target.value && update('date', e.target.value)} />
        </label>
      </div>

      <h2>Schedule 09:00–18:00</h2>
      {cancelError && <p className="error" role="alert">{cancelError}</p>}
      {bookingsQuery.isPending && roomId !== '' && <p>Loading bookings…</p>}
      {bookingsQuery.isError && <p className="error">{bookingsQuery.error.message}</p>}
      {bookingsQuery.isSuccess && bookings.length === 0 && <p>No bookings for this day.</p>}
      <ul className="bookings">
        {bookings.map((booking) => (
          <li key={booking.id}>
            <strong>
              {booking.start}–{booking.end}
            </strong>{' '}
            {booking.title}
            {booking.attendees.length > 0 && <span> · {booking.attendees.join(', ')}</span>}
            <button type="button" onClick={() => onCancel(booking)}>Cancel</button>
          </li>
        ))}
      </ul>

      {bookingsQuery.isSuccess && (
        <BookingForm
          key={`${roomId}-${date}`}
          bookings={bookings}
          onSubmit={async (values) => {
            await create.mutateAsync(values)
          }}
        />
      )}
    </section>
  )
}
