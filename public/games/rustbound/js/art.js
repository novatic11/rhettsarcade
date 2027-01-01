// The original Rustbound art: worlds, ships, buildings and station modules, all drawn as SVG.
import { svg, $ } from './util.js';
import { seededRandom, universeSeed, redact } from './worlds.js';
import { types, BUILDING_SCALE } from './economy.js';
import { PARTS, isAnti } from './parts.js';
import { exitsOf } from './state.js';

export const artHooks = { deploy() {} };
export function worldArt(body) {
  const r = body.radius, group = svg('g', { id: `${body.id}-world`, role: 'img', 'aria-label': redact(`${body.name}: ${body.role}`), 'pointer-events': 'none' });
  const texture=seededRandom('surface:'+body.id);
  if (body.kind === 'wormhole') {
    const accent=['#bef5e0','#dabaf5','#b7d9ff','#f1c3e4'][Math.floor(texture()*4)];
    group.append(svg('ellipse',{rx:r*1.45,ry:r*1.18,fill:accent,opacity:.1}),svg('circle',{r:r*.94,fill:'#11152d',stroke:'#709bb0','stroke-width':r*.15}),svg('circle',{r:r*.83,fill:'#171d39',stroke:accent,'stroke-width':r*.055}),svg('ellipse',{rx:r*.62,ry:r*.72,fill:'#30335a'}));
    const arms=3+Math.floor(texture()*5),phase=texture()*Math.PI*2;
    for(let i=0;i<arms;i++){const angle=i*Math.PI*2/arms+phase;group.append(svg('path',{d:`M${Math.cos(angle)*r*.78} ${Math.sin(angle)*r*.78} Q0 0 ${Math.cos(angle+.65)*r*.3} ${Math.sin(angle+.65)*r*.3}`,fill:'none',stroke:i%2?'#76b5c4':accent,'stroke-width':r*.035,'stroke-linecap':'round',opacity:.7}));}
    group.append(svg('circle',{r:r*.2,fill:'#1b203e'}));group.children[2].classList.add('wormhole-ring');return group;
  }
  if (body.kind === 'star' && ['Black hole','Quasar black hole'].includes(body.starType)) {
    group.append(svg('ellipse',{rx:r*1.9,ry:r*.52,fill:'none',stroke:body.starType==='Black hole'?'#daa37e':'#aeb7e9','stroke-width':r*.22,transform:'rotate(-18)'}),svg('circle',{r,fill:'#111323',stroke:'#edd1a9','stroke-width':r*.07}),svg('path',{d:`M${-r*1.8} ${r*.3} Q0 ${r*1.2} ${r*1.8} ${-r*.3}`,fill:'none',stroke:'#f4cf9e','stroke-width':r*.12,'stroke-linecap':'round'}));
    if(body.starType==='Quasar black hole')group.append(svg('path',{d:`M0 ${-r*.8} Q${-r*.15} ${-r*2} 0 ${-r*3.6} M0 ${r*.8} Q${r*.15} ${r*2} 0 ${r*3.6}`,stroke:'#a8d9f0','stroke-width':r*.3,fill:'none',opacity:.55,'stroke-linecap':'round'}));
    group.setAttribute('data-texture',`${universeSeed}:${body.id}`);
    const angle=(texture()-.5)*55;for(const child of group.children)if(child.tagName==='ellipse')child.setAttribute('transform',`rotate(${angle})`);
    for(let i=0;i<3;i++)group.append(svg('path',{d:`M${-r*(1.3+texture()*.3)} ${r*(texture()-.5)} Q0 ${r*(.9+texture()*.3)} ${r*(1.3+texture()*.3)} ${-r*(texture()*.4)}`,fill:'none',stroke:['#f4ca8c','#bdafe1','#edab81'][i],opacity:.4,'stroke-width':r*(.025+texture()*.035),'stroke-linecap':'round'}));return group;
  }
  if (body.kind === 'star') {
    if(['Pulsar','Neutron star'].includes(body.starType))group.append(svg('path',{d:`M0 ${-r*.5} L${-r*.22} ${-r*3} Q0 ${-r*3.5} ${r*.22} ${-r*3}Z M0 ${r*.5} L${r*.22} ${r*3} Q0 ${r*3.5} ${-r*.22} ${r*3}Z`,fill:'#b1dfee',opacity:.4,transform:'rotate(25)'}));
    group.append(svg('circle',{r:r*1.2,fill:body.color,opacity:.13}),svg('circle',{r,fill:body.color,stroke:body.color,'stroke-width':r*.018}),svg('path',{d:`M${-r*.75} ${-r*.4} Q${-r*.2} ${-r*.86} ${r*.5} ${-r*.56} Q${r*.8} ${-r*.28} ${r*.42} ${-r*.07} T${-r*.75} ${-r*.4}Z`,fill:body.starType?.includes('Blue')||body.starType?.includes('White')||body.starType==='Pulsar'||body.starType==='Neutron star'?'#eefaff':'#ffa175',opacity:.65}),svg('ellipse',{cx:r*.3,cy:r*.35,rx:r*.23,ry:r*.14,fill:'#45343d',opacity:.18}),svg('path',{d:`M${-r*.72} ${-r*.48} A${r*.86} ${r*.86} 0 0 1 ${-r*.26} ${-r*.82}`,fill:'none',stroke:'#ffd2a1','stroke-width':r*.035,'stroke-linecap':'round'}));
    const clip=svg('clipPath',{id:body.id+'-star-texture'});clip.append(svg('circle',{r:r*.98}));const defs=svg('defs');defs.append(clip);group.append(defs);
    const surface=svg('g',{'clip-path':`url(#${body.id}-star-texture)`});group.append(surface);
    for(let i=0;i<7+Math.floor(texture()*8);i++){const x=(texture()-.5)*r*1.8,y=(texture()-.5)*r*1.8,rx=r*(.07+texture()*.23),ry=rx*(.4+texture()*.5);surface.append(svg('ellipse',{cx:x,cy:y,rx,ry,fill:i%3===0?'#ffffff':'#45343d',opacity:i%3===0?.16:.12,transform:`rotate(${(texture()-.5)*70} ${x} ${y})`}));}
    for(let i=0;i<4;i++){const y=(texture()-.5)*r*1.6;surface.append(svg('path',{d:`M${-r} ${y} Q${-r*.35} ${y+r*(texture()-.5)} 0 ${y} T${r} ${y+r*(texture()-.5)*.5}`,fill:'none',stroke:'#fff1d2',opacity:.14,'stroke-width':r*(.03+texture()*.03),'stroke-linecap':'round'}));}
    group.setAttribute('data-texture',`${universeSeed}:${body.id}`);return group;
  }
  const clipId = `${body.id}-surface-clip`, clip = svg('clipPath', { id: clipId });clip.append(svg('circle', { r }));
  const defs = svg('defs');defs.append(clip);group.append(defs);
  if (body.atmosphere) {
    const gradient = svg('radialGradient', { id: `${body.id}-halo` });
    const color = `rgb(${body.atmosphere.color.join(',')})`;
    gradient.append(svg('stop', { offset: '.68', 'stop-color': color, 'stop-opacity': '.3' }), svg('stop', { offset: '1', 'stop-color': color, 'stop-opacity': '0' }));defs.append(gradient);
    group.append(svg('circle', { r: r * 1.36, fill: `url(#${body.id}-halo)` }));
  }
  const terrain = svg('g', { 'clip-path': `url(#${clipId})` });group.append(terrain);
  terrain.append(svg('circle', { r, fill: body.color }));
  let seed = [...body.id].reduce((value, character) => Math.imul(value,31) + character.charCodeAt(0), universeSeed) >>> 0;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;return seed / 4294967296; };
  // Quadratic curves round every terrain edge like Cinder's painted patches.
  const roundedPatch = points => {
    const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const first = midpoint(points.at(-1), points[0]);
    return `M${first.join(' ')} ` + points.map((point, i) => `Q${point.join(' ')} ${midpoint(point, points[(i + 1) % points.length]).join(' ')}`).join(' ') + 'Z';
  };
  const palette = {
    rust:['#c96547','#f2a071','#db7953'],lunar:['#868b9b','#e4e3d5','#a9aebe'],
    iron: ['#71665a', '#d5a079', '#89796b'], shard: ['#635b74', '#b7a2ba', '#dac0a4'], verdigris: ['#456f67', '#b3b18b', '#88b9a3'], frost: ['#dce5ef', '#687eac', '#bbcfe3'],
    volcanic: ['#403b43', '#845847', '#a86b51'], haze: ['#786c62', '#d5b781', '#a18564'], crystal: ['#e3eeeb', '#7aa6b6', '#a6a5c8'], basalt: ['#524e65', '#a29cae', '#b1a493']
  }[body.theme] || ['#756c68', '#baa898', '#91837a'];
  if (body.theme === 'giant') {
    for (let i = 0; i < 8; i++) {
      const y = -r + i * r / 4, bend = (random()-.5) * r * .2;
      terrain.append(svg('path', { d: `M${-r} ${y} C${-r * .4} ${y + bend * 2} ${r * .4} ${y - bend} ${r} ${y + bend} L${r} ${y + r / 4} C${r * .3} ${y + r / 4 - bend} ${-r * .4} ${y + r / 4 + bend * 2} ${-r} ${y + r / 4}Z`, fill: (body.bands || ['#e4c6b8', '#a78da5', '#c9a0a4', '#edceaa'])[i % 4] }));
    }
    const sx=(random()-.5)*r,sy=(random()-.5)*r*1.2,size=.18+random()*.16,tilt=(random()-.5)*40;
    terrain.append(svg('ellipse', { cx:sx,cy:sy,rx:r*size,ry:r*size*.45,fill:'#94716c',stroke:'#e5c2a3','stroke-width':r*.03,transform:`rotate(${tilt} ${sx} ${sy})` }),svg('ellipse',{cx:sx,cy:sy,rx:r*size*.57,ry:r*size*.21,fill:'#bf9585',transform:`rotate(${tilt} ${sx} ${sy})`}));
  } else {
    for (let i = 0; i < 9; i++) {
      const x = (random() * 1.8 - .9) * r, y = (random() * 1.8 - .9) * r, size = (.18 + random() * .27) * r;
      const points = Array.from({ length: 10 }, (_, index) => { const angle = index / 10 * Math.PI * 2, radius = size * (.65 + random() * .55);return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]; });
      terrain.append(svg('path', { d: roundedPatch(points), fill: palette[i % 3], opacity: .75 }));
    }
    if (['frost', 'crystal'].includes(body.theme)) {
      terrain.append(svg('path', { d: `M${-r} ${-r * .62} Q${-r * .6} ${-r * .8} ${-r * .3} ${-r * .62} T${r * .35} ${-r * .65} T${r} ${-r * .7} V${-r} H${-r}Z M${-r} ${r * .72} Q0 ${r * .5} ${r} ${r * .8} V${r} H${-r}Z`, fill: '#e9f0ec', opacity: .88 }));
    }
    const vein = { iron: '#e2b06c', shard: '#d9c2e7', verdigris: '#e2cb8b', frost: '#e1eaf8', volcanic: '#f49749', haze: '#716577', crystal: '#f1fcf4', basalt: '#d6b774' }[body.theme] || '#d6c3a6';
    for (let i = 0; i < 4; i++) {
      const x = (random() - .5) * r * 1.6, y = (random() - .5) * r * 1.6;
      const seam = `M${x - r * .16} ${y - r * .12} C${x + r * .02} ${y - r * .1} ${x - r * .12} ${y + r * .12} ${x + r * .06} ${y + r * .1} S${x + r * .13} ${y + r * .15} ${x + r * .2} ${y + r * .05}`;
      terrain.append(svg('path', { d: seam, fill: 'none', stroke: vein, opacity: .7, 'stroke-width': r * .015, 'stroke-linecap': 'round' }));
    }
    if (body.theme === 'crystal') for (let i = 0; i < 6; i++) { const x = (random() - .5) * r * 1.4, y = (random() - .5) * r * 1.4;terrain.append(svg('path', { d: roundedPatch([[x, y - r * .13], [x + r * .065, y + r * .03], [x, y + r * .075], [x - r * .06, y + r * .02]]), fill: '#dcf6ef', stroke: '#8ab8c3', 'stroke-width': r * .01, 'stroke-linejoin': 'round' })); }
    for (let i = 0; i < (body.theme === 'shard' ? 9 : 6); i++) {
      const x = (random() - .5) * r * 1.6, y = (random() - .5) * r * 1.6, size = r * (.04 + random() * .1);
      const crater = svg('g', { transform: `translate(${x} ${y}) rotate(-20)` });
      crater.append(svg('ellipse', { cy: size * .05, rx: size * 1.13, ry: size * .86, fill: palette[1] }), svg('ellipse', { cy: -size * .08, rx: size, ry: size * .68, fill: palette[0] }), svg('path', { d: `M${-size * .93} 0 Q0 ${-size * .98} ${size * .93} 0 Q0 ${-size * .53} ${-size * .93} 0Z`, fill: '#283042', opacity: .16 }), svg('path', { d: `M${-size * .95} ${size * .22} A${size} ${size * .68} 0 0 0 ${size * .92} ${size * .25}`, fill: 'none', stroke: palette[1], 'stroke-width': r * .012, 'stroke-linecap': 'round' }));terrain.append(crater);
    }
    if (body.theme === 'haze') for (let i = 0; i < 3; i++) terrain.append(svg('path', { d: `M${-r} ${r * (-.6 + i * .6)} Q0 ${r * (-.8 + i * .6)} ${r} ${r * (-.55 + i * .6)}`, stroke: '#efcc9270', 'stroke-width': r * .12, fill: 'none' }));
    if (body.theme === 'volcanic') {
      terrain.append(svg('path', { d: `M${-r * .35} ${-r * .28} Q${-r * .08} ${-r * .05} ${-r * .22} ${r * .17} T${r * .22} ${r * .45} M${r * .42} ${-r * .22} Q${r * .6} ${r * .04} ${r * .34} ${r * .2}`, fill: 'none', stroke: '#c05a3e', 'stroke-width': r * .055, 'stroke-linecap': 'round' }));
      terrain.append(svg('path', { d: `M${-r * .35} ${-r * .28} Q${-r * .08} ${-r * .05} ${-r * .22} ${r * .17} T${r * .22} ${r * .45}`, fill: 'none', stroke: '#ffb35b', 'stroke-width': r * .015, 'stroke-linecap': 'round' }));
      for (const [x, y, size] of [[-.35, -.28, .19], [.42, -.22, .11]]) terrain.append(svg('ellipse', { cx: x * r, cy: y * r, rx: size * r, ry: size * .72 * r, fill: '#ed8649', stroke: '#3b343c', 'stroke-width': r * .025 }), svg('ellipse', { cx: x * r, cy: (y - .018) * r, rx: size * r * .6, ry: size * r * .4, fill: '#ffd280', class: 'lava-glow' }));
    }
    if (body.theme === 'verdigris') {
      terrain.append(svg('path', { d: `M${-r * .4} ${r * .18} Q${-r * .13} ${-r * .01} ${r * .1} ${r * .14} T${r * .5} ${r * .14} L${r * .35} ${r * .32} Q0 ${r * .13} ${-r * .38} ${r * .34}Z`, fill: '#c5b071', stroke: '#5c8070', 'stroke-width': r * .015 }));
      terrain.append(svg('path', { d: `M${-r * .26} ${r * .24} Q0 ${r * .08} ${r * .32} ${r * .23}`, fill: 'none', stroke: '#efd5a0', 'stroke-width': r * .017 }));
    }
    if (body.theme === 'basalt') for (let i = 0; i < 6; i++) {
      const x = (-.5 + i * .15) * r, y = (.5 + Math.sin(i) * .05) * r;
      const points = Array.from({ length: 6 }, (_, n) => [x + Math.cos(n * Math.PI / 3) * r * .095, y + Math.sin(n * Math.PI / 3) * r * .095]);
      terrain.append(svg('path', { d: roundedPatch(points), fill: i % 2 ? '#5d576e' : '#736b80', stroke: '#b4a8b3', 'stroke-width': r * .009 }));
    }
  }
  const outline = { iron: '#805e48', shard: '#69576d', verdigris: '#4d7060', frost: '#6c819f', volcanic: '#483941', haze: '#846c4c', crystal: '#6893a0', basalt: '#60516e', giant: '#856879' }[body.theme] || '#756053';
  const highlight = { volcanic: '#b79484', verdigris: '#c6dfb9', frost: '#f4f8ff', crystal: '#f1fff5', basalt: '#c5b5d4', shard: '#e3c9df' }[body.theme] || '#ffe0ad';
  terrain.append(svg('path', { d: `M${r * .5} ${-r} C${r * 1.2} ${-r * .05} ${r * .45} ${r} ${-r * .35} ${r} H${r * 1.5} V${-r}Z`, fill: outline, opacity: .27 }), svg('path', { d: `M${-r * .82} ${-r * .5} A${r * .96} ${r * .96} 0 0 1 ${-r * .28} ${-r * .89}`, fill: 'none', stroke: highlight, 'stroke-width': r * .028, 'stroke-linecap': 'round', opacity: .7 }));
  group.append(svg('circle', { r, fill: 'none', stroke: outline, 'stroke-width': r * .02 }));
  return group;
}

