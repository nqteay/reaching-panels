// Reaching with info panels: Reaching's picture (artwork by @samdape, from neverblinks/backdrops) underneath, and a
// column of live panels over it in the top right, adapted from Spider Terminal (MIT, kunal202426): context, turn,
// cost, $ANT, git, usage, session and terminal. One picture (merge.ts): the app holds a backdrop of two stacked
// pictures still. The panels are drawn again only when a figure really changes: the app shows a redraw as a flash.

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { AntCandle, FeedLine, GitInfo, Tally, Watch, Work } from '../types'
import { type Figures, NO_FIGURES, signature } from './figures'
import { readGit } from './gitinfo'
import { makeColors } from './make-colors.js'
import { compactScene, mergeColumn, mergeScene } from './merge'
import { mobileParts } from './mobile'
import { type Pace, nextPace } from './pace'
import { SCENE as CLEAR } from './scene-reaching.js'
import { SCENE as CLASSIC } from './scene-reaching-classic.js'

const COMMAND = 'reaching-panels'
const POLL_MS = 20_000
const CHOICE_KEY = 'choice'

const ACTIVITY = { plugin: 'reaching-panels', key: 'activity' } as const
const TALLY = { plugin: 'reaching-panels', key: 'tally' } as const
const DRAWN = { plugin: 'reaching-panels', key: 'drawn' } as const
const WORK = { plugin: 'reaching-panels', key: 'work' } as const
const FEED = { plugin: 'reaching-panels', key: 'feed' } as const

const watch = atom(ACTIVITY, { phase: 'idle', startedAt: 0, toolCalls: 0 } as Watch)
const work = atom(WORK, { files: [], calls: 0, failed: 0 } as Work)
const feed = atom(FEED, [] as FeedLine[])
/** How many lines the terminal window keeps. */
const FEED_LINES = 4

const base = (path: string): string => path.split('/').pop() ?? path

/** A tool call as a short shell-like line: the tool and what it worked on. */
function commandLine(tool: string, input: Record<string, unknown>): string {
  const text = (key: string): string => (typeof input[key] === 'string' ? (input[key] as string) : '')
  const name = tool.startsWith('mcp__') ? (tool.split('__').pop() ?? tool) : tool
  const subject =
    text('file_path') !== '' ? base(text('file_path'))
    : text('notebook_path') !== '' ? base(text('notebook_path'))
    : text('command') !== '' ? text('command').split('\n')[0] ?? ''
    : text('pattern') !== '' ? text('pattern')
    : text('url') !== '' ? text('url').replace(/^https?:[/][/]/, '')
    : text('description')

  return `${name} ${subject}`.replace(/\s+/g, ' ').trim().slice(0, 40)
}

/** The tools that change a file, and where each names it. */
const EDITORS: Record<string, string> = { Edit: 'file_path', MultiEdit: 'file_path', Write: 'file_path', NotebookEdit: 'notebook_path' }

// Reaching's own colors: black and white like a dot-matrix sign.
const { theme, problems } = makeColors({
  label: 'Reaching',
  only: 'dark',
  codeTheme: { dark: 'vesper' },
  roles: { accent: '#d8dde6', danger: '#e0675e', success: '#7fbf8e', warning: '#d6ad62', pro: '#9aa8c4' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#000000',
        'surface-1': '#0a0a0a',
        'surface-2': '#111111',
        'surface-3': '#171717',
        'text-primary': '#f4f4f4',
        'text-secondary': '#c9c9c9',
        'text-muted': '#ababab',
      },
    },
  },
})

type Version = 'clear' | 'classic'

const VERSIONS: Record<Version, { scene: string; source: string; title: string; opacity: number }> = {
  clear: { scene: 'reaching-panels', source: CLEAR, title: 'Reaching with panels', opacity: 0.72 },
  classic: { scene: 'reaching-panels-classic', source: CLASSIC, title: 'Reaching Classic with panels', opacity: 0.65 },
}

const lookOf = (version: Version): ThemeSetArgs => ({
  colors: theme,
  backdrop: { scene: VERSIONS[version].scene, glass: { blur: 0, tint: '#000000', opacity: VERSIONS[version].opacity } },
  overrideColorScheme: 'dark',
})

const ALT_HANDS = 'Two hands reaching toward each other, drawn in dots that turn to ASCII as a wave passes'
const ALT_PANELS = 'A column of pixel panels showing context, turn time, cost, a candle chart, git status and usage'

