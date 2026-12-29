import {fruitIcon,jarShell,star,heart,plank,bowl,wrap,ink} from './art.js';
import {fruits,recipes,blend} from './recipes.js';
import {beginMash} from './mash.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const game = $('#game');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const motion = (el,frames,duration,extra={}) => el.animate(frames,{duration:reduce.matches?1:duration,easing:'ease-out',...extra});
const shelfKey='baby-jam.v1';
let saved={};
try { saved=JSON.parse(localStorage.getItem(shelfKey))||{}; } catch {}
const jars = Object.fromEntries(recipes.filter(r=>Number.isSafeInteger(saved.jars?.[r.key])&&saved.jars[r.key]>0).map(r=>[r.key,saved.jars[r.key]]));
let soundOn=saved.sound!==false;
let recent=recipes.filter(r=>jars[r.key]).map(r=>r.key).sort((a,b)=>(saved.recent?.indexOf?.(a)??0)-(saved.recent?.indexOf?.(b)??0));
let storage=true;
function save(){
  try{localStorage.setItem(shelfKey,JSON.stringify({jars,recent,sound:soundOn}));}
  catch{storage=false;}
}
window.addEventListener('storage',e=>{
  if(e.key!==shelfKey||!e.newValue)return;
  const data=JSON.parse(e.newValue);
  if(!data.jars||!Array.isArray(data.recent))return;
  for(const r of recipes){
    const n=data.jars[r.key];
    if(Number.isSafeInteger(n)&&n>0)jars[r.key]=Math.max(jars[r.key]||0,n);
  }
  recent=[...new Set([...data.recent,...recent])];
  soundOn=data.sound!==false;
  $('#sound').setAttribute('aria-pressed',String(soundOn));
  updateTotal();
  if(stage==='shelf')drawShelf();
});
let ctx,buffer,pending;
const sample=fetch('./art/jam.wav').then(r=>r.arrayBuffer()).catch(()=>null);
function readyAudio(){
  if(!soundOn||!window.AudioContext)return;
  try{
    if(!ctx){
      ctx=new AudioContext();
      pending=sample.then(bytes=>bytes&&ctx.decodeAudioData(bytes)).then(b=>buffer=b).catch(()=>{});
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }catch{}
}
document.addEventListener('pointerdown',readyAudio,{capture:true,passive:true});
document.addEventListener('keydown',readyAudio,{capture:true});
const clips=[[.205,.19],[1.39,.39],[2.055,.37],[2.62,.38],[3.45,.38],[4.43,1.46],[6.50,.35],[7.742,.67],[9.623,.17],[9.85,.16],[10.064,.16],[10.26,.15],[10.445,.145],[10.64,.16],[11.61,1.96]];
function play(which=0,rate=1){
  if(!soundOn||!ctx)return;
  if(!buffer){
    const stamp=performance.now();
    pending?.then(()=>{if(buffer&&performance.now()-stamp<220)play(which,rate)});
    return;
  }
  const sound=ctx.createBufferSource(),level=ctx.createGain();
  sound.buffer=buffer;sound.playbackRate.value=rate;
  level.gain.value=which===0?.66:which===5?.9:which===7?.88:which===6?.8:which===14?.83:which>=8?.68:.59;
  sound.connect(level);level.connect(ctx.destination);sound.start(0,...clips[which]);return sound;
}
$('#sound').setAttribute('aria-pressed',String(soundOn));
$('#sound').onclick=()=>{
  soundOn=!soundOn;
  $('#sound').setAttribute('aria-pressed',String(soundOn));save();
  if(soundOn){readyAudio();play(0,1.1);}
};
let stage='pick', picked=[], activeRecipe, stopMash, filter=0, toastTimer;
const total=()=>Object.keys(jars).length;

const formula=ids=>ids.map(id=>'<span class="ingredient">'+fruitIcon(id)+'<span>'+fruits[id].name+'</span></span>').join('<b aria-hidden="true">+</b>');
function outline(node,text){node.textContent=text;node.dataset.text=text;node.setAttribute('aria-label',text);}
$$('.outline,.headline').forEach(el=>outline(el,el.textContent));
function updateTotal(){
  $('#total').textContent=total()+' / '+recipes.length;
  $('#collection').setAttribute('aria-label','My jams, '+total()+' of '+recipes.length+' flavours collected');
}
updateTotal();
function toast(text){
  $('#toast').textContent=text;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),1900);
}
function view(name){
  if(stage==='mash'){stopMash?.();stopMash=null;}
  stage=name;
  game.dataset.view=name;
  $$('.screen').forEach(el=>el.hidden=el.id!==name);
  $('#collection').hidden=name!=='pick';
  $('#close').hidden=name!=='shelf'&&name!=='mash';
  $('#toast').classList.remove('show');
  $('#effects').replaceChildren();
}
function bounce(node,amp=.07){
  motion(node,[{scale:'1'},{scale:(1+amp)+' '+(1-amp)},{scale:(1-amp/2)+' '+(1+amp/2)},{scale:'1'}],315);
}
function center(el){
  const b=el.getBoundingClientRect();
  return [b.left+b.width/2,b.top+b.height/2,b.width];
}
function sparkle(x,y,count=7){
  if(reduce.matches)return;
  for(let i=0;i<count;i++){
    const t=2*Math.PI*i/count,d=26+Math.random()*36;
    const piece=document.createElement('i');piece.className='spark';
    piece.style.cssText='left:'+x+'px;top:'+y+'px;width:'+(9+Math.random()*11)+'px;animation:none;background:'+(i%2?'#fffad7':'#ffca13');
    $('#effects').append(piece);
    motion(piece,[{transform:'translate(-50%,-50%) scale(.2)'},{opacity:1,offset:.35},{transform:'translate('+Math.cos(t)*d+'px,'+Math.sin(t)*d+'px) rotate(70deg) scale(1.2)',opacity:0}],430).onfinish=()=>piece.remove();
  }
}
$('.bowl').innerHTML=bowl();$('.front').innerHTML=bowl(true);
$('#miniJar').innerHTML=jarShell();
$('#mix .s1').innerHTML=star();$('#mix .s2').innerHTML=star('#fffceb');
$('.decor').innerHTML='<i>'+star()+'</i><i>'+star('#ff91be')+'</i><i>'+heart+'</i><i>'+star('#fffbe3')+'</i>';
const fruitButton=(f,i)=>'<button class="fruit" aria-label="'+f.name+'" aria-pressed="false" data-id="'+i+'" style="--delay:'+(-i*1.17)+'s;--angle:'+[5,-3,-7,2,-9,6][i]+'deg"><span class="picture">'+fruitIcon(i)+'</span><span class="tick"><svg aria-hidden="true" viewBox="0 0 26 26"><path d="M5 13L11 19L21 7" fill="none" stroke="'+ink+'" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>';
$('#choices').innerHTML=[0,3].map(offset=>'<div class="rack"><div class="plank">'+plank+'</div>'+fruits.slice(offset,offset+3).map((f,i)=>fruitButton(f,i+offset)).join('')+'</div>').join('');
const choices=$$('.fruit');
let dragging=null;
const endDrag=e=>{
  if(!dragging||e.pointerId!==dragging.pointer)return;
  const {el,id,ghost,x,y}=dragging;
  dragging=null;el.classList.remove('holding');
  if(ghost)ghost.remove();
  if(e.type==='pointercancel')return;
  const bounds=$('#counter').getBoundingClientRect();
  const inBowl=e.clientY>bounds.top-bounds.height*.2&&e.clientY<bounds.bottom+bounds.height*.18&&Math.abs(e.clientX-bounds.left-bounds.width/2)<bounds.width*.6;
  if(!ghost||Math.hypot(e.clientX-x,e.clientY-y)<18)selectFruit(id);
  else if(inBowl&&!picked.includes(id))selectFruit(id,[e.clientX,e.clientY,el.offsetWidth*.94]);
  else {bounce(el);play(0,.8);}
};
choices.forEach((el,id)=>{
  el.onclick=e=>{if(e.detail===0)selectFruit(id)};
  el.onpointerdown=e=>{
    if(e.button!==0||dragging)return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    dragging={pointer:e.pointerId,id,el,x:e.clientX,y:e.clientY};
  };
  el.onpointermove=e=>{
    if(dragging?.pointer!==e.pointerId)return;
    if(!dragging.ghost&&Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y)>10){
      const g=dragging.ghost=document.createElement('div');
      g.className='flight grab';g.innerHTML=fruitIcon(id,'wow');
      el.classList.add('holding');
      g.style.width=el.offsetWidth*.94+'px';
      $('#effects').append(g);
      play(6,1.21);
    }
    if(dragging.ghost)dragging.ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,-57%) rotate(-10deg)';
  };
  el.onpointerup=el.onpointercancel=endDrag;
});
const selected=$('#selected');
function syncBowl(fly=false,origin){
  $('#mix').classList.toggle('fed',picked.length!==0);
  choices.forEach((el,id)=>el.setAttribute('aria-pressed',picked.includes(id)));
  selected.dataset.count=picked.length;
  const pos=[[],[46],[33,59],[24,46,69]][picked.length];
  const tilt=[[],[-9],[-12,11],[-14,4,14]][picked.length];
  $$('.inbowl').forEach(el=>{if(!picked.includes(+el.dataset.id))el.remove()});
  picked.forEach((id,j)=>{
    let node=selected.querySelector('[data-id="'+id+'"]');
    const add=!node;
    if(add){
      node=document.createElement('button');
      node.className='inbowl';node.dataset.id=id;
      node.setAttribute('aria-label','Remove '+fruits[id].name);
      node.innerHTML=fruitIcon(id,'happy');
      node.onclick=()=>selectFruit(id);
      selected.append(node);
    }
    node.style.setProperty('--left',pos[j]+'%');
    node.style.setProperty('--tilt',tilt[j]+'deg');
    if(fly&&add){
      const source=choices[id].querySelector('.sprite'),sprite=node.firstElementChild;
      const [sx,sy,size]=origin||center(source),[tx,ty,target]=center(node);
      const flight=document.createElement('div');
      flight.className='flight';flight.innerHTML=fruitIcon(id);
      flight.style.cssText='left:'+(tx-target/2)+'px;top:'+(ty-target/2)+'px;width:'+target+'px';
      $('#effects').append(flight);
      sprite.style.opacity=0;
      const dx=sx-tx,dy=sy-ty;
      const frames=[
        {transform:'translate('+dx+'px,'+dy+'px) scale('+size/target+')'},
        {transform:'translate('+dx*.52+'px,'+(dy-25)+'px) rotate(24deg) scale(1.21)',offset:.36},
        {transform:'translate(0,0) rotate('+tilt[j]+'deg) scale(1)'}];
      motion(flight,frames,origin?165:345,{easing:'cubic-bezier(.25,.54,.43,1)'}).onfinish=()=>{
        flight.remove();if(!node.isConnected)return;
        sprite.style.opacity=1;
        if(stage==='pick'){bounce($('#mix'),.12);sparkle(tx,ty);bounce(sprite,.18);play(8+picked.length);}
      };
    }
  });
}
function selectFruit(id,origin){
  if(stage!=='pick')return;
  $('#toast').classList.remove('show');
  if(picked.includes(id)){picked=picked.filter(n=>n!==id);play(0,.78);}
  else if(picked.length===3){toast('Bowl full! Tap a picked fruit to remove it.');bounce($('#mix'));play(0,.63);return;}
  else {picked.push(id);play(0,.9+.14*picked.length);}
  syncBowl(true,origin);
}
$('#dice').onclick=()=>{
  const others=recipes.filter(r=>r!==blend(picked));
  const fresh=others.filter(r=>!jars[r.key]);
  const options=fresh.length?fresh:others;
  picked=[...options[Math.floor(Math.random()*options.length)].ids];
  motion($('#dice svg'),[{rotate:'0deg'},{rotate:'360deg'}],370);
  selected.replaceChildren();play(0,1.2);syncBowl(true);
};
$('#mix').addEventListener('click',e=>{if(e.target.closest('.inbowl'))return;if(picked.length)$('#start').click();else {bounce($('#mix'),.17);play(6);toast('Drop a fruit in the bowl!')}});
function home(){
  view('pick');syncBowl();updateTotal();play(0,.93);
}
$('#close').onclick=home;
$('#start').onclick=()=>{
  if(!picked.length){
    toast('Pick a fruit first!');
    choices.forEach((el,i)=>motion(el,[{translate:'0'},{translate:'0 -8px'},{translate:'0'}],285,{delay:60*i}));
    play(0,.76);return;
  }
  activeRecipe=blend(picked);
  play(0,1.25);
  view('mash');
  $('#bottle').hidden=true;$('.meter').hidden=false;$('#formula').hidden=false;
  setPrompt('Squish!','Hold or tap the fruit');
  $('#impact').replaceChildren();
  $('#formula').innerHTML=formula(picked);
  $('.crush').classList.remove('started');
  $('#juice').style.setProperty('--jam',activeRecipe.color);
  stopMash=beginMash($('#pan'),activeRecipe,play,progress,setPrompt,burstWord);
};
function progress(n){
  $('#juice').style.width=n+'%';
  $('#percent').textContent=n+'%';
  $('.meter').setAttribute('aria-valuenow',n);
  if(n>0)$('.crush').classList.add('started');
  if(n===100&&!$('#bottle').hidden)return;
  if(n===100){
    $('#bottle').hidden=false;
    $('.meter').hidden=true;$('#formula').hidden=true;
    $('#bottle').innerHTML='<i>'+jarShell(activeRecipe.color)+'</i><span>Jar it!</span>';
    bounce($('#bottle'),.2);confetti();
  }
}
function setPrompt(title,hint){
  if($('#mashTitle').textContent!==title)bounce($('#mashTitle'),.18);
  outline($('#mashTitle'),title);outline($('#mashText'),hint);
}
function burstWord(word,x,y,colour){
  const badge=document.createElement('strong');
  badge.className='burstWord';badge.textContent=word;
  badge.style.cssText='left:'+Math.min(80,Math.max(20,x*100/640))+'%;top:'+Math.max(7,100*y/640-15)+'%;color:'+colour;
  $('#impact').append(badge);
  const a=Math.random()*32-16;
  motion(badge,[{transform:'translate(-50%,0) rotate(-8deg) scale(.35)',opacity:0},{opacity:1,transform:'translate(-50%,-60%) rotate('+a+'deg) scale(1.24)',offset:.22},{opacity:1,offset:.6},{opacity:0,transform:'translate(-50%,-155%) rotate('+a+'deg) scale(.95)'}],640).onfinish=()=>badge.remove();
}
$('#bottle').onclick=()=>{if(stage==='mash')reveal()};
function jarArt(recipe,locked=false){
  return '<span class="jar '+(locked?'unknown':'')+'" aria-hidden="true">'+jarShell(locked?'#d9af87':recipe.color,locked)+'<span class="labelArt" data-size="'+recipe.ids.length+'">'+(locked?'<b>?</b>':recipe.ids.map(i=>fruitIcon(i)).join(''))+'</span></span>';
}
function confetti(){
  if(reduce.matches)return;
  const colors=['#ffe44a','#ff6076','#a373f8','#ffb738','#52dafb','#a2dc42','#fffcec'];
  for(let i=0;i<62;i++){
    const p=document.createElement('i');
    p.className='confetti';p.style.backgroundColor=colors[i%colors.length];
    p.style.borderRadius=i%3?'2px':'100%';
    const dx=(Math.random()-.5)*Math.min(innerWidth*1.65,900);
    const peak=-(.19+Math.random()*.38)*innerHeight;
    $('#effects').append(p);
    motion(p,[{transform:'scale(.2)'},{transform:'translate('+dx*.68+'px,'+peak+'px) rotate(200deg)',offset:.36,easing:'ease-in'},{opacity:1,offset:.67},{transform:'translate('+dx+'px,'+innerHeight*.7+'px) rotate(760deg)',opacity:0}],1200+Math.random()*960,{delay:Math.random()*155,fill:'backwards'}).onfinish=()=>p.remove();
  }
}
function reveal(){
  const r=activeRecipe;
  view('prize');
  $('#award').textContent=jars[r.key]?'Another batch!':'New flavour!';
  outline($('#jamName'),r.name);
  $('#prizeArt').innerHTML='<div class="rays"></div>'+jarArt(r)+'<i class="s1">'+star()+'</i><i class="s2">'+heart+'</i><i class="s3">'+star('#ffffe6')+'</i>';
  $('#ingredients').innerHTML=formula(r.ids);
  play(5);confetti();
}
$('#collect').onclick=()=>{
  if(stage!=='prize')return;
  const key=activeRecipe.key;
  const first=!jars[key];
  jars[key]=(jars[key]||0)+1;recent=[key,...recent.filter(k=>k!==key)];
  save();
  picked=[];syncBowl();updateTotal();
  openShelf(true);
  if(!storage)toast('Jars are saved for this session only');
  else if(first&&total()===recipes.length) {confetti();play(5);}
};
function openShelf(justMade=false){
  filter=0;play(0);view('shelf');drawShelf();
  if(justMade){
    const node=$('#jars .shelfItem');
    motion(node,[{scale:'.55',translate:'0 -22px'},{scale:'1.12',translate:'0 4px',offset:.65},{scale:'1',translate:'0'}],500);
    const [x,y]=center(node);sparkle(x,y,13);
  }
}
$('#collection').onclick=()=>openShelf();
$('#more').onclick=home;
['All','Singles','Duos','Trios'].forEach((label,i)=>{
  const el=document.createElement('button');el.textContent=label;
  el.onclick=()=>{play(0,.9+i*.1);filter=i;drawShelf();};
  $('#filters').append(el);
});
function drawShelf(){
  outline($('#stat'),total()+' / '+recipes.length+' flavours collected');
  $$('#filters button').forEach((el,i)=>el.setAttribute('aria-pressed',i===filter));
  const list=recipes.filter(r=>!filter||r.ids.length===filter).sort((a,b)=>{
    const rank=r=>jars[r.key]?recent.indexOf(r.key):100+r.index;
    return rank(a)-rank(b);
  });
  $('#jars').innerHTML='';
  for(let i=0;i<list.length;i+=3){
    const row=document.createElement('div');row.className='shelfRow';
    list.slice(i,i+3).forEach(r=>{
      const node=document.createElement('button');
      const qty=jars[r.key]||0;
      const label=qty?r.name:'Mystery #'+String(r.index+1).padStart(2,'0');
      node.className='shelfItem'+(qty?'':' missing');
      node.setAttribute('aria-label',qty?r.name+', '+qty+' collected':label+', show recipe');
      node.innerHTML=jarArt(r,!qty)+'<span class="jarName">'+label+'</span>'+(qty>1?'<span class="badge">×'+qty+'</span>':'');
      node.onclick=()=>details(r);
      row.append(node);
    });
    $('#jars').append(row);
  }
  $('#jars').scrollTop=0;
  const hasMystery=list.some(r=>!jars[r.key]);
  $('#shelfHint').textContent=total()===recipes.length?'You found every flavour!':hasMystery?'Tap a mystery jar for a recipe hint':'Tap a jar to see its recipe';
}
const detail=$('#detail');
function details(recipe){
  const qty=jars[recipe.key]||0;
  $('#preview').innerHTML=jarArt(recipe,!qty);
  $('#recipeTitle').textContent=qty?recipe.name:'Mystery #'+String(recipe.index+1).padStart(2,'0');
  $('#recipeInfo').textContent=qty?(qty===1?'1 jar collected':qty+' jars collected'):'Mix these to discover it!';
  $('#recipeMix').innerHTML=formula(recipe.ids);
  $('#remake span').textContent=qty?'Make again':'Try this mix';
  $('#remake').onclick=()=>{
    detail.close();picked=[...recipe.ids];home();
    bounce($('#mix'),.1);
  };
  play(0,1.13);detail.showModal();
}
$('#dismiss').onclick=()=>{play(0,.89);detail.close()};
detail.onclick=e=>{if(e.target===detail)detail.close()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!detail.open&&!$('#close').hidden)home();
});
