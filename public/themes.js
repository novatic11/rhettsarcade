/* Launcher themes. Loaded in <head> without defer so the saved theme applies before first paint.
   The choice stays on this browser (it is not part of the save password). Games keep their own look.
   The first six themes are free. Shop themes unlock when your profile owns them. */
(()=>{
  if(window.arcadeThemes)return;
  const KEY='rhetts-arcade-theme-v1',OWNED_KEY='rhetts-arcade-owned-themes-v1',DEFAULT='blue';
  const THEMES=[
    {id:'dark',name:'Basic Dark',note:'Neutral charcoal that lets the game art do the talking.',color:'#0d0d10'},
    {id:'blue',name:'Basic Blue',note:'Deep navy with a cool blue glow. The classic arcade look.',color:'#0a1020'},
    {id:'purple',name:'Basic Purple',note:'Midnight violet with soft lavender highlights.',color:'#110c1e'},
    {id:'xp',name:'Windows XP',note:'Luna blue title bars, green Play buttons and rolling hills.',color:'#0a4fd6'},
    {id:'aero',name:'Frutiger Aero',note:'Glossy glass, bright skies and floating bubbles.',color:'#3eb6f2'},
    {id:'retro',name:'Retro',note:'Neon pixels, scanlines and an 80s arcade glow.',color:'#12002a'},
    {id:'liminal',name:'Liminal',note:'Damp carpet, mono-yellow wallpaper and a fluorescent hum. Recorded on tape 07.',color:'#c9b45e',shop:true},
    {id:'win95',name:'Windows 95',note:'A teal desktop, chunky grey bevels and navy title bars. Click Start.',color:'#008080',shop:true},
    {id:'gameboy',name:'Game Boy',note:'Four shades of green on a dot-matrix screen, in a grey plastic shell.',color:'#9bbc0f',shop:true},
    {id:'wii',name:'Wii Menu',note:'Rounded channels, soft grey stripes and that bright cyan glow.',color:'#eef0f2',shop:true},
    {id:'geocities',name:'GeoCities',note:'Starfield wallpaper, Comic Sans and rainbow dividers. Under construction!',color:'#000010',shop:true},
    {id:'skeuo',name:'Skeuomorphism',note:'A wooden shelf, a felt banner, stitched leather and glossy buttons.',color:'#8a5a2b',shop:true},
    {id:'terminal',name:'Terminal',note:'Green phosphor on black, scanlines and a blinking cursor.',color:'#020a04',shop:true},
    {id:'aqua',name:'Aqua',note:'Pinstripes, brushed metal and buttons that look like blue candy.',color:'#e8ecf1',shop:true},
    {id:'vaporwave',name:'Vaporwave',note:'A pink sunset, a neon grid and a marble bust somewhere nearby.',color:'#2a0a4a',shop:true},
    {id:'notebook',name:'Notebook',note:'Ruled paper, a red margin, blue pen and a sticky note or two.',color:'#fbfaf3',shop:true},
    {id:'blueprint',name:'Blueprint',note:'White linework on a blue grid. Every card drawn to scale.',color:'#1a4a8a',shop:true},
    {id:'newspaper',name:'Newspaper',note:'Bold headlines, thin column rules and ink on newsprint.',color:'#f3efe4',shop:true}
  ];
  const FONTS={
    blue:'family=Bricolage+Grotesque:opsz,wght@12..96,500..800',
    dark:'family=Bricolage+Grotesque:opsz,wght@12..96,500..800',
    purple:'family=Bricolage+Grotesque:opsz,wght@12..96,500..800',
    retro:'family=Press+Start+2P&family=VT323',
    liminal:'family=VT323&family=Courier+Prime:wght@400;700',
    gameboy:'family=Press+Start+2P&family=Pixelify+Sans:wght@400;600;700',
    wii:'family=M+PLUS+Rounded+1c:wght@400;500;700;800',
    geocities:'family=Comic+Neue:wght@400;700',
    terminal:'family=VT323&family=IBM+Plex+Mono:wght@400;600',
    vaporwave:'family=Audiowide&family=Space+Grotesk:wght@400;500;700',
    notebook:'family=Patrick+Hand&family=Caveat:wght@600;700',
    blueprint:'family=Architects+Daughter&family=Space+Mono:wght@400;700',
    newspaper:'family=Playfair+Display:wght@700;900&family=Libre+Baskerville:wght@400;700&family=UnifrakturMaguntia'
  };
  let owned=new Set();
  try{const list=JSON.parse(localStorage.getItem(OWNED_KEY)||'[]');if(Array.isArray(list))owned=new Set(list.filter(id=>typeof id==='string'));}catch{}
  const byId=id=>THEMES.find(theme=>theme.id===id);
  const unlocked=id=>{const theme=byId(id);return !!theme&&(!theme.shop||owned.has(id));};
  const valid=id=>unlocked(id)?id:DEFAULT;
  let chosen=DEFAULT,previewing=null;
  try{chosen=valid(localStorage.getItem(KEY));}catch{}

  function loadFonts(id){
    // Web fonts are optional: every theme falls back to system fonts if they are blocked.
    if(!FONTS[id]||document.getElementById('arcade-fonts-'+id))return;
    const link=document.createElement('link');
    link.id='arcade-fonts-'+id;link.rel='stylesheet';
    link.href='https://fonts.googleapis.com/css2?'+FONTS[id]+'&display=swap';
    document.head.append(link);
  }
  function paint(id){
    const root=document.documentElement;
    root.dataset.theme=id;
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta)meta.content=byId(id).color;
    loadFonts(id);
    window.dispatchEvent(new CustomEvent('arcade-theme-changed',{detail:id}));
  }
  function apply(id){chosen=valid(id);previewing=null;paint(chosen);}
  function set(id){
    if(!unlocked(id))return false;
    apply(id);
    try{localStorage.setItem(KEY,chosen);return true;}catch{return false;}
  }
  /** Shows any theme until endPreview(), without saving it. Used by the Shop. */
  function preview(id){if(!byId(id))return;previewing=id;paint(id);}
  function endPreview(){if(previewing===null)return;previewing=null;paint(chosen);}
  /** Called with the profile's shop themes. null means signed out: shop themes lock again. */
  function setOwned(ids){
    owned=new Set((ids||[]).filter(id=>byId(id)?.shop));
    try{if(ids)localStorage.setItem(OWNED_KEY,JSON.stringify([...owned]));else localStorage.removeItem(OWNED_KEY);}catch{}
    if(!unlocked(chosen)){chosen=DEFAULT;try{localStorage.setItem(KEY,DEFAULT);}catch{}if(previewing===null)paint(chosen);}
    window.dispatchEvent(new Event('arcade-themes-owned'));
  }
  window.arcadeThemes={KEY,DEFAULT,
    list:()=>THEMES.map(theme=>({...theme,unlocked:unlocked(theme.id)})),
    get:()=>chosen,previewing:()=>previewing,set,preview,endPreview,setOwned,unlocked};
  window.addEventListener('storage',event=>{
    if(event.key===OWNED_KEY){try{owned=new Set(JSON.parse(event.newValue||'[]'));}catch{owned=new Set();}window.dispatchEvent(new Event('arcade-themes-owned'));}
    if(event.key===KEY||event.key===OWNED_KEY)apply(event.key===KEY?event.newValue:chosen);
  });
  apply(chosen);

  // Profile tab NEW badge: shown to people who were here before profiles existed, until they open it.
  try{
    const NEW_KEY='rhetts-arcade-profile-new-v1';let state=localStorage.getItem(NEW_KEY);
    if(state===null){
      const returning=['rhetts-arcade-visitor','rhetts-arcade','rhetts-arcade-stats-v1',KEY,'rhetts-arcade-quests-v1','arcade-save-link-v1'].some(key=>localStorage.getItem(key)!==null);
      state=returning?'show':'seen';localStorage.setItem(NEW_KEY,state);
    }
    if(state==='show'&&!/[?&]view=profile\b/.test(location.search))document.documentElement.dataset.profileNew='';
    else if(state==='show')localStorage.setItem(NEW_KEY,'seen');
  }catch{}
})();

// Apply the performance profile before first paint (hub.js keeps it current afterwards).
(()=>{try{const s=JSON.parse(localStorage.getItem('rhetts-arcade-settings-v1')||'null'),n=navigator;if(s?.profile==='chromebook'||s?.profile!=='standard'&&(n.connection?.saveData||n.deviceMemory>0&&n.deviceMemory<=4||n.hardwareConcurrency>0&&n.hardwareConcurrency<=2))document.documentElement.dataset.profile='chromebook';}catch{}})();
