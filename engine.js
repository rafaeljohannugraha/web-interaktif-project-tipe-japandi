import {softLight} from './soft-light.js';
import {surfaceUV} from './baked-uv.js';
import {vertices} from './model.js';
import {fallbackRenderer} from './raster.js';
const unit=a=>{let l=Math.hypot(...a)||1;return a.map(t=>t/l)},dot=(a,b)=>a.reduce((s,t,i)=>s+t*b[i],0);
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function view(eye,target){let z=unit(eye.map((t,i)=>t-target[i])),x=unit(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function mul(a,b){return Array.from({length:16},(_,i)=>{let s=0;for(let k=0;k<4;k++)s+=a[i%4+k*4]*b[k+4*Math.floor(i/4)];return s})}
function perspective(f,ar){const h=1/Math.tan(f/2),n=.065,z=130;return [h/ar,0,0,0,0,h,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]}
const projectionLight=[1/17,0,0,0,0,1/17,0,0,0,0,-2/76,0,0,0,-1,1];
const lightEye=[-10,29,12],lightMat=mul(projectionLight,view(lightEye,[9,0,-5]));
const vert=`
attribute vec3 clothDay,clothNight; attribute vec2 lightUV; attribute vec3 p; attribute vec3 n; attribute vec3 col; attribute float material; attribute float grp;
uniform mat4 vp,light;uniform float roof,rise;
varying vec3 softDay,softNight;varying vec2 bakeAt;varying vec3 pos,normal,base;varying float kind;varying vec4 shadow;
void main(){
 pos=p; if(grp>.5)pos.y=.2+(p.y-.2)*rise;
 softDay=clothDay;softNight=clothNight;bakeAt=lightUV;normal=n;base=col;kind=material;shadow=light*vec4(pos,1.);
 gl_Position=vp*vec4(pos,1.);
 if(grp>1.5 && grp<2.5 && roof<.5)gl_Position=vec4(4.,4.,4.,1.);
}`;
const frag=`
precision highp float;
varying vec3 softDay,softNight;varying vec2 bakeAt;varying vec3 pos,normal,base;varying float kind;varying vec4 shadow;
uniform vec3 eye;uniform float night,tick;uniform sampler2D shadowMap,atlas,relief,irradiance,environment,surfaceLight,surfaceNight,waterMirror;
uniform mat4 mirrorVP;uniform float mirrorPass;
uniform float roof;
vec2 probeSlice(vec3 grid,float level){
 vec2 cell=vec2(mod(level,5.),floor(level/5.));
 return texture2D(irradiance,(cell*vec2(93.,61.)+grid.xz+.5)/vec2(465.,305.)).rg;
}
float ambientField(vec3 at){
 vec3 g=clamp(vec3(at.x+2.,at.y-.035,2.-at.z)*4.,vec3(0.),vec3(92.,24.,60.));
 vec2 light=mix(probeSlice(g,floor(g.y)),probeSlice(g,min(24.,floor(g.y)+1.)),fract(g.y));
 return mix(light.g,light.r,roof);
}
vec3 reflectionColor(vec3 dir,float room,float noct){
 vec2 polar=vec2(atan(dir.x,-dir.z)*.15915494+.5,.5-asin(clamp(dir.y,-1.,1.))*.31831);
 vec2 corner=vec2(mod(room,3.),floor(room/3.)+2.*noct);
 return texture2D(environment,(corner+clamp(polar,vec2(.001,.002),vec2(.999,.998)))/vec2(3.,4.)).rgb;
}
float gloss(vec3 N,vec3 V,vec3 L,float rough){
 vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),nv=max(dot(N,V),.01),nl=max(dot(N,L),0.);
 float a=rough*rough,a2=a*a,d=nh*nh*(a2-1.)+1.,D=a2/(3.14159*d*d);
 float k=(rough+1.)*(rough+1.)*.125;
 return D*(.045+.955*pow(1.-vh,5.))*nl/max(.04,4.*(nv*(1.-k)+k)*(nl*(1.-k)+k));
}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float lamp(vec3 p,vec3 l,float radius){vec3 d=p-l;return 1./(1.+dot(d,d)/radius);}
float depth(vec4 c){return dot(c.rgb,vec3(1.,1./255.,1./65025.));}
void main(){
 if(mirrorPass>.5&&pos.y<.18)discard;
 vec3 N=normalize(normal),C=base;vec2 uv=abs(N.y)>.55?pos.xz:abs(N.x)>.55?pos.zy:pos.xy;
 float fine=noise(uv*92.);
 float tileId=-1.,mean=1.,strength=0.;
 if(kind>.5&&kind<1.5){tileId=1.;mean=.82;strength=.10;}
 if(kind>1.5&&kind<2.5){tileId=0.;mean=.51;strength=.30;}
 if(kind>2.5&&kind<3.5){tileId=2.;mean=.68;strength=.18;}
 if(kind>3.5&&kind<4.5){tileId=3.;mean=.27;strength=.83;}
 if(kind>6.5&&kind<7.5&&N.y>.8){tileId=5.;mean=.35;strength=.23;}
 if(kind>7.5&&kind<8.5){tileId=4.;mean=.71;strength=.23;}
 if(tileId>=0.){
 vec2 tv=uv*(kind>7.5?2.1:.68);if(kind>1.5&&kind<2.5&&abs(normal.y)<.55)tv=uv.yx*.68;
 if(kind>3.5&&kind<4.5){tv=abs(N.x)>.16?vec2(pos.z,pos.x):pos.xz;tv*=.53;}
 vec2 cell=vec2(mod(tileId,3.),floor(tileId/3.));
 vec2 tc=(cell+(.004+.992*fract(tv)))/vec2(3.,2.);
 vec3 bump=texture2D(relief,tc).xyz*2.-1.;
 vec3 T=abs(N.y)>.55?vec3(1,0,0):abs(N.x)>.55?vec3(0,0,1):vec3(1,0,0);
 T=normalize(T-N*dot(N,T));vec3 B=normalize(cross(N,T));
 vec3 vertical=abs(N.y)>.55?vec3(0,0,1):vec3(0,1,0);if(dot(B,vertical)<0.)B=-B;
 N=normalize(N+((kind<1.5?.055:kind>7.5?.12:.23)*(bump.x*T+bump.y*B)));
 float lum=dot(texture2D(atlas,tc).rgb,vec3(.299,.587,.114));
 float lof=1.-smoothstep(16.,58.,distance(eye,pos));C*=mix(1.,clamp(lum/mean,.55,1.55),strength*lof);
 }
 if(kind>.5&&kind<1.5){C*=.994+.012*fine;}
 if(kind>1.5&&kind<2.5){vec2 guv=abs(normal.y)>.55?uv:uv.yx;vec2 g=vec2(guv.x*.42,guv.y*34.);float grain=noise(g+vec2(0.,noise(uv*1.2)*1.7));C*=.91+.13*grain+.015*fine;
 if(abs(N.y)>.7){float seam=min(fract(uv.y*5.4),1.-fract(uv.y*5.4));C*=.81+.19*smoothstep(.0,.025,seam);}}
 if(kind>2.5&&kind<3.5){vec2 gr=abs(fract(uv*1.67)-.5);C*=(.89+.11*(1.-smoothstep(.477,.5,max(gr.x,gr.y))))*(.98+.04*fine);}
 if(kind>3.5&&kind<4.5){vec2 t=abs(N.x)>.16?vec2(pos.z,pos.x):vec2(pos.x,pos.z);float row=floor(t.y*3.6);float tile=fract(t.x*5.1+.5*mod(row,2.));C*=.73+.17*sin(tile*3.14159)+.10*smoothstep(.02,.15,fract(t.y*3.6))+.1*noise(floor(t*vec2(5.1,3.6)));}
 if(kind>5.5&&kind<6.5){float waves=sin(uv.x*10.+uv.y*9.+tick*1.3)+sin(uv.y*17.-tick+sin(uv.x*5.));N=normalize(vec3(waves*.052,1.,sin(uv.y*13.+tick)*.064));C=mix(C,vec3(.72,.90,.81),pow(max(0.,waves*.52),6.)*.68);C*=.90+.14*noise(uv*4.);}
 if(kind>6.5&&kind<7.5)C*=.97+.035*noise(uv*27.);
 if(kind>7.5&&kind<8.5)C*=.95+.05*fine;
 vec3 L=normalize(vec3(-.59,.89,.57)),V=normalize(eye-pos);float nl=max(dot(N,L),0.);
 vec3 sc=shadow.xyz/shadow.w*.5+.5;float shade=0.;float bias=.0012+.0015*(1.-nl);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){shade+=step(sc.z-bias,depth(texture2D(shadowMap,sc.xy+vec2(float(x),float(y))*.00068)));}
 shade/=9.;if(sc.x<.001||sc.x>.999||sc.y<.001||sc.y>.999)shade=1.;
 float ao=ambientField(pos+normalize(normal)*.16);
 float hemi=.46+.33*ao+.065*N.y;vec3 day=C*(vec3(.85,.9,1.)*hemi+vec3(1.,.936,.79)*nl*(.10+.56*shade));
 float groundAO=1.-.082*exp(-max(0.,pos.y-.2)*3.5);day*=groundAO;
 float rough=kind<.5?.45:kind<1.5?.94:kind<2.5?.64:kind<3.5?.61:kind<4.5?.64:kind<6.5?.14:.84;
 day+=vec3(1.,.91,.75)*min(.62,gloss(N,V,L,rough))*shade;
 float q=-pos.z;
 float room=pos.x>16.||q<0.||pos.y>3.23?0.:(q>7.&&pos.x>11.?1.:(q<4.1&&pos.x<12.5?2.:(q>7.&&pos.x>8.8?5.:(pos.x>11.?4.:3.))));
 vec3 reflection=reflect(-V,N);
 vec3 env=mix(reflectionColor(reflection,room,0.),reflectionColor(reflection,room,1.),night);
 float fres=pow(1.-abs(dot(N,V)),5.);
 if(kind>5.5&&kind<6.5){
  if(mirrorPass<.5){
   vec4 p=mirrorVP*vec4(pos,1.);vec2 at=p.xy/p.w*.5+.5;
   at+=N.xz*.013;
   if(at.x>.002&&at.x<.998&&at.y>.002&&at.y<.998)env=texture2D(waterMirror,at).rgb;
  }
  day=mix(C*(.65+.10*sin(pos.x*7.+pos.z*9.+tick*.6)),env,.24+.68*fres);
 }
 if(kind>1.5&&kind<3.5)day=mix(day,env,.018+.13*fres);
 float home=0.;home+=lamp(pos,vec3(9.6,2.8,-1.7),1.4)+lamp(pos,vec3(4.9,2.7,-5.6),1.5)+lamp(pos,vec3(14.1,2.8,-4.8),1.4)+lamp(pos,vec3(3.5,2.85,-2.),.95)+lamp(pos,vec3(6.5,2.85,-2.),.95)+lamp(pos,vec3(1.,2.8,-9.),.8)+lamp(pos,vec3(10.,2.8,-9.),.8)+lamp(pos,vec3(1.,2.8,-5.5),.8);
 float clinic=lamp(pos,vec3(12.2,2.65,-9.4),1.9)+lamp(pos,vec3(15.2,2.7,-9.3),1.7);
 float garden=lamp(pos,vec3(1.9,.4,.66),.5)+lamp(pos,vec3(7.9,.4,.7),.5)+lamp(pos,vec3(18.5,.4,-4.4),.6);
 vec3 after=C*(vec3(.14,.17,.24)+vec3(1.,.70,.40)*(home*.73+garden*.8)+vec3(.92,.91,.79)*clinic*.73);
 if(kind>5.5&&kind<6.5){day+=vec3(.4,.54,.59)*pow(1.-max(dot(N,V),0.),3.)*.55;after=mix(after,env,.24+.68*fres);after+=vec3(.06,.30,.30)*(.10+lamp(pos,vec3(3.55,0.,-8.42),.35)+lamp(pos,vec3(7.15,0.,-8.42),.35));}
 if(kind>8.5){after=mix(after,kind<9.5?vec3(1.,.83,.54):vec3(.93,1.,1.),.9);}
 after*=.77+.29*ao;float alpha=1.;if(kind>4.5&&kind<5.5){float fr=pow(1.-abs(dot(N,V)),2.4);day=mix(env,vec3(.76,.89,.87),.18);alpha=.065+fr*.38;after=mix(env,vec3(.33,.40,.45),.14);}
 if(bakeAt.x>=0. && roof>.5 && kind<8.5 && (kind<4.5||kind>6.5)){
  vec3 sunlight=texture2D(surfaceLight,bakeAt).rgb*(255./155.);
  vec3 lamplight=texture2D(surfaceNight,bakeAt).rgb*(255./155.);
  if(kind>7.5&&kind<8.5){sunlight=softDay;lamplight=softNight;}
  sunlight=vec3(.12)+pow(max(sunlight,vec3(.001)),vec3(.43));
  day=mix(C*sunlight,day,.025);
  after=C*pow(max(lamplight,vec3(.001)),vec3(.78))*1.08;
 }
 vec3 c=mix(day,after,night);
 if(kind>5.5&&kind<6.5)alpha=.83;
 vec3 haze=mix(vec3(.82,.85,.85),vec3(.12,.17,.23),night);
 c=mix(c,haze,smoothstep(28.,105.,distance(pos,eye))*.9);
 gl_FragColor=vec4(c,alpha);
}`;
const depthFS=`precision highp float;void main(){float d=gl_FragCoord.z;vec3 enc=fract(d*vec3(1.,255.,65025.));enc.xy-=enc.yz/255.;gl_FragColor=vec4(enc,1.);}`;
function program(gl,vs,fs){let prog=gl.createProgram();for(let [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){let s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));return prog}
function gpu(canvas,gl,materials){
 const main=program(gl,vert,frag),depthP=program(gl,vert,depthFS);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 const normals=new Map();
 const normalKey=i=>vertices[i].toFixed(5)+','+vertices[i+1].toFixed(5)+','+vertices[i+2].toFixed(5);
 for(let i=0;i<vertices.length;i+=11)if(vertices[i+9]===8){const key=normalKey(i),sum=normals.get(key)||[0,0,0];for(let c=0;c<3;c++)sum[c]+=vertices[i+3+c];normals.set(key,sum);}
 for(const [key,n] of normals)normals.set(key,unit(n));
 const solid=[],trans=[];
 for(let i=0;i<vertices.length;i+=11){
  let bag=vertices[i+10]===3||vertices[i+9]===5||vertices[i+9]===6?trans:solid;
  for(let j=0;j<11;j++)bag.push(j>=3&&j<6&&vertices[i+9]===8?normals.get(normalKey(i))[j-3]:vertices[i+j]);
  const at=i/11*2;bag.push((surfaceUV[at]??-65535)/65535,(surfaceUV[at+1]??0)/65535);
  for(let c=0;c<6;c++)bag.push((softLight[i/11*6+c]??130)/155);
 }
 const opaqueCount=solid.length/19,count=vertices.length/11;
 const merged=new Float32Array(count*19);merged.set(solid);merged.set(trans,solid.length);gl.bufferData(gl.ARRAY_BUFFER,merged,gl.STATIC_DRAW);
 function pass(prog){const attr=['p','n','col','material','grp','lightUV','clothDay','clothNight'].map(k=>gl.getAttribLocation(prog,k));const uni=Object.fromEntries(['vp','light','eye','roof','rise','night','tick','shadowMap','atlas','relief','irradiance','environment','surfaceLight','surfaceNight','waterMirror','mirrorVP','mirrorPass'].map(k=>[k,gl.getUniformLocation(prog,k)]));return {prog,attr,uni}}
 let mainPass=pass(main),shadowPass=pass(depthP);
 function bind(s){gl.useProgram(s.prog);let off=0;s.attr.forEach((loc,i)=>{let n=i<3||i>5?3:i===5?2:1;if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,76,off*4)}off+=n});}
 const size=Math.min(3072,gl.getParameter(gl.MAX_TEXTURE_SIZE)),fbo=gl.createFramebuffer(),sm=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,sm);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(let param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST);
 for(let param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sm,0);
 const rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 const sampleAtlas=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sampleAtlas);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,materials.atlas);
 for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0);
 for(const [unit,image] of [[2,materials.relief],[3,materials.irradiance],[4,materials.environment],[5,materials.surfaceLight],[6,materials.surfaceNight],[7,materials.environment]]){
  let source=image;
  const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if(image.width>limit||image.height>limit){
   const scaled=document.createElement('canvas'),ratio=Math.min(limit/image.width,limit/image.height);
   scaled.width=Math.floor(image.width*ratio);scaled.height=Math.floor(image.height*ratio);
   scaled.getContext('2d').drawImage(image,0,0,scaled.width,scaled.height);source=scaled;
  }
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  for(const parameter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,parameter,gl.LINEAR);
  for(const parameter of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,parameter,gl.CLAMP_TO_EDGE);
 }
 gl.activeTexture(gl.TEXTURE0);

 const mirrorFB=gl.createFramebuffer(),mirrorTex=gl.createTexture(),mirrorDepth=gl.createRenderbuffer();
 let mirrorW=0,mirrorH=0;
 function mirrorSize(w,h){if(w===mirrorW&&h===mirrorH)return;mirrorW=w;mirrorH=h;
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,mirrorTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(let a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR);
  for(let a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorFB);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirrorTex,0);
  gl.bindRenderbuffer(gl.RENDERBUFFER,mirrorDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,mirrorDepth);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
 }
 let lastKey=null;

 return function(state){
 const {eye,target,roof,rise,night,time,fov}=state;let key=roof+'-'+Math.round(rise*22);
 if(lastKey!==key){lastKey=key;gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,size,size);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);bind(shadowPass);let u=shadowPass.uni;gl.uniformMatrix4fv(u.vp,false,lightMat);gl.uniform1f(u.roof,roof);gl.uniform1f(u.rise,rise);gl.drawArrays(gl.TRIANGLES,0,opaqueCount);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);bind(mainPass);let u=mainPass.uni;
 gl.uniformMatrix4fv(u.vp,false,mul(perspective(fov,canvas.width/canvas.height),view(eye,target)));
 gl.uniformMatrix4fv(u.light,false,lightMat);gl.uniform3fv(u.eye,eye);gl.uniform1f(u.roof,roof);gl.uniform1f(u.rise,rise);gl.uniform1f(u.night,night);gl.uniform1f(u.tick,time);gl.uniform1i(u.shadowMap,0);gl.uniform1i(u.atlas,1);gl.uniform1i(u.relief,2);gl.uniform1i(u.irradiance,3);gl.uniform1i(u.environment,4);gl.uniform1i(u.surfaceLight,5);gl.uniform1i(u.surfaceNight,6);gl.uniform1i(u.waterMirror,7);gl.bindTexture(gl.TEXTURE_2D,sm);

 // True planar pool reflection, evaluated on every live frame. No panorama projection.
 const reflectedEye=[eye[0],.28-eye[1],eye[2]],reflectedTarget=[target[0],.28-target[1],target[2]];
 const reflectionVP=mul(perspective(fov,canvas.width/canvas.height),view(reflectedEye,reflectedTarget));
 gl.uniformMatrix4fv(u.mirrorVP,false,reflectionVP);
 const mw=Math.min(768,Math.max(256,Math.round(canvas.width*.5))),mh=Math.round(mw*canvas.height/canvas.width);
 mirrorSize(mw,mh);
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,sm); // detach sampler from target during pass
 gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorFB);gl.viewport(0,0,mw,mh);
 gl.clearColor(.70*(1-night)+.045*night,.79*(1-night)+.07*night,.83*(1-night)+.11*night,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniformMatrix4fv(u.vp,false,reflectionVP);gl.uniform3fv(u.eye,reflectedEye);gl.uniform1f(u.mirrorPass,1);
 gl.drawArrays(gl.TRIANGLES,0,opaqueCount);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
 gl.uniformMatrix4fv(u.vp,false,mul(perspective(fov,canvas.width/canvas.height),view(eye,target)));gl.uniform3fv(u.eye,eye);gl.uniform1f(u.mirrorPass,0);
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,mirrorTex);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sm);
 gl.drawArrays(gl.TRIANGLES,0,opaqueCount);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,opaqueCount,count-opaqueCount);gl.depthMask(true);gl.disable(gl.BLEND);
 };
}
export function renderer(canvas,materials){
 let gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(gl){try{return {draw:gpu(canvas,gl,materials),hardware:true,canvas}}catch(err){console.warn('Mode grafis ringan',err);const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement}}
 return {draw:fallbackRenderer(canvas,view,materials),hardware:false,canvas};
}