// ---- Ships
function metalModuleArt(type, color, preview = false) {
  const group = svg('g', { stroke: '#615049', 'stroke-width': 1.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  if (type === 'ion') { const art=metalModuleArt('engine',color,preview);art.querySelector('path').setAttribute('fill','#8fb4c4');art.append(svg('circle',{cy:-2,r:2,fill:'#bbf2eb',stroke:'none'}));return art; }
  if (type === 'longtank') { const art=metalModuleArt('tank',color,preview);art.querySelector('rect').setAttribute('fill','#b2a97d');art.append(svg('path',{d:'M-3-1H3M-3 1H3',stroke:'#ffe7a6','stroke-width':.6}));return art; }
  if (type === 'drive') { group.append(svg('rect',{x:-5,y:-5,width:10,height:10,rx:3,fill:'#7485a0'}),svg('circle',{r:3.5,fill:'#455a70',stroke:'#a0e6dc','stroke-width':1.5}),svg('circle',{r:1.4,fill:'#e4f9d5',stroke:'none'}));return group; }
  if (type === 'stationcore') { group.append(svg('rect',{x:-5,y:-5,width:10,height:10,rx:2,fill:'#5e879e'}),svg('circle',{r:3,fill:'#b5e8f2',stroke:'#2c4b60'}),svg('path',{d:'M-6 0H6M0-6V6',stroke:'#c5e4ed','stroke-width':1}));return group; }
  if (type === 'reactor') { group.append(svg('rect',{x:-5,y:-5,width:10,height:10,rx:2,fill:'#bc9a79'}),svg('path',{d:'M0-4L-3 1H0L-1 4L3-1H0Z',fill:'#f8da86',stroke:'none'}));return group; }
  if (type === 'legs') { group.append(svg('path',{d:'M-3-4H3V0L5 5M-3 0L-5 5M-6 5H-2M2 5H6',fill:'none',stroke:'#a5b4ac','stroke-width':1.7}));return group; }
  if (type === 'engine') group.append(svg('path', { d: 'M-5-5H5L4 2H-4Z', fill: '#d49360' }), svg('path', { d: 'M-3 2H3L5 6H-5Z', fill: '#65737a' }), svg('path', { d: 'M-3-2H3', stroke: '#ffdc9a' }));
  else if (type === 'tank') group.append(svg('rect', { x: -5, y: -5.5, width: 10, height: 11, rx: 3, fill: '#bf725d' }), svg('path', { d: 'M-4-3H4M-4 3H4', stroke: '#ecc89b' }), svg('rect', { x: -1.5, y: -2, width: 3, height: 4, rx: 1, fill: '#f5cd79', stroke: 'none' }));
  else if (type === 'wheel') { group.append(svg('rect', { x: -5, y: -5, width: 10, height: 10, rx: 2, fill: '#91a190' }), svg('path', { d: 'M-3 0H3', stroke: '#dec9a7' }));if (preview) group.append(svg('circle', { cx: 0, cy: 4, r: 3, fill: '#44434b' })); }
  else { group.append(svg('rect', { x: -5.5, y: -5.5, width: 11, height: 11, rx: type === 'cockpit' ? 3 : 1.5, fill: color }), svg('path', { d: 'M-4-4H4', stroke: '#fff0ce' }));if (type === 'cockpit') group.append(svg('path', { d: 'M-3-2H3L4 2H-4Z', fill: '#7cabb4' }));else group.append(svg('circle', { cx: 3, cy: 3, r: .7, fill: '#9a876f', stroke: 'none' })); }
  return group;
}
function metalShipArt(design) {
  const group = svg('g', { class: 'finished-ship' });
  const bottom = Math.max(...design.parts.map(part => part.y));
  const parts = design.parts.map(part => ({ ...part, px: part.x * 12, py: (part.y-bottom)*12-8 }));
  // A continuous fairing wraps the assembled frame, joining its modules
  // into a single silhouette instead of exposing the construction grid.
  const points = parts.flatMap(part => { const base = ['engine','ion','wheel','legs'].includes(part.type) ? 2 : 6;return [[part.px-6,part.py-6],[part.px+6,part.py-6],[part.px+6,part.py+base],[part.px-6,part.py+base]]; }).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross = (a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const lower=[],upper=[];
  for(const point of points){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),point)<=0)lower.pop();lower.push(point);}
  for(const point of [...points].reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),point)<=0)upper.pop();upper.push(point);}
  const hull=[...lower.slice(0,-1),...upper.slice(0,-1)];
  const corners=hull.map((point,i)=>{const prev=hull[(i+hull.length-1)%hull.length],next=hull[(i+1)%hull.length];const before=Math.hypot(point[0]-prev[0],point[1]-prev[1]),after=Math.hypot(next[0]-point[0],next[1]-point[1]);const radius=Math.min(4,before*.35,after*.35);return {point,entry:[point[0]+(prev[0]-point[0])*radius/before,point[1]+(prev[1]-point[1])*radius/before],exit:[point[0]+(next[0]-point[0])*radius/after,point[1]+(next[1]-point[1])*radius/after]};});
  const outline=`M${corners[0].entry.join(' ')} `+corners.map((corner,i)=>`Q${corner.point.join(' ')} ${corner.exit.join(' ')} L${corners[(i+1)%corners.length].entry.join(' ')}`).join(' ')+' Z';
  group.append(svg('path',{d:outline,fill:design.color,stroke:'#615049','stroke-width':1.8,'stroke-linejoin':'round'}));
  const top=Math.min(...parts.map(part=>part.py))-6, left=Math.min(...parts.map(part=>part.px))-6, right=Math.max(...parts.map(part=>part.px))+6;
  group.append(svg('path',{d:`M${left+5} ${parts.find(part=>part.px===Math.min(...parts.map(p=>p.px))).py-2} Q${left+4} ${top+8} ${parts.find(part=>part.py===Math.min(...parts.map(p=>p.py))).px-2} ${top+3}`,fill:'none',stroke:'#fff0ce','stroke-width':1.6,'stroke-linecap':'round',opacity:.7}));
  for(const part of parts){
    const x=part.px,y=part.py;
    if(part.type==='cockpit') group.append(svg('path',{d:`M${x-4.5} ${y-3} Q${x} ${y-5} ${x+4.5} ${y-3} L${x+5.5} ${y+2} Q${x} ${y+4} ${x-5.5} ${y+2}Z`,fill:'#709da7',stroke:'#615049','stroke-width':1.5}),svg('path',{d:`M${x-2.5} ${y-2}H${x+2.5}`,stroke:'#b6dfdf','stroke-width':1.2,'stroke-linecap':'round'}));
    if(['tank','longtank'].includes(part.type)) {
      // Adjacent tank modules fuse into one recessed reservoir.
      if(!parts.some(other=>other.type===part.type&&other.x===part.x&&other.y===part.y-1)){
        let height=1;while(parts.some(other=>other.type===part.type&&other.x===part.x&&other.y===part.y+height))height++;
        group.append(svg('rect',{x:x-3.8,y:y-4,width:7.6,height:height*12-4,rx:3.5,fill:part.type==='longtank'?'#9c9875':'#b87560',opacity:.9}),svg('path',{d:`M${x-1.4} ${y-1}V${y+height*12-11}`,stroke:'#f3ce85','stroke-width':2.2,'stroke-linecap':'round'}));
      }
    }
    if(['engine','ion'].includes(part.type)) group.append(svg('path',{d:`M${x-3.5} ${y+1}H${x+3.5}L${x+5} ${y+7}Q${x} ${y+8} ${x-5} ${y+7}Z`,fill:part.type==='ion'?'#648d9f':'#69767b',stroke:'#615049','stroke-width':1.5}),svg('path',{d:`M${x-3} ${y+2}H${x+3}`,stroke:part.type==='ion'?'#a9e9dd':'#dfad75','stroke-width':1.8}));
    if(part.type==='stationcore'){const core=metalModuleArt('stationcore',design.color);core.setAttribute('transform',`translate(${x} ${y})`);core.setAttribute('role','button');core.setAttribute('tabindex','0');core.setAttribute('aria-label','Deploy Station Core');core.style.pointerEvents='auto';core.style.cursor='pointer';core.onclick=e=>{e.stopPropagation();artHooks.deploy();};core.onpointerdown=e=>e.stopPropagation();core.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();artHooks.deploy();}};group.append(core);}
    if(part.type==='cockpit'){const jets=svg('g',{class:'core-trim-nozzles',transform:`translate(${x} ${y})`});for(const side of [-1,1])jets.append(svg('path',{d:`M${side*5}-2L${side*7}-3V3L${side*5} 2Z`,fill:'#516f83',stroke:'#b9d3da','stroke-width':.6}),svg('path',{class:'trim-flame',d:`M${side*7}-1L${side*11} 0L${side*7} 1Z`,fill:'#bbecff'}));group.append(jets);}
    if(part.type==='drive') group.append(svg('circle',{cx:x,cy:y,r:4.2,fill:'#4b5d77',stroke:'#8ad9d4','stroke-width':1.5}),svg('circle',{cx:x,cy:y,r:1.7,fill:'#d5f2de'}));
    if(part.type==='reactor') group.append(svg('path',{d:`M${x+1} ${y-4}L${x-3} ${y+1}H${x}L${x-1} ${y+4}L${x+3} ${y-1}H${x}Z`,fill:'#e8c46f',stroke:'#9b8567','stroke-width':.5}));
    if(part.type==='legs') group.append(svg('path',{d:`M${x-2} ${y+1}L${x-4} ${y+10}H${x-7}M${x+2} ${y+1}L${x+4} ${y+10}H${x+7}`,fill:'none',stroke:'#8a9b90','stroke-width':2,'stroke-linecap':'round'}));
    if(part.type==='wheel') group.append(svg('path',{d:`M${x-4} ${y+2}Q${x} ${y-1} ${x+4} ${y+2}`,fill:'none',stroke:'#7a8e82','stroke-width':2.3,'stroke-linecap':'round'}));
  }
  group.append(svg('path',{d:`M${right-3} ${parts.find(part=>part.px===Math.max(...parts.map(p=>p.px))).py-3}V${parts.find(part=>part.px===Math.max(...parts.map(p=>p.px))).py+1}`,stroke:'#887c6c','stroke-width':1.2,'stroke-linecap':'round',opacity:.5}));
  return group;
}
/** Antimatter parts reuse the matching metal part's shape in violet. */
export function moduleArt(type, color, preview = false) {
  const like = PARTS[type]?.like, g = metalModuleArt(like || type, color, preview);
  if (like) { g.querySelectorAll('[fill]').forEach(n => { if (n.getAttribute('fill') !== 'none') n.setAttribute('fill', '#b8a1e5'); }); g.append(svg('circle', { r: 1.4, fill: '#f9f3ff', stroke: '#685597', 'stroke-width': .5 })); }
  return g;
}
export function shipArt(design) {
  if (!isAnti(design)) return metalShipArt(design);
  const g = metalShipArt({ ...design, parts: design.parts.map(p => ({ ...p, type: PARTS[p.type].like || p.type })) }), bottom = Math.max(...design.parts.map(p => p.y));
  for (const p of design.parts) if (PARTS[p.type].like) { const a = moduleArt(p.type, design.color); a.setAttribute('transform', `translate(${p.x * 12} ${(p.y - bottom) * 12 - 8})`); g.append(a); }
  return g;
}

