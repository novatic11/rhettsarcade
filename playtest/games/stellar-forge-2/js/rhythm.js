// Spots autoclickers above 3 taps a second by how the taps are made, in two ways:
//  1. The gaps between taps are all the same. Hands wobble by several milliseconds even when they try not to.
//  2. The button goes down and up like a machine's: at once, or for exactly the same time on every tap. Fast autoclickers
//     need this one, because Windows bunches their clicks up and the gaps stop looking even. Tapping a touchpad also sends
//     instant presses, so this counts only with fairly even gaps or a pace no touchpad tapper keeps up.
// When taps look like that, the watcher keeps checking for a couple more seconds before it decides.
export const RHYTHM = {taps: 16, confirm: 2500, pause: 1500, slowest: 1000 / 3, on: true};
// Average and spread, ignoring the few values most out of line: a tap that hit a comet, or a stutter in the browser.
function measure(list) {
  const s = [...list].sort((a, b) => a - b).slice(1, -2), mean = s.reduce((a, b) => a + b, 0) / s.length;
  return {mean, spread: Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / s.length), mid: s[s.length >> 1]};
}
export function createWatcher() {
  let gaps = [], holds = [], last = null, since = null, caught = false; const down = new Map();
  const clear = () => { gaps = []; holds = []; since = null; caught = false; };
  const add = (list, x) => { list.push(x); if (list.length > RHYTHM.taps) list.shift(); };
  function suspicious() {
    if (gaps.length < RHYTHM.taps) return false; const g = measure(gaps); if (g.mean >= RHYTHM.slowest) return false;
    if (g.spread < Math.min(4, Math.max(1.6, g.mean * .02))) return true;
    if (holds.length < RHYTHM.taps - 2) return false; const h = measure(holds);
    return (h.mid < 8 || h.spread < 1.2) && (g.mean < 120 || g.spread < 6);
  }
  return {
    tap(now, key = 0) { // now: when the tap happened, in milliseconds. Returns true while the taps are a machine's.
      if (!RHYTHM.on) { clear(); last = now; return false; }
      if (last !== null) { const gap = now - last; if (gap > RHYTHM.pause || gap < 0) clear(); else add(gaps, gap); } last = now; down.set(key, now);
      if (!suspicious()) { since = null; caught = false; } else { since ??= now; if (now - since >= RHYTHM.confirm) caught = true; }
      return caught;
    },
    release(now, key = 0) { const at = down.get(key); if (at === undefined) return; down.delete(key); add(holds, Math.max(0, now - at)); },
    state: now => last === null || now - last > RHYTHM.pause || since === null ? 'human' : caught ? 'machine' : 'checking',
  };
}
