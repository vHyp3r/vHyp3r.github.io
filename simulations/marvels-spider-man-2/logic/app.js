const stage=document.querySelector('#stage');
const scene=document.querySelector('#scene');
const status=document.querySelector('#status');
const controls=document.querySelector('#controls');
const video=document.createElement('video');
const music=new Audio();
const click=new Audio();
video.hidden=true;
stage.append(video);
let screen='opening',disposed=false,ticket=0;

function button(label,action){
 const el=document.createElement('button');
 el.type='button';
 el.textContent=label;
 el.addEventListener('click',action);
 controls.append(el);
 return el;
}

function render(){
 controls.replaceChildren();
 if(screen==='opening'){
  status.textContent='Ready';
  button('Play',()=>{screen='playing';render();});
 }else if(screen==='playing'){
  status.textContent='Spider-Man 2 — native menu preview';
  scene.animate([{filter:'brightness(.92)'},{filter:'brightness(1.08)'},{filter:'brightness(.92)'}],{duration:2600,iterations:Infinity});
  button('Close',()=>{screen='opening';render();});
 }
 window.dispatchEvent(new CustomEvent('screenchange',{detail:{screen}}));
}

window.simulation={
 ready:true,
 stage,
 video,
 music,
 click,
 unlockAudio(){},
 input:{action(name){if(name==='confirm'&&screen==='opening'){screen='playing';render();}else if(name==='back'||name==='escape'){screen='opening';render();}}},
 get screen(){return screen;}
};

window.addEventListener('keydown',e=>{
 if(e.key==='Enter'||e.key===' ') {e.preventDefault(); if(screen==='opening'){screen='playing';render();}}
 if(e.key==='Escape'||e.key==='Backspace'){screen='opening';render();}
});

render();
