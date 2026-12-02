// Multi-bounce rendering runs away from the UI thread. Each worker owns one immutable BVH.
let nodes,tri,albedo,relief,settings,forward,right,up;
const stack=new Int32Array(96),PI=Math.PI;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const plus=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(a){const m=Math.sqrt(dot(a,a))||1;return [a[0]/m,a[1]/m,a[2]/m]}
function hit(o,d,limit,visibility=false){
 const ix=1/(d[0]||1e-12),iy=1/(d[1]||1e-12),iz=1/(d[2]||1e-12);let best=limit,which=-1,top=1;stack[0]=0;
 while(top){
  const j=stack[--top]*8;
  const x1=(nodes[j]-o[0])*ix,x2=(nodes[j+3]-o[0])*ix,y1=(nodes[j+1]-o[1])*iy,y2=(nodes[j+4]-o[1])*iy,z1=(nodes[j+2]-o[2])*iz,z2=(nodes[j+5]-o[2])*iz;
  if(Math.max(.0004,Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2))>Math.min(best,Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2)))continue;
  const a=nodes[j+6],b=nodes[j+7];
  if(b<0){stack[top++]=a;stack[top++]=-b;continue}
  for(let t=a*17,end=(a+b)*17;t<end;t+=17){
   if((!settings.roof&&tri[t+16]===2)||(visibility&&tri[t+15]===5))continue;
   const px=d[1]*tri[t+8]-d[2]*tri[t+7],py=d[2]*tri[t+6]-d[0]*tri[t+8],pz=d[0]*tri[t+7]-d[1]*tri[t+6],det=tri[t+3]*px+tri[t+4]*py+tri[t+5]*pz;
   if(Math.abs(det)<1e-8)continue;
   const tx=o[0]-tri[t],ty=o[1]-tri[t+1],tz=o[2]-tri[t+2],u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)continue;
   const qx=ty*tri[t+5]-tz*tri[t+4],qy=tz*tri[t+3]-tx*tri[t+5],qz=tx*tri[t+4]-ty*tri[t+3],v=(d[0]*qx+d[1]*qy+d[2]*qz)/det;if(v<0||v+u>1)continue;
   const distance=(tri[t+6]*qx+tri[t+7]*qy+tri[t+8]*qz)/det;if(distance>.0005&&distance<best){if(visibility)return true;best=distance;which=t}
  }
 }
 return visibility?false:[which,best]
}
const sun=unit([-.56,.90,.52]);
const lights=[[9.3,3,-1.7],[11.7,3,-2],[5.2,3,-5.4],[7.5,3,-5.5],[3.55,3,-2.2],[6.5,3,-2.2],[14,3,-5],[1,3,-9.5],[10,3,-9],[12,3,-8.65,1],[13.45,3,-9.95,1],[15.25,3,-8.6,1],[15.25,3,-10.15,1],[1,3,-5.7],[3.55,.35,-8.45,2],[7.15,.35,-8.45,2],[18.5,.5,-4.4],[1.9,.48,.66]];
function hemisphere(n){let t=unit(cross(n,Math.abs(n[1])>.96?[1,0,0]:[0,1,0])),b=cross(n,t),a=Math.random()*2*PI,r=Math.sqrt(Math.random());return plus(plus(n.map(v=>v*Math.sqrt(1-r*r)),t,Math.cos(a)*r),b,Math.sin(a)*r)}
function sky(d,night){const k=Math.max(0,d[1]);return night?[.021,.033,.065]:[.84-.43*k,.91-.23*k,1.00+.06*k]}
let guide,guideIndex;
function sample(o,d){
 let sum=[0,0,0],weight=[1,1,1],night=settings.night,glassCount=0;
 for(let bounce=0;bounce<4;bounce++){
  const [id,t]=hit(o,d,150);if(id<0){const env=sky(d,night);for(let c=0;c<3;c++)sum[c]+=weight[c]*env[c];break}
  let n=unit([tri[id+9],tri[id+10],tri[id+11]]);if(dot(n,d)>0)n=n.map(v=>-v);
  const p=plus(o,d,t),m=tri[id+15],base=[tri[id+12],tri[id+13],tri[id+14]];
  if(m===5&&glassCount++<12&&Math.random()>.045){
   const fr=.78*Math.pow(1-Math.abs(dot(n,d)),5);
   if(Math.random()>fr){o=plus(p,d,.002);bounce--;continue}
  }
  const tile=({1:1,2:0,3:2,4:3,7:5,8:4})[m];
  if(tile!==undefined){
   const top=Math.abs(n[1])>.58,side=!top&&Math.abs(n[0])>.6;let u=side?p[2]:p[0],v=top?p[2]:p[1];
   if(m===4&&Math.abs(n[0])>.16){u=p[2];v=p[0]}
   const freq=m===8?2.1:m===4?.53:.68;
   const i=4*((Math.floor(tile/3)*512+(Math.floor(v*freq*512)&511))*1536+(tile%3)*512+(Math.floor(u*freq*512)&511));
   const lum=(albedo[i]*.299+albedo[i+1]*.587+albedo[i+2]*.114)/255,mean=[.51,.82,.68,.27,.71,.35][tile];
   const f=.34+.66*Math.min(1.55,Math.max(.52,lum/mean));
   for(let c=0;c<3;c++)base[c]*=f;
   const tangent=side?[0,0,1]:[1,0,0],vertical=top?[0,0,1]:[0,1,0];
   n=unit(plus(plus(n,tangent,(relief[i]/127.5-1)*.58),vertical,(relief[i+1]/127.5-1)*.58));
  }
  if(bounce===0&&guide){
   guide[guideIndex]=t;guide[guideIndex+1]=n[0];guide[guideIndex+2]=n[1];guide[guideIndex+3]=n[2];
   guide[guideIndex+4]=.299*base[0]+.587*base[1]+.114*base[2];guide[guideIndex+5]=m;
  }
  if(m===6)n=unit([.046*Math.sin(p[0]*12+p[2]*8),1,.055*Math.sin(p[2]*13-p[0]*7)]);
  const origin=plus(p,n,.0035),color=base.map(v=>Math.min(.95,Math.pow(v,2.2))),local=[0,0,0];
  const L=unit(plus(sun,hemisphere(sun),.055)),nl=Math.max(0,dot(n,L));
  if(nl>0&&!night&&!hit(origin,L,90,true))for(let c=0;c<3;c++)local[c]+=nl*[2.1,1.83,1.43][c];
  if(settings.roof||night){
   // Sample only lamps close enough to contribute appreciably; geometry occludes each one.
   for(const lamp of lights){
    const v=[lamp[0]-p[0]+(Math.random()-.5)*.22,lamp[1]-p[1],lamp[2]-p[2]+(Math.random()-.5)*.22],dd=dot(v,v);
    if(dd>22||dd<.01)continue;const len=Math.sqrt(dd),ld=v.map(k=>k/len),cos=dot(n,ld);
    if(cos<=0||hit(origin,ld,len-.10,true))continue;
    const tint=lamp[3]===1?[1,.89,.74]:lamp[3]===2?[.12,.78,1]:[1,.67,.39],power=(night?4.1:1.32)*cos/(dd+.35);
    for(let c=0;c<3;c++)local[c]+=power*tint[c];
   }
  }
  const reflect=m===5||m===6,rough=m===6?.055:m===5?.008:m===2?.28:m===3?.35:.64;
  const fres=.035+.88*(1-Math.abs(dot(n,d)))**5,mirror=reflect||Math.random()<fres;
  for(let c=0;c<3;c++){
   sum[c]+=weight[c]*((reflect?m===6?.28:0:1)*color[c]*(local[c]+(night?.025:.065))+(m>8?(night?2.8:.85)*color[c]:0));
   weight[c]*=reflect?(m===6?[.61,.84,.90][c]:.88):(mirror?.76:color[c]);
  }
  d=mirror?unit(plus(plus(d,n,-2*dot(d,n)),hemisphere(n),rough*rough)):hemisphere(n);o=origin;
 }
 return sum
}
self.onmessage=({data})=>{
 if(data.scene){const sizes=new Uint32Array(data.scene,0,2);nodes=new Float32Array(data.scene,8,sizes[0]*8);tri=new Float32Array(data.scene,8+nodes.byteLength);albedo=data.albedo;relief=data.relief;return}
 if(data.camera){settings=data.camera;forward=unit(settings.target.map((t,i)=>t-settings.eye[i]));right=unit(cross(forward,[0,1,0]));up=cross(right,forward);return}
 const {x,y,w,h,width,height,pass}=data,pixels=new Float32Array(w*h*3),scale=Math.tan(settings.fov/2)*2/height;
 guide=pass<32?new Float32Array(w*h*6):null;
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){let dir=unit(plus(plus(forward,right,(x+i+Math.random()-width*.5)*scale),up,(height*.5-y-j-Math.random())*scale));guideIndex=(j*w+i)*6;const rgb=sample(settings.eye,dir);for(let c=0;c<3;c++)pixels[k++]=Math.min(8,rgb[c])}
 self.postMessage({x,y,w,h,width,height,pass,pixels,guide},guide?[pixels.buffer,guide.buffer]:[pixels.buffer])
};
