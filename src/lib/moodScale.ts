import type { CSSProperties } from 'react'
import type { CustomField } from './database.types'

/** Lowest to highest mood, evenly spaced. Each stop is lighter than the last. */
const STOPS = {
  light: ['#43284F', '#35618E', '#4BA893', '#A6CB6B', '#F7C244'],
  dark: ['#69447D', '#366396', '#4BA893', '#A6CB6B', '#F7C244'],
}
const DARK_TEXT = '#20132a'
const LIGHT_TEXT = '#ffffff'

type Triple = [number, number, number]

const toLinear = (hex: string): Triple =>
  [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as Triple

const toHex = (rgb: Triple): string =>
  '#' + rgb.map(v => {
    const c = Math.min(1, Math.max(0, v))
    const s = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055
    return Math.round(s * 255).toString(16).padStart(2, '0')
  }).join('')

function toOklab([r, g, b]: Triple): Triple {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function fromOklab([L, a, b]: Triple): Triple {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

export function luminance(hex: string): number {
  const [r, g, b] = toLinear(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The slider that stands for mood: the one named "Mood", else the first. */
export function findMoodField(fields: CustomField[]): CustomField | null {
  const sliders = fields.filter(f => f.active && f.type === 'slider')
  return sliders.find(f => f.name.trim().toLowerCase() === 'mood') ?? sliders[0] ?? null
}

export function sliderRange(field: Pick<CustomField, 'config'>): { min: number; max: number } {
  return { min: field.config.min ?? 1, max: field.config.max ?? 10 }
}

/** Where a value sits on its scale, from 0 (lowest) to 1 (highest). */
export function scalePosition(value: number, min: number, max: number): number {
  if (max <= min) return 0
  return Math.min(1, Math.max(0, (value - min) / (max - min)))
}

export function moodColor(position: number, isDark: boolean): { background: string; text: string } {
  const stops = isDark ? STOPS.dark : STOPS.light
  const scaled = Math.min(1, Math.max(0, position)) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(scaled))
  const mix = scaled - i
  const a = toOklab(toLinear(stops[i]))
  const b = toOklab(toLinear(stops[i + 1]))
  const background = toHex(fromOklab(a.map((v, k) => v + (b[k] - v) * mix) as Triple))
  const text = contrast(background, LIGHT_TEXT) >= contrast(background, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT
  return { background, text }
}

/** Sets the variables read by the `mood-fill` utility. */
export function moodVars(position: number, isDark: boolean): CSSProperties {
  const { background, text } = moodColor(position, isDark)
  return { '--mood': background, '--mood-text': text } as CSSProperties
}

export function moodStyle(value: number, field: Pick<CustomField, 'config'>, isDark: boolean): CSSProperties {
  const { min, max } = sliderRange(field)
  return moodVars(scalePosition(value, min, max), isDark)
}
