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
  antimatter:  { name: 'Antimatter',  color: '#ff5fc8', carrier: 'belt',  desc: 'Made in orbit by Antimatter Farms and shipped in magnetic canisters. Builds Annihilation Engines and Wormhole Gates, and sells for a fortune.' },
  alloy:       { name: 'Alloy',       color: '#86c4ee', carrier: 'belt',  desc: 'Heat-proof magmite alloy for Torch engines and Fusion Reactors.' },
};
export const GOODS = ['ore', 'metal', 'components', 'crystal', 'electronics', 'magmite', 'alloy', 'antimatter'];
export const FLUIDS = ['gas', 'fuel'];
export const RES_ORDER = ['metal', 'components', 'electronics', 'alloy', 'antimatter', 'fuel', 'gas', 'ore', 'crystal', 'magmite'];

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

export const EXPORT_PRICES = { metal: 5, crystal: 6, components: 15, magmite: 10, electronics: 40, alloy: 70, antimatter: 250 };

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
// 'fluid' (gas or fuel) or 'mined' (whatever an extractor is set to mine).
const P = (res, dir, x, z = 0) => ({ res, dir, x, z });

export const BUILDINGS = {
  solar: {
    name: 'Solar Panel', cat: 'power', cost: 75, buildTime: 2.5, radius: 0.5, gen: 6,
    ports: [P('energy', 'out', 0.55, 0)],
    desc: '6 energy/s in full sunlight, all the time and anywhere on a world. Worlds far from Helios give less.',
  },
  battery: {
    name: 'Battery Bank', cat: 'power', cost: 90, buildTime: 3, radius: 0.45, storeEnergy: 300,
    ports: [P('energy', 'in', -0.52, 0), P('energy', 'out', 0.52, 0)],
    desc: 'Stores 300 energy from connected panels and feeds it out when machines need more than the panels make.',
  },
  thermal: {
    name: 'Thermal Generator', cat: 'power', cost: 300, buildTime: 5, radius: 0.6, unlock: 'thermal', recipes: ['burnfuel'],
    ports: [P('fuel', 'in', -0.68, 0), P('energy', 'out', 0.68, 0)],
    desc: 'Burns 0.5 fuel/s for a steady 14 energy/s, however weak the sunlight.',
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
    desc: 'Mines ore anywhere, 2/s on Cinder. Needs 1 energy/s. Can switch to Crystal after Crystal Lattice Theory.',
  },
  gaswell: {
    name: 'Gas Well', cat: 'mining', cost: 25, buildTime: 3, radius: 0.5, extract: ['gas'], rate: 2, power: 1,
    ports: [P('energy', 'in', -0.56, 0), P('gas', 'out', 0.56, 0)],
    desc: 'Draws gas from the ground anywhere on a world that has it. Needs 1 energy/s. Ready to become fuel.',
  },
  magdrill: {
    name: 'Magma Drill', cat: 'mining', cost: 500, buildTime: 6, radius: 0.65, extract: ['magmite'], rate: 1, power: 3, unlock: 'magma',
    ports: [P('energy', 'in', -0.7, 0), P('magmite', 'out', 0.7, 0)],
    desc: 'Heat-shielded drill: 1 magmite/s anywhere on Ember. Needs 3 energy/s.',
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
    name: 'Freight Exporter', cat: 'trade', cost: 400, buildTime: 5, radius: 0.7, sells: ['antimatter', 'components', 'electronics', 'alloy', 'crystal', 'magmite'], sellRate: 1.5, unlock: 'trade',
    ports: [P('goods', 'in', -0.76, 0.25), P('goods', 'in', -0.76, -0.25)],
    desc: 'Sells up to 1.5 goods/s: components 15, crystal 6, magmite 10, electronics 40, alloy 70, antimatter 250 credits.',
  },
  lab: {
    name: 'Research Lab', cat: 'science', cost: 300, buildTime: 5, radius: 0.6, recipes: ['science', 'science2'],
    ports: [P('energy', 'in', -0.66, 0.28), P('goods', 'in', -0.66, -0.28)],
    desc: 'Studies 0.25 components/s into 1 research/s (Electronics: 3 research/s after Advanced Research).',
  },
  observatory: {
    name: 'Observatory', cat: 'science', cost: 800, buildTime: 7, radius: 0.7, power: 6,
    ports: [P('energy', 'in', -0.76, 0)],
    desc: 'Needs 6 energy/s. Every observation charts one new object: a world, a vent or a relic.',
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
  launcher: {
    name: 'Space Station Launcher', cat: 'ships', cost: 2500, buildTime: 12, radius: 1.35, storage: 200, holds: 'goods', fuelStore: 300, unlock: 'station',
    ports: [P('fuel', 'in', -1.42, 0.5), P('goods', 'in', -1.42, -0.5), P('energy', 'out', 1.42, 0.5), P('goods', 'out', 1.42, -0.5)],
    desc: 'Sends a space station into orbit, one for each colony. Then it catches the antimatter and power your station sends down.',
  },
  hub: {
    name: 'Outpost Hub', cat: 'storage', cost: 0, buildTime: 0, radius: 0.85, storage: 300, holds: 'goods', gen: 6, noBuild: true,
    ports: [P('energy', 'out', 0.2, 0.92), P('goods', 'in', -0.92, 0), P('goods', 'out', 0.92, 0)],
    desc: 'The habitat a Colony Module unfolds into. Stores 300 goods; its reactor makes 6 energy/s.',
  },
};
export const BUILD_ORDER = ['solar', 'battery', 'thermal', 'geo', 'fusion', 'drill', 'gaswell', 'magdrill', 'refinery', 'fab', 'refueler', 'warehouse', 'reservoir', 'exporter', 'freight', 'lab', 'observatory', 'mill', 'launchpad', 'pad', 'launcher'];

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
  { id: 'longrange', name: 'Long-Range Optics', branch: 'Science & Trade', tier: 2, cost: 180, req: ['crystal'], desc: 'Observatories can chart the four moons of Brontes: Ember, Zephyr, Opal and Bastion.' },
  { id: 'rocketry', name: 'Orbital Rocketry', branch: 'Rocketry', tier: 1, cost: 80, req: [], desc: 'Unlocks the Mill, Landing Pads, the Kestrel engine, Small Tanks, Cargo Pods and the Colony Module.' },
  { id: 'cargo', name: 'Cargo Bays', branch: 'Rocketry', tier: 2, cost: 150, req: ['rocketry'], desc: 'Unlocks the Large Cargo Bay (150 cargo).' },
  { id: 'tanks', name: 'Heavy Tanks', branch: 'Rocketry', tier: 2, cost: 150, req: ['rocketry'], desc: 'Unlocks the Large Tank (250 fuel).' },
  { id: 'autoroute', name: 'Automated Cargo Routing', branch: 'Rocketry', tier: 2, cost: 160, req: ['rocketry'], desc: 'Rockets can fly repeating cargo routes between colonies.' },
  { id: 'hammer', name: 'Hammer Engine', branch: 'Rocketry', tier: 3, cost: 200, req: ['rocketry', 'crystal'], desc: 'Unlocks the Hammer: more than twice the thrust, 15% better fuel economy.' },
  { id: 'torch', name: 'Torch Engine', branch: 'Rocketry', tier: 4, cost: 400, req: ['hammer', 'magma'], desc: 'Unlocks the Torch: huge thrust, 30% better fuel economy.' },
  { id: 'station', name: 'Orbital Assembly', branch: 'Rocketry', tier: 2, cost: 200, req: ['rocketry'], desc: 'Unlocks the Space Station Launcher: one space station for every colony.' },
  { id: 'antidrive', name: 'Annihilation Engine', branch: 'Rocketry', tier: 5, cost: 500, req: ['antimatter', 'hammer'], desc: 'Unlocks an antimatter rocket engine: 600 thrust, 65% better fuel economy.' },
  { id: 'antimatter', name: 'Antimatter Containment', branch: 'Science & Trade', tier: 3, cost: 300, req: ['station', 'crystal'], desc: 'Stations can build Antimatter Farms, Containment Vaults and Annihilation Reactors.' },
  { id: 'gates', name: 'Wormhole Theory', branch: 'Science & Trade', tier: 4, cost: 600, req: ['antimatter'], desc: 'Stations can build Wormhole Gates that link two worlds.' },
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
  annihilator: { name: 'Annihilation Engine', kind: 'engine', mass: 8, thrust: 600, eff: 0.35, cost: { metal: 30, components: 20, electronics: 20, antimatter: 10 }, unlock: 'antidrive', desc: '600 thrust, 65% better economy.' },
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

// Worlds of the Helios system, laid out like Rustbound 1's Helios: Ferrum, Cinder, Viridia and Nix
// circle the star; Luma circles Cinder, Shard circles Ferrum, and Ember, Zephyr, Opal and Bastion
// circle the gas giant Brontes. Planets hold their place (their years outlast a play session);
// moons visibly orbit. pos and orbit.r are chart units (Helios at the origin); PLANET_SPREAD and
// MOON_SPREAD below turn them into real distances. Worlds do not spin, and every side is always sunlit. Features use latitude/longitude in degrees.
// resources lists what can be mined anywhere on a world, with its yield multiplier.
// 'flat' features are level building ground. They were mineral deposits once: their places in the list
// keep feature ids stable for old saves, and 'was' tells those saves what an extractor there was mining.
export const WORLDS = {
  cinder: {
    name: 'Cinder', kind: 'Home planet', radius: 10, pos: [140, 0, 30], gravity: 1.0, solar: 1.0, seed: 1201,
    blurb: 'Reliable sunlight and balanced minerals make Cinder the heart of your first colony.',
    challenge: 'Crystal is thin here and gas comes slowly. Build extra Gas Wells before you fly.',
    resources: { ore: 1, gas: 0.8, crystal: 0.5 },
    style: 'rocky', palette: { low: '#7a3a26', mid: '#b0573a', high: '#d07a52', peak: '#e9a77c', crater: '#6a2e22', slope: '#8e4630', dust: '#e08e62' },
    atmosphere: '#ffb08a', atmoStrength: 0.4,
    terrain: { amp: 0.42, freq: 0.9, octaves: 5, ridge: 0.18, craters: 26, craterDepth: 0.35 },
    start: { lat: 8, lon: 0 },
    features: [
      { type: 'flat', was: 'ore', lat: 15, lon: 13, size: 1.0 },
      { type: 'flat', was: 'ore', lat: -5, lon: 17, size: 0.95 },
      { type: 'flat', was: 'ore', lat: 24, lon: -13, size: 1.0 },
      { type: 'flat', was: 'ore', lat: -16, lon: -20, size: 1.1 },
      { type: 'flat', was: 'ore', lat: 38, lon: 62, size: 1.2 },
      { type: 'flat', was: 'ore', lat: -34, lon: 118, size: 1.2 },
      { type: 'flat', was: 'ore', lat: 6, lon: -150, size: 1.2 },
      { type: 'flat', was: 'gas', lat: 30, lon: 20, size: 0.9 },
      { type: 'flat', was: 'gas', lat: -30, lon: -8, size: 0.9 },
      { type: 'flat', was: 'gas', lat: 60, lon: 150, size: 1.2 },
      { type: 'flat', was: 'crystal', lat: -13, lon: 44, size: 0.85 },
      { type: 'vent', lat: 30, lon: 44, size: 0.8, hidden: true },
      { type: 'anomaly', id: 'meteor', name: 'Meteoric Crystal Core', lat: -20, lon: 54, hidden: true, discovery: 'crystal', rp: 30, text: 'A fist-sized crystal fused into an old impact. Your engineers can now study crystal lattices.' },
      { type: 'anomaly', id: 'wreck', name: 'The Old Lander', lat: 44, lon: -56, hidden: true, credits: 400, text: 'The lander that brought the first crew to Cinder, half buried in dust. Salvage crews strip it for 400 credits of parts.' },
      { type: 'site', lat: 8, lon: 0 },
      { type: 'site', lat: -28, lon: 80 },
      { type: 'site', lat: 50, lon: -100 },
    ],
  },
  luma: {
    name: 'Luma', kind: 'Moon of Cinder', radius: 5.2, orbit: { parent: 'cinder', r: 24, phase: -0.4, speed: 0.012, tilt: 0.12 },
    gravity: 0.17, solar: 1.0, seed: 2203,
    blurb: 'Rich ore and very low gravity; import fuel or build more wells.',
    challenge: 'Gas is thin here. Fly fuel in from Cinder or squeeze it out of extra Gas Wells.',
    resources: { ore: 2, gas: 0.5 },
    style: 'rocky', palette: { low: '#4f5158', mid: '#767a82', high: '#9da1a8', peak: '#c6c9ce', crater: '#3f4147', slope: '#60646c', dust: '#b0b3b8' },
    atmosphere: null,
    terrain: { amp: 0.26, freq: 1.0, octaves: 5, ridge: 0.08, craters: 42, craterDepth: 0.42 },
    features: [
      { type: 'flat', was: 'ore', lat: 12, lon: 26, size: 0.8 },
      { type: 'flat', was: 'ore', lat: -22, lon: -20, size: 0.8 },
      { type: 'flat', was: 'ore', lat: 40, lon: -70, size: 0.8 },
      { type: 'flat', was: 'ore', lat: -35, lon: 120, size: 0.8 },
      { type: 'flat', was: 'gas', lat: 20, lon: 150, size: 0.7 },
      { type: 'flat', was: 'gas', lat: -12, lon: 40, size: 0.7 },
      { type: 'anomaly', id: 'beacon', name: 'Survey Beacon', lat: 50, lon: 60, hidden: true, rp: 60, text: 'An automated survey beacon from the first Cinder expedition. Its logs are worth 60 research.' },
      { type: 'site', lat: 0, lon: 0 },
      { type: 'site', lat: -20, lon: 160 },
    ],
  },
  ferrum: {
    name: 'Ferrum', kind: 'Iron planet', radius: 12.4, pos: [93, 3, -20], gravity: 1.35, solar: 1.2, seed: 6113,
    blurb: 'Iron mesas and copper fault lines feed fast refineries. Strong gravity and scarce gas make departures expensive to prepare.',
    challenge: 'The heaviest gravity in Helios: launches burn a lot of fuel, and there is little gas to make it from.',
    resources: { ore: 2.5, gas: 0.3 },
    style: 'rocky', palette: { low: '#5a3626', mid: '#8a5a3c', high: '#b07a50', peak: '#d9a676', crater: '#46281c', slope: '#6e4630', dust: '#c98f5a' },
    atmosphere: '#ffc48a', atmoStrength: 0.3,
    terrain: { amp: 0.5, freq: 0.75, octaves: 5, ridge: 0.12, craters: 12, craterDepth: 0.3, terrace: 0.22 },
    features: [
      { type: 'flat', was: 'ore', lat: 10, lon: 18, size: 1.1 },
      { type: 'flat', was: 'ore', lat: -14, lon: -16, size: 1.1 },
      { type: 'flat', was: 'ore', lat: 30, lon: -40, size: 1.1 },
      { type: 'flat', was: 'ore', lat: -30, lon: 60, size: 1.1 },
      { type: 'flat', was: 'ore', lat: 45, lon: 120, size: 1.2 },
      { type: 'flat', was: 'gas', lat: -40, lon: -90, size: 0.8 },
      { type: 'flat', was: 'gas', lat: 22, lon: 160, size: 0.8 },
      { type: 'vent', lat: -6, lon: 40, size: 0.8, hidden: true },
      { type: 'anomaly', id: 'copper', name: 'Native Copper Seam', lat: 55, lon: 20, hidden: true, credits: 600, text: 'A seam of pure native copper along a fault line. Miners chip out 600 credits of it.' },
      { type: 'site', lat: 0, lon: 0 },
      { type: 'site', lat: -20, lon: 110 },
      { type: 'site', lat: 30, lon: -110 },
    ],
  },
  shard: {
    name: 'Shard', kind: 'Metal moon of Ferrum', radius: 4.6, orbit: { parent: 'ferrum', r: 26, phase: 1.8, speed: 0.009, tilt: -0.1 },
    gravity: 0.28, solar: 1.2, seed: 3307,
    blurb: 'A fractured metallic moon with excellent ore, plenty of crystal and gentle gravity. It has no gas at all, so plan a fuel supply route.',
    challenge: 'Limited construction space: only the flatter hollows hold buildings. No gas, so supply its fuel by route.',
    resources: { ore: 2.2, crystal: 1.5 },
    style: 'asteroid', palette: { low: '#4a4552', mid: '#6d6478', high: '#8f84a0', peak: '#b4a9c4', crater: '#38343f', slope: '#5a5264', dust: '#9c8eac' },
    atmosphere: null,
    terrain: { amp: 0.32, freq: 1.2, octaves: 5, ridge: 0.25, craters: 14, craterDepth: 0.45, lumpy: 0.28 },
    features: [
      { type: 'flat', was: 'ore', lat: 10, lon: 20, size: 0.75 },
      { type: 'flat', was: 'ore', lat: -30, lon: 130, size: 0.75 },
      { type: 'flat', was: 'ore', lat: 45, lon: -90, size: 0.75 },
      { type: 'flat', was: 'crystal', lat: -10, lon: -10, size: 0.7 },
      { type: 'flat', was: 'crystal', lat: 20, lon: 170, size: 0.7 },
      { type: 'anomaly', id: 'probe', name: 'Derelict Probe', lat: -45, lon: 60, hidden: true, rp: 120, text: 'A crashed deep-space probe. Its data recorder survived: 120 research.' },
      { type: 'site', lat: 5, lon: 0 },
      { type: 'site', lat: -20, lon: 150 },
    ],
  },
  viridia: {
    name: 'Viridia', kind: 'Verdigris planet', radius: 11, pos: [142, 4, 119], gravity: 0.85, solar: 0.85, seed: 7207,
    blurb: 'Green mineral crust covers deep amber gas. Moderate gravity and abundant gas make this a useful refueling colony.',
    challenge: 'Ore is thin here. Ship metal in for big builds, and send fuel out to the rest of the system.',
    resources: { gas: 2.2, ore: 1.2 },
    style: 'rocky', palette: { low: '#2c5444', mid: '#4b8468', high: '#72a888', peak: '#a4cfae', crater: '#244838', slope: '#3b6a54', dust: '#c8a35a' },
    atmosphere: '#a8f0c8', atmoStrength: 0.45,
    terrain: { amp: 0.36, freq: 0.85, octaves: 5, ridge: 0.14, craters: 16, craterDepth: 0.3 },
    features: [
      { type: 'flat', was: 'gas', lat: 12, lon: 14, size: 1.0 },
      { type: 'flat', was: 'gas', lat: -12, lon: -14, size: 1.0 },
      { type: 'flat', was: 'gas', lat: 30, lon: -50, size: 1.0 },
      { type: 'flat', was: 'gas', lat: -34, lon: 70, size: 1.0 },
      { type: 'flat', was: 'gas', lat: 40, lon: 140, size: 1.1 },
      { type: 'flat', was: 'ore', lat: -8, lon: 36, size: 0.9 },
      { type: 'flat', was: 'ore', lat: 18, lon: -120, size: 0.9 },
      { type: 'vent', lat: -40, lon: -40, size: 0.8, hidden: true },
      { type: 'anomaly', id: 'reef', name: 'Fossil Mineral Reef', lat: 56, lon: 30, hidden: true, rp: 100, text: 'Layered green minerals laid down by an ancient sea. The samples are worth 100 research.' },
      { type: 'site', lat: 0, lon: 0 },
      { type: 'site', lat: -26, lon: 120 },
      { type: 'site', lat: 34, lon: -160 },
    ],
  },
  nix: {
    name: 'Nix', kind: 'Frozen outer planet', radius: 8.8, pos: [221, -5, -80], gravity: 0.52, solar: 0.55, seed: 4421,
    blurb: 'Blue rock breaks through ancient ice. Good ore and manageable gravity reward miners who can support weaker sunlight.',
    challenge: 'Weak sunlight (solar panels make about half) and deep crevasses that cannot be built on.',
    resources: { ore: 1.8, gas: 0.8 },
    style: 'icy', palette: { low: '#6f9bb8', mid: '#a9cde0', high: '#dcefff', peak: '#ffffff', crater: '#5a86a6', slope: '#86aac4', dust: '#cfe6f5' },
    atmosphere: '#9fe4ff', atmoStrength: 0.45,
    terrain: { amp: 0.28, freq: 0.8, octaves: 5, ridge: 0.1, craters: 10, craterDepth: 0.25 },
    features: [
      { type: 'flat', was: 'ore', lat: 12, lon: 8, size: 1.0 },
      { type: 'flat', was: 'ore', lat: -10, lon: 26, size: 1.0 },
      { type: 'flat', was: 'ore', lat: -24, lon: -18, size: 0.9 },
      { type: 'flat', was: 'ore', lat: 48, lon: 150, size: 1.0 },
      { type: 'flat', was: 'gas', lat: 30, lon: -30, size: 1.0 },
      { type: 'flat', was: 'gas', lat: -40, lon: 100, size: 1.1 },
      { type: 'vent', lat: -6, lon: -50, size: 0.8, hidden: true },
      { type: 'anomaly', id: 'microbes', name: 'Cryo Microbe Colony', lat: 22, lon: 48, hidden: true, discovery: 'microbes', text: 'Living microbes that store chemical energy in the ice. A breakthrough for battery chemistry.' },
      { type: 'site', lat: 4, lon: 14 },
      { type: 'site', lat: -26, lon: 70 },
      { type: 'site', lat: 36, lon: 120 },
    ],
  },
  ember: {
    name: 'Ember', kind: 'Volcanic moon of Brontes', radius: 9.4, orbit: { parent: 'brontes', r: 46, phase: 0.3, speed: 0.0045, tilt: 0.06 },
    gravity: 0.75, solar: 0.5, seed: 5519,
    blurb: 'Lava exposes dense ore veins and glowing magmite beneath a dark crust. Strong metal throughput makes Ember an industrial moon; local fuel is scarce.',
    challenge: 'Far out at Brontes. Lava flows block buildings and conveyors, sunlight is weak, and local gas is scarce.',
    resources: { magmite: 1, ore: 2, crystal: 1, gas: 0.35 },
    style: 'volcanic', palette: { low: '#1c1414', mid: '#2e2220', high: '#4a3630', peak: '#6a5048', crater: '#140e0e', slope: '#24191a', dust: '#5a3a2a' },
    atmosphere: '#ff7a3a', atmoStrength: 0.55,
    terrain: { amp: 0.5, freq: 0.85, octaves: 5, ridge: 0.35, craters: 8, craterDepth: 0.3 },
    features: [
      { type: 'flat', was: 'magmite', lat: 10, lon: 20, size: 0.9 },
      { type: 'flat', was: 'magmite', lat: -18, lon: -16, size: 0.9 },
      { type: 'flat', was: 'magmite', lat: 34, lon: 100, size: 1.0 },
      { type: 'flat', was: 'ore', lat: 22, lon: -24, size: 1.0 },
      { type: 'flat', was: 'ore', lat: -30, lon: 50, size: 1.0 },
      { type: 'flat', was: 'crystal', lat: -4, lon: 58, size: 0.9 },
      { type: 'flat', was: 'gas', lat: -40, lon: 10, size: 0.8 },
      { type: 'vent', lat: 2, lon: -6, size: 0.8 },
      { type: 'vent', lat: 18, lon: 46, size: 0.8 },
      { type: 'vent', lat: -36, lon: -60, size: 0.8 },
      { type: 'anomaly', id: 'geode', name: 'Magmite Geode', lat: 40, lon: 10, hidden: true, rp: 200, text: 'A hollow geode lined with perfect magmite crystals: 200 research.' },
      { type: 'site', lat: 0, lon: 20 },
      { type: 'site', lat: -12, lon: -40 },
    ],
  },
  zephyr: {
    name: 'Zephyr', kind: 'Hazy moon of Brontes', radius: 11.2, orbit: { parent: 'brontes', r: 76, phase: 2.1, speed: 0.0028, tilt: -0.05 },
    gravity: 0.6, solar: 0.45, seed: 8311,
    blurb: 'Amber haze hangs over deep gas reservoirs. Exceptional gas production offsets weak ore and sunlight; bring enough solar panels.',
    challenge: 'Dim, hazy sunlight and very little ore. Bring metal and plenty of panels or batteries.',
    resources: { gas: 3.5, ore: 0.7 },
    style: 'rocky', palette: { low: '#86663f', mid: '#b0946a', high: '#c9ae84', peak: '#e4cfa4', crater: '#74573a', slope: '#9a7c55', dust: '#e2c48a' },
    atmosphere: '#ffc070', atmoStrength: 0.85,
    terrain: { amp: 0.22, freq: 0.6, octaves: 4, ridge: 0.06, craters: 5, craterDepth: 0.2 },
    features: [
      { type: 'flat', was: 'gas', lat: 10, lon: 12, size: 1.1 },
      { type: 'flat', was: 'gas', lat: -14, lon: -16, size: 1.1 },
      { type: 'flat', was: 'gas', lat: 32, lon: -60, size: 1.1 },
      { type: 'flat', was: 'gas', lat: -30, lon: 80, size: 1.1 },
      { type: 'flat', was: 'ore', lat: -6, lon: 40, size: 0.9 },
      { type: 'flat', was: 'ore', lat: 44, lon: 150, size: 0.9 },
      { type: 'anomaly', id: 'stormprobe', name: 'Lost Storm Probe', lat: -50, lon: -120, hidden: true, credits: 800, text: 'A weather probe that sank into the haze long ago. Its instruments still sell for 800 credits.' },
      { type: 'site', lat: 0, lon: 0 },
      { type: 'site', lat: 20, lon: 110 },
      { type: 'site', lat: -24, lon: -140 },
    ],
  },
  opal: {
    name: 'Opal', kind: 'Crystal moon of Brontes', radius: 10.2, orbit: { parent: 'brontes', r: 110, phase: -1.6, speed: 0.0018, tilt: 0.09 },
    gravity: 0.38, solar: 0.48, seed: 9403,
    blurb: 'Turquoise fractures expose the richest ore in the system. Low gravity makes landings gentle, but fuel remains a bottleneck.',
    challenge: 'Almost no gas: every drop of fuel must be flown in. Weak sunlight far out at Brontes.',
    resources: { ore: 2.8, crystal: 1.6, gas: 0.4 },
    style: 'crystal', palette: { low: '#6a8a90', mid: '#93b6ba', high: '#b6d4d6', peak: '#e0f2f2', crater: '#557379', slope: '#7a9ea3', dust: '#cbe4e0', vein: '#36d8c6' },
    atmosphere: '#9ff0ff', atmoStrength: 0.25,
    terrain: { amp: 0.34, freq: 0.9, octaves: 5, ridge: 0.22, craters: 14, craterDepth: 0.32 },
    features: [
      { type: 'flat', was: 'ore', lat: 10, lon: 16, size: 1.0 },
      { type: 'flat', was: 'ore', lat: -16, lon: -14, size: 1.0 },
      { type: 'flat', was: 'ore', lat: 34, lon: -70, size: 1.0 },
      { type: 'flat', was: 'ore', lat: -36, lon: 90, size: 1.0 },
      { type: 'flat', was: 'crystal', lat: -4, lon: 40, size: 0.9 },
      { type: 'flat', was: 'crystal', lat: 40, lon: 150, size: 0.9 },
      { type: 'flat', was: 'gas', lat: -50, lon: -110, size: 0.8 },
      { type: 'anomaly', id: 'singing', name: 'Singing Geode Field', lat: 60, lon: 40, hidden: true, rp: 250, text: 'Hollow crystal geodes that ring in the thin wind. Their structure is worth 250 research.' },
      { type: 'site', lat: 0, lon: 0 },
      { type: 'site', lat: -24, lon: 140 },
    ],
  },
  bastion: {
    name: 'Bastion', kind: 'Basalt moon of Brontes', radius: 13, orbit: { parent: 'brontes', r: 146, phase: 3.1, speed: 0.0011, tilt: -0.07 },
    gravity: 0.9, solar: 0.4, seed: 10501,
    blurb: 'Broad basalt continents provide space for a large colony. Excellent refining and usable gas balance the system’s weakest sunlight.',
    challenge: 'The weakest sunlight in Helios. Tap the thermal vents, burn fuel, or bring a lot of batteries.',
    resources: { ore: 1.6, gas: 1.3 },
    style: 'rocky', palette: { low: '#353140', mid: '#524c64', high: '#706984', peak: '#968fa8', crater: '#2a2734', slope: '#433e54', dust: '#7e7690' },
    atmosphere: '#b8a8ff', atmoStrength: 0.25,
    terrain: { amp: 0.3, freq: 0.6, octaves: 4, ridge: 0.08, craters: 10, craterDepth: 0.25, terrace: 0.16 },
    features: [
      { type: 'flat', was: 'ore', lat: 10, lon: 16, size: 1.1 },
      { type: 'flat', was: 'ore', lat: -14, lon: -14, size: 1.1 },
      { type: 'flat', was: 'ore', lat: 34, lon: -60, size: 1.1 },
      { type: 'flat', was: 'ore', lat: -34, lon: 80, size: 1.1 },
      { type: 'flat', was: 'gas', lat: -6, lon: 36, size: 1.0 },
      { type: 'flat', was: 'gas', lat: 26, lon: 120, size: 1.0 },
      { type: 'flat', was: 'gas', lat: -40, lon: -120, size: 1.0 },
      { type: 'vent', lat: 14, lon: -24, size: 0.8 },
      { type: 'vent', lat: -26, lon: 30, size: 0.8 },
      { type: 'anomaly', id: 'columns', name: 'Basalt Column Vault', lat: 56, lon: 10, hidden: true, rp: 150, text: 'A cave of perfect hexagonal basalt columns. The survey is worth 150 research.' },
      { type: 'site', lat: 0, lon: 0 },
      { type: 'site', lat: -22, lon: 120 },
      { type: 'site', lat: 30, lon: -150 },
    ],
  },
};
export const WORLD_ORDER = ['cinder', 'luma', 'ferrum', 'shard', 'viridia', 'nix', 'ember', 'zephyr', 'opal', 'bastion'];
export const GAS_GIANT = { name: 'Brontes', pos: [329, -6, 120], radius: 26,
  blurb: 'A banded gas giant with no solid surface. Its four large moons offer a complete mining, fuel and manufacturing network.' };

// How far apart worlds really are. Planets sit hundreds of their own radii from each other, so from the
// ground they are points of light, and moons hang small in the sky. Fuel and flight times are worked
// out in chart units (travelDistance), so these can change without touching the balance.
export const PLANET_SPREAD = 40;
export const MOON_SPREAD = 8;
export const SUN_RADIUS = 128;
export const orbitR = id => WORLDS[id].orbit.r * MOON_SPREAD;
export const planetPos = id => topPos(id).map(x => x * PLANET_SPREAD);

// Where a world is at sim time t (seconds). Moons circle their parent; planets stay put.
const topPos = id => (id === 'brontes' ? GAS_GIANT.pos : WORLDS[id].pos);
export function worldPosAt(id, t, out = [0, 0, 0]) {
  const d = WORLDS[id];
  if (!d.orbit) { const k = PLANET_SPREAD; out[0] = d.pos[0] * k; out[1] = d.pos[1] * k; out[2] = d.pos[2] * k; return out; }
  const o = d.orbit, p = topPos(o.parent), k = PLANET_SPREAD, r = o.r * MOON_SPREAD;
  const a = o.phase + o.speed * t;
  const c = Math.cos(a) * r, s = Math.sin(a) * r;
  out[0] = p[0] * k + c; out[1] = p[1] * k + s * Math.sin(o.tilt || 0); out[2] = p[2] * k + s * Math.cos(o.tilt || 0);
  return out;
}
// Flight distance between two worlds, in chart units. It does not depend on where the moons are in their orbits,
// so fuel and flight times stay the same from one trip to the next.
export function travelDistance(a, b, planets = 1, moons = 1) {
  if (a === b) return 0;
  const A = WORLDS[a], B = WORLDS[b];
  const pa = A.orbit ? A.orbit.parent : a, pb = B.orbit ? B.orbit.parent : b;
  const ra = A.orbit ? A.orbit.r * moons : 0, rb = B.orbit ? B.orbit.r * moons : 0;
  if (pa === pb) return Math.abs(ra - rb) + 0.5 * Math.min(ra, rb);
  const P = topPos(pa), Q = topPos(pb);
  return Math.hypot(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]) * planets + 0.5 * (ra + rb);
}
// The same trip as it is really laid out in space, for showing to the player.
export const realDistance = (a, b) => travelDistance(a, b, PLANET_SPREAD, MOON_SPREAD);

