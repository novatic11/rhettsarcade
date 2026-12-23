// Stellar Forge 2 — all game content. Pure data: safe to import from Node for balance runs.
//
// Model recipes are short strings, one part per ';':
//   kind sizes… @x,y,z  r<deg x,y,z>  x<scale x,y,z>  ^copies-around-y  Colour[!]
//   kinds: b box(w h d) · c cylinder(top bottom h seg) · k cone(r h seg) · s sphere(r) · h dome(r) · t torus(R r) · o octahedron(r)
//   '!' makes the part glow. C and A are the world's own two accent colours.

import {MORE_MACHINES, MORE_TOOLS} from './extra.js';

export const SYSTEMS = {
  ignis: {name: 'Ignis', cur: 'Stardust', icon: 'dust', color: '#ffb14a', blurb: 'Your home star. Rebirth here to grow stronger forever.'},
  vigil: {name: 'Vigil', cur: 'Twinlight', icon: 'twin', color: '#ff8f5e', blurb: 'Three quiet worlds under two suns. Untouched by rebirth.'},
  ton: {name: 'Gargantuo', cur: 'Voidglass', icon: 'glass', color: '#ffb98a', blurb: 'Five worlds on the edge of a giant black hole. Untouched by rebirth.'},
};
export const GATES = {vigil: {rebirths: 2, earned: 1e10}, ton: {rebirths: 4, earned: 1e14}};

