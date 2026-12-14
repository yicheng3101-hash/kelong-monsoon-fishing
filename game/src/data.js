// Kelong Monsoon — data tables: species, baits, shop stock, cast zones.
// A kelong is a stilt fishing platform standing out at sea off Malaysia.
// Everything here is original: names are the Malay market names for the fish,
// colours and prices are invented for the game.

export const W = 1280;
export const H = 720;
export const WATER_Y = 452;          // sea surface line
export const DAY_SECONDS = 240;      // one fishing day, 06:00 -> 19:00
export const QUOTA_RM = 320;         // what the jetty buyer hopes you bring in

// Cast zones are decided by where the bobber lands, left (near) to right (far).
export const ZONES = [
  { id: 'shallows', name: 'Shallows',  x0: 430, x1: 720,  depth: '2 m',  note: 'small, quick, forgiving' },
  { id: 'reef',     name: 'Reef Edge', x0: 720, x1: 990,  depth: '7 m',  note: 'the money water' },
  { id: 'channel',  name: 'Deep Channel', x0: 990, x1: 1260, depth: '18 m', note: 'slow bites, heavy fish' },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 legend.  fight = surge strength 1..5.
export const SPECIES = [
  // shallows
  { id:'tamban',   name:'Tamban',        zone:'shallows', rarity:0, kg:[0.08,0.30], rmKg:9,   fight:1, body:'#cfe3e8', back:'#5f8fa3', fin:'#e8b84b', shape:'slim' },
  { id:'kembung',  name:'Kembung',       zone:'shallows', rarity:0, kg:[0.15,0.45], rmKg:14,  fight:1, body:'#b9d6de', back:'#3e7d8c', fin:'#f2d06b', shape:'slim' },
  { id:'gelama',   name:'Gelama',        zone:'shallows', rarity:0, kg:[0.20,0.70], rmKg:16,  fight:2, body:'#e3d9c2', back:'#9a8a68', fin:'#c96f4a', shape:'deep' },
  { id:'duri',     name:'Ikan Duri',     zone:'shallows', rarity:1, kg:[0.30,1.10], rmKg:18,  fight:2, body:'#8fa3ad', back:'#46545e', fin:'#39434b', shape:'catfish' },
  { id:'senangin', name:'Senangin',      zone:'shallows', rarity:2, kg:[0.60,2.20], rmKg:38,  fight:3, body:'#e8e2d2', back:'#a89a7a', fin:'#d9a441', shape:'slim' },
  // reef edge
  { id:'kerisi',   name:'Kerisi',        zone:'reef', rarity:0, kg:[0.20,0.60], rmKg:22, fight:2, body:'#f2c9b8', back:'#c46a52', fin:'#f6e3a1', shape:'deep' },
  { id:'siakap',   name:'Siakap',        zone:'reef', rarity:1, kg:[0.70,3.40], rmKg:34, fight:3, body:'#cfd8dc', back:'#607d8b', fin:'#90a4ae', shape:'deep' },
  { id:'jenahak',  name:'Jenahak',       zone:'reef', rarity:1, kg:[0.80,3.00], rmKg:42, fight:3, body:'#f6d7c3', back:'#d98a63', fin:'#f2b880', shape:'deep' },
  { id:'kerapu',   name:'Kerapu',        zone:'reef', rarity:2, kg:[1.20,5.50], rmKg:55, fight:4, body:'#a9745a', back:'#6d4630', fin:'#8a5a3c', shape:'grouper', spots:true },
  { id:'merah',    name:'Ikan Merah',    zone:'reef', rarity:2, kg:[1.00,4.20], rmKg:58, fight:4, body:'#f0a58e', back:'#c74e3a', fin:'#f6c177', shape:'deep' },
  // deep channel
  { id:'tenggiri', name:'Tenggiri',      zone:'channel', rarity:1, kg:[1.50,6.50], rmKg:40, fight:4, body:'#c7dbe4', back:'#33617a', fin:'#f2d06b', shape:'slim', stripes:true },
  { id:'cobia',    name:'Aruan Tasik',   zone:'channel', rarity:2, kg:[2.50,9.00], rmKg:46, fight:5, body:'#9db3ba', back:'#3c4c54', fin:'#5b7078', shape:'slim' },
  { id:'pari',     name:'Pari',          zone:'channel', rarity:2, kg:[2.00,8.00], rmKg:30, fight:5, body:'#b8a88e', back:'#77694f', fin:'#97876a', shape:'ray' },
  { id:'sagai',    name:'Sagai Emas',    zone:'channel', rarity:3, kg:[3.00,11.0], rmKg:85, fight:5, body:'#f6df9a', back:'#c99a2e', fin:'#ffe9a8', shape:'deep', glow:true },
];

export const RARITY = [
  { name:'Common',   color:'#b9cdd6', weight:100 },
  { name:'Uncommon', color:'#7fd08c', weight:42 },
  { name:'Rare',     color:'#6db7ff', weight:15 },
  { name:'Legend',   color:'#ffc94d', weight:3.2 },
];

export const BAITS = [
  { id:'prawn', name:'Prawn',       short:'Prawn',  price:6,  pack:6, bite:1.0,  rare:1.0, note:'honest bait, bites fast' },
  { id:'squid', name:'Squid Strip', short:'Squid',  price:14, pack:6, bite:0.8,  rare:1.7, note:'slower, tempts bigger mouths' },
  { id:'jig',   name:'Glow Jig',    short:'Jig',    price:26, pack:4, bite:0.65, rare:2.6, note:'sings in murk and squall', reusable:true },
];

export const UPGRADES = [
  { id:'line',   name:'Braided Line',  price:70,  max:3, note:'+22% line strength each level' },
  { id:'reel',   name:'Fast Reel',     price:60,  max:3, note:'reel in 25% quicker each level' },
  { id:'lamp',   name:'Rain Lamp',     price:90,  max:1, note:'rare fish rise to the light in a squall' },
  { id:'basket', name:'Big Basket',    price:50,  max:2, note:'carry 6 more fish before selling' },
];

export const WEATHERS = {
  fair:   { name:'Fair',       bite:1.0,  rare:1.0 },
  breeze: { name:'Sea Breeze', bite:1.15, rare:1.1 },
  squall: { name:'MONSOON SQUALL', bite:1.45, rare:1.9 },
};
