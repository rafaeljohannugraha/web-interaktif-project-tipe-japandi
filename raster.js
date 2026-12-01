// Depth-buffer rendering for browsers without WebGL. Surfaces are shaded after visibility is resolved.
import {surfaceUV} from './baked-uv.js';
import {vertices as mesh} from './model.js';
const STRIDE=11,STEP=33,COUNT=mesh.length/STEP;
const size=128,mask=127;
function textures(){
 let seed=31339;function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 let out=Array.from({length:11},()=>new Uint8Array(size*size));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 let i=y*size+x,rand=random()-.5,u=x/size,w=y/size;
 const grain=Math.sin(y*.56+.64*Math.sin(u*6.283)+.35*Math.sin(u*12.566+y*.016));
 out[0][i]=240;out[1][i]=241+rand*13;out[2][i]=218+grain*12+Math.cos(y*.22+Math.sin(u*6.283)) *7+rand*6;
 out[3][i]=x<1||y<1?199:241+rand*6;
 const phase=(u+(.5*(y>>5)%1))*4%1;out[4][i]=200+29*Math.sin(phase*Math.PI)-((y%32)<2?32:0)+rand*11;
 out[5][i]=245;let waves=(Math.sin(6.283*(u*3+w*2)+.65*Math.sin(w*12.566))+Math.sin(6.283*(u-w*4)+Math.sin(u*12.566)))*.5;
 out[6][i]=192+48*Math.pow(Math.abs(waves),3)+7*Math.sin(w*12.566);out[7][i]=232+rand*24;out[8][i]=238+rand*9+(x%3===0?3:0);out[9][i]=250;out[10][i]=250;
 }
 return out;
}
function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,W,H,buffer,ids,id){
 let det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(det)<.0001)return;
 let x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5));
 let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));
 if(x1<x0||y1<y0)return;
 let inv=1/det,uX=(cy-ay)*inv,uY=-(cx-ax)*inv,vX=-(by-ay)*inv,vY=(bx-ax)*inv;
 let u0=(x0+.5-ax)*uX+(y0+.5-ay)*uY,v0=(x0+.5-ax)*vX+(y0+.5-ay)*vY;
 const zU=bz-az,zV=cz-az,zX=zU*uX+zV*vX;
 for(let y=y0;y<=y1;y++,u0+=uY,v0+=vY){
 let u=u0,v=v0,z=az+zU*u+zV*v,j=y*W+x0;
 for(let x=x0;x<=x1;x++,j++,u+=uX,v+=vX,z+=zX){
 if(u>=-.0000001&&v>=-.0000001&&u+v<=1.0000001&&z>buffer[j]){buffer[j]=z;if(ids)ids[j]=id}
 }}
}
const sun=[-.487,.736,.471];
export function fallbackRenderer(canvas,view,materials){
 // Each chart is planar. Interpolate its texture coordinates in world space after depth testing.
 const charts=new Float32Array(COUNT*5), lightWidth=materials.surfaceLight.width, lightHeight=materials.surfaceLight.height;
 for(let id=0;id<COUNT;id++){
  const start=id*STEP,n=[0,1,2].map(a=>Math.abs(mesh[start+3+a])),axis=n.indexOf(Math.max(...n));
  charts[id*5]=axis;
  [0,1,2].filter(a=>a!==axis).forEach((component,j)=>{
   const world=[0,1,2].map(v=>mesh[start+v*STRIDE+component]);
   const tex=[0,1,2].map(v=>surfaceUV[id*6+v*2+j]*(j?lightHeight:lightWidth)/65535-.5);
   const lo=Math.min(...world),span=Math.max(...world)-lo;
   const scale=span>1e-7?(Math.max(...tex)-Math.min(...tex))/span:0;
   charts[id*5+1+2*j]=scale;charts[id*5+2+2*j]=Math.min(...tex)-lo*scale;
  });
 }
 const dayData=materials.bakedPixels,nightData=materials.nightPixels;
 // Depth-tested room captures complement the diffuse bake on devices without WebGL.
 const env=document.createElement('canvas');env.width=2048;env.height=1024;
 const envCtx=env.getContext('2d',{willReadFrequently:true});
 envCtx.drawImage(materials.roomLight,0,0,env.width,env.height);
 const photo=envCtx.getImageData(0,0,env.width,env.height).data;
 const centers=[[15.15,1.65,-1.65],[15.35,1.85,-9.85],[11.87,1.85,-2.15],[8.54,1.85,-5.13],[11.7,1.85,-3.8],[9.37,1.85,-7.72],[2.67,1.85,-3.46]];
 const depthLookup=Float32Array.from({length:256},(_,i)=>2**((i-40)/44)-1);
 function captureIndex(x,q){
  if(x>1.9&&x<5.05&&q>-.1&&q<4.16)return 6;
  if(x>1.9&&x<9.04&&q>4.04&&q<11.1)return 3;
  if(x>=9&&x<11.1&&q>7&&q<11.1)return 5;
  if(x>11&&x<16.1&&q>7&&q<11.1)return 1;
  if(x>=10.95&&x<16.1&&q>3&&q<7.06)return 4;
  if(q>-.12&&q<4.15&&x>7.95&&x<12.6)return 2;
  return 0;
 }
 const ctx=canvas.getContext('2d',{alpha:true}),tex=textures();let W=0,H=0,img,depth,ids,glass,blockShadowKey='';const sm=512,S=new Float32Array(sm*sm);
 const light=view([-11,31,14],[9,0,-5]),ss=sm/38;
 const scaleY=(p,g,r)=>g>.5?.2+(p-.2)*r:p;
 let A=new Float32Array(9),B=new Float32Array(12);
 function shadow(roof,rise){
 S.fill(-200);for(let i=0;i<mesh.length;i+=STEP){let g=mesh[i+10];if(g===3||mesh[i+9]===5||g===2&&!roof)continue;
 for(let j=0;j<3;j++){let off=i+j*STRIDE,x=mesh[off],y=scaleY(mesh[off+1],g,rise),z=mesh[off+2];
 A[j*3]=(light[0]*x+light[4]*y+light[8]*z+light[12])*ss+sm*.5;
 A[j*3+1]=-(light[1]*x+light[5]*y+light[9]*z+light[13])*ss+sm*.5;
 A[j*3+2]=light[2]*x+light[6]*y+light[10]*z+light[14];}
 triangle(...A,sm,sm,S,null,0);
 }}
 const lamps=[[9.6,2.82,-1.7,1.1],[4.9,2.7,-5.6,1.25],[14,2.8,-4.8,1.3],[3.5,2.85,-2,.88],[6.5,2.85,-2,.88],[1,2.8,-9,.74],[10,2.8,-9,.8],[1,2.8,-5.5,.74]];
 return function draw({eye,target,roof,rise,night,fov,time}){
 if(canvas.width!==W||canvas.height!==H){W=canvas.width;H=canvas.height;img=ctx.createImageData(W,H);depth=new Float32Array(W*H);ids=new Int32Array(W*H);glass=new Float32Array(W*H)}
 let key=roof+':'+Math.round(rise*3);if(blockShadowKey!==key){shadow(roof,rise);blockShadowKey=key}
 depth.fill(0);glass.fill(0);ids.fill(-1);let viewMat=view(eye,target),F=H*.5/Math.tan(fov/2),near=.055;
 for(let i=0,id=0;i<mesh.length;i+=STEP,id++){
 let group=mesh[i+10];if(group===2&&!roof)continue;
 let n=0;for(let j=0;j<3;j++){let off=i+j*STRIDE,x=mesh[off],y=scaleY(mesh[off+1],group,rise),z=mesh[off+2];
 A[3*j]=viewMat[0]*x+viewMat[4]*y+viewMat[8]*z+viewMat[12];A[3*j+1]=viewMat[1]*x+viewMat[5]*y+viewMat[9]*z+viewMat[13];A[3*j+2]=-(viewMat[2]*x+viewMat[6]*y+viewMat[10]*z+viewMat[14]);if(A[3*j+2]>near)n++}
 if(!n)continue;let arr=A,count=3;
 if(n<3){count=0;for(let j=0;j<9;j+=3){let k=(j+3)%9,za=A[j+2],zb=A[k+2];if(za>near){B[count++]=A[j];B[count++]=A[j+1];B[count++]=za}
 if((za>near)!==(zb>near)){let t=(near-za)/(zb-za);B[count++]=A[j]+(A[k]-A[j])*t;B[count++]=A[j+1]+(A[k+1]-A[j+1])*t;B[count++]=near}}
 arr=B;count/=3}
 for(let j=0;j<count*3;j+=3){let z=1/arr[j+2];arr[j]=W*.5+arr[j]*F*z;arr[j+1]=H*.5-arr[j+1]*F*z;arr[j+2]=z}
 for(let k=1;k<count-1;k++)triangle(arr[0],arr[1],arr[2],arr[k*3],arr[k*3+1],arr[k*3+2],arr[k*3+3],arr[k*3+4],arr[k*3+5],W,H,group===3||mesh[i+9]===5?glass:depth,group===3||mesh[i+9]===5?null:ids,id);
 }
 let pix=img.data;
 for(let y=0,j=0;y<H;y++){let rayY=(H*.5-y-.5)/F;
 let ax=rayY*viewMat[1]-viewMat[2],ay=rayY*viewMat[5]-viewMat[6],az=rayY*viewMat[9]-viewMat[10];
 for(let x=0;x<W;x++,j++){let id=ids[j],k=j*4;if(id<0){pix[k+3]=0;continue}
 let i=id*STEP,z=1/depth[j],rayX=(x+.5-W*.5)/F,wx=eye[0]+z*(viewMat[0]*rayX+ax),wy=eye[1]+z*(viewMat[4]*rayX+ay),wz=eye[2]+z*(viewMat[8]*rayX+az);
 let nx=mesh[i+3],ny=mesh[i+4],nz=mesh[i+5],type=mesh[i+9]|0;
 let u=Math.abs(ny)>.6?wx:Math.abs(nx)>.6?wz:wx,v=Math.abs(ny)>.6?wz:wy;
 let scale=type===3?1.67:type===4?.85:type===2?.83:type===6?.63:1.7;
 let U=(u*128*scale)|0,V=(v*128*scale)|0;if(type===6){U+=Math.floor(time*1.3);V+=Math.floor(time*.5)}
 let tn=tex[type][((V&mask)<<7)+(U&mask)]/238;
 const mi=type===1?1:type===2?0:type===3?2:type===4?3:type===8?4:type===7&&ny>.8?5:-1;
 if(mi>=0){
 const mip=Math.min(5,Math.max(0,Math.floor(Math.log2(Math.max(1,z*(type===8?2:.71)*256/F))))),N=256>>mip,K=N-1,scale=type===4?.53:type===8?2.1:.68;
 if(type===4){u=Math.abs(nx)>.16?wz:wx;v=Math.abs(nx)>.16?wx:wz}
 const t=materials.maps[mi][mip][(((v*N*scale)|0)&K)*N+(((u*N*scale)|0)&K)];
 tn=1+(tn-1)*.28+(t-1)*(type===4?.9:type===2?.76:.57);
 }
 if(type===2&&ny>.8){let board=v*5.6-Math.floor(v*5.6);if(board<.018)tn*=.8}
 let sx=((light[0]*wx+light[4]*wy+light[8]*wz+light[12])*ss+sm*.5)|0,sy=(-(light[1]*wx+light[5]*wy+light[9]*wz+light[13])*ss+sm*.5)|0;
 let lit=1;if(sx>1&&sy>1&&sx<sm-2&&sy<sm-2){let lz=light[2]*wx+light[6]*wy+light[10]*wz+light[14]+.18,ix=sy*sm+sx;lit=((S[ix]<lz)+(S[ix+1]<lz)+(S[ix+sm]<lz)+(S[ix+sm+1]<lz))*.25}
 let nl=Math.max(0,nx*sun[0]+ny*sun[1]+nz*sun[2]);const ix=Math.max(0,Math.min(92,Math.round((wx+nx*.15+2)*4))),iz=Math.max(0,Math.min(60,Math.round((2-wz-nz*.15)*4))),iy=Math.max(0,Math.min(24,Math.round((wy+ny*.15-.035)*4)));
 let ambient=materials.probes[4*((Math.floor(iy/5)*61+iz)*465+(iy%5)*93+ix)+(roof?0:1)]/255;
 let amb=.49+.34*ambient+.063*ny,sunlit=(.08+.52*lit)*nl;
 let ao=0,edge=.0019;for(let dj of [-3,3,-W*3,W*3]){let delta=depth[j+dj]-depth[j];if(delta>edge&&delta<.09)ao++}let oc=1-ao*.027;
 let rr=(amb*.98+sunlit*1.12)*oc,gg=(amb+sunlit*1.01)*oc,bb=(amb*1.035+sunlit*.88)*oc;
 if(night>.008){
 let home=0;for(let L=0;L<lamps.length;L++){let l=lamps[L],dx=wx-l[0],dy=wy-l[1],dz=wz-l[2];home+=l[3]/(l[3]+dx*dx+dy*dy+dz*dz)}
 let c1=(wx-12.4)**2+(wy-2.7)**2+(wz+9.4)**2,c2=(wx-15.2)**2+(wy-2.7)**2+(wz+9.3)**2,cl=1.8/(1.8+c1)+1.7/(1.7+c2);
 let ga=.5/(.5+(wx-1.9)**2+(wy-.4)**2+(wz-.66)**2)+.5/(.5+(wx-7.9)**2+(wy-.4)**2+(wz-.7)**2);
 rr+=(.13+.82*home+.96*cl+ga-rr)*night;gg+=(.16+.63*home+.91*cl+ga*.70-gg)*night;bb+=(.24+.38*home+.78*cl+ga*.4-bb)*night;
 }
 if(roof&&type<9&&type!==5&&type!==6){
  const t=id*5,a=charts[t],px=(a===0?wy:wx)*charts[t+1]+charts[t+2],py=(a===2?wy:wz)*charts[t+3]+charts[t+4];
  const ix=Math.max(0,Math.min(lightWidth-2,Math.floor(px))),iy=Math.max(0,Math.min(lightHeight-2,Math.floor(py)));
  const at=4*(iy*lightWidth+ix),row=4*lightWidth,fx=px-ix,fy=py-iy;
  const sample=(data,c)=>((data[at+c]*(1-fx)+data[at+4+c]*fx)*(1-fy)+(data[at+row+c]*(1-fx)+data[at+row+4+c]*fx)*fy)/155;
  const illumination=c=>night<=0?sample(dayData,c):night>=1?sample(nightData,c):sample(dayData,c)*(1-night)+sample(nightData,c)*night;
  rr=.10*rr+.90*illumination(0);gg=.10*gg+.90*illumination(1);bb=.10*bb+.90*illumination(2);
 }
 let red=mesh[i+6]*255*rr*tn,green=mesh[i+7]*255*gg*tn,blue=mesh[i+8]*255*bb*tn;
 if(type===6){let c=.10+night*.21;red+=20*c;green+=80*c;blue+=89*c}
 if(type>8){red+=(255-red)*night*.9;green+=((type===9?210:250)-green)*night*.9;blue+=((type===9?160:255)-blue)*night*.9}
 if(roof&&type!==5){
  const id=captureIndex(wx,-wz),center=centers[id],dx=wx-center[0],dy=wy-center[1],dz=wz-center[2];
  const dist=Math.sqrt(dx*dx+dy*dy+dz*dz),facing=-(dx*nx+dy*ny+dz*nz)/Math.max(.001,dist);
  if(facing>.025){
   const xx=Math.min(511,Math.max(0,(.5+Math.atan2(dx,-dz)/(2*Math.PI))*512-.5));
   const yy=Math.min(255,Math.max(0,(.5-Math.asin(Math.max(-1,Math.min(1,dy/dist)))/Math.PI)*256-.5));
   const px=Math.min(510,Math.floor(xx)),py=Math.min(254,Math.floor(yy)),fx=xx-px,fy=yy-py;
   const at=((Math.floor(id/4)*256+py)*env.width+(id%4)*512+px)*4,row=env.width*4,phase=row*512;
   const predicted=depthLookup[photo[at+(fx>.5?4:0)+(fy>.5?row:0)+3]];
   const confidence=Math.min(1,Math.max(0,(3.4-Math.abs(predicted-dist)/(.025+.019*dist))/2.4))*Math.min(1,(facing-.025)/.175);
   if(confidence>0){
    const color=(offset,c)=>{const i=at+offset+c;return (photo[i]*(1-fx)+photo[i+4]*fx)*(1-fy)+(photo[i+row]*(1-fx)+photo[i+row+4]*fx)*fy};
    const channel=c=>night<=0?color(0,c):night>=1?color(phase,c):color(0,c)*(1-night)+color(phase,c)*night;
    const weight=confidence*(type===6?.56:.89),detail=1+.30*(Math.max(.76,Math.min(1.25,tn))-1);
    red+=(channel(0)*detail-red)*weight;green+=(channel(1)*detail-green)*weight;blue+=(channel(2)*detail-blue)*weight;
   }
  }
 }
 if(glass[j]>depth[j]+.00001){red=red*.86+24;green=green*.86+29;blue=blue*.86+30}
 pix[k]=red;pix[k+1]=green;pix[k+2]=blue;pix[k+3]=255;
 }}
 ctx.putImageData(img,0,0);
 };
}