// pal: [liquid, shore, low, mid, high, peak, glow]
const skin = (name, cost, ...pal) => ({name, cost, pal});
export const WORLDS = [
  {id: 'home', name: 'Homeworld', kind: 'Ocean world', sys: 'ignis', at: 0, c0: 15, r: 8, ui: '#1f9fe0', C: '#ffd257', A: '#4fd0ff', perk: {cost: .85, label: 'Machines cost 15% less'},
    text: 'Warm seas, green islands and the first forge.',
    skins: [skin('Azure Depths', 0, '#1c86d8', '#f5dc9a', '#7fd25a', '#48ab4e', '#8a7a68', '#ffffff', '#8ff0ff'), skin('Verdant Isles', 1, '#12a39a', '#ffe7a8', '#b5e04c', '#5fae35', '#5d7a3c', '#f0ffd0', '#caff7a'), skin('Coral Bloom', 2, '#1fb5c9', '#ffe1c4', '#ff9c8a', '#f26d85', '#a84c86', '#fff0e8', '#ffb3d1'), skin('Aurora Waters', 3, '#22347e', '#8fb8d8', '#4fc7a4', '#2f8c92', '#3c5580', '#e8fbff', '#6dffc4')],
    rings: [['Silver Bands', '#d8dcf0', '#9aa3c8'], ['Prism Halo', '#6be8ff', '#ff8ac8'], ['Tidal Ring', '#3aa0d9', '#c8f4ff']],
    moons: [['Crescent Moon', 1, '#e8ecff'], ['Twin Tides', 2, '#c7cbe6'], ['Pearl Tides', 3, '#f5e8ff']],
    machines: [
      {name: 'Scout Drone', desc: 'Sniffs out loose dust', orbit: 1, m: 's .26 @0,.5,0 W; s .15 @0,.5,.2 B!; b 1.3 .05 .34 @0,.52,-.05 C; b .1 .1 .5 @0,.72,0 D; c .02 .02 .3 5 @0,.9,.1 M; s .05 @0,1.06,.1 R!'},
      {name: 'Tide Pump', desc: 'Every wave pays rent', m: 'c .42 .5 .18 8 @0,.09,0 D; c .2 .26 .7 8 @0,.5,0 W; t .3 .07 @0,.55,0 r90,0,0 A; c .1 .1 .5 6 @.36,.3,0 r0,0,30 M; h .22 @0,.85,0 C; s .07 @0,1.1,0 A!'},
      {name: 'Mining Rig', desc: 'Drills straight to the good stuff', m: 'b .95 .1 .95 @0,.34,0 C; c .05 .05 .4 5 @.36,.15,.36 ^4 D; k .3 1 4 @0,.85,0 M; c .04 .04 .9 5 @0,.8,0 R; b .3 .26 .26 @.26,.52,.26 W; b .2 .1 .02 @.26,.54,.4 B!; s .07 @0,1.38,0 R!'},
      {name: 'Harbor Dome', desc: 'A whole town of dust miners', m: 'c .62 .66 .16 10 @0,.08,0 W; h .54 @0,.16,0 B; b .16 .34 .16 @0,.33,0 C; b .12 .24 .12 @.22,.28,.1 W; b .12 .28 .12 @-.2,.3,-.1 R; b .7 .06 .16 @.75,.06,0 N; k .1 .3 4 @1,.24,0 W'},
      {name: 'Orbital Shipyard', desc: 'Launches a fleet every hour', orbit: 1, m: 'b 1.5 .12 .16 @0,.75,0 D; b 1.5 .12 .16 @0,.15,0 D; b .1 .7 .14 @.7,.45,0 C; b .1 .7 .14 @-.7,.45,0 C; b .1 .7 .14 @0,.45,-.15 C; c .1 .16 .7 7 @.32,.45,.05 r0,0,90 W; k .1 .24 7 @-.12,.45,.05 r0,0,90 R; c .08 .02 .1 6 @.72,.45,.05 r0,0,90 O!; b .5 .03 .4 @0,.93,0 A'},
    ]},
  {id: 'emberholt', name: 'Emberholt', kind: 'Volcanic world', sys: 'ignis', at: 1e6, c0: 6e5, r: 2.9, ui: '#e8502c', C: '#ff7a3c', A: '#ffd05a', perk: {click: 1.5, label: 'Taps are 50% stronger'},
    text: 'Black rock over a sea of fire. Mind the glow.',
    skins: [skin('Cinderfall', 0, '#ff6a1f', '#ffb13d', '#4a2e38', '#6b3a3c', '#8c4a40', '#c8705a', '#ff8a2a'), skin('Obsidian Reach', 1, '#ff3d3d', '#ff8a5c', '#241c30', '#362a44', '#4e3c5c', '#8a7296', '#ff5a4a'), skin('Solaris Core', 2, '#ffd23d', '#fff0a0', '#b8432a', '#d9612f', '#f08a3c', '#ffd68a', '#ffe45c'), skin('Golden Ember', 3, '#ff9f2f', '#ffe08a', '#6e4a1e', '#9c6c28', '#cc9838', '#ffe9a8', '#ffc83d')],
    rings: [['Cinder Rings', '#ff8a5c', '#6b2a20'], ['Inferno Halo', '#ff3c1e', '#ffcf6b'], ['Ashfall Ring', '#b88a6c', '#5a4038']],
    moons: [['Molten Moon', 1, '#ff8a3c'], ['Scorched Pair', 2, '#d8503c'], ['Twin Flames', 3, '#ffcf6b']],
    machines: [
      {name: 'Slag Crawler', desc: 'Eats rock, leaves treasure', m: 'b .8 .3 .5 @0,.34,0 C; b .9 .2 .16 @0,.14,.28 K; b .9 .2 .16 @0,.14,-.28 K; b .3 .24 .36 @.14,.6,0 W; b .04 .12 .26 @.3,.62,0 B!; k .2 .36 6 @-.56,.3,0 r0,0,90 M; c .05 .05 .3 6 @-.2,.62,.1 D'},
      {name: 'Lava Siphon', desc: 'Drinks from the hottest vein', m: 'c .5 .56 .14 8 @0,.07,0 D; c .3 .36 .5 8 @0,.38,0 K; c .26 .26 .3 8 @0,.42,0 x1.2,1,1.2 O!; t .5 .07 @.3,.5,0 M; c .12 .12 .5 6 @0,.85,0 W; h .2 @0,1.05,0 C'},
      {name: 'Heat Kite', desc: 'Surfs the rising heat', orbit: 1, m: 'b 1.3 .04 .6 @0,.6,0 r0,45,0 x1,1,.7 C; b .5 .06 .5 @0,.63,0 r0,45,0 A!; c .02 .02 .7 4 @0,.3,0 D; s .12 @0,.02,0 W; b .1 .03 .5 @0,.6,-.6 A'},
      {name: 'Cinder Forge', desc: 'The old way, at a new size', m: 'b 1 .2 .8 @0,.1,0 K; b .7 .5 .6 @0,.44,0 N; b .36 .28 .06 @0,.36,.31 O!; c .12 .16 .7 6 @.2,.95,-.1 D; c .1 .13 .5 6 @-.2,.85,-.1 D; s .1 @.2,1.34,-.1 O!; b .8 .08 .7 @0,.72,0 C'},
      {name: 'Caldera Tap', desc: 'Plugs right into the volcano', m: 'k .8 .8 8 @0,.36,0 K; c .3 .42 .2 8 @0,.7,0 D; c .24 .24 .1 8 @0,.8,0 O!; c .05 .05 1 5 @.4,.7,0 r0,0,18 ^3 M; t .3 .06 @0,1.18,0 r90,0,0 C; o .16 @0,1.2,0 A!'},
    ]},
  {id: 'cryovane', name: 'Cryovane', kind: 'Ice world', sys: 'ignis', at: 1e8, c0: 7e7, r: 2.9, ui: '#3f8fd0', C: '#9be4ff', A: '#5c8cff', perk: {out: 1.5, label: 'Machines make 50% more'},
    text: 'Frozen so hard the light creaks.',
    skins: [skin('Frostbound', 0, '#5fb4e8', '#a8dcf5', '#d8f0fb', '#ffffff', '#b8d8ee', '#ffffff', '#7ce8ff'), skin('Glacier Rift', 1, '#1f5fae', '#4f9ad8', '#8cc4ec', '#c4e4f8', '#6aa0d0', '#ffffff', '#4fb8ff'), skin('Aurora Frost', 2, '#2c5a8a', '#6fb0c0', '#bfe8dc', '#e8fff6', '#8ac0b8', '#ffffff', '#7dffb0'), skin('Diamond Core', 3, '#8a9cff', '#c4ccff', '#e4e8ff', '#ffffff', '#c8b8f0', '#fff4ff', '#d4b8ff')],
    rings: [['Frozen Rings', '#9fd0f0', '#5c8cb8'], ['Glacial Halo', '#e4f6ff', '#7fb3d9'], ['Diamond Ring', '#ffffff', '#c4b8ff']],
    moons: [['Frost Moon', 1, '#cfe9ff'], ['Ice Twins', 2, '#e8f8ff'], ['Polar Trio', 3, '#b8d4ff']],
    machines: [
      {name: 'Ice Saw', desc: 'Cuts perfect blue blocks', m: 'b .9 .12 .4 @0,.12,0 D; c .42 .42 .06 12 @.1,.52,0 r90,0,0 M; c .12 .12 .12 6 @.1,.52,0 r90,0,0 R; b .3 .4 .3 @-.34,.38,0 A; b .06 .4 .06 @.46,.36,.1 D; b .22 .2 .22 @.6,.1,.24 C!'},
      {name: 'Frost Drill', desc: 'A screw the size of a church', m: 'k .3 .7 6 @0,.32,0 r180,0,0 M; t .24 .05 @0,.4,0 r90,0,0 C; t .16 .05 @0,.22,0 r90,0,0 C; c .34 .34 .24 6 @0,.78,0 A; c .05 .05 .9 5 @.42,.42,0 r0,0,12 ^3 W; h .24 @0,.9,0 W; s .06 @0,1.18,0 B!'},
      {name: 'Aurora Net', desc: 'Catches light on the wind', orbit: 1, m: 't .6 .05 @0,.6,0 W; b 1.1 .02 .02 @0,.6,0 E!; b 1 .02 .02 @0,.78,0 E!; b 1 .02 .02 @0,.42,0 E!; b .02 1.1 .02 @0,.6,0 T!; b .02 1 .02 @.2,.6,0 T!; b .02 1 .02 @-.2,.6,0 T!; s .12 @0,1.24,0 A; b .3 .06 .2 @0,-.02,0 D'},
      {name: 'Glacier Train', desc: 'Never late, always cold', m: 'b 1.5 .06 .34 @0,.05,0 D; b .5 .36 .3 @.42,.3,0 A; k .2 .24 4 @.76,.24,0 r0,45,-90 W; b .4 .28 .28 @-.1,.27,0 W; b .4 .28 .28 @-.56,.27,0 W; b .22 .12 .32 @.5,.38,0 B!; o .14 @-.1,.48,0 C!; o .14 @-.56,.48,0 C!'},
      {name: 'Zero Vault', desc: 'Stores dust at absolute zero', m: 'c .6 .7 .2 6 @0,.1,0 D; c .5 .5 .6 6 @0,.5,0 W; t .52 .06 @0,.5,0 r90,0,0 A; c .24 .24 .08 10 @0,.48,.45 r90,0,0 M; t .15 .03 @0,.48,.52 G; k .5 .3 6 @0,.95,0 C; o .16 @0,1.25,0 B!'},
    ]},
  {id: 'thornreach', name: 'Thornreach', kind: 'Crystal world', sys: 'ignis', at: 1e10, c0: 7e9, r: 2.9, ui: '#9540e0', C: '#e07aff', A: '#7ce0ff', perk: {tool: .75, label: 'Tools cost 25% less'},
    text: 'Crystals grow here like weeds. Sharp ones.',
    skins: [skin('Amethyst Bloom', 0, '#c04ae8', '#e88aff', '#5a2ca0', '#7a3cc8', '#9a5ae0', '#e0b0ff', '#ff7af0'), skin('Nebula Thorn', 1, '#3a6af0', '#7ab0ff', '#3c2a8a', '#5a40b8', '#8a60d8', '#c8c0ff', '#6ab8ff'), skin('Thornspire', 2, '#ff5a9a', '#ffa0c0', '#6a1e5a', '#983078', '#c84c98', '#ffc0e0', '#ff8ac8'), skin('Void Bloom', 3, '#28d0a8', '#8affd8', '#241450', '#3a2078', '#5a34a0', '#a080e8', '#5affc8')],
    rings: [['Thorn Halo', '#d879e8', '#8f3ce0'], ['Bramble Ring', '#a040c0', '#4c1c9e'], ['Crystalline Halo', '#ff8cff', '#8ce8ff']],
    moons: [['Bloom Moon', 1, '#d879e8'], ['Twin Thorns', 2, '#a05ae8'], ['Thorn Eclipse', 3, '#7038c0']],
    machines: [
      {name: 'Crystal Harp', desc: 'Plays the note that makes dust fall', m: 'b .9 .1 .3 @0,.05,0 D; c .05 .07 1.1 6 @-.36,.6,0 r0,0,8 G; c .05 .05 .9 6 @.05,1,0 r0,0,65 G; c .015 .015 .8 4 @-.2,.55,0 A!; c .015 .015 .7 4 @-.04,.48,0 A!; c .015 .015 .6 4 @.12,.4,0 A!; c .015 .015 .5 4 @.27,.32,0 A!'},
      {name: 'Bloom Press', desc: 'Squeezes glow out of petals', m: 'c .3 .4 .26 6 @0,.13,0 D; o .28 @0,.5,0 C!; k .16 .6 4 @.42,.42,0 r0,0,-40 ^6 C; t .34 .05 @0,.3,0 r90,0,0 G; s .08 @0,.92,0 A!'},
      {name: 'Thorn Loom', desc: 'Weaves crystal into cloth', m: 'b .1 1 .1 @.45,.5,0 P; b .1 1 .1 @-.45,.5,0 P; b 1.1 .1 .16 @0,1,0 G; b 1.1 .1 .3 @0,.05,0 D; b .76 .7 .03 @0,.6,0 C; b .76 .06 .06 @0,.4,.03 A!; b .76 .06 .06 @0,.7,.03 A!; k .08 .3 4 @.45,1.2,0 A; k .08 .3 4 @-.45,1.2,0 A'},
      {name: 'Shard Choir', desc: 'Singing satellites, perfectly in tune', orbit: 1, m: 'o .26 @0,.6,0 x1,1.6,1 C!; o .12 @.5,.6,0 x1,1.8,1 ^5 A!; t .5 .025 @0,.6,0 r90,0,0 G; t .3 .025 @0,.6,0 G'},
      {name: 'Prism Tower', desc: 'Splits one star into seven', m: 'c .4 .52 .2 3 @0,.1,0 D; c .16 .3 .9 3 @0,.62,0 W; c .36 .02 .5 3 @0,1.3,0 A; o .14 @0,1.72,0 C!; b .6 .03 .06 @.4,1.3,0 r0,0,20 R!; b .6 .03 .06 @.4,1.3,0 r0,40,8 Y!; b .6 .03 .06 @.4,1.3,0 r0,-40,-5 B!'},
    ]},
  {id: 'voidmere', name: 'Voidmere', kind: 'Shattered world', sys: 'ignis', at: 1e12, c0: 7e11, r: 3.2, ui: '#6a4df0', C: '#8f6bff', A: '#ffcf6b', perk: {comet: 1.5, label: 'Comets pay 50% more'},
    text: 'It broke long ago. The heart is still burning.',
    skins: [skin('Umbral Depths', 0, '#7a4dff', '#a884ff', '#2a2540', '#383252', '#4c4568', '#8078a8', '#9a6bff'), skin('Event Horizon', 1, '#ffb13d', '#ffd98a', '#1e1a24', '#2e2834', '#443a48', '#8a7868', '#ffc04d'), skin('Cosmic Abyss', 2, '#1fd0ff', '#8ae8ff', '#141e3a', '#1e2c52', '#30426e', '#6888c0', '#4ad8ff'), skin('Eternal Singularity', 3, '#ff4a8a', '#ff9ac0', '#28141e', '#40202e', '#5c3044', '#a86a88', '#ff6aa0')],
    rings: [['Void Halo', '#8b5cf6', '#2a1450'], ['Event Ring', '#ffcf6b', '#40280a'], ['Eternal Halo', '#c0a8ff', '#ff6aa0']],
    moons: [['Shade Moon', 1, '#4a3a6e'], ['Phantom Moons', 2, '#8b5cf6'], ['Echo Moons', 3, '#c0a8ff']],
    machines: [
      {name: 'Gravity Hook', desc: 'Reels in passing asteroids', m: 'c .4 .5 .2 6 @0,.1,0 K; b .16 1 .16 @0,.6,0 M; t .3 .08 @.16,1.2,0 A; b .5 .1 .1 @.1,1.05,0 M; o .15 @.16,1.2,0 C!; b .3 .3 .3 @-.24,.34,0 D'},
      {name: 'Rift Lantern', desc: 'Lights the cracks between stars', orbit: 1, m: 'c .3 .3 .06 6 @0,1,0 G; c .3 .3 .06 6 @0,.3,0 G; c .025 .025 .7 4 @.26,.65,0 ^6 G; o .24 @0,.65,0 x1,1.3,1 C!; t .1 .03 @0,1.14,0 G; k .16 .24 6 @0,.16,0 r180,0,0 D'},
      {name: 'Shatter Mill', desc: 'Grinds moons into powder', m: 'b .9 .2 .7 @0,.1,0 D; c .4 .4 .3 8 @-.02,.62,.16 r90,0,0 M; b .14 .5 .34 @.36,.62,.16 r0,0,0 ^1 K; b .1 .94 .34 @-.02,.62,.16 K; b .94 .1 .34 @-.02,.62,.16 K; s .13 @-.02,.62,.36 C!; b .2 .3 .3 @-.4,.3,-.3 A'},
      {name: 'Null Engine', desc: 'Runs on nothing at all', m: 'c .5 .6 .24 8 @0,.12,0 K; s .32 @0,.66,0 K; t .48 .06 @0,.66,0 r70,0,0 C!; t .58 .04 @0,.66,0 r110,20,0 A; k .12 .3 4 @.48,.36,0 r0,0,-20 ^4 M'},
      {name: 'Core Cage', desc: 'Holds the heart of a dead world', m: 'c .62 .7 .16 6 @0,.08,0 D; b .08 1.1 .08 @.5,.6,0 r0,0,10 ^6 A; c .46 .46 .1 6 @0,1.14,0 D; s .3 @0,.62,0 C!; t .42 .03 @0,.62,0 r90,0,0 W; k .2 .4 6 @0,1.38,0 A'},
    ]},
  {id: 'solace', name: 'Solace', kind: 'Desert world', sys: 'vigil', at: 0, c0: 60, r: 9, ui: '#d98324', C: '#ffc04d', A: '#4fd8c4', perk: {out: 2, label: 'Machines make 2× more'}, cross: 1.25,
    text: 'Two sunsets every evening.',
    skins: [skin('Golden Dunes', 0, '#35c4b8', '#fff0b8', '#ffcf73', '#f2ab4e', '#c9743c', '#ffe9b8', '#ffe27a'), skin('Rose Desert', 1, '#4a9ae0', '#ffe0d0', '#ffb09a', '#f08878', '#b85a68', '#ffe4dc', '#ffa8b8'), skin('White Sands', 2, '#28a0c8', '#ffffff', '#fff4dc', '#ecdcb8', '#b8a488', '#ffffff', '#fff0a8')],
    rings: [['Sandglass Ring', '#ffd68a', '#c88a40'], ['Mirage Halo', '#8af0e0', '#ffd68a'], ['Sunset Bands', '#ff9a6a', '#d85a7a']],
    moons: [['Amber Moon', 1, '#ffc870'], ['Dune Sisters', 2, '#f0a860'], ['Caravan', 3, '#ffe0a8']],
    machines: [
      {name: 'Dune Sifter', desc: 'Shakes gold from the sand', m: 'b .9 .08 .6 @0,.5,0 r0,0,12 M; b .8 .1 .5 @0,.56,0 r0,0,12 C; b .08 .5 .08 @.34,.25,.2 D; b .08 .4 .08 @-.34,.2,.2 D; b .08 .5 .08 @.34,.25,-.2 D; b .08 .4 .08 @-.34,.2,-.2 D; k .24 .24 6 @-.6,.12,0 G!; b .2 .2 .2 @.3,.74,0 A'},
      {name: 'Twin Mirror', desc: 'One dish for each sun', m: 'c .3 .4 .14 8 @0,.07,0 D; b .1 .7 .1 @0,.4,0 M; b .9 .08 .08 @0,.72,0 M; c .34 .08 .14 8 @.42,.86,0 r30,0,0 W; c .34 .08 .14 8 @-.42,.86,0 r-30,0,0 W; s .1 @.42,1.02,.1 G!; s .1 @-.42,1.02,-.1 O!'},
      {name: 'Sun Sail', desc: 'Catches both dawns', orbit: 1, m: 'b .05 1.4 .05 @0,.7,0 N; b .7 1 .03 @.36,.75,0 r0,20,0 G; b .7 1 .03 @-.36,.75,0 r0,-20,0 O; b .3 .16 .5 @0,.08,0 W; s .08 @0,1.44,0 A!'},
      {name: 'Glass Kiln', desc: 'Turns dunes into windows', m: 'c .5 .56 .3 8 @0,.15,0 N; h .5 @0,.3,0 O; b .3 .26 .1 @0,.24,.5 Y!; c .1 .14 .5 6 @.1,.95,-.1 N; c .14 .1 .4 6 @.7,.2,0 A!; c .1 .07 .3 6 @.7,.15,.34 B!'},
      {name: 'Oasis Works', desc: 'A garden that earns its keep', m: 'c .7 .74 .1 9 @0,.05,0 C; c .42 .42 .06 9 @.1,.11,0 A!; c .04 .06 .8 5 @-.4,.5,0 r0,0,8 N; k .34 .18 5 @-.46,.94,0 E; k .24 .16 5 @-.46,1.06,0 E; c .03 .05 .5 5 @-.3,.35,.36 N; k .26 .16 5 @-.3,.64,.36 E; b .3 .3 .3 @.44,.25,-.36 W; h .16 @.44,.4,-.36 G'},
    ]},
  {id: 'brume', name: 'Brume', kind: 'Fog world', sys: 'vigil', at: 1e8, c0: 5e7, r: 4, ui: '#2f8f96', C: '#7ff0dc', A: '#ffb36b', perk: {click: 1.5, label: 'Taps are 50% stronger'}, cross: 1.25,
    text: 'Listen for the bells. They mean ground.',
    skins: [skin('Sea of Mist', 0, '#cfeee8', '#a8dcd4', '#3c7a80', '#2f6470', '#4a8a8c', '#8ac8b8', '#a0ffe8'), skin('Peach Haze', 1, '#ffe4d0', '#ffc8a8', '#a0606a', '#844c60', '#b87078', '#ffb8a0', '#ffd0a0'), skin('Moonmilk', 2, '#e4e8ff', '#c0c8f8', '#4a5090', '#3c4078', '#6068a8', '#a0a8e8', '#c8d0ff')],
    rings: [['Vapour Trail', '#d8fff4', '#70b8b0'], ['Lantern Halo', '#ffc88a', '#a05c3c'], ['Whisper Bands', '#a8c8ff', '#6078b8']],
    moons: [['Fogbell', 1, '#c8f0e8'], ['Drifters', 2, '#8ad0c8'], ['Lost Lamps', 3, '#ffc88a']],
    machines: [
      {name: 'Fog Bell', desc: 'Rings, and the mist pays up', m: 'b .7 .1 .7 @0,.05,0 N; b .08 1 .08 @.3,.5,0 D; b .08 1 .08 @-.3,.5,0 D; b .8 .1 .14 @0,1,0 N; c .12 .28 .4 8 @0,.68,0 G; s .08 @0,.46,0 C!; k .16 .2 4 @0,1.14,0 D'},
      {name: 'Mist Still', desc: 'Bottles the morning', m: 'c .32 .36 .5 8 @-.2,.25,0 G; k .32 .3 8 @-.2,.65,0 G; t .24 .05 @.1,.72,0 M; c .16 .2 .4 8 @.4,.2,0 C!; c .06 .06 .16 6 @.4,.48,0 N; b .3 .06 .3 @-.2,.03,0 O!'},
      {name: 'Stilt Lab', desc: 'Science, safely above it all', m: 'c .035 .035 .9 5 @.36,.42,0 r0,0,6 ^5 N; c .5 .44 .1 7 @0,.86,0 D; b .5 .3 .44 @0,1.06,0 W; k .5 .3 4 @0,1.36,0 r0,45,0 T; b .14 .14 .02 @.1,1.06,.23 A!; b .14 .14 .02 @-.1,1.06,.23 A!'},
      {name: 'Lantern Fleet', desc: 'Little boats that find the way', orbit: 1, m: 'b .8 .14 .3 @0,.2,0 N; k .15 .3 4 @.54,.2,0 r0,45,-90 N; b .05 .6 .05 @0,.55,0 D; s .2 @0,.98,0 A!; b .34 .3 .02 @-.2,.6,0 W; s .08 @.44,.42,0 C!'},
      {name: 'Cloud Anchor', desc: 'Ties the sky to the ground', m: 't .3 .07 @0,1.3,0 M; c .07 .07 1 6 @0,.7,0 M; b .7 .1 .1 @0,1,0 M; k .16 .3 4 @.44,.38,0 r0,0,50 D; k .16 .3 4 @-.44,.38,0 r0,0,-50 D; c .36 .44 .16 7 @0,.08,0 N; s .22 @.3,1.6,.1 W; s .28 @0,1.7,0 W; s .2 @-.3,1.6,-.1 W; s .1 @0,1.3,0 C!'},
    ]},
  {id: 'halo', name: 'Halo', kind: 'Ringed world', sys: 'vigil', at: 1e10, c0: 6e9, r: 5, ui: '#a765d8', C: '#ffd9f4', A: '#ffd35c', perk: {out: 3, click: 1.5, label: '3× machines and 1.5× taps'}, cross: 1.25,
    text: 'Islands in the sky, inside a golden ring.',
    skins: [skin('Lavender Sky', 0, '#f4c8ff', '#ffe4f8', '#a888e8', '#8c68d0', '#7450b8', '#fff0ff', '#ffe08a'), skin('Seraph', 1, '#ffe8b0', '#fff8e0', '#f0c0a0', '#e09a88', '#b87080', '#ffffff', '#fff0a0'), skin('Jade Halo', 2, '#a8f0d0', '#e4fff0', '#60b890', '#409878', '#2c7868', '#f0fff8', '#c8ff9a')],
    rings: [['Second Ring', '#ffe08a', '#c89838'], ['Rose Window', '#ff9ad0', '#8a60d8'], ['Choir Bands', '#ffffff', '#c8a8ff']],
    moons: [['Cherub', 1, '#ffe4f8'], ['Two Bells', 2, '#ffd98a'], ['Little Choir', 3, '#e0c8ff']],
    machines: [
      {name: 'Sky Garden', desc: 'Flowers full of light', m: 'k .5 .5 7 @0,.2,0 r180,0,0 N; c .56 .5 .12 7 @0,.5,0 E; c .03 .04 .5 5 @.1,.8,0 N; s .24 @.1,1.12,0 I; s .1 @-.26,.62,.16 G!; s .08 @-.1,.62,-.3 I!; s .08 @.34,.62,.2 C!'},
      {name: 'Echo Spire', desc: 'Repeats every coin twice', m: 'c .34 .44 .14 6 @0,.07,0 D; c .12 .26 .9 6 @0,.6,0 W; t .3 .035 @0,.5,0 r90,0,0 A!; t .24 .035 @0,.8,0 r90,0,0 A!; t .18 .035 @0,1.08,0 r90,0,0 A!; k .12 .4 6 @0,1.25,0 P'},
      {name: 'Ring Rail', desc: 'A tram that never stops', orbit: 1, m: 'b 1.7 .07 .1 @0,.12,0 G; b .7 .3 .34 @.2,.36,0 W; b .5 .12 .36 @.2,.4,0 B!; b .5 .26 .3 @-.5,.34,0 P; b .3 .1 .32 @-.5,.38,0 B!; k .15 .2 4 @.64,.34,0 r0,45,-90 W'},
      {name: 'Choir Dome', desc: 'A thousand voices, all on payroll', m: 'c .66 .7 .14 10 @0,.07,0 W; c .05 .05 .5 6 @.5,.38,0 ^8 W; c .62 .62 .08 10 @0,.66,0 G; h .52 @0,.7,0 P; s .2 @0,.36,0 C!; k .06 .3 6 @0,1.34,0 G'},
      {name: 'Halo Forge', desc: 'Makes rings for other worlds', m: 'b .8 .24 .5 @0,.12,0 D; b .4 .2 .3 @0,.34,0 M; t .5 .08 @0,.98,0 A!; t .5 .03 @0,.98,.1 W; k .1 .3 4 @.5,.4,0 r0,0,-30 P; k .1 .3 4 @-.5,.4,0 r0,0,30 P; o .12 @0,.98,0 C!'},
    ]},
  {id: 'cinderfall', name: 'Millford', kind: 'Wave world', sys: 'ton', at: 0, c0: 60, r: 9, ui: '#22749c', C: '#ffd257', A: '#8ae8ff', perk: {out: 4, label: 'Machines make 4× more'}, cross: 1.5,
    text: 'Those are not mountains.',
    skins: [skin('Endless Swell', 0, '#2c7fa0', '#4fa0b8', '#3a8ca8', '#5fb4c8', '#a8dce4', '#ffffff', '#b8f4ff'), skin('Black Tide', 1, '#24384e', '#3c5870', '#2e4860', '#4a6c88', '#88a8c0', '#ffffff', '#8ac8ff'), skin('Jade Swell', 2, '#1f9080', '#48b8a0', '#30a490', '#68ccb0', '#b0f0dc', '#ffffff', '#a8ffe0')],
    rings: [['Spindrift', '#d8f4ff', '#6aa8c0'], ['Undertow', '#3a7a9a', '#a8e8ff'], ['Lifeline', '#ffd257', '#a87830']],
    moons: [['Buoy Moon', 1, '#e8f4f8'], ['Tidelocked', 2, '#a8c8d8'], ['Three Hours', 3, '#ffe0a0']],
    machines: [
      {name: 'Storm Buoy', desc: 'Bobs, blinks, bills', m: 'c .4 .3 .24 8 @0,.12,0 R; c .36 .4 .1 8 @0,.28,0 W; c .03 .03 .8 4 @.2,.65,0 r0,0,16 ^4 M; c .12 .12 .1 6 @0,1.02,0 D; s .12 @0,1.14,0 G!'},
      {name: 'Wave Rider', desc: 'Surfs mountains for a living', m: 'b 1.2 .1 .3 @0,.16,0 r0,0,8 W; k .15 .4 4 @.76,.27,0 r0,45,-82 R; b .06 .8 .06 @0,.6,0 D; b .5 .7 .02 @-.26,.65,0 C; b .3 .2 .24 @-.4,.26,0 A; b .24 .14 .02 @-.5,-.02,0 D'},
      {name: 'Swell Turbine', desc: 'Every wave is a payday', m: 'c .3 .4 .3 8 @0,.15,0 D; b .14 .9 .14 @0,.6,0 W; c .14 .14 .24 8 @0,1.06,.06 r90,0,0 M; b .14 .6 .04 @0,1.36,.2 A; b .14 .6 .04 @.27,.9,.2 r0,0,-120 A; b .14 .6 .04 @-.27,.9,.2 r0,0,120 A; s .08 @0,1.06,.24 C!'},
      {name: 'Ring Ship', desc: 'Spinning gently through the years', orbit: 1, m: 't .6 .06 @0,.6,0 W; b .24 .2 .22 @.6,.6,0 M; b .24 .2 .22 @-.6,.6,0 M; b .2 .24 .22 @0,1.2,0 M; b .2 .24 .22 @0,0,0 M; b 1.1 .04 .04 @0,.6,0 D; c .14 .14 .5 7 @0,.6,0 r90,0,0 W; s .1 @0,.6,.3 B!'},
      {name: 'Tide Clock', desc: 'One tick here is a day back home', m: 'c .5 .6 .2 8 @0,.1,0 D; b .8 .9 .26 @0,.64,0 N; c .34 .34 .06 12 @0,.68,.14 r90,0,0 W; b .04 .26 .03 @0,.78,.19 K; b .2 .04 .03 @.08,.68,.19 R; k .6 .3 4 @0,1.22,0 r0,45,0 A; s .07 @0,1.42,0 C!'},
    ]},
  {id: 'vespera', name: 'Vespera', kind: 'Dusk giant', sys: 'ton', at: 1e9, c0: 6e8, r: 4.2, ui: '#b04cc0', C: '#ff9ae0', A: '#ffc45c', perk: {click: 2, label: 'Taps are 2× stronger'}, cross: 1.5,
    text: 'All sky, no ground, one enormous storm.',
    skins: [skin('Violet Dusk', 0, '#7a3c9c', '#a85ab8', '#c878c8', '#e8a0d0', '#ffc8c0', '#ffe8d8', '#ff8ad8'), skin('Ember Dusk', 1, '#8a3040', '#b84c48', '#e07850', '#f8a868', '#ffd498', '#fff0d0', '#ffb05c'), skin('Midnight Dusk', 2, '#2a2c70', '#404898', '#6070c0', '#88a0e0', '#c0d0f8', '#f0f4ff', '#8ac0ff')],
    rings: [['Dusk Bands', '#ffb8d8', '#8a4aa0'], ['Evening Halo', '#ffc45c', '#c0508a'], ['Night Shawl', '#6a5ac8', '#e0a8ff']],
    moons: [['First Star', 1, '#ffe8d8'], ['Two Dancers', 2, '#ff9ae0'], ['Night Watch', 3, '#a88aff']],
    machines: [
      {name: 'Dusk Balloon', desc: 'Drifts, sips, repeats', m: 's .42 @0,1,0 I; t .42 .04 @0,1,0 r90,0,0 G; c .02 .02 .5 4 @.18,.46,0 ^4 D; b .34 .2 .34 @0,.14,0 N; s .08 @0,.34,0 O!'},
      {name: 'Storm Reel', desc: 'Winds lightning onto a spool', m: 'c .4 .4 .1 10 @0,.05,0 D; c .18 .18 .7 8 @0,.45,0 C!; c .4 .4 .1 10 @0,.84,0 D; t .24 .04 @0,.3,0 r90,0,0 G; t .24 .04 @0,.45,0 r90,0,0 G; t .24 .04 @0,.6,0 r90,0,0 G; k .06 .5 5 @0,1.12,0 M; s .08 @0,1.38,0 Y!'},
      {name: 'Gas Trawler', desc: 'Big nets, bigger catch', orbit: 1, m: 'c .24 .2 1 7 @0,.4,0 r0,0,90 P; k .24 .3 7 @.64,.4,0 r0,0,-90 W; b .3 .26 .24 @.1,.7,0 W; b .2 .1 .26 @.14,.74,0 B!; b .9 .03 .5 @-.5,.06,0 r0,0,-20 G; c .12 .18 .12 6 @-.56,.4,0 r0,0,90 O!'},
      {name: 'Eye Anchor', desc: 'Moored in the middle of the storm', m: 'c .54 .4 .16 8 @0,.3,0 D; k .3 .36 8 @0,.06,0 r180,0,0 M; t .5 .05 @0,.44,0 r90,0,0 C!; s .3 @0,.74,0 W; s .16 @0,.78,.2 A!; k .07 .3 5 @0,1.16,0 G'},
      {name: 'Twilight Engine', desc: 'Runs on the last light of day', m: 'b .9 .16 .6 @0,.08,0 K; c .3 .3 .8 8 @0,.44,0 r0,0,90 P; t .32 .05 @.26,.44,0 r0,90,0 G; t .32 .05 @-.26,.44,0 r0,90,0 G; c .24 .24 .04 8 @.42,.44,0 r0,0,90 A!; c .1 .14 .5 6 @-.14,.9,0 D; c .1 .14 .5 6 @.14,.9,0 D; s .1 @-.14,1.2,0 I!; s .1 @.14,1.2,0 I!'},
    ]},
  {id: 'auric', name: 'Mano', kind: 'Frozen cloud world', sys: 'ton', at: 1e12, c0: 7e11, r: 4, ui: '#5c86a8', C: '#c4ecff', A: '#ff8a4d', perk: {out: 6, label: 'Machines make 6× more'}, cross: 1.5,
    text: 'The clouds froze solid. Trust no beacon.',
    skins: [skin('Ammonia Snow', 0, '#6890ac', '#a0bccc', '#dce8f0', '#f6fbff', '#a8bccc', '#ffffff', '#a8e4ff'), skin('Blue Bone', 1, '#38608c', '#6088b0', '#a8c4e0', '#d0e4f8', '#6c8cb0', '#ffffff', '#80c8ff'), skin('Rust and Snow', 2, '#7a5048', '#b08878', '#f0dcd0', '#fff6f0', '#b89080', '#ffffff', '#ffb890')],
    rings: [['Ice Dust', '#e4f4ff', '#88a8c0'], ['Beacon Line', '#ff8a4d', '#dce8f0'], ['Cold Shoulder', '#7090b0', '#c4ecff']],
    moons: [['Snowball', 1, '#ffffff'], ['Pale Pair', 2, '#d0e0f0'], ['Search Party', 3, '#ffb890']],
    machines: [
      {name: 'Cloud Pick', desc: 'Chips the sky into cubes', m: 'c .06 .06 1.1 6 @0,.6,0 r0,0,-20 N; b .7 .12 .12 @.2,1.1,0 r0,0,-20 M; k .08 .26 4 @.6,.93,0 r0,0,-110 M; b .3 .3 .3 @-.3,.15,.1 C; b .2 .2 .2 @.3,.1,.26 W; b .22 .22 .22 @.36,.11,-.2 C!'},
      {name: 'Beacon Hut', desc: 'This one tells the truth', m: 'b .7 .4 .6 @0,.2,0 A; c .32 .32 .72 3 @0,.46,0 r90,0,0 x1,1,.6 W; b .2 .28 .04 @0,.16,.31 Y!; c .03 .03 .8 5 @.26,.8,-.2 M; s .1 @.26,1.24,-.2 R!; b .3 .1 .3 @-.5,.05,.2 D'},
      {name: 'Ice Elevator', desc: 'Down is where the money is', m: 'b .08 1.3 .08 @.3,.65,.3 ^4 M; b .5 .4 .5 @0,.6,0 A; b .3 .18 .52 @0,.64,0 B!; b .7 .1 .7 @0,1.3,0 D; c .14 .14 .5 8 @0,1.42,0 r90,0,0 G; b .8 .08 .8 @0,.04,0 D'},
      {name: 'Rescue Ship', desc: 'Late, but it did come', orbit: 1, m: 'b 1 .24 .5 @0,.4,0 W; k .25 .4 4 @.68,.4,0 r0,45,-90 x1,1,1.3 W; b .4 .16 .3 @.2,.58,0 B!; b .3 .06 1.2 @-.2,.4,0 A; c .1 .13 .16 6 @-.56,.42,.15 r0,0,90 B!; c .1 .13 .16 6 @-.56,.42,-.15 r0,0,90 B!; b .5 .02 .52 @0,.4,0 R'},
      {name: 'Cold Reactor', desc: 'Burns backwards', m: 'c .6 .7 .2 8 @0,.1,0 D; c .3 .5 .7 8 @0,.55,0 W; c .4 .3 .24 8 @0,1,0 W; c .3 .3 .04 8 @0,1.13,0 C!; b .1 .5 .1 @.54,.4,0 ^4 A; t .46 .04 @0,.4,0 r90,0,0 B!'},
    ]},
  {id: 'nyxara', name: 'Nyxara', kind: 'Night world', sys: 'ton', at: 1e15, c0: 7e14, r: 4, ui: '#12879c', C: '#5cffd8', A: '#ff7ac8', perk: {click: 4, label: 'Taps are 4× stronger'}, cross: 1.5,
    text: 'No sun ever rose here. Life made its own.',
    skins: [skin('Glowwood', 0, '#1a3c78', '#2ad8c8', '#142c54', '#1c4068', '#285880', '#5cb8c8', '#4affdc'), skin('Rosenight', 1, '#4a1c58', '#ff7ab8', '#2c1440', '#421e58', '#5c2c70', '#c068a8', '#ff8ad0'), skin('Firefly', 2, '#1c3c30', '#d8e84a', '#14281e', '#20402c', '#30583a', '#88a850', '#f0ff6a')],
    rings: [['Moth Trail', '#5cffd8', '#1a5c70'], ['Lullaby', '#ff7ac8', '#4a2c80'], ['Deep Hours', '#4a7aff', '#a8f0ff']],
    moons: [['Night Lamp', 1, '#fff0b8'], ['Owl Eyes', 2, '#ffd84a'], ['Fireflies', 3, '#8affc8']],
    machines: [
      {name: 'Glow Farm', desc: 'Mushrooms in neat little rows', m: 'b 1 .1 .8 @0,.05,0 N; c .06 .08 .4 6 @-.28,.3,.1 W; h .22 @-.28,.46,.1 C!; c .05 .07 .6 6 @.1,.4,-.1 W; h .26 @.1,.66,-.1 A!; c .04 .06 .3 6 @.34,.24,.2 W; h .16 @.34,.36,.2 C!'},
      {name: 'Moth Swarm', desc: 'They bring dust to the light', orbit: 1, m: 's .13 @0,.6,0 x1,1,2 W; b .6 .03 .4 @.34,.66,.06 r0,20,24 C!; b .6 .03 .4 @-.34,.66,.06 r0,-20,-24 C!; b .36 .03 .26 @.24,.6,-.26 r0,-20,14 A!; b .36 .03 .26 @-.24,.6,-.26 r0,20,-14 A!; c .01 .01 .26 3 @.07,.74,.3 r40,0,-20 W; c .01 .01 .26 3 @-.07,.74,.3 r40,0,20 W'},
      {name: 'Night Kiln', desc: 'Bakes darkness into bricks', m: 'c .44 .54 .5 7 @0,.25,0 K; k .44 .5 7 @0,.75,0 K; b .24 .28 .1 @0,.2,.48 A!; s .07 @.3,.5,.26 ^5 C!; b .2 .14 .16 @.62,.07,.2 D; b .2 .14 .16 @.62,.07,-.02 D; b .2 .14 .16 @.62,.21,.1 D'},
      {name: 'Pulse Tree', desc: 'Its heartbeat is a cash register', m: 'c .1 .2 .8 6 @0,.4,0 D; c .05 .08 .5 5 @.2,.8,0 r0,0,-40 D; c .05 .08 .5 5 @-.2,.85,0 r0,0,40 D; s .3 @0,1.16,0 C!; s .22 @.4,1.04,0 C!; s .22 @-.4,1.1,0 A!; k .1 .3 4 @.3,.1,0 r0,0,-70 ^4 D'},
      {name: 'Star Well', desc: 'Drop a bucket, pull up a star', m: 'c .5 .54 .36 9 @0,.18,0 M; c .38 .38 .04 9 @0,.37,0 B!; b .07 .9 .07 @.42,.7,0 N; b .07 .9 .07 @-.42,.7,0 N; k .66 .34 4 @0,1.28,0 r0,45,0 P; c .05 .05 .8 6 @0,1,0 r0,0,90 N; o .15 @0,.72,0 Y!'},
    ]},
  {id: 'terminus', name: 'Terminus', kind: 'Dying world', sys: 'ton', at: 1e18, c0: 7e17, r: 4, ui: '#b0603c', C: '#ffb070', A: '#c8a8ff', perk: {out: 8, click: 4, label: '8× machines and 4× taps'}, cross: 1.5,
    text: 'Half of it has already fallen in.',
    skins: [skin('Last Light', 0, '#ff8a3c', '#ffc080', '#5c4a50', '#7c645e', '#a88870', '#e8d0b0', '#ffa050'), skin('Pale Ending', 1, '#8ab0ff', '#c8d8ff', '#58586c', '#787890', '#a8a8c0', '#f0f0ff', '#a0c0ff'), skin('Red Ending', 2, '#ff3c4c', '#ff9088', '#3c2028', '#5c3038', '#8a4c4c', '#d89888', '#ff5c5c')],
    rings: [['Debris Belt', '#c8a888', '#5c4038'], ['Final Orbit', '#ffb070', '#ffffff'], ['Last Word', '#c8a8ff', '#5c3c8a']],
    moons: [['Survivor', 1, '#d8c8b8'], ['Falling Pair', 2, '#a88870'], ['Three Farewells', 3, '#ffd0a0']],
    machines: [
      {name: 'Debris Net', desc: 'Catches the planet as it leaves', orbit: 1, m: 't .6 .05 @0,.6,0 r70,0,0 O; c .6 .1 .6 8 @0,.3,0 x1,.7,1 D; b .06 .06 1.1 @0,.6,0 G!; b 1.1 .06 .06 @0,.6,0 G!; s .12 @0,-.02,0 W; b .2 .2 .2 @.1,.74,.1 r20,30,0 N; b .14 .14 .14 @-.2,.7,-.1 r50,10,0 M'},
      {name: 'Edge Anchor', desc: 'Holds the rest in place', m: 'c .46 .56 .2 6 @0,.1,0 K; b .2 .9 .2 @0,.6,0 M; b .8 .16 .16 @0,.86,0 O; c .03 .03 1.1 4 @.5,.45,0 r0,0,30 ^3 G; o .16 @0,1.2,0 A!'},
      {name: 'Time Press', desc: 'Squeezes hours into gold', m: 'b .9 .16 .6 @0,.08,0 D; c .1 .1 .9 6 @.34,.6,0 G; c .1 .1 .9 6 @-.34,.6,0 G; b .9 .2 .5 @0,1.1,0 O; k .24 .3 8 @0,.86,0 r180,0,0 C!; k .24 .3 8 @0,.4,0 C!; c .28 .28 .05 8 @0,.22,0 W'},
      {name: 'Horizon Drill', desc: 'Mines the edge of forever', m: 'c .5 .6 .16 8 @0,.08,0 K; c .26 .34 .4 8 @0,.36,0 M; c .3 .3 .12 8 @0,.6,0 O; k .24 .8 6 @0,1.05,0 A!; t .34 .04 @0,.85,0 r90,0,0 G; t .24 .04 @0,1.05,0 r90,0,0 G; b .1 .5 .2 @.44,.3,0 ^4 D'},
      {name: 'Last Engine', desc: 'It will be running after the stars', m: 'c .74 .8 .16 10 @0,.08,0 K; c .5 .6 .4 10 @0,.36,0 O; t .58 .07 @0,.6,0 r90,0,0 G; s .36 @0,.86,0 C!; b .08 .8 .08 @.5,.86,0 r0,0,14 ^5 M; t .3 .06 @0,1.28,0 r90,0,0 G; k .14 .5 6 @0,1.5,0 A!'},
    ]},
];
export const WORLD = Object.fromEntries(WORLDS.map(w => [w.id, w]));
for (const w of WORLDS) w.machines.push(...MORE_MACHINES[w.id]);
for (const w of WORLDS) w.machines.forEach((m, i) => { m.world = w; m.i = i; m.cost = w.c0 * w.r ** i; });
const PAYBACK = 300, STEEP = 2.4;
export const sysWorlds = sys => WORLDS.filter(w => w.sys === sys);
// Seconds of its own output a fresh machine costs. Rises along each system so later worlds feel weighty.
// The first five machines of each world set the curve; the advanced ones sit on it by price.
for (const sys of Object.keys(SYSTEMS)) {
  const curve = []; for (const w of sysWorlds(sys)) for (const m of w.machines.slice(0, 5)) curve.push([Math.log(m.cost), curve.length]);
  const place = x => { let i = 1; while (i < curve.length - 1 && curve[i][0] < x) i++; const [x0, n0] = curve[i - 1], [x1, n1] = curve[i]; return n0 + (x - x0) / (x1 - x0) * (n1 - n0); };
  for (const w of sysWorlds(sys)) w.machines.forEach((m, i) => { const n = i < 5 ? curve.find(c => c[0] === Math.log(m.cost))[1] : Math.min(curve.length + 3, place(Math.log(m.cost))); m.cps = m.cost / (PAYBACK * STEEP ** n); });
}

