// 100 painted themes (December 2026). Each has its own scene in scenes/n-new-land, o-new-places and
// p-new-things, so a spec here is only its words, colours and fonts.
import {F} from './original.mjs';
// id | name | price | inspired by | note | bg surface text accent accent2 sidebar | radius | body font | display font
const ROWS=`
bamboo-grove|Bamboo Grove|350|a bamboo forest|Tall green stems, leaves turning in the light and one narrow path between them.|#dcefc4 #fbfff2 #1a2c14 #3a7a24 #8ab03a #1f3a18|8|Karla|Shippori Mincho
tulip-fields|Tulip Fields|350|tulip fields in spring|Ribbons of red, yellow and pink tulips running to a turning windmill.|#e2f0fa #ffffff #23202e #d02a48 #e0a010 #7a2350|14|Nunito|Fredoka
wisteria-walk|Wisteria Walk|400|a wisteria tunnel|Long violet flowers hang over a petal-covered path.|#e6dcf4 #fdfaff #2a1c40 #6a3ab8 #5a8a48 #37225c|18|Quicksand|Cormorant Garamond
snowy-village|Snowy Village|400|a mountain village in winter|Lamps glow in every window while snow settles on the roofs.|#131d42 #1f2d5c #eef3ff #ffb648 #9ab8ff #0d1430|12|Nunito|Bitter
alpine-lake|Alpine Lake|400|a still mountain lake|Snowy peaks and pine trees mirrored in cold clear water, with one red canoe.|#d4e6f4 #fafdff #152a38 #1c6a80 #c2522c #14343e|8|Karla|Vollkorn
iceberg-bay|Iceberg Bay|400|a polar bay|Blue ice towers drift past under a pink polar sky.|#cfe4f2 #f8fdff #12303f #126e9a #d0688a #0f3c56|6|Barlow|Exo 2
oasis|Desert Oasis|350|a desert oasis|Palms lean over a cool pool while the dunes glow at sunset.|#f8dcae #fffaf0 #3a200e #a8501a #167a80 #5c2c14|10|Cabin|Philosopher
birch-wood|Birch Wood|350|a birch wood in autumn|White trunks, gold leaves and a floor of copper.|#fbeabc #fffdf4 #2c1f12 #9a5a0a #c03a1c #38281a|6|Lato|Domine
poppy-field|Poppy Field|350|a field of poppies|Thousands of red poppies nodding in the grass under a summer sky.|#d9ecf6 #ffffff #1f2a1c #c41f1a #4a8a30 #2a4a20|12|Nunito|Playfair Display
foggy-pier|Foggy Pier|300|a pier in the fog|Old boards lead to one warm lamp, and the sea is somewhere below.|#d3dad9 #f8faf9 #202a2e #44616c #a8742a #2a363b|2|Work Sans|Spectral
vineyard|Evening Vineyard|350|a hillside vineyard|Rows of vines, ripe grapes and a stone farmhouse in the last sun.|#f6dfb6 #fffaf0 #2e1a26 #6e2a6e #7a8420 #3c1838|8|Lato|Libre Baskerville
floating-isles|Floating Isles|450|islands in the sky|Grassy islands hang in the clouds with waterfalls pouring off their edges.|#cfe5fa #ffffff #1a2c44 #2060b4 #4a9a30 #1c3f70|16|Nunito|Baloo 2
lava-lake|Lava Lake|400|a lake of lava|Black crust cracks open over glowing rock and sparks climb the cave.|#170809 #2a1112 #ffe8dc #ff6a1c #ffc440 #0e0405|4|Barlow|Oxanium
ice-cave|Ice Cave|400|a glacier cave|Blue ice walls glow from within, with sparkles in the cold air.|#0a3454 #104a72 #ecfaff #7ae4ff #d8f8ff #06223a|10|Karla|Exo 2
stone-circle|Stone Circle|400|an ancient stone circle|Mossy standing stones at sunrise with light pouring between them.|#2e2a48 #3c3658 #f8eedc #ffb45a #b09ae0 #1f1c36|4|Alegreya|Cinzel
autumn-bridge|Autumn Bridge|350|an old stone bridge|A mossy arch over dark water with orange leaves drifting down.|#f6dcae #fffaf0 #331c0c #b0480e #6a7a24 #472110|8|Lato|Vollkorn
river-delta|River Delta|350|a river delta from above|Turquoise channels branch through green land while clouds slide by below you.|#cfe2c4 #fafff6 #17301f #1a6e80 #a87820 #18402f|14|Work Sans|Space Grotesk
baobab-dusk|Baobab Dusk|350|baobab trees at dusk|Huge old trees stand black against a burning sky as birds head home.|#40142a #581e34 #ffeadb #ffa040 #ff6a5a #280b1b|8|Cabin|Yeseva One
wheat-storm|Storm Over Wheat|400|a storm crossing a wheat field|Gold wheat bends under black clouds and lightning walks the horizon.|#252e38 #34404c #f8f0dc #f0bc48 #9ab8cc #171e26|4|Barlow|Zilla Slab
cherry-lake|Cherry Lake|400|cherry trees by a lake|Pink blossom leans over quiet water with snowy mountains behind.|#e4dcf0 #fffaff #34203a #b43468 #4a62a8 #4a2446|18|Quicksand|Lora
cypress-road|Cypress Road|350|a road through golden hills|A pale road winds up past dark cypresses and combed fields.|#f6e4bc #fffbf0 #2c2814 #7a6214 #b0502c #2f3a1c|6|Lato|Cardo
dandelion-field|Dandelion Clocks|300|dandelions gone to seed|Fluffy seed heads let go one by one and float across the meadow.|#daf0c8 #fdfff8 #1f3018 #4a7a18 #d09a00 #2f5020|20|Nunito|Comfortaa
red-planet|Red Planet Base|400|a base on a red planet|Two white domes, one blinking beacon and a dust storm on the way.|#331610 #4a221a #ffe8da #ff8a50 #9ad0dc #200c08|6|Barlow|Chakra Petch
ringed-planet|Ringed Planet|450|a ringed gas giant|Bands of cream and amber, bright icy rings and a few small moons.|#0c0c1e #181832 #f6eedf #f0b868 #a09ae8 #07070f|12|Outfit|Oxanium
black-hole|Event Horizon|500|a black hole|Glowing gas spirals into the dark and starlight bends around the edge.|#07060f #15121f #f8ece0 #ff9238 #a07aff #030308|8|Space Grotesk|Orbitron
earthrise|Earthrise|450|the view from the Moon|A small blue world hangs above grey dust and endless black.|#08090f #181b24 #f0f3f8 #62b0ff #b8bcc6 #040508|6|Work Sans|Exo 2
nebula-nursery|Star Nursery|450|a nebula where stars are born|Dark towers of dust with new stars switching on inside them.|#17122e #251e44 #fdf0f4 #ff9a88 #6ad8ec #0d0a1c|16|Outfit|Urbanist
comet-night|Comet Night|400|a comet over the hills|A bright head, two long tails and a sky full of stars above the pines.|#0a1430 #142148 #edf4ff #8ac8ff #f8d890 #060c20|10|Karla|Josefin Sans
asteroid-belt|Asteroid Belt|400|an asteroid belt|Cratered rocks tumble past in the light of a small far sun.|#100f1a #1f1c2a #f4ece2 #e0a868 #8aa0d0 #08070e|4|Barlow|Rajdhani
space-window|Orbit Window|450|a window on a space station|Three thick windows, a wall of tiny lights and a planet turning below.|#1a2230 #263142 #eef5fc #5ac8f4 #f4b04a #10161f|14|Titillium Web|Oxanium
jellyfish-drift|Jellyfish Drift|450|jellyfish in the deep|Glowing bells pulse upward through dark water, trailing long threads.|#081442 #10225c #edf4ff #ff8ad0 #6ae0ff #050c2c|24|Quicksand|Comfortaa
whale-song|Whale Song|450|whales in the open sea|A blue whale and her calf glide through slow beams of light.|#062246 #0c3260 #ebf8ff #72d0f0 #f4d090 #04162f|18|Karla|Josefin Sans
shipwreck|Shipwreck|400|a sunken ship|A broken hull on the seabed, torn sails and a school of fish.|#062e32 #0c4146 #e8fbf4 #6adcc0 #e8b45a #041e21|6|Cabin|Pirata One
sunken-city|Sunken City|450|a lost city under the sea|Columns, arches and a temple with orange fish swimming through.|#083a5c #0f4d76 #ecfbff #70e0e0 #ffa868 #05263e|4|Lato|Cinzel
sea-cave|Sea Cave|400|a cave by the sea|Turquoise light dances on the rock and the sun waits outside.|#1f1812 #33271d #fcf4e8 #50dccc #f0b46c #120d09|12|Karla|Vollkorn
message-bottle|Message in a Bottle|350|a bottle on the beach|A corked letter in the sand, a starfish, and the tide coming to take it.|#f6e4c0 #fffbf2 #33251a #0f7480 #c4482a #0f4a54|12|Nunito|Special Elite
paper-boats|Paper Boats|300|paper boats in the rain|Folded boats race down a rainy gutter past rings of raindrops.|#232b3a #313b4d #f3f4f8 #f8c880 #8ac4e8 #171d29|4|Work Sans|Patrick Hand
sailboat-race|Regatta|350|a sailboat race|White sails, bright stripes and sun on the waves.|#d2e8f8 #ffffff #14283c #1458a8 #d8342c #0f3866|6|Barlow|Montserrat
ramen-shop|Ramen Shop|400|a little ramen counter|Three steaming bowls, paper lanterns and wooden stools at midnight.|#28130b #3d2014 #fff0dc #ff6a3a #f8c868 #1a0b06|6|Karla|Yuji Boku
arcade-hall|Neon Arcade Hall|450|a neon arcade|Rows of glowing cabinets over a carpet of rings and stars.|#0f0820 #1d1236 #f6eeff #ff50b0 #40dcff #080412|8|Chakra Petch|Audiowide
subway-platform|Late Platform|350|a subway platform|White tiles, a yellow line and headlights coming out of the tunnel.|#1e2427 #2d3539 #f2f6f6 #f4c828 #5aa8f0 #12171a|2|Archivo|Barlow
window-seat|Window Seat|350|the window seat on a plane|Clouds like a white sea, a red wingtip and the shade halfway down.|#e2ded6 #ffffff #262a34 #28508c #c8482c #1f3358|20|Figtree|Outfit
balloon-fiesta|Balloon Fiesta|400|a hot-air balloon festival|Bright balloons lift off at sunrise, their burners glowing in turn.|#cfdff2 #ffffff #22283c #c23a50 #d88a10 #2c3f74|18|Nunito|Baloo 2
ferris-wheel|Ferris Wheel|450|a fair at night|A turning wheel of coloured lights over striped tents and a waiting crowd.|#1f1440 #30205a #fbf0ff #ff70a8 #ffd05a #130b2a|14|Outfit|Righteous
desert-highway|Desert Highway|350|a long desert road|Straight tarmac, tall cactuses and headlights coming out of the sunset.|#381a38 #4e274a #ffeade #ffa050 #ff6a80 #241024|4|Barlow|Bebas Neue
flower-shop|Flower Shop|350|a corner flower shop|Shelf after shelf of potted blooms and petals on the floor.|#cfe0d2 #fbfffa #1c3026 #b02c60 #38784c #1f4636|14|Nunito|Lobster
cathedral|Cathedral Light|450|a gothic cathedral|Stone arches, a rose window and coloured light crossing the floor.|#1b1622 #2b2434 #f8f0e4 #e8b860 #7ab0f0 #100c16|2|EB Garamond|Cinzel
clock-tower|Clock Tower|450|the inside of a clock tower|Huge gears turn behind a glowing clock face, ticking off each second.|#22170f #352518 #fbf0da #e8b254 #c8683c #150d08|6|Lato|Playfair Display
treasure-cave|Treasure Cave|450|a hidden treasure cave|A chest on a hill of gold coins, lit by one shaft of daylight.|#1b1714 #2d2620 #fff4d8 #f8c43c #50c8b0 #100d0b|6|Cabin|Pirata One
wizard-tower|Wizard’s Tower|450|a wizard’s tower|A crooked tower by the full moon with spells circling the roof.|#17123e #251d58 #f4eeff #80e4f8 #c090ff #0e0a28|10|Alegreya|MedievalSharp
crystal-palace|Crystal Palace|450|a palace made of crystal|Violet and rose spires glitter above a field of gemstones.|#dcd8fa #fdfcff #28204e #6440c4 #c03a90 #35287a|4|Quicksand|Cinzel
pirate-cove|Pirate Cove|450|a pirate ship at anchor|Black sails by moonlight, a skull on the main and lamps in the cabin.|#0c1a36 #16284c #f2f0e2 #f0c050 #e8604a #071024|6|Cabin|Pirata One
longship|Longship|400|a Viking longship|A striped sail, round shields and oars in step down a cold fjord.|#26364a #34475e #f4f0e4 #f0b050 #e86a54 #182432|2|Barlow|Cinzel
pyramid-night|Pyramids by Night|400|the pyramids under the stars|Three great pyramids, a camel train and the Milky Way overhead.|#1a1a42 #28285a #fbecd8 #f4b468 #9aa8f0 #10102c|2|Work Sans|Philosopher
jungle-temple|Jungle Temple|400|a lost temple in the jungle|Mossy steps climb to a dark doorway with a torch still burning.|#c8dfb0 #fafff0 #17280f #4a6e14 #b06014 #17331a|4|Cabin|Cinzel
rope-bridge|Rope Bridge|350|a rope bridge over a gorge|Swaying planks, a long drop into mist and red birds passing under.|#dbe8df #fbfffc #1c2c26 #2f6a50 #b84a2a #22382c|4|Karla|Bitter
wind-farm|Wind Farm|300|a wind farm in the hills|White turbines turn slowly over green hills dotted with sheep.|#d2eafa #ffffff #16303e #13689c #3a8a2c #12466a|14|Figtree|Sora
golden-bridge|Bridge in the Fog|450|a red bridge in the fog|Two red towers rise out of rolling fog at sunrise.|#f2d4c2 #fff9f5 #3a201c #b0381c #4a6a9c #5a2018|4|Work Sans|Poiret One
steam-express|Winter Express|450|a steam train in the snow|A green engine pulls warm red carriages through a snowy pass.|#26325a #344270 #f4f2f8 #f0b850 #e86058 #18203e|6|Lato|Rye
swimming-pool|Pool Day|350|a swimming pool in summer|Bright ripples, a striped ring and a donut float going nowhere.|#bfeaf6 #ffffff #0d2f40 #08689a #e03a5a #0a4a78|22|Nunito|Fredoka
concert-lights|Concert Lights|450|a big concert|Beams sweep the stage and the whole crowd has its hands up.|#110920 #1f1436 #f8f0ff #ff5ac8 #50e0ff #09040f|6|Outfit|Anton
mixing-desk|Mixing Desk|400|a studio mixing desk|Sixteen channels of knobs and faders with the meters bouncing.|#24272d #33373f #f2f4f6 #48e888 #f8b43a #15171b|4|Archivo|Share Tech Mono
chemistry-lab|Chemistry Lab|350|a chemistry lab|Bubbling flasks, a blue burner flame and neat rows of bottles.|#d8e6ea #ffffff #14282e #0f6e6a #b82e78 #16383f|10|Work Sans|Space Grotesk
fireside|Fireside|400|a stone fireplace|A log fire, two candles and stockinged-feet warmth.|#23120b #382015 #fff0de #ff8a3c #e8c070 #150a05|8|Lora|Bitter
cat-window|Cat in the Window|400|a cat on the windowsill|A black cat watches the city at sunset with its tail swishing.|#e6d6c4 #fffaf4 #33221f #a84832 #3f7466 #4a2a28|16|Nunito|Caveat
neon-rain|Neon Rain|450|a neon street in the rain|Glowing signs double in the puddles as umbrellas hurry past.|#130f2a #211b40 #f3eeff #ff5a9a #58d0ff #0b0818|4|Chakra Petch|Oxanium
match-night|Match Night|400|a stadium under floodlights|A full crowd, camera flashes and a perfectly striped pitch.|#0f1838 #1a2650 #f2f6ff #5ae070 #f8d040 #080e22|4|Barlow|Staatliches
kintsugi|Golden Repair|400|pottery mended with gold|Sea-green glaze, broken once and joined again with shining seams.|#24484a #2f5a5c #f6f4e6 #f0c860 #9ad4c8 #173234|8|Karla|Shippori Mincho
damascus|Folded Steel|400|folded pattern steel|Light slides over dark waves in hammered steel.|#22262b #30353c #f2f5f7 #b8d0e4 #e8a050 #121518|2|Barlow|Rajdhani
opal|Opal|450|an opal|Green, rose and violet fire flashing inside milky stone.|#e9e6f2 #ffffff #2c2844 #6a48b8 #0f8078 #403a6c|18|Quicksand|Cormorant Garamond
malachite|Malachite|400|polished malachite|Rings of deep and pale green, polished until they shine.|#0f4a38 #175c47 #effdf4 #8cf0bc #f0cc70 #08301f|10|Lato|Cinzel
gold-leaf|Gold Leaf|500|sheets of gold leaf|Thin crinkled gold over dark red, sparkling where the light lands.|#4a2414 #5e3320 #fff4d6 #ffd458 #ff9a78 #2c120a|2|EB Garamond|Playfair Display
butterfly-wing|Butterfly Wing|450|a blue butterfly’s wing|Tiny scales shift from sky blue to violet along black veins.|#0a1444 #142262 #ecf4ff #50d4ff #c09aff #05081f|20|Outfit|Philosopher
peacock|Peacock|450|peacock feathers|Row on row of blue and copper eyes shimmering in green.|#063a36 #0c4e49 #eafcf4 #38dcc8 #f0b04a #03231f|14|Lato|Yeseva One
dragon-scales|Dragon Scales|450|a dragon’s hide|Red scales edged in gold, with heat breathing between them.|#2c0a0a #431414 #ffeadc #ffa83c #ff6448 #1a0505|4|Cabin|MedievalSharp
soap-film|Soap Film|400|a soap bubble up close|Swirling pink, green and gold on a skin thinner than anything.|#2c2a4a #3b385e #fbf6ff #ffa0e0 #8af0c8 #1c1a34|28|Quicksand|Comfortaa
lava-lamp|Lava Lamp|400|a lava lamp|Warm wax stretches, splits and joins again, very slowly.|#26102e #3a1b44 #fff0f6 #ff7a50 #50e8b8 #170919|24|Outfit|Righteous
plasma-globe|Plasma Globe|400|a plasma globe|Violet threads crackle from the centre to wherever you look.|#130d20 #211833 #f8f0ff #e070ff #8a9aff #0a0612|20|Titillium Web|Orbitron
nixie-clock|Glow Tube Clock|450|a glow tube clock|Orange numerals burn in glass tubes on a walnut base, counting the seconds.|#1c100b #2f1d14 #ffeeda #ff8a38 #e8c070 #100805|6|Barlow|Share Tech Mono
watch-movement|Watch Movement|450|the back of a fine watch|Brass wheels, ruby jewels and a balance that never stops swinging.|#dfe2e8 #ffffff #20242c #7a5610 #b01c44 #262c38|8|Lato|Cardo
marble-jar|Marble Jar|350|a jar of glass marbles|Cat’s eyes, swirls and bullseyes piled up and catching the light.|#1a2026 #283038 #f4f8fa #60d8f0 #ff8ab8 #0f1316|999|Nunito|Fredoka
sea-glass|Sea Glass|350|sea glass on the sand|Frosted green, blue and amber pieces with a clear tide washing over.|#efe4cc #fffdf6 #2a2a24 #1a7462 #2c6aa8 #1f4f48|22|Karla|Lora
magic-portal|Magic Portal|500|a stone portal|Glowing runes on a ring of stone and a blue storm turning inside.|#10162c #1c2544 #eef6ff #5ad8ff #b48aff #080c1a|8|Alegreya|Cinzel
potion-brew|Bubbling Cauldron|400|a witch’s cauldron|Green brew boils over the fire while bottles glow on the shelves.|#17131f #262033 #f1fbec #6af080 #ff9a48 #0c0911|10|Alegreya|Grenze Gotisch
dewy-web|Dew on a Web|350|a spider’s web at dawn|Hundreds of tiny drops strung along silver threads.|#1f3a26 #2c4d34 #f3fbe8 #c8ec7c #f4d890 #132818|12|Karla|Spectral
snowflake-macro|Snowflake|350|a snowflake under a lens|One perfect crystal turning slowly while others fall behind.|#12366c #1d4886 #f0f9ff #9ae0ff #ffd8ec #0a234a|16|Quicksand|Josefin Sans
yarn-basket|Yarn Basket|300|a basket of yarn|Soft wound balls in every colour and two wooden needles.|#4a2f1a #5f3f26 #fff4e2 #ffb45a #7ad8cc #2e1b0e|18|Nunito|Gaegu
button-box|Button Box|300|a tin of spare buttons|Hundreds of odd buttons, some still holding a bit of thread.|#2f2019 #43302a #fff4ea #ff8a6a #6ad0d8 #1c120d|999|Nunito|Baloo 2
quilled-paper|Quilled Paper|350|quilled paper art|Strips of coloured paper rolled into tight, neat coils.|#f6efe0 #fffdf8 #30262c #a03a68 #2f7470 #4c2c48|20|Karla|Comfortaa
bead-curtain|Bead Curtain|400|a beaded doorway|Glass and wooden beads sway in front of the evening sun.|#54264e #6b3563 #fff2ec #ffc050 #60e0d0 #351430|24|Outfit|Shrikhand
strawberry-cake|Strawberry Cake|350|a strawberry cream cake|Sponge, cream and berries in tidy layers with more berries on top.|#fce4e8 #fffafa #44202a #c0203c #4a8230 #7a1c38|22|Quicksand|Pacifico
gingerbread|Gingerbread House|400|a gingerbread house|Iced walls, sweets along the roof and candy canes by the door.|#2f4680 #3e5794 #fff8f4 #ffb860 #ff8a9c #1f3060|18|Nunito|Chewy
pizza-night|Pizza Night|350|pizza night|Bubbling cheese, fresh basil and steam rising off the board.|#33190d #492817 #fff2de #ff7a3a #9ad050 #1f0d06|14|Nunito|Lilita One
donut-box|Donut Box|350|a box of donuts|Glazed, striped and sprinkled, one in every square.|#fbf0e4 #fffdfa #40261e #b83a72 #167a7e #5c2f24|999|Nunito|Fredoka
popcorn|Movie Popcorn|350|cinema popcorn|A striped tub overflowing while fresh pieces pop out of the top.|#5c1016 #741a21 #fff4e2 #ffd048 #ff9a8a #3a080c|10|Outfit|Lilita One
gummy-bears|Gummy Bears|350|a pile of gummy bears|See-through bears in cherry, lime, orange and lemon.|#fdeee4 #ffffff #3a2024 #c42434 #2f8630 #821c30|24|Nunito|Baloo 2
chocolate-box|Chocolate Box|400|a box of chocolates|Truffles, hearts and drizzled squares, each in its own paper cup.|#33111a #481d28 #fff0e2 #e8b458 #f08a8a #1f080e|8|Lato|Playfair Display
waffle-stack|Waffles & Syrup|350|waffles for breakfast|Warm syrup fills every pocket, with berries and melting butter.|#7a451a #8c5424 #fff8e6 #ffe078 #d8e4ff #4c270b|10|Nunito|Chewy
ice-pops|Ice Pops|350|ice pops on a hot day|Fruit-filled pops dripping onto cracked ice.|#cdf1f5 #ffffff #17303c #b82a5c #0e7286 #0f5568|24|Quicksand|Fredoka
starry-swirl|Swirling Night|500|a swirling oil-paint night sky|Thick strokes of blue curl around golden stars above a sleeping town.|#122a58 #1d3a72 #f8f4dc #ffd050 #8ac8f4 #0a1a3a|6|Cabin|Philosopher
`;
export const PAINTED=ROWS.trim().split('\n').map(r=>{
 const [id,name,price,ref,note,colors,radius,body,display]=r.split('|'),[bg,surface,text,accent,accent2,sidebar]=colors.split(' ');
 return {id,name,price:+price,ref,note,bg,page:bg,surface,text,accent,accent2,sidebar,radius:+radius,...F(body,display),color:bg};
});
