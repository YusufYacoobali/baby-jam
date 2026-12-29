export const fruits = [
  {name:'Strawberry', color:'#f32d44', wash:'#ffe2d8', edge:'#ff7066'},
  {name:'Blueberry', color:'#304ddc', wash:'#deefff', edge:'#649afb'},
  {name:'Peach', color:'#ff855f', wash:'#ffe5d3', edge:'#ff9978'},
  {name:'Grape', color:'#8925bb', wash:'#f1e1ff', edge:'#b17ae8'},
  {name:'Lemon', color:'#ffb30a', wash:'#fff1b8', edge:'#ffc22c'},
  {name:'Pear', color:'#88c91f', wash:'#e7f7be', edge:'#9acf3e'}
];

// Keys are sorted fruit indices. Each recipe has a name and a jam colour.
const flavours = [
  ['0','Strawberry Kiss','#ec1632'],['1','Blueberry Sky','#374be0'],
  ['2','Peach Puff','#ff7851'],['3','Grape Jelly','#8820c8'],
  ['4','Lemon Drop','#ffb400'],['5','Pear Dew','#89c520'],

  ['01','Berry Buddies','#b8126c'],['02','Peachy Blush','#ff4854'],
  ['03','Ruby Ripple','#af1051'],['04','Pink Lemonade','#ff425f'],
  ['05','Orchard Kiss','#e64030'],['12','Twilight Peach','#a046b8'],
  ['13','Midnight Jelly','#4622ac'],['14','Electric Blue','#186acc'],
  ['15','Lagoon Jam','#078880'],['23','Plum Sunset','#c32d87'],
  ['24','Sunshine Scoop','#ff9724'],['25','Peach Sorbet','#f69545'],
  ['34','Grape Fizz','#a437cf'],['35','Violet Dew','#834fc3'],
  ['45','Lime Light','#b3d01b'],

  ['012','Cloud Nine','#e94e98'],['013','Berry Royale','#8c0b72'],
  ['014','Razzle Dazzle','#cd2864'],['015','Forest Picnic','#a21a64'],
  ['023','Rosy Glow','#e62b68'],['024','Summer Crush','#ff5840'],
  ['025','First Bloom','#f36139'],['034','Disco Punch','#c11f8e'],
  ['035','Secret Garden','#b22964'],['045','Candy Apple','#eb571c'],
  ['123','Velvet Moon','#662ac6'],['124','Blue Lagoon','#2678d3'],
  ['125','Dewberry','#3b74b2'],['134','Grape Galaxy','#5c26bc'],
  ['135','Mystic Mist','#5351b9'],['145','Sea Glass','#10a89e'],
  ['234','Dragon Pop','#f14688'],['235','Fairy Dust','#b8469d'],
  ['245','Golden Hour','#ffae13'],['345','Pixie Punch','#8448b0']
];
export const recipes = flavours.map(([key,name,color],index)=>({
  key, name, color, index, ids:[...key].map(Number)
}));
export const keyFor = ids => [...ids].sort((a,b)=>a-b).join('');
export const blend = ids => recipes.find(r=>r.key===keyFor(ids));