// The backdrop hook must answer at once, so it draws from this snapshot and never reads anything itself.
let latest: Figures = NO_FIGURES
let built: { from: Figures; scene: string; source: string } | undefined
let builtPhone: { from: Figures; scene: string; source: string } | undefined
let lastKey = ''
const compacted = new Map<string, string>()

function compactOf(entry: { scene: string; source: string }): string {
  let compact = compacted.get(entry.scene)
  if (compact === undefined) {
    compact = compactScene(entry.source)
    compacted.set(entry.scene, compact)
  }

  return compact
}

/** The phone's picture: Reaching with the slim strip of three tiles across the top. */
function phoneSource(entry: { scene: string; source: string }): string {
  if (builtPhone?.from !== latest || builtPhone.scene !== entry.scene) {
    builtPhone = { from: latest, scene: entry.scene, source: mergeScene(compactOf(entry), mobileParts(latest)) }
  }

  return builtPhone.source
}

function sceneSource(entry: { scene: string; source: string }): string {
  if (built?.from !== latest || built.scene !== entry.scene) {
    built = { from: latest, scene: entry.scene, source: mergeColumn(compactOf(entry), latest) }
  }

  return built.source
}

let version: Version = 'clear'
let isDrawn = false
let wantsTheme = true

async function show($: EngineInterface): Promise<string> {
  const unpainted = problems.find(problem => problem.startsWith("Desktop won't paint"))
  if (unpainted !== undefined) {
    return unpainted
  }
  wantsTheme = true
  const set = await $.theme.set(lookOf(version))
  isDrawn = set.isDrawn

  return set.isDrawn ? `${VERSIONS[version].title} is on.` : `${VERSIONS[version].title} is set, but this window does not draw it: ${set.reason}`
}

let figuresProblem: string | null = null
let gitProblem: string | null = null

const describe = (error: unknown): string => (error instanceof Error ? error.message : String(error))

// $ANT: your usage speed in dollars an hour, as 15-minute candles kept for a week in the mod's store, so it carries
// across sessions. The speed is one pace all sessions share: each adds what it has spent since it last looked, and
// the pace eases back towards the spending of the last hour or so. Time with no session open does not count, so the
// next session starts from where the last one left off instead of from a crash to zero.
const ANT_KEY = 'speed-candles'
const PACE_KEY = 'pace'
/** How long one candle covers. The chart groups them into longer ones as the week fills. */
const BUCKET = 15 * 60_000
/** A week of quarter hours. */
const ANT_KEEP = 7 * 96

const isCandle = (value: unknown): value is AntCandle =>
  typeof value === 'object' && value !== null && ['t', 'o', 'h', 'l', 'c', 'v'].every(key => typeof (value as Record<string, unknown>)[key] === 'number')

async function loadAnt($: EngineInterface): Promise<AntCandle[]> {
  const stored = await $.store.get(ANT_KEY)

  return Array.isArray(stored) ? stored.filter(isCandle).slice(-ANT_KEEP) : []
}

/** Takes a reading into this quarter hour's candle, opening one at the last close when it is new. */
function priced(candles: AntCandle[], now: number, reading: number): AntCandle[] {
  const quarter = Math.floor(now / BUCKET) * BUCKET
  const last = candles[candles.length - 1]
  if (last !== undefined && last.t === quarter) {
    return [...candles.slice(0, -1), { ...last, h: Math.max(last.h, reading), l: Math.min(last.l, reading), c: reading }]
  }
  const open = last?.c ?? reading

  return [...candles, { t: quarter, o: open, h: Math.max(open, reading), l: Math.min(open, reading), c: reading, v: 0 }].slice(-ANT_KEEP)
}

/** What this session had spent when it last looked; a reload or a /clear starts it over. */
let spentBefore: { startedAt: number; usd: number } | undefined

/** The shared pace, moved on to now with what this session spent since it last looked, in dollars an hour. */
async function stepPace($: EngineInterface, now: number, usage: { startedAt: number; cost?: { usd: number } }): Promise<number> {
  const usd = usage.cost?.usd
  let spent = 0
  if (usd !== undefined) {
    if (spentBefore !== undefined && spentBefore.startedAt === usage.startedAt && usd >= spentBefore.usd) {
      spent = usd - spentBefore.usd
    }
    spentBefore = { startedAt: usage.startedAt, usd }
  }
  const stored = await $.store.get(PACE_KEY)
  const was =
    typeof stored === 'object' && stored !== null && typeof (stored as { speed?: unknown }).speed === 'number' && typeof (stored as { at?: unknown }).at === 'number'
      ? (stored as Pace)
      : undefined
  const pace = nextPace(was, now, spent)
  await $.store.set(PACE_KEY, pace)

  return Math.round(pace.speed * 100) / 100
}

