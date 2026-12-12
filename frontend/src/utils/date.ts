export function formatBookingDate(value: string | null | undefined): string {
  if (!value) return 'Unavailable'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unavailable'

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h12',
  }).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value
  const day = part('day')
  const month = part('month')
  const year = part('year')
  const hour = part('hour')
  const minute = part('minute')
  const dayPeriod = part('dayPeriod')

  if (!day || !month || !year || !hour || !minute || !dayPeriod) return 'Unavailable'

  return `${day} ${month} ${year}, ${hour.padStart(2, '0')}:${minute} ${dayPeriod.toUpperCase()}`
}
