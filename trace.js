// The presentation stays responsive while small image tiles converge in background workers.
let assets;
async function loadAssets(){
 if(!assets){
  const pixels=async name=>{const image=new Image();image.src='assets/'+name;await image.decode();
   const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const g=c.getContext('2d');g.drawImage(image,0,0);return g.getImageData(0,0,c.width,c.height).data};
  assets=Promise.all([fetch('assets/scene.bin').then(r=>{if(!r.ok)throw Error('scene');return r.arrayBuffer()}),pixels('materials.webp'),pixels('relief.webp')]).catch(e=>{assets=null;throw e});
 }
 return assets
}
function encoded(x){const t=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return 255*Math.pow(Math.max(0,Math.min(1,t)),1/2.2)}
export async function renderPhoto(canvas,camera,signal,status,onError){
 const [scene,albedo,relief]=await loadAssets();if(signal.aborted)return;
 const workers=[],ctx=canvas.getContext('2d'),aspect=canvas.clientWidth/canvas.clientHeight;
 const full=Math.max(320,Math.min(1920,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.5))));
 const widths=[Math.min(full,320),full];let step=0,pass=0,pending=0,tiles=[],i=0,accum;
 const stop=()=>workers.forEach(w=>w.terminate());signal.addEventListener('abort',stop,{once:true});
 function prepare(){
  const width=widths[step],height=Math.round(width/aspect);
  const preview=document.createElement('canvas');if(step){preview.width=canvas.width;preview.height=canvas.height;preview.getContext('2d').drawImage(canvas,0,0)}
  canvas.width=width;canvas.height=height;if(step)ctx.drawImage(preview,0,0,width,height);
  accum=new Float32Array(width*height*3);tiles=[];
  for(let y=0;y<height;y+=24)for(let x=0;x<width;x+=32)tiles.push({x,y,w:Math.min(32,width-x),h:Math.min(24,height-y),width,height});
  tiles.sort((a,b)=>Math.hypot(a.x-width*.5,a.y-height*.5)-Math.hypot(b.x-width*.5,b.y-height*.5));i=0;pass=0
 }
 function dispatch(w){if(i<tiles.length){pending++;w.postMessage({...tiles[i++],pass})}}
 function receive(w,{data:t}){
  if(signal.aborted)return;pending--;const image=ctx.createImageData(t.w,t.h);let k=0;
  for(let y=0;y<t.h;y++)for(let x=0;x<t.w;x++){
   const p=3*((t.y+y)*t.width+t.x+x),source=3*(y*t.w+x);
   for(let c=0;c<3;c++)accum[p+c]+=t.pixels[source+c];
  }
  // A small normal-, depth- and albedo-guided filter suppresses early Monte Carlo noise.
  const exposure=camera.night?.94:.76,extent=pass<9?2:1,g=t.guide;
  for(let y=0;y<t.h;y++)for(let x=0;x<t.w;x++,k++){
   const p=3*((t.y+y)*t.width+t.x+x),gi=k*6;let r=accum[p],b=accum[p+2],green=accum[p+1],weight=1;
   if(g&&g[gi]>0)for(let dy=-extent;dy<=extent;dy++)for(let dx=-extent;dx<=extent;dx++){
    if((!dx&&!dy)||x+dx<0||x+dx>=t.w||y+dy<0||y+dy>=t.h)continue;
    const ng=gi+6*(dy*t.w+dx);
    if(g[ng+5]!==g[gi+5]||Math.abs(g[ng]-g[gi])>.09+.025*g[gi])continue;
    const angle=g[ng+1]*g[gi+1]+g[ng+2]*g[gi+2]+g[ng+3]*g[gi+3];
    if(angle<.88)continue;
    const w=1/(1+.45*(dx*dx+dy*dy)+24*Math.abs(g[ng+4]-g[gi+4])+12*(1-angle)),at=p+3*(dy*t.width+dx);
    weight+=w;r+=w*accum[at];green+=w*accum[at+1];b+=w*accum[at+2];
   }
   const f=exposure/(weight*(pass+1)),dst=k*4;
   image.data[dst]=encoded(r*f);image.data[dst+1]=encoded(green*f);image.data[dst+2]=encoded(b*f);image.data[dst+3]=255
  }
  ctx.putImageData(image,t.x,t.y);dispatch(w);
  if(pending===0&&i===tiles.length){
   if(step===0){step++;prepare()}else pass++;
   status('Render HD · '+(pass?pass+' sampel':'memperhalus gambar'));
   if(pass>=128){stop();return}
   i=0;workers.forEach(dispatch)
  }
 }
 try{
  prepare();const count=Math.min(5,Math.max(1,(navigator.hardwareConcurrency||4)-1));
  for(let j=0;j<count;j++){
   const w=new Worker(new URL('./trace-worker.js',import.meta.url));workers.push(w);
   w.onerror=()=>{if(!signal.aborted){stop();onError()}};w.onmessage=e=>receive(w,e);
   w.postMessage({scene,albedo,relief});w.postMessage({camera});dispatch(w)
  }
 }catch(e){stop();throw e}
}