export const STATION = [
  {id: 'prod', name: 'Production relay', max: 10, step: .3, rate: .15, text: n => `+${n * 30}% from this world's machines`, icon: 'gear'},
  {id: 'click', name: 'Mining uplink', max: 10, step: .15, rate: .12, text: n => `+${n * 15}% tap power in this system`, icon: 'tap'},
  {id: 'salvage', name: 'Salvage scanner', max: 5, step: .2, rate: .1, text: n => `+${n * 20}% from comets and asteroids`, icon: 'comet'},
  {id: 'fab', name: 'Orbital fabricator', max: 5, step: .03, rate: .18, text: n => `Machines here cost ${n * 3}% less`, icon: 'hammer'},
];
export const stationPrice = w => w.c0 * w.r ** 3.4;

// add: power per level · share: % of income per tap · mult: multiplies tap power
export const TOOLS = [
  {id: 'drill', name: 'Hand Drill', c: 40, add: 1, m: 'c .16 .2 .5 8 @0,.75,0 r0,0,20 R; k .12 .6 6 @.2,.2,0 r180,0,20 M; b .14 .5 .16 @-.24,.8,0 r0,0,-60 D; t .14 .03 @.1,.46,0 r90,0,20 G'},
  {id: 'chisel', name: 'Spark Chisel', c: 420, add: 5, m: 'c .11 .11 .6 6 @-.12,.85,0 r0,0,25 O; b .2 .5 .07 @.2,.35,0 r0,0,25 M; k .06 .3 4 @.5,.2,0 r0,0,-60 Y!; k .05 .24 4 @.2,-.02,.1 r180,0,0 Y!; t .12 .03 @.04,.62,0 r90,0,25 G'},
  {id: 'laser', name: 'Mining Laser', c: 4200, add: 24, m: 'b .8 .26 .24 @-.1,.7,0 W; c .1 .13 .3 7 @.4,.7,0 r0,0,-90 D; c .04 .04 .4 6 @.7,.7,0 r0,0,90 R!; b .16 .4 .18 @-.3,.42,0 r0,0,-14 D; b .3 .08 .1 @-.1,.88,0 B!'},
  {id: 'ion', name: 'Ion Blade', c: 42e3, add: 100, m: 'b .14 1 .05 @.12,.8,0 r0,0,-20 B!; k .07 .2 4 @.33,1.38,0 r0,0,-20 B!; b .44 .1 .14 @-.06,.3,0 r0,0,-20 G; c .06 .06 .34 6 @-.14,.1,0 r0,0,-20 D; o .09 @-.22,-.1,0 T!'},
  {id: 'amp', name: 'Fusion Amplifier', c: 25e4, grow: 3.2, max: 10, share: .01, m: 's .24 @0,.65,0 Y!; t .42 .05 @0,.65,0 r90,0,0 M; t .42 .05 @0,.65,0 O; t .42 .05 @0,.65,0 r0,60,0 M; c .2 .3 .16 7 @0,.1,0 D'},
  {id: 'plasma', name: 'Plasma Cutter', c: 1.2e6, add: 500, m: 'c .12 .16 .7 7 @-.1,.6,0 r0,0,-40 P; c .2 .12 .2 7 @.2,.96,0 r0,0,-40 M; k .12 .5 6 @.46,1.24,0 r0,0,-40 I!; b .12 .4 .14 @-.2,.3,0 r0,0,30 D; t .16 .03 @0,.7,0 r90,0,-40 G'},
  {id: 'pick', name: 'Crystal Pick', c: 2.4e7, add: 1300, m: 'c .05 .06 1.1 6 @0,.55,0 r0,0,14 N; o .16 @-.14,1.08,0 B!; k .12 .56 4 @.16,1.12,0 r0,0,-76 B!; k .12 .56 4 @-.42,.96,0 r0,0,104 B!; c .08 .08 .1 6 @.1,.12,0 G'},
  {id: 'core', name: 'Singularity Core', c: 3e8, grow: 60, max: 5, mult: 1.5, m: 's .28 @0,.65,0 K; t .4 .06 @0,.65,0 r75,0,0 O!; t .5 .03 @0,.65,0 r75,20,0 Y!; c .2 .34 .18 6 @0,.09,0 D; k .08 .24 4 @.34,.26,0 r0,0,-24 ^3 G'},
  {id: 'gaunt', name: 'Graviton Gauntlet', c: 5e9, add: 8000, m: 'b .5 .5 .3 @0,.75,0 D; b .11 .26 .28 @-.18,1.1,0 G; b .11 .3 .28 @-.05,1.12,0 G; b .11 .28 .28 @.08,1.11,0 G; b .11 .22 .28 @.21,1.08,0 G; b .16 .3 .2 @.34,.75,0 r0,0,-30 G; c .24 .3 .36 7 @0,.34,0 G; o .13 @0,.76,.18 P!'},
  {id: 'nova', name: 'Nova Hammer', c: 1e11, add: 50000, m: 'c .06 .07 1 6 @0,.5,0 N; b .8 .4 .4 @0,1.1,0 M; b .1 .46 .46 @.4,1.1,0 G; b .1 .46 .46 @-.4,1.1,0 G; o .16 @0,1.1,.2 O!; c .09 .09 .1 6 @0,.06,0 G'},
  {id: 'antimatter', name: 'Antimatter Chisel', c: 3e12, add: 5e5, m: 'c .1 .1 .5 6 @0,.95,0 K; t .16 .03 @0,.7,0 r90,0,0 P!; o .2 @0,.4,0 x.8,2,.5 P!; t .3 .02 @0,.45,0 r60,0,0 W!; s .1 @0,1.24,0 I!'},
  {id: 'omega', name: 'Omega Touch', c: 1e14, add: 6e6, m: 'b .2 .6 .2 @0,.95,0 G; s .12 @0,1.3,0 Y!; b .46 .34 .3 @.06,.5,0 G; b .14 .16 .3 @.12,.72,0 O; b .14 .14 .3 @.25,.7,0 O; c .24 .28 .24 7 @.04,.2,0 W; t .3 .03 @0,1.28,0 r90,0,0 Y!; t .42 .02 @0,1.28,0 r90,0,0 O!'},
];

