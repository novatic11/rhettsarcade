// The project being edited: undo and redo, autosave, and a local safety copy of unsaved work.
import {cleanGame} from '../engine/validate.js';
import {post,local,recoveryKey} from '../api.js';

const MAX_STEPS=120;
export class Store extends EventTarget{
 constructor(project){super();this.id=project.id;this.name=project.name;this.rev=project.rev;this.info=project;this.def=project.def;this.parts=this.split();this.past=[];this.future=[];this.status='saved';this.saved=this.parts;this.savedAt=project.updatedAt;this.timer=0;this.fails=0;this.mergeKey='';this.mergeAt=0;}
 emit(type,detail){this.dispatchEvent(new CustomEvent(type,{detail}));}
 /** Unchanged levels share the same text between undo steps, so long histories stay small. */
 split(){const old=this.parts,rest={...this.def};delete rest.scenes;const keep=(s,o)=>o===s?o:s;const base=keep(JSON.stringify(rest),old?.base),known=new Map(old?.scenes.map(s=>[s,s])||[]);return {base,scenes:this.def.scenes.map(s=>{const t=JSON.stringify(s);return known.get(t)||t;})};}
 static same(a,b){return a.base===b.base&&a.scenes.length===b.scenes.length&&a.scenes.every((s,i)=>s===b.scenes[i]);}
 join(p){const d=JSON.parse(p.base);d.scenes=p.scenes.map(s=>JSON.parse(s));return d;}
 /** Call after changing `def`. Quick repeats with the same key become one undo step. */
 commit(label='Change',key=''){
  const now=this.split();if(Store.same(now,this.parts))return false;const t=performance.now(),merge=key&&key===this.mergeKey&&t-this.mergeAt<1200&&this.past.length;
  if(!merge){this.past.push({parts:this.parts,label});if(this.past.length>MAX_STEPS)this.past.shift();}
  this.mergeKey=key;this.mergeAt=t;this.future=[];this.parts=now;this.changed(label);return true;
 }
 edit(label,fn,key=''){fn(this.def);return this.commit(label,key);}
 changed(label){this.dirty();this.emit('change',{label});}
 step(from,to){const s=from.pop();if(!s)return;to.push({parts:this.parts,label:s.label});this.parts=s.parts;this.def=this.join(s.parts);this.mergeKey='';this.emit('replace',{label:s.label});this.changed(s.label);return s.label;}
 undo(){return this.step(this.past,this.future);}
 redo(){return this.step(this.future,this.past);}
 /** Swap in a whole other copy (recovery, an older version, a theme change). Can be undone. */
 replace(def,label){this.def=cleanGame(def);const ok=this.commit(label);if(ok)this.emit('replace',{label});return ok;}

 // ---------- Saving ----------
 get unsaved(){return !Store.same(this.parts,this.saved);}
 setStatus(s,message=''){this.status=s;this.message=message;this.emit('status');}
 dirty(){
  if(this.status!=='saving'&&this.status!=='conflict')this.setStatus(this.fails?'failed':'dirty',this.message);
  clearTimeout(this.copyTimer);this.copyTimer=setTimeout(()=>this.keepCopy(),700);
  if(!this.fails&&this.status!=='conflict'){clearTimeout(this.timer);const waited=Date.now()-(this.firstDirty||=Date.now());this.timer=setTimeout(()=>this.save(),waited>20000?300:3500);}
 }
 keepCopy(){clearTimeout(this.copyTimer);return this.unsaved?local.set(recoveryKey(this.id),{def:this.join(this.parts),rev:this.rev,name:this.name,at:Date.now()}):local.del(recoveryKey(this.id));}
 /** Sends the project to the arcade. Resolves true when everything is saved. */
 async save({manual=false,label='',thumb}={}){
  clearTimeout(this.timer);if(this.saving)return this.saving.then(()=>this.unsaved||manual||thumb?this.save({manual,label,thumb}):true);if(!this.unsaved&&!manual&&!thumb)return true;if(this.status==='conflict'&&!manual)return false;
  const parts=this.parts;this.setStatus('saving');
  const work=(async()=>{try{const r=await post('project-save',{id:this.id,rev:this.rev,def:this.join(parts),keep:manual,label,...(thumb?{thumb}:{})});
    if(r.conflict){this.setStatus('conflict',r.message);this.emit('conflict',{rev:r.rev});return false;}
    this.rev=r.rev;this.savedAt=r.updatedAt;this.saved=parts;this.fails=0;this.firstDirty=0;this.setStatus(this.unsaved?'dirty':'saved');return true;}
   catch(e){this.fails++;this.setStatus('failed',e.message);if(e.status===401)this.emit('signed-out');else if(![400,403,404,409,413].includes(e.status))this.timer=setTimeout(()=>this.save(),Math.min(60000,4000*2**Math.min(4,this.fails-1)));return false;}})();
  this.saving=work;const ok=await work;this.saving=null;await this.keepCopy();if(ok&&this.unsaved)this.dirty();return ok;
 }
}
