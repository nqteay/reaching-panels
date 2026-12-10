// Four pixel dials drawn from real session figures: how full the context window is (a fill that rises), the
// turn (an hourglass and its running time, then the last turn's time and a tally mark for each tool call),
// the session's cost (digits that roll to the new number) and $ANT, your usage as a candle chart. The idea of dials like these comes from
// the garden theme by cktang88; the drawings here are new.

import { COLORS } from './palette'
import type { AntCandle } from '../types'
import { type Figures, levelOf } from './figures'
import { Kit, bitmap, frame, round } from './pixel'

export const DIAL_WIDTH = 164
export const DIAL_HEIGHT = 150

const LEVEL_FILL = { ok: COLORS.greenDeep, warm: COLORS.amber, hot: COLORS.red } as const

/** A dial's panel, its notched edge and its label, as a nested picture of its own so its animations are local. */
function dial(x: number, y: number, label: string, kit: Kit, body: string): string {
  return (
    `<svg x="${x}" y="${y}" width="${DIAL_WIDTH}" height="${DIAL_HEIGHT}" viewBox="0 0 ${DIAL_WIDTH} ${DIAL_HEIGHT}">` +
    `<rect width="${DIAL_WIDTH}" height="${DIAL_HEIGHT}" fill="${COLORS.panel}"/>` +
    body +
    frame(0, 0, DIAL_WIDTH, DIAL_HEIGHT, COLORS.edge) +
    kit.text(label, 12, 10, 2, COLORS.dim) +
    `</svg>`
  )
}

/** Context: a fill that rises as the window fills, with a stepped wave on top, and the figure in big pixels. */
function context(x: number, y: number, kit: Kit, figures: Figures): string {
  const percent = figures.contextPercent
  const level = percent === null ? 0 : Math.max(0, Math.min(100, percent))
  const previous = figures.previous.contextPercent
  const height = 114
  const top = 30 + height - Math.round((level / 100) * height)
  const color = LEVEL_FILL[levelOf(figures.contextTokens)]
  let wave = ''
  for (let step = -2; step < 12; step += 1) {
    wave += `<rect x="${step * 16}" y="${top - 4}" width="8" height="4"/>`
  }
  const fill =
    percent === null
      ? ''
      : `<g clip-path="url(#ctxClip)"><g class="rise" style="--from:${round(((level - (previous ?? level)) / 100) * height)}px">` +
        `<g fill="${color}" fill-opacity=".55"><g class="wave">${wave}</g><rect x="0" y="${top}" width="${DIAL_WIDTH}" height="${DIAL_HEIGHT - top}"/></g></g></g>`
  const number = percent === null ? '--' : `${Math.round(level)}%`
  const tokens = figures.contextTokens === null ? '' : kit.text(`${figures.contextTokens >= 1000 ? Math.round(figures.contextTokens / 1000) : figures.contextTokens}K`, 82, 114, 2, COLORS.ink, 'middle')

  return dial(
    x,
    y,
    'CTX',
    kit,
    `<clipPath id="ctxClip"><rect x="4" y="30" width="${DIAL_WIDTH - 8}" height="${height}"/></clipPath>` +
      fill +
      kit.text(number, 82, 56, 5, COLORS.ink, 'middle') +
      tokens,
  )
}

/**
 * A pixel hourglass that runs: the top bulb's sand drops a row at a time, grains fall through the neck, the
 * bottom fills a row at a time, and when it is done the glass turns over. Nine squares wide, ten high, at 4
 * units a square. Its keyframes are in panels.ts (the `hg` rules).
 */
const GLASS = [
  'XXXXXXXXX',
  '.G.....G.',
  '.G.....G.',
  '..G...G..',
  '...G.G...',
  '...G.G...',
  '..G...G..',
  '.G.....G.',
  '.G.....G.',
  'XXXXXXXXX',
]

function hourglass(x: number, y: number): string {
  // Inside the top bulb (rows 1 to 4) and the bottom one (rows 5 to 8), as runs of squares.
  const top = 'M8 4h20v8H8zM12 12h12v4H12zM16 16h4v4h-4z'
  const bottom = 'M16 20h4v4h-4zM12 24h12v4H12zM8 28h20v8H8z'

  return (
    `<g transform="translate(${x} ${y})"><g class="hgFlip">` +
    `<clipPath id="hgT"><path d="${top}"/></clipPath><clipPath id="hgB"><path d="${bottom}"/></clipPath>` +
    `<path d="${top}${bottom}" fill="${COLORS.panelHigh}"/>` +
    `<g clip-path="url(#hgT)"><path class="hgTop" d="M0 4h36v16H0z" fill="${COLORS.amber}"/></g>` +
    `<g clip-path="url(#hgB)"><path class="hgStream" d="M17 20h2v2h-2zM17 24h2v2h-2zM17 28h2v2h-2zM17 32h2v2h-2z" fill="${COLORS.amber}"/>` +
    `<path class="hgBottom" d="M0 20h36v16H0z" fill="${COLORS.amber}"/></g>` +
    bitmap(GLASS, 0, 0, 4, { X: COLORS.edge, G: COLORS.dim }) +
    `</g></g>`
  )
}

