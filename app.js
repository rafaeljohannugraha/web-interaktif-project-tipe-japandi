import {rooms,roomAt,floorHeight} from './project.js';
import {fillIcons,icon} from './icons.js';
import {planSVG} from './plan.js';
import {loadMaterials} from './materials.js';
import {Panorama} from './panorama.js';
const $=id=>document.getElementById(id),stage=$('stage'),viewer=$('viewer'),modal=$('modal');
const panorama=new Panorama(stage);
let anchor='',photoController=null,lastCamera=null;
function stopPhoto(){
 if(!photoController)return;photoController.abort();photoController=null;$('photo-hd').hidden=true;
 $('hd').setAttribute('aria-pressed','false');$('hd').querySelector('span').textContent='Render HD';ui();dirty=true;startFrame()
}
$('hd').onclick=async()=>{
 if(photoController){stopPhoto();return}if(!lastCamera)return;
 const controller=new AbortController();photoController=controller;
 const layer=$('photo-hd');layer.hidden=false;layer.width=1;layer.height=1;
 $('hd').setAttribute('aria-pressed','true');$('hd').querySelector('span').textContent='Tutup HD';
 const status=msg=>{if(!controller.signal.aborted)$('tag-text').textContent=msg};
 const fail=()=>{if(!controller.signal.aborted){stopPhoto();tell('Render HD belum tersedia di peramban ini. Model interaktif tetap dapat dijelajahi.')}};
 status('Render HD · menyiapkan gambar');
 try{const {renderPhoto}=await import('./trace.js');await renderPhoto(layer,lastCamera,controller.signal,status,fail)}catch{fail()}
};

