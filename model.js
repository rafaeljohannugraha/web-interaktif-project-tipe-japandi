import {walls,windows,doors,floors} from './project.js';
// Coordinates in the modelling functions follow the plan (x, q), with h as elevation.
const color=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const mat=(hex,id=0)=>[...color(hex),id];
const plaster=mat('eee9df',1),wood=mat('ac7b50',2),oak=mat('c6a079',2),tile=mat('c8c1b1',3),steel=mat('373b37'),roofTile=mat('333639',4),glass=mat('b3d4d2',5),water=mat('47a8a7',6),leaf=mat('627c4a',7),leaf2=mat('839b5b',7),fabric=mat('e0d7c6',8),olive=mat('8b9278',8),stone=mat('b5ad9d',1),cream=mat('eadfbd'),glow=mat('ffedc6',9),cool=mat('e9f6fa',10),ceramic=mat('efeee5'),black=mat('383b38'),metal=mat('888c86'),sand=mat('d5cbb4',1);
const data=[], blockers=[],v=(x,q,h)=>[x,h,-q];
let group=1,seed=86;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function tri(a,b,c,m,n){
 const u=b.map((t,i)=>t-a[i]),w=c.map((t,i)=>t-a[i]);const cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];n=n||cross.map(t=>t/(Math.hypot(...cross)||1));
 for(const p of [a,b,c]) data.push(...p,...n,...m,group);
}
function quad(a,b,c,d,m,n){tri(a,b,c,m,n);tri(a,c,d,m,n)}
function box(x,q,w,d,y,h,m){
 let a=v(x,q,y),b=v(x+w,q,y),c=v(x+w,q+d,y),e=v(x,q+d,y),A=v(x,q,y+h),B=v(x+w,q,y+h),C=v(x+w,q+d,y+h),E=v(x,q+d,y+h);
 quad(A,B,C,E,m,[0,1,0]);quad(a,e,c,b,m,[0,-1,0]);quad(a,b,B,A,m,[0,0,1]);quad(b,c,C,B,m,[1,0,0]);quad(c,e,E,C,m,[0,0,-1]);quad(e,a,A,E,m,[-1,0,0]);
}
function cyl(x,q,y,r,h,m,rt=r,n=18){
 for(let i=0;i<n;i++){
  let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,ux=Math.cos(a),uz=Math.sin(a),vx=Math.cos(b),vz=Math.sin(b);
  let A=v(x+r*ux,q+r*uz,y),B=v(x+r*vx,q+r*vz,y),C=v(x+rt*vx,q+rt*vz,y+h),D=v(x+rt*ux,q+rt*uz,y+h);
  quad(A,D,C,B,m,[Math.cos((a+b)/2),0,-Math.sin((a+b)/2)]);tri(v(x,q,y+h),D,C,m,[0,1,0])
 }
}
function ellipsoid(x,q,y,rx,rz,ry,m,n=12,k=6){
 const pt=(a,b)=>v(x+rx*Math.cos(a)*Math.sin(b),q+rz*Math.sin(a)*Math.sin(b),y+ry*Math.cos(b));
 for(let i=0;i<n;i++)for(let j=0;j<k;j++){let a=i*6.2832/n,b=(i+1)*6.2832/n,c=j*Math.PI/k,d=(j+1)*Math.PI/k;
 const norm=[Math.cos((a+b)/2)*Math.sin((c+d)/2)/rx,Math.cos((c+d)/2)/ry,-Math.sin((a+b)/2)*Math.sin((c+d)/2)/rz];let len=Math.hypot(...norm);quad(pt(a,c),pt(a,d),pt(b,d),pt(b,c),m,norm.map(t=>t/len))}
}

// Rounded edges on upholstered pieces preserve the silhouette at eye height.
function cushion(x,q,w,d,y,h,m){
 const rx=Math.min(.075,w*.14),rd=Math.min(.07,d*.14),rh=Math.min(.06,h*.22),rings=[];
 const ring=(sh,at)=>{let pts=[];for(let c=0;c<4;c++){let cx=x+(c===1||c===2?w-rx:rx),cq=q+(c>=2?d-rd:rd);for(let j=0;j<=4;j++){let a=(-Math.PI+c*Math.PI*.5)+j*Math.PI/8;pts.push(v(cx+rx*sh*Math.cos(a),cq+rd*sh*Math.sin(a),at))}}return pts};
 for(let step=0;step<=4;step++){let a=step*Math.PI/8;rings.push(ring(.02+.98*Math.sin(a),y+rh-rh*Math.cos(a)))}
 for(let step=0;step<=4;step++){let a=step*Math.PI/8;rings.push(ring(.02+.98*Math.cos(a),y+h-rh+rh*Math.sin(a)))}
 for(let i=0;i<rings[0].length;i++){let j=(i+1)%rings[0].length;for(let k=1;k<rings.length;k++){let A=rings[k-1][i],B=rings[k-1][j],C=rings[k][j],D=rings[k][i];
 let u=B.map((t,n)=>t-A[n]),l=D.map((t,n)=>t-A[n]);let normal=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]],mag=Math.hypot(...normal)||1;
 quad(A,B,C,D,m,normal.map(t=>t/mag))}
 tri(v(x+w/2,q+d/2,y+h),rings.at(-1)[i],rings.at(-1)[j],m,[0,1,0]);}
}
function palm(x,q,s){
 cyl(x,q,0,.105*s,2.80*s,mat('977a59',2),.075*s,12);
 for(let i=0;i<12;i++){let a=i*2.399,rx=Math.cos(a),rz=Math.sin(a),scale=s*(.78+rand()*.34),high=2.66*s;
 for(let k=1;k<=14;k++){let t=k/14,at=1.98*scale*t,up=high+(.81*Math.sin(t*2.83)-t*.13)*scale;
 let stem=v(x+rx*at,q+rz*at,up);
 for(let side of [-1,1]){let breadth=(.29*Math.sin(Math.PI*t)+.09)*scale;
 let next=v(x+rx*(at+.13*scale),q+rz*(at+.13*scale),up+.03*scale);
 let tip=v(x+rx*(at+.23*scale)-rz*side*breadth,q+rz*(at+.23*scale)+rx*side*breadth,up-(.05+.65*breadth)*scale);
 tri(stem,tip,next,(k+i)%4===0?leaf2:leaf,[rx*.23,.91,-rz*.23]);}
 }}
}

