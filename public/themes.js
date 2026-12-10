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
    {id:'newspaper',name:'Newspaper',note:'Bold headlines, thin column rules and ink on newsprint.',color:'#f3efe4',shop:true},
    /* PACK:THEMES */
    {id:'ultrakill',name:'ULTRAKILL',note:'Blood red on black, white-framed menus and a style meter climbing toward the top rank.',color:'#c00000',shop:true,pack:true},
    {id:'deltarune',name:'DELTARUNE',note:'A Dark World battle: purple grids on black, white-bordered text boxes, orange commands and your SOUL.',color:'#3b1a6b',shop:true,pack:true},
    {id:'btd6',name:'Bloons TD 6',note:'Sunny skies, chunky cartoon buttons, a wooden tower panel and a red bloon floating by.',color:'#3fa9f5',shop:true,pack:true},
    {id:'geometry-dash',name:'Geometry Dash',note:'A blue tiled backdrop, brown pop-up panels, green buttons, gold outlined text and a block floor.',color:'#1452d6',shop:true,pack:true},
    {id:'frickbears-3',name:'Five Nights at Frickbear\'s 3',note:'Night shift on the cameras: grey 98-style panels, a red title bar, Power and Temperature meters and REC blinking.',color:'#d40000',shop:true,pack:true},
    {id:'forest',name:'Forest',note:'Moss, bark and pine needles under a canopy of tall trees.',color:'#0f1f15',shop:true,pack:true},
    {id:'ocean',name:'Deep Ocean',note:'Sunbeams fade into the deep blue as bubbles drift up past the kelp.',color:'#03203a',shop:true,pack:true},
    {id:'desert',name:'Desert Dunes',note:'Warm sand, a blazing sun and long shadows across the dunes.',color:'#f3d9a6',shop:true,pack:true},
    {id:'arctic',name:'Arctic',note:'Icy blues, fresh snow and the hush of a polar morning.',color:'#eaf4fb',shop:true,pack:true},
    {id:'volcano',name:'Volcano',note:'Black basalt cracked open by rivers of glowing lava.',color:'#120706',shop:true,pack:true},
    {id:'sakura',name:'Sakura',note:'Soft pink petals drifting over a spring garden.',color:'#fff1f4',shop:true,pack:true},
    {id:'autumn',name:'Autumn Leaves',note:'Maple reds, pumpkin oranges and a cosy flannel feel.',color:'#2a1610',shop:true,pack:true},
    {id:'coral',name:'Coral Reef',note:'Turquoise water, bright coral and fish in every colour.',color:'#0bb3c4',shop:true,pack:true},
    {id:'aurora',name:'Aurora',note:'Green and violet curtains of light rippling across a polar night.',color:'#050b18',shop:true,pack:true},
    {id:'jungle',name:'Jungle',note:'Dense leaves, hanging vines and a parrot calling somewhere above.',color:'#0d2a14',shop:true,pack:true},
    {id:'storm',name:'Thunderstorm',note:'Heavy clouds, sheets of rain and the odd flash of lightning.',color:'#1b2330',shop:true,pack:true},
    {id:'lavender',name:'Lavender Fields',note:'Rows of lavender under a warm, hazy evening sky.',color:'#efe7fb',shop:true,pack:true},
    {id:'crystal',name:'Crystal Cave',note:'Glittering amethyst and quartz deep underground.',color:'#140a24',shop:true,pack:true},
    {id:'bubblegum',name:'Bubblegum',note:'Sweet pink everything, blown into one big shiny bubble.',color:'#ffd1e8',shop:true,pack:true},
    {id:'mint',name:'Mint Chocolate',note:'Cool mint green with chunks of dark chocolate.',color:'#2b1c14',shop:true,pack:true},
    {id:'coffee',name:'Coffee House',note:'Espresso browns, steamed milk and a chalkboard menu.',color:'#2a1b14',shop:true,pack:true},
    {id:'lemonade',name:'Lemonade',note:'Fresh-squeezed yellow, striped awnings and ice clinking in the glass.',color:'#fff7c2',shop:true,pack:true},
    {id:'watermelon',name:'Watermelon',note:'Juicy red, a green rind and black seeds dotted about.',color:'#ff5f6d',shop:true,pack:true},
    {id:'matcha',name:'Matcha',note:'Whisked green tea, bamboo mats and calm, quiet space.',color:'#e6ecd9',shop:true,pack:true},
    {id:'candy',name:'Candy Shop',note:'Swirly lollipops, gumdrops and jars of jellybeans.',color:'#fff0fb',shop:true,pack:true},
    {id:'marble',name:'Marble',note:'Veined white stone, brass trim and gallery quiet.',color:'#f2f0ec',shop:true,pack:true},
    {id:'brutalism',name:'Brutalism',note:'Raw concrete grey, hard black borders and zero decoration.',color:'#d6d6d2',shop:true,pack:true},
    {id:'carbon',name:'Carbon Fiber',note:'Woven carbon, brushed aluminium and a red-line accent.',color:'#141414',shop:true,pack:true},
    {id:'velvet',name:'Velvet Lounge',note:'Deep red velvet, low lamps and a piano in the corner.',color:'#2a0710',shop:true,pack:true},
    {id:'luxe',name:'Gold Luxe',note:'Matte black, gold foil and a little too much sparkle.',color:'#0b0b0b',shop:true,pack:true},
    {id:'chrome',name:'Chrome',note:'Liquid metal, mirror shine and a bright blue reflection.',color:'#c9d2dc',shop:true,pack:true},
    {id:'denim',name:'Denim',note:'Indigo twill, orange stitching and copper rivets.',color:'#24406b',shop:true,pack:true},
    {id:'cardboard',name:'Cardboard',note:'Brown kraft board, packing tape and marker scribbles.',color:'#c79a63',shop:true,pack:true},
    {id:'holo',name:'Holographic',note:'Shifting rainbow foil that changes as you move.',color:'#e8e4f6',shop:true,pack:true},
    {id:'cyberpunk',name:'Cyberpunk',note:'Hot yellow and cyan glitch text over a rain-slick city.',color:'#0a0a12',shop:true,pack:true},
    {id:'synthwave',name:'Synthwave',note:'A chrome sunset, palm trees and a grid racing to the horizon.',color:'#1a0533',shop:true,pack:true},
    {id:'platinum',name:'Mac OS 9',note:'Platinum grey windows, pinstriped title bars and a happy little computer.',color:'#6b7fa8',shop:true,pack:true},
    {id:'bios',name:'BIOS Setup',note:'Grey on blue, highlight bars and keyboard hints along the bottom.',color:'#0000aa',shop:true,pack:true},
    {id:'nes',name:'NES',note:'Grey plastic, a red stripe and blocky 8-bit text.',color:'#2b2b2b',shop:true,pack:true},
    {id:'c64',name:'Commodore 64',note:'Light blue text on a blue screen. READY.',color:'#40318d',shop:true,pack:true},
    {id:'mspaint',name:'MS Paint',note:'A white canvas, a colour palette strip and wobbly mouse-drawn lines.',color:'#c0c0c0',shop:true,pack:true},
    {id:'crt',name:'CRT Television',note:'Curved glass, scanlines, a faint glow and a little colour fringing.',color:'#050805',shop:true,pack:true},
    {id:'y2k',name:'Y2K',note:'Translucent plastic, bubble type and a lot of iridescent blue.',color:'#bfe3ff',shop:true,pack:true},
    {id:'material',name:'Material',note:'Flat paper sheets, bold colour and a floating action button.',color:'#f5f5f5',shop:true,pack:true},
    {id:'neumorph',name:'Neumorphism',note:'Everything pressed gently out of the same soft grey clay.',color:'#e3e8ef',shop:true,pack:true},
    {id:'glass',name:'Glassmorphism',note:'Frosted panes floating over soft blurred colour.',color:'#1e1b4b',shop:true,pack:true},
    {id:'metro',name:'Metro',note:'Flat live tiles in bold colours and big thin type.',color:'#1d1d1d',shop:true,pack:true},
    {id:'ipod',name:'iPod',note:'Brushed white plastic, a click wheel and a tiny blue-lit screen.',color:'#e9ecef',shop:true,pack:true},
    {id:'steampunk',name:'Steampunk',note:'Brass gears, riveted copper and a hiss of steam.',color:'#2a1d12',shop:true,pack:true},
    {id:'atompunk',name:'Atomic Age',note:'Boomerang shapes, starbursts and space-age optimism.',color:'#f4ecd8',shop:true,pack:true},
    {id:'space',name:'Deep Space',note:'Distant galaxies, a sea of stars and a slow drifting nebula.',color:'#03030c',shop:true,pack:true},
    {id:'station',name:'Space Station',note:'Clean white modules, warning stripes and mission-control readouts.',color:'#e8ecf0',shop:true,pack:true},
    {id:'artdeco',name:'Art Deco',note:'Gold fans, stepped geometry and the glamour of the Jazz Age.',color:'#0e1a1a',shop:true,pack:true},
    {id:'bauhaus',name:'Bauhaus',note:'Primary red, yellow and blue in circles, squares and triangles.',color:'#f1ead8',shop:true,pack:true},
    {id:'popart',name:'Pop Art',note:'Halftone dots, primary colours and KAPOW speech bubbles.',color:'#ffe600',shop:true,pack:true},
    {id:'memphis',name:'Memphis',note:'Squiggles, confetti and clashing pastels straight out of the 80s.',color:'#fff7ec',shop:true,pack:true},
    {id:'ukiyoe',name:'Ukiyo-e',note:'Indigo waves, washi paper and red seal stamps.',color:'#efe4cc',shop:true,pack:true},
    {id:'pixel',name:'Pixel Art',note:'Hard pixel edges, a sky-blue backdrop and chunky drop shadows.',color:'#5c94fc',shop:true,pack:true},
    {id:'watercolor',name:'Watercolor',note:'Soft washes bleeding into textured paper.',color:'#fbf8f2',shop:true,pack:true},
    {id:'chalkboard',name:'Chalkboard',note:'Dusty green slate, chalk scribbles and a wooden ledge.',color:'#2f4a3a',shop:true,pack:true},
    {id:'comic',name:'Comic Book',note:'Ink outlines, Ben-Day dots and panels that burst off the page.',color:'#fdf3d0',shop:true,pack:true},
    {id:'noir',name:'Film Noir',note:'Black and white, venetian-blind shadows and a cigarette-smoke haze.',color:'#0e0e0e',shop:true,pack:true},
    {id:'sepia',name:'Sepia',note:'Faded brown tones, worn edges and a scratchy vintage feel.',color:'#e8d9bc',shop:true,pack:true},
    {id:'swiss',name:'Swiss Style',note:'A strict grid, Helvetica-style type and one loud red.',color:'#ffffff',shop:true,pack:true},
    {id:'riso',name:'Risograph',note:'Fluoro pink and blue ink, slightly off-register, on cream paper.',color:'#f6f0e4',shop:true,pack:true},
    {id:'library',name:'Old Library',note:'Leather spines, mahogany shelves and lamplight on paper.',color:'#2a1a12',shop:true,pack:true},
    {id:'vegas',name:'Vegas Night',note:'Marquee bulbs, red felt and a jackpot glow.',color:'#0b0612',shop:true,pack:true},
    {id:'diner',name:'50s Diner',note:'Checkerboard floors, chrome trim, red vinyl booths and a jukebox.',color:'#ffffff',shop:true,pack:true},
    {id:'subway',name:'Subway',note:'Tiled walls, coloured line maps and the next train arriving.',color:'#f0f0ea',shop:true,pack:true},
    {id:'lab',name:'Laboratory',note:'Clean white benches, test tubes and a bubbling green experiment.',color:'#f2f7f5',shop:true,pack:true},
    {id:'haunted',name:'Haunted House',note:'Creaky floorboards, flickering candles and something in the attic.',color:'#0d0a14',shop:true,pack:true},
    {id:'winter',name:'Winter Holidays',note:'Pine green, cranberry red, fairy lights and fresh snow.',color:'#0f2a22',shop:true,pack:true},
    {id:'halloween',name:'Halloween',note:'Pumpkin orange, witchy purple and a full moon.',color:'#160b1f',shop:true,pack:true},
    {id:'summer',name:'Summer Pool',note:'Rippling turquoise water, pool tiles and a beach towel stripe.',color:'#5ed3e8',shop:true,pack:true},
    {id:'contrast',name:'High Contrast',note:'Pure black, pure white and bright yellow. Nothing hard to read.',color:'#000000',shop:true,pack:true},
    {id:'solarized',name:'Solarized',note:'A coder’s favourite: warm base tones with precise accent colours.',color:'#002b36',shop:true,pack:true},
    {id:'dracula',name:'Dracula',note:'Dark purple-grey with pink, green and cyan highlights.',color:'#282a36',shop:true,pack:true},
    {id:'nord',name:'Nord',note:'Arctic, north-bluish calm with frosty accents.',color:'#2e3440',shop:true,pack:true},
    {id:'sunset',name:'Sunset',note:'Orange fading to pink fading to violet as the sun goes down.',color:'#3a1544',shop:true,pack:true},
    {id:'toxic',name:'Toxic',note:'Radioactive green on black with hazard-stripe borders.',color:'#0a0f05',shop:true,pack:true},
    {id:'pirate',name:'Pirate Map',note:'Parchment, a compass rose, dotted paths and X marks the spot.',color:'#d9c08a',shop:true,pack:true},
    {id:'cottage',name:'Cottagecore',note:'Gingham, wildflowers, fresh bread and a slow afternoon.',color:'#f7f1e3',shop:true,pack:true},