// What an Observatory charts, in order, nearest first. "local" entries reveal hidden features on the observatory's own world.
export const OBSERVE_TIME = 22;
export const OBSERVATION_PLAN = [
  { world: 'luma' },
  { local: true },
  { world: 'ferrum' },
  { world: 'shard' },
  { local: true },
  { world: 'viridia' },
  { world: 'nix' },
  { local: true },
  { world: 'ember', req: 'longrange' },
  { world: 'zephyr', req: 'longrange' },
  { world: 'opal', req: 'longrange' },
  { world: 'bastion', req: 'longrange' },
];
export const OBSERVATORY_UPGRADE = { cost: 750, speed: 2 };

export const START_CREDITS = 700;

export const OBJECTIVES = [
  { id: 'solar', title: 'Let there be light', text: 'Buy a Solar Panel and place it near the launchpad.', kind: 'build', type: 'solar', n: 1,
    hint: 'Open Power in the shop. A panel works anywhere on Cinder.', reward: 50 },
  { id: 'drill', title: 'Strike ore', text: 'Place a Drill near your panel. Any ground has ore. Auto-connect wires it to your panel.', kind: 'produce', res: 'ore', n: 10,
    hint: 'Drills work anywhere you can build and need 1 energy/s.', reward: 50 },
  { id: 'metal', title: 'First metal', text: 'Buy a Metal Refinery and refine 20 metal.', kind: 'produce', res: 'metal', n: 20,
    hint: 'The refinery needs ore and energy wired in. Watch the conveyors carry ore across.', reward: 75 },
  { id: 'export', title: 'Open for business', text: 'Buy a Metal Exporter and earn 250 credits from exports.', kind: 'earn', n: 250,
    hint: 'Exporters cost only 5 credits. Wire the refinery’s metal into one.', reward: 100 },
  { id: 'battery', title: 'Power reserve', text: 'Buy a Battery Bank to store spare energy.', kind: 'build', type: 'battery', n: 1,
    hint: 'Wire panels into the battery and the battery into your machines. It covers them when they all run at once.', reward: 60 },
  { id: 'components', title: 'Machined parts', text: 'Buy a Fabricator and make 20 Components.', kind: 'produce', res: 'components', n: 20,
    hint: 'A Fabricator turns metal into components. A Warehouse keeps the spares.', reward: 100 },
  { id: 'research', title: 'Spark of science', text: 'Build a Research Lab, feed it Components, and complete any research.', kind: 'anyResearch', n: 1,
    hint: 'Open Research (R) once you have points. Orbital Rocketry leads to rockets.', reward: 150 },
  { id: 'observe', title: 'A little farther into the unknown', text: 'Build the Observatory and chart a new world.', kind: 'discover', n: 1,
    hint: 'The Observatory needs 6 energy/s. Each observation charts one new object.', reward: 200 },
  { id: 'fuel', title: 'Fill the tanks', text: 'Build a Gas Well and a Refueler Station, and store 200 fuel.', kind: 'stock', res: 'fuel', n: 200,
    hint: 'Gas Wells work anywhere on Cinder. Wire the Refueler into the launchpad.', reward: 150 },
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
    hint: 'Research Crystal Lattice Theory, switch a Drill to Crystal, and switch a Fabricator to Electronics.', reward: 500 },
  { id: 'ember', title: 'Into the fire', text: 'Chart Ember with Long-Range Optics and found a colony there.', kind: 'colonyAt', world: 'ember',
    hint: 'Ember circles Brontes, far out. Bring a Hammer engine and plenty of fuel.', reward: 800 },
  { id: 'alloy', title: 'Forged in fire', text: 'Make 20 Alloy from Magmite.', kind: 'produce', res: 'alloy', n: 20,
    hint: 'Research Magmite Processing, drill Magmite on Ember, refine it with Metal.', reward: 1000 },
  { id: 'network', title: 'Helios network', text: 'Run 3 cargo routes at the same time.', kind: 'routes', n: 3,
    hint: 'Link every colony. Viridia or Zephyr fuel, Shard or Opal crystal and Ember magmite all feed Cinder.', reward: 2000 },
  { id: 'station', title: 'A star of our own', text: 'Put a space station in orbit.', kind: 'stations', n: 1,
    hint: 'Research Orbital Assembly and build a Space Station Launcher. It loads Metal, Components and Fuel, then waits for you to press Launch.', reward: 2000 },
  { id: 'antimatter', title: 'Bottled lightning', text: 'Make 10 antimatter on a space station.', kind: 'produce', res: 'antimatter', n: 10,
    hint: 'Research Antimatter Containment. A farm wants 50 to 200 energy/s from Solar Wings, and a Radiator beside it.', reward: 4000 },
  { id: 'wormhole', title: 'The short way round', text: 'Link two worlds with powered Wormhole Gates.', kind: 'gates', n: 2,
    hint: 'Each gate costs 50 antimatter and draws 60 energy/s. Rockets between linked worlds arrive in seconds.', reward: 10000 },
];
