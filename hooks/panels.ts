// The info column, pinned top right under the toolbar: four dials, a git window and a usage window. It is drawn
// inside Reaching's own picture (merge.ts), as one picture, because the app holds a backdrop of two stacked
// pictures still. Adapted from Spider Terminal's scene.ts (MIT, kunal202426) without its spider, web and terminal.

import { dials } from './dials'
import { type Figures } from './figures'
import { COLORS } from './palette'
import { Kit } from './pixel'
import { GIT_HEIGHT, TERMINAL_HEIGHT, USAGE_HEIGHT, WINDOW_WIDTH, WORK_HEIGHT, gitWindow, terminalWindow, usageWindow, workWindow } from './windows'

const GAP = 12
const DIALS_HEIGHT = 150 * 2 + GAP
const SIDE = 12
/** How long the prompt cache stays warm after the chat last did anything. */
const WARM_MS = 3_600_000
/** The app's limit for one picture. */
export const LARGEST = 131_072

/** How much of the window's width the column takes, in percent. */
const COLUMN_SHARE = 15
/** How much of the window's height it may take: the backdrop shows above the prompt box only. */
const COLUMN_ROOM = 68

const WORK_TOP = DIALS_HEIGHT + GAP + GIT_HEIGHT + GAP + USAGE_HEIGHT + GAP
const TERMINAL_TOP = WORK_TOP + WORK_HEIGHT + GAP
/** The terminal's room is kept even when it is left out, so the column never changes size. */
const COLUMN_HEIGHT = TERMINAL_TOP + TERMINAL_HEIGHT
/** The maker's mark, one faint line under the column's bottom right corner: there if you look, never in the way. */
const SIGNATURE = '@NATEAY · @NQTEAY'

// Smooth motion only: the app holds a picture still when parts of it jump or blink.
const STYLE =
  '.rise{animation:rise 1.6s ease-out both}' +
  '.wave{animation:wave 3s ease-in-out infinite alternate}' +
  '.tick{animation-name:tick;animation-iteration-count:infinite}' +
  '.roll{animation:roll 1.4s ease-out both}' +
  '.hgFlip{transform-box:fill-box;transform-origin:center;animation:hgFlip 9s ease-in-out infinite}' +
  '.hgTop{animation:hgTop 9s steps(8) infinite}' +
  '.hgBottom{animation:hgBottom 9s steps(8) infinite}' +
  '.hgStream{animation:hgFall .5s steps(2) infinite,hgStream 9s linear infinite}' +
  '.shimmer{animation:shimmer 4s ease-in-out infinite}' +
  '.fade{animation:fade .8s ease-out both}' +
  '.expire{animation:expire 1s steps(1) both}' +
  '.arrive{opacity:0;animation:arrive 1s steps(1) both}' +
  '@keyframes rise{from{transform:translateY(var(--from))}to{transform:translateY(0)}}' +
  '@keyframes wave{from{transform:translateX(0)}to{transform:translateX(16px)}}' +
  '@keyframes tick{from{transform:translateY(0)}to{transform:translateY(var(--far))}}' +
  '@keyframes roll{from{transform:translateY(var(--from))}to{transform:translateY(var(--to))}}' +
  '@keyframes hgFlip{0%,88%{transform:rotate(0)}100%{transform:rotate(180deg)}}' +
  '@keyframes hgTop{0%{transform:translateY(0)}86%,100%{transform:translateY(16px)}}' +
  '@keyframes hgBottom{0%{transform:translateY(16px)}86%,100%{transform:translateY(0)}}' +
  '@keyframes hgFall{50%{transform:translateY(2px)}}' +
  '@keyframes hgStream{0%,84%{opacity:1}86%,100%{opacity:0}}' +
  '@keyframes shimmer{50%{opacity:.6}}' +
  '@keyframes fade{from{opacity:0}}' +
  '@keyframes expire{to{opacity:0}}' +
  '@keyframes arrive{to{opacity:1}}' +
  '@media (prefers-reduced-motion: reduce){*{animation:none!important}}'

/** The column's pieces, to be laid inside another picture: its style, its defs and its drawing. */
export function panelParts(figures: Figures, withTerminal = true): { style: string; defs: string; body: string } {
  const kit = new Kit()
  const column =
    dials(kit, figures) +
    gitWindow(kit, DIALS_HEIGHT + GAP, figures) +
    usageWindow(kit, DIALS_HEIGHT + GAP + GIT_HEIGHT + GAP, figures, WARM_MS) +
    workWindow(kit, WORK_TOP, figures) +
    (withTerminal ? terminalWindow(kit, TERMINAL_TOP, figures) : '') +
    kit.text(SIGNATURE, WINDOW_WIDTH, COLUMN_HEIGHT + 2, 1.4, COLORS.faint, 'end')
  const body =
    `<svg x="${100 - COLUMN_SHARE - 1}%" y="7%" width="${COLUMN_SHARE}%" height="${COLUMN_ROOM}%" viewBox="${-SIDE} ${-SIDE} ${WINDOW_WIDTH + 2 * SIDE} ${COLUMN_HEIGHT + 2 * SIDE}" preserveAspectRatio="xMaxYMin meet" overflow="visible" shape-rendering="crispEdges">${column}</svg>`

  return { style: STYLE, defs: kit.defs(), body }
}

/** The column alone, on a clear picture the size of the window: for tests and previews. */
export function panelsSvg(figures: Figures): string {
  const { style, defs, body } = panelParts(figures)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><style>${style}</style><defs>${defs}</defs>${body}</svg>`
}
