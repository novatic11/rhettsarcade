// Shrinks a trailer in the browser before it is uploaded, so it plays smoothly for everyone. Loaded only
// when Rhett publishes a video. Mediabunny (MPL-2.0, vendor/mediabunny) drives the browser's own video encoder.
export const TARGET={long:1280,fps:30,video:1_800_000,audio:128_000};
const even=n=>Math.max(2,Math.round(n/2)*2);
/** What has to change for this video, or null when it is already light enough to leave alone. */
export function plan({width,height,fps,size,duration}){
 const scale=Math.min(1,TARGET.long/Math.max(width,height)),rate=duration>0?size*8/duration:Infinity;
 if(scale===1&&fps<=TARGET.fps+1&&rate<=(TARGET.video+TARGET.audio)*1.15)return null;
 const w=even(width*scale),h=even(height*scale),area=Math.min(1,w*h/(1280*720));
 return {width:w,height:h,fps:Math.min(TARGET.fps,fps||TARGET.fps),video:Math.round(Math.min(TARGET.video*Math.max(.35,area),rate)),audio:TARGET.audio};
}
/** Resolves to a smaller MP4, or the original file when it is already small or this browser can't make it smaller. */
export async function compressVideo(file,onprogress=()=>{}){
 if(!globalThis.VideoEncoder)return {file,why:'unsupported'};
 const m=await import('/vendor/mediabunny/mediabunny.min.js'),input=new m.Input({source:new m.BlobSource(file),formats:m.ALL_FORMATS});
 try{
  const track=await input.getPrimaryVideoTrack();if(!track)return {file,why:'unsupported'};
  const [duration,stats]=await Promise.all([input.computeDuration(),track.computePacketStats(120)]);
  const p=plan({width:track.displayWidth,height:track.displayHeight,fps:stats.averagePacketRate,size:file.size,duration});
  if(!p)return {file,why:'small'};
  const target=new m.BufferTarget(),output=new m.Output({format:new m.Mp4OutputFormat({fastStart:'in-memory'}),target});
  const job=await m.Conversion.init({input,output,
   video:{width:p.width,height:p.height,fit:'contain',frameRate:p.fps,codec:'avc',bitrate:p.video,keyFrameInterval:2,forceTranscode:true},
   audio:{codec:'aac',bitrate:p.audio}});
  // Never publish a video that lost its picture or its sound on the way.
  if(!job.isValid||job.discardedTracks.some(d=>d.track.type==='video'||d.track.type==='audio'))return {file,why:'unsupported'};
  job.onProgress=onprogress;await job.execute();
  const small=new File([target.buffer],file.name.replace(/\.\w+$/,'')+'.mp4',{type:'video/mp4'});
  return small.size<file.size*.95?{file:small,why:'done'}:{file,why:'small'};
 }finally{input.dispose?.();}
}