TOOLS.push(...MORE_TOOLS); TOOLS.sort((a, b) => a.c - b.c);
for (const t of TOOLS) if (t.add) { const n = t.add * (t.c / 40) ** -.12, k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); t.add = n < 10 ? Math.round(n * 10) / 10 : Math.round(n / k) * k; }

export const MILES = [10, 25, 50, 75, 100, 150, 200, 250, 300, 350, 400, 450, 500];

export const RARITY = {common: {name: 'Common', color: '#7d9ab8', w: 62}, rare: {name: 'Rare', color: '#2f9bff', w: 27}, epic: {name: 'Epic', color: '#b04cff', w: 9}, legend: {name: 'Legendary', color: '#ffa414', w: 2}};
// v: bonus per copy (up to 10 copies)
export const RELICS = [
  {id: 'bolt', r: 'common', name: 'Lucky Bolt', k: 'out', v: .04, m: 'c .34 .34 .24 6 @0,.9,0 G; c .16 .16 .8 8 @0,.45,0 M; t .16 .03 @0,.3,0 r90,0,0 D; t .16 .03 @0,.5,0 r90,0,0 D'},
  {id: 'mitten', r: 'common', name: 'Miner’s Mitten', k: 'click', v: .06, m: 'b .5 .5 .3 @0,.7,0 R; b .5 .24 .3 @0,1.02,0 x.9,1,.9 R; b .18 .34 .24 @.34,.7,0 r0,0,-30 R; b .6 .2 .4 @0,.36,0 W'},
  {id: 'jar', r: 'common', name: 'Comet in a Jar', k: 'comet', v: .1, m: 'c .34 .34 .8 9 @0,.5,0 x1,1,1 B; c .28 .28 .14 9 @0,.97,0 N; s .2 @0,.55,.24 Y!; k .1 .3 5 @-.14,.7,.24 r0,0,45 O!'},
  {id: 'mug', r: 'common', name: 'Night Shift Mug', k: 'off', v: .08, m: 'c .32 .28 .64 9 @0,.4,0 T; t .2 .06 @.38,.4,0 T; c .26 .26 .04 9 @0,.72,0 N; s .08 @0,.95,0 W; s .06 @.08,1.1,0 W'},
  {id: 'coupon', r: 'common', name: 'Ancient Coupon', k: 'cost', v: .01, m: 'b .9 .5 .05 @0,.6,0 r0,0,12 Y; b .6 .08 .07 @0,.68,0 r0,0,12 R; b .4 .06 .07 @0,.52,0 r0,0,12 R; s .06 @.44,.7,0 W; s .06 @-.44,.5,0 W'},
  {id: 'spring', r: 'common', name: 'Bouncy Spring', k: 'heat', v: .04, m: 't .26 .05 @0,.2,0 r80,0,0 M; t .26 .05 @0,.4,0 r80,0,0 M; t .26 .05 @0,.6,0 r80,0,0 M; t .26 .05 @0,.8,0 r80,0,0 M; c .3 .3 .08 9 @0,.96,0 R; c .3 .3 .08 9 @0,.06,0 R'},
  {id: 'duck', r: 'common', name: 'Zero-G Duck', k: 'out', v: .04, m: 's .34 @0,.4,0 x1.2,.8,1 Y; s .22 @.22,.8,0 Y; k .1 .2 5 @.48,.78,0 r0,0,-90 O; s .04 @.34,.88,.16 K; s .04 @.34,.88,-.16 K; k .14 .3 4 @-.42,.5,0 r0,0,40 Y'},
  {id: 'goggles', r: 'common', name: 'Forge Goggles', k: 'crit', v: .005, m: 't .2 .07 @.24,.6,0 N; t .2 .07 @-.24,.6,0 N; c .17 .17 .06 10 @.24,.6,0 r90,0,0 O!; c .17 .17 .06 10 @-.24,.6,0 r90,0,0 O!; b .14 .08 .08 @0,.6,0 G'},
  {id: 'cat', r: 'rare', name: 'Station Cat', k: 'out', v: .1, m: 'c .2 .3 .5 7 @0,.3,0 K; s .24 @0,.76,0 K; k .08 .18 4 @.13,1,0 K; k .08 .18 4 @-.13,1,0 K; s .045 @.09,.8,.2 E!; s .045 @-.09,.8,.2 E!; c .04 .04 .5 5 @.3,.4,-.1 r0,0,-30 K; t .2 .03 @0,.58,0 r90,0,0 R'},
  {id: 'anvil', r: 'rare', name: 'Pocket Anvil', k: 'click', v: .14, m: 'b .5 .18 .4 @0,.1,0 D; b .26 .3 .26 @0,.32,0 D; b .7 .24 .36 @0,.58,0 M; k .15 .4 6 @.5,.6,0 r0,0,-90 M; o .1 @0,.85,0 O!'},
  {id: 'compass', r: 'rare', name: 'Star Compass', k: 'freq', v: .05, m: 'c .46 .46 .1 12 @0,.6,0 r70,0,0 G; c .38 .38 .12 12 @0,.61,0 r70,0,0 W; o .3 @0,.64,.06 r70,0,0 x.3,.3,1 R; t .1 .03 @0,1.08,-.16 G'},
  {id: 'hourglass', r: 'rare', name: 'Lazy Hourglass', k: 'off', v: .2, m: 'c .36 .36 .08 8 @0,.06,0 N; c .36 .36 .08 8 @0,1.1,0 N; k .3 .5 8 @0,.34,0 A; k .3 .5 8 @0,.84,0 r180,0,0 A; k .2 .24 8 @0,.24,0 Y!; c .03 .03 1 5 @.32,.58,0 ^3 G'},
  {id: 'crown', r: 'rare', name: 'Paper Crown', k: 'xp', v: .08, m: 'c .42 .38 .3 9 @0,.5,0 Y; k .12 .34 4 @.38,.8,0 ^6 Y; s .06 @.4,1,0 ^6 R; b .1 .1 .1 @0,.5,.4 B!'},
  {id: 'fuse', r: 'rare', name: 'Long Fuse', k: 'over', v: .08, m: 's .36 @0,.45,0 K; c .12 .12 .12 7 @0,.82,0 M; c .03 .03 .3 5 @.08,.98,0 r0,0,-30 N; s .09 @.18,1.14,0 O!; s .06 @.26,1.22,0 Y!'},
  {id: 'dice', r: 'rare', name: 'Loaded Die', k: 'crit', v: .01, m: 'b .6 .6 .6 @0,.6,0 r20,35,12 W; s .07 @.12,.72,.36 R; s .07 @.3,.5,.26 R; s .07 @0,.94,.06 R; s .07 @-.24,.6,.34 R'},
  {id: 'dragon', r: 'epic', name: 'Baby Star Dragon', k: 'out', v: .25, m: 's .3 @0,.4,0 x1,1,1.2 P; s .2 @0,.78,.24 P; k .06 .2 4 @.1,1,.2 G; k .06 .2 4 @-.1,1,.2 G; b .4 .03 .3 @.34,.66,-.1 r0,0,30 I; b .4 .03 .3 @-.34,.66,-.1 r0,0,-30 I; k .1 .5 5 @0,.3,-.46 r-70,0,0 P; s .04 @.09,.84,.4 Y!; s .04 @-.09,.84,.4 Y!; s .22 @0,.34,.16 W'},
  {id: 'fist', r: 'epic', name: 'Comet Knuckle', k: 'click', v: .35, m: 'b .5 .4 .4 @0,.7,0 G; b .12 .2 .44 @-.18,.94,.06 O; b .12 .2 .44 @-.03,.96,.06 O; b .12 .2 .44 @.12,.95,.06 O; c .2 .26 .3 7 @0,.36,0 D; k .2 .7 5 @0,.74,-.5 r-90,0,0 B!'},
  {id: 'sickle', r: 'epic', name: 'Critical Mass', k: 'critp', v: .3, m: 'o .3 @0,.65,0 R!; t .44 .04 @0,.65,0 r60,0,0 K; t .44 .04 @0,.65,0 r120,0,0 K; t .5 .03 @0,.65,0 G; s .07 @.5,.65,0 Y!'},
  {id: 'whale', r: 'epic', name: 'Sky Whale Song', k: 'freq', v: .12, m: 's .4 @0,.6,0 x1.5,.8,1 B; s .34 @.06,.48,0 x1.5,.7,1 W; b .3 .04 .7 @-.76,.74,0 r0,0,-24 B; b .24 .04 .3 @.1,.4,.44 r30,0,0 B; b .24 .04 .3 @.1,.4,-.44 r-30,0,0 B; s .04 @.48,.62,.28 K; s .08 @.1,1.06,0 A!'},
  {id: 'blueprint', r: 'epic', name: 'Lost Blueprint', k: 'cost', v: .025, m: 'b .9 .7 .04 @0,.6,0 r-20,0,8 B; c .05 .05 .8 7 @.42,.68,0 r0,0,8 W; c .05 .05 .8 7 @-.42,.54,0 r0,0,8 W; t .16 .015 @0,.62,.04 r-20,0,0 W!; b .5 .02 .02 @0,.42,.12 r0,0,8 W!'},
  {id: 'heart', r: 'legend', name: 'Heart of Ignis', k: 'out', v: .6, m: 's .3 @.18,.8,0 O!; s .3 @-.18,.8,0 O!; k .43 .66 7 @0,.4,0 r180,0,0 O!; t .56 .04 @0,.64,0 r75,0,0 G; k .08 .3 4 @.1,1.2,0 Y!; k .06 .2 4 @-.12,1.16,0 Y!'},
  {id: 'finger', r: 'legend', name: 'The First Hammer', k: 'click', v: 1, m: 'c .07 .08 1 7 @0,.5,0 r0,0,18 G; b .84 .44 .44 @-.17,1.06,0 r0,0,18 W; b .1 .5 .5 @.24,1.2,0 r0,0,18 Y!; b .1 .5 .5 @-.58,.93,0 r0,0,18 Y!; o .14 @-.17,1.06,.24 B!; t .7 .02 @-.1,.9,0 r80,0,0 Y!'},
  {id: 'eye', r: 'legend', name: 'Gargantuo’s Eye', k: 'spark', v: .15, m: 's .32 @0,.65,0 K; t .46 .07 @0,.65,0 r78,0,0 O!; t .36 .04 @0,.65,0 Y!; t .6 .025 @0,.65,0 r78,0,0 W!; b .12 .3 .3 @0,.12,0 D'},
  {id: 'clover', r: 'legend', name: 'Nebula Clover', k: 'gold', v: .2, m: 's .2 @.2,.94,0 ^4 E!; s .1 @0,.94,0 Y!; c .03 .05 .8 5 @0,.45,0 E; c .3 .2 .3 7 @0,.14,0 N; s .05 @.4,1.2,0 ^3 Y!'},
];
export const RELIC = Object.fromEntries(RELICS.map(r => [r.id, r]));
export const EFFECT = {
  out: ['all output', 1], click: ['tap power', 1], comet: ['comet rewards', 1], off: ['offline earnings', 1], cost: ['cheaper machines', 1], heat: ['faster heat', 1],
  crit: ['critical chance', 1], critp: ['critical power', 1], freq: ['more comets', 1], xp: ['forge XP', 1], over: ['longer overdrive', 1], spark: ['sparks from rebirth', 1], gold: ['golden asteroid luck', 1],
};

