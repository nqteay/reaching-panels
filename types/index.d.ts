export type Watch = {
  phase: 'idle' | 'working'
  startedAt: number
  toolCalls: number
}

/** What the last turn left behind, for the turn dial and the idle counter. */
export type Tally = {
  lastTurnSeconds: number
  lastTurnTools: number
  /** When the last turn ended, ms since epoch. */
  lastReplyAt: number | null
}

/** The figures the backdrop last showed, which the dials glide on from. */
export type Drawn = {
  contextPercent: number | null
  usd: number | null
}

/** What the git window shows, read from the folder the session is in (hooks/gitinfo.ts). */
export type GitInfo = {
  tree: string
  branch: string
  hasRemote: boolean
  hasUpstream: boolean
  ahead: number
  behind: number
  base: string | null
  baseAhead: number
  baseBehind: number
  dirty: number
  lastActiveAt: number | null
}

/** What this session has done with its tools: the files it changed, every call, and the calls that failed. */
export type Work = {
  /** Paths of the files edited or written, oldest first, each once. */
  files: string[]
  calls: number
  failed: number
}

/** One hour of $ANT: the 7 day usage percent at the hour's first, highest, lowest and last reading, and the tool calls made in it. */
export type AntCandle = {
  /** The hour's start, ms since epoch. */
  t: number
  o: number
  h: number
  l: number
  c: number
  v: number
}

/** One line of the terminal window: a tool call as a short command, and whether it went through. */
export type FeedLine = {
  text: string
  ok: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'reaching-panels': {
      activity: Watch
      tally: Tally
      drawn: Drawn
      work: Work
      feed: FeedLine[]
    }
  }
}
