// A minute of made-up music for Pitcher's pictures: a kick, chords and a hi-hat at 128 BPM, the same bytes
// every time. A WAV file in memory, so no real track is needed.
export function beat() {
  const rate = 44100, bar = 240 / 128, n = rate * 60, out = Buffer.alloc(44 + n * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVEfmt ', 8);
  [[16, 16, 4], [1, 20, 2], [1, 22, 2], [rate, 24, 4], [rate * 2, 28, 4], [2, 32, 2], [16, 34, 2]].forEach(([v, at, size]) => out.writeUIntLE(v, at, size));
  out.write('data', 36); out.writeUInt32LE(n * 2, 40);
  const chords = [[110, 220, 261.63, 329.63], [87.31, 174.61, 220, 261.63], [130.81, 196, 261.63, 329.63], [98, 196, 246.94, 293.66]];
  let seed = 1;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
  for (let i = 0; i < n; i++) {
    const t = i / rate, at = Math.floor(t / bar), part = Math.floor(at / 8) % 4; // part 0 is the intro, 2 the break
    const x = t % (bar / 4), hat = (t + bar / 8) % (bar / 4);
    let s = part === 2 ? 0 : 0.6 * Math.sin(2 * Math.PI * (45 * x + 5 * (1 - Math.exp(-x * 30)))) * Math.exp(-x * 7);
    for (const f of chords[at % 4]) s += (part ? 0.1 : 0.05) * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * (part === 2 ? 1 : Math.min(1, x * 4));
    if (part) s += 0.16 * noise() * Math.exp(-hat * 45);
    if (part !== 2 && Math.floor(t / (bar / 4)) % 2) s += 0.25 * noise() * Math.exp(-x * 18);
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s * 0.8)) * 32000), 44 + i * 2);
  }
  return out;
}
