import { expect, test } from 'claude-code/testing'

import { NO_FIGURES } from './figures'
import { LARGEST, panelParts, panelsSvg } from './panels'
import { compactScene, mergeColumn, mergeScene } from './merge'
import { mobileParts } from './mobile'
import { type Pace, nextPace } from './pace'
import { SCENE as CLEAR } from './scene-reaching.js'
import { SCENE as CLASSIC } from './scene-reaching-classic.js'

function problemsOf(svg: string): string[] {
  const found: string[] = []
  if (svg.length > 131_072) found.push(`over the size limit: ${svg.length}`)
  for (const media of svg.matchAll(/@media[^{]*/g)) {
    if (!media[0].includes('prefers-reduced-motion')) found.push(`media rule: ${media[0]}`)
  }
  for (const url of svg.matchAll(/url\(([^)]*)\)/g)) {
    if (!(url[1] ?? '').startsWith('#')) found.push(`url that is not an id: ${url[0]}`)
  }
  if (svg.includes('data:')) found.push('data: address')
  if (/<(image|foreignObject|script|iframe)/i.test(svg)) found.push('forbidden element')
  if (/\d(vw|vh|vmin|vmax)\b/.test(svg)) found.push('viewport unit')
  if (svg.includes(String.fromCharCode(92))) found.push('backslash')
  if (/\son[a-z]+=/i.test(svg)) found.push('event attribute')
  for (const href of svg.matchAll(/href="([^"]*)"/g)) {
    if (!(href[1] ?? '').startsWith('#')) found.push(`href that is not an id: ${href[0]}`)
  }
  if (/<!--|CDATA/.test(svg)) found.push('comment or CDATA')
  // The app allows five character references and no other, numeric ones included, and refuses the whole picture
  // for any other: a bare ampersand or a reference such as the one for an arrow.
  for (const reference of svg.matchAll(/&([^;\s&<]*)(;?)/g)) {
    if (reference[2] !== ';' || !['amp', 'lt', 'gt', 'quot', 'apos'].includes(reference[1] ?? '')) {
      found.push(`character reference the app refuses: ${reference[0]}`)
    }
  }

  // Well formed: every tag closes in the order it opened.
  const stack: string[] = []
  for (const tag of svg.matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*?(\/?)>/g)) {
    const [, closing, name, selfClosing] = tag
    if (selfClosing === '/') continue
    if (closing === '/') {
      if (stack.pop() !== name) found.push(`tag closed out of order: ${name}`)
    } else {
      stack.push(name ?? '')
    }
  }
  if (stack.length > 0) found.push(`tags left open: ${stack.join(',')}`)

  return found
}


test('the panels picture stays under the app limit, empty and full', async () => {
  expect(panelsSvg(NO_FIGURES).length).toBeLessThan(LARGEST)
  const busy = {
    ...NO_FIGURES,
    at: Date.now(),
    isWorking: true,
    turnSeconds: 754,
    tools: 37,
    contextTokens: 412_000,
    contextPercent: 41,
    contextWindow: 1_000_000,
    usd: 18.42,
    limits: [
      { kind: 'five_hour', percentUsed: 62, resetsAt: new Date(Date.now() + 3_600_000).toISOString() },
      { kind: 'seven_day', percentUsed: 88, resetsAt: new Date(Date.now() + 86_400_000).toISOString() },
    ],
    git: {
      tree: '/x', branch: 'main', hasRemote: true, hasUpstream: true, ahead: 2, behind: 1,
      base: null, baseAhead: 0, baseBehind: 0, dirty: 5, lastActiveAt: null,
    },
    lastActiveAt: Date.now() - 600_000,
  }
  const full = panelsSvg(busy)
  expect(full.length).toBeLessThan(LARGEST)
  expect(full).toContain('<svg')
  expect(problemsOf(full)).toEqual([])
  expect(problemsOf(panelsSvg(NO_FIGURES))).toEqual([])
  expect(full).toContain('class="hgTop"')
  expect(full).not.toContain('class="blink"')
})

const BUSY = {
  ...NO_FIGURES,
  at: Date.now(),
  isWorking: true,
  turnSeconds: 754,
  tools: 37,
  contextTokens: 412_000,
  contextPercent: 41,
  contextWindow: 1_000_000,
  usd: 118.42,
  limits: [
    { kind: 'five_hour', percentUsed: 62, resetsAt: new Date(Date.now() + 3_600_000).toISOString() },
    { kind: 'seven_day', percentUsed: 88, resetsAt: new Date(Date.now() + 86_400_000).toISOString() },
  ],
  git: {
    tree: '/x', branch: 'feature/a-very-long-branch-name-here', hasRemote: true, hasUpstream: true, ahead: 12, behind: 31,
    base: 'main', baseAhead: 4, baseBehind: 9, dirty: 125, lastActiveAt: null,
  },
  lastActiveAt: Date.now() - 600_000,
  work: { files: 128, lastFile: '/Users/x/a-really-long-file-name-for-testing.tsx', calls: 1234, failed: 17 },
  feed: [
    { text: 'Bash claude plugin test /Users/anon/.claude/dev-mods/a97fdba6', ok: true },
    { text: 'Edit backdrop.test.tsx', ok: true },
    { text: 'Read windows.ts', ok: true },
    { text: 'Bash python3 -I - /Users/anon/very/long/path/here', ok: false },
    { text: 'Write a-really-long-file-name-for-testing.tsx', ok: true },
  ],
  ant: Array.from({ length: 48 }, (_, index) => ({ t: index * 3_600_000, o: 40 + index * 0.37, h: 41.2 + index * 0.37, l: 39.1 + index * 0.37, c: 40.6 + index * 0.37, v: 37 + index })),
}

