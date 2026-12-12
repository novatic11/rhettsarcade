// Static game data for Rustbound 2: a 3D reimagining of Rustbound's colony game.
// Credits buy buildings from the colony shop, typed wires carry resources between ports,
// exporters sell goods, the Observatory charts the Helios system and the Mill prints rockets.

export const RES = {
  energy:      { name: 'Energy',      color: '#f7c967', carrier: 'cable', desc: 'Electricity. Solar panels make it; almost every machine needs it.' },
  ore:         { name: 'Ore',         color: '#84b5ac', carrier: 'belt',  desc: 'Raw rock from Drills. Refine it into Metal.' },
  gas:         { name: 'Gas',         color: '#df6556', carrier: 'pipe',  desc: 'Volatile gas from Gas Wells. A Refueler Station turns it into rocket fuel.' },
  fuel:        { name: 'Fuel',        color: '#eaa878', carrier: 'pipe',  desc: 'Rocket fuel. Rockets burn it; Thermal Generators too.' },
  metal:       { name: 'Metal',       color: '#c9cfca', carrier: 'belt',  desc: 'Refined plate metal. Sell it, or build with it.' },
  components:  { name: 'Components',  color: '#e7a94c', carrier: 'belt',  desc: 'Machined parts for rockets and research.' },
  crystal:     { name: 'Crystal',     color: '#b892f2', carrier: 'belt',  desc: 'Silicate crystal. With Metal it becomes Electronics.' },
  electronics: { name: 'Electronics', color: '#62d69e', carrier: 'belt',  desc: 'Circuit boards for advanced engines, research and export.' },
  magmite:     { name: 'Magmite',     color: '#ff7b2e', carrier: 'belt',  desc: 'Glowing volcanic mineral from Ember. Refine with Metal into Alloy.' },
  alloy:       { name: 'Alloy',       color: '#86c4ee', carrier: 'belt',  desc: 'Heat-proof magmite alloy for Torch engines and Fusion Reactors.' },
};
export const GOODS = ['ore', 'metal', 'components', 'crystal', 'electronics', 'magmite', 'alloy'];
export const FLUIDS = ['gas', 'fuel'];
export const RES_ORDER = ['metal', 'components', 'electronics', 'alloy', 'fuel', 'gas', 'ore', 'crystal', 'magmite'];

// Per-second recipes. in/out are amounts per second at full speed.
export const RECIPES = {
  metal:       { name: 'Metal',       in: { ore: 2, energy: 2 }, out: { metal: 1 } },
  alloy:       { name: 'Alloy',       in: { metal: 0.5, magmite: 1, energy: 3 }, out: { alloy: 0.5 }, req: 'magma' },
  components:  { name: 'Components',  in: { metal: 1, energy: 2 }, out: { components: 0.5 } },
  electronics: { name: 'Electronics', in: { metal: 0.5, crystal: 1, energy: 3 }, out: { electronics: 0.4 }, req: 'crystal' },
  fuel:        { name: 'Fuel',        in: { gas: 2, energy: 1 }, out: { fuel: 5 } },
  science:     { name: 'Study Components',  in: { components: 0.25, energy: 2 }, out: { rp: 1 } },
  science2:    { name: 'Study Electronics', in: { electronics: 0.1, energy: 3 }, out: { rp: 3 }, req: 'research2' },
  burnfuel:    { name: 'Burn Fuel', in: { fuel: 0.5 }, out: { energy: 14 } },
  fusegas:     { name: 'Fuse Gas',  in: { gas: 0.5 }, out: { energy: 60 } },
};

export const EXPORT_PRICES = { metal: 5, crystal: 6, components: 15, magmite: 10, electronics: 40, alloy: 70 };

export const CATEGORIES = [
  { id: 'power', name: 'Power', key: '1' },
  { id: 'mining', name: 'Mining', key: '2' },
  { id: 'processing', name: 'Processing', key: '3' },
  { id: 'storage', name: 'Storage', key: '4' },
  { id: 'trade', name: 'Trade', key: '5' },
  { id: 'science', name: 'Science', key: '6' },
  { id: 'ships', name: 'Shipbuilding', key: '7' },
];

// Ports: { res, dir, x, z }. res is a resource id, 'goods' (any solid good the building accepts),
// 'fluid' (gas or fuel) or 'mined' (whatever the deposit under an extractor holds).
const P = (res, dir, x, z = 0) => ({ res, dir, x, z });

