export function validateConfig(c){
 if(c.version!==2||!c.reference||c.reference.width<=0||c.reference.height<=0||!c.screens.title)throw new Error('Invalid screen configuration');
 for(const [id,s] of Object.entries(c.screens)){
  if(!s.image||!Array.isArray(s.controls))throw new Error(`Missing screen resource: ${id}`);
  for(const b of [...s.controls,...(s.unsupported||[])]){const [x,y,w,h]=b.rect;if(!b.id||!b.label||[x,y,w,h].some(n=>!Number.isFinite(n))||x<0||y<0||w<=0||h<=0||x+w>c.reference.width||y+h>c.reference.height)throw new Error(`Invalid control ${id}/${b.id}`);}
  if(s.transition&&(!c.media[s.transition]||!s.onComplete))throw new Error(`Invalid transition ${id}`);
  if(s.idle&&!c.media[s.idle])throw new Error(`Invalid idle loop ${id}`);
 }
 return c;
}