// ---- Buildings: the shop card's picture, standing on a curved footing
function decorateBuildingArt(art,type) {
  const mark=(element,name)=>{if(element)element.classList.add(name);};
  if(type==='drill'){mark(art.querySelector('path[d^="M47 59"]'),'life-drill');mark(art.querySelector('path[d^="M48 65"]'),'life-drill');}
  if(type==='refinery')mark(art.querySelector('path[fill="#ffe0a0"]'),'life-flame');
  if(type==='solar')art.append(svg('path',{d:'M36 42L46 21M52 43L62 22',stroke:'#fff5ce','stroke-width':2.5,'stroke-linecap':'round',opacity:.12,class:'life-glint',style:'pointer-events:none'}));
  if(type==='gaswell'||type==='refueler')art.append(svg('path',{d:type==='gaswell'?'M74 63V47':'M81 59V44',stroke:'#fff0bf','stroke-width':2,'stroke-linecap':'round',class:'life-flow',opacity:.3}));
  if(types[type]?.storage)art.append(svg('path',{d:'M45 75H65M45 61H65',stroke:'#fff4ce','stroke-width':2,class:'life-flow',opacity:.2}));
  if(type==='mill')art.append(svg('path',{d:'M35 54H75',stroke:'#f6d384','stroke-width':2,class:'life-printer',opacity:.2}));
  art.append(svg('circle',{cx:type==='exporter'?182:80,cy:82,r:2.5,fill:'#dba269',stroke:'#615049','stroke-width':1,class:'life-beacon',style:'pointer-events:none'}));
}
export function buildingArt(type, body) {
  const g = svg('g'), wide = type === 'exporter', half = (wide ? 106 : 42) * BUILDING_SCALE, R = body.radius, drop = R - Math.sqrt(R * R - half * half);
  const footing = wide ? `M ${-half} 0 H ${half} V ${drop} A ${R} ${R} 0 0 0 ${-half} ${drop} Z` : `M ${-half} ${drop} A ${R} ${R} 0 0 1 ${half} ${drop}`;
  g.append(svg('path', { d: footing, fill: wide ? '#7f5640' : 'none', stroke: '#6e4936', 'stroke-width': (wide ? 3 : 7) * BUILDING_SCALE, 'stroke-linecap': 'round', class: 'foundation' }));
  const art = svg('g', { transform: `scale(${BUILDING_SCALE}) translate(${-(types[type].artCenter || 55)} ${-types[type].baseline})` });
  for (const child of [...document.querySelector(`.buy-button[data-type="${type}"]`).closest('.shop-card').querySelector('.item-art').children].slice(1)) art.append(child.cloneNode(true));
  decorateBuildingArt(art, type); g.append(art); return g;
}