function block(x,q,w,d){blockers.push([x,q,x+w,q+d])}
function plant(x,q,s=1,pot=true){
 if(pot)cyl(x,q,.2,.18*s,.38*s,mat('bcae96',1),.235*s);
 let base=pot?.2+.34*s:.02;
 for(let i=0;i<16;i++){let a=rand()*6.283,h=(.48+rand()*.57)*s,r=(.21+rand()*.35)*s,dx=Math.cos(a),dq=Math.sin(a),w=(.045+rand()*.06)*s;
 let A=v(x,q,base),B=v(x+dx*r*.58-dq*w,q+dq*r*.58+dx*w,base+h*.82),C=v(x+dx*r,q+dq*r,base+h),D=v(x+dx*r*.58+dq*w,q+dq*r*.58-dx*w,base+h*.82),M=v(x+dx*r*.53,q+dq*r*.53,base+h*.87);
 const m=i%3?leaf:leaf2;tri(A,B,M,m,[dx*.6,.8,-dq*.6]);tri(B,C,M,m,[dx*.6,.8,-dq*.6]);tri(A,M,D,m,[dx*.4,.91,-dq*.4]);tri(M,C,D,m,[dx*.4,.91,-dq*.4]);}
}
function wallSpan(axis,f,a,b,y,h,m,t=.13){
 if(b<=a)return;
 if(axis==='a')box(a,f-t/2,b-a,t,y,h,m);else box(f-t/2,a,t,b-a,y,h,m);
}
function framed(axis,f,a,b,sill,panels){
 let top=2.72;wallSpan(axis,f,a,b,.2,sill-.2,plaster);wallSpan(axis,f,a,b,top,3.7-top,plaster);
 wallSpan(axis,f,a,b,sill,.055,steel,.09);wallSpan(axis,f,a,b,top-.052,.052,steel,.09);
 for(let i=0;i<=panels;i++){let p=a+(b-a)*i/panels;wallSpan(axis,f,p-.018,p+.018,sill,top-sill,steel,.065)}
 group=3;wallSpan(axis,f,a+.02,b-.02,sill+.05,top-sill-.10,glass,.013);group=1;
 if(axis==='a')block(a,f-.065,b-a,.13);else block(f-.065,a,.13,b-a);
}
function roofGable(x0,q0,x1,q1,ridge,alongQ){
 let half=alongQ?(x1-x0)/2:(q1-q0)/2;let edge=ridge-half*Math.tan(Math.PI/6);
 const P=(u,l,h)=>alongQ?v((x0+x1)/2+u,l,h):v(l,(q0+q1)/2+u,h);
 let a=alongQ?q0:x0,b=alongQ?q1:x1;
 for(let side of [-1,1]){let e=half*side;
 let n=alongQ?[side*.5,.866,0]:[0,.866,-side*.5];
 quad(P(e,a,edge),P(0,a,ridge),P(0,b,ridge),P(e,b,edge),roofTile,n);
 quad(P(e,a,edge-.12),P(e,a,edge),P(e,b,edge),P(e,b,edge-.12),wood);
 quad(P(e,a,edge),P(e,a,edge-.12),P(0,a,ridge-.12),P(0,a,ridge),oak);
 quad(P(e,b,edge),P(0,b,ridge),P(0,b,ridge-.12),P(e,b,edge-.12),oak);
 quad(P(e,a,edge-.12),P(e,b,edge-.12),P(0,b,ridge-.12),P(0,a,ridge-.12),wood,[0,-1,0]);}
 for(const l of [a+.23,b-.23]){tri(P(-half+.2,l,edge-.08),P(half-.2,l,edge-.08),P(0,l,ridge-.16),plaster,alongQ?[0,0,l===a+.23?1:-1]:[l===a+.23?-1:1,0,0])}
}
function chair(x,q,back=1){box(x-.23,q-.22,.46,.44,.61,.09,oak);for(let dx of [-.17,.15])for(let dq of [-.16,.14])box(x+dx,q+dq,.045,.045,.2,.42,wood);box(x-.225,q+back*.185-.027,.45,.054,.68,.34,wood);box(x-.2,q-.19,.4,.38,.70,.045,fabric)}
function table(x,q,w,d,h=.76){box(x,q,w,d,.2+h-.07,.08,oak);for(let i of [.09,w-.14])for(let j of [.08,d-.12])box(x+i,q+j,.055,.055,.2,h-.06,wood);block(x,q,w,d)}
function bed(x,q,w,len){
 box(x,q,w,len,.25,.28,wood);cushion(x+.025,q+.025,w-.05,len-.05,.53,.22,fabric);drape(x+.025,q+.08,w-.05,len*.55,.786,mat('918679',8));box(x-.03,q+len-.08,w+.06,.09,.2,1.0,wood);
 for(let i=0;i<(w>1.35?2:1);i++){let pw=(w-.13)/(w>1.35?2:1);ellipsoid(x+.065+pw*(i+.5),q+len-.44,.85,pw*.45,.25,.115,fabric,20,10)}
 block(x,q,w,len)
}
function cabinet(x,q,w,d,h){box(x,q,w,d,.2,h,wood);box(x-.018,q-.02,w+.036,d+.04,.2+h,.055,tile);
 for(let i=.56;i<w;i+=.57)box(x+i,q-.004,.012,.016,.27,h-.13,black);block(x,q,w,d)}
