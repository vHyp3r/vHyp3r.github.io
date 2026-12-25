/*! GameSimu upstream license preservation
PS5 Game Launcher 2.0.0-derived portions.
Source: https://github.com/arisqz/PS5-GameLauncher/tree/2.0.0
The original copyright and license notice applies to those portions.

MIT License

Copyright (c) 2026 Aris

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
if(/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1))window.GameSimuIOSMedia={"revision":"r2-disabled","files":{},"timelines":{}};
// Browser-only media lifecycle adapter. No visible UI, timing or input changes.
(()=>{
 if(window.GameSimuMedia)return;
 const version=document.currentScript?.dataset.mediaVersion||null,abort=new AbortController(),originalFetch=window.fetch.bind(window),media=new Set(),images=new Set(),seenImages=new WeakSet();
 const stats={version,disposed:false,requests:0,cancelled:0,prepared:[],errors:[]};
 const mobile=!!(navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod|IEMobile|Opera Mini/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||matchMedia('(max-width: 700px)').matches||navigator.connection?.saveData);
 // iOS pauses an already-playing video when asynchronous startup code unmutes
 // it without a local gesture. That pause need not reject the earlier play().
 // Defer only that audio change; keep the original video playing and let a
 // trusted in-game touch/click/key enable its requested sound synchronously.
 const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),deferredUnmute=new Set(),deferredAudio=new Set(),audioEpoch=new WeakMap();
 abort.signal.addEventListener('abort',()=>deferredAudio.clear(),{once:true});
 const iosMedia=window.GameSimuIOSMedia||{},iosRevision=ios?iosMedia.revision:null;let iosObserver=null;
 if(ios){
  const primedAudio=new WeakSet();let silentUnlockURL=null;
  const silence=()=>{if(silentUnlockURL)return silentUnlockURL;const bytes=new Uint8Array(44+4410),v=new DataView(bytes.buffer),text=(at,s)=>{for(let i=0;i<s.length;i++)bytes[at+i]=s.charCodeAt(i);};text(0,'RIFF');v.setUint32(4,bytes.length-8,true);text(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,44100,true);v.setUint32(28,88200,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,4410,true);return silentUnlockURL='data:audio/wav;base64,'+btoa(String.fromCharCode(...bytes));};
  const pause=HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.pause=function(...args){deferredAudio.delete(this);if(this instanceof HTMLAudioElement)audioEpoch.set(this,(audioEpoch.get(this)||0)+1);return pause.apply(this,args);};
  const muted=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'muted'),authorized=new WeakSet();
  const gesture=()=>window.event?.isTrusted&&['touchend','click','keydown'].includes(window.event.type);
  Object.defineProperty(HTMLMediaElement.prototype,'muted',{...muted,set(value){
   if(!(this instanceof HTMLVideoElement))return muted.set.call(this,value);
   if(!value){
    if(gesture())authorized.add(this);
    if(!authorized.has(this)){deferredUnmute.add(this);stats.deferredUnmutes=(stats.deferredUnmutes||0)+1;return muted.set.call(this,true);}
   }
   deferredUnmute.delete(this);return muted.set.call(this,value);
  }});
  const unlock=event=>{
   if(!event.isTrusted||stats.disposed||window.GameSimuOrientation?.blocked)return;
   for(const video of deferredUnmute){authorized.add(video);muted.set.call(video,false);}
   deferredUnmute.clear();
   // Prime existing audio elements inside the real gesture. The short activation
   // resource contains only zero samples, and never changes the user's volume.
   for(const audio of media){
    if(!(audio instanceof HTMLAudioElement)||primedAudio.has(audio)||audio.src||audio.hasAttribute('src'))continue;
    primedAudio.add(audio);const url=silence();audio.src=url;
    audio.play().then(()=>{if(audio.src===url){audio.pause();audio.removeAttribute('src');audio.load();}}).catch(()=>{if(audio.src===url){deferredAudio.delete(audio);audio.removeAttribute('src');}});
   }
   const waiting=[...deferredAudio];deferredAudio.clear();for(const audio of waiting)if(audio.src&&audio.src!==silentUnlockURL)audio.play().catch(()=>{});
  };
  for(const name of ['touchend','click','keydown'])document.addEventListener(name,unlock,{capture:true,signal:abort.signal});
 }
 // Older Safari/WebViews can decode media without exposing video-frame callbacks.
 // Keep the native API untouched whenever it exists (including desktop browsers).
 const frameJobs=new Map();let nextFrameJob=0;
 if(typeof HTMLVideoElement.prototype.requestVideoFrameCallback!=='function'){
  const surfaces=new WeakMap();
  HTMLVideoElement.prototype.requestVideoFrameCallback=function(callback){
   if(typeof callback!=='function')throw new TypeError('Expected a video frame callback');
   const video=this;let surface=surfaces.get(video);
   if(!surface){surface={jobs:new Map(),raf:0,key:null,presented:0};surfaces.set(video,surface);for(const name of ['emptied','loadeddata','seeked'])video.addEventListener(name,()=>{surface.key=null;});}
   const id=++nextFrameJob;surface.jobs.set(id,callback);frameJobs.set(id,surface);
   const tick=now=>{
    surface.raf=0;if(stats.disposed)return;
    const decoded=video.getVideoPlaybackQuality?.().totalVideoFrames||video.webkitDecodedFrameCount||0;
    const key=(video.currentSrc||video.src)+'|'+(decoded||video.currentTime);
    if(video.readyState>=2&&!video.seeking&&!video.error&&key!==surface.key){
     surface.key=key;surface.presented++;const callbacks=[...surface.jobs];surface.jobs.clear();
     const metadata={presentationTime:now,expectedDisplayTime:now,width:video.videoWidth,height:video.videoHeight,mediaTime:video.currentTime,presentedFrames:decoded||surface.presented,processingDuration:0};
     for(const[token,fn]of callbacks){if(!frameJobs.delete(token))continue;try{fn(now,metadata);}catch(error){queueMicrotask(()=>{throw error;});}}
    }
    if(surface.jobs.size&&!surface.raf)surface.raf=requestAnimationFrame(tick);
   };
   if(!surface.raf)surface.raf=requestAnimationFrame(tick);return id;
  };
  HTMLVideoElement.prototype.cancelVideoFrameCallback=function(id){const surface=frameJobs.get(id);if(!surface)return;surface.jobs.delete(id);frameJobs.delete(id);if(!surface.jobs.size&&surface.raf){cancelAnimationFrame(surface.raf);surface.raf=0;}};
 }
 if(mobile){
  const nativePlay=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){
   const element=this,epoch=ios&&element instanceof HTMLAudioElement?(audioEpoch.get(element)||0)+1:0;if(epoch)audioEpoch.set(element,epoch);const promise=nativePlay.apply(element,args);
   return promise?.catch(error=>{
    if(epoch&&audioEpoch.get(element)!==epoch)return;
    if(error.name!=='NotAllowedError'||stats.disposed)throw error;
    if(ios&&element instanceof HTMLAudioElement){deferredAudio.add(element);stats.deferredAudio=(stats.deferredAudio||0)+1;return;}
    if(element.muted)throw error;
    element.muted=true;
    // Re-enter the current method so orientation and validation freeze guards
    // remain authoritative; never bypass them by calling a captured native play.
    return element.play(...args);
   });
  };
 }
 function url(input,base=location.href){const u=new URL(input,base);if(ios&&u.origin===location.origin&&iosMedia.files?.[u.pathname.replace(/^\/releases\/[a-f0-9]{20}(?=\/)/,'')])u.pathname=iosMedia.files[u.pathname.replace(/^\/releases\/[a-f0-9]{20}(?=\/)/,'')];if(version&&u.origin===location.origin&&(/^\/simulations\//.test(u.pathname)||u.pathname.startsWith('/assets/validation-stops/'))&&!u.searchParams.has('gs_v'))u.searchParams.set('gs_v',version);return u;}
 function normalized(input){if(!input||String(input).startsWith('blob:')||String(input).startsWith('data:'))return input;try{return url(input).href;}catch{return input;}}
 for(const proto of [HTMLMediaElement.prototype,HTMLImageElement.prototype]){const native=Object.getOwnPropertyDescriptor(proto,'src');if(native?.set)Object.defineProperty(proto,'src',{...native,set(value){if(this instanceof HTMLMediaElement)media.add(this);else if(typeof WeakRef!=='undefined'&&!seenImages.has(this)){seenImages.add(this);images.add(new WeakRef(this));}native.set.call(this,normalized(value));}});}
 const NativeAudio=window.Audio;function ScopedAudio(src){const el=src===undefined?new NativeAudio():new NativeAudio(normalized(src));media.add(el);return el;}ScopedAudio.prototype=NativeAudio.prototype;Object.setPrototypeOf(ScopedAudio,NativeAudio);window.Audio=ScopedAudio;
 // Parser-created src attributes do not invoke the JavaScript property setter.
 // Remap them before deferred game modules start; never touch desktop sources.
 if(iosRevision){
  const remap=el=>{if(!el.matches?.('video[src],audio[src]'))return;const value=el.getAttribute('src'),next=normalized(value);if(next&&new URL(value,location.href).href!==next)el.src=next;};
  iosObserver=new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')remap(r.target);else for(const el of r.addedNodes){remap(el);el.querySelectorAll?.('video[src],audio[src]').forEach(remap);}}});
  iosObserver.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});document.querySelectorAll('video[src],audio[src]').forEach(remap);
 }
 window.fetch=function(input,options={}){
  if(stats.disposed)return Promise.reject(new DOMException('Closed media scope','AbortError'));
  const request=input instanceof Request?new Request(normalized(input.url),input):normalized(input);const signals=[abort.signal,options.signal||input?.signal].filter(Boolean),signal=AbortSignal.any?AbortSignal.any(signals):abort.signal;
  stats.requests++;return originalFetch(request,{...options,signal}).catch(e=>{if(e.name==='AbortError')stats.cancelled++;throw e;});
 };
 if((version||iosRevision)&&window.caches){const nativeOpen=caches.open.bind(caches),prefixes=['gtavi-original-','rdr2-original-','bf6-original-'],suffix='-delivery-'+(version||'local')+(iosRevision?'-ios-'+iosRevision:'');caches.open=name=>nativeOpen(prefixes.some(p=>name.startsWith(p))?name+suffix:name);caches.keys().then(keys=>Promise.all(keys.filter(k=>prefixes.some(p=>k.startsWith(p))&&!k.endsWith(suffix)).map(k=>caches.delete(k)))).catch(()=>{});}
 const prepared=new WeakMap();
 function prepareVideo(video,source,time=0){
  const target=normalized(source),old=prepared.get(video);if(old?.url===target&&video.src===target&&Math.abs(old.time-time)<.001&&Math.abs(video.currentTime-time)<.035)return old.promise;
  old?.cancel?.();
  const started=performance.now(),job={url:target,time,promise:null,cancel:null,settled:false};
  job.promise=new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>finish(new Error('Media preparation timed out')),30000);let settled=false;
   const finish=error=>{if(settled)return;settled=true;job.settled=true;clearTimeout(timer);for(const n of ['loadedmetadata','loadeddata','seeked','canplay','error'])video.removeEventListener(n,check);abort.signal.removeEventListener('abort',cancel);if(error)reject(error);else{video.preload='metadata';stats.prepared.push({url:target,ms:performance.now()-started,time});if(stats.prepared.length>32)stats.prepared.shift();resolve(video);}};
   const cancel=()=>finish(new DOMException('Closed or superseded media preparation','AbortError'));job.cancel=cancel;
   const check=()=>{if(video.error)return finish(new Error('Media preparation failed'));if(video.readyState>=1&&!video.seeking&&Math.abs(video.currentTime-time)>.035){video.currentTime=time;return;}if(video.readyState>=2&&!video.seeking&&Math.abs(video.currentTime-time)<.035)finish();};
   for(const n of ['loadedmetadata','loadeddata','seeked','canplay','error'])video.addEventListener(n,check);abort.signal.addEventListener('abort',cancel,{once:true});video.pause();video.muted=true;video.preload='auto';
   if(video.src!==target){video.src=target;video.load();}check();
  });prepared.set(video,job);job.promise.catch(()=>{if(prepared.get(video)===job)prepared.delete(video);});return job.promise;
 }
 function forgetVideo(video){prepared.delete(video);}
 document.addEventListener('pause',e=>{if(e.target instanceof HTMLMediaElement&&prepared.get(e.target)?.settled!==false)e.target.preload='metadata';},true);
 document.addEventListener('play',e=>{if(e.target instanceof HTMLMediaElement)e.target.preload='auto';},true);
 function dispose(){if(stats.disposed)return;stats.disposed=true;abort.abort();iosObserver?.disconnect();deferredUnmute.clear();for(const surface of new Set(frameJobs.values())){cancelAnimationFrame(surface.raf);surface.jobs.clear();}frameJobs.clear();for(const el of new Set([...media,...document.querySelectorAll('video,audio')])){try{el.pause();el.removeAttribute('src');el.load();}catch{}}for(const ref of images){const im=ref.deref();if(im)im.removeAttribute('src');}images.clear();media.clear();}
 window.GameSimuMedia=Object.freeze({version,mobile,isIOS:ios,iosRevision,url,timeline:slug=>ios&&iosMedia.timelines?.[slug]?url(iosMedia.timelines[slug]).href:null,prepareVideo,forgetVideo,dispose,stats});window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();});
})();