fillIcons();
const tours=['bed2','kitchen','deck','family','master','clinic','front','gym'].map(id=>rooms.find(r=>r.id===id)),byId=new Map(rooms.map(r=>[r.id,r]));
$('cards').innerHTML=tours.map((r,i)=>'<button class="card" data-tour="'+r.id+'" aria-current="'+(i===0)+'" title="Masuk ke '+r.name+'"><div class="card-image"><img src="assets/tour-'+r.pic+'.webp" alt="" loading="lazy"><span class="selected-dot">✓</span></div><div class="card-info"><div><strong>'+r.name+'</strong><small>'+r.type+'</small></div>'+icon('right',14)+'</div></button>').join('');
$('plan').innerHTML=planSVG();
let mode='visual',night=false,roof=true,active='front',engine=null,loading=null,model=null,lastNotice=0;
let x=15.15,q=1.65,yaw=0,pitch=0,az=.57,elev=.61,radius=27.8,rise=1,animStart=0,orbitFromPlan=false;
let inputs=new Set(),pointers=new Map(),drag=null,pinch=0,dirty=true,frameId=0,lastTime=0,lastDraw=0,stamp=0,change=0,shadowNight=0,visible=true;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function tell(msg){$('notice').textContent=msg;$('notice').classList.add('visible');clearTimeout(lastNotice);lastNotice=setTimeout(()=>$('notice').classList.remove('visible'),3000)}
function resetOrbit(){az=.57;elev=.61;radius=27.8;rise=1;dirty=true}
function stopInput(){inputs.clear();pointers.clear();drag=null;pinch=0;document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'))}
function cameraRoom(id,panoramic=false){
 lastCamera=null;const r=byId.get(id)||tours[0];[x,q]=r.pos;
 if(model&&!model.validMove(x,q)){for(let k=1;k<16;k++){let ok=false;for(let j=0;j<16;j++){const a=j*Math.PI/8,u=x+Math.cos(a)*k*.06,v=q+Math.sin(a)*k*.06;if(model.validMove(u,v)){x=u;q=v;ok=true;break}}if(ok)break}}
 yaw=Math.atan2(r.look[0]-x,r.look[1]-q);pitch=id==='front'?.035:-.055;active=id;anchor=panoramic&&tours.some(t=>t.id===id)?id:'';panorama.load(anchor,night).then(()=>{dirty=true;startFrame()});dirty=true
}
function setSelected(){for(const card of document.querySelectorAll('.card')){const id=card.dataset.tour,r=({exam:'clinic',prayer:'gym',deck:'kitchen',pool:'kitchen',east:'clinic',bathm:'master'})[active]||active;card.setAttribute('aria-current',String(r===id&&(mode==='walk'||mode==='visual')))}}
function ui(){
 $('hd').hidden=mode!=='orbit';
 $('pano-view').hidden=true;
 $('pano-view').setAttribute('aria-pressed',String(Boolean(anchor)));
 $('pano-view').querySelector('span').textContent=anchor?'Kembali berjalan':'Panorama 360°';
 stage.dataset.mode=mode;stage.classList.toggle('night',night);
 $('full-light').innerHTML=icon(night?'sun':'moon',16)+'<span>'+(night?'Siang':'Malam')+'</span>';
 $('day').setAttribute('aria-pressed',String(!night));$('night').setAttribute('aria-pressed',String(night));
 document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('photo').hidden=mode!=='visual';$('world').hidden=!['walk','orbit'].includes(mode);$('plan').hidden=mode!=='plan';
 $('enter').hidden=mode!=='visual';$('hotspot').hidden=mode!=='visual';$('walk-tools').hidden=mode!=='walk';$('orbit-tools').hidden=mode!=='orbit';
 $('tag-text').textContent=({visual:night?'Simulasi malam':'Render Rumah Kafi',plan:'Denah interaktif',orbit:'Maket 3D',walk:anchor?'Panorama 360°':'Jalan-jalan · Real-time'})[mode];
 $('cap-kicker').textContent=({visual:'PERSPEKTIF EKSTERIOR',plan:'',orbit:'GESER UNTUK MEMUTAR · GULIR UNTUK ZOOM',walk:matchMedia('(pointer:coarse)').matches?'TOMBOL ARAH · GESER UNTUK MENOLEH':'WASD / PANAH · SERET UNTUK MENOLEH'})[mode];
 $('cap-title').textContent=({visual:'Fasad Depan & Carport',plan:'Pilih ruang pada denah untuk masuk ke model 3D.',orbit:roof?'Maket Bangunan':'Tata Ruang Terbuka',walk:byId.get(active)?.name||'Area Luar'})[mode];
 $('roof').querySelector('span').textContent=mode==='orbit'&&!roof?'Tutup atap':'Buka atap';
 $('roof').setAttribute('aria-pressed',String(mode==='orbit'&&!roof));
 setSelected();
}
function ensureEngine(){
 if(engine)return Promise.resolve();
 if(!loading)loading=Promise.all([import('./engine.js'),import('./model.js'),loadMaterials()]).then(([e,m,materials])=>{model=m;engine=e.renderer($('world'),materials);if(!engine.hardware)tell('Mode grafis ringan aktif.');dirty=true;}).catch(err=>{loading=null;throw err});
 return loading
}
let cpuWidth=720,costAverage=0,qualityChanged=0,gpuScale=matchMedia('(pointer:coarse)').matches?1.15:1.5,quality='auto',intervalAverage=20;
$('quality').onchange=e=>{quality=e.target.value;gpuScale=quality==='detail'?1.8:quality==='light'?.85:1.35;dirty=true;fitCanvas();startFrame()};
function fitCanvas(){
 if(!engine)return;const c=engine.canvas,rect=stage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,engine.hardware?Math.min(gpuScale,Math.sqrt(2100000/(rect.width*rect.height))):Math.min(1,cpuWidth/rect.width));
 const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
 if(c.width!==w||c.height!==h){c.width=w;c.height=h;dirty=true}
}
function startFrame(){if(!frameId&&visible&&!document.hidden&&(mode==='orbit'||mode==='walk')){lastTime=performance.now();frameId=requestAnimationFrame(frame)}}
function frame(t){
 frameId=0;if(!engine||!visible||document.hidden||(mode!=='walk'&&mode!=='orbit'))return;
 const dt=Math.min(.07,(t-lastTime)/1000);lastTime=t;
 if(mode==='walk'&&inputs.size&&!modal.open){const f=Number(inputs.has('w')||inputs.has('arrowup'))-Number(inputs.has('s')||inputs.has('arrowdown')),s=Number(inputs.has('d')||inputs.has('arrowright'))-Number(inputs.has('a')||inputs.has('arrowleft'));const len=Math.hypot(f,s);
 if(len){stopPhoto();const startX=x,startQ=q;let dx=(Math.sin(yaw)*f+Math.cos(yaw)*s)*1.45*dt/len,dq=(Math.cos(yaw)*f-Math.sin(yaw)*s)*1.45*dt/len;
 const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dq))/.06)||1;for(let i=0;i<n;i++){if(model.validMove(x+dx/n,q))x+=dx/n;if(model.validMove(x,q+dq/n))q+=dq/n}if(anchor&&(x!==startX||q!==startQ)){anchor='';panorama.load('',night);ui()}dirty=true;
 if(t-stamp>220){const id=roomAt(x,q)?.id||'outside';if(id!==active&&!(active==='pool'&&id==='deck')){active=id;ui()}stamp=t}
 }}
 if(animStart){let u=Math.min(1,(t-animStart)/900),e=1-Math.pow(1-u,3);rise=.025+.975*e;if(orbitFromPlan)elev=1.50+(.94-1.5)*e;if(u===1){animStart=0;rise=1}dirty=true}
 const desired=night?1:0;if(Math.abs(shadowNight-desired)>.005){shadowNight+=Math.sign(desired-shadowNight)*Math.min(dt*3.2,Math.abs(desired-shadowNight));dirty=true}else shadowNight=desired;
 if(photoController&&!dirty){frameId=requestAnimationFrame(frame);return}
 const panoramic=mode==='walk'&&anchor&&panorama.ready;
 const cadence=panoramic?1000/60:engine.hardware?1000/60:1000/18;
 if(t-lastDraw>=cadence&&(dirty||!panoramic&&t-lastDraw>(engine.hardware?30:350))){
 fitCanvas();let eye,target,fov;
 if(mode==='orbit'){
 let aspect=engine.canvas.width/engine.canvas.height;let r=radius*Math.max(1,1.59/aspect);
 const cx=9.2,cz=-5.16,cy=1.37;eye=[cx+Math.sin(az)*Math.cos(elev)*r,cy+Math.sin(elev)*r,cz+Math.cos(az)*Math.cos(elev)*r];target=[cx,cy,cz];fov=.69;
 }else{const h=floorHeight(x,q)+1.65;eye=[x,h,-q];target=[x+Math.sin(yaw)*Math.cos(pitch),h+Math.sin(pitch),-q-Math.cos(yaw)*Math.cos(pitch)];fov=1.19}
 lastCamera={eye,target,fov,night,roof:mode==='walk'||roof};
 if(!panoramic||!panorama.orient(yaw,pitch,stage.clientHeight,fov)){
  const begin=performance.now();
  engine.draw({eye,target,roof:mode==='walk'?1:Number(roof),rise:mode==='walk'?1:rise,night:shadowNight,time:t/1000,fov});
  if(new URLSearchParams(location.search).has('uji'))window.dispatchEvent(new Event('japandi-frame'));
  if(!engine.hardware){
   const elapsed=performance.now()-begin;
   costAverage=costAverage?costAverage*.76+elapsed*.24:elapsed;
   if(t-qualityChanged>1300 && (costAverage>85||costAverage<32)){
    cpuWidth=Math.max(520,Math.min(900,cpuWidth+(costAverage>85?-90:50)));qualityChanged=t;
   }
  }
 }
 if(engine.hardware&&inputs.size&&lastDraw){
 intervalAverage=intervalAverage*.9+(t-lastDraw)*.1;
 if(quality==='auto'&&t-qualityChanged>2200){
  if(intervalAverage>34)gpuScale=Math.max(.8,gpuScale-.15);
  else if(intervalAverage<23)gpuScale=Math.min(matchMedia('(pointer:coarse)').matches?1.3:1.8,gpuScale+.08);
  qualityChanged=t;
 }
}
dirty=false;lastDraw=t;
 }
 frameId=requestAnimationFrame(frame)
}
function unlock(){if(document.pointerLockElement)document.exitPointerLock?.()}
async function switchMode(next,room,options={}){
 stopPhoto();const from=mode;if(from===next&&!room&&!options.force)return;const ticket=++change;
 stopInput();unlock();clearTimeout(switchMode.timer);$('fade').classList.remove('on');
 if(next==='walk'||next==='orbit'){
 $('tag-text').textContent='Memuat model 3D…';stage.setAttribute('aria-busy','true');
 try{await ensureEngine();stage.setAttribute('aria-busy','false')}catch(e){console.error(e);tell('Model 3D gagal dimuat. Coba muat ulang halaman.');return}if(ticket!==change)return;
 }
 if(next==='walk'&&!reduced){$('fade').classList.add('on');await new Promise(r=>setTimeout(r,130));if(ticket!==change)return}
 mode=next;if(next!=='walk'){anchor='';panorama.load('',night)}animStart=0;rise=1;orbitFromPlan=false;
 if(next==='walk')cameraRoom(room||'front',options.panorama===true);
 if(next==='visual')active='front';
 if(next==='orbit'){
 if(from==='plan'){roof=false;orbitFromPlan=true;elev=reduced?.94:1.50;az=.21;if(!reduced){animStart=performance.now();rise=.025}}
 if(options.openRoof){roof=false;elev=.98}
 }
 ui();dirty=true;fitCanvas();startFrame();if(next==='walk'||next==='orbit')stage.focus({preventScroll:true});
 if(next==='walk'){let rect=stage.getBoundingClientRect();if(rect.bottom<150||rect.top< -100)stage.scrollIntoView({behavior:reduced?'instant':'smooth',block:'center'})}
 switchMode.timer=setTimeout(()=>$('fade').classList.remove('on'),50)
}
function toggleRoof(){stopPhoto();if(mode!=='orbit'){switchMode('orbit',null,{openRoof:true});return}roof=!roof;if(!roof)elev=Math.max(.96,elev);dirty=true;ui();startFrame()}
function dayMode(on){stopPhoto();night=on;if(mode==='walk'&&anchor)panorama.load(anchor,night).then(()=>{dirty=true;startFrame()});ui();dirty=true;startFrame()}
$('full-light').onclick=()=>dayMode(!night);$('full-rooms').onclick=()=>openModal('rooms');
$('day').onclick=()=>dayMode(false);$('night').onclick=()=>dayMode(true);$('enter').onclick=()=>switchMode('walk','front');$('hotspot').onclick=()=>switchMode('walk','family');
$('pano-view').onclick=()=>{if(anchor){anchor='';panorama.load('',night);dirty=true;ui();startFrame()}else switchMode('walk',active,{panorama:true})};
$('roof').onclick=toggleRoof;$('explore').onclick=()=>{if(modal.open)modal.close();viewer.scrollIntoView({behavior:reduced?'instant':'smooth',block:'center'})};
$('reset').onclick=()=>{stopPhoto();if(mode==='orbit'){resetOrbit();roof=true;animStart=0;ui();startFrame()}else if(mode==='walk'){switchMode('walk','front')}else {switchMode('visual',null,{force:true});dayMode(false)}tell('Tampilan diatur ulang.')};
document.querySelectorAll('.modes button').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));
document.querySelectorAll('.card').forEach(b=>b.onclick=()=>switchMode('walk',b.dataset.tour));
function planSelect(e){const z=e.target.closest('[data-room]');if(z){e.preventDefault();switchMode('walk',z.dataset.room)}}
$('plan').addEventListener('click',planSelect);$('plan').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')planSelect(e)});
function zoom(v){stopPhoto();radius=Math.max(9,Math.min(53,radius*v));dirty=true;startFrame()}
stage.addEventListener('wheel',e=>{if(mode==='orbit'){e.preventDefault();zoom(Math.exp(Math.sign(e.deltaY)*.085))}},{passive:false});
document.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>zoom(b.dataset.zoom==='in'?.86:1.16));
function look(dx,dy){stopPhoto();if(mode==='orbit'){az-=dx*.006;elev=Math.max(.08,Math.min(1.50,elev+dy*.006))}else if(mode==='walk'){yaw+=dx*.0044;pitch=Math.max(-1.35,Math.min(1.35,pitch-dy*.0041))}dirty=true;startFrame()}
stage.addEventListener('pointerdown',e=>{
 if(!['orbit','walk'].includes(mode)||e.target.closest('button')||document.pointerLockElement)return;
 e.preventDefault();stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];pinch=0;
});
stage.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId)||document.pointerLockElement)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pointers.size===2){let [a,b]=pointers.values(),dist=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&mode==='orbit')zoom(pinch/dist);pinch=dist;drag=null;return}
 if(drag)look(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]
});
function release(e){pointers.delete(e.pointerId);drag=pointers.size===1?Array.from(pointers.values())[0]:null;pinch=0}
stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);
stage.addEventListener('dblclick',e=>{if(mode==='walk'&&!e.target.closest('button')&&e.pointerType!=='touch'&&stage.requestPointerLock){try{Promise.resolve(stage.requestPointerLock()).catch(()=>{})}catch{}}});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===stage&&mode==='walk')look(e.movementX,e.movementY)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&viewer.classList.contains('expanded')){viewer.classList.remove('expanded');fullIcon();return}
 if(modal.open||mode!=='walk'||e.ctrlKey||e.metaKey||e.altKey||!['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(e.key.toLowerCase()))return;
 e.preventDefault();inputs.add(e.key.toLowerCase());startFrame()
});
document.addEventListener('keyup',e=>inputs.delete(e.key.toLowerCase()));window.addEventListener('blur',stopInput);
document.querySelectorAll('[data-move]').forEach(b=>{
 const down=e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);inputs.add(b.dataset.move);b.classList.add('pressed');startFrame()};
 const up=()=>{inputs.delete(b.dataset.move);b.classList.remove('pressed')};b.onpointerdown=down;b.onpointerup=up;b.onpointercancel=up;b.onlostpointercapture=up;
});
function fullIcon(){const yes=document.fullscreenElement===viewer||viewer.classList.contains('expanded');$('fullscreen').innerHTML=icon(yes?'exitfull':'full',18);$('fullscreen').setAttribute('aria-label',yes?'Keluar layar penuh':'Layar penuh');dirty=true;startFrame()}
$('fullscreen').onclick=async()=>{if(document.fullscreenElement){await document.exitFullscreen()}else if(viewer.classList.contains('expanded')){viewer.classList.remove('expanded')}else{try{if(!viewer.requestFullscreen)throw Error();await viewer.requestFullscreen()}catch{viewer.classList.add('expanded')}}fullIcon()};
document.addEventListener('fullscreenchange',fullIcon);new ResizeObserver(()=>{stopPhoto();dirty=true;fitCanvas();startFrame()}).observe(stage);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible){dirty=true;startFrame()}else stopInput()}).observe(stage);
document.addEventListener('visibilitychange',()=>{stopInput();startFrame()});
const specs=[['Ukuran tapak','19 × 11 m · 209 m²'],['Lantai / plafon / ring balk','+0,20 / +3,20 / +3,70 m'],['Atap · STR-09 Revisi 3','Dua limasan dan skylight kolam'],['Nok L1 timur / L2 barat','+5,55 / +5,48 m'],['Skylight kolam','5,75 × 4,00 m'],['Akses geser rumah / klinik','1,00 / 1,10 m'],['Ram akses klinik','1,20 × 2,40 m'],['Kaca fasad klinik','4,80 m · 4 panel'],['Dek / pintu lipat dapur','1,10 m / 2 panel'],['Kolam renang','6,10 × 2,50 m · dalam 1,20 m'],['Ranjang utama / kamar 2–3','180 × 200 / 120 × 200 cm'],['Meja makan · empat kursi','160 × 80 cm · tinggi 76 cm'],['Meja konsultasi','130 × 65 cm · tinggi 76 cm'],['Pencahayaan rumah / klinik','3000 K / 4000 K']];
function openModal(type){stopInput();unlock();$('modal-heading').textContent=({spec:'Spesifikasi Proyek',help:'Panduan Eksplorasi',rooms:'Pilih Ruangan'})[type];
 if(type==='spec')$('modal-body').innerHTML='<dl class="spec-list">'+specs.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><div class="swatches"><span><b style="background:#eee6d5"></b>Putih hangat</span><span><b style="background:#ac8056"></b>Jati natural</span><span><b style="background:#3c403b"></b>Aluminium gelap</span></div><p class="dialog-note"><strong>Rumah ini memberi ruang bagi keluarga untuk berkumpul, sekaligus menjaga privasi mereka saat klinik menerima pasien.</strong> Akses klinik yang terpisah membuat kegiatan keluarga tetap leluasa. Di ruang makan, pintu kaca dapat dilipat hingga terbuka ke dek dan kolam. Di sinilah kehangatan rumah paling terasa, saat cahaya pagi jatuh di meja makan atau percakapan keluarga berlanjut di tepi air.</p>';
 if(type==='help')$('modal-body').innerHTML=[['view','Perspektif','Lihat visual konsep fasad. Maket dan tur ruang mengikuti DED Revisi 3. Pilih Siang atau Malam untuk membandingkan suasana.'],['plan','Denah 2D','Klik nama atau bidang ruangan untuk masuk. Pilih Maket 3D dari denah untuk melihat dinding dan furnitur terangkat.'],['cube','Maket 3D','Seret untuk memutar 360°. Gunakan roda mouse, cubit dengan dua jari, atau tombol + dan − untuk zoom. Buka atap untuk melihat interior.'],['walk','Jalan-jalan','Cahaya dan bayangan sudah dihitung dari model untuk setiap permukaan. Gunakan WASD atau tombol panah untuk bergerak. Seret untuk menoleh, atau klik dua kali untuk mengunci mouse. Tekan Esc untuk melepasnya. Pada layar sentuh, gunakan tombol arah sambil menggeser tampilan.'],['view','Render HD','Di Maket 3D, pilih sudut lalu tekan Render HD untuk membuat gambar diam. Biarkan kamera diam saat sampel bertambah. Geser tampilan atau tekan Tutup HD untuk kembali menjelajah.'],['pin','Tur Cepat','Pilih kartu ruangan untuk langsung berjalan dari ketinggian mata 1,65 m. Seluruh titik tur memakai model bergerak yang sama. Pilih Kamar Tidur 2 atau Dek Terbuka untuk memeriksa detailnya.']].map(([ic,t,body])=>'<div class="help-row"><i>'+icon(ic,23)+'</i><div><h3>'+t+'</h3><p>'+body+'</p></div></div>').join('');
 if(type==='rooms')$('modal-body').innerHTML='<div class="room-list">'+rooms.map(r=>'<button data-go="'+r.id+'">'+icon('pin',15)+r.name+'</button>').join('')+'</div>';
 if(document.fullscreenElement===viewer&&modal.parentElement!==viewer)viewer.append(modal);
 modal.showModal();$('close').focus()
}
document.querySelectorAll('[data-modal]').forEach(b=>b.onclick=()=>openModal(b.dataset.modal));$('choose').onclick=()=>openModal('rooms');$('close').onclick=()=>modal.close();
modal.addEventListener('close',()=>{if(modal.parentElement===viewer)document.body.append(modal)});
modal.addEventListener('click',e=>{if(e.target===modal)modal.close();const b=e.target.closest('[data-go]');if(b){modal.close();switchMode('walk',b.dataset.go)}});
ui();

// Opt-in deterministic test interface; normal presentation does not expose test controls.
if(new URLSearchParams(location.search).has('uji'))window.japandi={
 go:async id=>switchMode('walk',id),night:dayMode,
 state:()=>({mode,active,x,q,yaw,pitch,height:floorHeight(x,q)+1.65,night,hardware:engine?.hardware,scale:gpuScale,interval:intervalAverage,vertices:model?.vertices.length/11,roof}),
 pose:(px,pq,pyaw,ppitch=0)=>{if(!model.validMove(px,pq))throw Error('Pose intersects obstacle');x=px;q=pq;yaw=pyaw;pitch=ppitch;dirty=true;startFrame()},
 valid:(px,pq)=>model.validMove(px,pq),camera:()=>lastCamera,
 expand:()=>{viewer.classList.add('expanded');fullIcon()},
};