// Permanent perks, laid out as a hammer-shaped constellation. x and y are 0…100.
export const PERKS = [
  {id: 'eternal', name: 'Eternal Flame', text: n => `All output ×${2 ** n}`, cost: [1, 12, 120, 1500], x: 50, y: 92, need: null},
  {id: 'warm', name: 'Warm Start', text: n => `Begin each run with ${[0, 10, 25, 50][n]} of your first three machines`, cost: [2, 15, 90], x: 50, y: 78, need: 'eternal'},
  {id: 'hands', name: 'Heavy Hands', text: n => `Tap power ×${+(1.5 ** n).toFixed(2)}`, cost: [2, 10, 60, 400], x: 50, y: 64, need: 'warm'},
  {id: 'auto', name: 'Tireless Hammer', text: n => `Taps by itself ${[0, 1, 2, 4, 6][n]}× a second`, cost: [4, 20, 80, 500], x: 50, y: 50, need: 'hands'},
  {id: 'crit', name: 'Sharp Eye', text: n => `+${n * 4}% critical chance`, cost: [5, 30, 150], x: 34, y: 42, need: 'auto'},
  {id: 'critp', name: 'Shatterpoint', text: n => `Criticals hit ${n * 50}% harder`, cost: [15, 75, 400], x: 19, y: 48, need: 'crit'},
  {id: 'over', name: 'Hot Metal', text: n => `Overdrive lasts ${n * 3}s longer`, cost: [6, 30, 160], x: 30, y: 26, need: 'crit'},
  {id: 'flare', name: 'White Heat', text: n => `Overdrive makes taps ×${5 + n * 2.5}`, cost: [25, 125, 800], x: 13, y: 28, need: 'over'},
  {id: 'mile', name: 'Master Builder', text: n => `Milestones multiply by ×${(2 + n * .1).toFixed(1)}`, cost: [20, 100, 600], x: 50, y: 32, need: 'auto'},
  {id: 'survey', name: 'Star Charts', text: n => `Worlds are discovered ${n * 25}% sooner`, cost: [3, 25], x: 66, y: 42, need: 'auto'},
  {id: 'deals', name: 'Bulk Contracts', text: n => `Machines cost ${n * 4}% less`, cost: [8, 40, 200], x: 81, y: 48, need: 'survey'},
  {id: 'comet', name: 'Comet Caller', text: n => `Comets arrive ${n * 30}% more often`, cost: [4, 20, 100], x: 70, y: 26, need: 'survey'},
  {id: 'gold', name: 'Gold Fever', text: n => `Golden asteroids are ${n * 50}% more likely`, cost: [15, 80, 450], x: 87, y: 28, need: 'comet'},
  {id: 'sleep', name: 'Long Night', text: n => `Offline: ${50 + n * 25}% output for up to ${8 + n * 8}h`, cost: [3, 30], x: 66, y: 72, need: 'hands'},
  {id: 'twin', name: 'Twin Dawn', text: n => `Vigil makes ×${3 ** n}`, cost: [30, 300], x: 40, y: 13, need: 'mile', gate: 'vigil'},
  {id: 'horizon', name: 'Event Horizon', text: n => `Gargantuo makes ×${3 ** n}`, cost: [150, 1500], x: 60, y: 13, need: 'mile', gate: 'ton'},
];
export const PERK = Object.fromEntries(PERKS.map(p => [p.id, p]));

