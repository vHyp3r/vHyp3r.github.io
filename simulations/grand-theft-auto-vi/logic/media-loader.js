// GTA VI original-media loading only. No pixels, audio samples or timings change.
export function createMediaLoader(base,definition,movies,stage,currentVideo){
 const stats={requests:[],decodes:[],cacheHits:0,prepared:[],errors:[]};
 const cacheName='gtavi-original-'+(definition.cacheRevision||'20261208-native-2');
 const cache=globalThis.caches?.open(cacheName).catch(()=>null)||Promise.resolve(null);
 const pending=new Map(),frames=new Map(),clips=new Map(),cues=new Map(),cueJobs=new Map(),encodedFrames=new Map(),frameFetches=new Map();
 const decodeJobs=[];let decoding=false,disposed=false;
 let running=0,order=0;const jobs=[];
 function schedule(fn,priority=1){if(disposed)return Promise.reject(new DOMException('Closed media scope','AbortError'));return new Promise((resolve,reject)=>{jobs.push({fn,priority,order:order++,resolve,reject});pump();});}
 function pump(){jobs.sort((a,b)=>a.priority-b.priority||a.order-b.order);while(running<2&&jobs.length){const job=jobs.shift();running++;Promise.resolve().then(job.fn).then(job.resolve,job.reject).finally(()=>{running--;pump();});}}
 async function response(path){
  const url=path.startsWith('http')?path:base+path,started=performance.now(),store=await cache;
  const cached=await store?.match(url);if(cached){stats.cacheHits++;return cached;}
  const result=await fetch(url,{cache:'force-cache',priority:'low'});if(!result.ok)throw new Error('Missing original media: '+path);
  stats.requests.push({path,started,headers:performance.now()});
  store?.put(url,result.clone()).catch(()=>{});return result;
 }
 function discardFrame(time){const old=frames.get(time);if(!old||old.image.isConnected)return;frames.delete(time);URL.revokeObjectURL(old.url);old.image.src='';}
 function trimFrames(){for(const time of frames.keys()){if(frames.size<=6)break;discardFrame(time);}}
 function decodeImage(image,url,priority,time){return new Promise((resolve,reject)=>{decodeJobs.push({image,url,priority,time,resolve,reject});decodeNext();});}
 function decodeNext(){if(decoding||!decodeJobs.length)return;decodeJobs.sort((a,b)=>a.priority-b.priority);const job=decodeJobs.shift();decoding=true;job.image.src=job.url;job.image.decode().then(job.resolve,job.reject).finally(()=>{decoding=false;decodeNext();});}
 function frameBlob(time,priority){
  if(encodedFrames.has(time))return Promise.resolve(encodedFrames.get(time));if(frameFetches.has(time))return frameFetches.get(time);
  const job=schedule(async()=>{const path=definition.states[String(time)];if(!path)throw new Error('No original frame: '+time);const blob=await(await response(path)).blob();encodedFrames.set(time,blob);while(encodedFrames.size>8)encodedFrames.delete(encodedFrames.keys().next().value);return blob;},priority).finally(()=>frameFetches.delete(time));frameFetches.set(time,job);return job;
 }
 function frame(time,priority=0){
  if(frames.has(time)){const hit=frames.get(time);frames.delete(time);frames.set(time,hit);return Promise.resolve(hit.image);}
  const key='frame:'+time;if(pending.has(key)){if(priority===0)for(const job of decodeJobs)if(job.time===time)job.priority=0;return pending.get(key);}
  const job=(async()=>{const path=definition.states[String(time)],blob=await frameBlob(time,priority),url=URL.createObjectURL(blob),image=new Image();image.id='state-frame';image.alt='';const started=performance.now();try{await decodeImage(image,url,priority,time);}catch(e){URL.revokeObjectURL(url);throw e;}stats.decodes.push({path,ms:performance.now()-started});frames.set(time,{image,url});trimFrames();return image;})().finally(()=>pending.delete(key));pending.set(key,job);return job;
 }
 function cue(name,priority=0){if(cues.has(name))return Promise.resolve(cues.get(name));if(cueJobs.has(name))return cueJobs.get(name);const job=schedule(async()=>{const blob=await(await response('audio/'+name+'.wav')).blob(),url=URL.createObjectURL(blob);cues.set(name,url);return url;},priority).finally(()=>cueJobs.delete(name));cueJobs.set(name,job);return job;}
 function releaseVideo(name){const media=movies.get(name);if(!media||media===currentVideo()&&!media.hidden||media.dataset.loading==='true')return;media.pause();media.removeAttribute('src');media.preload='none';media.load();if(media.dataset.blobUrl){URL.revokeObjectURL(media.dataset.blobUrl);delete media.dataset.blobUrl;}clips.delete(name);}
 function trimVideos(protectedName){const loaded=[...movies].filter(([,media])=>media.hasAttribute('src'));for(const [name]of loaded){if([...movies.values()].filter(v=>v.hasAttribute('src')).length<=3)break;if(name!==protectedName)releaseVideo(name);}}
 async function video(name,priority=0){
  const media=movies.get(name);if(!media)throw new Error('No original sequence: '+name);
  if(media.readyState>=2&&!media.seeking&&(media.currentTime<=.001||media===currentVideo()&&!media.hidden))return media;
  if(clips.has(name))return clips.get(name);
  const started=performance.now();media.dataset.loading='true';
  const job=(async()=>{
   if(!media.hasAttribute('src')){
    const path=name.startsWith('transition-')?definition.transitions[name.slice(11)].path:definition.movies[name];
    media.dataset.sourcePath=path.startsWith('http')?path:base+path;
    // Cache small transition files without allocating all their decoders at startup.
    if(name.startsWith('transition-')&&!window.GameSimuMedia?.isIOS){const blob=await schedule(async()=>await(await response(path)).blob(),priority);media.dataset.blobUrl=URL.createObjectURL(blob);media.src=media.dataset.blobUrl;}
    else media.src=path.startsWith('http')?path:base+path;
   }
   media.preload='auto';
   if(window.GameSimuMedia?.isIOS){media.muted=true;media.playsInline=true;media.play().then(()=>{if(media!==currentVideo()||media.hidden)media.pause();}).catch(()=>{});}
   await new Promise((resolve,reject)=>{if(media.readyState>=2)return resolve();media.addEventListener('loadeddata',resolve,{once:true});media.addEventListener('error',()=>reject(new Error('Original sequence could not load: '+name)),{once:true});});
   if(media.currentTime>.001&&(media!==currentVideo()||media.hidden))await new Promise(resolve=>{media.addEventListener('seeked',resolve,{once:true});media.currentTime=0;});
   media.dataset.loading='false';stats.prepared.push({name,ms:performance.now()-started});trimVideos(name);return media;
  })().catch(error=>{media.dataset.loading='false';throw error;}).finally(()=>clips.delete(name));clips.set(name,job);return job;
 }
 function warmFrame(time,decodeWhilePlaying=false){if(time===undefined)return;const active=currentVideo(),fetchOnly=!decodeWhilePlaying&&active&&!active.paused&&!active.hidden;(fetchOnly?frameBlob(time,2):frame(time,2)).catch(e=>stats.errors.push(String(e)));}
 function warmVideo(name){if(name)video(name,2).catch(e=>stats.errors.push(String(e)));}
 function warmCue(name){cue(name,2).catch(e=>stats.errors.push(String(e)));}
 function dispose(){disposed=true;for(const job of decodeJobs.splice(0))job.reject(new DOMException('Closed media scope','AbortError'));for(const job of jobs.splice(0))job.reject(new DOMException('Closed media scope','AbortError'));for(const {url}of frames.values())URL.revokeObjectURL(url);for(const url of cues.values())URL.revokeObjectURL(url);for(const media of movies.values())if(media.dataset.blobUrl)URL.revokeObjectURL(media.dataset.blobUrl);frames.clear();encodedFrames.clear();cues.clear();clips.clear();pending.clear();}
 return{stats,frame,video,cue,cues,warmFrame,warmVideo,warmCue,releaseVideo,trimFrames,dispose};
}
