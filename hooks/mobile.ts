// The phone's version of the panels: one slim strip of three tiles across the top of the screen, clear of the
// words in the middle and the message box at the foot. CTX, a mini $ANT (usage speed) and the 7 day limit, in the pixel
// font, big and bright: the phone app lays one dark veil over the whole backdrop, so everything here shows
// dimmer than on the desktop. Laid out with a nested <svg> alone (no size queries), which the phone keeps moving.

import type { AntCandle } from '../types'
import { type Figures, levelOf, limitOf } from './figures'
import { COLORS } from './palette'
import { Kit, frame } from './pixel'

const TILE = 112
const GAP = 12
const HEIGHT = 84
const WIDTH = TILE * 3 + GAP * 2

const LEVEL_TEXT = { ok: COLORS.ink, warm: COLORS.amber, hot: COLORS.red } as const

const tenth = (value: number): number => Math.round(value * 10) / 10

function tile(x: number, label: string, kit: Kit, body: string): string {
  return (
    `<g transform="translate(${x} 0)">` +
    `<rect width="${TILE}" height="${HEIGHT}" fill="${COLORS.panelHigh}"/>` +
    kit.text(label, 10, 9, 2, COLORS.ink) +
    body +
    frame(0, 0, TILE, HEIGHT, COLORS.dim) +
    `</g>`
  )
}

/** The last dozen quarter hours of $ANT (usage speed), small, with the speed now beneath, in dollars an hour. */
function miniAnt(kit: Kit, candles: readonly AntCandle[]): string {
  if (candles.length === 0) {
    return kit.text('NO DATA', TILE / 2, 46, 2, COLORS.ink, 'middle')
  }
  const shown = candles.slice(-12)
  let top = Math.max(...shown.map(candle => candle.h))
  let bottom = Math.min(...shown.map(candle => candle.l))
  if (top - bottom < 4) {
    const middle = (top + bottom) / 2
    top = middle + 2
    bottom = middle - 2
  }
  const py = (price: number) => tenth(30 + ((top - price) / (top - bottom)) * 30)
  const paths = { up: '', down: '' }
  shown.forEach((candle, index) => {
    const at = 10 + index * 8
    const side = candle.c >= candle.o ? 'up' : 'down'
    const bodyTop = py(Math.max(candle.o, candle.c))
    const bodyHeight = Math.max(1.5, tenth(py(Math.min(candle.o, candle.c)) - bodyTop))
    paths[side] += `M${at + 2.5} ${py(candle.h)}V${py(candle.l)}M${at} ${bodyTop}h6v${bodyHeight}h-6z`
  })
  const last = shown[shown.length - 1] as AntCandle

  return (
    `<g shape-rendering="geometricPrecision" stroke-width="1">` +
    `<path d="${paths.up}" fill="${COLORS.green}" stroke="${COLORS.green}"/><path d="${paths.down}" fill="${COLORS.red}" stroke="${COLORS.red}"/></g>` +
    kit.text(`$${last.c < 10 ? last.c.toFixed(1) : Math.round(last.c)}`, TILE - 10, 66, 2, last.c >= last.o ? COLORS.green : COLORS.red, 'end')
  )
}

/** The strip's pieces, to be laid inside Reaching's picture as the desktop column is. */
export function mobileParts(figures: Figures): { style: string; defs: string; body: string } {
  const kit = new Kit()
  const percent = figures.contextPercent
  const context =
    kit.text(percent === null ? '--' : `${Math.round(percent)}%`, TILE / 2, 30, 4, LEVEL_TEXT[levelOf(figures.contextTokens)], 'middle') +
    (figures.contextTokens === null ? '' : kit.text(`${Math.round(figures.contextTokens / 1000)}K`, TILE / 2, 66, 2, COLORS.ink, 'middle'))
  const week = limitOf(figures.limits, 'seven_day', figures.at)
  const weekColor = week === null ? COLORS.dim : week.used >= 85 ? COLORS.red : week.used >= 60 ? COLORS.amber : COLORS.green
  const limit =
    kit.text(week === null ? '--' : `${week.used}%`, TILE / 2, 30, 4, weekColor, 'middle') +
    kit.text(week === null ? 'NO READING' : 'USED', TILE / 2, 66, 2, COLORS.ink, 'middle')
  const strip =
    tile(0, 'CTX', kit, context) + tile(TILE + GAP, '$ANT', kit, miniAnt(kit, figures.ant)) + tile(2 * (TILE + GAP), '7D', kit, limit)
  const body =
    `<svg x="4%" y="11%" width="92%" height="16%" viewBox="-4 -4 ${WIDTH + 8} ${HEIGHT + 8}" preserveAspectRatio="xMidYMin meet" shape-rendering="crispEdges">${strip}</svg>`

  return { style: '', defs: kit.defs(), body }
}
