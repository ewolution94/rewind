/** How fast a drag was going when it ended, in versions per second, over its last 80 ms. */
export function speedometer(now: () => number = () => performance.now()) {
  let seen: { at: number; t: number }[] = [];
  return {
    reset(at: number) { seen = [{ at, t: now() }]; },
    add(at: number) { seen.push({ at, t: now() }); },
    read(): number {
      const t = now();
      const late = seen.filter((s) => t - s.t <= 80);
      if (late.length < 2) return 0;
      const a = late[0];
      const b = late[late.length - 1];
      return ((b.at - a.at) / Math.max(1, b.t - a.t)) * 1000;
    },
  };
}