export const BUILDINGS = {
  solar: {
    name: 'Solar Panel', cat: 'power', cost: 75, buildTime: 2.5, radius: 0.5, gen: 6,
    ports: [P('energy', 'out', 0.55, 0)],
    desc: '6 energy/s in full sunlight, nothing at night. Panels on the sunny side work best.',
  },
  battery: {
    name: 'Battery Bank', cat: 'power', cost: 90, buildTime: 3, radius: 0.45, storeEnergy: 300,
    ports: [P('energy', 'in', -0.52, 0), P('energy', 'out', 0.52, 0)],
    desc: 'Stores 300 energy from connected panels and feeds it out when sunlight fades.',
  },
  thermal: {
    name: 'Thermal Generator', cat: 'power', cost: 300, buildTime: 5, radius: 0.6, unlock: 'thermal', recipes: ['burnfuel'],
    ports: [P('fuel', 'in', -0.68, 0), P('energy', 'out', 0.68, 0)],
    desc: 'Burns 0.5 fuel/s for a steady 14 energy/s, day or night.',
  },
  geo: {
    name: 'Geothermal Plant', cat: 'power', cost: 600, buildTime: 7, radius: 0.7, gen: 20, needsVent: true, unlock: 'geo',
    ports: [P('energy', 'out', 0.78, 0)],
    desc: 'Taps a thermal vent for a constant 20 energy/s. Must stand on a vent.',
  },
  fusion: {
    name: 'Fusion Reactor', cat: 'power', cost: 1500, goods: { alloy: 20 }, buildTime: 9, radius: 0.85, unlock: 'fusion', recipes: ['fusegas'],
    ports: [P('gas', 'in', -0.95, 0), P('energy', 'out', 0.95, 0)],
    desc: 'Fuses 0.5 gas/s into 60 energy/s. Needs 20 Alloy in storage to build.',
  },
  drill: {
    name: 'Drill', cat: 'mining', cost: 120, buildTime: 4, radius: 0.55, extract: ['ore', 'crystal'], rate: 2, power: 1,
    ports: [P('energy', 'in', -0.6, 0), P('mined', 'out', 0.6, 0)],
    desc: '2 ore/s on an ore deposit. Needs 1 energy/s. Can mine Crystal after Crystal Lattice Theory.',
  },
  gaswell: {
    name: 'Gas Well', cat: 'mining', cost: 25, buildTime: 3, radius: 0.5, extract: ['gas'], rate: 2, power: 1,
    ports: [P('energy', 'in', -0.56, 0), P('gas', 'out', 0.56, 0)],
    desc: '2 gas/s on a gas basin. Needs 1 energy/s. Ready to become fuel.',
  },
  magdrill: {
    name: 'Magma Drill', cat: 'mining', cost: 500, buildTime: 6, radius: 0.65, extract: ['magmite'], rate: 1, power: 3, unlock: 'magma',
    ports: [P('energy', 'in', -0.7, 0), P('magmite', 'out', 0.7, 0)],
    desc: 'Heat-shielded drill: 1 magmite/s on Ember’s magmite seams. Needs 3 energy/s.',
  },
  refinery: {
    name: 'Metal Refinery', cat: 'processing', cost: 200, buildTime: 4, radius: 0.62, recipes: ['metal', 'alloy'],
    ports: [P('energy', 'in', -0.68, 0.3), P('goods', 'in', -0.68, -0.3), P('goods', 'out', 0.68, 0)],
    desc: '1 metal/s from 2 ore/s and 2 energy/s. Later it can make Alloy.',
  },
  fab: {
    name: 'Fabricator', cat: 'processing', cost: 250, buildTime: 5, radius: 0.66, recipes: ['components', 'electronics'],
    ports: [P('energy', 'in', -0.72, 0.32), P('goods', 'in', -0.72, -0.32), P('goods', 'out', 0.72, 0)],
    desc: 'Robot workshop: 0.5 components/s from 1 metal/s. Builds Electronics after Crystal Lattice Theory.',
  },
  refueler: {
    name: 'Refueler Station', cat: 'processing', cost: 150, buildTime: 4, radius: 0.6, recipes: ['fuel'],
    ports: [P('energy', 'in', -0.66, 0.3), P('gas', 'in', -0.66, -0.3), P('fuel', 'out', 0.66, 0)],
    desc: 'Gas + energy → 2.5× fuel: 5 fuel/s from 2 gas/s. Wire it to a launchpad.',
  },
  warehouse: {
    name: 'Warehouse', cat: 'storage', cost: 80, buildTime: 3, radius: 0.7, storage: 400, holds: 'goods',
    ports: [P('goods', 'in', -0.76, 0), P('goods', 'out', 0.76, 0)],
    desc: 'Stores 400 goods (raw ore, crystal or magmite fill at most half). Rockets load from storage on the same world.',
  },
  reservoir: {
    name: 'Gas Reservoir', cat: 'storage', cost: 100, buildTime: 3, radius: 0.55, storage: 400, holds: 'fluid',
    ports: [P('fluid', 'in', -0.6, 0), P('fluid', 'out', 0.6, 0)],
    desc: 'Stores 400 gas or fuel. Rockets refuel from any fuel stored on their world.',
  },
  exporter: {
    name: 'Metal Exporter', cat: 'trade', cost: 5, buildTime: 2, radius: 0.55, sells: ['metal'], sellRate: 3,
    ports: [P('metal', 'in', -0.6, 0)],
    desc: 'Metal only. Sells up to 3 metal/s for 5 credits each.',
  },
  freight: {
    name: 'Freight Exporter', cat: 'trade', cost: 400, buildTime: 5, radius: 0.7, sells: ['components', 'electronics', 'alloy', 'crystal', 'magmite'], sellRate: 1.5, unlock: 'trade',
    ports: [P('goods', 'in', -0.76, 0.25), P('goods', 'in', -0.76, -0.25)],
    desc: 'Sells up to 1.5 goods/s: components 15, crystal 6, magmite 10, electronics 40, alloy 70 credits.',
  },
  lab: {
    name: 'Research Lab', cat: 'science', cost: 300, buildTime: 5, radius: 0.6, recipes: ['science', 'science2'],
    ports: [P('energy', 'in', -0.66, 0.28), P('goods', 'in', -0.66, -0.28)],
    desc: 'Studies 0.25 components/s into 1 research/s (Electronics: 3 research/s after Advanced Research).',
  },
  observatory: {
    name: 'Observatory', cat: 'science', cost: 800, buildTime: 7, radius: 0.7, power: 6,
    ports: [P('energy', 'in', -0.76, 0)],
    desc: 'Needs 6 energy/s. Every observation charts one new object: a world, a hidden deposit, a vent or a relic.',
  },
  mill: {
    name: 'Mill', cat: 'ships', cost: 250, buildTime: 6, radius: 0.8, unlock: 'rocketry', power: 3,
    ports: [P('energy', 'in', -0.88, 0.3), P('goods', 'in', -0.88, -0.3), P('goods', 'in', 0.88, 0)],
    desc: 'Shipyard. Design a rocket, then print it onto a free launchpad from the Metal and Components wired in.',
  },
  launchpad: {
    name: 'Launchpad', cat: 'ships', cost: 600, buildTime: 10, radius: 1.35, pad: true, assembles: true, storage: 200, holds: 'goods', fuelStore: 400,
    ports: [P('fuel', 'in', -1.42, 0.45), P('goods', 'in', -1.42, -0.45), P('goods', 'out', 1.42, 0)],
    desc: 'Rockets are printed, fuelled and launched here. Holds 400 fuel and 200 goods.',
  },
  pad: {
    name: 'Landing Pad', cat: 'ships', cost: 300, buildTime: 7, radius: 1.05, pad: true, storage: 200, holds: 'goods', fuelStore: 300, unlock: 'rocketry',
    ports: [P('fuel', 'in', -1.12, 0.35), P('goods', 'in', -1.12, -0.35), P('goods', 'out', 1.12, 0)],
    desc: 'Rockets land, unload, refuel and take off here. Holds 300 fuel and 200 goods.',
  },
  hub: {
    name: 'Outpost Hub', cat: 'storage', cost: 0, buildTime: 0, radius: 0.85, storage: 300, holds: 'goods', gen: 6, noBuild: true,
    ports: [P('energy', 'out', 0.2, 0.92), P('goods', 'in', -0.92, 0), P('goods', 'out', 0.92, 0)],
    desc: 'The habitat a Colony Module unfolds into. Stores 300 goods; its reactor makes 6 energy/s.',
  },
};
export const BUILD_ORDER = ['solar', 'battery', 'thermal', 'geo', 'fusion', 'drill', 'gaswell', 'magdrill', 'refinery', 'fab', 'refueler', 'warehouse', 'reservoir', 'exporter', 'freight', 'lab', 'observatory', 'mill', 'launchpad', 'pad'];

