import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import Timeline from '../components/Timeline'
import { bookForGroup, getBookingsForPeople, getPeople } from '../api/mockApi'
import { findFreeSlots, type Interval } from '../lib/freeSlots'
import { fromMinutes, toMinutes } from '../lib/time'

export default function FindATime() {
  const queryClient = useQueryClient()
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [durationText, setDurationText] = useState('30')
  const duration = Math.min(540, Math.max(5, Math.round(Number(durationText)) || 5))
  const [attendees, setAttendees] = useState<string[]>([])
  const [message, setMessage] = useState('')

  const people = useQuery({ queryKey: ['people'], queryFn: getPeople })

  const availability = useQuery({
    queryKey: ['availability', date, [...attendees].sort()],
    queryFn: () => getBookingsForPeople(attendees, date),
    enabled: attendees.length > 0,
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
  })

  const rows = useMemo(() => {
    const bookings = availability.data ?? []
    return attendees.map((email) => ({
      id: email,
      label: people.data?.find((p) => p.email === email)?.name ?? email,
      busy: bookings
        .filter((b) => b.attendees.includes(email))
        .map((b) => ({ start: toMinutes(b.start), end: toMinutes(b.end) })),
    }))
  }, [availability.data, attendees, people.data])

  const allBusy = useMemo(() => rows.flatMap((row) => row.busy), [rows])
  const free = useMemo(() => findFreeSlots(allBusy, duration), [allBusy, duration])

  const booking = useMutation({
    mutationFn: (slot: Interval) =>
      bookForGroup({
        date,
        start: fromMinutes(slot.start),
        end: fromMinutes(slot.start + duration),
        attendees,
      }),
    onSuccess: (result) => {
      setMessage(
        `Booked ${result.roomName} ${result.start}–${result.end} for ${attendees.length} people`,
      )
    },
    onError: (error) => setMessage(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['availability'] }),
  })

  const toggle = (email: string) => {
    setAttendees((current) =>
      current.includes(email) ? current.filter((e) => e !== email) : [...current, email],
    )
  }

  return (
    <section>
      <h1>Find a Time</h1>
      <div className="find-controls">
        <label>
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Duration (minutes)
          <input
            type="number"
            min={5}
            max={540}
            step={5}
            value={durationText}
            onChange={(e) => setDurationText(e.target.value)}
          />
        </label>
      </div>
      <fieldset className="find-people">
        <legend>Attendees</legend>
        {people.data?.map((person) => (
          <label key={person.email}>
            <input
              type="checkbox"
              checked={attendees.includes(person.email)}
              onChange={() => toggle(person.email)}
            />
            {person.name}
          </label>
        ))}
      </fieldset>
      {message && <p role="status">{message}</p>}
      {attendees.length === 0 ? (
        <p>Select attendees to see common free time.</p>
      ) : availability.isPending ? (
        <p>Loading availability…</p>
      ) : availability.isError ? (
        <p role="alert">Could not load availability.</p>
      ) : (
        <>
          <p>
            {free.length === 0
              ? `No common slot of ${duration} minutes.`
              : `${free.length} free slot${free.length === 1 ? '' : 's'} of at least ${duration} minutes. Use arrow keys to move, Enter to book.`}
          </p>
          <Timeline
            rows={rows}
            free={free}
            busy={booking.isPending}
            onPick={(slot) => {
              if (!booking.isPending) booking.mutate(slot)
            }}
          />
        </>
      )}
    </section>
  )
}
