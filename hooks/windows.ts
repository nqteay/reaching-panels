// The windows under the dials, all in the pixel font: git status as a few lines of a shell, usage (how much of
// the rate limits is used and how cold the prompt cache is) and the session's work.

import { COLORS } from './palette'
import { type Figures, fmtDuration, limitOf } from './figures'
import { Kit, frame, round } from './pixel'

export const WINDOW_WIDTH = 340
const TITLE = 26

/** A window: panel, notched edge, a title bar with three squares and the title, all in the pixel font. */
function chrome(kit: Kit, y: number, height: number, title: string, body: string): string {
  return (
    `<g transform="translate(0 ${y})">` +
    `<rect width="${WINDOW_WIDTH}" height="${height}" fill="${COLORS.panel}"/>` +
    `<rect x="3" y="3" width="${WINDOW_WIDTH - 6}" height="${TITLE - 3}" fill="${COLORS.panelHigh}"/>` +
    `<path d="M12 10h8v8h-8z" fill="${COLORS.red}"/><path d="M24 10h8v8h-8z" fill="${COLORS.amber}"/><path d="M36 10h8v8h-8z" fill="${COLORS.green}"/>` +
    kit.text(title, 56, 8, 1.6, COLORS.dim) +
    body +
    frame(0, 0, WINDOW_WIDTH, height, COLORS.edge) +
    `</g>`
  )
}

type Part = { text: string; fill: string }

/** The widest value a line holds, in characters, at the pixel font's size 2. */
const VALUE_CHARS = 18

// A label and its value, each at a fixed place, so the columns line up without spaces to count.
const line = (kit: Kit, row: number, label: Part, value?: Part): string => {
  const y = TITLE + 12 + row * 24

  return kit.text(clip(label.text, 7), 16, y, 2, label.fill) + (value === undefined ? '' : kit.text(clip(value.text, VALUE_CHARS), 104, y, 2, value.fill))
}

function clip(text: string, most: number): string {
  return text.length > most ? `${text.slice(0, most - 1)}~` : text
}

export const GIT_HEIGHT = 136

/** Git, as the output of a shell: branch, how it stands against GitHub and the base branch, and the tree. */
export function gitWindow(kit: Kit, y: number, figures: Figures): string {
  const git = figures.git
  if (git === null) {
    return chrome(kit, y, GIT_HEIGHT, 'git', line(kit, 0, { text: '$ git status', fill: COLORS.green }) + line(kit, 1, { text: 'not a git folder', fill: COLORS.dim }))
  }
  const github: Part = !git.hasRemote
    ? { text: 'no remote', fill: COLORS.dim }
    : !git.hasUpstream
      ? { text: 'not pushed yet', fill: COLORS.amber }
      : { text: `${git.ahead} ahead ${git.behind} behind`, fill: git.behind > 0 ? COLORS.red : git.ahead > 0 ? COLORS.amber : COLORS.green }
  const base: Part =
    git.base === null
      ? { text: 'none', fill: COLORS.dim }
      : { text: `${git.baseAhead} ahead ${git.baseBehind} behind`, fill: git.baseBehind > 0 ? COLORS.amber : COLORS.blue }
  const label = (text: string): Part => ({ text, fill: COLORS.dim })

  return chrome(
    kit,
    y,
    GIT_HEIGHT,
    'git',
    line(kit, 0, label('branch'), { text: git.branch, fill: COLORS.red }) +
      line(kit, 1, label('github'), github) +
      line(kit, 2, label(git.base ?? 'base'), base) +
      line(kit, 3, label('tree'), git.dirty === 0 ? { text: 'clean', fill: COLORS.green } : { text: `${git.dirty} uncommitted`, fill: COLORS.amber }),
  )
}

/** The more of a limit is used, the warmer: green below 60, amber to 85, red past it. */
const usedColor = (used: number): string => (used >= 85 ? COLORS.red : used >= 60 ? COLORS.amber : COLORS.green)

/** Ten squares, lit for how much of a limit is used, the lit ones brightening in a wave, and when it resets. */
function limitRow(kit: Kit, y: number, name: string, limit: ReturnType<typeof limitOf>): string {
  let row = kit.text(name, 16, y, 2, COLORS.dim)
  if (limit === null) {
    return row + kit.text('NO READING', 56, y, 2, COLORS.faint)
  }
  const lit = Math.round(limit.used / 10)
  const color = usedColor(limit.used)
  let on = ''
  let off = ''
  for (let square = 0; square < 10; square += 1) {
    if (square < lit) {
      on += `M${56 + square * 11} ${y + 2}h8v10h-8z`
    } else {
      off += `M${56 + square * 11} ${y + 5}h8v4h-8z`
    }
  }
  row += (on === '' ? '' : `<path class="shimmer" d="${on}" fill="${color}"/>`) + (off === '' ? '' : `<path d="${off}" fill="${COLORS.edgeDim}"/>`)
  row += kit.text(`${limit.used}%`, 172, y, 2, color)
  const reset = limit.resetMs === null ? '' : limit.resetMs <= 0 ? 'RESETTING' : fmtDuration(limit.resetMs).toUpperCase().replace(/ /g, '')
  row += kit.text(reset, 224, y, 2, COLORS.dim)

  return row
}