function art(x,q,y,w,h){box(x,q,w,.045,y,h,wood);box(x+.045,q-.012,w-.09,.025,y+.047,h-.094,sand);box(x+w*.21,q-.025,w*.26,.018,y+h*.21,h*.54,olive);box(x+w*.5,q-.026,w*.30,.018,y+h*.22,h*.23,mat('aa795b',1))}
function sink(x,q){box(x,q,.57,.40,.60,.35,wood);ellipsoid(x+.29,q+.2,.99,.27,.18,.085,ceramic);cyl(x+.29,q+.36,.98,.017,.15,metal)}
function toilet(x,q){ellipsoid(x,q,.46,.22,.32,.21,ceramic);box(x-.205,q+.18,.41,.16,.39,.49,ceramic)}
function quarterTurn(x,q,draw){
 const first=data.length, b=blockers.length;draw();
 for(let i=first;i<data.length;i+=11){
  const u=data[i],z=data[i+2],nx=data[i+3],nz=data[i+5];
  data[i]=x-z;data[i+2]=-q+u;data[i+3]=-nz;data[i+5]=nx;
 }
 for(let i=b;i<blockers.length;i++){const [a,t,c,h]=blockers[i];blockers[i]=[x+t,q-c,x+h,q-a]}
}
function kitchenCabinet(x,q,w,d,h,count){
 const paint=mat('e6e0d4'),teak=mat('9e704b',2),travertine=mat('e3dac9',3);
 box(x+.025,q+.014,w-.05,d-.05,.225,h-.07,paint);
 box(x+.025,q+.01,w-.05,d-.05,.204,.075,steel);
 const panel=w/count;
 for(let k=0;k<count;k++){
  const face=k===0&&h<1?teak:paint;
  const x0=x+k*panel+.008;
  cushion(x0,q+d-.037,panel-.016,.045,.28,h-.11,face);
  box(x0+.061,q+d+.011,Math.min(panel-.15,.26),.019,.2+h-.112,.014,steel);
 }
 if(h<1)cushion(x-.012,q-.012,w+.024,d+.035,.20+h,.035,travertine);
 block(x,q,w,d);
}
function placeSetting(x,q){
 const linen=mat('c8b390',8),glaze=mat('ece4d1',3);
 cushion(x-.145,q-.128,.29,.256,.965,.006,linen);
 cyl(x,q,.972,.103,.014,glaze,.122,26);
 cyl(x,q,.986,.077,.013,mat('ded8c1',3),.092,24);
 cyl(x+.119,q+.095,.974,.029,.071,mat('a4a990',3),.042,18);
 box(x-.124,q-.063,.013,.121,.972,.006,metal);
}
function diningSeat(x,q,b){
 const stain=mat('9b714d',2);
 for(const dx of [-.166,.166])for(const dq of [-.149,.149])cyl(x+dx,q+dq,.203,.018,b*dq>0?.865:.439,stain,.021,12);
 cushion(x-.209,q-.200,.418,.40,.606,.058,stain);
 cushion(x-.194,q-.184,.388,.368,.661,.073,fabric);
 cushion(x-.199,q+b*.162-.025,.398,.05,.861,.224,mat('ad9677',8));
 block(x-.23,q-.22,.46,.44);
}
function drape(x,q,w,d,y,m){
 const cols=20,rows=16;
 function pt(i,j){const u=i/cols,t=j/rows;return v(x+u*w,q+t*d,y+.012*Math.sin(u*26+t*5)*Math.sin(t*3.14)+.010*Math.sin(u*43-t*11));}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),m);
 for(let side of [0,cols])for(let j=0;j<rows;j++){
  let a=pt(side,j),b=pt(side,j+1);quad(a,b,[b[0],y-.16,b[2]],[a[0],y-.16,a[2]],m);
 }
}
function turnLeft(x,q,draw){
 const start=data.length,b=blockers.length;draw();
 for(let i=start;i<data.length;i+=11){const px=data[i],pz=data[i+2],nx=data[i+3],nz=data[i+5];data[i]=x+pz;data[i+2]=-q-px;data[i+3]=nz;data[i+5]=-nx;}
 for(let i=b;i<blockers.length;i++){const [a,z,c,d]=blockers[i];blockers[i]=[x-d,q+a,x-z,q+c];}
}
function sofa(x,q,w,d){
 for(let dx of [.09,w-.13])for(let dq of [.08,d-.10])cyl(x+dx,q+dq,.2,.027,.17,wood,.023,12);
 cushion(x,q,w,d,.35,.21,fabric);
 cushion(x,q,w,.15,.54,.50,fabric);
 for(let i=0;i<2;i++){
  cushion(x+.12+i*(w-.24)/2,q+.16,(w-.24)/2-.015,d-.21,.56,.14,fabric);
  cushion(x+.13+i*(w-.26)/2,q+.12,(w-.26)/2-.025,.16,.70,.32,fabric);
 }
 for(let dx of [0,w-.12])cushion(x+dx,q,.12,d,.54,.26,fabric);
 block(x,q,w,d);
}
function botanical(x,q,y,w,h){
 box(x,q-w/2,.035,w,y,h,wood);box(x-.009,q-w/2+.023,.014,w-.046,y+.023,h-.046,mat('e9dfcd',8));
 for(let i=0;i<5;i++){
  let z=q+(i%2?-.065:.065),yy=y+.12+i*.064;
  ellipsoid(x-.020,z,yy,.008,.063,.030,mat(i%2?'7c8361':'929878',7),12,6);
 }
 box(x-.024,q-.003,.006,.006,y+.07,h-.14,wood);
}
function furniture(){
 // L-shaped lounge faces the timber media wall as in reference pages 6-8.
 box(8.48,.42,3.05,2.15,.205,.018,mat('c7bda9',8));
 turnLeft(11.84,.34,()=>sofa(0,0,2.35,.78));
 sofa(9.90,.20,1.96,.80);
 box(8.08,.42,.045,2.44,.31,2.71,wood);
 for(let z=.43;z<2.86;z+=.105)box(8.126,z,.025,.014,.31,2.71,oak);
 quarterTurn(8.16,2.67,()=>{
  cabinet(0,0,2.08,.34,.40);box(.32,.355,1.40,.052,.97,.78,black);
 });
 cyl(10.40,1.77,.205,.27,.31,wood);cyl(10.40,1.77,.515,.52,.06,oak);block(9.90,1.27,1.,1.);
 cyl(10.40,1.77,.575,.075,.16,ceramic,.055);plant(8.42,3.39,.72);
 // Open shoe shelf beside the entrance, kept away from the 1 m doorway.
 cabinet(11.85,.18,.40,1.14,1.16);
 for(let h of [.48,.76,1.04])box(11.80,.22,.08,1.03,h,.035,oak);
 // Dining group, stone counter, sink, hob and wall shelves.
 // Counter fits the solid 1.95 m wall between the bedroom doors.
 kitchenCabinet(3.24,4.19,1.74,.60,.85,3);
 box(3.24,4.169,1.74,.027,1.08,.78,mat('e4d8c1',3));
 for(let x=3.27;x<4.98;x+=.098)box(x,4.194,.003,.004,1.09,.74,mat('c1b297',1));
 box(3.35,4.30,.52,.37,1.087,.016,steel);cushion(3.42,4.36,.38,.24,1.105,.012,black);
 cyl(3.60,4.24,1.10,.017,.25,metal);box(3.586,4.24,.028,.17,1.325,.035,metal);
 cushion(4.29,4.29,.54,.40,1.087,.019,black);
 for(let x of [4.43,4.70])cyl(x,4.49,1.107,.093,.009,metal);
 for(let x of [3.26,3.84,4.42]){cushion(x,4.18,.55,.319,1.86,.58,wood);box(x+.22,4.495,.115,.014,1.91,.014,steel)}
 box(3.28,4.435,1.64,.032,1.855,.008,glow);
 kitchenCabinet(6.08,4.19,1.18,.60,.85,2);kitchenCabinet(7.30,4.20,.60,.60,1.78,1);
 cushion(7.294,4.769,.606,.067,.27,1.75,mat('a9aaa2'));
 box(7.328,4.836,.508,.014,1.51,.009,steel);box(7.354,4.836,.016,.036,.98,.37,steel);
 cyl(6.74,4.46,1.089,.078,.23,black,.048);cyl(6.74,4.46,1.318,.036,.012,oak);
 box(6.28,4.28,.27,.032,1.09,.24,wood);box(6.63,4.22,.22,.032,1.09,.20,oak);
 const diningStart=data.length,diningBlock=blockers.length;
 cushion(5.15,5.58,1.60,.80,.894,.070,mat('e8e3d9',3));block(5.15,5.58,1.60,.80);
 for(let x of [5.245,6.654])for(let q of [5.69,6.28])cyl(x,q,.204,.024,.696,wood,.031,14);
 for(let x of [5.50,6.40])for(let [q,b] of [[5.30,-1],[6.66,1]]){diningSeat(x,q,b);placeSetting(x,q-b*.42)}
 for(let x of [5.51,6.39]){
  cyl(x,5.99,2.77,.008,.43,steel);cyl(x,5.99,2.51,.205,.26,mat('af8a61',8),.056,40);
  cyl(x,5.99,2.507,.174,.007,glow);
 }
 cyl(5.96,5.98,.963,.066,.155,mat('a7a68f',3),.052,28);
 for(let i=0;i<7;i++){
  const a=i*2.4,x=5.96+.089*Math.cos(a),q=5.98+.09*Math.sin(a),h=1.22+i*.022;
  tri(v(5.96,5.98,1.10),v(x,q,h),v(x+.01,q+.011,h),leaf);
  ellipsoid(x,q,h,.046,.024,.009,i%2?leaf:leaf2,9,5)
 }
 for(let k=diningStart;k<data.length;k+=11)data[k]+=.50;
 for(let k=diningBlock;k<blockers.length;k++){blockers[k][0]+=.50;blockers[k][2]+=.50;}
 // Headboards face solid walls. Storage runs along the rear partitions, clear of the door swings.
 for(let x of [2,5]){
  quarterTurn(x+.83,2.73,()=>bed(0,0,1.40,2.00));
  cabinet(x+1.35,3.46,1.45,.52,2.04);
  // Wardrobe front: inset panels, drawer line, recessed handles.
  box(x+1.40,3.435,.61,.022,.79,1.40,mat('b9bdb7'));
  box(x+2.08,3.431,.014,.025,.83,1.25,steel);
  box(x+1.39,3.429,1.35,.018,.57,.012,wood);
  turnLeft(x+2.86,.19,()=>{
   table(0,0,.87,.42,.74);diningSeat(.42,.74,1);
   cyl(.73,.22,.965,.055,.17,wood);cyl(.73,.22,1.135,.09,.16,mat('ded3bc',8),.07,24);
   cyl(.73,.22,1.132,.06,.006,glow);
  });
  // Three botanical pictures above the headboard on the east wall.
  for(let z of [1.52,1.98,2.44])botanical(x+2.875,z,1.54,.37,.53);
  box(x+.63,1.13,2.06,1.80,.205,.013,mat('c4b69d',8));
  // Headboard strip is an actual luminous fitting, with geometry-occluded baked light.
  box(x+2.73,1.31,.025,1.45,1.18,.014,glow);
 }
 quarterTurn(13.86,5.99,()=>bed(0,0,1.80,2.00));
 cabinet(12.15,3.14,2.14,.56,2.08);
 cabinet(15.43,3.72,.42,.40,.44);cabinet(15.43,6.09,.42,.40,.44);
 cyl(15.64,6.29,.70,.07,.23,wood);cyl(15.64,6.29,.93,.14,.20,cream,.09);
 art(13.50,6.91,1.35,1.37,.79);
 // Clinic layout from reference plan and render pages 18-19.
 box(13.12,8.50,.76,1.84,.38,.34,ceramic);
 cushion(13.08,8.48,.84,1.91,.72,.14,mat('3e9698',8));
 cushion(13.08,9.88,.84,.51,.86,.16,mat('3e9698',8));
 block(13.08,8.48,.84,1.91);
 for(let x of [13.04,13.92]){box(x,8.66,.025,1.40,.83,.025,metal);for(let z of [8.68,9.98])box(x,z,.025,.025,.63,.22,metal);}
 table(11.30,8.76,1.30,.65);
 for(let x of [11.65,12.23]){diningSeat(x,8.44,-1);}
 chair(11.95,9.82,1);block(11.71,9.58,.48,.48);
 cabinet(11.16,10.52,1.60,.35,2.15);
 for(let h of [.73,1.17,1.61,2.05]){
  box(11.18,10.48,1.55,.37,h,.035,oak);
  for(let k=0;k<11;k++)box(11.23+k*.13,10.475,.08,.12,h+.035,.13+(k%3)*.025,mat(k%3?'e5e5dc':'6b9a86'));
 }
 box(11.58,9.05,.39,.055,.97,.28,black);
 for(let q of [7.58,8.26,8.94]){quarterTurn(15.67,q,()=>chair(0,0,1));block(15.45,q-.23,.44,.46)}
 plant(14.75,10.6,.70);
 // Prayer mats, shelving, treadmill, weight rack.
 for(let q of [9.08,10.08]){box(.19,q,1.12,.66,.211,.017,olive);box(.23,q+.045,1.02,.56,.229,.01,mat('b3ad85',8))}
 cabinet(.12,7.89,.67,.27,.53);box(9.49,9.1,.88,1.53,.22,.14,black);box(9.56,9.14,.74,1.43,.36,.025,metal);
 for(let x of [9.53,10.26])box(x,10.4,.048,.07,.37,1.02,metal);
 box(9.50,10.36,.83,.17,1.37,.16,black);block(9.49,9.1,.88,1.53);cabinet(10.54,8.03,.30,.77,.6);
 for(let i=0;i<3;i++)cyl(10.68,8.15+i*.22,.85,.08,.10,black);
 // Subtle material detailing and display pieces.
 for(let i=0;i<9;i++)box(11.08,8.06+i*.24,.035,.057,.30,2.72,oak);
 for(let i=0;i<7;i++)box(14.50+i*.18,7.08,.038,.05,.29,2.58,wood);
 // Service fixtures.
 for(let [x,q] of [[.46,1.34],[.48,2.58],[11.38,6.43]])toilet(x,q);
 sink(.27,.12);sink(.24,3.56);sink(11.26,5.12);
 box(.14,4.43,.69,.74,.2,.87,ceramic);ellipsoid(.50,4.42,.64,.238,.028,.237,steel,18,8);cabinet(.15,5.41,.58,1.35,.82);
 cabinet(16.12,5.12,.76,.48,.85);
}
// Crescent-section ridge and hip tiles follow the DED roof planes.
function ridgeTiles(A,B){
 const dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz),ux=-dz/len,uz=dx/len;
 const count=Math.ceil(len/.39);
 for(let k=0;k<count;k++)for(let j=0;j<6;j++){
  const at=(t,theta,r)=>[A[0]+dx*t+ux*r*Math.cos(theta),A[1]+(B[1]-A[1])*t+.018+r*Math.sin(theta),A[2]+dz*t+uz*r*Math.cos(theta)];
  const t=k/count,u=Math.min(1,(k+1.035)/count),a=j*Math.PI/6,b=(j+1)*Math.PI/6;
  quad(at(t,a,.092),at(u,a,.106),at(u,b,.106),at(t,b,.092),roofTile,[ux*Math.cos((a+b)/2),Math.sin((a+b)/2),uz*Math.cos((a+b)/2)]);
 }
}
function crown(x,q,h,s){
 for(let branch=0;branch<19;branch++){
  const theta=branch*2.4,reach=s*(.56+rand()*.95),cx=x+reach*Math.cos(theta),cq=q+reach*Math.sin(theta),cy=h+s*(.25+rand()*1.35);
  const A=v(x,q,h-.6*s),B=v(cx,cq,cy);
  quad([A[0]-.04,A[1],A[2]],B,[B[0]+.025,B[1],B[2]],[A[0]+.045,A[1],A[2]],wood);
  for(let k=0;k<68;k++){
   const angle=rand()*Math.PI*2,r=Math.sqrt(rand())*.82*s,l=(.09+rand()*.14)*s;
   const lx=cx+Math.cos(angle)*r,lq=cq+Math.sin(angle)*r,ly=cy+(.55-r*.5+rand()*.38)*s;
   const a=rand()*6.283,dx=Math.cos(a)*l,dq=Math.sin(a)*l,at=v(lx,lq,ly),tip=v(lx+dx,lq+dq,ly-.06*s),mid=v(lx+dx*.5,lq+dq*.5,ly+.018*s);
   const c=k%4===0?leaf2:leaf;
   tri(at,v(lx+dx*.45-dq*.26,lq+dq*.45+dx*.26,ly+.005),tip,c,[.16,.96,-.15]);
   tri(at,tip,v(lx+dx*.45+dq*.26,lq+dq*.45-dx*.26,ly-.01),c,[-.21,.92,.26]);
  }
 }
}
function structure(){
 group=0;
 box(-36,-30,89,75,-.40,.24,mat('b5b4a0',1));box(-4,-3,27,17,-.16,.155,mat('acb396',7));box(-4,-5.25,28,2.6,-.09,.09,mat('97978d',3));
 box(12.49,-2.65,6.51,5.65,-.024,.055,mat('c1beb2',3));box(16,3,3,8,-.035,.06,tile);
 for(let [a,b,c,d,t] of floors.filter(f=>f[0]!==12.56))box(a,b,c-a,d-b,.001,.2,t==='deck'?mat('ae754e',2):a===2&&b===4.1?mat('d2c7b2',3):t==='tile'?tile:t==='wood'?mat('c8c0b3',3):mat('c8c0b3',3));
 // Porch defined by the 1.60 x 3.00 m DED approach, with a shallow front step.
 box(12.56,.10,1.50,2.80,.025,.175,mat('bbb4a8',3));
 box(12.56,-.10,1.50,.20,.025,.075,stone);
 // Pool rim encircles a recessed basin; the walking boundary follows its inside edge.
 const coping=mat('cec4b2',3);
 for(const [x,q,w,d] of [[2.25,8.09,6.50,.21],[2.25,10.80,6.50,.20],[2.25,8.30,.20,2.50],[8.55,8.30,.20,2.50]]){
  box(x,q,w,d,0,.17,stone);cushion(x,q,w,d,.166,.048,coping);
 }
 for(let x=2.3;x<8.7;x+=.117)box(x,10.938,.112,.061,.16,.012,mat('585c50',3));
 box(2.45,8.3,6.1,2.5,-1.06,.03,mat('6fa7a1',3));
 for(const [x,q,w,d] of [[2.44,8.3,.03,2.5],[8.52,8.3,.03,2.5],[2.45,8.30,6.1,.03],[2.45,10.77,6.1,.03]])box(x,q,w,d,-1.06,1.24,mat('7ea9a2',3));
 box(2.45,8.3,6.1,2.5,.135,.005,water);block(2.45,8.3,6.1,2.5);
 for(let i=0;i<=5;i++){
  const x=2.8+i*1.10;
  for(let q of [11.12,11.45])plant(x,q,.72+.32*(i%2),false)
 }
 for(let x of [3.55,7.15]){box(x-.10,8.329,.20,.015,-.50,.18,steel);box(x-.075,8.346,.15,.006,-.475,.13,cool);}
 // Recess the surrounding ground visually via water cover, continuous ramp rising to porch.
 quad(v(16,7.96,.028),v(17.2,7.96,.028),v(17.2,10.36,.2),v(16,10.36,.2),stone,[0,.997,.072]);box(16,10.36,1.2,.43,.025,.175,stone);
 group=1;
 for(let [x,q,c,d] of walls){box(x,q,c-x,d-q,.2,3.5,plaster);box(x-.007,q-.007,c-x+.014,d-q+.014,.2,.10,stone);block(x,q,c-x,d-q)}
 for(let r of windows)framed(...r);
 for(let [axis,f,a,b,type] of doors){
 wallSpan(axis,f,a,b,2.4,1.3,plaster);wallSpan(axis,f,a-.025,a+.028,.2,2.22,wood,.155);
 wallSpan(axis,f,b-.025,b+.025,.2,2.22,wood,.155);wallSpan(axis,f,a,b,2.36,.065,wood,.155);
 if(type==='fold'){
 // Two open folding glass panels stowed at opposite jambs.
 for(let x of [a+.06,b-.14]){block(x,f,.065,.86);box(x,f,.065,.86,.20,.055,steel);box(x,f,.065,.86,2.29,.055,steel);box(x,f+.82,.065,.045,.20,2.1,steel);group=3;box(x+.019,f+.05,.024,.76,.26,2.02,glass);group=1;}
 }else if(type==='slide'){let offset=type==='slide'&&f===16?-.08:.08;wallSpan(axis,f+offset,b,b+(b-a),.2,.06,steel,.046);wallSpan(axis,f+offset,b,b+(b-a),2.28,.06,steel,.046);wallSpan(axis,f+offset,b,b+.049,.2,2.14,steel,.046);group=3;wallSpan(axis,f+offset,b+.05,b+(b-a)-.01,.26,2.01,glass,.018);group=1;}
 }
 // Narrow infill between DXF glazing and adjacent wall ends.
 wallSpan('a',11,11,11.1,.2,3.5,plaster);wallSpan('a',11,15.9,16,.2,3.5,plaster);
 group=2;
 for(let [a,b,c,d] of [[0,0,12.5,3],[0,3,16,7],[0,7,2,11],[9,7,16,11],[16,5,17.3,7]]){box(a,b,c-a,d-b,3.20,.105,plaster)}
 // Teak ventilated eave screens and soffits bridge the ring beam to the fascia.
 for(let [a,b,c,e] of [[0,0,10.8,7],[11,0,17.3,11]]){
  box(a,b,c-a,e-b,4.025,.055,wood);
  for(let z of [b+.08,e-.12]){box(a,z,c-a,.045,3.70,.33,black);for(let x=a+.035;x<c-.03;x+=.133)box(x,z-.027,.054,.105,3.70,.34,wood)}
  for(let x of [a+.09,c-.13]){box(x,b,.045,e-b,3.70,.33,black);for(let z=b+.055;z<e-.06;z+=.133)box(x-.025,z,.102,.052,3.70,.34,wood)}
 }
 // STR-09 Revisi 3. Coordinates of the eaves and ridge ends are in metres.
 for(const [a,b,c,e,r1,r2,h] of [[0,0,10.8,7,[4.25,3.5],[6.65,3.5],5.48],[11,0,17.3,11,[14.15,4.25],[14.15,6.75],5.55]]){
  const A=v(a,b,4.21),B=v(c,b,4.21),C=v(c,e,4.21),D=v(a,e,4.21),U=v(...r1,h),V=v(...r2,h);
  if(r1[1]===r2[1]){quad(A,B,V,U,roofTile);tri(B,C,V,roofTile);quad(C,D,U,V,roofTile);tri(D,A,U,roofTile)}
  else{tri(A,B,U,roofTile);quad(B,C,V,U,roofTile);tri(C,D,V,roofTile);quad(D,A,U,V,roofTile)}
  ridgeTiles(U,V);
  for(const [p,t] of (r1[1]===r2[1]?[[A,U],[D,U],[B,V],[C,V]]:[[A,U],[B,U],[C,V],[D,V]]))ridgeTiles(p,t);
  for(const [x,q,w,t] of [[a,b,c-a,.08],[a,e-.08,c-a,.08],[a,b,.08,e-b],[c-.08,b,.08,e-b]])box(x,q,w,t,4.07,.14,plaster);
 }
 for(const [a,c,m] of [[0,2.75,roofTile],[2.75,8.5,glass],[8.5,10.8,roofTile]]){
  quad(v(a,7,3.84),v(c,7,3.84),v(c,11,3.64),v(a,11,3.64),m);
  for(let x=a;x<c+.001;x+=1.15)quad(v(x,7,3.85),v(x+.044,7,3.85),v(x+.044,11,3.65),v(x,11,3.65),steel);
  for(let q of [7,9,10.94])box(a,q,c-a,.06,3.63+(11-q)*.05,.038,steel);
 }
 for(const [a,b] of [[0,5.39],[5.53,11]])quad(v(17.3,a,3.3),v(19,a,3.08),v(19,b,3.08),v(17.3,b,3.3),steel);
 group=1;for(let x of [12.75,18.44])for(let q of [.04,2.7]){box(x,q,.11,.11,.02,3.12,steel);block(x,q,.11,.11)}
 for(let x=.17;x<1.86;x+=.13)box(x,-.097,.049,.08,.32,2.77,wood);
 // Trees & planting around model. Clear walking routes maintained at entrances.
 for(let [x,q,s] of [[-.77,2,1.5],[-.91,8.7,1.5],[.7,-.87,1],[2.07,-.74,1.0],[7.8,-.64,1.1],[18.68,8.25,1.15],[8.88,10.65,.56],[2.12,10.26,.53],[3.2,11.55,1.0],[17.9,11.37,1.33]])plant(x,q,s,false);
 for(let [x,q,s] of [[-1.95,-.8,1.0],[12.1,13.25,.85],[-.94,12.2,.84],[9.2,-3.3,.78]]){
 cyl(x,q,0,.117*s,2.92*s,wood,.068*s,9);
 crown(x,q,2.55*s,s);
 }
 // Garden edge beyond the plot and planting along the exterior approach.
 for(let [x,q,s] of [[-2.4,3.6,1.42],[4.1,13.65,1.17],[7.8,12.8,1.28],[-2.9,10.7,1.05],[4.4,-3.2,.94],[-2.9,-2.6,1.1]])palm(x,q,s);
 box(-3.91,-2.6,.15,16.6,-.05,1.78,mat('b9b6a2',1));box(-3.91,13.89,26.7,.14,-.05,1.78,mat('b9b6a2',1));box(24.85,-2.6,.14,16.6,-.05,.15,mat('b9b6a2',1));
 for(let k=0;k<35;k++){
 let a=k<16?-2.95+rand()*.4:k<26?5+rand()*.3:.42+(k-26)*2.5,b=k<16?-1.7+k*.96:k<26?13.65+(k-16)*.04:13.3;
 plant(a,b,.68+rand()*.52,false);}
 for(let k=0;k<31;k++){let a=rand()*12.23,b=-.78-rand()*.76;ellipsoid(a,b,.09+rand()*.18,.16+rand()*.23,.15+rand()*.18,.10+rand()*.24,k%3?leaf:stone,9,4)}
 for(let [x,q] of [[1.9,-.66],[7.9,-.7],[18.5,4.4],[8.8,8.0],[2.2,8]]){cyl(x,q,0,.047,.39,steel,.047,10);cyl(x,q,.39,.053,.075,glow,.053,10)}
 furniture();
 group=1;
 // Compact two-seat terrace bench faces the front planting, leaving the entry at q=2.15 clear.
 turnLeft(13.83,.97,()=>turnLeft(0,0,()=>sofa(0,0,.95,.62)));
 plant(13.72,1.27,.60);
 // Recessed strip and planter beyond the deck: the 1.10 m walking strip stays clear.
 for(let x of [2.13,8.86]){box(x,8.50,.14,2.23,.025,.24,stone);}
 for(let x of [3.4,6.9])box(x,10.91,.32,.025,.13,.025,glow);

 // Flush ceiling lamps follow roof visibility, keeping cutaway sightlines clear.
 group=2;for(let [x,q,cl] of [[9.3,1.7],[11.7,2],[5.2,5.4],[7.5,5.5],[3.55,2.2],[6.5,2.2],[14,5],[1,9.5],[10,9],[12,8.65,1],[13.45,9.95,1],[15.25,8.6,1],[15.25,10.15,1],[1,5.7]])cyl(x,q,3.165,.094,.036,cl?cool:glow,.094,12);
}