export const STAGES = [['Ember star', '#ffb13d', '#ff5a1f'], ['White-gold star', '#fff0b8', '#ffb13d'], ['White star', '#ffffff', '#a8d4ff'], ['Blue-white star', '#d8f0ff', '#6ab4ff'], ['Azure star', '#8ad8ff', '#2f7cff'], ['Blue inferno', '#5cc4ff', '#1f4dff'], ['Black hole', '#8ad8ff', '#2f7cff']];

// Opening goals teach the game; after these, goals are generated forever.
export const INTRO = [
  {t: 'earn', n: 25, text: 'Mine 25 Stardust', hint: 'Tap the planet. Fast.'},
  {t: 'own', world: 'home', i: 0, n: 1, text: 'Buy a Scout Drone', hint: 'It mines while you do.'},
  {t: 'tool', id: 'drill', n: 1, text: 'Buy a Hand Drill', hint: 'Open Tools for stronger taps.'},
  {t: 'crystal', n: 1, text: 'Crack a crystal', hint: 'Tap the glowing crystal 3 times.'},
  {t: 'own', world: 'home', i: 0, n: 10, text: 'Own 10 Scout Drones', hint: '10 of anything doubles its output.'},
  {t: 'up', n: 1, text: 'Buy an upgrade', hint: 'Upgrades double a machine or tool.'},
  {t: 'over', n: 1, text: 'Reach Overdrive', hint: 'Keep tapping to fill the heat ring.'},
];