async function recordAnt($: EngineInterface, now: number, usage: { startedAt: number; cost?: { usd: number } }): Promise<AntCandle[]> {
  const candles = await loadAnt($)
  if (usage.cost === undefined) {
    return candles
  }
  const next = priced(candles, now, await stepPace($, now, usage))
  if (JSON.stringify(next[next.length - 1]) !== JSON.stringify(candles[candles.length - 1])) {
    await $.store.set(ANT_KEY, next)
  }

  return next
}

/** A tool call adds to this quarter hour's volume, once $ANT has a candle. */
async function addVolume($: EngineInterface, now: number): Promise<void> {
  const candles = await loadAnt($)
  const last = candles[candles.length - 1]
  if (last === undefined) {
    return
  }
  const quarter = Math.floor(now / BUCKET) * BUCKET
  const current = last.t === quarter ? last : { t: quarter, o: last.c, h: last.c, l: last.c, c: last.c, v: 0 }
  const rest = last.t === quarter ? candles.slice(0, -1) : candles
  await $.store.set(ANT_KEY, [...rest, { ...current, v: current.v + 1 }].slice(-ANT_KEEP))
}

async function collect($: EngineInterface): Promise<Figures> {
  const now = await $.clock.now()
  const usage = await $.session.usage()
  const { value: activity } = await $.state.get(ACTIVITY)
  const { value: tally } = await $.state.get(TALLY)
  const { value: drawn } = await $.state.get(DRAWN)
  const done = await read($, work)
  const lines = await read($, feed)
  let ant: AntCandle[] = []
  try {
    ant = await recordAnt($, now, usage)
  } catch {
    // $ANT is only for show: without it the chart says it has no reading
  }
  let git: GitInfo | null = null
  try {
    git = await readGit($)
    gitProblem = null
  } catch (error) {
    gitProblem = describe(error)
  }
  const isWorking = activity?.phase === 'working'

  return {
    at: now,
    isWorking,
    turnSeconds: isWorking && activity ? Math.max(0, (now - activity.startedAt) / 1000) : 0,
    lastTurnSeconds: tally?.lastTurnSeconds ?? 0,
    tools: isWorking ? (activity?.toolCalls ?? 0) : (tally?.lastTurnTools ?? 0),
    contextTokens: usage.context.tokens ?? null,
    contextPercent: usage.context.percent ?? null,
    contextWindow: usage.context.window,
    limits: usage.rateLimits.map(limit => ({ ...limit })),
    usd: usage.cost?.usd ?? null,
    git,
    lastActiveAt: tally?.lastReplyAt ?? null,
    previous: { contextPercent: drawn?.contextPercent ?? null, usd: drawn?.usd ?? null },
    ant,
    feed: lines,
    work: { files: done.files.length, lastFile: done.files.at(-1) ?? null, calls: done.calls, failed: done.failed },
  }
}

async function redraw($: EngineInterface, force: boolean): Promise<void> {
  const figures = await collect($)
  const key = signature(figures)
  if (!force && key === lastKey) {
    return
  }
  lastKey = key
  latest = figures
  await $.state.set(DRAWN, { contextPercent: figures.contextPercent, usd: figures.usd })
  $.ui.invalidate('ui.render')
}