/* PACK:THEMES-END */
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
    newspaper:'family=Playfair+Display:wght@700;900&family=Libre+Baskerville:wght@400;700&family=UnifrakturMaguntia',
    /* PACK:FONTS */
    'ultrakill':'family=Anton&family=VT323&family=Chakra+Petch:wght@400;600;700',
    'deltarune':'family=DotGothic16&family=Pixelify+Sans:wght@400;600;700',
    'btd6':'family=Luckiest+Guy&family=Fredoka:wght@400;500;600;700',
    'geometry-dash':'family=Lilita+One&family=Nunito:wght@600;700;800;900',
    'frickbears-3':'family=Gochi+Hand',
    'forest':'family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Nunito:wght@400;600;700',
    'ocean':'family=Outfit:wght@400;600;700;800',
    'desert':'family=Rye&family=Work+Sans:wght@400;600;700',
    'arctic':'family=Quicksand:wght@500;600;700',
    'volcano':'family=Bebas+Neue&family=Barlow:wght@400;600;700',
    'sakura':'family=Zen+Maru+Gothic:wght@500;700',
    'autumn':'family=Lora:wght@400;600;700',
    'coral':'family=Baloo+2:wght@500;700;800',
    'aurora':'family=Manrope:wght@400;600;800',
    'jungle':'family=Bangers&family=Nunito:wght@400;700',
    'storm':'family=Inter:wght@400;600;800',
    'lavender':'family=Playfair+Display:wght@600;700&family=Karla:wght@400;600;700',
    'crystal':'family=Exo+2:wght@400;600;800',
    'bubblegum':'family=Fredoka:wght@400;600;700',
    'mint':'family=Poppins:wght@400;600;700',
    'coffee':'family=DM+Serif+Display&family=Libre+Franklin:wght@400;600;700',
    'lemonade':'family=Pacifico&family=Nunito:wght@400;700;800',
    'watermelon':'family=Rubik:wght@400;600;800',
    'matcha':'family=Shippori+Mincho:wght@600;700&family=Noto+Sans+JP:wght@400;500;700',
    'candy':'family=Chewy&family=Fredoka:wght@400;600',
    'marble':'family=Cormorant+Garamond:wght@500;600;700&family=Jost:wght@400;500;600',
    'brutalism':'family=Archivo+Black&family=Space+Mono:wght@400;700',
    'carbon':'family=Titillium+Web:wght@400;600;700',
    'velvet':'family=Playfair+Display:ital,wght@1,700&family=Lato:wght@400;700',
    'luxe':'family=Cinzel:wght@600;700&family=Montserrat:wght@400;500;600',
    'chrome':'family=Michroma&family=Sora:wght@400;600;700',
    'denim':'family=Work+Sans:wght@400;600;700',
    'cardboard':'family=Permanent+Marker&family=Patrick+Hand',
    'holo':'family=Space+Grotesk:wght@400;600;700',
    'cyberpunk':'family=Orbitron:wght@700;800&family=Rajdhani:wght@500;600;700',
    'synthwave':'family=Monoton&family=Exo+2:wght@400;600;700',
    'bios':'family=VT323&family=IBM+Plex+Mono:wght@400;600',
    'nes':'family=Press+Start+2P&family=Pixelify+Sans:wght@400;600',
    'c64':'family=Press+Start+2P&family=VT323',
    'mspaint':'family=Comic+Neue:wght@700',
    'crt':'family=VT323&family=Share+Tech+Mono',
    'y2k':'family=Audiowide&family=Varela+Round',
    'material':'family=Roboto:wght@400;500;700',
    'neumorph':'family=Nunito:wght@400;700;800',
    'glass':'family=Plus+Jakarta+Sans:wght@400;600;800',
    'steampunk':'family=Cinzel+Decorative:wght@700&family=IM+Fell+English',
    'atompunk':'family=Righteous&family=Josefin+Sans:wght@400;600;700',
    'space':'family=Orbitron:wght@600;700&family=Exo+2:wght@400;600',
    'station':'family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;600',
    'artdeco':'family=Poiret+One&family=Josefin+Sans:wght@400;600',
    'bauhaus':'family=Jost:wght@400;600;700',
    'popart':'family=Bangers&family=Comic+Neue:wght@400;700',
    'memphis':'family=Rubik+Mono+One&family=Poppins:wght@400;600',
    'ukiyoe':'family=Shippori+Mincho:wght@700&family=Noto+Serif+JP:wght@400;600',
    'pixel':'family=Press+Start+2P&family=Pixelify+Sans:wght@400;600',
    'watercolor':'family=Caveat:wght@700&family=Nunito:wght@400;600',
    'chalkboard':'family=Cabin+Sketch:wght@700&family=Patrick+Hand',
    'comic':'family=Bangers&family=Comic+Neue:wght@400;700',
    'noir':'family=Playfair+Display:wght@900&family=Special+Elite',
    'sepia':'family=Abril+Fatface&family=Libre+Baskerville:wght@400;700',
    'swiss':'family=Inter:wght@400;600;800',
    'riso':'family=Syne:wght@700;800&family=Space+Grotesk:wght@400;600',
    'library':'family=EB+Garamond:wght@400;600;700',
    'vegas':'family=Bungee+Shade&family=Barlow:wght@400;600;700',
    'diner':'family=Lobster&family=Nunito:wght@400;700',
    'subway':'family=Inter:wght@400;700;800',
    'lab':'family=IBM+Plex+Mono:wght@600&family=IBM+Plex+Sans:wght@400;600',
    'haunted':'family=Creepster&family=Crimson+Text:wght@400;600',
    'winter':'family=Mountains+of+Christmas:wght@700&family=Mulish:wght@400;700',
    'halloween':'family=Butcherman&family=Nunito:wght@400;700',
    'summer':'family=Baloo+2:wght@500;800',
    'contrast':'family=Atkinson+Hyperlegible:wght@400;700',
    'solarized':'family=Fira+Code:wght@500;600&family=Fira+Sans:wght@400;600',
    'dracula':'family=JetBrains+Mono:wght@600;700&family=Inter:wght@400;600',
    'nord':'family=Inter:wght@400;600;700',
    'sunset':'family=Outfit:wght@400;600;800',
    'toxic':'family=Black+Ops+One&family=Chakra+Petch:wght@400;600',
    'pirate':'family=Pirata+One&family=IM+Fell+English',
    'cottage':'family=Amatic+SC:wght@700&family=Lora:wght@400;600',
/* PACK:FONTS-END */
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
  // Pack themes keep their styles in /themes/<id>.css, loaded only when a theme is shown or previewed.
  function ensure(id){
    if(!byId(id)?.pack||document.getElementById('arcade-theme-css-'+id))return;
    const link=document.createElement('link');
    link.id='arcade-theme-css-'+id;link.rel='stylesheet';link.href='/themes/'+id+'.css';link.setAttribute('blocking','render');
    document.head.append(link);loadFonts(id);
  }
  function paint(id){
    ensure(id);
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
    get:()=>chosen,previewing:()=>previewing,set,preview,endPreview,setOwned,unlocked,ensure};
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
