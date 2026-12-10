// One picture from two: Reaching's scene with the info column laid over it. The app keeps a backdrop moving only
// as a single picture under 131,072 characters, and Reaching alone is about 118,000, so its scene is first made
// smaller: each path it draws twice (the same dots, once white and once black over it) is drawn once in defs and
// placed twice with <use>, the class on each <use>. Every style those classes set is inherited, so the dots look
// the same. Reaching's bare `path` rule is scoped to its own drawing so it cannot blank the panels' letters, with :where() so it stays as weak as before and its class rules still win.

import type { Figures } from './figures'
import { LARGEST, panelParts } from './panels'

const SHARED_PATH = /<path class="([^"]+)" d="([^"]*)"\/>/g

const TIMED = /\.(([A-Z])\d+)\{animation:([A-Z]) ([^{}]*?) (-?[\d.]+s)\}/g

/**
 * Reaching gives each of its fifty-odd wave steps the same animation and its own delay. Said once per family
 * (`[class^=D]`, which its style already uses for the same groups) with only the delay left on each.
 */
function shareAnimations(style: string): string {
  const families = new Map<string, Set<string>>()
  for (const match of style.matchAll(TIMED)) {
    const [, , letter, name, rest] = match
    if (letter !== name) {
      return style
    }
    const family = families.get(letter ?? '') ?? new Set<string>()
    family.add(rest ?? '')
    families.set(letter ?? '', family)
  }
  if (families.size === 0 || [...families.values()].some(family => family.size !== 1)) {
    return style
  }
  const shared = [...families].map(([letter, family]) => `[class^=${letter}]{animation:${letter} ${[...family][0]}}`).join('')

  return style.replace('<style>', `<style>${shared}`).replace(TIMED, '.$1{animation-delay:$5}')
}

/** Reaching's scene, smaller, with its drawing wrapped in a group of its own. */
export function compactScene(scene: string): string {
  const counts = new Map<string, number>()
  for (const match of scene.matchAll(SHARED_PATH)) {
    const d = match[2] ?? ''
    counts.set(d, (counts.get(d) ?? 0) + 1)
  }
  const ids = new Map<string, string>()
  let defs = ''
  const body = scene.replace(SHARED_PATH, (whole, cls: string, d: string) => {
    if ((counts.get(d) ?? 0) < 2) {
      return whole
    }
    let id = ids.get(d)
    if (id === undefined) {
      id = `u${ids.size}`
      ids.set(d, id)
      defs += `<path id="${id}" d="${d}"/>`
    }

    return `<use href="#${id}" class="${cls}"/>`
  })
  const styleEnd = body.indexOf('</style>') + '</style>'.length
  const end = body.lastIndexOf('</svg>')
  if (styleEnd < '</style>'.length || end < styleEnd) {
    return scene
  }
  const { drawing, rules } = shareSkews(body.slice(styleEnd, end))
  const style = shareAnimations(body.slice(0, styleEnd).replace(/(<style>|\})path\{/g, '$1:where(.rp) path{')).replace(
    '</style>',
    `${rules}</style>`,
  )

  return `${style}<g class="rp"><defs>${defs}</defs>${drawing}</g></svg>`
}

const SKEWED = /<path transform="skewX\((-?\d+(?:\.\d+)?)\)" class="([^"]+)"/g

/**
 * Reaching slants about 180 strokes with one of four `skewX` transforms. Each slant becomes a short class (`x0`
 * to `x3`) with the same transform in CSS, which on an SVG element turns about the same origin as the attribute.
 */
function shareSkews(drawing: string): { drawing: string; rules: string } {
  const classes = new Map<string, string>()
  const out = drawing.replace(SKEWED, (_, angle: string, cls: string) => {
    let name = classes.get(angle)
    if (name === undefined) {
      name = `x${classes.size}`
      classes.set(angle, name)
    }

    return `<path class="${cls} ${name}"`
  })
  const rules = [...classes].map(([angle, name]) => `.${name}{transform:skewX(${angle}deg)}`).join('')

  return { drawing: out, rules }
}

/**
 * Reaching with the whole column over it; past the app's limit, the column without its terminal; past that still,
 * Reaching alone. The terminal is the part to lose first: the figures matter more than the log.
 */
export function mergeColumn(compact: string, figures: Figures): string {
  const full = mergeScene(compact, panelParts(figures))
  if (full !== compact) {
    return full
  }

  return mergeScene(compact, panelParts(figures, false))
}

/** Reaching with the panels over it, or Reaching alone if together they would pass the app's limit. */
export function mergeScene(compact: string, panels: { style: string; defs: string; body: string }): string {
  const end = compact.lastIndexOf('</svg>')
  const merged = `${compact.slice(0, end)}<style>${panels.style}</style><defs>${panels.defs}</defs>${panels.body}</svg>`

  return merged.length <= LARGEST ? merged : compact
}