async function refreshFigures($: EngineInterface, force: boolean): Promise<void> {
  try {
    await redraw($, force)
    figuresProblem = null
  } catch (error) {
    figuresProblem = describe(error)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await $.command.register({
      name: COMMAND,
      description: 'Reaching with info panels: clear (default), classic, off, or status',
      argumentHint: '[clear | classic | off | status]',
    })
    const stored = await $.store.get(CHOICE_KEY)
    if (stored === 'off') {
      wantsTheme = false
      return result
    }
    version = stored === 'classic' ? 'classic' : 'clear'
    await show($).catch(() => undefined)
    await refreshFigures($, true)
    $.clock.every(POLL_MS, () => {
      if (wantsTheme && !isDrawn) {
        void show($).catch(() => undefined)
      }
      void refreshFigures($, false)
    })

    return result
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      const now = await $.clock.now()
      await update($, watch, () => ({ phase: 'working', startedAt: now, toolCalls: 0 }))
      await refreshFigures($, true)
    }

    return next(e)
  })

  // A fault in the theme must never get in the way of a tool call.
  on('tool.call', async ($, e, next) => {
    await update($, watch, was => ({ ...was, toolCalls: was.toolCalls + 1 }))
    const result = await next(e)
    // After the call: count it, and the file it changed. A fault here only loses the count.
    try {
      const failed = 'deny' in result || result.isError === true
      const key = EDITORS[e.tool]
      const named = key === undefined ? undefined : (e as Record<string, unknown>)[key]
      const path = typeof named === 'string' && !failed ? named : null
      await update($, work, was => ({
        files: path === null ? was.files : [...was.files.filter(one => one !== path), path].slice(-200),
        calls: was.calls + 1,
        failed: was.failed + (failed ? 1 : 0),
      }))
      await update($, feed, was => [...was, { text: commandLine(e.tool, e as Record<string, unknown>), ok: !failed }].slice(-FEED_LINES))
      await addVolume($, await $.clock.now())
    } catch {
      // the count is only for show
    }

    return result
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      const now = await $.clock.now()
      const was = await read($, watch)
      const tally: Tally = {
        lastTurnSeconds: Math.round((now - was.startedAt) / 1000),
        lastTurnTools: was.toolCalls,
        lastReplyAt: now,
      }
      await update($, watch, () => ({ phase: 'idle', startedAt: 0, toolCalls: was.toolCalls }))
      await $.state.set(TALLY, tally)
      await refreshFigures($, true)
    }

    return next(e)
  })

  // A new session starts before its window attaches, and the theme set then is not drawn.
  on('session.attach', { surface: 'desktop' }, async ($, e, next) => {
    const result = await next(e)
    if (wantsTheme) {
      await show($).catch(() => undefined)
    }

    return result
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    if (word === 'off') {
      await $.store.set(CHOICE_KEY, 'off')
      await $.theme.clear()
      wantsTheme = false
      isDrawn = false

      return { text: `Reaching with panels is off, here and in new sessions. /${COMMAND} turns it on again.` }
    }
    if (word === 'on') {
      // the version last chosen
    } else if (word === 'clear' || word === 'classic') {
      version = word
    } else if (word !== '' && word !== 'status') {
      return { text: `Unknown "${e.args.trim()}". Use /${COMMAND}, /${COMMAND} clear, /${COMMAND} classic, /${COMMAND} off or /${COMMAND} status.` }
    }
    await $.store.set(CHOICE_KEY, version)
    const shown = await show($)
    await refreshFigures($, true)
    if (word !== 'status') {
      return { text: `${shown} It stays on in new sessions.` }
    }

    return {
      text: [
        shown,
        `figures: ${figuresProblem ?? 'ok'}`,
        `git: ${gitProblem ?? (latest.git === null ? 'none (not a git folder)' : 'ok')}`,
        `$ANT: ${latest.ant.length} 15-minute candle${latest.ant.length === 1 ? '' : 's'} of usage speed${latest.ant.length === 0 ? ' (no cost reading yet)' : `, now $${latest.ant[latest.ant.length - 1]?.c}/h`}`,
        `last drawn: ${latest.at === 0 ? 'never' : new Date(latest.at).toLocaleTimeString()}`,
        `picture: ${built === undefined ? 'not drawn yet' : `${built.source.length} of 131072 characters${built.source.includes('translate(0 ') ? '' : ' (too big for the panels, so Reaching alone)'}`}`,
      ].join('\n'),
    }
  }).catch(() => ({ text: `Reaching with panels hit an error. Run /${COMMAND} again.` }))

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    const entry = Object.values(VERSIONS).find(one => one.scene === e.props.scene)
    if (entry === undefined || e.props.plugin !== COMMAND || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    if (e.surface === 'mobile') {
      return <Svg source={phoneSource(entry)} alt={`${ALT_HANDS}, with tiles for context, $ANT and the 7 day limit across the top`} />
    }

    return <Svg source={sceneSource(entry)} alt={`${ALT_HANDS}, with ${ALT_PANELS.toLowerCase()} in the top right`} />
  })
}
