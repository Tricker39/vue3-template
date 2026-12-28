/**
 * dayjs 封装：
 * - 统一注册常用插件并切换为中文 locale，导出可直接使用的 dayjs 实例
 * - 提供常用格式化、解析、相对时间、时区、时长等工具函数
 * - 对空值/非法值统一返回 fallback，避免页面出现 "Invalid Date"
 */
import dayjs, { type ConfigType, type Dayjs, type OpUnitType } from 'dayjs'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import calendar from 'dayjs/plugin/calendar'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import duration from 'dayjs/plugin/duration'
import isBetween from 'dayjs/plugin/isBetween'
import isToday from 'dayjs/plugin/isToday'
import isTomorrow from 'dayjs/plugin/isTomorrow'
import isYesterday from 'dayjs/plugin/isYesterday'
import localizedFormat from 'dayjs/plugin/localizedFormat'
import relativeTime from 'dayjs/plugin/relativeTime'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import 'dayjs/locale/zh-cn'

// utc 必须在 timezone 之前注册；customParseFormat 需在按格式解析前注册
dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(customParseFormat)
dayjs.extend(relativeTime)
dayjs.extend(calendar)
dayjs.extend(duration)
dayjs.extend(isBetween)
dayjs.extend(isToday)
dayjs.extend(isTomorrow)
dayjs.extend(isYesterday)
dayjs.extend(advancedFormat)
dayjs.extend(localizedFormat)
dayjs.locale('zh-cn')

/** 常用格式常量 */
export const DATE_FORMAT = 'YYYY-MM-DD'
export const DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss'
export const TIME_FORMAT = 'HH:mm:ss'
/** 默认时区，可通过 formatInTimezone 覆盖 */
export const DEFAULT_TIMEZONE = 'Asia/Shanghai'

/** 可被 dayjs 解析的输入类型：字符串、时间戳、Date、Dayjs 等 */
export type DateInput = ConfigType
/** 时间戳单位：毫秒或秒 */
export type TimestampUnit = 'ms' | 's'

/** 中文日历文案，弥补 zh-cn locale 未内置 calendar 字段 */
const CALENDAR_FORMATS = {
  sameDay: '今天 HH:mm',
  nextDay: '明天 HH:mm',
  nextWeek: 'dddd HH:mm',
  lastDay: '昨天 HH:mm',
  lastWeek: '上星期dddd HH:mm',
  sameElse: DATE_FORMAT,
}

function toDayjs(value: DateInput): Dayjs | null {
  if (value === null || value === undefined || value === '') return null
  const result = dayjs(value)
  return result.isValid() ? result : null
}

/** 当前时间 */
export function now(): Dayjs {
  return dayjs()
}

/** 格式化日期；空值或非法值返回 fallback（默认空字符串） */
export function formatDate(value?: DateInput, format: string = DATE_FORMAT, fallback = ''): string {
  return toDayjs(value)?.format(format) ?? fallback
}

/** 相对时间，如「5 分钟前」「2 小时内」；withoutSuffix 为 true 时仅返回「5 分钟」 */
export function formatRelativeTime(
  value?: DateInput,
  withoutSuffix = false,
  fallback = '',
): string {
  return toDayjs(value)?.fromNow(withoutSuffix) ?? fallback
}

/** 日历时间，如「今天 10:30」「昨天 08:00」；referenceTime 默认当前时间 */
export function formatCalendar(value?: DateInput, referenceTime?: DateInput): string {
  return toDayjs(value)?.calendar(referenceTime, CALENDAR_FORMATS) ?? ''
}

/**
 * 解析日期字符串；传入 format 时按指定格式严格/宽松解析。
 * 解析失败返回 null，便于调用方做空值判断。
 */
export function parseDate(value: string, format?: string, strict = false): Dayjs | null {
  if (!value) return null
  const result = format ? dayjs(value, format, strict) : dayjs(value)
  return result.isValid() ? result : null
}

/** 按指定时区格式化，默认 Asia/Shanghai */
export function formatInTimezone(
  value?: DateInput,
  format: string = DATETIME_FORMAT,
  timezoneName: string = DEFAULT_TIMEZONE,
  fallback = '',
): string {
  return toDayjs(value)?.tz(timezoneName).format(format) ?? fallback
}

/** 转换为时间戳；unit 为 's' 时返回秒级时间戳，无效日期返回 NaN */
export function toTimestamp(value?: DateInput, unit: TimestampUnit = 'ms'): number {
  const result = toDayjs(value)
  if (!result) return Number.NaN
  return unit === 's' ? result.unix() : result.valueOf()
}

/** 从时间戳创建 Dayjs 对象 */
export function fromTimestamp(timestamp: number, unit: TimestampUnit = 'ms'): Dayjs {
  return unit === 's' ? dayjs.unix(timestamp) : dayjs(timestamp)
}

/** 将毫秒时长格式化为「HH:mm:ss」等展示形式 */
export function formatDuration(milliseconds: number, format: string = TIME_FORMAT): string {
  return dayjs.duration(milliseconds).format(format)
}

/** 判断日期是否位于 [start, end] 区间内 */
export function isDateBetween(
  value?: DateInput,
  start?: DateInput,
  end?: DateInput,
  unit?: OpUnitType,
  inclusivity: '()' | '[)' | '(]' | '[]' = '[]',
): boolean {
  const current = toDayjs(value)
  if (!current || !toDayjs(start) || !toDayjs(end)) return false
  return current.isBetween(start, end, unit, inclusivity)
}

export { dayjs }
export type { Dayjs, ConfigType, OpUnitType }
export default dayjs
