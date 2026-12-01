import {walls,windows,doors,floors} from './project.js';
// Coordinates in the modelling functions follow the plan (x, q), with h as elevation.
const color=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const mat=(hex,id=0)=>[...color(hex),id];
const plaster=mat('e9e1d2',1),wood=mat('ac7b50',2),oak=mat('c6a079',2),tile=mat('c8c1b1',3),steel=mat('373b37'),roofTile=mat('454641',4),glass=mat('b3d4d2',5),water=mat('47a8a7',6),leaf=mat('627c4a',7),leaf2=mat('839b5b',7),fabric=mat('e0d7c6',8),olive=mat('8b9278',8),stone=mat('b5ad9d',1),cream=mat('eadfbd'),glow=mat('ffedc6',9),cool=mat('e9f6fa',10),ceramic=mat('efeee5'),black=mat('383b38'),metal=mat('888c86'),sand=mat('d5cbb4',1);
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
 box(x,q,w,len,.25,.28,wood);cushion(x+.025,q+.025,w-.05,len-.05,.53,.22,fabric);cushion(x+.035,q+.025,w-.07,len*.60,.74,.08,olive);box(x-.03,q+len-.08,w+.06,.09,.2,1.0,wood);
 for(let i=0;i<(w>1.35?2:1);i++){let pw=(w-.13)/(w>1.35?2:1);ellipsoid(x+.065+pw*(i+.5),q+len-.46,.80,pw*.44,.24,.095,ceramic)}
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
 const paint=mat('a3a28c'),teak=mat('9e704b',2),travertine=mat('e3dac9',3);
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
function furniture(){
 // Shared living space, lounge with bolsters, timber low table, woven rug and media wall.
 box(8.41,.55,3.0,2.45,.205,.018,mat('c7b799',8));
 box(8.25,.75,.72,2.38,.32,.27,wood);cushion(8.24,.72,.14,2.44,.55,.57,fabric);
 for(let i=0;i<3;i++){cushion(8.37,.78+i*.775,.63,.74,.56,.20,fabric);cushion(8.35,.79+i*.777,.18,.72,.71,.47,fabric)}
 for(let i of [.72,2.99])cushion(8.24,i,.84,.15,.52,.37,fabric);cushion(8.47,.89,.20,.40,.74,.39,olive);cushion(8.47,2.48,.20,.40,.74,.39,mat('b49177',8));block(8.24,.72,.84,2.4);
 cyl(9.89,1.64,.225,.31,.26,wood);cyl(9.89,1.64,.485,.55,.06,oak);cyl(9.88,1.63,.54,.092,.13,ceramic,.065);
 quarterTurn(12.03,1.51,()=>{cabinet(0,0,1.18,.33,.44);box(.03,.23,1.12,.05,.93,.64,black)});block(9.46,1.21,.86,.86);
 // Back-wall gallery, slatted timber dado, rattan floor lamp and drapery.
 for(let i=0;i<12;i++)box(8.074,2.84+i*.095,.042,.040,.31,2.72,wood);
 for(let [q0,w,h,base] of [[.91,.74,.90,1.42],[1.78,.61,.72,1.53]]){
 box(8.07,q0,.055,w,base,h,oak);box(8.12,q0+.035,.018,w-.07,base+.035,h-.07,mat('e4d8c1',8));
 ellipsoid(8.146,q0+w*.43,base+h*.59,.009,w*.235,h*.235,mat('aa785c',1),24,10);
 box(8.147,q0+w*.35,.012,w*.43,base+h*.20,h*.23,olive);}
 cyl(8.95,3.36,.205,.19,.05,wood);cyl(8.95,3.36,.255,.025,1.25,wood);cyl(8.95,3.36,1.5,.24,.32,mat('e6cda4',8),.17,24);
 for(let i=0;i<5;i++){cyl(8.15+i*.072,.095,.30,.047,2.41,fabric,.047,10);cyl(12.04+i*.072,.095,.30,.047,2.41,fabric,.047,10);}
 box(9.64,1.66,.30,.20,.55,.035,olive);box(9.67,1.67,.27,.18,.585,.021,sand);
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
 cushion(5.15,5.58,1.60,.80,.894,.070,mat('ba9065',2));block(5.15,5.58,1.60,.80);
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
 // Headboards face solid walls. Storage runs along the rear partitions, clear of the door swings.
 for(let x of [2,5]){quarterTurn(x+.91,2.48,()=>bed(0,0,1.20,2.00));cabinet(x+1.32,3.45,1.49,.54,2.04)}
 quarterTurn(13.86,5.99,()=>bed(0,0,1.80,2.00));
 cabinet(12.15,3.14,2.14,.56,2.08);
 cabinet(15.43,3.72,.42,.40,.44);cabinet(15.43,6.09,.42,.40,.44);
 cyl(15.64,6.29,.70,.07,.23,wood);cyl(15.64,6.29,.93,.14,.20,cream,.09);
 art(13.50,6.91,1.35,1.37,.79);
 // Exam couch with cushion and adjustable headrest, consulting desk, waiting seats.
 box(11.35,8.11,.75,1.84,.39,.47,ceramic);cushion(11.3,8.08,.86,1.93,.86,.12,olive);cushion(11.3,9.56,.86,.43,.98,.12,fabric);block(11.3,8.08,.86,1.93);
 table(12.76,9.28,1.30,.65);for(let [q,b] of [[8.98,-1],[10.25,1]]){chair(13.39,q,b);block(13.16,q-.22,.46,.44)}box(13.73,9.63,.30,.055,.96,.27,black);plant(11.27,10.62,.64);
 for(let q of [7.48,8.18,8.88]){quarterTurn(15.67,q,()=>chair(0,0,1));block(15.45,q-.23,.44,.46)}plant(14.75,10.6,.70);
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
 for(let [a,b,c,d,t] of floors)box(a,b,c-a,d-b,.001,.2,t==='deck'?mat('ae754e',2):a===2&&b===4.1?mat('d2c7b2',3):t==='tile'?tile:t==='wood'?oak:mat('c9ad89',2));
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
 for(let x of [3.55,7.15])cyl(x,8.42,.141,.09,.008,cool,.09,12);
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
 for(let x of [a+.06,b-.14]){box(x,f,.065,.86,.20,.055,steel);box(x,f,.065,.86,2.29,.055,steel);box(x,f+.82,.065,.045,.20,2.1,steel);group=3;box(x+.019,f+.05,.024,.76,.26,2.02,glass);group=1;}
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
  for(const [x,q,w,t] of [[a,b,c-a,.08],[a,e-.08,c-a,.08],[a,b,.08,e-b],[c-.08,b,.08,e-b]])box(x,q,w,t,4.07,.14,wood);
 }
 for(const [a,c,m] of [[0,2.75,roofTile],[2.75,8.5,glass],[8.5,10.8,roofTile]]){
  quad(v(a,7,3.84),v(c,7,3.84),v(c,11,3.64),v(a,11,3.64),m);
  for(let x=a;x<c+.001;x+=1.15)quad(v(x,7,3.85),v(x+.044,7,3.85),v(x+.044,11,3.65),v(x,11,3.65),steel);
  for(let q of [7,9,10.94])box(a,q,c-a,.06,3.63+(11-q)*.05,.038,steel);
 }
 for(const [a,b] of [[0,5.39],[5.53,11]])quad(v(17.3,a,3.3),v(19,a,3.08),v(19,b,3.08),v(17.3,b,3.3),roofTile);
 group=1;for(let x of [12.75,18.44])for(let q of [.04,2.7]){box(x,q,.11,.11,.02,3.12,steel);block(x,q,.11,.11)}
 for(let x=.17;x<1.86;x+=.13)box(x,-.097,.049,.08,.32,2.77,wood);
 // Trees & planting around model. Clear walking routes maintained at entrances.
 for(let [x,q,s] of [[-.77,2,1.5],[-.91,8.7,1.5],[.7,-.87,1],[2.07,-.74,1.0],[7.8,-.64,1.1],[18.68,8.25,1.15],[8.88,10.65,.56],[2.12,10.26,.53],[3.2,11.55,1.0],[17.9,11.37,1.33]])plant(x,q,s,false);
 for(let [x,q,s] of [[-1.95,-.8,1.0],[19.85,10.8,.85],[-.94,12.2,.84],[20.1,-.92,.78]]){
 cyl(x,q,0,.117*s,2.92*s,wood,.068*s,9);
 crown(x,q,2.55*s,s);
 }
 // Garden edge beyond the plot and planting along the exterior approach.
 for(let [x,q,s] of [[-2.4,3.6,1.42],[19.7,7.4,1.17],[7.8,12.8,1.28],[-2.9,10.7,1.05],[19.7,-2.,.94],[-2.9,-2.6,1.1]])palm(x,q,s);
 box(-3.91,-2.6,.15,16.6,-.05,1.78,mat('b9b6a2',1));box(-3.91,13.89,26.7,.14,-.05,1.78,mat('b9b6a2',1));box(22.65,-2.6,.14,16.6,-.05,1.78,mat('b9b6a2',1));
 for(let k=0;k<35;k++){
 let a=k<16?-2.95+rand()*.4:k<26?22+rand()*.3:.42+(k-26)*2.5,b=k<16?-1.7+k*.96:k<26?-.9+(k-16)*1.54:13.3;
 plant(a,b,.68+rand()*.52,false);}
 for(let k=0;k<31;k++){let a=rand()*12.23,b=-.78-rand()*.76;ellipsoid(a,b,.09+rand()*.18,.16+rand()*.23,.15+rand()*.18,.10+rand()*.24,k%3?leaf:stone,9,4)}
 for(let [x,q] of [[1.9,-.66],[7.9,-.7],[18.5,4.4],[8.8,8.0],[2.2,8]]){cyl(x,q,0,.047,.39,steel,.047,10);cyl(x,q,.39,.053,.075,glow,.053,10)}
 furniture();
 // Flush ceiling lamps follow roof visibility, keeping cutaway sightlines clear.
 group=2;for(let [x,q,cl] of [[9.3,1.7],[11.7,2],[5.2,5.4],[7.5,5.5],[3.55,2.2],[6.5,2.2],[14,5],[1,9.5],[10,9],[12,8.65,1],[13.45,9.95,1],[15.25,8.6,1],[15.25,10.15,1],[1,5.7]])cyl(x,q,3.165,.094,.036,cl?cool:glow,.094,12);
}
structure();
export const vertices=new Float32Array(data);
export const obstacles=blockers;
export function validMove(x,q,r=.155){if(x< -3.5||q< -4.7||x>22||q>14.2)return false;return !blockers.some(([a,b,c,d])=>{let dx=x-Math.max(a,Math.min(x,c)),dq=q-Math.max(b,Math.min(q,d));return dx*dx+dq*dq<r*r})}