export const RESEARCH = [
  { id: 'bits', name: 'Hardened Drill Bits', branch: 'Extraction', tier: 0, cost: 50, req: [], desc: 'Drills and Gas Wells work 50% faster.' },
  { id: 'deepcore', name: 'Deep Core Drilling', branch: 'Extraction', tier: 2, cost: 200, req: ['bits', 'crystal'], desc: 'Extractors run at double the base rate.' },
  { id: 'magma', name: 'Magmite Processing', branch: 'Extraction', tier: 3, cost: 250, req: ['bits'], reqWorld: 'ember', desc: 'Unlocks the Magma Drill and the Refinery’s Alloy recipe.' },
  { id: 'refining', name: 'Efficient Refining', branch: 'Processing', tier: 0, cost: 60, req: [], desc: 'Refineries need only 1.5 ore per metal.' },
  { id: 'crystal', name: 'Crystal Lattice Theory', branch: 'Processing', tier: 1, cost: 100, req: [], reqDiscovery: 'crystal', desc: 'Drills mine Crystal and Fabricators build Electronics.' },
  { id: 'precision', name: 'Precision Fabrication', branch: 'Processing', tier: 2, cost: 180, req: ['refining', 'crystal'], desc: 'Refineries and Fabricators work 50% faster.' },
  { id: 'storage', name: 'Expanded Storage', branch: 'Logistics', tier: 0, cost: 50, req: [], desc: 'Warehouses, Reservoirs, Battery Banks and pad bays hold twice as much.' },
  { id: 'wires1', name: 'Heavy Conveyors', branch: 'Logistics', tier: 1, cost: 80, req: [], desc: 'Every wire and conveyor carries twice as much per second.' },
  { id: 'wires2', name: 'Mag-Rail Lines', branch: 'Logistics', tier: 2, cost: 200, req: ['wires1', 'crystal'], desc: 'Wires and conveyors carry four times the base amount.' },
  { id: 'trade', name: 'Trade Contracts', branch: 'Science & Trade', tier: 0, cost: 60, req: [], desc: 'Unlocks the Freight Exporter for Components, Electronics and Alloy.' },
  { id: 'research2', name: 'Advanced Research', branch: 'Science & Trade', tier: 2, cost: 150, req: ['crystal'], desc: 'Research Labs can study Electronics for 3 research/s.' },
  { id: 'longrange', name: 'Long-Range Optics', branch: 'Science & Trade', tier: 2, cost: 180, req: ['crystal'], desc: 'Observatories can chart Ember, the volcanic moon of Brontes.' },
  { id: 'rocketry', name: 'Orbital Rocketry', branch: 'Rocketry', tier: 1, cost: 80, req: [], desc: 'Unlocks the Mill, Landing Pads, the Kestrel engine, Small Tanks, Cargo Pods and the Colony Module.' },
  { id: 'cargo', name: 'Cargo Bays', branch: 'Rocketry', tier: 2, cost: 150, req: ['rocketry'], desc: 'Unlocks the Large Cargo Bay (150 cargo).' },
  { id: 'tanks', name: 'Heavy Tanks', branch: 'Rocketry', tier: 2, cost: 150, req: ['rocketry'], desc: 'Unlocks the Large Tank (250 fuel).' },
  { id: 'autoroute', name: 'Automated Cargo Routing', branch: 'Rocketry', tier: 2, cost: 160, req: ['rocketry'], desc: 'Rockets can fly repeating cargo routes between colonies.' },
  { id: 'hammer', name: 'Hammer Engine', branch: 'Rocketry', tier: 3, cost: 200, req: ['rocketry', 'crystal'], desc: 'Unlocks the Hammer: more than twice the thrust, 15% better fuel economy.' },
  { id: 'torch', name: 'Torch Engine', branch: 'Rocketry', tier: 4, cost: 400, req: ['hammer', 'magma'], desc: 'Unlocks the Torch: huge thrust, 30% better fuel economy.' },
  { id: 'solar2', name: 'High-Efficiency Solar', branch: 'Power', tier: 0, cost: 70, req: [], desc: 'Solar Panels make 50% more energy.' },
  { id: 'thermal', name: 'Thermal Generator', branch: 'Power', tier: 1, cost: 100, req: [], desc: 'Unlocks the Thermal Generator: steady energy from fuel.' },
  { id: 'cryo', name: 'Cryo Batteries', branch: 'Power', tier: 2, cost: 150, req: [], reqDiscovery: 'microbes', desc: 'Battery Banks store 2.5 times as much energy.' },
  { id: 'geo', name: 'Geothermal Tap', branch: 'Power', tier: 2, cost: 180, req: [], reqDiscovery: 'vent', desc: 'Unlocks the Geothermal Plant for thermal vents.' },
  { id: 'fusion', name: 'Fusion Reactor', branch: 'Power', tier: 4, cost: 450, req: ['geo', 'magma'], desc: 'Unlocks the Fusion Reactor: 60 energy/s from gas.' },
];
export const BRANCHES = ['Extraction', 'Processing', 'Logistics', 'Science & Trade', 'Rocketry', 'Power'];
export const DISCOVERY_NAMES = { crystal: 'Crystal samples', vent: 'A thermal vent', microbes: 'Cryo microbes' };

