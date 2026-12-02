import {walls as cadWalls} from './cad.js';
export const walls=cadWalls.flatMap(w=>w[0]===1.935 && w[1]===7.9 ? [[...w.slice(0,1),8.83,w[2],w[3]]] : [w]);
export const rooms=[
 {id:'front',name:'Carport & Fasad Depan',short:'Carport',type:'Eksterior',pic:'facade',rect:[12.55,0,19,3],pos:[21.85,4.65],look:[15.4,5.65],desc:'Carport terbuka di sisi kanan fasad, dengan akses langsung menuju ruang keluarga.'},
 {id:'clinic',name:'Area Klinik',short:'R. tunggu',type:'Klinik',pic:'clinic',rect:[14.35,7,16,11],pos:[15.35,9.85],look:[14.55,7.45],desc:'Ruang tunggu dan ruang periksa memiliki akses tersendiri melalui ram di sisi timur.'},
 {id:'family',name:'Ruang Keluarga',short:'R. keluarga',type:'Hunian',pic:'family',rect:[8,0,12.5,3],extra:[[8,3,11,4.1]],pos:[12.15,2.15],look:[8.6,1.43],desc:'Ruang keluarga menghubungkan akses utama rumah dengan dapur dan kamar tidur.'},
 {id:'kitchen',name:'Dapur & Kolam Renang',short:'Dapur / makan',type:'Hunian',pic:'kitchen',rect:[2,4.1,11,7],pos:[8.54,5.13],look:[5.25,6.42],desc:'Pintu lipat kaca menghubungkan ruang makan dengan dek jati selebar 1,1 m di tepi kolam.'},
 {id:'master',name:'Kamar Utama',short:'Kamar utama',type:'Hunian',pic:'bedroom',rect:[11,3,16,7],pos:[11.7,3.8],look:[14.3,4.75],desc:'Kamar utama berada di sisi timur ruang keluarga. Kayu natural dan tekstil netral memberi suasana tenang.'},
 {id:'gym',name:'Gym & Mushola',short:'Gym',type:'Hunian',pic:'gym',rect:[9,7,11,11],pos:[9.37,7.72],look:[10.1,10],desc:'Gym dan mushola berada di dua sisi area kolam. Keduanya dapat dijelajahi melalui denah.'},
 {id:'prayer',name:'Mushola',type:'Hunian',rect:[0,7.75,2,11],pos:[1.5,8.32],look:[.68,10.1]},
 {id:'bed2',name:'Kamar Tidur 2',pic:'bedroom',type:'Hunian',rect:[2,0,5,4.1],pos:[2.67,3.46],look:[3.65,1.2]},
 {id:'bed3',name:'Kamar Tidur 3',type:'Hunian',rect:[5,0,8,4.1],pos:[5.55,3.48],look:[6.8,1.0]},
 {id:'bath2',name:'WC Dalam KT 2',short:'WC KT 2',type:'Servis',rect:[0,0,2,1.9],pos:[1.45,.58],look:[.6,1.16]},
 {id:'bath',name:'WC Umum',type:'Servis',rect:[0,1.9,2,4.1],pos:[1.4,3.65],look:[.66,2.45]},
 {id:'laundry',name:'Laundry',type:'Servis',rect:[0,4.1,2,7],pos:[1.34,6.1],look:[.48,5.1]},
 {id:'exam',name:'Ruang Konsultasi / Periksa',short:'R. periksa',type:'Klinik',rect:[11,7,14.35,11],pos:[13.65,7.75],look:[12.1,9.85]},
 {id:'deck',name:'Dek Terbuka',pic:'kitchen',type:'Eksterior',rect:[2.065,7,8.935,8.1],pos:[5.35,7.64],look:[5.5,10.1]},
 {id:'pool',name:'Kolam Renang',type:'Eksterior',rect:[2.45,8.3,8.55,10.8],pos:[3.0,7.86],look:[6.1,9.78]},
 {id:'east',name:'Parkir & Ram Klinik',short:'Akses timur',type:'Eksterior',rect:[17.3,3,19,11],pos:[17.15,8.35],look:[15.98,9.95]},
 {id:'bathm',name:'WC Kamar Utama',short:'WC',type:'Servis',rect:[11,5.05,12.55,7],pos:[11.98,5.62],look:[11.46,6.5]},
 {id:'service',name:'Ruang Servis',short:'Servis',type:'Servis',rect:[16,5,17.3,7],pos:[16.77,6.35],look:[16.4,5.45]},
 {id:'pass',name:'Akses Mushola',short:'Akses',type:'Eksterior',rect:[0,7,2,7.75],pos:[1.15,7.39],look:[1.9,7.38]}
];
// a = horizontal along CAD X, b = vertical along CAD Y. Coordinates are metres.
export const windows=[
 ['a',0,2.60,4.35,.84,2,'glass'],['a',0,5.65,7.40,.84,2,'glass'],['a',0,8,12.5,.28,4,'glass'],
 ['a',11,11.1,15.9,.44,4,'glass'],['a',7,9.88,11,.35,1,'glass']
];
export const doors=[
 ['b',12.5,1.65,2.65,'slide'],['b',16,9.36,10.46,'slide'],['a',7,2.055,8,'fold'],
 ['a',4.1,1,1.85],['a',4.1,2.3,3.15],['a',4.1,5.1,5.95],['b',2,.15,1],
 ['a',7,1,1.85],['b',0,6.95,7.8],['b',11,3.35,4.2],['b',12.55,5.35,6.075],['b',17.3,6,6.8],
 ['a',7,12.729,13.704],['b',14.35,7.1,7.8],['b',2,7.9,8.83],['a',7,9.02,9.88]
];
export const floors=[
 [0,0,2,1.9,'tile'],[0,1.9,2,4.1,'tile'],[2,0,5,4.1,'wood'],[12.56,.10,14.06,2.90,'tile'],[5,0,8,4.1,'wood'],
 [8,0,12.5,3,'oak'],[8,3,11,4.1,'oak'],[0,4.1,2,7,'tile'],[0,7,2,7.75,'tile'],
 [0,7.75,2,11,'oak'],[2,4.1,11,7,'oak'],[11,3,16,7,'wood'],[11,5.05,12.55,7,'tile'],
 [9,7,11,11,'oak'],[11,7,16,11,'tile'],[16,5,17.3,7,'tile'],[2.065,7,8.935,8.1,'deck']
];
export function floorHeight(x,q){
 if(x>=16 && x<=17.21 && q>=7.96 && q<=10.56) return .028+.172*Math.min(1,(q-7.96)/2.4);
 if(x>=16 && x<=17.21 && q>10.56 && q<=10.82)return .2;
 return floors.some(([a,b,c,d])=>x>=a-.07&&x<=c+.07&&q>=b-.07&&q<=d+.07)?.2:0;
}
export function roomAt(x,q){return [16,17,18,9,10,6,7,8,12,13,14,11,0,1,2,3,4,5,15].map(i=>rooms[i]).find(r=>[r.rect,...(r.extra||[])].some(([a,b,c,d])=>x>=a&&x<=c&&q>=b&&q<=d))}
