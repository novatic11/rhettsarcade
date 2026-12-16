/* The Undercroft 2 — content tables: biomes, weapons, relics, enemies, characters, events. */
'use strict';
(() => {
const UC = window.UC = window.UC || {};
UC.W = 1280; UC.H = 720; UC.FLOOR = 648; UC.LEFT = 44; UC.RIGHT = 1236; UC.TOP = 58;
UC.VERSION = 'Version 1.0';

UC.clamp = (n, a, b) => Math.max(a, Math.min(b, n));
UC.lerp = (a, b, t) => a + (b - a) * t;
UC.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
UC.hash = (...parts) => { let h = 2166136261 >>> 0; for (const p of parts) { const s = String(p); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= 0x9e3779b9; h = Math.imul(h, 2246822507) >>> 0; } return h >>> 0; };
UC.mulberry = seed => { let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.state = () => a; return f; };
UC.R = r => ({ f: r, range: (a, b) => a + r() * (b - a), int: (a, b) => Math.floor(a + r() * (b - a + 1)), pick: arr => arr[Math.floor(r() * arr.length)], chance: p => r() < p, shuffle: arr => { arr = arr.slice(); for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }, weighted: (items, w) => { const total = items.reduce((s, it) => s + w(it), 0); let roll = r() * total; for (const it of items) { roll -= w(it); if (roll < 0) return it; } return items[items.length - 1]; } });

UC.ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
UC.roman = n => UC.ROMAN[n] || String(n);

// ---------------------------------------------------------------- Biomes
UC.BIOMES = {
  narthex: { id: 'narthex', name: 'The Narthex', sub: 'The door above is sealed. Only down remains.', glass: ['#e2b04a', '#b8462e', '#f1e2b0', '#3b6d8c', '#7b3550'], stone: '#2b2420', stoneLt: '#4d4038', mortar: '#130e0c', trim: '#d4ad5f', light: '#ffd58a', dark: '#0e0a08', darkness: .38, music: 'calm', anchor: '#ffd98a' },
  ossuary: { id: 'ossuary', name: 'The Ossuary', sub: 'Where the choir of bones still sings.', glass: ['#dba646', '#b33f2c', '#efdcaa', '#7d2b3c', '#4f7590'], stone: '#2a2220', stoneLt: '#4b3e37', mortar: '#120d0c', trim: '#c9a25b', light: '#ffcf7a', dark: '#0d0908', darkness: .5, music: 'ossuary', anchor: '#ffd27a' },
  drowned: { id: 'drowned', name: 'The Drowned Chapel', sub: 'The tide came in during vespers and never left.', glass: ['#2fb5a6', '#1d6fa3', '#86e3d4', '#2a4c8e', '#d2efe8'], stone: '#1a292d', stoneLt: '#324a4f', mortar: '#0a1214', trim: '#9ccfc0', light: '#8ff0e0', dark: '#060c0e', darkness: .56, music: 'drowned', anchor: '#bff8ec' },
  clockwork: { id: 'clockwork', name: 'The Brass Reliquary', sub: 'Every saint here was wound by hand.', glass: ['#dd902c', '#8c5a2b', '#f4cc6e', '#3c6e5e', '#ad3b2a'], stone: '#29231c', stoneLt: '#4b4032', mortar: '#110e0a', trim: '#e0b052', light: '#ffc061', dark: '#0d0a07', darkness: .5, music: 'clockwork', anchor: '#ffd27a' },
  mycelium: { id: 'mycelium', name: 'The Mycelium Nave', sub: 'Something softer grew through the stone.', glass: ['#9454cf', '#3fae6a', '#cf86e6', '#2a6c4e', '#e6b8ff'], stone: '#1f1a26', stoneLt: '#3a3146', mortar: '#0d0a11', trim: '#b9a0e0', light: '#cfa6ff', dark: '#09070c', darkness: .58, music: 'mycelium', anchor: '#f0d6ff' },
  ember: { id: 'ember', name: 'The Ember Heart', sub: 'The kiln at the bottom of the world.', glass: ['#ff5d2e', '#c3203b', '#ffb347', '#6b1131', '#ffe08a'], stone: '#2a1515', stoneLt: '#4d2a26', mortar: '#120707', trim: '#ffb35c', light: '#ff9a50', dark: '#0e0505', darkness: .52, music: 'ember', anchor: '#ffe0a0' }
};
UC.MIDDLE_BIOMES = ['drowned', 'clockwork', 'mycelium'];

// ---------------------------------------------------------------- Weapons
// mode: single | spread | burst | orbit | nova | lob | return. Traits add behaviour.
UC.TIERS = ['Common', 'Uncommon', 'Rare', 'Legendary'];
UC.TIER_COLORS = ['#d9cfb4', '#8fe08a', '#7fc2ff', '#ffb84d'];
UC.WEAPONS = [
  { id: 'pellet', name: 'Pellet Lantern', glyph: '✦', tier: 0, dmg: 12, rate: 2.6, speed: 720, mode: 'single', color: '#fff0b8', desc: 'Spits bright sparks from a pilgrim’s lantern.' },
  { id: 'nail', name: 'Nail Caster', glyph: '⇶', tier: 0, dmg: 6.5, rate: 7, speed: 920, mode: 'single', color: '#e6dcc4', desc: 'A rattling stream of iron nails.' },
  { id: 'scatter', name: 'Scattergun', glyph: '⋔', tier: 0, dmg: 9, rate: 1.4, speed: 660, mode: 'spread', count: 5, spread: .12, color: '#f2c38c', desc: 'Five pellets. Best when you swoop in close.' },
  { id: 'sling', name: 'Sling Stone', glyph: '◉', tier: 0, dmg: 25, rate: 1.5, speed: 640, mode: 'single', bounce: 2, color: '#d8c8a8', desc: 'Stones that ricochet into the next target.' },
  { id: 'pike', name: 'Pike Rifle', glyph: '┳', tier: 0, dmg: 23, rate: 1.8, speed: 1080, mode: 'single', pierce: 9, color: '#f1e6b8', desc: 'A long iron round that passes through a line of enemies.' },
  { id: 'censer', name: 'Censer Flail', glyph: '☼', tier: 0, dmg: 15, rate: 1, mode: 'orbit', count: 2, radius: 72, color: '#ffcf6e', desc: 'Two swinging censers circle you and knock enemy shots away.' },
  { id: 'crossbow', name: 'Penance Crossbow', glyph: '╋', tier: 1, dmg: 50, rate: 1.1, speed: 1000, mode: 'single', pierce: 9, color: '#efe1b0', desc: 'Heavy bolts that pierce every enemy in their path.' },
  { id: 'emberwand', name: 'Ember Wand', glyph: '♨', tier: 1, dmg: 14, rate: 3.2, speed: 580, mode: 'single', burn: 1, color: '#ff9a58', desc: 'Sets enemies on fire.' },
  { id: 'rime', name: 'Rime Shard', glyph: '❄', tier: 1, dmg: 15, rate: 3, speed: 720, mode: 'single', slow: 1, color: '#aee8ff', desc: 'Chilled shards slow enemy movement and their attacks.' },
  { id: 'arc', name: 'Arc Needle', glyph: 'ϟ', tier: 1, dmg: 19, rate: 2.4, speed: 920, mode: 'single', chain: 1, color: '#c7e2ff', desc: 'Each hit jumps to one more nearby enemy.' },
  { id: 'sickle', name: 'Boomerang Sickle', glyph: '↶', tier: 1, dmg: 21, rate: 1.7, speed: 660, mode: 'return', pierce: 99, color: '#e9cf8c', desc: 'Hits on the way out and again on the way back.' },
  { id: 'carbine', name: 'Burst Carbine', glyph: '≡', tier: 1, dmg: 13, rate: 2.2, speed: 880, mode: 'burst', count: 3, color: '#efe2b0', desc: 'Fires three rounds in quick succession.' },
  { id: 'venom', name: 'Venom Spitter', glyph: '♧', tier: 1, dmg: 11, rate: 3, speed: 620, mode: 'single', poison: 1, color: '#a8e070', desc: 'Poison that stacks up with each hit.' },
  { id: 'bellmortar', name: 'Bell Mortar', glyph: '♁', tier: 1, dmg: 38, rate: 1.15, speed: 560, mode: 'lob', explode: 82, color: '#ffd38a', desc: 'Lobs small brass bells that explode where they land.' },
  { id: 'rail', name: 'Railspike', glyph: '⟶', tier: 2, dmg: 100, rate: .85, speed: 1800, mode: 'single', pierce: 99, color: '#c8ffd0', desc: 'A very fast spike that crosses the whole room.' },
  { id: 'grenadier', name: 'Grenadier', glyph: '●', tier: 2, dmg: 58, rate: 1.3, speed: 540, mode: 'single', explode: 100, color: '#ffbf72', desc: 'Every round explodes and hits the whole group.' },
  { id: 'saw', name: 'Saw Disc', glyph: '✺', tier: 2, dmg: 29, rate: 2.1, speed: 680, mode: 'single', bounce: 4, color: '#e2e2d0', desc: 'Razor discs bounce between enemies and off the walls.' },
  { id: 'prism', name: 'Prism Cannon', glyph: '◇', tier: 2, dmg: 21, rate: 2.1, speed: 800, mode: 'spread', count: 5, spread: .14, color: '#c6dcff', desc: 'A fan of five crystal shards.' },
  { id: 'leech', name: 'Leech Thorn', glyph: '♠', tier: 2, dmg: 29, rate: 2, speed: 740, mode: 'single', leech: 2, color: '#f0a0b0', desc: 'Each hit heals you a little.' },
  { id: 'tesla', name: 'Tesla Coil', glyph: 'ϟ', tier: 2, dmg: 32, rate: 2.1, speed: 960, mode: 'single', chain: 3, color: '#bfe6ff', desc: 'Lightning jumps between up to four enemies.' },
  { id: 'wasp', name: 'Wasp Hive', glyph: '⁂', tier: 2, dmg: 12, rate: 2.3, speed: 440, mode: 'spread', count: 4, spread: .5, homing: 1, color: '#f2dc7c', desc: 'Four homing wasps chase down targets.' },
  { id: 'halo', name: 'Halo Nova', glyph: '◎', tier: 2, dmg: 40, rate: .95, mode: 'nova', radius: 160, color: '#fff2c0', desc: 'Pulses a ring of light around you.' },
  { id: 'void', name: 'Void Lance', glyph: '⟡', tier: 3, dmg: 130, rate: .8, speed: 1450, mode: 'single', pierce: 99, slow: 1, color: '#c9a9ff', desc: 'A tear in the dark that freezes what it passes through.' },
  { id: 'sun', name: 'Sun Censer', glyph: '☀', tier: 3, dmg: 100, rate: 1.4, speed: 620, mode: 'single', explode: 150, burn: 1, color: '#ffe39a', desc: 'Bottled daylight that explodes and burns.' },
  { id: 'blossom', name: 'Death Blossom', glyph: '✥', tier: 3, dmg: 19, rate: 1.6, speed: 740, mode: 'spread', count: 9, spread: .11, color: '#ffadc2', desc: 'Nine petals in a wide fan.' },
  { id: 'storm', name: 'Stormcaller', glyph: '↯', tier: 3, dmg: 60, rate: 2.6, speed: 1120, mode: 'single', chain: 5, color: '#cdeeff', desc: 'Lightning that jumps to six enemies.' },
  { id: 'choir', name: 'Choir Blades', glyph: '⚔', tier: 3, dmg: 32, rate: 1.6, mode: 'orbit', count: 4, radius: 88, color: '#fff0c8', desc: 'Four singing blades orbit you and block enemy shots.' },
];
UC.WEAPON = Object.fromEntries(UC.WEAPONS.map(w => [w.id, w]));
UC.AFFIXES = {
  twin: { name: 'Twin', desc: '+1 projectile' },
  searing: { name: 'Searing', desc: 'Sets enemies on fire' },
  frozen: { name: 'Frozen', desc: 'Slows enemies' },
  hungry: { name: 'Hungry', desc: 'Heals on hit' },
  volatile: { name: 'Volatile', desc: 'Shots explode' },
  swift: { name: 'Swift', desc: '+25% fire rate' },
  keen: { name: 'Keen', desc: '+15% crit chance' },
  heavy: { name: 'Heavy', desc: '+30% damage' }
};

// ---------------------------------------------------------------- Relics
// rarity 0 common, 1 rare, 2 legendary. `apply` runs once when taken; `s` keys are read live.
UC.RELICS = [
  { id: 'whetstone', name: 'Whetstone', glyph: '◆', rarity: 0, desc: '+15% damage.', s: { dmg: .15 } },
  { id: 'oil', name: 'Gun Oil', glyph: '⚗', rarity: 0, desc: '+12% fire rate.', s: { rate: .12 } },
  { id: 'vial', name: 'Blood Vial', glyph: '⚱', rarity: 0, desc: '+20 max health. Heal 20.', maxHp: 20 },
  { id: 'purse', name: 'Tithe Purse', glyph: '¤', rarity: 0, desc: '+30% scraps.', s: { scrap: .3 } },
  { id: 'pauldron', name: 'Iron Pauldron', glyph: '⛉', rarity: 0, desc: 'Take 10% less damage.', s: { armor: .1 } },
  { id: 'feather', name: 'Wren Feather', glyph: '❦', rarity: 0, desc: '+1 flick charge.', s: { flicks: 1 } },
  { id: 'spring', name: 'Coiled Spring', glyph: '§', rarity: 0, desc: 'Grapple and flick 20% faster.', s: { zip: .2 } },
  { id: 'lens', name: 'Cracked Lens', glyph: '◐', rarity: 0, desc: '+10% crit chance.', s: { crit: .1 } },
  { id: 'candle', name: 'Votive Candle', glyph: '♆', rarity: 0, desc: 'Heal 6 after each cleared room.', s: { roomHeal: 6 } },
  { id: 'lodestone', name: 'Lodestone', glyph: '⊕', rarity: 0, desc: 'Pull in scraps from much farther away.', s: { magnet: 170 } },
  { id: 'quill', name: 'Saint’s Quill', glyph: '✎', rarity: 0, desc: '+20% projectile speed and +8% damage.', s: { projSpeed: .2, dmg: .08 } },
  { id: 'moss', name: 'Healing Moss', glyph: '❀', rarity: 0, desc: 'Regenerate 1 health every 4 seconds.', s: { regen: .25 } },
  { id: 'fork', name: 'Fork of Vespers', glyph: 'Ψ', rarity: 1, desc: 'Every weapon fires 1 extra projectile.', s: { extraProj: 1 } },
  { id: 'rosary', name: 'Rubber Rosary', glyph: '∞', rarity: 1, desc: 'All shots bounce once more.', s: { extraBounce: 1 } },
  { id: 'needle', name: 'Needle Halo', glyph: '⊙', rarity: 1, desc: 'All shots pierce 1 more enemy.', s: { extraPierce: 1 } },
  { id: 'mantle', name: 'Thorned Mantle', glyph: '✵', rarity: 1, desc: 'When you’re hit, shoot 10 thorns in a ring.', s: { thorns: 1 } },
  { id: 'gilded', name: 'Gilded Edge', glyph: '✧', rarity: 1, desc: 'Grazing an enemy shot gives 3 scraps and heals 1.', s: { grazeScraps: 3 } },
  { id: 'spark', name: 'Lantern Spark', glyph: '✺', rarity: 1, desc: 'Reaching a lantern releases a spark burst.', s: { anchorNova: 1 } },
  { id: 'stomp', name: 'Grave Stomp', glyph: '⇊', rarity: 1, desc: 'Landing after a long fall sends out a shockwave.', s: { landShock: 1 } },
  { id: 'sigil', name: 'Momentum Sigil', glyph: '➶', rarity: 1, desc: '+40% damage while you’re moving fast.', s: { momentum: .4 } },
  { id: 'thirst', name: 'Bloodthirst', glyph: '♥', rarity: 1, desc: 'Each kill heals 2.', s: { killHeal: 2 } },
  { id: 'brazier', name: 'Brazier Heart', glyph: '♨', rarity: 1, desc: '25% of shots set enemies on fire.', s: { burnChance: .25 } },
  { id: 'frostcenser', name: 'Frost Censer', glyph: '❅', rarity: 1, desc: '25% of shots slow enemies.', s: { slowChance: .25 } },
  { id: 'ward', name: 'Glass Ward', glyph: '⬡', rarity: 1, desc: 'Blocks the first hit in each room.', s: { ward: 1 } },
  { id: 'mercy', name: 'Mercy Blade', glyph: '†', rarity: 1, desc: 'Enemies below 15% health die instantly. Bosses are immune.', s: { execute: .15 } },
  { id: 'clover', name: 'Four-Leaf Reliquary', glyph: '☘', rarity: 1, desc: 'Better chest rarities. +1 reroll.', s: { luck: 1 }, rerolls: 1 },
  { id: 'seal', name: 'Merchant’s Seal', glyph: '⚖', rarity: 1, desc: 'Shop prices are 25% lower.', s: { discount: .25 } },
  { id: 'hollow', name: 'Hollow Point', glyph: '✛', rarity: 1, desc: 'Critical hits deal triple damage.', s: { critMult: 1 } },
  { id: 'phoenix', name: 'Phoenix Feather', glyph: '♈', rarity: 2, desc: 'When you would die, revive once with half health.', s: { revive: 1 } },
  { id: 'hooks', name: 'Twin Hooks', glyph: '⚓', rarity: 2, desc: '+2 flick charges. You’re invulnerable for a moment after each flick.', s: { flicks: 2, flickGuard: 1 } },
  { id: 'bell', name: 'Overcharged Bell', glyph: '♫', rarity: 2, desc: 'Every 6th shot from each weapon is a critical hit that explodes.', s: { overcharge: 1 } },
  { id: 'psalter', name: 'Storm Psalter', glyph: '☈', rarity: 2, desc: 'All shots jump to 1 more enemy.', s: { chainAll: 1 } },
  { id: 'wisp', name: 'Guardian Wisp', glyph: '☄', rarity: 2, desc: 'A wisp circles you. It blocks shots and fires on its own.', s: { wisp: 1 } },
  { id: 'hourglass', name: 'Saint’s Hourglass', glyph: '⧗', rarity: 2, desc: 'Below 30% health, time slows for 3 seconds. Once per room.', s: { hourglass: 1 } },
  { id: 'bandolier', name: 'Bandolier', glyph: '⫶', rarity: 2, desc: '+1 weapon slot.', slots: 1 },
  { id: 'glass', name: 'Glass Cannon', glyph: '⚡', rarity: 2, desc: '+60% damage. Max health is reduced by 30%.', s: { dmg: .6 }, maxHpPct: -.3 }
];
UC.RELIC = Object.fromEntries(UC.RELICS.map(r => [r.id, r]));
UC.RARITY = ['Common', 'Rare', 'Legendary'];
UC.RARITY_COLORS = ['#d9cfb4', '#7fc2ff', '#ffb84d'];

UC.CURSES = {
  brittle: { name: 'Brittle Bones', glyph: '☠', desc: 'Take 25% more damage.', s: { dmgTaken: .25 } },
  dim: { name: 'Guttering Light', glyph: '◑', desc: 'Rooms are darker.', s: { dark: .18 } },
  haunted: { name: 'Haunted', glyph: '☗', desc: '1 extra enemy in every fight.', s: { extraEnemies: 1 } },
  miser: { name: 'Miser’s Curse', glyph: '⊘', desc: '40% fewer scraps.', s: { scrap: -.4 } },
  frail: { name: 'Frailty', glyph: '⚕', desc: '-15% max health.', maxHpPct: -.15 }
};

// ---------------------------------------------------------------- Characters
UC.CHARACTERS = [
  { id: 'lampwright', name: 'The Lampwright', title: 'Keeper of the last light', hp: 100, weapons: [{ id: 'pellet' }], slots: 2, flicks: 2, cost: 0, cloak: '#efe6d2', trim: '#d9b25f', eye: '#8ff6ff', desc: 'A steady all-rounder. Starts with the Pellet Lantern and 2 weapon slots.' },
  { id: 'tinker', name: 'The Tinker', title: 'Builds weapons from scrap', hp: 80, weapons: [{ id: 'nail' }, { id: 'sling' }], slots: 3, flicks: 2, scraps: 30, cost: 60, cloak: '#d9c49a', trim: '#b8683a', eye: '#ffd27a', desc: 'Starts with two weapons, 3 weapon slots and 30 scraps. Has less health.' },
  { id: 'penitent', name: 'The Penitent', title: 'Carries the censer down', hp: 140, weapons: [{ id: 'censer' }], slots: 2, flicks: 1, armor: .1, cost: 100, cloak: '#b9b3c9', trim: '#8f6fbf', eye: '#ffb0b0', desc: 'Lots of health and 10% armor. Starts with the Censer Flail, but only 1 flick.' },
  { id: 'thief', name: 'The Reliquary Thief', title: 'Quick hands, quicker feet', hp: 85, weapons: [{ id: 'scatter' }], slots: 2, flicks: 3, scrapMult: .25, cost: 140, cloak: '#3d4a5c', trim: '#7fd0c0', eye: '#ffe36a', desc: '3 flicks, +25% scraps and a Scattergun. Starts with the Lodestone relic.', relics: ['lodestone'] }
];
UC.CHAR = Object.fromEntries(UC.CHARACTERS.map(c => [c.id, c]));

UC.META = [
  { id: 'vit', name: 'Vitality', glyph: '♥', max: 5, costs: [15, 30, 50, 80, 120], desc: '+10 max health per rank.' },
  { id: 'edge', name: 'Keen Edge', glyph: '◆', max: 5, costs: [20, 35, 55, 85, 125], desc: '+5% damage per rank.' },
  { id: 'pockets', name: 'Deep Pockets', glyph: '¤', max: 3, costs: [20, 45, 80], desc: 'Start each run with 25 more scraps per rank.' },
  { id: 'reroll', name: 'Second Thoughts', glyph: '↻', max: 3, costs: [30, 60, 100], desc: '+1 chest reroll per run per rank.' },
  { id: 'flick', name: 'Wren’s Gift', glyph: '❦', max: 1, costs: [150], desc: '+1 flick charge.' },
  { id: 'lens', name: 'Lucky Lens', glyph: '☘', max: 2, costs: [60, 120], desc: 'Better chest rarities.' }
];

// ---------------------------------------------------------------- Enemies
// ai: walker | flyer | turret | diver | blinker | mortar | laser | healer | shield
// atk.p: aimed | fan | ring | burst | spiral | lance | lob | homing
UC.ENEMIES = {
  skulker: { name: 'Skulker', ai: 'walker', body: 'crawler', r: 16, hp: 30, speed: 70, biomes: ['ossuary', 'drowned', 'clockwork', 'mycelium', 'ember'], depth: 1, atk: { p: 'lunge', warn: .6, cd: 2.4, dmg: 12 }, pal: ['#d9c8a0', '#9b8a66', '#5c4e3a'], eye: '#ff5a3c', desc: 'Scuttles closer, crouches, then lunges.' },
  wisp: { name: 'Candle Wisp', ai: 'flyer', body: 'orb', r: 15, hp: 24, speed: 1, biomes: ['ossuary', 'drowned', 'clockwork', 'mycelium', 'ember'], depth: 1, atk: { p: 'aimed', count: 1, speed: 250, dmg: 9, warn: .7, cd: 2.4 }, pal: ['#ffd27a', '#e08a3a', '#8a4a20'], eye: '#ffffff', desc: 'Floats around and fires single sparks.' },
  archer: { name: 'Bone Archer', ai: 'turret', body: 'hooded', r: 18, hp: 30, biomes: ['ossuary'], depth: 2, atk: { p: 'lance', count: 1, speed: 640, dmg: 15, warn: 1.0, cd: 3.2 }, pal: ['#e8dcc0', '#a89a7a', '#6a5c44'], eye: '#ff5a3c', desc: 'Draws a long aiming line, then fires a fast arrow.' },
  rattler: { name: 'Rattler', ai: 'walker', body: 'skull', r: 19, hp: 42, speed: 55, biomes: ['ossuary'], depth: 2, split: 'bonelet', atk: { p: 'lunge', warn: .7, cd: 2.8, dmg: 12 }, pal: ['#efe2c6', '#b9a888', '#7a6a50'], eye: '#ff7a3c', desc: 'Splits into two Bonelets when it breaks.' },
  bonelet: { name: 'Bonelet', ai: 'walker', body: 'skull', r: 11, hp: 12, speed: 95, biomes: [], depth: 99, atk: { p: 'lunge', warn: .5, cd: 2, dmg: 8 }, pal: ['#efe2c6', '#b9a888', '#7a6a50'], eye: '#ff7a3c', desc: 'A small, fast piece of a Rattler.' },
  bonebell: { name: 'Bone Bell', ai: 'flyer', body: 'bell', r: 20, hp: 48, speed: .5, biomes: ['ossuary', 'clockwork'], depth: 3, atk: { p: 'ring', count: 10, speed: 170, dmg: 9, warn: 1.0, cd: 4 }, pal: ['#e6b85a', '#a87a30', '#5e4218'], eye: '#ffeecc', desc: 'Rings out a slow circle of shots. Fly through the gaps.' },
  eel: { name: 'Eel Wraith', ai: 'flyer', body: 'eel', r: 16, hp: 34, speed: 1.3, biomes: ['drowned'], depth: 1, atk: { p: 'fan', count: 3, spread: .28, speed: 190, dmg: 9, warn: .8, cd: 2.8 }, pal: ['#6fe0d0', '#2a9a9a', '#155a62'], eye: '#ffffff', desc: 'Swims through the air and spits a fan of bubbles.' },
  tidepriest: { name: 'Tide Priest', ai: 'healer', body: 'hooded', r: 18, hp: 40, biomes: ['drowned', 'mycelium'], depth: 2, atk: { p: 'homing', count: 1, speed: 180, dmg: 9, warn: .8, cd: 3.4 }, pal: ['#9fd8ff', '#3f7fb0', '#1d3f66'], eye: '#bff8ff', desc: 'Heals wounded allies through a glowing tether. Kill it first.' },
  barnacle: { name: 'Barnacle Mortar', ai: 'mortar', body: 'turret', r: 20, hp: 52, biomes: ['drowned'], depth: 3, atk: { p: 'lob', speed: 0, dmg: 17, warn: 1.1, cd: 3.8, radius: 62 }, pal: ['#c8d8c0', '#6c8a78', '#344c44'], eye: '#ffd27a', desc: 'Marks the ground under you, then a shell lands there.' },
  knight: { name: 'Drowned Knight', ai: 'shield', body: 'knight', r: 22, hp: 72, speed: 40, biomes: ['drowned', 'ember'], depth: 4, atk: { p: 'fan', count: 4, spread: .2, speed: 260, dmg: 11, warn: .9, cd: 3.2 }, pal: ['#8fb8c8', '#4f7484', '#263f4a'], eye: '#8ff0e0', desc: 'Its shield blocks shots from the front. It drops the shield right after it fires.' },
  drone: { name: 'Gear Drone', ai: 'diver', body: 'drone', r: 15, hp: 30, speed: 1, biomes: ['clockwork'], depth: 1, atk: { p: 'dive', speed: 880, dmg: 13, warn: .85, cd: 3 }, pal: ['#f0c060', '#b07a2a', '#5e3e14'], eye: '#ff6a3a', desc: 'Locks a line toward you, then dives along it.' },
  sentry: { name: 'Lens Sentry', ai: 'laser', body: 'turret', r: 19, hp: 46, biomes: ['clockwork', 'ember'], depth: 2, atk: { p: 'beam', dmg: 18, warn: 1.15, cd: 3.6 }, pal: ['#e0b070', '#8a6a3a', '#4a3618'], eye: '#ff4a4a', desc: 'Aims a thin red line, then fires a beam along it.' },
  cog: { name: 'Cog Crawler', ai: 'walker', body: 'crawler', r: 18, hp: 42, speed: 80, biomes: ['clockwork'], depth: 2, shootAfterLunge: true, atk: { p: 'lunge', warn: .6, cd: 2.6, dmg: 12 }, pal: ['#d8a860', '#8c6430', '#4a3214'], eye: '#ffd27a', desc: 'Lunges, then fires three sparks.' },
  bulwark: { name: 'Brass Bulwark', ai: 'shield', body: 'knight', r: 24, hp: 86, speed: 30, biomes: ['clockwork', 'ossuary'], depth: 4, atk: { p: 'fan', count: 5, spread: .16, speed: 250, dmg: 11, warn: .9, cd: 3.4 }, pal: ['#e8c070', '#a07a34', '#563c14'], eye: '#ffb04a', desc: 'Armored from the front until it fires.' },
  sporeling: { name: 'Sporeling', ai: 'walker', body: 'mushroom', r: 14, hp: 22, speed: 85, biomes: ['mycelium'], depth: 1, volatile: true, atk: { p: 'lunge', warn: .5, cd: 2.2, dmg: 10 }, pal: ['#d08aff', '#8a4ac0', '#4a2270'], eye: '#f6ffb0', desc: 'Bursts into a ring of spores when it dies.' },
  puffcap: { name: 'Puffcap', ai: 'turret', body: 'mushroom', r: 20, hp: 42, biomes: ['mycelium'], depth: 2, atk: { p: 'spiral', count: 6, speed: 150, dmg: 9, warn: .8, cd: 3 }, pal: ['#8fe0a0', '#3f9a5a', '#1e5430'], eye: '#ffffff', desc: 'Puffs out turning rings of spores.' },
  moth: { name: 'Mirror Moth', ai: 'blinker', body: 'moth', r: 16, hp: 30, biomes: ['mycelium', 'ossuary'], depth: 3, atk: { p: 'aimed', count: 2, spread: .14, speed: 300, dmg: 10, warn: .85, cd: 3.4 }, pal: ['#e6c0ff', '#9a6ad0', '#4e2e80'], eye: '#ffffff', desc: 'Shows where it’s going to teleport, then fires two bolts from there.' },
  myco: { name: 'Mycel Mortar', ai: 'mortar', body: 'mushroom', r: 21, hp: 50, biomes: ['mycelium'], depth: 3, atk: { p: 'lob', dmg: 17, warn: 1.1, cd: 3.8, radius: 66 }, pal: ['#c0a0ff', '#6a4ab0', '#33206a'], eye: '#f6ffb0', desc: 'Marks the ground with spores, then they burst.' },
  imp: { name: 'Cinder Imp', ai: 'flyer', body: 'imp', r: 15, hp: 28, speed: 1.6, biomes: ['ember'], depth: 1, atk: { p: 'burst', count: 3, speed: 300, dmg: 9, warn: .7, cd: 2.6 }, pal: ['#ff8a4a', '#c83a2a', '#6a1414'], eye: '#fff2a0', desc: 'Fast and twitchy. Fires three-shot bursts.' },
  golem: { name: 'Magma Golem', ai: 'golem', body: 'golem', r: 28, hp: 120, speed: 32, biomes: ['ember'], depth: 2, atk: { p: 'slam', dmg: 16, warn: 1.0, cd: 4 }, pal: ['#8a4a3a', '#5a2a22', '#2a1210'], eye: '#ffb030', desc: 'Slams the ground and sends shockwaves along the floor. Stay in the air.' },
  flamecenser: { name: 'Flame Censer', ai: 'flyer', body: 'bell', r: 19, hp: 50, speed: .4, biomes: ['ember'], depth: 3, atk: { p: 'spiral', count: 8, speed: 190, dmg: 10, warn: .8, cd: 3.2 }, pal: ['#ffb050', '#c0602a', '#5a2a10'], eye: '#ffffff', desc: 'Swings out turning rings of fire.' },
  quarry: { name: 'Gilded Quarry', ai: 'quarry', body: 'orb', r: 15, hp: 70, speed: 1, biomes: [], depth: 99, atk: { p: 'aimed', count: 1, speed: 0, dmg: 0, warn: 99, cd: 99 }, pal: ['#ffd84a', '#d89a20', '#7a5010'], eye: '#ffffff', desc: 'A golden thief stuffed with scraps. It flees and escapes if you’re too slow.' },
  salamander: { name: 'Salamander', ai: 'diver', body: 'eel', r: 16, hp: 40, speed: 1, biomes: ['ember', 'drowned'], depth: 3, atk: { p: 'dive', speed: 920, dmg: 14, warn: .8, cd: 3.2 }, pal: ['#ffb070', '#e0502a', '#7a1c10'], eye: '#ffffff', desc: 'Telegraphs a line, then dives along it.' }
};
UC.BOSSES = {
  choir: { id: 'choir', name: 'The Choir of Bones', title: 'Warden of the Ossuary', biome: 'ossuary', hp: 1500, r: 62 },
  bishop: { id: 'bishop', name: 'The Leviathan Bishop', title: 'Warden of the Drowned Chapel', biome: 'drowned', hp: 2100, r: 58 },
  astrolabe: { id: 'astrolabe', name: 'The Astrolabe', title: 'Warden of the Brass Reliquary', biome: 'clockwork', hp: 2200, r: 56 },
  bloom: { id: 'bloom', name: 'The Mother Bloom', title: 'Warden of the Mycelium Nave', biome: 'mycelium', hp: 2200, r: 60 },
  saint: { id: 'saint', name: 'The Kiln Saint', title: 'Heart of the Undercroft', biome: 'ember', hp: 3600, r: 40 },
  digger: { id: 'digger', name: 'The Gravedigger', title: 'Warden of the Ossuary', biome: 'ossuary', hp: 1550, r: 60, desc: 'Walks the floor with a shovel. Slams send shockwaves, coffins land where you stand, and it burrows up beneath you.' },
  siren: { id: 'siren', name: 'The Siren Abbess', title: 'Warden of the Drowned Chapel', biome: 'drowned', hp: 2050, r: 46, desc: 'Sings rings of bubbles with one gap in each, pulls you toward her, and calls down a rain of water.' },
  carillon: { id: 'carillon', name: 'The Carillon', title: 'Warden of the Brass Reliquary', biome: 'clockwork', hp: 2250, r: 54, desc: 'A great bell hung from the vault. Its pendulum sweeps the room, its hammers strike in order, and every toll leaves a gap.' },
  mothqueen: { id: 'mothqueen', name: 'The Moth Queen', title: 'Warden of the Mycelium Nave', biome: 'mycelium', hp: 2150, r: 44, desc: 'Shows where she will blink, then fires from there. Her wings cast crossing beams and a cloud of slow dust.' },
  abbot: { id: 'abbot', name: 'The Forge Abbot', title: 'Heart of the Undercroft', biome: 'ember', hp: 3500, r: 46, desc: 'Drops anvils that send fire along the floor, brands the room with level beams, and floods it with molten slag.' },
  rival: { id: 'rival', name: 'The Blue Rival', title: 'An old friend from the first descent', biome: null, hp: 900, r: 17, desc: 'Waits once in Act III. Beat the Rival for an extra weapon slot.' }
};
UC.BOSSES.choir.desc = 'A floating choir of skulls. Rings of shots, falling bone columns, and it calls the dead to fight for it.';
UC.BOSSES.bishop.desc = 'Raises the tide, sends homing eels and geysers, and sinks to come up on the other side.';
UC.BOSSES.astrolabe.desc = 'Spinning laser arms, bouncing gears and clock rings with a single gap.';
UC.BOSSES.bloom.desc = 'Spirals of spores, roots under your feet, and a burst of petals when enraged.';
UC.BOSSES.saint.desc = 'Fire along the floor, meteors, a burning halo and lances. It teleports between attacks.';
// Each act's warden is drawn from its biome's pair, so the same biome can end with a different fight.
UC.BIOME_WARDENS = { ossuary: ['choir', 'digger'], drowned: ['bishop', 'siren'], clockwork: ['astrolabe', 'carillon'], mycelium: ['bloom', 'mothqueen'], ember: ['saint', 'abbot'] };
UC.BIOME_BOSS = { ossuary: 'choir', drowned: 'bishop', clockwork: 'astrolabe', mycelium: 'bloom', ember: 'saint' };
UC.FINAL_WARDENS = ['saint', 'abbot'];

// ---------------------------------------------------------------- Rooms
UC.ROOM_TYPES = {
  combat: { name: 'Battle', glyph: '⚔', color: '#e8d8b0', desc: 'Enemies, then a chest.' },
  elite: { name: 'Elite', glyph: '♛', color: '#ff8a6a', desc: 'Tougher enemies guard a relic.' },
  treasure: { name: 'Treasury', glyph: '⛁', color: '#ffd27a', desc: 'A free chest.' },
  merchant: { name: 'Merchant', glyph: '⚖', color: '#9fe0b0', desc: 'Spend your scraps.' },
  shrine: { name: 'Shrine', glyph: '✟', color: '#c8b0ff', desc: 'A blessing that has a price.' },
  campfire: { name: 'Brazier', glyph: '♨', color: '#ffb070', desc: 'Rest or upgrade a weapon.' },
  mystery: { name: 'Unknown', glyph: '?', color: '#b0d8ff', desc: 'Anything could be behind this door.' },
  rival: { name: 'Duel', glyph: '⚔', color: '#7fb8ff', desc: 'The Blue Rival waits.' },
  boss: { name: 'Warden', glyph: '☠', color: '#ff5a4a', desc: 'The warden of this act.' },
  descend: { name: 'Descend', glyph: '▼', color: '#ffd27a', desc: 'Go down to the next act.' }
};
UC.MODIFIERS = [
  { id: 'blackout', name: 'Blackout', desc: 'The lanterns are dim. Stay close to the light.', minDepth: 3 },
  { id: 'gilded', name: 'Gilded', desc: 'Enemies drop twice the scraps.', minDepth: 2 },
  { id: 'swarm', name: 'Swarm', desc: 'More enemies, but they’re weaker.', minDepth: 3 },
  { id: 'crumbling', name: 'Crumbling', desc: 'Ledges fall shortly after you land on them.', minDepth: 4 },
  { id: 'windswept', name: 'Windswept', desc: 'A strong draft pushes everything sideways.', minDepth: 5 },
  { id: 'volatile', name: 'Volatile', desc: 'Enemies explode into shots when they die.', minDepth: 6 },
  { id: 'hallowed', name: 'Hallowed', desc: 'Lanterns heal you a little each time you grab one.', minDepth: 2 },
  { id: 'frenzied', name: 'Frenzied', desc: 'Enemies attack much more often. Kills drop more scraps.', minDepth: 4 },
  { id: 'sanctified', name: 'Sanctified', desc: 'Enemies you kill may drop a small heart.', minDepth: 2 },
  { id: 'ironclad', name: 'Ironclad', desc: 'Every enemy carries a shield that must break first.', minDepth: 6 }
];
// Combat rooms can roll a variant, so two fights in a row rarely play the same way.
UC.ROOM_VARIANTS = {
  waves: { name: 'Reinforcements', desc: 'More enemies arrive when the first group falls.', minDepth: 2 },
  champion: { name: 'Champion', desc: 'A champion leads this fight. It leaves a gilded chest.', minDepth: 3 },
  hunt: { name: 'Gilded Quarry', desc: 'A golden thief flees through the room. Catch it before it escapes.', minDepth: 2 }
};
// Omens: one run-wide twist chosen in the Narthex. Each has an upside and a price.
UC.OMENS = [
  { id: 'hoard', name: 'Omen of the Hoard', glyph: '⛁', desc: 'Every chest offers one more choice. Enemies have 20% more health.' },
  { id: 'bloodmoon', name: 'Blood Moon', glyph: '◐', desc: 'An extra elite joins every fight. Elites drop a heart and twice the scraps.' },
  { id: 'glass', name: 'Omen of Glass', glyph: '◇', desc: 'Deal 40% more damage. Take 40% more damage.', s: { dmg: .4, dmgTaken: .4 } },
  { id: 'wanderers', name: 'Omen of Wanderers', glyph: '☗', desc: 'A stranger waits after the second and third fight of every act. Shop prices are 20% higher.', s: { discount: -.2 } },
  { id: 'swift', name: 'Omen of the Swift', glyph: '➶', desc: '+1 flick and faster grapples. Enemies move and attack 15% faster.', s: { flicks: 1, zip: .25 } },
  { id: 'chaos', name: 'Omen of Chaos', glyph: '✺', desc: 'Every fight has a room modifier. +40% scraps.', s: { scrap: .4 } },
  { id: 'wardens', name: 'Omen of the Wardens', glyph: '☠', desc: 'Wardens have 30% more health. Each warden’s hoard lets you choose two.' },
  { id: 'pauper', name: 'Pauper’s Vow', glyph: '⊘', desc: 'Lose all your scraps now. Every normal chest also offers a rare relic.' }
];
UC.OMEN = Object.fromEntries(UC.OMENS.map(o => [o.id, o]));

UC.SHRINES = [
  { id: 'blood', name: 'Altar of Blood', text: 'Lose 20 max health. Gain a legendary relic.', ok: run => run.maxHp > 45 },
  { id: 'gold', name: 'Golden Idol', text: 'Gain 120 scraps. Take the Miser’s Curse.', ok: () => true },
  { id: 'forge', name: 'Anvil of Penance', text: 'Upgrade every weapon by 1 level. Take Brittle Bones.', ok: run => run.weapons.length > 0 },
  { id: 'mercy', name: 'Font of Mercy', text: 'Heal to full. Lift one curse.', ok: () => true },
  { id: 'trade', name: 'Reliquary Exchange', text: 'Swap your newest relic for a random rare or better relic.', ok: run => run.relics.length > 0 },
  { id: 'dark', name: 'Candle of Shadows', text: 'Take Guttering Light. Gain 2 rare relics.', ok: () => true },
  { id: 'haunt', name: 'Bell of the Dead', text: 'Take Haunted. Your weapons deal +20% damage.', ok: () => true }
];
UC.EVENTS = ['rival', 'gambler', 'ambush', 'statue', 'pilgrim', 'armory', 'chalice', 'tomb'];

UC.TIPS = [
  'Grazing an enemy shot, letting it pass very close without hitting you, gives you scraps and keeps the combo going.',
  'Flick charges come back when you land or grab a lantern.',
  'Weapons aim and fire by themselves. Your job is to keep moving.',
  'Picking up a weapon you already have upgrades it.',
  'Every third room leaves a premium chest. Save your scraps to open it.',
  'Every act has four rooms and ends with a warden. Each biome has two possible wardens.',
  'Choose an omen in the Narthex to change how the whole run plays.',
  'A Gilded Quarry runs away if you take too long. Catch it for a pile of scraps.',
  'Embers from every run can be spent in the Reliquary on the main menu.',
  'Red lines and circles are warnings. Get out of them before they fill in.',
  'Censers and blades that circle you also block enemy shots.'
];
})();
