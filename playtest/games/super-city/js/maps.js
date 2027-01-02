// The three cities as the menu and the game see them. cities.js draws them; total is how many structural voxels each one has.
import { CITIES } from './cities.js';
const plan = id => { const c = CITIES[id], n = (c.beach ?? c.nz) + 1; return { xs: c.xs, zs: c.zs.slice(0, n), dry: c.dry, sand: c.sand || null, spawn: c.spawn }; };
export const MAPS = [
  { id: 'midtown', name: 'Grand Midtown', text: 'A square kilometre of skyscrapers, a river with bridges, a dockyard, parks and leafy suburbs.', total: 11182555, plan: plan('midtown'), people: 130, cars: 26, sky: ['#2f79d8', '#bcdcf3'], sun: '#fff0d2', sunI: 3.3, hemi: ['#cfe2fb', '#a3927c', 1.75], dir: [-0.55, 0.62, 0.45], night: 0, wet: 0, haze: 0.00095, sea: '#1d6a8c', tint: '#fbfdff', exp: 1 },
  { id: 'cove', name: 'Sunny Cove', text: 'A kilometre of beach with piers and big wheels, hotel towers, and street after street of pastel homes.', total: 4307909, plan: plan('cove'), people: 130, cars: 22, sky: ['#2f74d0', '#ffd2b4'], sun: '#ffcb94', sunI: 3.3, hemi: ['#d3dcf6', '#a08a86', 1.55], dir: [0.66, 0.3, 0.55], night: 0.4, wet: 0, haze: 0.0011, sea: '#1c7d90', tint: '#fbf8ff', exp: 0.96 },
  { id: 'neon', name: 'Neon Heights', text: 'Endless glowing towers, rain-wet streets, pagodas, domes and three giant robot cats. Always night.', total: 16639623, plan: { ...plan('neon'), night: true }, people: 130, cars: 24, sky: ['#070a22', '#3c2266'], sun: '#a9bcff', sunI: 1.1, hemi: ['#8f92dc', '#5d4472', 1.5], dir: [0.4, 0.62, -0.45], night: 1, wet: 1, haze: 0.0015, sea: '#16265c', tint: '#f3efff', exp: 1.32 },
];