const fmtN = n => { const U = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'], e = Math.max(0, Math.floor(Math.log10(n) / 3 + 1e-9)); return n < 1000 ? n : +(n / 1000 ** e).toFixed(1) + U[e]; };
const ladder = (key, name, desc, tiers) => tiers.map(([n, title]) => ({id: key + n, name: title, desc: desc(fmtN(n)), check: s => s[key] >= n, prog: s => s[key] / n}));
export const TROPHIES = [
  ...ladder('best', '', n => `Earn ${n} Stardust in one run`, [[1e3, 'Getting Started'], [1e5, 'Rising Star'], [5e6, 'Cosmic Tycoon'], [1e9, 'Billionaire'], [1e12, 'Trillion and Beyond'], [1e15, 'Quadrillionaire'], [1e18, 'Out of Zeroes']]),
  ...ladder('taps', '', n => `Tap ${n} times`, [[100, 'Warming Up'], [1e3, 'Clicking Machine'], [1e4, 'Hammer Time'], [5e4, 'Wrists of Steel']]),
  ...ladder('crits', '', n => `Land ${n} critical taps`, [[25, 'Sweet Spot'], [500, 'Sharpshooter'], [5e3, 'Never Miss']]),
  ...ladder('overs', '', n => `Hit Overdrive ${n} times`, [[1, 'Red Hot'], [25, 'Heat Seeker'], [150, 'Permanently On Fire']]),
  ...ladder('comets', '', n => `Catch ${n} comets or asteroids`, [[10, 'Comet Chaser'], [100, 'Sky Fisher'], [500, 'Orbital Sweeper']]),
  ...ladder('golds', '', n => `Catch ${n} golden asteroids`, [[1, 'Golden Touch'], [20, 'Midas'], [100, 'All That Glitters']]),
  ...ladder('crystals', '', n => `Crack ${n} crystals`, [[5, 'Vein Hunter'], [100, 'Geologist']]),
  ...ladder('machines', '', n => `Own ${n} machines at once`, [[25, 'Small Crew'], [150, 'Industrialist'], [500, 'Megacorp'], [1500, 'Machine World']]),
  ...ladder('miles', '', n => `Reach ${n} machine milestones`, [[5, 'Doubled Up'], [50, 'Milestone Collector'], [250, 'Exponential']]),
  ...ladder('ups', '', n => n === 1 ? 'Buy an upgrade' : `Buy ${n} upgrades`, [[1, 'Room for Improvement'], [25, 'Tinkerer'], [100, 'Chief Engineer'], [300, 'Patent Office'], [600, 'Nothing Left to Improve']]),
  ...ladder('worlds', '', n => `Discover ${n} worlds`, [[2, 'New Horizons'], [5, 'Grand Tour'], [8, 'Under Twin Suns'], [13, 'Every World There Is']]),
  ...ladder('stations', '', n => n === 1 ? 'Build a station' : `Own ${n} stations at once`, [[1, 'A Home Above Home'], [5, 'Five-World Fleet'], [10, 'Perfect Constellation']]),
  ...ladder('rebirths', '', n => n === 1 ? 'Rebirth once' : `Rebirth ${n} times`, [[1, 'From the Ashes'], [2, 'A Distant Glimmer'], [4, 'A Rift in the Sky'], [6, 'Ignis Eternal'], [15, 'Eternal Return']]),
  ...ladder('relics', '', n => `Find ${n} different relics`, [[3, 'Curious'], [12, 'Curator'], [24, 'The Whole Museum']]),
  ...ladder('level', '', n => `Reach forge level ${n}`, [[5, 'Apprentice'], [20, 'Journeyman'], [50, 'Forge Master']]),
  ...ladder('looks', '', n => `Own ${n} planet looks`, [[1, 'Fashionable'], [12, 'Interior Designer'], [40, 'Art Director']]),
  ...ladder('fed', '', n => `Feed Ignis ${n} Stardust`, [[1e6, 'An Offering to the Void'], [1e12, 'Feast of Worlds'], [1e16, 'The Void, Satisfied']]),
];