// Rocket modules, printed by the Mill from wired-in goods. Stacked bottom to top: engines, tanks, cargo, colony, cockpit.
export const MODULES = {
  kestrel: { name: 'Kestrel Engine', kind: 'engine', mass: 3, thrust: 60, eff: 1.0, cost: { metal: 20, components: 10 }, unlock: 'rocketry', desc: 'Reliable starter engine. 60 thrust.' },
  hammer:  { name: 'Hammer Engine', kind: 'engine', mass: 5, thrust: 140, eff: 0.85, cost: { metal: 30, components: 20, electronics: 10 }, unlock: 'hammer', desc: '140 thrust, 15% better economy.' },
  torch:   { name: 'Torch Engine', kind: 'engine', mass: 6, thrust: 280, eff: 0.7, cost: { metal: 20, components: 20, electronics: 15, alloy: 15 }, unlock: 'torch', desc: '280 thrust, 30% better economy.' },
  tank:    { name: 'Small Tank', kind: 'tank', mass: 1.5, fuel: 100, cost: { metal: 15 }, unlock: 'rocketry', desc: 'Holds 100 fuel.' },
  bigtank: { name: 'Large Tank', kind: 'tank', mass: 3.5, fuel: 250, cost: { metal: 30, components: 8 }, unlock: 'tanks', desc: 'Holds 250 fuel.' },
  pod:     { name: 'Cargo Pod', kind: 'cargo', mass: 1.5, cargo: 50, cost: { metal: 12, components: 6 }, unlock: 'rocketry', desc: 'Carries 50 goods.' },
  bay:     { name: 'Large Cargo Bay', kind: 'cargo', mass: 4, cargo: 150, cost: { metal: 25, components: 15 }, unlock: 'cargo', desc: 'Carries 150 goods.' },
  colony:  { name: 'Colony Module', kind: 'colony', mass: 6, cost: { metal: 40, components: 30 }, unlock: 'rocketry', desc: 'Lands and unfolds into an Outpost Hub with a landing pad.' },
};
export const COCKPIT = { name: 'Cockpit', mass: 2, cost: { metal: 10 } };
export const CARGO_MASS = 0.04;
export const FUEL_MASS = 0.02;
export const SHIP_SPEED = 5.5;
export const PRINT_TIME_PER_MODULE = 3;
export const EMERGENCY_COOLDOWN = 300;