// Street elevation faces the east access. Keep the sliding gate stacked to leave the carport accessible.
function streetElevation(){
 const chalk=mat('e8e4d9',1), fascia=mat('494740'), teak=mat('a97e55',2), paving=mat('b3afa7',3);
 group=2;
 for(const [start,end,inner] of [[.03,4.68,12.55],[6.05,10.94,16.03]]){
  box(inner,start,19-inner,end-start,3.08,.095,teak);box(inner,start,19-inner,end-start,3.175,.085,fascia);
  for(let q=start+.13;q<end;q+=.17)box(inner,q,19-inner,.009,3.072,.009,wood);
  for(let q=start+.54;q<end;q+=1.38)cyl(18.43,q,3.05,.055,.025,glow);
 }
 group=1;
 for(const [q,x] of [[.0,18.18],[10.88,16.05]]){
  box(x,q,19.03-x,.12,.03,3.21,chalk);block(x,q,19.03-x,.12);
 }
 box(18.78,4.66,.24,.16,.025,3.67,chalk);block(18.78,4.66,.24,.16);
 for(const h of [.10,1.42])box(18.88,.13,.055,3.62,h,.06,fascia);
 for(let q=.14;q<3.75;q+=.12)box(18.89,q,.045,.039,.14,1.29,teak);
 block(18.85,.13,.10,3.64);
 box(18.1,3.29,.76,.93,.028,.36,stone);block(18.1,3.29,.76,.93);
 for(let q of [3.48,3.84])plant(18.45,q,.58,false);
 box(19.03,-.2,2.8,11.39,-.08,.10,paving);
 for(let q=.12;q<11;q+=.65)box(19.04,q,2.78,.009,.021,.003,stone);
 box(18.01,10.845,.91,.043,1.77,.48,mat('25473c'));
 for(const [u,v,n] of [[1, 3, 1], [8, 3, 1], [12, 3, 1], [21, 3, 1], [25, 3, 2], [34, 3, 1], [38, 3, 1], [42, 3, 1], [49, 3, 1], [57, 3, 7], [73, 3, 5], [82, 3, 1], [89, 3, 1], [91, 3, 9], [101, 3, 8], [112, 3, 6], [1, 4, 1], [7, 4, 1], [12, 4, 1], [21, 4, 1], [25, 4, 1], [27, 4, 1], [34, 4, 1], [38, 4, 1], [42, 4, 1], [48, 4, 1], [57, 4, 1], [63, 4, 2], [72, 4, 1], [78, 4, 1], [82, 4, 1], [88, 4, 1], [95, 4, 1], [101, 4, 1], [112, 4, 1], [118, 4, 1], [1, 5, 1], [6, 5, 1], [12, 5, 1], [21, 5, 1], [25, 5, 1], [27, 5, 1], [34, 5, 1], [38, 5, 1], [42, 5, 1], [47, 5, 1], [57, 5, 1], [65, 5, 1], [71, 5, 1], [79, 5, 1], [82, 5, 1], [87, 5, 1], [95, 5, 1], [101, 5, 1], [112, 5, 1], [119, 5, 1], [1, 6, 1], [5, 6, 1], [12, 6, 1], [21, 6, 1], [25, 6, 1], [28, 6, 1], [34, 6, 1], [38, 6, 1], [42, 6, 1], [46, 6, 1], [57, 6, 1], [66, 6, 1], [70, 6, 1], [80, 6, 1], [82, 6, 1], [86, 6, 1], [95, 6, 1], [101, 6, 1], [112, 6, 1], [119, 6, 1], [1, 7, 1], [4, 7, 1], [12, 7, 1], [21, 7, 1], [25, 7, 1], [29, 7, 1], [34, 7, 1], [38, 7, 1], [42, 7, 1], [45, 7, 1], [57, 7, 1], [66, 7, 1], [70, 7, 1], [80, 7, 1], [82, 7, 1], [85, 7, 1], [95, 7, 1], [101, 7, 1], [112, 7, 1], [119, 7, 1], [1, 8, 3], [12, 8, 1], [21, 8, 1], [25, 8, 1], [29, 8, 1], [34, 8, 1], [38, 8, 1], [42, 8, 3], [57, 8, 1], [66, 8, 1], [70, 8, 1], [80, 8, 1], [82, 8, 3], [95, 8, 1], [101, 8, 8], [112, 8, 1], [118, 8, 1], [1, 9, 1], [3, 9, 1], [12, 9, 1], [21, 9, 1], [25, 9, 1], [30, 9, 1], [34, 9, 1], [38, 9, 1], [42, 9, 1], [44, 9, 1], [57, 9, 1], [66, 9, 1], [70, 9, 1], [80, 9, 1], [82, 9, 1], [84, 9, 1], [95, 9, 1], [101, 9, 1], [112, 9, 7], [1, 10, 1], [4, 10, 1], [12, 10, 1], [21, 10, 1], [25, 10, 1], [31, 10, 1], [34, 10, 1], [38, 10, 1], [42, 10, 1], [45, 10, 1], [57, 10, 1], [66, 10, 1], [70, 10, 1], [80, 10, 1], [82, 10, 1], [85, 10, 1], [95, 10, 1], [101, 10, 1], [112, 10, 1], [118, 10, 1], [1, 11, 1], [5, 11, 1], [12, 11, 1], [21, 11, 1], [25, 11, 1], [31, 11, 1], [34, 11, 1], [38, 11, 1], [42, 11, 1], [46, 11, 1], [57, 11, 1], [66, 11, 1], [70, 11, 1], [80, 11, 1], [82, 11, 1], [86, 11, 1], [95, 11, 1], [101, 11, 1], [112, 11, 1], [119, 11, 1], [1, 12, 1], [6, 12, 1], [12, 12, 1], [21, 12, 1], [25, 12, 1], [32, 12, 1], [34, 12, 1], [38, 12, 1], [42, 12, 1], [47, 12, 1], [57, 12, 1], [65, 12, 1], [71, 12, 1], [79, 12, 1], [82, 12, 1], [87, 12, 1], [95, 12, 1], [101, 12, 1], [112, 12, 1], [119, 12, 1], [1, 13, 1], [7, 13, 1], [12, 13, 1], [21, 13, 1], [25, 13, 1], [32, 13, 1], [34, 13, 1], [38, 13, 1], [42, 13, 1], [48, 13, 1], [57, 13, 1], [63, 13, 2], [72, 13, 1], [78, 13, 1], [82, 13, 1], [88, 13, 1], [95, 13, 1], [101, 13, 1], [112, 13, 1], [120, 13, 1], [1, 14, 1], [8, 14, 1], [12, 14, 7], [21, 14, 1], [25, 14, 1], [33, 14, 2], [38, 14, 1], [42, 14, 1], [49, 14, 1], [57, 14, 7], [73, 14, 5], [82, 14, 1], [89, 14, 1], [95, 14, 1], [101, 14, 8], [112, 14, 1], [120, 14, 1]])box(18.08+u*.0067,10.837,.0067*n,.012,1.90+(21-v)*.008,.0085,cream);
}
structure();
streetElevation();
function approach(){
 group=1;
 // Asphalt, kerb and recessed joints lead from the road to the two sheltered entrances.
 box(20.15,-5,4.78,21,-.015,.052,mat('494c4b',1));
 box(20.04,-2,.11,16,.021,.058,stone);
 for(let q of [2.0,6.3,10.6])box(22.7,q,.065,1.65,.038,.003,mat('c6c1ac'));
 box(17.55,5.02,1.38,.92,.025,.37,stone);block(17.55,5.02,1.38,.92);
 for(let q of [5.18,5.52,5.77])plant(18.13,q,.87);
 const bench=mat('454745'),rail=mat('989790');
 for(let q of [6.36,6.92,7.48]){
  cushion(17.58,q,.49,.49,.49,.075,bench);cushion(17.55,q,.075,.49,.56,.40,bench);
  for(let x of [17.62,17.99])box(x,q+.18,.046,.047,.19,.31,rail);
 }
 block(17.55,6.36,.54,1.61);
 // A parked compact car establishes scale under the teak canopy.
 const pearl=mat('b9b9ad'),window=mat('39474b'),rubber=mat('303131');
 const mid=1.15;
 function shell(sections,finish){
  const rings=sections.map(([x,width,low,high,top])=>[
   v(x,mid-width,low),v(x,mid-width,high),v(x,mid-top,high+.07),
   v(x,mid+top,high+.07),v(x,mid+width,high),v(x,mid+width,low)]);
  for(let j=1;j<rings.length;j++)for(let k=0;k<6;k++)quad(rings[j-1][k],rings[j][k],rings[j][(k+1)%6],rings[j-1][(k+1)%6],finish);
  for(let ring of [rings[0],rings.at(-1)])for(let i=1;i<5;i++)tri(ring[0],ring[i],ring[i+1],finish);
 }
 shell([[14.3,.67,.33,.72,.59],[14.55,.82,.28,.91,.73],[17.55,.83,.27,.88,.76],[18.28,.72,.34,.73,.63]],pearl);
 shell([[14.63,.72,.91,.93,.65],[15.1,.68,.93,1.41,.59],[16.46,.68,.92,1.43,.58],[17.32,.71,.90,.94,.63]],window);
 box(15.13,mid-.57,1.31,1.14,1.48,.035,pearl);
 for(let q of [mid-.69,mid+.67])box(15.88,q,.075,.027,.99,.43,rubber);
 for(let x of [15.0,17.61])for(let q of [mid-.76,mid+.76]){
  ellipsoid(x,q,.35,.32,.145,.32,rubber,24,10);
  ellipsoid(x,q+(q<mid?-.105:.105),.35,.195,.07,.195,rail,24,8);
 }
 for(let q of [mid-.62,mid+.38])box(18.28,q,.025,.25,.64,.082,ceramic);
 box(18.285,mid-.31,.026,.62,.45,.13,rubber);block(14.3,mid-.83,3.98,1.66);
}
approach();
export const vertices=new Float32Array(data);
export const obstacles=blockers;
export function validMove(x,q,r=.20){if(x< -3.5||q< -4.7||x>22||q>14.2)return false;return !blockers.some(([a,b,c,d])=>{let dx=x-Math.max(a,Math.min(x,c)),dq=q-Math.max(b,Math.min(q,d));return dx*dx+dq*dq<r*r})}