/** Pencil-free tally marks in gates of five, one mark for each tool call. */
function tally(count: number, centre: number, y: number, kit: Kit): string {
  if (count > 20) {
    return kit.text(`${count} TOOLS`, centre, y, 2, COLORS.dim, 'middle')
  }
  const gates = Math.ceil(count / 5)
  const left = centre - (gates * 22 + (gates - 1) * 8) / 2
  let marks = ''
  for (let mark = 0; mark < count; mark += 1) {
    const gate = left + Math.floor(mark / 5) * 30
    if (mark % 5 === 4) {
      marks += `<rect x="${gate - 2}" y="${y + 5}" width="25" height="2"/>`
    } else {
      marks += `<rect x="${gate + (mark % 5) * 6}" y="${y}" width="2" height="12"/>`
    }
  }

  return `<g fill="${COLORS.dim}">${marks}</g>`
}

function seconds(total: number): string {
  return `${Math.floor(total / 60)}:${String(Math.floor(total % 60)).padStart(2, '0')}`
}

/** The turn dial: while Claude works an hourglass and a running time, between turns the last turn's time. */
function turn(x: number, y: number, kit: Kit, figures: Figures): string {
  if (figures.isWorking) {
    const faces = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
    const six = faces.slice(0, 6)
    const elapsed = figures.turnSeconds
    const left = 62
    const body =
      hourglass(14, 36) +
      kit.counting(six, left, 50, 3, COLORS.ink, 3600, elapsed) +
      kit.counting(faces, left + 18, 50, 3, COLORS.ink, 600, elapsed) +
      kit.text(':', left + 36, 50, 3, COLORS.ink) +
      kit.counting(six, left + 54, 50, 3, COLORS.ink, 60, elapsed) +
      kit.counting(faces, left + 72, 50, 3, COLORS.ink, 10, elapsed) +
      kit.text('THIS TURN', 82, 108, 2, COLORS.red, 'middle') +
      tally(figures.tools, 82, 128, kit)

    return dial(x, y, 'TURN', kit, body)
  }
  const rest = figures.lastTurnSeconds > 0 ? seconds(figures.lastTurnSeconds) : '--'
  const note = figures.lastTurnSeconds > 0 ? 'LAST TURN' : 'NO TURN YET'

  return dial(
    x,
    y,
    'TURN',
    kit,
    kit.text(rest, 82, 56, 5, COLORS.ink, 'middle') + tally(figures.tools, 82, 104, kit) + kit.text(note, 82, 126, 2, COLORS.dim, 'middle'),
  )
}

/** The session's cost: each digit is a strip of 0 to 9 that rolls from the digit it showed to the digit it shows. */
function cost(x: number, y: number, kit: Kit, figures: Figures): string {
  if (figures.usd === null) {
    return dial(x, y, 'COST', kit, kit.text('N/A', 82, 62, 4, COLORS.dim, 'middle'))
  }
  const text = `$${figures.usd.toFixed(2)}`
  const before = `$${(figures.previous.usd ?? figures.usd).toFixed(2)}`
  const scale = text.length > 6 ? 3 : 4
  const advance = 6 * scale
  const left = 82 - (text.length * advance - scale) / 2
  const was = before.padStart(text.length, ' ').slice(-text.length)
  const faces = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
  let digits = ''
  ;[...text].forEach((char, index) => {
    const cx = round(left + index * advance)
    if (!/[0-9]/.test(char)) {
      digits += kit.text(char, cx, 52, scale, COLORS.ink)

      return
    }
    const old = /[0-9]/.test(was[index] ?? '') ? Number(was[index]) : Number(char)
    digits += kit.rolling(faces, old, Number(char), cx, 52, scale, COLORS.ink, index * 90)
  })

  return dial(x, y, 'COST', kit, digits + kit.text('THIS SESSION', 82, 118, 2, COLORS.dim, 'middle'))
}

/**
 * $ANT: your own usage as a stock. One candle every 15 minutes, priced at how much of the 7 day limit is used, so it
 * climbs as you work and slides as old usage drops out of the week; volume is the tool calls made in it. The candles
 * are real readings, kept across sessions (register.tsx), with a price tag on the last close. Quarter hours with no reading have no candle, as a market's closed hours have none. It draws from
 * the first candle, so the current one is seen building.
 */
