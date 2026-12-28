import { describe, expect, it } from 'vitest'

import {
  DATETIME_FORMAT,
  DATE_FORMAT,
  dayjs,
  formatCalendar,
  formatDate,
  formatDuration,
  formatInTimezone,
  formatRelativeTime,
  fromTimestamp,
  isDateBetween,
  now,
  parseDate,
  toTimestamp,
} from '../dayjs'

describe('dayjs', () => {
  it('uses zh-cn locale and registers plugins', () => {
    expect(dayjs.locale()).toBe('zh-cn')
    expect(formatRelativeTime(dayjs().subtract(5, 'minute'))).toBe('5 分钟前')
    expect(formatRelativeTime(dayjs().add(2, 'hour'))).toBe('2 小时内')
    expect(typeof dayjs().isToday).toBe('function')
    expect(typeof dayjs().isTomorrow).toBe('function')
    expect(typeof dayjs().isYesterday).toBe('function')
  })

  it('formats valid dates and returns fallback for empty/invalid values', () => {
    expect(formatDate('2026-12-28 10:30:00', DATETIME_FORMAT)).toBe('2026-12-28 10:30:00')
    expect(formatDate(new Date(2026, 11, 28))).toBe('2026-12-28')
    expect(formatDate(dayjs('2026-12-28'))).toBe('2026-12-28')
    expect(formatDate(null)).toBe('')
    expect(formatDate('invalid', DATE_FORMAT, '-')).toBe('-')
    expect(now().isValid()).toBe(true)
  })

  it('parses dates with custom format and strict mode', () => {
    expect(parseDate('2026-12-28', DATE_FORMAT, true)?.format(DATE_FORMAT)).toBe('2026-12-28')
    expect(parseDate('2026/12/28', DATE_FORMAT, true)).toBeNull()
    expect(parseDate('2026/12/28')?.format(DATE_FORMAT)).toBe('2026-12-28')
    expect(parseDate('')).toBeNull()
  })

  it('formats calendar and relative time with Chinese wording', () => {
    expect(formatCalendar('2026-12-28 10:30:00', '2026-12-28 09:00:00')).toBe('今天 10:30')
    expect(formatCalendar('2026-12-27 10:30:00', '2026-12-28 09:00:00')).toBe('昨天 10:30')
    expect(formatCalendar('invalid')).toBe('')
  })

  it('formats in a specified timezone', () => {
    expect(formatInTimezone('2026-12-28T00:00:00Z', DATETIME_FORMAT, 'Asia/Shanghai')).toBe(
      '2026-12-28 08:00:00',
    )
    expect(formatInTimezone(null)).toBe('')
  })

  it('converts between timestamps and Dayjs objects', () => {
    expect(toTimestamp('1970-01-01T00:00:00Z', 's')).toBe(0)
    const timestamp = toTimestamp('2026-12-28 10:30:00')
    expect(fromTimestamp(timestamp).format(DATETIME_FORMAT)).toBe('2026-12-28 10:30:00')
    expect(fromTimestamp(0, 's').format(DATE_FORMAT)).toBe(dayjs.unix(0).format(DATE_FORMAT))
    expect(Number.isNaN(toTimestamp('invalid'))).toBe(true)
  })

  it('formats duration and checks date range', () => {
    expect(formatDuration(3_661_000)).toBe('01:01:01')
    expect(isDateBetween('2026-12-28', '2026-12-01', '2026-12-31')).toBe(true)
    expect(isDateBetween('2026-12-01', '2026-12-01', '2026-12-31', 'day', '()')).toBe(false)
    expect(isDateBetween('invalid', '2026-12-01', '2026-12-31')).toBe(false)
  })
})