// ---- Stations
export function antiIcon(type){return `<g stroke="#64758e" stroke-width="3" stroke-linejoin="round"><path d="M18 94V32L34 18H78L94 32V94Z" fill="#8894ad"/><rect x="28" y="37" width="56" height="47" rx="6" fill="#273b57"/><path d="M23 94H89M33 28H79" stroke="#c4cce0"/><circle cx="56" cy="60" r="${type==='concentrator'?19:12}" fill="#56498d" stroke="#c5aeff"/><circle cx="56" cy="60" r="5" fill="#f4edff"/>${type==='antiexporter'?'<path d="M75 47H102V67H75M94 39L104 49L94 59" fill="none" stroke="#d3b8ff"/>':type==='antiwarehouse'?'<path d="M34 43H78M34 78H78M37 49V72M75 49V72" stroke="#b7a2df"/>':type==='antimill'?'<path d="M36 79L46 66H66L76 79M55 33V48" fill="none" stroke="#e4dcff"/>':''}</g>`;}
function plainStationArt(node){
  const g=svg('g',{class:'station-art',stroke:'#566574','stroke-width':3,'stroke-linejoin':'round'}),rect=(x,y,w,h,fill)=>svg('rect',{x,y,width:w,height:h,rx:6,fill});
  if(node.type==='core'){g.append(rect(-48,-48,96,96,'#bac8d0'),rect(-28,-28,56,56,'#354e61'),svg('circle',{r:13,fill:'#a2e4f0',stroke:'#698d9e'}));for(let i=0;i<4;i++)g.append(svg('path',{d:'M-8-48H8V-64H-8Z',fill:'#8999a5',transform:`rotate(${i*90})`}));}
  if(node.type==='tunnel'||node.type==='junction'){const dirs=exitsOf(node);for(const dir of dirs){const arm=svg('g',{transform:`rotate(${dir*90})`});arm.append(rect(0,-18,120,36,'#a2b2be'));for(let x=24;x<112;x+=24)arm.append(svg('path',{d:`M${x}-18V18`,stroke:'#596b78'}));g.append(arm);}g.append(rect(-25,-25,50,50,'#c4ced3'),rect(-12,-12,24,24,'#6c8797'));}
  if(node.type==='dock'){g.append(rect(-88,-62,176,124,'#788e9f'),rect(-65,-42,130,84,'#223744'));for(const x of [-78,78])g.append(svg('path',{d:`M${x}-48V48`,stroke:'#a5dce1','stroke-width':7}));g.append(svg('path',{d:'M-46 0H46M0-25V25',stroke:'#b7d7d6','stroke-dasharray':'8 7'}));}
  if(node.type==='array'){g.append(rect(-105,-68,210,136,'#6d93aa'));for(let x=-93;x<100;x+=26)for(let y=-56;y<60;y+=28)g.append(svg('rect',{x,y,width:22,height:24,fill:'#29475c',stroke:'#92b9cc','stroke-width':1}));g.append(rect(-13,-77,26,154,'#c4d2d6'));}
  if(node.type==='farm'){
    const rotor=svg('g',{class:'farm-spinner'});for(const a of [0,60,120]){const ring=svg('g',{transform:`rotate(${a})`});ring.append(svg('ellipse',{rx:81,ry:30,fill:'none',stroke:'#b8c6cc','stroke-width':10}),svg('ellipse',{rx:69,ry:22,fill:'none',stroke:'#3b505e','stroke-width':3}));for(let i=0;i<12;i++){const t=i*Math.PI/6;ring.append(svg('circle',{cx:77*Math.cos(t),cy:28*Math.sin(t),r:2.7,fill:'#344650',stroke:'none'}));}rotor.append(ring);}g.append(svg('path',{d:'M-76-88H76L90-72V72L76 88H-76L-90 72V-72Z',fill:'none',stroke:'#657b88','stroke-width':7}),rotor,svg('circle',{class:'antimatter-glow',r:10,fill:'#edfaff',stroke:'#aac7da','stroke-width':2}),svg('circle',{r:4,fill:'#fff',stroke:'none'}));
  }return g;
}
export function stationArt(node) {
  if (!types[node.type]) return plainStationArt(node);
  const g = svg('g', { transform: 'translate(-82 -82) scale(1.5)' }); g.innerHTML = antiIcon(node.type); return g;
}
/** The same picture as an image, for the map canvas. */
export function mapImage(body) {
  if (body.mapImage) return body.mapImage;
  const extent = body.mapExtent = body.kind === 'wormhole' ? 1.5 : /Quasar|Pulsar|Neutron/.test(body.starType || '') ? 3.8 : /hole/.test(body.starType || '') ? 2.2 : body.kind === 'star' ? 1.25 : 1.05;
  const r = body.radius * extent, root = svg('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: `${-r} ${-r} ${r * 2} ${r * 2}`, width: 320, height: 320 });
  root.append(worldArt(body));
  const image = new Image(); image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(root));
  return body.mapImage = image;
}