const SHOWN = 21
const STEP = 6
const BODY = 4.4
/** Where the candles and the volume sit in the dial, in picture units. */
const PLOT_TOP = 30
const PLOT = 54
const VOLUME_TOP = 88
const VOLUME = 26
const LEFT = 8
const TAG = 139

const tenth = (value: number): number => Math.round(value * 10) / 10

/** How a chart is zoomed: how many candles, how far apart, how wide, and its label. */
export type ChartView = {
  shown: number
  step: number
  body: number
  label: string
  /** Volume candles: no volume bars; each candle is as wide as its share of the volume, the price plot taller. */
  volumeCandles?: boolean
  /** Each candle's colour, oldest first, where it means something other than up or down (pace). */
  tones?: readonly ('up' | 'down')[]
  /** The small note at the foot, saying what the chart shows. */
  note?: string
}

const LIVE_VIEW: ChartView = { shown: SHOWN, step: STEP, body: BODY, label: '$ANT 15M' }

export function chart(x: number, y: number, kit: Kit, candles: readonly AntCandle[], view: ChartView = LIVE_VIEW): string {
  const SHOWN = view.shown
  const STEP = view.step
  const BODY = view.body
  if (candles.length === 0) {
    return dial(
      x,
      y,
      view.label,
      kit,
      kit.text('NO READING YET', 82, 58, 1.6, COLORS.dim, 'middle') +
        kit.text('YOUR USAGE SPEED', 82, 76, 1.4, COLORS.faint, 'middle') +
        kit.text('IN DOLLARS AN HOUR', 82, 90, 1.4, COLORS.faint, 'middle'),
    )
  }
  const shown = candles.slice(-SHOWN)
  let top = Math.max(...shown.map(candle => candle.h))
  let bottom = Math.min(...shown.map(candle => candle.l))
  // A quiet stretch still reads as a chart: never less than four points of range.
  if (top - bottom < 4) {
    const middle = (top + bottom) / 2
    top = middle + 2
    bottom = middle - 2
  }
  const byVolume = view.volumeCandles === true
  // Volume candles take the room the volume bars had, down to the note at the foot.
  const plot = byVolume ? DIAL_HEIGHT - 24 - PLOT_TOP : PLOT
  const py = (price: number) => tenth(PLOT_TOP + ((top - price) / (top - bottom)) * plot)
  const most = Math.max(1, ...shown.map(candle => candle.v))
  // Where each candle stands and how wide it is: evenly spaced, or as wide as its share of the volume.
  const xs: number[] = []
  const ws: number[] = []
  if (byVolume) {
    const gap = 1
    const room = TAG - 3 - LEFT - gap * (shown.length - 1)
    const total = shown.reduce((sum, candle) => sum + Math.max(candle.v, most * 0.08), 0)
    let at = LEFT
    for (const candle of shown) {
      const width = tenth(Math.max(1, (Math.max(candle.v, most * 0.08) / total) * room))
      xs.push(tenth(at))
      ws.push(width)
      at += width + gap
    }
  } else {
    shown.forEach((_, index) => {
      xs.push(tenth(LEFT + index * STEP))
      ws.push(BODY)
    })
  }
  const paths = { upBody: '', downBody: '', upWick: '', downWick: '', upVolume: '', downVolume: '' }
  shown.forEach((candle, index) => {
    const at = xs[index] as number
    const width = ws[index] as number
    const side = view.tones?.[view.tones.length - shown.length + index] ?? (candle.c >= candle.o ? 'up' : 'down')
    const bodyTop = py(Math.max(candle.o, candle.c))
    const bodyHeight = Math.max(1.2, tenth(py(Math.min(candle.o, candle.c)) - bodyTop))
    paths[`${side}Body`] += `M${at} ${bodyTop}h${width}v${bodyHeight}h-${width}z`
    if (candle.h > Math.max(candle.o, candle.c) || candle.l < Math.min(candle.o, candle.c)) {
      paths[`${side}Wick`] += `M${tenth(at + width / 2)} ${py(candle.h)}V${py(candle.l)}`
    }
    const barHeight = byVolume || candle.v === 0 ? 0 : Math.max(1, tenth((candle.v / most) * VOLUME))
    if (barHeight > 0) {
      paths[`${side}Volume`] += `M${at} ${tenth(VOLUME_TOP + VOLUME - barHeight)}h${BODY}v${barHeight}h-${BODY}z`
    }
  })
  let grid = ''
  for (let row = 0; row < 3; row += 1) {
    grid += `M6 ${tenth(PLOT_TOP + 2 + (row * plot) / 2.2)}H${DIAL_WIDTH - 6}`
  }
  const last = shown[shown.length - 1] as AntCandle
  const lastTone = view.tones?.[view.tones.length - 1] ?? (last.c >= last.o ? 'up' : 'down')
  const lastColor = lastTone === 'up' ? COLORS.green : COLORS.red
  const lastY = py(last.c)

  return dial(
    x,
    y,
    view.label,
    kit,
    `<g shape-rendering="geometricPrecision">` +
      `<path d="${grid}" stroke="${COLORS.edgeDim}" stroke-width="1"/>` +
      `<g fill-opacity=".55"><path d="${paths.upVolume}" fill="${COLORS.green}"/><path d="${paths.downVolume}" fill="${COLORS.red}"/></g>` +
      `<path d="${paths.upWick}" stroke="${COLORS.green}" stroke-width="1"/><path d="${paths.downWick}" stroke="${COLORS.red}" stroke-width="1"/>` +
      `<path d="${paths.upBody}" fill="${COLORS.green}"/><path d="${paths.downBody}" fill="${COLORS.red}"/>` +
      `<path d="M${LEFT} ${lastY}H${TAG}" stroke="${lastColor}" stroke-dasharray="2 2" stroke-opacity=".7"/>` +
      `</g>` +
      `<rect x="${TAG}" y="${tenth(lastY - 5)}" width="22" height="10" fill="${lastColor}"/>` +
      kit.text(last.c < 10 ? last.c.toFixed(1) : String(Math.round(last.c)), TAG + 11, tenth(lastY - 3.5), 1, COLORS.void, 'middle') +
      // So nobody takes it for a real ticker: what the chart shows, small, at the foot.
      kit.text(view.note ?? 'YOUR 7 DAY USAGE %', 82, 133, 1.2, COLORS.faint, 'middle'),
  )
}

