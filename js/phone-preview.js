if(window===top && location.hash==='#phone-preview' && matchMedia('(pointer:fine)').matches){
 const overlay=document.createElement('dialog');
 overlay.style.cssText='background:#070a10;color:white;border:none;padding:0;max-width:100vw;max-height:100dvh;width:100vw;height:100dvh;text-align:center';
 overlay.innerHTML='<button style="font:16px system-ui;border:none;border-radius:25px;padding:10px 25px;margin:12px">Rotate phone</button><iframe title="Phone preview" style="display:block;border:0;margin:auto;max-width:100%;max-height:calc(100dvh - 70px)" src="/?phone-preview=1" width="390" height="844" allow="autoplay;fullscreen"></iframe>';
 const frame=overlay.querySelector('iframe');
 overlay.querySelector('button').onclick=()=>{[frame.width,frame.height]=[frame.height,frame.width]};
 document.body.append(overlay);overlay.showModal();
}
