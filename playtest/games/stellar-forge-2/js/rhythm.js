// Spots autoclickers by their timing, never by their speed. Hands always wobble: even a steady drummer drifts by several
// milliseconds from tap to tap. A machine repeats the same gap almost exactly. When a run of taps looks like that, the
// watcher keeps checking for a couple more seconds before it decides, and full pay returns as soon as the rhythm breaks.
export const RHYTHM = {taps: 16, confirm: 2500, pause: 1500, on: true};
export function createWatcher() {
  let gaps = [], last = null, since = null, caught = false;
  const clear = () => { gaps = []; since = null; caught = false; };
  // The spread of the gaps, ignoring the few that are most out of line: a tap that hit a comet or a stutter in the browser.
  const steady = () => {
    if (gaps.length < RHYTHM.taps) return false; const s = [...gaps].sort((a, b) => a - b), k = s.slice(1, -2), mean = k.reduce((a, b) => a + b, 0) / k.length;
    return Math.sqrt(k.reduce((a, b) => a + (b - mean) ** 2, 0) / k.length) < Math.min(4, Math.max(1.6, mean * .02));
  };
  return {
    tap(now) { // now: when the tap happened, in milliseconds. Returns true while the taps are a machine's.
      if (!RHYTHM.on) { clear(); last = now; return false; }
      if (last !== null) { const gap = now - last; if (gap > RHYTHM.pause || gap < 0) clear(); else { gaps.push(gap); if (gaps.length > RHYTHM.taps) gaps.shift(); } } last = now;
      if (!steady()) { since = null; caught = false; } else { since ??= now; if (now - since >= RHYTHM.confirm) caught = true; }
      return caught;
    },
    state: now => last === null || now - last > RHYTHM.pause || since === null ? 'human' : caught ? 'machine' : 'checking',
  };
}
