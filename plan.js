import {rooms,walls,doors,windows} from './project.js';
export function planSVG(){
 const s=41,X=x=>29+x*s,Y=q=>32+(11-q)*s;
 const rect=(x,q,w,d,attrs='')=>'<rect x="'+X(x)+'" y="'+Y(q+d)+'" width="'+w*s+'" height="'+d*s+'" '+attrs+'/>';
 const line=(x,q,u,r,attrs='')=>'<path d="M'+X(x)+' '+Y(q)+'L'+X(u)+' '+Y(r)+'" '+attrs+'/>';
 const rr=(x,q,w,d,fill='#e1d3bc')=>rect(x,q,w,d,'rx="1.5" fill="'+fill+'" stroke="#9e9885" stroke-width=".8"');
 const text=(x,q,t,cls='')=>'<text x="'+X(x)+'" y="'+Y(q)+'" text-anchor="middle" dominant-baseline="middle" '+cls+'>'+t+'</text>';
 let pieces=['<svg viewBox="0 0 846 522" aria-label="Denah interaktif dalam meter" role="group" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="timber" width="34" height="8" patternUnits="userSpaceOnUse"><path d="M0 0h34 M18 0v8" stroke="#b9aa91" stroke-opacity=".29" stroke-width=".7"/></pattern><pattern id="pave" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M0 0h17v17" fill="none" stroke="#acafa5" stroke-width=".7" opacity=".48"/></pattern></defs>'];
 pieces.push(rect(0,0,19,11,'fill="#d5dacb" stroke="#7a8271" stroke-width="1.5"'));
 const fills={Hunian:'#e9e2d4',Klinik:'#dfebe4',Servis:'#e2e3dd',Eksterior:'#ddd9cc'};
 const order=rooms.filter(r=>!['bathm','service','pool','deck'].includes(r.id)).concat(rooms.filter(r=>['bathm','service','deck','pool'].includes(r.id)));
 for(const r of order){let fill=r.id==='pool'?'#93c8c6':r.id==='deck'?'#c7aa86':fills[r.type];for(const [a,b,c,d] of [r.rect,...(r.extra||[])]){pieces.push(rect(a,b,c-a,d-b,'fill="'+fill+'"'),rect(a,b,c-a,d-b,'fill="url(#'+(r.type==='Hunian'||r.id==='deck'?'timber':'pave')+')"'))}}
 for(let [x,q,w,h] of [[2.91,1.28,2,1.2],[5.91,1.28,2,1.2],[13.86,4.19,2,1.8]])pieces.push(rr(x,q,w,h),rr(x+.04,q+.05,1.2,h-.1,'#c6c9b8'),rr(x+1.51,q+.12,.34,h-.24,'#f5f1e8'));
 for(let [x,q,w,h] of [[3.32,3.45,1.49,.54],[6.32,3.45,1.49,.54],[12.15,3.14,2.14,.56],[8.24,.72,.84,2.4],[12.03,.33,.33,1.18],[3.24,4.19,1.74,.60],[6.08,4.19,1.18,.60],[7.30,4.2,.6,.6],[5.15,5.58,1.6,.8],[11.3,8.08,.86,1.93],[12.76,9.28,1.30,.65],[9.49,9.1,.88,1.53]])pieces.push(rr(x,q,w,h));
 for(let x of [5.50,6.40])for(let q of [5.30,6.66])pieces.push(rr(x-.23,q-.22,.46,.44));
 for(let q of [8.98,10.25])pieces.push(rr(13.16,q-.22,.46,.44));
 for(let q of [7.48,8.18,8.88])pieces.push(rr(15.45,q-.23,.44,.46));
 const ellipse=(x,q,rx,ry,fill)=>'<ellipse cx="'+X(x)+'" cy="'+Y(q)+'" rx="'+rx*s+'" ry="'+ry*s+'" fill="'+fill+'" stroke="#9e9885" stroke-width=".8"/>';
 for(const [x,q] of [[.46,1.34],[.48,2.58],[11.38,6.43]])pieces.push(ellipse(x,q,.22,.32,'#f7f7ef'),rr(x-.205,q+.18,.41,.16,'#ecece1'));
 for(const [x,q] of [[.27,.12],[.24,3.56],[11.26,5.12]])pieces.push(rr(x,q,.57,.4),ellipse(x+.29,q+.2,.22,.14,'#f7f7ef'));
 pieces.push(rr(.14,4.43,.69,.74,'#f4f2ec'),rr(.15,5.41,.58,1.35),rr(16.12,5.12,.76,.48));
 for(const q of [9.08,10.08])pieces.push(rr(.19,q,1.12,.66,'#b5b797'));
 pieces.push(rr(.12,7.89,.67,.27),rr(10.54,8.03,.30,.77),ellipse(9.89,1.64,.55,.55,'#cdb394'),rr(15.43,3.72,.42,.40),rr(15.43,6.09,.42,.40));
 pieces.push(rr(3.35,4.30,.52,.37,'#c6d1cd'),rr(4.30,4.29,.54,.40,'#777970'));
 pieces.push(rect(16,7.96,1.2,2.4,'fill="#dad6cb" stroke="#a69e8e"'),line(16.6,8.12,16.6,10.25,'stroke="#8f9186"'),line(16.48,10.02,16.6,10.25,'stroke="#8f9186"'),line(16.72,10.02,16.6,10.25,'stroke="#8f9186"'));
 for(let [x,q,X1,Q1] of walls)pieces.push(rect(x,q,X1-x,Q1-q,'fill="#555a4e"'));
 for(let [axis,f,a,b] of windows){pieces.push(axis==='a'?line(a,f,b,f,'stroke="#69918d" stroke-width="2"'):line(f,a,f,b,'stroke="#69918d" stroke-width="2"'))}
 for(let [axis,f,a,b,t] of doors){
 if(t){pieces.push(axis==='a'?line(a,f,b,f,'stroke="#a58e70" stroke-dasharray="4 3"'):line(f,a,f,b,'stroke="#a58e70" stroke-dasharray="4 3"'));continue}
 const x=axis==='a'?a:f,q=axis==='a'?f:a,sz=(b-a)*s*.92;
 const swing=axis==='a'?'v'+sz+'a'+sz+' '+sz+' 0 0 0 '+sz+' -'+sz:'h-'+sz+'a'+sz+' '+sz+' 0 0 1 '+sz+' -'+sz;
 pieces.push('<path d="M'+X(x)+' '+Y(q)+swing+'" fill="none" stroke="#a79b82" stroke-width="1"/>');
 }
 const labels={front:[15.7,1.53],family:[10.33,2.55],clinic:[15.13,9.37],exam:[12.83,8.83],kitchen:[6.35,5.67],master:[14.14,6.26],deck:[5.46,7.57],pool:[5.5,9.6],east:[18.15,7.42],gym:[10.00,8.40],bed2:[3.52,3.32],bed3:[6.54,3.33],prayer:[1.0,9.26],pass:[1.,7.37]};
 for(const r of order){
 let [a,b,c,d]=r.rect,[cx,cq]=labels[r.id]||[(a+c)/2,(b+d)/2];
 let area=[r.rect,...(r.extra||[])].map(([a,b,c,d])=>rect(a,b,c-a,d-b,'class="zone" fill="transparent" fill-opacity=".48"')).join('');
 pieces.push('<g class="area" role="button" tabindex="0" data-room="'+r.id+'" aria-label="Masuk ke '+r.name+'"><title>'+r.name+'</title>'+area+text(cx,cq,r.short||r.name)+'</g>')
 }
 pieces.push('<g fill="none" stroke="#87907e" stroke-width="1">'+line(0,11.34,19,11.34)+line(0,11.20,0,11.48)+line(19,11.20,19,11.48)+line(19.37,0,19.37,11)+line(19.24,0,19.5,0)+line(19.24,11,19.5,11)+'</g>'+text(9.5,11.58,'19,00 m','class="dim"')+'<text x="'+X(19.64)+'" y="'+Y(5.5)+'" transform="rotate(-90 '+X(19.64)+' '+Y(5.5)+')" text-anchor="middle" class="dim">11,00 m</text>'+text(9.5,-.58,'FASAD DEPAN','class="dim"')+'</svg>');
 return pieces.join('');
}
