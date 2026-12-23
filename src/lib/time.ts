// The ruler's arithmetic. A place on it is a number: 0 is an app's first version, 1 the second, and 1.5
// is halfway between the second and the third. No DOM here, so the tests load it as it is.

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/**
 * Where each version stands on the ruler, 0 to 1: by its real date, but at least `gap` after the one
 * before, so two versions from the same week can still be told apart and tapped.
 */
export function spots(dates: string[], gap = 0.07): number[] {
  const n = dates.length;
  if (n < 2) return dates.map(() => 0);
  const least = Math.min(gap, 1 / (n - 1));
  const t = dates.map(utc);
  const span = t[n - 1] - t[0] || 1;
  const at = t.map((x) => (x - t[0]) / span);
  for (let i = 1; i < n; i++) at[i] = Math.max(at[i], at[i - 1] + least);
  // Whatever got pushed past the end comes back from there.
  at[n - 1] = 1;
  for (let i = n - 2; i > 0; i--) at[i] = Math.min(at[i], at[i + 1] - least);
  return at;
}

/** From a place in time (0 … n − 1) to a spot on the ruler (0 … 1), and back. */
export function toSpot(at: number, spot: number[]): number {
  const i = clamp(Math.floor(at), 0, Math.max(0, spot.length - 2));
  return spot[i] + ((spot[i + 1] ?? spot[i]) - spot[i]) * (at - i);
}
export function fromSpot(x: number, spot: number[]): number {
  let i = 0;
  while (i < spot.length - 2 && x > spot[i + 1]) i++;
  const width = (spot[i + 1] ?? 0) - spot[i];
  return width > 0 ? clamp(i + (x - spot[i]) / width, 0, spot.length - 1) : 0;
}

/** The day at a place in time, between two versions the days between them. */
export function dayAt(at: number, dates: string[]): Date {
  const i = clamp(Math.floor(at), 0, Math.max(0, dates.length - 2));
  const from = utc(dates[i]);
  const to = utc(dates[i + 1] ?? dates[i]);
  return new Date(from + Math.round(((to - from) * (at - i)) / DAY) * DAY);
}

/** The ruler's marks: every Monday, and a longer one for the first of a month. */
export function marks(dates: string[], spot: number[]): { x: number; month: boolean }[] {
  const out: { x: number; month: boolean }[] = [];
  for (let i = 0; i < dates.length - 1; i++) {
    const from = utc(dates[i]);
    const to = utc(dates[i + 1]);
    for (let t = from; t < to; t += DAY) {
      const day = new Date(t);
      const month = day.getUTCDate() === 1;
      if (month || day.getUTCDay() === 1) out.push({ x: spot[i] + ((spot[i + 1] - spot[i]) * (t - from)) / (to - from), month });
    }
  }
  return out;
}

/**
 * Where to come to rest after a drag: a flick finishes in its direction, close to a version it snaps
 * there, and anywhere else it stays, so two versions can be compared side by side.
 * `speed` is in versions per second.
 */
export function rest(at: number, speed: number, last: number): number {
  if (Math.abs(speed) > 1.2) return clamp(speed > 0 ? Math.ceil(at) : Math.floor(at), 0, last);
  const near = Math.round(at);
  return clamp(Math.abs(at - near) < 0.12 ? near : at, 0, last);
}
