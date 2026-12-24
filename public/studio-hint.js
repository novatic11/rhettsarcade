// Decides whether a letter to Rhett asks for a new game that Arcade Studio can already make.
// Returns the kind of game to name in the note, or '' to say nothing. When in doubt it stays quiet.
const KINDS=[
 ['tower defense',/\b(tower|castle|base) ?-?defen[cs]e\b|\btd game\b/],
 ['endless runner',/\b(endless|infinite|auto) ?-?runn(er|ing)\b|\b(subway surfers?|temple run|geometry dash)\b/],
 ['bullet hell',/\bbullet ?-?hell\b|\bshoot ?-?'?em ?-?up\b|\bshmup\b|\bspace (invaders?|shooter)\b|\bdanmaku\b/],
 ['tycoon',/\btycoon\b|\b(idle|clicker|incremental) game\b|\b(cookie|idle) ?-?clicker\b/],
 ['platformer',/\bplat ?form(er|ing)\b|\b(super )?mario\b|\bside ?-?scroller\b|\b(parkour|obby) game\b/],
 ['puzzle',/\bpuzzle (game|room)s?\b|\bsokoban\b/],
 ['3D sandbox',/\bsandbox\b(?! mode)|\bopen ?-?world\b|\bgta\b|\b(destruction|demolition) game\b/]
];
const WANTS=/\b(make|making|create|add|build|want|need|idea|please|wish|love|like|could|can|should|new)\b/;
const CHANGE=/\b(bugs?|bugged|fix(ed)?|broken|crash(es|ed|ing)?|glitch(es|ed|y)?|lag(gy|s)?|not working|doesn'?t work)\b/;
const CANNOT=/\b(multi ?-?player|co-?op|pvp|1v1|online|split ?-?screen|vr|(2|two|3|three|4|four) ?-?players?|with (my )?friends)\b/;
const plain=s=>String(s||'').toLowerCase().replace(/[‘’]/g,"'").replace(/\s+/g,' ');
export function studioIdea(message,titles=[]){
 const text=plain(message);
 if(text.trim().length<10||!WANTS.test(text)||CHANGE.test(text)||CANNOT.test(text))return '';
 // A letter that names a game in the arcade, or the Studio itself, is about that.
 if([...titles,'arcade studio'].some(t=>{const name=plain(t).split(':')[0].trim();return name&&text.includes(name);}))return '';
 return KINDS.find(([,words])=>words.test(text))?.[0]||'';
}
