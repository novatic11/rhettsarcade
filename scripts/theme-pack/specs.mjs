// Every theme in the pack, in Shop order. The 18 original themes live in themes.css / themes-shop.css,
// so this pack holds 82 to make 100 in all.
import {REFERENCES} from './references.mjs';
import {GENERAL} from './general.mjs';
// Drafted but left out because they overlapped too much with others in the set.
const SKIP=new Set(['midnight','monochrome','ember','spring','strawberry','pastel','gruvbox','snes','atari','bamboo','royal','ice-cream','rose']);
export const THEMES=[...REFERENCES,...GENERAL.filter(t=>!SKIP.has(t.id))];
