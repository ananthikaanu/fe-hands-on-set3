import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import FindATime from './FindATime'
import { bookForGroup, getBookingsForPeople, getPeople, type Booking } from '../api/mockApi'

vi.mock('../api/mockApi', () => ({
  getPeople: vi.fn(),
  getBookingsForPeople: vi.fn(),
  bookForGroup: vi.fn(),
}))

const booking = (attendees: string[], start: string, end: string): Booking => ({
  id: `${attendees.join()}-${start}`,
  roomId: 'r1',
  title: 'Busy',
  date: '2026-12-21',
  start,
  end,
  attendees,
})

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FindATime />
    </QueryClientProvider>,
  )

beforeEach(() => {
  vi.mocked(getPeople).mockResolvedValue([
    { email: 'a@x.com', name: 'Alice' },
    { email: 'b@x.com', name: 'Bob' },
  ])
})

afterEach(() => vi.clearAllMocks())

test('shows the acceptance example slots for two people', async () => {
  vi.mocked(getBookingsForPeople).mockResolvedValue([
    booking(['a@x.com'], '10:00', '11:00'),
    booking(['a@x.com'], '09:30', '10:30'),
    booking(['b@x.com'], '13:00', '14:00'),
    booking(['b@x.com'], '13:15', '13:45'),
  ])
  const user = userEvent.setup()
  renderPage()
  await user.click(await screen.findByLabelText('Alice'))
  await user.click(screen.getByLabelText('Bob'))

  const slots = await screen.findAllByRole('button', { name: /^Free/ })
  expect(slots.map((s) => s.getAttribute('aria-label'))).toEqual([
    'Free 09:00 to 09:30',
    'Free 11:00 to 13:00',
    'Free 14:00 to 18:00',
  ])
})

test('ignores an older availability response that arrives after a newer one', async () => {
  let resolveSlow: (value: Booking[]) => void = () => {}
  vi.mocked(getBookingsForPeople).mockImplementation((emails) =>
    emails.length === 1
      ? new Promise((resolve) => {
          resolveSlow = resolve
        })
      : Promise.resolve([booking(['b@x.com'], '09:00', '12:00')]),
  )
  const user = userEvent.setup()
  renderPage()
  await user.click(await screen.findByLabelText('Alice'))
  await user.click(screen.getByLabelText('Bob'))
  expect(await screen.findByRole('button', { name: 'Free 12:00 to 18:00' })).toBeInTheDocument()

  resolveSlow([booking(['a@x.com'], '09:00', '18:00')])
  await new Promise((r) => setTimeout(r, 20))

  expect(screen.getByRole('button', { name: 'Free 12:00 to 18:00' })).toBeInTheDocument()
  expect(screen.queryByText(/No common slot/)).not.toBeInTheDocument()
})

test('moves between slots with arrow keys and books with Enter, showing conflicts', async () => {
  vi.mocked(getBookingsForPeople).mockResolvedValue([booking(['a@x.com'], '11:00', '14:00')])
  vi.mocked(bookForGroup).mockRejectedValue(new Error('Slot was just taken, availability refreshed'))
  const user = userEvent.setup()
  renderPage()
  await user.click(await screen.findByLabelText('Alice'))

  const first = await screen.findByRole('button', { name: 'Free 09:00 to 11:00' })
  first.focus()
  await user.keyboard('{ArrowRight}')
  const second = screen.getByRole('button', { name: 'Free 14:00 to 18:00' })
  expect(second).toHaveFocus()
  expect(second).toHaveAttribute('tabindex', '0')
  expect(first).toHaveAttribute('tabindex', '-1')

  const callsBefore = vi.mocked(getBookingsForPeople).mock.calls.length
  await user.keyboard('{Enter}')

  expect(await screen.findByRole('status')).toHaveTextContent('Slot was just taken')
  expect(vi.mocked(bookForGroup).mock.calls[0][0]).toMatchObject({
    start: '14:00',
    end: '14:30',
    attendees: ['a@x.com'],
  })
  await waitFor(() =>
    expect(vi.mocked(getBookingsForPeople).mock.calls.length).toBeGreaterThan(callsBefore),
  )
})

test('books only once when Enter is pressed again while a booking is in flight', async () => {
  vi.mocked(getBookingsForPeople).mockResolvedValue([])
  vi.mocked(bookForGroup).mockReturnValue(new Promise(() => {}))
  const user = userEvent.setup()
  renderPage()
  await user.click(await screen.findByLabelText('Alice'))

  const slot = await screen.findByRole('button', { name: 'Free 09:00 to 18:00' })
  slot.focus()
  await user.keyboard('{Enter}')
  await waitFor(() => expect(slot).toHaveAttribute('aria-disabled', 'true'))
  await user.keyboard('{Enter}')

  expect(bookForGroup).toHaveBeenCalledTimes(1)
})

test('lets the duration field be cleared and retyped', async () => {
  vi.mocked(getBookingsForPeople).mockResolvedValue([booking(['a@x.com'], '09:40', '18:00')])
  const user = userEvent.setup()
  renderPage()
  await user.click(await screen.findByLabelText('Alice'))
  await screen.findByRole('button', { name: 'Free 09:00 to 09:40' })

  const input = screen.getByLabelText('Duration (minutes)')
  await user.clear(input)
  await user.type(input, '45')

  expect(input).toHaveValue(45)
  expect(await screen.findByText('No common slot of 45 minutes.')).toBeInTheDocument()
})
