import { useRef, useState, type KeyboardEvent } from 'react'
import { DAY_END, DAY_START, type Interval } from '../lib/freeSlots'
import { fromMinutes } from '../lib/time'

type Row = { id: string; label: string; busy: Interval[] }

type Props = {
  rows: Row[]
  free: Interval[]
  busy?: boolean
  onPick: (slot: Interval) => void
}

const SPAN = DAY_END - DAY_START
const HOURS = Array.from({ length: SPAN / 60 + 1 }, (_, i) => DAY_START + i * 60)

const position = (block: Interval) => ({
  left: `${((block.start - DAY_START) / SPAN) * 100}%`,
  width: `${((block.end - block.start) / SPAN) * 100}%`,
})

export default function Timeline({ rows, free, busy = false, onPick }: Props) {
  const [active, setActive] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const current = Math.min(active, Math.max(free.length - 1, 0))

  const move = (next: number) => {
    const index = (next + free.length) % free.length
    setActive(index)
    buttons.current[index]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      move(index + 1)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      move(index - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      move(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      move(free.length - 1)
    }
  }

  return (
    <div className="timeline">
      <div className="timeline-row">
        <span className="timeline-label" />
        <div className="timeline-track timeline-hours" aria-hidden="true">
          {HOURS.map((hour) => (
            <span key={hour} style={{ left: `${((hour - DAY_START) / SPAN) * 100}%` }}>
              {fromMinutes(hour)}
            </span>
          ))}
        </div>
      </div>
      {rows.map((row) => (
        <div className="timeline-row" key={row.id}>
          <span className="timeline-label">{row.label}</span>
          <div className="timeline-track">
            {row.busy.map((block, i) => (
              <span
                key={i}
                className="timeline-busy"
                style={position(block)}
                title={`Busy ${fromMinutes(block.start)} to ${fromMinutes(block.end)}`}
              />
            ))}
          </div>
        </div>
      ))}
      <div className="timeline-row timeline-free-row">
        <span className="timeline-label">Free</span>
        <div className="timeline-track" role="toolbar" aria-label="Free slots" aria-busy={busy}>
          {free.map((slot, i) => (
            <button
              key={`${slot.start}-${slot.end}`}
              ref={(el) => {
                buttons.current[i] = el
              }}
              type="button"
              className="timeline-free"
              style={position(slot)}
              tabIndex={i === current ? 0 : -1}
              aria-disabled={busy}
              aria-label={`Free ${fromMinutes(slot.start)} to ${fromMinutes(slot.end)}`}
              onFocus={() => setActive(i)}
              onKeyDown={(event) => onKeyDown(event, i)}
              onClick={() => onPick(slot)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