// Worlds of the Helios system. pos is system space (Helios at the origin). Features use latitude/longitude in degrees.
export const WORLDS = {
  cinder: {
    name: 'Cinder', kind: 'Home planet', radius: 10, pos: [140, 0, 30], gravity: 1.0, solar: 1.0, day: 600, seed: 1201,
    blurb: 'Reliable sunlight and balanced deposits make Cinder the heart of your first colony.',
    challenge: 'Long nights. Spread solar panels around the world and keep Battery Banks charged.',
    resources: ['ore', 'gas', 'crystal'],
    style: 'rocky', palette: { low: '#7a3a26', mid: '#b0573a', high: '#d07a52', peak: '#e9a77c', crater: '#6a2e22', slope: '#8e4630', dust: '#e08e62' },
    atmosphere: '#ffb08a', atmoStrength: 0.4,
    terrain: { amp: 0.42, freq: 0.9, octaves: 5, ridge: 0.18, craters: 26, craterDepth: 0.35 },
    start: { lat: 8, lon: 0 },
    features: [
      { type: 'deposit', res: 'ore', lat: 15, lon: 13, size: 1.0, rich: 1 },
      { type: 'deposit', res: 'ore', lat: -5, lon: 17, size: 0.95, rich: 1 },
      { type: 'deposit', res: 'ore', lat: 24, lon: -13, size: 1.0, rich: 1 },
      { type: 'deposit', res: 'ore', lat: -16, lon: -20, size: 1.1, rich: 1 },
      { type: 'deposit', res: 'ore', lat: 38, lon: 62, size: 1.2, rich: 1 },
      { type: 'deposit', res: 'ore', lat: -34, lon: 118, size: 1.2, rich: 1 },
      { type: 'deposit', res: 'ore', lat: 6, lon: -150, size: 1.2, rich: 1 },
      { type: 'deposit', res: 'gas', lat: 30, lon: 20, size: 0.9, rich: 0.6 },
      { type: 'deposit', res: 'gas', lat: -30, lon: -8, size: 0.9, rich: 0.6 },
      { type: 'deposit', res: 'gas', lat: 60, lon: 150, size: 1.2, rich: 0.8 },
      { type: 'deposit', res: 'crystal', lat: -13, lon: 44, size: 0.85, rich: 0.5, hidden: true },
      { type: 'vent', lat: 30, lon: 44, size: 0.8, hidden: true },
      { type: 'anomaly', id: 'meteor', name: 'Meteoric Crystal Core', lat: -20, lon: 54, hidden: true, discovery: 'crystal', rp: 30, text: 'A fist-sized crystal fused into an old impact. Your engineers can now study crystal lattices.' },
      { type: 'anomaly', id: 'wreck', name: 'The Old Lander', lat: 44, lon: -56, hidden: true, credits: 400, text: 'The lander that brought the first crew to Cinder, half buried in dust. Salvage crews strip it for 400 credits of parts.' },
      { type: 'site', lat: 8, lon: 0 },
      { type: 'site', lat: -28, lon: 80 },
      { type: 'site', lat: 50, lon: -100 },
    ],
  },
  shard: {
    name: 'Shard', kind: 'Fractured metal moonlet', radius: 4.6, pos: [178, 6, 72], gravity: 0.28, solar: 1.2, day: 210, seed: 3307,
    blurb: 'A fractured metallic moonlet with excellent ore, crystal veins and gentle gravity.',
    challenge: 'Limited construction space: only the flatter hollows hold buildings. Almost no gas, so supply its fuel by route.',
    resources: ['ore', 'crystal'],
    style: 'asteroid', palette: { low: '#4a4552', mid: '#6d6478', high: '#8f84a0', peak: '#b4a9c4', crater: '#38343f', slope: '#5a5264', dust: '#9c8eac' },
    atmosphere: null,
    terrain: { amp: 0.32, freq: 1.2, octaves: 5, ridge: 0.25, craters: 14, craterDepth: 0.45, lumpy: 0.28 },
    features: [
      { type: 'deposit', res: 'ore', lat: 10, lon: 20, size: 0.75, rich: 2.2 },
      { type: 'deposit', res: 'ore', lat: -30, lon: 130, size: 0.75, rich: 2.2 },
      { type: 'deposit', res: 'ore', lat: 45, lon: -90, size: 0.75, rich: 2.2 },
      { type: 'deposit', res: 'crystal', lat: -10, lon: -10, size: 0.7, rich: 1.5 },
      { type: 'deposit', res: 'crystal', lat: 20, lon: 170, size: 0.7, rich: 1.5 },
      { type: 'anomaly', id: 'probe', name: 'Derelict Probe', lat: -45, lon: 60, hidden: true, rp: 120, text: 'A crashed deep-space probe. Its data recorder survived: 120 research.' },
      { type: 'site', lat: 5, lon: 0 },
      { type: 'site', lat: -20, lon: 150 },
    ],
  },
  nix: {
    name: 'Nix', kind: 'Icy moon of Brontes', radius: 8, pos: [214, -4, -44], gravity: 0.52, solar: 0.55, day: 600, seed: 4421,
    blurb: 'Blue rock breaks through ancient ice. Frozen gas seams make Nix the system’s fuel depot.',
    challenge: 'Weak sunlight (solar panels make about half) and deep crevasses that cannot be built on.',
    resources: ['gas', 'ore'],
    style: 'icy', palette: { low: '#6f9bb8', mid: '#a9cde0', high: '#dcefff', peak: '#ffffff', crater: '#5a86a6', slope: '#86aac4', dust: '#cfe6f5' },
    atmosphere: '#9fe4ff', atmoStrength: 0.45,
    terrain: { amp: 0.28, freq: 0.8, octaves: 5, ridge: 0.1, craters: 10, craterDepth: 0.25 },
    features: [
      { type: 'deposit', res: 'gas', lat: 12, lon: 8, size: 1.0, rich: 1.8 },
      { type: 'deposit', res: 'gas', lat: -10, lon: 26, size: 1.0, rich: 1.8 },
      { type: 'deposit', res: 'gas', lat: 30, lon: -30, size: 1.0, rich: 1.8 },
      { type: 'deposit', res: 'gas', lat: -40, lon: 100, size: 1.1, rich: 1.8 },
      { type: 'deposit', res: 'ore', lat: -24, lon: -18, size: 0.9, rich: 1.2 },
      { type: 'deposit', res: 'ore', lat: 48, lon: 150, size: 1.0, rich: 1.2 },
      { type: 'vent', lat: -6, lon: -50, size: 0.8, hidden: true },
      { type: 'anomaly', id: 'microbes', name: 'Cryo Microbe Colony', lat: 22, lon: 48, hidden: true, discovery: 'microbes', text: 'Living microbes that store chemical energy in the ice. A breakthrough for battery chemistry.' },
      { type: 'site', lat: 4, lon: 14 },
      { type: 'site', lat: -26, lon: 70 },
      { type: 'site', lat: 36, lon: 120 },
    ],
  },
  ember: {
    name: 'Ember', kind: 'Volcanic moon of Brontes', radius: 9, pos: [236, 8, -92], gravity: 1.3, solar: 0.6, day: 360, seed: 5519,
    blurb: 'Lava exposes dense ore and glowing magmite beneath a dark crust. A volcanic foundry.',
    challenge: 'Heavy gravity makes launches expensive. Lava flows block buildings and conveyors, and local gas is scarce.',
    resources: ['magmite', 'ore', 'crystal'],
    style: 'volcanic', palette: { low: '#1c1414', mid: '#2e2220', high: '#4a3630', peak: '#6a5048', crater: '#140e0e', slope: '#24191a', dust: '#5a3a2a' },
    atmosphere: '#ff7a3a', atmoStrength: 0.55,
    terrain: { amp: 0.5, freq: 0.85, octaves: 5, ridge: 0.35, craters: 8, craterDepth: 0.3 },
    features: [
      { type: 'deposit', res: 'magmite', lat: 10, lon: 20, size: 0.9, rich: 1 },
      { type: 'deposit', res: 'magmite', lat: -18, lon: -16, size: 0.9, rich: 1 },
      { type: 'deposit', res: 'magmite', lat: 34, lon: 100, size: 1.0, rich: 1 },
      { type: 'deposit', res: 'ore', lat: 22, lon: -24, size: 1.0, rich: 2 },
      { type: 'deposit', res: 'ore', lat: -30, lon: 50, size: 1.0, rich: 2 },
      { type: 'deposit', res: 'crystal', lat: -4, lon: 58, size: 0.9, rich: 1.0 },
      { type: 'deposit', res: 'gas', lat: -40, lon: 10, size: 0.8, rich: 0.3 },
      { type: 'vent', lat: 2, lon: -6, size: 0.8 },
      { type: 'vent', lat: 18, lon: 46, size: 0.8 },
      { type: 'vent', lat: -36, lon: -60, size: 0.8 },
      { type: 'anomaly', id: 'geode', name: 'Magmite Geode', lat: 40, lon: 10, hidden: true, rp: 200, text: 'A hollow geode lined with perfect magmite crystals: 200 research.' },
      { type: 'site', lat: 0, lon: 20 },
      { type: 'site', lat: -12, lon: -40 },
    ],
  },
};
export const WORLD_ORDER = ['cinder', 'shard', 'nix', 'ember'];
export const GAS_GIANT = { name: 'Brontes', pos: [262, -6, -62], radius: 26 };

