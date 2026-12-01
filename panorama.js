// The six square faces per image share a camera origin with the live model.
export class Panorama {
 constructor(stage) {
  this.stage=stage;
  this.layer=document.createElement('canvas');
  this.layer.className='panorama';
  this.layer.hidden=true;
  this.layer.setAttribute('aria-hidden','true');
  stage.querySelector('#world').after(this.layer);
  this.ctx=this.layer.getContext('2d',{alpha:false});
  this.key='';this.ready=false;this.image=null;
 }
 async load(id,night) {
  const key=id?id+'-'+(night?'night':'day'):'';
  if(key===this.key)return;
  this.key=key;this.ready=false;this.layer.hidden=true;this.image=null;
  if(!key)return;
  const image=new Image();
  image.src='assets/pano/'+key+'.webp';
  try{await image.decode()}catch{return}
  if(this.key!==key)return;
  const source=document.createElement('canvas');
  source.width=image.naturalWidth;source.height=image.naturalHeight;
  const ctx=source.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  this.image=ctx.getImageData(0,0,source.width,source.height).data;
  this.faceSize=source.height;this.ready=true;
 }
 orient(yaw,pitch,height,fov) {
  if(!this.ready||!this.image)return false;
  const w=Math.min(1280,Math.round(this.stage.clientWidth)),h=Math.max(1,Math.round(w*height/this.stage.clientWidth));
  if(this.layer.width!==w||this.layer.height!==h||!this.out){
   this.layer.width=w;this.layer.height=h;this.out=this.ctx.createImageData(w,h);
  }
  const f=h/(2*Math.tan(fov/2)),sn=Math.sin(yaw),cs=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const s=this.faceSize,row=s*6,pic=this.image,output=this.out.data;
  for(let j=0,k=0;j<h;j++){
   const up=(h/2-j-.5)/f,dy=-(sp+up*cp),forward=cp-up*sp;
   for(let i=0;i<w;i++,k+=4){
    const right=(i+.5-w/2)/f,dx=sn*forward+cs*right,dz=-cs*forward+sn*right;
    const ax=Math.abs(dx),ay=Math.abs(dy),az=Math.abs(dz);
    let face,u,v;
    if(az>=ax&&az>=ay){face=dz<0?0:2;u=(dz<0?dx:-dx)/az;v=dy/az}
    else if(ax>=ay){face=dx>0?1:3;u=(dx>0?dz:-dz)/ax;v=dy/ax}
    else{face=dy<0?4:5;u=dx/ay;v=(dy<0?-dz:dz)/ay}
    const fx=Math.max(0,Math.min(s-1.001,(u*.5+.5)*s-.5)),fy=Math.max(0,Math.min(s-1.001,(v*.5+.5)*s-.5));
    const ix=fx|0,iy=fy|0,a=fx-ix,b=fy-iy,p=(iy*row+face*s+ix)*4,p2=p+row*4;
    for(let c=0;c<3;c++)output[k+c]=(pic[p+c]*(1-a)+pic[p+4+c]*a)*(1-b)+(pic[p2+c]*(1-a)+pic[p2+4+c]*a)*b;
    output[k+3]=255;
   }
  }
  this.ctx.putImageData(this.out,0,0);this.layer.hidden=false;return true;
 }
}
