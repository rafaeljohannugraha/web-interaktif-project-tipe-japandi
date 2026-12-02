// Each photographic sample is normalized to its mean so the material palette stays consistent.
export async function loadMaterials(){
 const [atlas,relief,irradiance,environment,surfaceLight,surfaceNight]=await Promise.all(['materials.webp','relief.webp','irradiance.png','environment.webp','surface-light.png','surface-night.png'].map(async name=>{
  const image=new Image();image.src='assets/'+name;await image.decode();return image;
 }));
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),maps=[];
 for(let i=0;i<6;i++){
 ctx.drawImage(atlas,(i%3)*512,Math.floor(i/3)*512,512,512,0,0,256,256);
 const rgba=ctx.getImageData(0,0,256,256).data;let gray=new Float32Array(256*256),mean=0;
 for(let k=0;k<gray.length;k++){let v=(rgba[k*4]*.299+rgba[k*4+1]*.587+rgba[k*4+2]*.114);gray[k]=v;mean+=v}
 mean/=gray.length;for(let k=0;k<gray.length;k++)gray[k]=Math.max(.49,Math.min(1.59,gray[k]/mean));
 let chain=[gray];for(let n=128;n>=1;n>>=1){let next=new Float32Array(n*n),prev=chain.at(-1),p=n*2;for(let y=0;y<n;y++)for(let x=0;x<n;x++){let j=2*y*p+2*x;next[y*n+x]=(prev[j]+prev[j+1]+prev[j+p]+prev[j+p+1])*.25}chain.push(next)}
 maps.push(chain);
 }
 let prepared=null;
 const prepareCPU=()=>{
  if(prepared)return prepared;
  canvas.width=irradiance.width;canvas.height=irradiance.height;ctx.drawImage(irradiance,0,0);
  const probes=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  canvas.width=surfaceLight.width;canvas.height=surfaceLight.height;ctx.drawImage(surfaceLight,0,0);
  const bakedPixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  ctx.drawImage(surfaceNight,0,0);const nightPixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  prepared={probes,bakedPixels,nightPixels};return prepared;
 };
 return {atlas,maps,relief,irradiance,environment,surfaceLight,surfaceNight,prepareCPU};
}