for (const [name, scene] of [['clear', CLEAR], ['classic', CLASSIC]] as const) {
  test(`Reaching ${name} and the panels fit in one picture that keeps the app's rules`, () => {
    const compact = compactScene(scene)
    expect(compact.length).toBeLessThan(scene.length - 10_000)
    // The same number of dot strokes is drawn, as paths or as uses of a shared one.
    const strokes = (svg: string) => (svg.match(/<path class=/g)?.length ?? 0) + (svg.match(/<use href="#u/g)?.length ?? 0)
    expect(strokes(compact)).toBe(scene.match(/<path /g)?.length ?? 0)
    expect(compact).not.toContain('transform="skewX')
    expect(compact).toContain(':where(.rp) path{')
    expect(compact).not.toMatch(/(<style>|\})path\{/)
    for (const figures of [NO_FIGURES, BUSY]) {
      const merged = mergeColumn(compact, figures)
      expect(merged.length).toBeLessThanOrEqual(LARGEST)
      expect(merged.length).toBeGreaterThan(compact.length)
      expect(problemsOf(merged)).toEqual([])
    }
  })
}

test('the backdrop draws one picture on desktop', async ($, on) => {
  on('command.register', () => ({ value: { command: 'reaching-panels' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({
    plugin: 'reaching-panels',
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: 'reaching-panels', plugin: 'reaching-panels', glass: { blur: 0, tint: '#000000', opacity: 0.72 } },
  })
  const picture = await ui.find({ type: 'Svg' })
  expect(String(picture?.props.alt)).toMatch(/hands/)
  expect(picture?.props.source).toContain(' x0"')
  expect(picture?.props.source).toContain('<use href="#u0"')
  await ui.unmount()
})

test('the session box counts edited files once each, every call, and failures', async ($, on) => {
  on('command.register', () => ({ value: { command: 'reaching-panels' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', (_, e) => (e.tool === 'Bash' ? { result: {}, isError: true } : { result: {} }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  let last: unknown
  let lines: unknown
  on('state.set', ($, e, next) => {
    if (e.key === 'work') {
      last = e.value
    }
    if (e.key === 'feed') {
      lines = e.value
    }
    return next(e)
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Edit', file_path: '/a/one.ts', old_string: 'x', new_string: 'y' })
  await $.tool.call({ tool: 'Write', file_path: '/a/two.ts', content: 'z' })
  await $.tool.call({ tool: 'Edit', file_path: '/a/one.ts', old_string: 'y', new_string: 'x' })
  await $.tool.call({ tool: 'Bash', command: 'false' })

  const value = last as { files: string[]; calls: number; failed: number } | undefined
  expect(value?.files).toEqual(['/a/two.ts', '/a/one.ts'])
  expect(value?.calls).toBe(4)
  expect(value?.failed).toBe(1)
  expect(lines).toEqual([
    { text: 'Edit one.ts', ok: true },
    { text: 'Write two.ts', ok: true },
    { text: 'Edit one.ts', ok: true },
    { text: 'Bash false', ok: false },
  ])
})

test('$ANT records usage speed into 15-minute candles, with tool calls as volume', async ($, on) => {
  on('command.register', () => ({ value: { command: 'reaching-panels' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1_000_000_000 }))
  on('clock.every', () => ({ value: undefined }))
  const store: Record<string, unknown> = { 'speed-candles': [{ t: 1_000_000_000 - 5 * 3_600_000, o: 3, h: 4, l: 3, c: 4, v: 3 }], pace: { speed: 4, at: 1_000_000_000 - 30_000 } }
  on('store.get', (_, e) => ({ value: store[e.key] }))
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('session.usage', () => ({
    value: { startedAt: 0, context: { tokens: 1000, percent: 1, window: 1_000_000 }, rateLimits: [], cost: { usd: 2.5 } },
  }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  const candles = store['speed-candles'] as { o: number; c: number; v: number }[]
  const last = candles[candles.length - 1]
  // A new quarter hour opens at the last close; 30 seconds of easing takes the speed just under $4/h.
  expect(candles.length).toBe(2)
  expect(last?.o).toBe(4)
  expect(last?.c).toBeLessThan(4)
  expect(last?.c).toBeGreaterThan(3.9)
  expect(last?.v).toBe(1)
})

test('the speed settles at what you spend an hour, eases when you stop, and ignores time with Claude closed', () => {
  let pace: Pace | undefined
  let now = 0
  for (let tick = 0; tick < 3 * 180; tick += 1) {
    now += 20_000
    pace = nextPace(pace, now, 5 / 180)
  }
  expect(pace!.speed).toBeGreaterThan(4.3)
  expect(pace!.speed).toBeLessThan(5.2)
  const busy = pace!.speed
  for (let tick = 0; tick < 180; tick += 1) {
    now += 20_000
    pace = nextPace(pace, now, 0)
  }
  expect(Math.abs(pace!.speed - busy / 2)).toBeLessThan(0.05)
  const quiet = pace!.speed
  pace = nextPace(pace, now + 10 * 3_600_000, 0)
  expect(Math.abs(pace.speed - quiet)).toBeLessThan(0.00001)
})

test('the phone gets Reaching with the slim strip, inside the limit and the rules', async ($, on) => {
  for (const figures of [NO_FIGURES, BUSY]) {
    const merged = mergeScene(compactScene(CLEAR), mobileParts(figures))
    expect(merged.length).toBeLessThanOrEqual(LARGEST)
    expect(merged).toContain('y="11%"')
    expect(problemsOf(merged)).toEqual([])
  }
  on('command.register', () => ({ value: { command: 'reaching-panels' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'mobile', isInteractive: true })
  const ui = await $.ui.mount({
    plugin: 'reaching-panels',
    surface: 'mobile',
    component: 'Backdrop',
    props: { scene: 'reaching-panels', plugin: 'reaching-panels', glass: { blur: 0, tint: '#000000', opacity: 0.72 } },
  })
  const picture = await ui.find({ type: 'Svg' })
  expect(String(picture?.props.alt)).toMatch(/tiles/)
  expect(picture?.props.source).toContain('y="11%"')
  await ui.unmount()
})

test('the terminal fits in a busy session, and only an extreme one loses it, never the whole column', () => {
  const busy = { ...BUSY, git: { ...BUSY.git, branch: 'main', dirty: 6 }, work: { ...BUSY.work, lastFile: '/x/register.tsx' }, feed: BUSY.feed.slice(1) }
  for (const scene of [CLEAR, CLASSIC]) {
    const compact = compactScene(scene)
    const typical = mergeColumn(compact, busy)
    expect(typical).toBe(mergeScene(compact, panelParts(busy)))
    expect(typical).not.toBe(compact)
    const extreme = mergeColumn(compact, BUSY)
    expect(extreme).not.toBe(compact)
    expect(extreme.length).toBeLessThanOrEqual(LARGEST)
    expect(problemsOf(extreme)).toEqual([])
  }
})

test('the panels are signed @NATEAY · @NQTEAY in faint pixel letters under the column, in both versions, within the limit', () => {
  // The @ glyph from its 5 by 7 bitmap: .###. / #...# / #.### / #.#.# / #.### / #.... / .####
  const AT = 'M1 0h3v1h-3zM0 1h1v1h-1zM4 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM0 3h1v1h-1zM2 3h1v1h-1zM4 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM0 5h1v1h-1zM1 6h4v1h-4z'
  for (const figures of [NO_FIGURES, BUSY]) {
    const svg = panelsSvg(figures)
    expect(svg).toContain(`d="${AT}"`)
    // One line in the faint grey, letter by letter; the two spaces are left blank.
    const line = (svg.match(/<g fill="#4a4a4a" transform="[^"]*">(?:<use [^>]*\/>)+<\/g>/g) ?? []).find(group => group.includes('href="#Q"'))
    const letters = [...(line ?? '').matchAll(/href="#([^"]+)"/g)].map(match => match[1])
    expect(letters).toEqual(['_m', 'N', 'A', 'T', 'E', 'A', 'Y', '_n', '_m', 'N', 'Q', 'T', 'E', 'A', 'Y'])
  }
  for (const scene of [CLEAR, CLASSIC]) {
    const merged = mergeColumn(compactScene(scene), BUSY)
    expect(merged).toContain(`d="${AT}"`)
    expect(merged.length).toBeLessThanOrEqual(LARGEST)
    expect(problemsOf(merged)).toEqual([])
  }
})

test('$ANT draws from its first candle, so the current one is seen building', () => {
  const one = { ...NO_FIGURES, at: Date.now(), ant: [{ t: Date.now() - 60_000, o: 3.1, h: 3.4, l: 3, c: 3.3, v: 7 }] }
  const drawn = panelsSvg(one)
  expect(drawn).toContain('stroke-dasharray="2 2"')
  expect(panelsSvg({ ...one, ant: [] })).not.toContain('stroke-dasharray="2 2"')
})
