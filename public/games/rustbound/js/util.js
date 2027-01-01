export const $ = id => document.getElementById(id);
export const SVG_NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key in attributes) node.setAttribute(key, attributes[key]);
  return node;
}
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key.startsWith('on') || key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}
/** Writes text only when it changed, so idle frames never touch layout. */
export function text(node, value) { if (node && node.textContent !== value) node.textContent = value; }
export function show(node, visible) { if (node && node.hidden === !!visible) node.hidden = !visible; }
export const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const smooth = value => { const p = clamp(value); return p * p * (3 - 2 * p); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
export const fmt = n => n.toFixed(1).replace(/\.0$/, '');
export const money = n => Math.floor(n + 1e-6).toLocaleString('en-US');
export const DEG = 180 / Math.PI;
export const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function toast(message) {
  const node = $('game-toast'); if (!node) return;
  node.textContent = message; node.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => node.hidden = true, 4500);
}
export const typing = event => !!event.target?.closest?.('input:not([type=checkbox]):not([type=range]),textarea,select,[contenteditable="true"]');
export const dialogOpen = () => !!document.querySelector('dialog[open]');
