// The five game-reference themes. Each is named exactly after its game and built from that game's
// own interface: colours, panel shapes, fonts (or the closest free Google Font) and HUD motifs.
// Only original CSS shapes are used: no game art, logos or sprites are copied.
export const H=':is(.page-heading h1,.hub-heading h1,.secret-heading h1,.sd-heading h1)';
export const PANELS=':is(.game-card,.sd-panel,.quest-card,.profile-panel,.profile-stat,.shop-card,.update-entry,.settings-form,.featured)';
export const BUTTONS=':is(.secondary-action,.random,.sd-button,.browse-options button,.filters button,.save-transfer button,.save-dialog-actions button,.play-link)';
const svg=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;

export const REFERENCES=[
 {
  id:'ultrakill',name:'ULTRAKILL',ref:'ULTRAKILL',price:800,
  note:'Blood red on black, white-framed menus and a style meter climbing toward the top rank.',
  bg:'#050000',color:'#c00000',
  page:'radial-gradient(ellipse at 50% -20%,#5a000088,transparent 60%),radial-gradient(ellipse at 110% 110%,#3a000099,transparent 50%),#050000',
  surface:'#0b0b0b',text:'#f4f4f4',muted:'#bdbdbd',accent:'#ff1a1a',accent2:'#ffd23f',onAccent:'#ffffff',
  sidebar:'#000000',sidebarText:'#ffffff',navActive:'#ffffff',navActiveText:'#000000',navMark:'#ff1a1a',
  line:'#ffffff',radius:0,pill:'0px',border:2,primary:'#e00000',primaryText:'#ffffff',primaryShadow:'0 0 0 2px #ffffff,0 0 24px #ff000066',
  dialogHead:'#000000',close:'#e00000',hero:'#120000',
  fonts:{body:'Chakra Petch',display:'Anton',mono:'VT323',weight:400,tracking:'.03em',case:'uppercase',ds:1.12,label:'.2em'},
  gfonts:'family=Anton&family=VT323&family=Chakra+Petch:wght@400;600;700',
  css:`
& ${H}{color:#ff1a1a;font-style:italic;text-shadow:0 3px 0 #6b0000,0 0 22px #ff000055;-webkit-text-stroke:1px #2a0000}
& .eyebrow{font-family:'VT323',monospace;font-size:16px;color:#ffffff;letter-spacing:.18em}
& ${PANELS}{border:2px solid #ffffff;box-shadow:none}
& .game-card:hover,& .game-card:focus-within{border-color:#ff1a1a;box-shadow:0 0 0 2px #ff1a1a,0 0 28px #ff000055;transform:translateY(-3px)}
& ${BUTTONS}{background:#000;color:#fff;border:2px solid #fff;border-radius:0;text-transform:uppercase;letter-spacing:.06em}
& ${BUTTONS}:hover{background:#fff;color:#000}
& .primary{text-transform:uppercase;letter-spacing:.08em;font-family:'Anton',sans-serif;font-weight:400;font-size:1.05em}
& .primary:hover{background:#ffffff;color:#000000}
& .sidebar{border-right:2px solid #ffffff}
& .sidebar nav .nav-active{box-shadow:inset 4px 0 #ff1a1a}
& .topbar{border-bottom:2px solid #ffffff}
& ::selection{background:#ff1a1a;color:#fff}
& body::after{content:'S';position:fixed;right:18px;bottom:18px;z-index:5;pointer-events:none;width:176px;height:78px;padding:4px 12px;background:${svg("<svg xmlns='http://www.w3.org/2000/svg' width='120' height='40'><text x='0' y='17' font-family='Anton,Impact,sans-serif' font-size='17' fill='#ff1a1a' letter-spacing='1'>SUPREME</text><text x='0' y='34' font-family='VT323,monospace' font-size='13' fill='#ffffff'>+ STYLE</text></svg>")} 56px 10px/120px 40px no-repeat,linear-gradient(#ffffff,#ffffff) 12px calc(100% - 9px)/calc(100% - 24px) 4px no-repeat,linear-gradient(#ffffff33,#ffffff33) 12px calc(100% - 9px)/calc(100% - 24px) 4px no-repeat,#000000cc;border:2px solid #fff;color:#ff1a1a;font:400 58px/1 'Anton',Impact,sans-serif;text-shadow:0 3px 0 #6b0000}
& body::after{animation:uk-decay 6s linear infinite}
@keyframes uk-decay{from{background-size:120px 40px,calc(100% - 24px) 4px,calc(100% - 24px) 4px}to{background-size:120px 40px,0 4px,calc(100% - 24px) 4px}}
@media (max-width:900px){& body::after{display:none}}
@media (prefers-reduced-motion:reduce){& body::after{animation:none}}
html[data-motion=reduced][data-theme=ultrakill] body::after{animation:none}`
 },
 {
  id:'deltarune',name:'DELTARUNE',ref:'DELTARUNE',price:800,
  note:'A Dark World battle: purple grids on black, white-bordered text boxes, orange commands and your SOUL.',
  bg:'#000000',color:'#3b1a6b',
  page:'linear-gradient(#2a0e4a66 2px,transparent 2px) 0 0/64px 64px,linear-gradient(90deg,#2a0e4a66 2px,transparent 2px) 0 0/64px 64px,linear-gradient(#14325a55 2px,transparent 2px) 32px 32px/64px 64px,linear-gradient(90deg,#14325a55 2px,transparent 2px) 32px 32px/64px 64px,#000000',
  surface:'#000000',text:'#ffffff',muted:'#c8c8c8',accent:'#ff9e2c',accent2:'#ffff00',onAccent:'#000000',accentText:'#ffa640',
  sidebar:'#000000',sidebarText:'#ffffff',navActive:'#000000',navActiveText:'#ffff00',navMark:'#ff0000',
  line:'#ffffff',radius:0,pill:'0px',border:3,primary:'#000000',primaryText:'#ff9e2c',primaryShadow:'none',chipActive:'#ffff00',
  dialogHead:'#000000',close:'#000000',hero:'#000000',focus:'#ffff00',
  fonts:{body:'DotGothic16',display:'Pixelify Sans',mono:'DotGothic16',weight:600,tracking:'.04em',case:'uppercase',ds:1,label:'.16em'},
  gfonts:'family=DotGothic16&family=Pixelify+Sans:wght@400;600;700',
  css:`
& body{animation:dr-grid 8s linear infinite}
@keyframes dr-grid{to{background-position:64px 64px,64px 64px,96px 96px,96px 96px}}
& ${H}{color:#ffffff;text-shadow:3px 3px 0 #3b1a6b}
& .eyebrow{color:#ffff00}
& ${PANELS}{border:3px solid #ffffff;box-shadow:none;background:#000}
& .game-card:hover,& .game-card:focus-within{border-color:#ffff00;transform:none;box-shadow:none}
& :is(.page-heading,.hub-heading){border:3px solid #fff;padding:18px 22px;background:#000}
& .hub-description::before,& .collection-note::before{content:'* ';color:#fff}
& .primary,& ${BUTTONS}{background:#000;color:#ff9e2c;border:2px solid #ff9e2c;border-radius:0;text-transform:uppercase;letter-spacing:.08em}
& .primary:hover,& ${BUTTONS}:hover{color:#ffff00;border-color:#ffff00;background:#000}
& .sidebar{border-right:3px solid #ffffff}
& .sidebar nav .nav-active{box-shadow:none}
& .sidebar nav .nav-active svg{display:none}
& .sidebar nav .nav-active::before{content:'';flex:none;width:16px;height:15px;background:${svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 11' shape-rendering='crispEdges'><path fill='#f00' d='M1 0h3v1h1v1h2V1h1V0h3v1h1v4h-1v1h-1v1h-1v1h-1v1H8v1H4V9H3V8H2V7H1V6H0V1h1z'/></svg>")} center/contain no-repeat}
& .topbar{border-bottom:3px solid #ffffff}
& body::after{content:'T\\AP';white-space:pre;position:fixed;right:8px;top:50%;z-index:5;pointer-events:none;width:26px;height:190px;margin-top:-95px;padding-top:4px;border:2px solid #fff;background:linear-gradient(#ff9e2c,#ff9e2c) bottom/100% 64% no-repeat,#4a1e00;color:#fff;font:700 13px/1.1 'Pixelify Sans',monospace;text-align:center;text-shadow:1px 1px 0 #000}
@media (max-width:1100px){& body::after{display:none}}
& ::selection{background:#ffff00;color:#000}`
 },
 {
  id:'btd6',name:'Bloons TD 6',ref:'Bloons TD 6',price:700,
  note:'Sunny skies, chunky cartoon buttons, a wooden tower panel and a red bloon floating by.',
  bg:'#3fa9f5',color:'#3fa9f5',
  page:'radial-gradient(ellipse 160px 52px at 14% 18%,#ffffffe6 60%,transparent 62%),radial-gradient(ellipse 120px 40px at 22% 14%,#ffffffe6 60%,transparent 62%),radial-gradient(ellipse 180px 56px at 82% 30%,#ffffffd9 60%,transparent 62%),linear-gradient(180deg,#2e8ff0 0%,#69c4ff 60%,#9fe07a 60%,#5fbf3a 100%)',
  surface:'#e9f6ff',text:'#10243f',muted:'#3a5170',accent:'#5bc236',accent2:'#ffcf3d',onAccent:'#ffffff',
  sidebarBg:'repeating-linear-gradient(180deg,#8a5a2e 0 34px,#7a4e26 34px 36px),#8a5a2e',sidebar:'#7a4e26',sidebarText:'#fff7e6',navActive:'#ffcf3d',navActiveText:'#3a2200',
  line:'#1b4f8a',radius:16,border:3,primary:'#3a961c',primaryText:'#ffffff',primaryShadow:'0 5px 0 #2d7a14',
  btn:'#3d9be9',btnText:'#ffffff',btnShadow:'0 4px 0 #1b4f8a',
  topbar:'linear-gradient(180deg,#1b4f8ae6,#1b4f8ab3)',topbarText:'#ffffff',
  dialogHead:'#1b4f8a',close:'#e53935',hero:'#1b4f8a',tint:'40%',
  fonts:{body:'Fredoka',display:'Luckiest Guy',weight:400,tracking:'.02em',case:'none',ds:1.1,label:'.08em'},
  gfonts:'family=Luckiest+Guy&family=Fredoka:wght@400;500;600;700',
  css:`
& ${H},& .feature-info h2{color:#ffffff;-webkit-text-stroke:2px #10243f;paint-order:stroke fill;text-shadow:0 4px 0 #10243f}
& .eyebrow{color:#ffcf3d;-webkit-text-stroke:1px #10243f;paint-order:stroke fill;font-family:'Luckiest Guy',cursive;letter-spacing:.06em}
& ${PANELS}{border:3px solid #1b4f8a;box-shadow:0 5px 0 #1b4f8a}
& .game-card:hover,& .game-card:focus-within{transform:translateY(-4px) rotate(-.6deg);box-shadow:0 9px 0 #1b4f8a}
& .primary{font-family:'Luckiest Guy',cursive;font-weight:400;letter-spacing:.04em;font-size:1.08em;border:3px solid #1d5c0b;-webkit-text-stroke:1px #1d5c0b;paint-order:stroke fill}
& .primary:active,& ${BUTTONS}:active{transform:translateY(4px);box-shadow:none}
& ${BUTTONS}{border:3px solid #1b4f8a;font-weight:700}
& .sidebar nav a,& .sidebar nav button{font-weight:600}
& .topbar{border-bottom:3px solid #10243f}
& .topbar::after{content:'❤ 150    $ 650';white-space:pre;margin-left:12px;padding:4px 14px;border-radius:999px;background:#00000040;color:#fff;font:400 17px/1 'Luckiest Guy',cursive;letter-spacing:.04em;-webkit-text-stroke:1px #10243f;paint-order:stroke fill}
@media (max-width:900px){& .topbar::after{display:none}}
& body::after{content:'';position:fixed;right:5vw;bottom:10vh;z-index:-1;width:64px;height:150px;pointer-events:none;background:radial-gradient(circle at 34% 26%,#ff8a80 0 8px,transparent 9px),radial-gradient(ellipse 32px 38px at 50% 40px,#e53935 97%,transparent 100%),linear-gradient(#ffffffb0,#ffffffb0) 50% 78px/2px 72px no-repeat;animation:btd-float 7s ease-in-out infinite}
@keyframes btd-float{50%{transform:translate(-14px,-26px) rotate(-4deg)}}
@media (prefers-reduced-motion:reduce){& body::after{animation:none}}`
 },
 {
  id:'geometry-dash',name:'Geometry Dash',ref:'Geometry Dash',price:700,
  note:'A blue tiled backdrop, brown pop-up panels, green buttons, gold outlined text and a block floor.',
  bg:'#1452d6',color:'#1452d6',
  page:'linear-gradient(#ffffff10 2px,transparent 2px) 0 0/90px 90px,linear-gradient(90deg,#ffffff10 2px,transparent 2px) 0 0/90px 90px,radial-gradient(ellipse at 50% 0%,#3d7cff,#0b3cae 70%,#062a80)',
  surface:'#a8592a',surfaceBg:'linear-gradient(180deg,#bf6a33,#9c4f22)',text:'#ffffff',muted:'#ffe6cf',accent:'#43d11a',accent2:'#ffd400',onAccent:'#0b2a00',
  sidebar:'#062a80',sidebarText:'#ffffff',navActive:'#43d11a',navActiveText:'#0b2a00',
  line:'#4a2006',radius:12,border:3,primary:'#2c9e0c',primaryText:'#ffffff',primaryShadow:'0 0 0 3px #0d3a00',
  btn:'#00b4ff',btnText:'#ffffff',topbar:'#062a80e6',topbarText:'#ffffff',
  dialog:'#a8592a',dialogHead:'#8a4318',close:'#ff3b3b',hero:'#062a80',tint:'100%',
  fonts:{body:'Nunito',display:'Lilita One',weight:400,tracking:'.02em',case:'none',ds:1.1,label:'.1em'},
  gfonts:'family=Lilita+One&family=Nunito:wght@600;700;800;900',
  css:`
& ${H},& .feature-info h2{background:linear-gradient(180deg,#fff7a8 0%,#ffd400 45%,#ff8a00 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:2px #3a1a00;paint-order:stroke fill;filter:drop-shadow(0 3px 0 #00000066)}
& .eyebrow{color:#ffffff;-webkit-text-stroke:1px #000;paint-order:stroke fill;font-family:'Lilita One',sans-serif}
& ${PANELS}{border:3px solid #4a2006;box-shadow:inset 0 0 0 3px #d98a4f,0 6px 0 #00000055}
& .game-card:hover,& .game-card:focus-within{transform:scale(1.03);box-shadow:inset 0 0 0 3px #ffd400,0 8px 0 #00000055}
& .primary,& ${BUTTONS}{font-family:'Lilita One',sans-serif;font-weight:400;border:3px solid #0d3a00;-webkit-text-stroke:1px #00000099;paint-order:stroke fill;border-radius:10px}
& ${BUTTONS}{border-color:#003a6b}
& .primary:active,& ${BUTTONS}:active{transform:scale(.94)}
& .brand-icon{background:linear-gradient(#000,#000) 30% 36%/14% 14% no-repeat,linear-gradient(#000,#000) 70% 36%/14% 14% no-repeat,linear-gradient(#000,#000) 50% 72%/52% 10% no-repeat,#ffd400;border:3px solid #000;border-radius:4px;color:transparent}
& .sidebar{border-right:3px solid #000}
& .topbar{border-bottom:3px solid #000}
& body::before{content:'';position:fixed;left:0;right:0;bottom:0;height:62px;z-index:-1;pointer-events:none;border-top:3px solid #ffffff;background:linear-gradient(90deg,#00000033 2px,transparent 2px) 0 0/62px 62px,linear-gradient(180deg,#2c6cff,#0b3cae);box-shadow:0 -6px 24px #4f8cff66}
& .main-shell>footer{padding-bottom:70px}`
 },
 {
  id:'frickbears-3',name:"Five Nights at Frickbear's 3",ref:"Five Nights at Frickbear's 3",price:750,
  note:'Night shift on the cameras: grey 98-style panels, a red title bar, Power and Temperature meters and REC blinking.',
  bg:'#0d0606',color:'#d40000',
  page:'repeating-linear-gradient(105deg,transparent 0 22px,#ffffff0d 22px 23px,transparent 23px 61px),radial-gradient(ellipse at 70% 20%,#5a0a0a88,transparent 55%),radial-gradient(ellipse at 10% 100%,#2a0a3a88,transparent 50%),#0d0606',
  surface:'#c0c0c0',text:'#000000',muted:'#2a2a2a',accent:'#e00000',accent2:'#ffffff',onAccent:'#ffffff',accentText:'#a00000',
  sidebar:'#c0c0c0',sidebarText:'#000000',navActive:'#000080',navActiveText:'#ffffff',
  line:'#808080',radius:0,pill:'0px',border:1,primary:'#c0c0c0',primaryText:'#000000',
  primaryShadow:'inset 1px 1px #fff,inset -1px -1px #0a0a0a,inset 2px 2px #dfdfdf,inset -2px -2px #808080',
  btn:'#c0c0c0',btnText:'#000000',btnShadow:'inset 1px 1px #fff,inset -1px -1px #0a0a0a,inset 2px 2px #dfdfdf,inset -2px -2px #808080',
  topbar:'#c0c0c0',topbarText:'#000000',panelMain:true,dialog:'#c0c0c0',dialogHead:'#e00000',close:'#c0c0c0',hero:'#000000',heading:'#000000',tint:'0%',tintAgainst:'#000',
  fonts:{body:"Tahoma,'Segoe UI',system-ui,sans-serif",display:'Gochi Hand',displayFallback:'hand',weight:400,tracking:'0',case:'none',ds:1.25,label:'.04em'},
  gfonts:'family=Gochi+Hand',
  css:`
& ${H}{color:#ffffff;-webkit-text-stroke:2px #000;paint-order:stroke fill;text-shadow:3px 3px 0 #e00000}
& .eyebrow{font-family:Tahoma,sans-serif;letter-spacing:.06em}
& ${PANELS},& .sidebar,& .topbar{box-shadow:inset 1px 1px #dfdfdf,inset -1px -1px #0a0a0a,inset 2px 2px #ffffff,inset -2px -2px #808080;border-color:transparent}
& .game-card:hover,& .game-card:focus-within{transform:none;outline:2px solid #e00000;outline-offset:2px}
& .card-art::before{content:'';position:absolute;inset:10px;z-index:2;pointer-events:none;background:linear-gradient(#fff,#fff) 0 0/18px 3px,linear-gradient(#fff,#fff) 0 0/3px 18px,linear-gradient(#fff,#fff) 100% 0/18px 3px,linear-gradient(#fff,#fff) 100% 0/3px 18px,linear-gradient(#fff,#fff) 0 100%/18px 3px,linear-gradient(#fff,#fff) 0 100%/3px 18px,linear-gradient(#fff,#fff) 100% 100%/18px 3px,linear-gradient(#fff,#fff) 100% 100%/3px 18px,radial-gradient(circle,#ff0000 6px,transparent 7px) 8px 8px/22px 22px;background-repeat:no-repeat;animation:fb-rec 1.4s steps(1) infinite}
@keyframes fb-rec{50%{background-size:18px 3px,3px 18px,18px 3px,3px 18px,18px 3px,3px 18px,18px 3px,3px 18px,0 0}}
& .main-shell>main::before{content:'Dining Area';display:block;margin:0 0 20px;padding:4px 10px;background:linear-gradient(#e00000,#e00000) 0 0/100% 18px no-repeat,#c0c0c0;padding-top:24px;color:#000;font:13px Tahoma,sans-serif;box-shadow:inset 1px 1px #dfdfdf,inset -1px -1px #0a0a0a,inset 2px 2px #fff,inset -2px -2px #808080}
& .main-shell>footer{background:#c0c0c0;color:#000;padding:8px 14px;box-shadow:inset 1px 1px #dfdfdf,inset -1px -1px #0a0a0a}
& .main-shell>footer::before{content:'Power:';padding-right:118px;background:linear-gradient(90deg,#000 0 3px,transparent 3px 5px) 56px 50%/104px 12px repeat-x,linear-gradient(#fff,#fff) 54px 50%/108px 16px no-repeat;font:13px Tahoma,sans-serif}
& .topbar::after{content:'12:00 AM\\A Night 1';white-space:pre;margin-left:12px;padding:2px 10px;font:12px/1.2 Tahoma,sans-serif;box-shadow:inset 1px 1px #808080,inset -1px -1px #fff;background:#c0c0c0}
& .sidebar nav .nav-active{box-shadow:none}
& ::selection{background:#000080;color:#fff}
@media (prefers-reduced-motion:reduce){& .card-art::before{animation:none}}
html[data-motion=reduced][data-theme=frickbears-3] .card-art::before{animation:none}`
 }
];
