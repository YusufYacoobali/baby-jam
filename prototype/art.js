// One set of scalable characters for the shelf, bowl, jars and play surface.
export const ink='#361e24';
const mint='#6bda55';
export const skin=['#ff4854','#6186ff','#ff9582','#ae66ee','#ffdf39','#b6e64b'];
export const deep=['#dc1e49','#4051ce','#fc6471','#8140c5','#ffb328','#77bf4d'];
const path=(d,fill='none',stroke=ink,w=6)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const mark=(d,c,w)=>path(d,'none',c,w);
const disc=(x,y,r,fill=ink,w=0,ry=r)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+ry+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="'+w+'"/>';
const light=(x,y,r)=>disc(x,y,r,'#fff6d8');
const green=(d)=>path(d,mint);
const berry=(x,y)=>disc(x,y,29,skin[3],6)+path('M'+(x-25)+' '+(y+6)+'q25 18 49 -12q-4 28 -28 30q-16 -1 -21 -18',deep[3],'none');
export const wrap=(body,view='0 0 200 200',style='')=>'<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="'+view+'" stroke-linecap="round" stroke-linejoin="round" '+style+'>'+body+'</svg>';
const bodies=[
 path('M100 42C147 26 195 53 184 107Q176 153 121 185Q99 199 74 183C30 158 6 111 17 76Q31 33 100 42Z',skin[0],ink,7)
 +path('M27 121Q80 205 169 138Q148 169 112 186Q92 195 64 173Q39 154 27 121',deep[0],'none')
 +green('M92 40Q43 5 36 39L60 47Q32 53 33 68Q68 75 84 54Q72 71 90 84Q112 79 111 57Q138 76 161 58Q159 45 132 43Q156 22 139 20Q119 18 108 34Q106 4 79 9Q78 23 92 40Z')
 +mark('M40 88l-2 6M61 83l2 5M46 137l4 5M71 150l2 5M138 84l-2 6M162 91l-1 7M147 137l-3 5M120 156l-2 5M91 169l4 2','#ffe37d',6),
 green('M107 52Q99 6 158 10Q155 54 107 52Z')+mark('M109 48L134 30',ink,4)
 +path('M22 83Q36 42 88 38C140 29 187 59 184 119C180 169 145 193 92 190C35 187 -1 138 22 83Z',skin[1],ink,7)
 +path('M21 127Q54 174 115 163Q157 157 181 110Q179 187 102 187Q39 188 21 127',deep[1],'none')
 +path('M65 52L51 31Q72 25 88 40L107 27L111 46Q136 44 139 59L114 65L114 84Q95 84 85 69L61 77L66 64L46 59Q48 52 65 52Z','#3f57bf',ink,5)
 +mark('M33 100Q34 89 41 84','#bfebff',9)+disc(47,78,4,'#bfebff'),
 path('M93 56Q92 22 77 13Q102 5 110 48Z','#cd774b')
 +green('M101 48Q119 3 175 28Q155 75 101 48Z')+mark('M109 47L143 37',ink,4)
 +path('M97 52C30 27 -5 100 27 149Q50 184 99 191C135 185 182 159 187 113C192 70 157 30 97 52Z',skin[2],ink,7)
 +path('M22 126Q87 207 171 134L181 115Q177 168 100 187Q42 176 22 126','#ff6e78','none')
 +mark('M88 49Q121 55 127 82',ink,6)+mark('M40 89Q45 72 62 69','#ffe3a3',10)+light(37,102,4),
 path('M84 62Q109 35 116 14Q125 7 132 19L111 60Z','#81b34c')
 +green('M100 49Q65 0 24 31L36 43L20 54Q43 73 74 65Z')
 +mark('M103 51Q64 45 53 36',ink,4)
 +mark('M102 45Q164 21 162 42C160 60 133 43 156 32Q176 22 185 37',ink,5)
 +berry(97,160)+berry(58,132)+berry(136,130)+berry(46,88)+berry(143,87)+berry(94,70)
 +disc(95,115,49,skin[3],6,42)+mark('M47 80L52 75M84 58L96 55M139 72l8 4','#e8b5ff',8),
 green('M121 53Q81 64 76 14Q128 4 130 48Z')+mark('M126 44L102 25',ink,4)
 +path('M37 85Q64 41 127 53Q149 26 162 56Q166 62 163 71C209 120 159 184 83 174Q51 190 41 168Q39 161 41 157Q6 132 37 85Z',skin[4],ink,7)
 +path('M42 151Q139 181 178 98Q184 166 84 171Q48 188 45 161Z',deep[4],'none')
 +mark('M48 103Q54 81 72 78','#fffaa0',10)+light(82,73,5)
 +disc(149,92,3.2,'#e99b16')+disc(143,86,3,'#e99b16')+disc(156,86,3,'#e99b16'),
 path('M90 50Q106 31 90 12L105 8Q121 29 108 50Z','#a86a3b')
 +green('M102 40Q127 0 166 20Q156 61 102 40Z')+mark('M109 37L141 26',ink,4)
 +path('M99 40Q132 37 138 77C141 96 176 107 174 144Q171 194 100 190Q31 194 25 145C22 114 52 98 56 77Q64 42 99 40Z',skin[5],ink,7)
 +path('M29 138Q51 173 107 169Q155 165 171 134Q176 187 100 187Q31 189 29 138',deep[5],'none')
 +mark('M75 78Q76 65 89 60','#faffe0',10)+disc(126,94,3,'#70ae36')+disc(134,100,3,'#70ae36')+disc(122,101,2.6,'#70ae36')
];
const laugh=path('M-16 5Q-1 9 16 5C16 32 -16 32 -16 5',ink,ink,4)+path('M-10 17Q-4 10 9 15Q3 28 -10 17','#ff7884','none');
const tongue=path('M-12 7V18C-11 39 10 35 11 17V7Z','#fc6883',ink,4)+mark('M0 14L0 21','#ca354c',3)+mark('M-19 5Q1 10 18 4',ink,5);
const happy=mark('M-13 6Q0 23 13 6',ink,5.5);
const closed=mark('M-39 2Q-31 -16 -22 2M22 2Q31 -16 39 2',ink,6);
const eyes=(x,y)=>disc(x,y,15,'#fffefa',4,17)+disc(x+1,y+2,7)+light(x+3,y-1,2);
const doteyes=disc(-30,-1,7,ink,0,10)+disc(30,-1,7,ink,0,10);
export function face(id,state='rest'){
  const cheeks=disc(-39,13,10,'#ff7084',0,5.7)+disc(39,13,10,'#ff7084',0,5.7);
  let eye=[doteyes,eyes(-28,-5)+eyes(28,-6),closed,doteyes,disc(-28,-2,8,ink,0,10)+mark('M21 0Q30 -14 39 0',ink,6),eyes(-27,-4)+eyes(27,-3)][id];
  let mouth=[laugh,happy,laugh,tongue,tongue,disc(0,13,7,ink,0,8)][id];
  if(state==='press'){
    eye=mark('M-39 -12L-23 0L-40 8M40 -13L23 0L40 7',ink,6);
    mouth=disc(0,10,9,ink,0,12)+disc(0,15,6,'#ff8897',0,4);
  }else if(state==='happy'){
    eye=closed;mouth=laugh;
  }else if(state==='wow'){
    eye=eyes(-24,-2)+eyes(24,0);mouth=disc(1,11,7,ink,0,9);
  }
  return cheeks+'<g class="eyes">'+eye+'</g>'+mouth;
}
export function fruitSVG(id,state){
  const cy=[111,114,116,112,114,128][id];
  return wrap(bodies[id]+'<g transform="translate('+(id===3?95:100)+' '+cy+') scale('+(id===3?.84:1)+')">'+face(id,state)+'</g>');
}
export const fruitIcon=(id,state)=>'<i class="sprite" aria-hidden="true">'+fruitSVG(id,state)+'</i>';
export const star=(c='#ffe450')=>wrap(path('M52 7Q58 44 92 47Q61 53 48 94Q42 59 7 52Q41 40 52 7Z',c,ink,7),'0 0 100 100');
export const heart=wrap(path('M50 90Q1 59 8 30Q18 3 49 29Q74 3 90 26Q108 53 50 90Z','#ff5980',ink,7),'0 0 100 100');
export const plank=wrap(path('M40 26V52Q40 58 52 58H86Q97 58 97 50V31M503 27V52Q503 58 513 58H550Q560 58 560 52V27','#c37049',ink,5)+path('M13 4Q4 4 4 14V27Q4 36 15 36H585Q596 36 596 28V13Q596 4 585 4Z','#ffc474',ink,6)+mark('M9 25Q10 30 19 30H581Q591 31 591 24','#e69648',6)+mark('M18 12H102M122 12H138M446 12H574','#ffe59d',6)+disc(67,46,3.5)+disc(534,46,3.5),'0 0 600 62','preserveAspectRatio="none"');
const rim=path('M20 74Q195 126 380 74Q389 86 378 94Q211 151 22 95Q12 90 20 74Z','#fff8d1',ink,7);
export function bowl(front=false){
  const body=path('M29 92Q42 227 195 224Q352 230 371 92Q204 143 29 92Z','#ff83b3',ink,8)
   +path('M46 136Q94 204 212 202Q305 201 349 141Q319 225 188 220Q78 218 46 136','#ef4788','none')
   +path('M38 98Q187 149 361 96L357 117Q202 172 41 118Z','#ea488a','none')
   +mark('M65 133l10 17M84 161l7 5','#ffd8e1',10)
   +'<g class="bowlFace" transform="translate(201 168) scale(1.35)">'+disc(-48,10,12,'#fb4980',0,6.5)+disc(48,10,12,'#fb4980',0,6.5)+'<g class="normalLook">'+doteyes+happy+'</g><g class="tastyLook">'+closed+laugh+'</g></g>';
  const back=path('M16 83C-5 28 398 11 384 81Q383 126 200 126Q19 132 16 83Z','#fff3cf',ink,8)+path('M38 76C52 33 361 40 362 75Q366 111 199 111Q27 110 38 76','#ffc49a',ink,5);
  const top=path('M16 76C19 122 381 126 384 76Q401 135 200 134Q-1 134 16 76','#fff4d2',ink,7);
  return wrap(front?body+top:back,'0 0 400 236');
}
export function jarShell(c='#f84465',mystery=false){
  const lid=mystery?'#d4a782':c;
  let bits='';
  for(const [x,y] of [[42,92],[153,91],[47,169],[104,175],[135,170],[110,85],[58,87],[159,157]])bits+=disc(x,y,4,'#ffdf8c',0,2.6);
  let checks='';
  for(let i=0;i<7;i++)checks+=path('M'+(32+i*21)+' 22v32','none','#fff8ed77',10);
  return wrap(
    path('M37 46V63Q17 75 17 98V160Q18 192 49 192H151Q181 192 182 165V94Q181 74 162 63V46Z','#fffdf2',ink,7)
    +path('M26 94Q25 75 43 72C81 62 109 84 158 70Q174 75 173 96V160Q173 182 153 183H48Q26 184 26 162Z',c,'none')
    +path('M26 145Q26 164 53 167H146Q173 165 173 145V161Q173 183 151 183H48Q26 183 26 162','#490a302b','none')
    +bits+path('M35 100Q99 109 165 100V155Q100 168 35 155Z','#fff5d7',ink,4)
    +path('M38 53Q95 62 163 53L164 71Q96 82 36 69Z','#30142433','none')
    +path('M26 30Q26 15 41 15H158Q174 15 174 30L185 58C180 72 164 72 153 61Q141 74 128 63Q111 76 99 64Q82 77 70 62Q57 74 44 60Q26 75 14 58Z',lid,ink,7)
    +checks+mark('M28 42H173','#fff8ec77',10)+mark('M27 39Q100 44 174 39',ink,5)
    +mark('M34 86L33 93M41 81L49 80','#fff6d9',6)
    +mark('M32 161Q32 173 42 175','#fffbd7ad',6));
}
