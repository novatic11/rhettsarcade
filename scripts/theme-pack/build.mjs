// Builds the theme pack: public/themes/<id>.css for every theme in specs.mjs, plus the catalog
// entries in public/themes.js and public/rewards-model.js (between the PACK markers).
// Run with: node scripts/theme-pack/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {THEMES} from './specs.mjs';
import {SCENES,engine} from './scenes.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=path.join(root,'public/themes');

// ---------- colour helpers (hex in, hex out) ----------
const parse=hex=>{let h=hex.replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));};
const hex=rgb=>'#'+rgb.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
export const mix=(a,b,t)=>{const x=parse(a),y=parse(b);return hex(x.map((v,i)=>v+(y[i]-v)*t));};
const lum=c=>{const [r,g,b]=parse(c).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
const onColor=c=>contrast(c,'#ffffff')>=contrast(c,'#111111')?'#ffffff':'#111111';
const a=(c,alpha)=>c+Math.round(alpha*255).toString(16).padStart(2,'0');
// Nudges a text colour until it reads on its background (WCAG AA, 4.5:1).
function readable(fg,bg,min=4.5){let c=fg;const target=lum(bg)>.4?'#000000':'#ffffff';for(let i=0;i<20&&contrast(c,bg)<min;i++)c=mix(c,target,.12);return c;}

const FONT_STACKS={sans:"'Segoe UI',system-ui,sans-serif",serif:"Georgia,'Times New Roman',serif",mono:"ui-monospace,'Cascadia Mono',Consolas,monospace",hand:"'Comic Sans MS','Segoe Print',cursive"};
const stack=(f,fallback)=>f?(f.includes(',')?f:"'"+f+"',"+FONT_STACKS[fallback]):FONT_STACKS[fallback];

/** Turns a short spec into the launcher's full token set. */
export function tokens(s){
 const dark=lum(s.bg)<.25,text=s.text||(dark?'#f2f2f2':'#1b1b1b'),surface=s.surface||mix(s.bg,text,dark?.07:.04);
 const accent=s.accent,onAccent=s.onAccent||onColor(accent),sidebar=s.sidebar||mix(s.bg,'#000000',dark?.25:.0),sidebarText=s.sidebarText||(lum(sidebar)<.3?'#f4f4f4':'#1b1b1b');
 const line=s.line||mix(surface,text,.2),lineStrong=mix(surface,text,.36),shade=s.shadow||(dark?'#000000':mix(s.bg,'#000000',.7));
 const r=s.radius??10,f=s.fonts||{};
 const accentText=readable(s.accentText||accent,surface),muted=readable(s.muted||mix(text,surface,.3),surface),faint=readable(mix(text,surface,.45),surface,3);
 const heroBg=s.hero||(dark?mix(s.bg,'#000000',.35):mix(accent,'#000000',.55));
 const v={
  'color-scheme':dark?'dark':'light',
  '--font-body':stack(f.body,'sans'),'--font-display':stack(f.display||f.body,f.displayFallback||'sans'),'--font-mono':stack(f.mono,'mono'),
  '--display-weight':f.weight??800,'--display-tracking':f.tracking??'-.02em','--display-case':f.case||'none','--ds':f.ds??1,'--label-tracking':f.label??'.12em',
  '--bg':s.bg,'--page-bg':s.page||s.bg,
  '--text':text,'--text-muted':muted,'--text-faint':faint,'--heading':s.heading||text,
  '--accent':accent,'--accent-strong':mix(accent,dark?'#ffffff':'#000000',.15),'--accent-text':accentText,'--on-accent':onAccent,'--accent-soft':a(accent,.15),'--accent-2':s.accent2||mix(accent,text,.4),
  '--accent-grad':s.grad||`linear-gradient(135deg,${accent},${s.accent2||mix(accent,text,.4)})`,
  '--success':dark?'#4ade80':'#1f7a3a','--success-soft':dark?'#4ade8026':'#1f7a3a1f','--danger':dark?'#ff6b6b':'#b3261e','--danger-soft':dark?'#ff6b6b26':'#b3261e1f','--warning':dark?'#fbbf24':'#8a5a00',
  '--surface':surface,'--surface-bg':s.surfaceBg||surface,'--surface-2':mix(surface,text,.06),'--surface-sunken':mix(surface,s.bg,.6),'--surface-hover':mix(surface,text,.04),
  '--line':line,'--line-strong':lineStrong,
  '--radius-lg':(r*1.4)+'px','--radius':r+'px','--radius-sm':Math.round(r*.6)+'px','--radius-pill':s.pill??'999px','--border-w':(s.border??1)+'px',
  '--shadow-sm':`0 2px 6px ${a(shade,.25)}`,'--shadow':`0 10px 28px ${a(shade,.32)}`,'--shadow-lg':`0 24px 64px ${a(shade,.5)}`,'--card-hover-shadow':s.hoverShadow||`0 16px 36px ${a(shade,.4)}`,
  '--glass':s.glass||'none',
  '--sidebar-bg':s.sidebarBg||sidebar,'--sidebar-text':sidebarText,'--sidebar-muted':mix(sidebarText,sidebar,.35),'--sidebar-line':mix(sidebar,sidebarText,.14),
  '--nav-hover':mix(sidebar,sidebarText,.1),'--nav-active-bg':s.navActive||accent,'--nav-active-text':s.navActiveText||(s.navActive?onColor(s.navActive):onAccent),'--nav-active-mark':s.navMark||onAccent,
  '--topbar-bg':s.topbar||(dark?a(mix(s.bg,'#000000',.2),.85):a(mix(s.bg,'#ffffff',.5),.85)),'--topbar-text':s.topbarText||text,'--topbar-line':line,
  '--btn-bg':s.btn||mix(surface,text,.06),'--btn-text':s.btnText||text,'--btn-line':lineStrong,'--btn-hover-bg':mix(s.btn||surface,text,.12),'--btn-shadow':s.btnShadow||'none',
  '--primary-bg':s.primary||accent,'--primary-text':s.primaryText||onColor(s.primary||accent),'--primary-line':mix(s.primary||accent,'#000000',.25),'--primary-hover-bg':mix(s.primary||accent,dark?'#ffffff':'#000000',.12),'--primary-shadow':s.primaryShadow||`0 6px 18px ${a(s.primary||accent,.35)}`,
  '--input-bg':mix(surface,s.bg,dark?.5:.2),'--input-line':lineStrong,'--input-text':text,
  '--chip-bg':'transparent','--chip-text':muted,'--chip-line':line,'--chip-hover-bg':mix(surface,text,.08),'--chip-active-bg':s.chipActive||accent,'--chip-active-text':onColor(s.chipActive||accent),'--chip-active-line':s.chipActive||accent,
  '--hero-bg':heroBg,'--hero-shade':heroBg,'--hero-text':s.heroText||'#ffffff','--hero-muted':s.heroMuted||'#ffffffcc',
  '--dialog-bg':s.dialog||surface,'--dialog-head-bg':s.dialogHead||mix(surface,text,.05),'--dialog-head-text':s.dialogHeadText||(s.dialogHead?onColor(s.dialogHead):text),'--close-bg':s.close||mix(surface,text,.08),'--close-text':s.close?onColor(s.close):text,'--close-line':lineStrong,
  '--scrim':a(mix(s.bg,'#000000',.6),.7),'--focus':s.focus||accentText,'--scrollbar':mix(surface,text,.3),
  '--ambient-1':s.ambient?.[0]||a(accent,.18),'--ambient-2':s.ambient?.[1]||a(s.accent2||accent,.12),'--ambient-3':s.ambient?.[2]||'transparent',
  '--tint-amount':s.tint??(dark?'100%':'46%'),'--tint-against':s.tintAgainst||(dark?'#ffffff':'#1a1a1a')
 };
 return v;
}

// The still of a painted theme, shown until (or instead of) the moving backdrop.
const art=s=>`url('/theme-art/scenes/${s.id}.webp') center/cover no-repeat,${s.color||s.bg}`;
// Painted themes replace the old flat page art, so their own body backgrounds and overlays are dropped.
function rules(text){const list=[];let depth=0,from=0;for(let i=0;i<text.length;i++){if(text[i]==='{')depth++;else if(text[i]==='}'&&--depth===0){list.push(text.slice(from,i+1).trim());from=i+1;}}return list;}
function dropPageArt(text){
 let list=rules(text).filter(r=>r.startsWith('@')||r.split('{')[0].split(/,(?![^(]*\))/).some(p=>!/\bbody(::(before|after))?\s*$/.test(p.trim())));
 list=list.map(r=>/^@media/.test(r)?r.replace(/^([^{]+)\{([^]*)\}$/,(all,head,body)=>{const kept=dropPageArt(body);return kept?head+'{'+kept+'}':'';}):r).filter(Boolean);
 return list.filter(r=>{const name=/^@keyframes\s+([\w-]+)/.exec(r)?.[1];return !name||list.some(o=>o!==r&&new RegExp('\\b'+name+'\\b').test(o));}).join('\n');
}

function css(s){
 const painted=SCENES.has(s.id);if(painted)s={...s,page:art(s)};
 const sel=`[data-theme=${s.id}]`,html=`html[data-theme=${s.id}]`,v=tokens(s);
 const body=Object.entries(v).map(([k,val])=>`  ${k}:${val};`).join('\n');
 // panelMain: light content on a dark page sits in one window, like the Windows 95 theme.
 const panel=s.panelMain?`& .main-shell>main{width:calc(100% - 36px);margin:18px auto 0;background:var(--surface-bg);border-radius:var(--radius-lg);box-shadow:var(--shadow-lg)}\n& .main-shell>footer{background:var(--surface);color:var(--text);border-radius:var(--radius);margin:18px;padding:10px 16px}\n`:'';
 const extra=(panel+(painted?dropPageArt(s.css||''):s.css||'')).replaceAll('&',html).trim();
 return `/* ${s.name}${s.ref&&s.ref!==s.name?' — '+s.ref:''}. Generated by scripts/theme-pack/build.mjs from specs.mjs. */\n${sel}{\n${body}\n}\n${extra?extra+'\n':''}`;
}

const esc=t=>t.replaceAll('\\','\\\\').replaceAll("'","\\'");
function replaceBlock(file,start,end,content){
 const p=path.join(root,file),src=fs.readFileSync(p,'utf8'),eol=src.includes('\r\n')?'\r\n':'\n';
 const i=src.indexOf(start),j=src.indexOf(end);if(i<0||j<i)throw new Error('markers missing in '+file);
 fs.writeFileSync(p,src.slice(0,i+start.length)+eol+content.replace(/\n/g,eol)+eol+src.slice(j));
}

fs.mkdirSync(out,{recursive:true});
const ids=new Set();
for(const s of THEMES){
 if(ids.has(s.id))throw new Error('duplicate '+s.id);ids.add(s.id);
 const v=tokens(s);
 for(const [fg,bg,label] of [...(s.panelMain?[]:[[v['--text'],s.bg,'text/bg']]),[v['--text'],v['--surface'],'text/surface'],[v['--primary-text'],v['--primary-bg'],'primary']])if(contrast(fg,bg)<4.5)console.warn(`contrast ${s.id} ${label} ${contrast(fg,bg).toFixed(2)}`);
 fs.writeFileSync(path.join(out,s.id+'.css'),css(s));
}
for(const f of fs.readdirSync(out))if(f.endsWith('.css')&&!ids.has(f.slice(0,-4)))fs.unlinkSync(path.join(out,f));
replaceBlock('public/themes.js','/* PACK:THEMES */','/* PACK:THEMES-END */',THEMES.map(s=>`    {id:'${s.id}',name:'${esc(s.name)}',note:'${esc(s.note)}',color:'${s.color||s.bg}',shop:true,pack:true},`).join('\n'));
replaceBlock('public/themes.js','/* PACK:FONTS */','/* PACK:FONTS-END */',THEMES.filter(s=>s.gfonts).map(s=>`    '${s.id}':'${s.gfonts}',`).join('\n'));
replaceBlock('public/rewards-model.js','/* PACK:SHOP */','/* PACK:SHOP-END */',THEMES.map(s=>` {id:'theme:${s.id}',kind:'theme',theme:'${s.id}',name:'${esc(s.name)}',price:${s.price},note:'${esc(s.note)}',ref:'${esc(s.ref||s.name)}'},`).join('\n'));
// ---------- painted backdrops ----------
const sceneDir=path.join(root,'public/theme-scenes');
fs.mkdirSync(sceneDir,{recursive:true});
for(const f of fs.readdirSync(sceneDir))if(!SCENES.has(f.replace(/\.glsl$/,'')))fs.unlinkSync(path.join(sceneDir,f));
for(const [id,text] of SCENES)fs.writeFileSync(path.join(sceneDir,id+'.glsl'),text);
fs.writeFileSync(path.join(root,'public/theme-scenes.js'),engine());
// What the Themes tab filters by: a kind for every theme, whether it is dark, and whether it has a moving scene.
{
 const KINDS={
  'Nature':'a-weather b-land e-nature n-new-land:bamboo-grove:cherry-lake cypress-road dandelion-field cherry-blossom flower-show peacock butterfly-wing dewy-web snowflake-macro opal malachite',
  'Sea':'c-sea jellyfish-drift whale-song shipwreck sunken-city sea-cave message-bottle paper-boats sailboat-race sea-glass iceberg-bay swimming-pool',
  'Sky & space':'d-sky red-planet ringed-planet black-hole earthrise nebula-nursery comet-night asteroid-belt space-window starry-swirl balloon-fiesta geocities',
  'Places':'f-places g-rooms o-new-places bowling-alley carnival velvet vegas museum-hall library bathhouse laundromat subway diner record-shop mini-golf station liminal noir ski-lodge ice-rink',
  'Fantasy':'fortune-teller goblin-market apothecary phoenix-feather spellbook rune-stones dragon-hoard fairy-ring thunder-egg gothic-rose sky-galleon wormhole pirate halloween haunted torchlit-dungeon castle-keep cloud-castle floating-isles wizard-tower crystal-palace pirate-cove treasure-cave magic-portal potion-brew dragon-scales gingerbread storybook',
  'Food':'k-food birthday-cake bistro-tiles tea-party mint strawberry-cake pizza-night donut-box popcorn gummy-bears chocolate-box waffle-stack ice-pops ramen-shop',
  'Crafts & materials':'i-materials j-crafts l-crafts love-letters pastel-eggs crayon-box moss-gold pinboard origami-garden raked-sand rosewood skeuo luxe holo p-new-things sticker-book tartan houndstooth argyle windbreaker flash-sheet notebook',
  'Games & tech':'btd6 ultrakill deltarune geometry-dash frickbears-3 xp win95 gameboy wii terminal aqua retro aero vaporwave synthwave cyberpunk bios nes c64 mspaint crt y2k ipod metro material glass neumorph pixel vector-display teletext calculator dot-matrix mainframe particle-collider assembly-line command-deck radar-sweep hologram circuit-board pinball-table claw-machine arcade-hall arcade-carpet mixtape late-night-tape plasma-globe nixie-clock board-game-night tabletop-quest chess-club toxic dracula nord solarized lab contrast platinum'
 };
 // Later kinds win, so a kind can start from a whole scene file and others can claim single themes from it.
 const files=new Map();for(const f of fs.readdirSync(path.join(root,'scripts/theme-pack/scenes')).filter(f=>/^[a-z]-.*\.glsl$/.test(f)))files.set(f.slice(0,-5),[...fs.readFileSync(path.join(root,'scripts/theme-pack/scenes',f),'utf8').matchAll(/^\/\/# ([\w-]+)/gm)].map(m=>m[1]));
 const kind=new Map(),single=new Map();
 for(const [name,words]of Object.entries(KINDS))for(const w of words.split(' ')){const [file]=w.split(':');if(files.has(file))for(const id of files.get(file))kind.set(id,name);else single.set(file,name);}
 for(const [id,name]of single)kind.set(id,name);
 const names=[...Object.keys(KINDS),'Art & design'],source=fs.readFileSync(path.join(root,'public/themes.js'),'utf8');
 const list=[...source.matchAll(/^ *\{id:'([\w-]+)',name:.*?color:'(#[0-9a-f]+)'/gm)].map(m=>[m[1],m[2]]);
 const tags=list.map(([id,color])=>`'${id}':[${names.indexOf(kind.get(id)||'Art & design')},${lum(color)<.2?1:0},${SCENES.has(id)?1:0}]`);
 fs.writeFileSync(path.join(root,'public/theme-tags.js'),`// GENERATED by scripts/theme-pack/build.mjs. Each theme: [kind, dark, moving scene].\nexport const CATEGORIES=${JSON.stringify(names)};\nexport const TAGS={${tags.join(',')}};\n`);
 console.log('tagged',list.length,names.map(n=>n+' '+list.filter(([id])=>(kind.get(id)||'Art & design')===n).length).join(', '));
}
replaceBlock('public/themes.js','/* PACK:SCENES */','/* PACK:SCENES-END */','    '+JSON.stringify([...SCENES.keys()].join(' ')));
console.log('painted',SCENES.size,'scenes');
console.log('built',THEMES.length,'pack themes');