// What an Observatory charts, in order. "local" entries reveal hidden features on the observatory's own world.
export const OBSERVE_TIME = 22;
export const OBSERVATION_PLAN = [
  { world: 'shard' },
  { local: true },
  { world: 'nix' },
  { local: true },
  { world: 'ember', req: 'longrange' },
];
export const OBSERVATORY_UPGRADE = { cost: 750, speed: 2 };

export const START_CREDITS = 700;

export const OBJECTIVES = [
  { id: 'solar', title: 'Let there be light', text: 'Buy a Solar Panel and place it near the launchpad.', kind: 'build', type: 'solar', n: 1,
    hint: 'Open Power in the shop. Sunny ground gives the most energy.', reward: 50 },
  { id: 'drill', title: 'Strike ore', text: 'Place a Drill inside a teal ore deposit. Auto-connect wires it to your panel.', kind: 'produce', res: 'ore', n: 10,
    hint: 'Ore deposits are the teal rock clusters. Drills need 1 energy/s.', reward: 50 },
  { id: 'metal', title: 'First metal', text: 'Buy a Metal Refinery and refine 20 metal.', kind: 'produce', res: 'metal', n: 20,
    hint: 'The refinery needs ore and energy wired in. Watch the conveyors carry ore across.', reward: 75 },
  { id: 'export', title: 'Open for business', text: 'Buy a Metal Exporter and earn 250 credits from exports.', kind: 'earn', n: 250,
    hint: 'Exporters cost only 5 credits. Wire the refinery’s metal into one.', reward: 100 },
  { id: 'battery', title: 'Night shift', text: 'Buy a Battery Bank so the colony keeps working after sunset.', kind: 'build', type: 'battery', n: 1,
    hint: 'Night comes every few minutes. Wire panels into the battery and the battery into your machines.', reward: 60 },
  { id: 'components', title: 'Machined parts', text: 'Buy a Fabricator and make 20 Components.', kind: 'produce', res: 'components', n: 20,
    hint: 'A Fabricator turns metal into components. A Warehouse keeps the spares.', reward: 100 },
  { id: 'research', title: 'Spark of science', text: 'Build a Research Lab, feed it Components, and complete any research.', kind: 'anyResearch', n: 1,
    hint: 'Open Research (R) once you have points. Orbital Rocketry leads to rockets.', reward: 150 },
  { id: 'observe', title: 'A little farther into the unknown', text: 'Build the Observatory and chart a new world.', kind: 'discover', n: 1,
    hint: 'The Observatory needs 6 energy/s. Each observation charts one new object.', reward: 200 },
  { id: 'fuel', title: 'Fill the tanks', text: 'Build a Gas Well and a Refueler Station, and store 200 fuel.', kind: 'stock', res: 'fuel', n: 200,
    hint: 'Gas basins are the red-violet vents. Wire the Refueler into the launchpad.', reward: 150 },
  { id: 'rocketry', title: 'Orbital Rocketry', text: 'Research Orbital Rocketry.', kind: 'research', tech: 'rocketry',
    hint: 'Open Research (R), Rocketry branch.', reward: 150 },
  { id: 'launch', title: 'Liftoff', text: 'Build a Mill, print a rocket with a Colony Module, and launch it.', kind: 'launch', n: 1,
    hint: 'Wire Metal and Components into the Mill. Open it to design the rocket: engine, tanks, cargo pods and a Colony Module.', reward: 250 },
  { id: 'colony', title: 'A second home', text: 'Land the Colony Module and found an outpost on another world.', kind: 'colonies', n: 2,
    hint: 'Pick a highlighted landing site. Carry Metal and Components to build with.', reward: 400 },
  { id: 'autoroute', title: 'Supply lines', text: 'Research Automated Cargo Routing.', kind: 'research', tech: 'autoroute',
    hint: 'Open Research (R), Rocketry branch.', reward: 200 },
  { id: 'route', title: 'Reliable route', text: 'Run an automated cargo route between two colonies and complete 2 round trips.', kind: 'trips', n: 2,
    hint: 'Select a docked rocket and press Cargo route. Load goods at both stops so every leg carries something useful.', reward: 600 },
  { id: 'electronics', title: 'Circuitry', text: 'Make 20 Electronics.', kind: 'produce', res: 'electronics', n: 20,
    hint: 'Research Crystal Lattice Theory, drill Crystal, and switch a Fabricator to Electronics.', reward: 500 },
  { id: 'ember', title: 'Into the fire', text: 'Chart Ember with Long-Range Optics and found a colony there.', kind: 'colonyAt', world: 'ember',
    hint: 'Ember’s gravity is heavy. Bring a Hammer engine and plenty of fuel.', reward: 800 },
  { id: 'alloy', title: 'Forged in fire', text: 'Make 20 Alloy from Magmite.', kind: 'produce', res: 'alloy', n: 20,
    hint: 'Research Magmite Processing, drill Magmite on Ember, refine it with Metal.', reward: 1000 },
  { id: 'network', title: 'Helios network', text: 'Run 3 cargo routes at the same time.', kind: 'routes', n: 3,
    hint: 'Link every colony. Nix fuel, Shard crystal and Ember magmite all feed Cinder.', reward: 2000 },
];