/** The candle sizes the week chart steps through as the week fills, in quarter hours. */
const FRAMES: readonly (readonly [string, number])[] = [['15M', 1], ['30M', 2], ['1H', 4], ['2H', 8], ['4H', 16]]
/** The most candles a frame may draw before the chart steps out to a longer one. */
const MOST = 28
const QUARTER = 15 * 60_000
const DAY = 24 * 3_600_000

/** When this week began: 7 days before the weekly limit resets, or 7 days ago where there is no reading. */
function weekStart(figures: Figures): number {
  const week = figures.limits.find(limit => limit.kind === 'seven_day')
  const reset = week?.resetsAt === undefined ? Number.NaN : Date.parse(week.resetsAt)

  return Number.isNaN(reset) ? figures.at - 7 * DAY : reset - 7 * DAY
}

/** Quarter-hour candles grouped into longer ones, counted from the week's start so a day starts when the week does. */
function grouped(candles: readonly AntCandle[], start: number, span: number): AntCandle[] {
  const out: AntCandle[] = []
  for (const candle of candles) {
    const t = start + Math.floor((candle.t - start) / span) * span
    const last = out[out.length - 1]
    if (last !== undefined && last.t === t) {
      out[out.length - 1] = { ...last, h: Math.max(last.h, candle.h), l: Math.min(last.l, candle.l), c: candle.c, v: last.v + candle.v }
    } else {
      out.push({ ...candle, t })
    }
  }

  return out
}

/**
 * $ANT over the whole week so far, zoomed out as it fills: the shortest candle that keeps it within 28 candles, and
 * daily candles once five days have gone. Volume candles: a candle's width is its share of the tool calls.
 */
export function weekChart(x: number, y: number, kit: Kit, figures: Figures): string {
  const start = weekStart(figures)
  const week = figures.ant.filter(candle => candle.t >= start)
  let candles = grouped(week, start, DAY)
  let frame = '1D'
  if (figures.at - start < 5 * DAY) {
    for (const [name, quarters] of FRAMES) {
      const tried = grouped(week, start, quarters * QUARTER)
      candles = tried
      frame = name
      if (tried.length <= MOST) {
        break
      }
    }
  }
  const view: ChartView = { shown: Math.max(1, candles.length), step: STEP, body: BODY, label: `$ANT ${frame}`, volumeCandles: true, note: 'YOUR USAGE SPEED $/H' }

  return chart(x, y, kit, candles, view)
}

/** The four dials in two rows of two, from the top left of the block. */
export function dials(kit: Kit, figures: Figures): string {
  const gap = 12

  return (
    context(0, 0, kit, figures) +
    turn(DIAL_WIDTH + gap, 0, kit, figures) +
    cost(0, DIAL_HEIGHT + gap, kit, figures) +
    weekChart(DIAL_WIDTH + gap, DIAL_HEIGHT + gap, kit, figures)
  )
}
