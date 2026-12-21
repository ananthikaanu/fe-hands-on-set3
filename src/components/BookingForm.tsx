import { useMemo } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  DAY_END,
  DAY_START,
  MAX_BOOKING_MINUTES,
  findOverlap,
  slotOptions,
  toMinutes,
  type TimeRange,
} from '../lib/time'

type ExistingBooking = TimeRange & { title: string }

export type BookingFormValues = {
  title: string
  start: string
  end: string
  attendees: { email: string }[]
}

type Props = {
  bookings: ExistingBooking[]
  onSubmit: (values: BookingFormValues) => Promise<void>
}

const slots = slotOptions()

function buildSchema(bookings: ExistingBooking[]) {
  return z
    .object({
      title: z.string().trim().min(1, 'Title is required'),
      start: z.string(),
      end: z.string(),
      attendees: z
        .array(z.object({ email: z.email('Enter a valid email') }))
        .superRefine((list, ctx) => {
          const seen = new Set<string>()
          list.forEach(({ email }, index) => {
            const key = email.trim().toLowerCase()
            if (seen.has(key)) {
              ctx.addIssue({ code: 'custom', message: 'Email already added', path: [index, 'email'] })
            }
            seen.add(key)
          })
        }),
    })
    .superRefine(({ start, end }, ctx) => {
      const startMin = toMinutes(start)
      const endMin = toMinutes(end)
      if (startMin < toMinutes(DAY_START) || startMin >= toMinutes(DAY_END)) {
        ctx.addIssue({ code: 'custom', message: `Start must be between ${DAY_START} and ${DAY_END}`, path: ['start'] })
        return
      }
      if (endMin > toMinutes(DAY_END)) {
        ctx.addIssue({ code: 'custom', message: `End must be no later than ${DAY_END}`, path: ['end'] })
        return
      }
      if (startMin >= endMin) {
        ctx.addIssue({ code: 'custom', message: 'End must be after start', path: ['end'] })
        return
      }
      if (endMin - startMin > MAX_BOOKING_MINUTES) {
        ctx.addIssue({ code: 'custom', message: 'A booking can be at most 4 hours', path: ['end'] })
        return
      }
      const conflict = findOverlap({ start, end }, bookings)
      if (conflict) {
        ctx.addIssue({
          code: 'custom',
          message: `Overlaps "${conflict.title}" (${conflict.start}–${conflict.end})`,
          path: ['start'],
        })
      }
    })
}

export default function BookingForm({ bookings, onSubmit }: Props) {
  const schema = useMemo(() => buildSchema(bookings), [bookings])
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', start: '09:00', end: '09:30', attendees: [] },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'attendees' })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
      reset()
    } catch (error) {
      setError('root', { message: error instanceof Error ? error.message : 'Booking failed' })
    }
  })

  return (
    <form className="booking-form" onSubmit={submit} noValidate>
      <h2>New booking</h2>
      <label>
        Title
        <input {...register('title')} />
      </label>
      {errors.title && <p className="error">{errors.title.message}</p>}

      <label>
        Start
        <select {...register('start')}>
          {slots.map((slot) => (
            <option key={slot} value={slot}>{slot}</option>
          ))}
        </select>
      </label>
      {errors.start && <p className="error" role="alert">{errors.start.message}</p>}

      <label>
        End
        <select {...register('end')}>
          {slots.map((slot) => (
            <option key={slot} value={slot}>{slot}</option>
          ))}
        </select>
      </label>
      {errors.end && <p className="error" role="alert">{errors.end.message}</p>}

      <fieldset>
        <legend>Attendees</legend>
        {fields.map((field, index) => (
          <div key={field.id}>
            <input
              type="email"
              aria-label={`Attendee ${index + 1} email`}
              {...register(`attendees.${index}.email`)}
            />
            <button type="button" onClick={() => remove(index)}>Remove</button>
            {errors.attendees?.[index]?.email && (
              <p className="error">{errors.attendees[index].email.message}</p>
            )}
          </div>
        ))}
        <button type="button" onClick={() => append({ email: '' })}>Add attendee</button>
      </fieldset>

      {errors.root && <p className="error" role="alert">{errors.root.message}</p>}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Booking…' : 'Book'}
      </button>
    </form>
  )
}
