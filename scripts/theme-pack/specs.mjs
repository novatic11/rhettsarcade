// Every theme in the pack, in Shop order. The 18 first themes live in themes.css / themes-shop.css,
// so this pack holds 382 to make 400 in all: 82 from the first pack, 200 original ones (original.mjs)
// and 100 painted ones (painted.mjs).
import {REFERENCES} from './references.mjs';
import {GENERAL} from './general.mjs';
import {ORIGINAL} from './original.mjs';
import {PAINTED} from './painted.mjs';
// Drafted but left out because they overlapped too much with others in the set.
const SKIP=new Set(['midnight','monochrome','ember','spring','strawberry','pastel','gruvbox','snes','atari','bamboo','royal','ice-cream','rose']);
export const THEMES=[...REFERENCES,...GENERAL.filter(t=>!SKIP.has(t.id)),...ORIGINAL,...PAINTED];
