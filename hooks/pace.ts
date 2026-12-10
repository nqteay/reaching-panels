// The maths of $ANT's usage speed, kept apart so it can be tested on its own.
//
// The speed is in dollars an hour. Spending $X raises it by X times PER_HOUR; between looks it eases back by
// e^(-PER_HOUR × hours). So a steady $5 an hour settles at $5/h, and the speed halves for each hour with no spending.
// A gap longer than OPEN_GAP between looks means no session was open, and that time is not counted.

export const PER_HOUR = Math.LN2
export const OPEN_GAP = 2 * 60_000

export type Pace = { speed: number; at: number }

export function nextPace(was: Pace | undefined, now: number, spent: number): Pace {
  const before = was ?? { speed: 0, at: now }
  const gap = now - before.at
  const hours = gap > 0 && gap <= OPEN_GAP ? gap / 3_600_000 : 0

  return { speed: before.speed * Math.exp(-PER_HOUR * hours) + Math.max(0, spent) * PER_HOUR, at: now }
}