/** The idle counter: how long since the chat last did anything, counting on by itself, and WARM or COLD. */
function idleRow(kit: Kit, y: number, figures: Figures, warmMs: number): string {
  const idle = figures.lastActiveAt === null ? null : Math.max(0, figures.at - figures.lastActiveAt)
  let row = kit.text('IDLE', 16, y, 2, COLORS.dim)
  if (idle === null) {
    return row + kit.text('NO REPLY YET', 76, y, 2, COLORS.faint)
  }
  const seconds = idle / 1000
  if (idle >= 100 * 3_600_000) {
    row += kit.text('99:59+', 76, y - 4, 3, COLORS.ink)
  } else {
    const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
    const six = digits.slice(0, 6)
    row +=
      kit.counting(digits, 76, y - 4, 3, COLORS.ink, 360_000, seconds) +
      kit.counting(digits, 94, y - 4, 3, COLORS.ink, 36_000, seconds) +
      kit.text(':', 112, y - 4, 3, COLORS.ink) +
      kit.counting(six, 130, y - 4, 3, COLORS.ink, 3600, seconds) +
      kit.counting(digits, 148, y - 4, 3, COLORS.ink, 600, seconds)
  }
  const left = warmMs - idle
  const badge = (text: string, fill: string, extra: string) =>
    `<g ${extra}><rect x="256" y="${y - 4}" width="68" height="20" fill="${fill}"/>${kit.text(text, 290, y + 1, 2, COLORS.void, 'middle')}</g>`
  // The badge turns from WARM to COLD at the moment the cache expires, with no redraw: the cold one is
  // already there at that moment, the warm one steps away.
  if (left > 0) {
    row +=
      badge('WARM', COLORS.amber, `class="expire" style="animation-delay:${round(left / 1000)}s"`) +
      badge('COLD', COLORS.blue, `class="arrive" style="animation-delay:${round(left / 1000)}s"`)
  } else {
    row += badge('COLD', COLORS.blue, '')
  }

  return row
}

export const WORK_HEIGHT = 136

/** The session's work: how many files were changed and the last one, every tool call, and how many failed. */
export function workWindow(kit: Kit, y: number, figures: Figures): string {
  const work = figures.work
  const label = (text: string): Part => ({ text, fill: COLORS.dim })
  const name = work.lastFile === null ? 'none yet' : (work.lastFile.split('/').pop() ?? work.lastFile)

  return chrome(
    kit,
    y,
    WORK_HEIGHT,
    'session',
    line(kit, 0, label('edited'), { text: `${work.files} file${work.files === 1 ? '' : 's'}`, fill: work.files > 0 ? COLORS.ink : COLORS.dim }) +
      line(kit, 1, label('last'), { text: name, fill: work.lastFile === null ? COLORS.dim : COLORS.blue }) +
      line(kit, 2, label('tools'), { text: `${work.calls} call${work.calls === 1 ? '' : 's'}`, fill: COLORS.ink }) +
      line(kit, 3, label('failed'), work.failed === 0 ? { text: '0', fill: COLORS.green } : { text: String(work.failed), fill: COLORS.red }),
  )
}

export const TERMINAL_HEIGHT = 124

/**
 * The terminal: the last four tool calls as shell lines, newest at the foot and brightest, a failed one in red, and
 * a prompt with its cursor under them. Real calls from this session, not a made-up log.
 */
export function terminalWindow(kit: Kit, y: number, figures: Figures): string {
  const scale = 1.6
  const room = 28
  const top = TITLE + 10
  const rows = figures.feed.map((line, index) => {
    const isNewest = index === figures.feed.length - 1
    const color = !line.ok ? COLORS.red : isNewest ? COLORS.ink : COLORS.dim
    const at = top + index * 16

    return kit.text('>', 16, at, scale, COLORS.green) + kit.text(clip(line.text, room), 16 + 12 * scale, at, scale, color)
  })
  const promptAt = top + figures.feed.length * 16
  const prompt =
    figures.feed.length === 0
      ? kit.text('>', 16, top, scale, COLORS.green) + kit.text('WAITING FOR A TOOL CALL', 16 + 12 * scale, top, scale, COLORS.faint)
      : kit.text('>', 16, promptAt, scale, COLORS.green) + `<path d="M${16 + 12 * scale} ${promptAt}h${5 * scale}v${7 * scale}h-${5 * scale}z" fill="${COLORS.ink}"/>`

  return chrome(kit, y, TERMINAL_HEIGHT, 'terminal', rows.join('') + prompt)
}

export const USAGE_HEIGHT = 128

/** Usage: how much of the 7 day and 5 hour limits is used, and idle time with WARM or COLD. */
export function usageWindow(kit: Kit, y: number, figures: Figures, warmMs: number): string {
  const sevenDay = limitOf(figures.limits, 'seven_day', figures.at)
  const fiveHour = limitOf(figures.limits, 'five_hour', figures.at)
  const rule = (at: number) => `<rect x="16" y="${TITLE + at}" width="${WINDOW_WIDTH - 32}" height="2" fill="${COLORS.edgeDim}"/>`

  return chrome(
    kit,
    y,
    USAGE_HEIGHT,
    'usage / % used',
    limitRow(kit, TITLE + 10, '7D', sevenDay) +
      limitRow(kit, TITLE + 32, '5H', fiveHour) +
      rule(54) +
      idleRow(kit, TITLE + 68, figures, warmMs),
  )
}
