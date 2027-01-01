// The Archives and VR pages. Archives holds games set aside from the main collection; VR shows the main
// collection's headset games ("vr": true in games.json) together. Only one is open at a time.
const SHELVES={junkyard:{crumb:'ARCHIVES',games:()=>junkyardGames},vr:{crumb:'VR',games:()=>games.filter(g=>g.vr)}};
function showShelf(name){
 if(name){window.arcadeShowSecret?.(false);window.arcadeHub?.show(null);}
 for(const id of Object.keys(SHELVES)){const on=id===name;$('#library').classList.toggle(id+'-mode',on);$('#'+id).hidden=!on;$('#'+id+'-nav').classList.toggle('nav-active',on);$('#'+id+'-nav').setAttribute('aria-current',on?'page':'false');}
 if(name){$('.breadcrumb b').textContent=SHELVES[name].crumb;$('#library-nav').classList.remove('nav-active');$('#favorites-nav').classList.remove('nav-active');renderShelf(name);}
 else if(!$('#library').classList.contains('secret-mode'))$('.breadcrumb b').textContent='LIBRARY';
}
function renderShelf(name){const grid=$('#'+name+'-grid');grid.replaceChildren();
 const matches=SHELVES[name].games().filter(game=>(game.title+' '+game.genre+' '+game.description).toLowerCase().includes(query));
 for(const game of window.arcadeSortGames?.(matches)||matches){const card=element('article','game-card '+name+'-card'),art=element('a','card-art launch');art.href='?play='+encodeURIComponent(game.id);art.setAttribute('aria-label','Play '+game.title);const image=element('img');image.src=game.cover;image.alt='';image.loading='lazy';image.width=640;image.height=400;art.append(image);const body=element('div','card-body'),meta=element('div','card-meta',game.genre.toUpperCase());if(game.mobileFriendly)meta.append(element('span','mobile-tag','Mobile Friendly'));body.append(meta,element('h3','',game.title),element('p','card-description',game.description));const bottom=element('div','card-bottom'),play=element('a','play-link launch','Play ↗');play.href=art.href;play.setAttribute('aria-label','Play '+game.title);bottom.append(element('span','control-label',game.controls),detailButton(game),play);body.append(bottom);card.append(art,favoriteButton(game),window.arcadeTrophyButton?.(game)||'',body);grid.append(card);}
 if(!matches.length)grid.append(element('p','empty','No games match. Try another search.'));
}
/** Opens Archives, or closes whichever shelf is open. */
window.arcadeShowJunkyard=show=>showShelf(show?'junkyard':null);
window.arcadeShowShelf=showShelf;
window.arcadeRenderJunkyard=()=>{for(const name of Object.keys(SHELVES))renderShelf(name);};
for(const name of Object.keys(SHELVES))$('#'+name+'-nav').addEventListener('click',event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.button!==0)return;event.preventDefault();history.pushState({},'','?'+name+'=1');stopGame();showShelf(name);window.scrollTo(0,0);});
// A game started from the VR page goes back there.
$('#vr-grid').addEventListener('click',event=>{const link=event.target.closest('a.launch');if(link)window.arcadeCameFromVr=new URL(link.href).searchParams.get('play');},true);
$('#game-grid').addEventListener('click',()=>{window.arcadeCameFromVr=null;},true);
