const badge=document.createElement('div');
badge.id='padStatus';
badge.setAttribute('role','status');
badge.style.cssText='position:fixed;left:50%;bottom:6vh;transform:translateX(-50%);z-index:2147483646;pointer-events:none;background:#101725f5;color:white;border:1px solid #769bd5;border-radius:16px;padding:12px 22px;text-align:center;font:500 clamp(13px,1.4vw,20px)/1.6 system-ui;width:max-content;max-width:84vw;box-shadow:0 6px 30px #0006';
badge.hidden=true;
document.body.append(badge);
const seen=new Set();
let timer;
function status(p,connected){
 if(!p||!/054c|dualshock|wireless controller|playstation|ps4/i.test(p.id)||/dualsense|ps5|0ce6/i.test(p.id))return;
 if(seen.has(p.index)===connected)return;
 if(connected)seen.add(p.index);else seen.delete(p.index);
 const name=/05c4|09cc|0ba0|dualshock|ps4/i.test(p.id)?'DUALSHOCK 4':'Controller';
 badge.textContent=name+(connected?' connected':' disconnected');
 if(connected){
 const hints=document.createElement('div');
 hints.style.color='#b9d8ff';
 hints.textContent='✕ Select   ·   ○ Back   ·   D-pad / Stick Move   ·   L1 / R1 Tabs   ·   Options Menu · L2 / R2 Games · □ Search · △ Library';
 badge.append(hints);
 }
 badge.hidden=false;
 clearTimeout(timer);
 timer=setTimeout(()=>badge.hidden=true,connected?4500:2000);
}
window.addEventListener('gamepadconnected',e=>status(e.gamepad,true));
window.addEventListener('gamepaddisconnected',e=>status(e.gamepad,false));
function sync(){try{for(const p of navigator.getGamepads?.()||[])if(p?.connected)status(p,true)}catch{}}
window.addEventListener('focus',sync);
sync();
