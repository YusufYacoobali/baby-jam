import { fruitSVG,ink,skin,deep } from './art.js';

const C=320, R=260, TAU=2*Math.PI;
const rng=(a,b)=>a+Math.random()*(b-a);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const squashWords=['SPLAT!','POP!','SQUISH!','BAM!','PLOP!'];
const fruitCache=new Map();
function picture(id,mood){
  const key=id+mood;
  if(!fruitCache.has(key)){
    const img=new Image();
    const svg=fruitSVG(id,mood).replace('<svg ','<svg width="460" height="460" ');
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    fruitCache.set(key,img);
  }
  return fruitCache.get(key);
}
function shape(c,fill,stroke,w=5){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function dot(c,x,y,r,fill,stroke=null,w=4,ry=r){
  if(r<.01||ry<.01)return;
  c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);shape(c,fill,stroke,w);
}
function arc(c,x,y,r,start,end,color,w){
  c.beginPath();c.arc(x,y,r,start,end);shape(c,null,color,w);
}
function streak(c,x,y,xx,yy,color,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);shape(c,null,color,w);
}
function layer(){
  const cv=document.createElement('canvas');cv.width=cv.height=960;
  const c=cv.getContext('2d');c.scale(1.5,1.5);c.lineJoin='round';c.lineCap='round';
  return c;
}
function panSurface(){
  const c=layer();
  dot(c,C,C,305,'#fb74a3',ink,7);
  arc(c,C,C,296,.22,2.9,'#e8427a',10);
  arc(c,C,C,296,3.7,4.2,'#ffd8e5',9);
  arc(c,C,C,296,4.28,4.36,'#ffd8e5',9);
  dot(c,C,C,284,'#fff8d9',ink,6);
  dot(c,C,C,262,'#ffd2ad',ink,5);
  dot(c,C,C+16,244,'#fff3d2');
  arc(c,C,C,271,2,2.8,'#ffaf7e',5);
  arc(c,C,C,270,5.7,6.22,'#ffaf7e',5);
  arc(c,C,C+4,233,3.47,3.99,'#fff',12);
  arc(c,C,C+4,233,4.11,4.22,'#fff',12);
  return c.canvas;
}
const plate=panSurface();
function spatter(c,x,y,r,id,phase=0){
  c.save();c.translate(x,y);c.rotate(phase);
  c.beginPath();
  for(let i=0;i<=100;i++){
    const a=i*TAU/100;
    const q=r*(.92+.12*Math.sin(5*a+phase)+.07*Math.cos(9*a)+.039*Math.sin(15*a+3*phase));
    c.lineTo(q*Math.cos(a),q*Math.sin(a));
  }
  c.closePath();shape(c,skin[id],deep[id],6);
  for(let i=0;i<16;i++){
    const a=rng(0,TAU),d=r*rng(.12,.81);
    c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d);c.rotate(a);
    dot(c,0,0,rng(4,11),i%3?deep[id]:'#ffe99f',null,0,i%3?5:3);
    c.restore();
  }
  arc(c,0,0,r*.69,3.49,4.02,'#fffad7a6',7);
  c.restore();
}
function facePiece(c,p,t){
  const r=p.r;
  c.save();c.translate(p.x,p.y);c.scale(1+p.boing*.25,1-p.boing*.22);
  c.rotate(p.angle+.085*Math.sin(t*3+p.hop));
  c.beginPath();
  if(p.kind===0)c.roundRect(-r*.87,-r*.8,1.74*r,1.6*r,r*.46);
  else if(p.kind===1){c.moveTo(-r*.9,-r*.24);c.quadraticCurveTo(-r,-r*.95,-r*.4,-r*.9);c.lineTo(r*.55,-r*.68);c.quadraticCurveTo(r*1.1,-r*.41,r*.59,r*.38);c.quadraticCurveTo(.11*r,1.35*r,-r*.48,r*.64);c.closePath()}
  else c.ellipse(0,0,.94*r,.91*r,0,0,TAU);
  shape(c,skin[p.id],ink,5);
  c.save();c.clip();
  arc(c,0,-r*.35,r*1.05,.08,3.02,deep[p.id],r*.37);
  streak(c,-r*.46,-r*.34,-r*.23,-r*.49,'#fffadf',r*.145);
  dot(c,-r*.03,-r*.51,r*.06,'#fffadf');
  if(p.smile){
    dot(c,-r*.31,0,r*.085,ink);dot(c,r*.31,0,r*.085,ink);
    arc(c,0,.015*r,r*.16,.14,2.98,ink,3.6);
  }else{
    dot(c,.25*r,-.13*r,.07*r,'#fff1a9',null,0,.15*r);
    dot(c,.02*r,.15*r,.065*r,'#fff1a9',null,0,.12*r);
  }
  c.restore();c.restore();
}
function confect(c,x,y,size,angle,color){
  c.save();c.translate(x,y);c.rotate(angle);c.beginPath();
  for(let i=0;i<10;i++){
    const a=i*TAU/10,q=size*(i%2?.53:1);
    c.lineTo(Math.cos(a)*q,Math.sin(a)*q);
  }
  c.closePath();shape(c,color,ink,3.8);c.restore();
}
const layouts=[null,[[320,321,191]],[[201,380,139],[436,263,139]],[[319,194,125],[203,390,125],[437,390,125]]];
export function beginMash(canvas,recipe,play,progress,prompt,word){
  const c=canvas.getContext('2d');
  c.setTransform(canvas.width/640,0,0,canvas.height/640,0,0);
  c.lineCap=c.lineJoin='round';
  const events=new AbortController();
  const wet=layer(),ids=recipe.ids,base=recipe.color;
  const add=(k,f)=>canvas.addEventListener(k,f,{signal:events.signal});
  const whole=ids.map((id,i)=>{
    ['rest','press','happy','wow'].forEach(state=>picture(id,state));
    const [x,y,r]=layouts[ids.length][i];
    return {id,x,y,r,press:0,depth:0,kick:0,dead:false,tilt:rng(-.12,.12),seed:i*1.81};
  });
  const perFruit=[0,7,5,4][ids.length],totalBits=perFruit*ids.length;
  let frame,done=false,down=null,phase='whole',chunks=[],bubbles=[],drops=[],pulses=[],trail=[];
  let pressureTarget=null,crushed=0,hits=0,stirred=0,swirl=0,speed=.1,lastStep=0,shake=0,bob=0;
  let then=performance.now(),now=then,born=then,nextPop=0,combo=0,lastPop=-500,stirSound=null,stirTime=-5000;
  let contact=null,restAt=0,shown=-1,finalAt=Infinity;
  const specks=Array.from({length:96},(_,i)=>({angle:rng(0,TAU),radius:Math.sqrt(Math.random())*246,s:rng(2,6),index:i}));
  let reduced=motion.matches;
  function progressNow(){
    const partial=whole.reduce((v,p)=>v+(p.dead?1:p.press),0);
    const n=phase==='free'?100:Math.min(99,Math.floor(38*partial/ids.length+45*hits/totalBits+17*stirred));
    if(n!==shown){shown=n;progress(n)}
  }
  progressNow();
  function effects(p,big=false,light=false){
    const count=light?6:big?38:19;
    const r=big?p.r*.56:p.r*.46;
    if(!reduced){
      shake=light?1.3:big?10:4.8;bob=light?.012:big?.059:.034;
      for(let i=0;i<count;i++){
        const a=rng(0,TAU),power=big?rng(260,690):rng(140,435),star=i%6===1;
        drops.push({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r,dx:Math.cos(a)*power,dy:Math.sin(a)*power-120,
          size:star?rng(11,23):rng(5,big?22:14),star,age:0,ttl:rng(.3,.65),color:star?(i%4===1?'#ffed50':'#fffbea'):i%4?skin[p.id]:deep[p.id]});
      }
    }
    pulses.push({x:p.x,y:p.y,r:p.r,age:0,big});
  }
  function spillOutside(p){
    if(reduced)return;
    const overlay=document.getElementById('impact');
    for(let i=0;i<10;i++){
      const blob=document.createElement('i');
      const a=rng(0,TAU),r=rng(40,60),size=rng(2.1,6);
      blob.style.cssText='position:absolute;width:'+size+'%;aspect-ratio:1.15;border-radius:70% 40% 55% 70%;background:'+skin[p.id]+';border:2px solid '+ink+';top:'+p.y/6.4+'%;left:'+p.x/6.4+'%;';
      overlay.append(blob);
      const dx=Math.cos(a)*r*100/size,dy=Math.sin(a)*r*100/size;
      blob.animate([{transform:'scale(.6)'},{transform:'translate('+dx+'%,'+dy+'%) rotate(165deg) scale(1.1)',offset:.62},{opacity:0,transform:'translate('+dx*1.12+'%,'+(dy+365)+'%) rotate(275deg) scale(.3)'}],{duration:rng(390,660),easing:'ease-out'}).onfinish=()=>blob.remove();
    }
  }
  function next(){
    if(phase==='whole'&&crushed===ids.length){
      phase='bits';prompt('Mash!','Pop the little pieces');
    }
    if(phase==='bits'&&hits===totalBits){
      phase='mix';prompt('Stir!','Swirl your finger in the jam');speed=1.2;
    }
    if(phase==='mix'&&stirred>=1){
      phase='free';finalAt=now;prompt('Yum!','Keep playing or jar it');play(5,1.2);speed=2.8;shake=4;
    }
    progressNow();
  }
  function explode(p){
    if(p.dead)return;
    p.dead=true;pressureTarget=null;crushed++;
    spatter(wet,p.x,p.y,p.r*1.38,p.id,rng(0,6));
    play(7,rng(.85,1.19));play(9+crushed,1.07);
    effects(p,true);spillOutside(p);word(['SPLAT!','BOOM!','POP!'][crushed-1],p.x,p.y,'#fff24d');
    if(down?.touch&&navigator.vibrate)navigator.vibrate([18,22,12]);
    const angle=rng(0,5);
    for(let i=0;i<perFruit;i++){
      const a=angle+i*TAU/perFruit,v=rng(180,395),d=rng(.17,.52)*p.r;
      chunks.push({id:p.id,x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a),r:rng(34,44),vx:Math.cos(a)*v,vy:Math.sin(a)*v,
        kind:i%3,hop:rng(0,5),angle:rng(-.45,.45),spin:rng(-3,3),smile:i%2===0,boing:.6,spawn:now});
    }
    nextPop=now+175;next();
  }
  function squeeze(p,amount){
    if(p.dead)return;
    p.press=clamp(p.press+amount,0,1);p.kick=Math.min(1,p.kick+amount*2.12);
    if(p.press>=.999)explode(p);else progressNow();
  }
  function plop(p){
    const bubble=phase==='free';
    if(bubble)bubbles.splice(bubbles.indexOf(p),1);
    else{
      chunks.splice(chunks.indexOf(p),1);hits++;
      spatter(wet,p.x,p.y,p.r*2.1,p.id,rng(0,6));
    }
    if(now-lastPop>520)combo=0;
    lastPop=now;combo++;
    play(8+(combo-1)%6,rng(.94,1.15));
    if(!bubble)play(1+hits%4,1.06+.07*(combo%6));
    if(combo%4===0||(!bubble&&hits===totalBits))word(squashWords[combo%5],p.x,p.y,combo%2?'#ffb1ec':'#fff584');
    effects(p,false,bubble);nextPop=now+(bubble?65:94);
    if(down?.touch&&navigator.vibrate&&!bubble)navigator.vibrate(9);
    speed+=.55;next();
  }
  function nearest(arr,pos){
    let closest=null,score=Infinity;
    for(const p of arr){const d=dist(pos,p)-p.r;if(d<score){closest=p;score=d}}
    return closest;
  }
  function touch(pos){
    if(phase==='whole'||phase==='bits'){
      const f=nearest(whole.filter(q=>!q.dead),pos);
      const p=nearest(chunks,pos);
      if(f&&(!p||dist(pos,f)<f.r||dist(pos,p)>p.r+23)){
        pressureTarget=f;play(6,1+f.press*.6);
        squeeze(f,.345);shake=2.2;
        pulses.push({x:f.x,y:f.y,r:f.r*.87,age:0,big:false});
      }else if(p)plop(p);
    }else if(phase==='mix'){
      stir(.21,1.35);effects({x:pos.x,y:pos.y,r:34,id:ids[0]},false,true);
    }else{
      const b=nearest(bubbles,pos);
      if(b)plop(b);
      else{play(8);effects({x:pos.x,y:pos.y,r:32,id:ids[0]},false,true);}
      speed+=1.4;
    }
  }
  function stir(step,spin){
    speed=clamp(speed+spin,-8,8);
    if(now-stirTime>1760){
      stirSound=play(14,rng(.98,1.12));stirTime=now;
    }
    if(phase==='mix'){
      stirred=clamp(stirred+step,0,1);next();
    }
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*640/r.width,y:(e.clientY-r.top)*640/r.height};
  }
  function inside(p){
    const d=Math.hypot(p.x-C,p.y-C);
    if(d>R-9){p.x=C+(p.x-C)*(R-9)/d;p.y=C+(p.y-C)*(R-9)/d}
    return p;
  }
  add('pointerdown',e=>{
    if(down||e.button!==0)return;
    const pt=point(e);if(Math.hypot(pt.x-C,pt.y-C)>313)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    now=performance.now();down={...inside(pt),pointer:e.pointerId,touch:e.pointerType==='touch',start:now,moved:0};
    contact=down;touch(down);
  });
  add('pointermove',e=>{
    if(down?.pointer!==e.pointerId)return;
    now=performance.now();
    const pt=inside(point(e)),d=dist(pt,down);
    if(d<1)return;
    const cross=((down.x-C)*(pt.y-C)-(down.y-C)*(pt.x-C))/190;
    down.x=pt.x;down.y=pt.y;down.moved+=d;
    if(phase==='mix'||phase==='free'){
      stir(d/910,clamp(cross*.014,-.95,.95));
      if(phase==='free'&&now>nextPop){
        const b=nearest(bubbles,pt);
        if(b&&dist(b,pt)<b.r+45)plop(b);
      }
    }else if(pressureTarget){
      squeeze(pressureTarget,d/370);
    }else if(now>=nextPop&&down.moved>50){
      touch(pt);down.moved=0;
    }
    trail.push({x:pt.x,y:pt.y,age:0});
    if(trail.length>44)trail.shift();
  });
  function end(e){
    if(e.pointerId!==down?.pointer)return;
    restAt=performance.now();contact=down;down=null;pressureTarget=null;
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])add(type,end);
  function keyMash(){
    now=performance.now();touch({x:C,y:C});pressureTarget=null;
  }
  add('keydown',e=>{
    if(e.code==='Space'||e.key==='Enter'){e.preventDefault();if(!e.repeat)keyMash();}
  });
  add('click',e=>{if(e.detail===0)keyMash()});
  function physics(dt){
    if(down){
      if(pressureTarget)squeeze(pressureTarget,dt*1.62);
      else if(phase==='whole'&&now>=nextPop&&now-down.start>320)touch(down);
      else if(phase==='bits'&&now>nextPop+110)touch(down);
    }
    for(let i=0;i<chunks.length;i++){
      const p=chunks[i];
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-3.5*dt);p.vy*=Math.exp(-3.5*dt);
      p.angle+=p.spin*dt;p.spin*=Math.exp(-4*dt);p.boing*=Math.exp(-6*dt);
      for(const other of [...chunks.slice(i+1),...whole.filter(f=>!f.dead)]){
        const len=dist(p,other)||1,q=(p.r+other.r)*.97-len;
        if(q<=0)continue;
        const dx=(p.x-other.x)/len,dy=(p.y-other.y)/len;
        const k=other.vx===undefined?.9:.5;
        p.x+=dx*q*k;p.y+=dy*q*k;
        if(other.vx!==undefined){other.x-=dx*q*.5;other.y-=dy*q*.5;}
      }
      const d=Math.hypot(p.x-C,p.y-C),limit=R-p.r-6;
      if(d>limit){
        const dx=(p.x-C)/d,dy=(p.y-C)/d,v=Math.max(0,p.vx*dx+p.vy*dy);
        p.x=C+dx*limit;p.y=C+dy*limit;p.vx-=1.62*v*dx;p.vy-=1.62*v*dy;
      }
    }
    speed=clamp(speed*Math.exp(-dt*2.72),-9,9);swirl+=dt*(speed+.17);
    if(phase==='free'&&bubbles.length<12&&now-lastStep>100){
      const a=rng(0,TAU),r=208*Math.sqrt(Math.random());
      const p={x:C+r*Math.cos(a),y:C+r*Math.sin(a),r:rng(20,44),id:ids[Math.floor(Math.random()*ids.length)],spawn:now};
      if(bubbles.every(b=>dist(p,b)>p.r+b.r+4)){bubbles.push(p);lastStep=now}
    }
  }
  function jam(c,t){
    if(!crushed)return;
    const fill=clamp((crushed/ids.length)*.55+(hits/totalBits)*.45,0,1);
    const size=64+fill*194;
    c.save();
    c.translate(C,C);c.rotate(swirl*.47);c.translate(-C,-C);
    dot(c,C,C,size,base);
    c.drawImage(wet.canvas,0,0,640,640);
    c.globalAlpha=fill*.63+stirred*.33;
    dot(c,C,C,size,base);
    c.restore();
    if(fill<.35)return;
    c.save();
    c.beginPath();c.arc(C,C,size,0,TAU);c.clip();
    const pull=contact?(down?1:Math.max(0,1-(now-restAt)/255)):0;
    const cx=C+(pull?(contact.x-C)*.3*pull:0),cy=C+(pull?(contact.y-C)*.3*pull:0);
    c.globalAlpha=.15+fill*.73;
    for(let i=0;i<6;i++){
      const shift=i*TAU/6;
      c.beginPath();
      for(let j=0;j<66;j++){
        const r=8+j*4.45;
        const a=swirl+shift+j*.069+Math.sin(t*2.4+shift+j*.085)*.11;
        const u=1-r/280;
        c.lineTo(C+(cx-C)*u+r*Math.cos(a),C+(cy-C)*u+r*Math.sin(a));
      }
      const wash=skin[ids[Math.floor(i/2)%ids.length]];
      shape(c,null,i%2?wash+(stirred>.96?'65':'a3'):'#41053130',i%2?33:13);
    }
    for(const s of specks){
      const a=s.angle+swirl*(1.2-s.radius/360)+.024*Math.sin(t*3+s.index);
      const dx=Math.cos(a)*s.radius,dy=Math.sin(a)*s.radius;
      c.save();c.translate(C+dx,C+dy);c.rotate(a+.66);
      dot(c,0,0,s.s*1.42,s.index%4?'#4e102e38':'#fff28bd9',null,0,s.s*.66);c.restore();
    }
    c.globalAlpha=1;
    arc(c,C,C,size-8,.22,2.87,'#42112449',14);
    arc(c,C,C,size-19,3.52,4.13,'#fffdeeab',12);
    arc(c,C,C,size-19,4.27,4.39,'#fffdeeaf',10);
    arc(c,C,C,size-25,.86,1.18,'#fff8de66',9);
    if(phase==='mix'||phase==='free'){
      c.beginPath();
      for(let i=0;i<=90;i++){
        const d=i*1.86;
        const a=i*.101+swirl;
        c.lineTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d);
      }
      shape(c,null,'#fffbc762',6);
    }
    c.restore();
  }
  function drawFruit(p,t,dt){
    if(p.dead)return;
    const pressing=pressureTarget===p,press=pressing?p.press:p.press*.47;
    p.depth+=(press-p.depth)*(1-Math.exp(-dt*26));
    const a=p.depth,soft=p.kick;
    p.kick*=Math.exp(-dt*6.3);
    const h=Math.max(0,t-p.seed*.025);
    const arrive=reduced?1:clamp(h*3.3,0,1);
    const swell=1-(1-arrive)**3+Math.sin(arrive*Math.PI)*.12;
    const bounce=reduced?0:Math.sin(p.seed*2.9+t*4.6)*.026;
    const lean=pressing?clamp((down.x-p.x)/p.r,-1,1):0;
    const size=p.r*2;
    const dx=1+.31*a+.18*soft+bounce,dy=1-.52*a-.16*soft-bounce;
    c.save();c.translate(p.x,p.y+(1-dy)*p.r*.71);
    c.rotate(p.tilt+(reduced?0:Math.sin(t*3.4+p.seed)*.049+a*Math.sin(t*46)*.043));
    c.transform(dx*swell,0,lean*.23,dy*swell,0,0);
    dot(c,0,p.r*.76,p.r*.69,'#71361838',null,0,p.r*.15);
    const mood=pressing||soft>.41?'press':a>.16?'wow':Math.sin(t*1.95+p.seed*2)>.96?'happy':'rest';
    const img=picture(p.id,mood);
    if(img.complete&&img.naturalWidth)c.drawImage(img,-p.r,-p.r,size,size);
    c.restore();
    if(a>.14){
      for(let i=0;i<5;i++){
        const angle=i*TAU/5+Math.sin(t*9)*.07;
        const r=p.r*(1+.08*Math.sin(t*8+i));
        const x=p.x+Math.cos(angle)*r,y=p.y+Math.sin(angle)*r*dy+p.r*.12;
        dot(c,x,y,3+10*a,skin[p.id],ink,3);
      }
    }
  }
  function draw(nowFrame){
    if(done)return;
    now=nowFrame;
    const dt=clamp((now-then)/1000,0,.035),t=(now-born)/1000;
    then=now;physics(dt);
    c.clearRect(0,0,640,640);
    c.save();
    if(!reduced){
      c.translate(C+Math.sin(t*117)*shake,C+Math.sin(t*151)*shake);
      c.scale(1+bob*Math.cos(t*49),1-bob*Math.cos(t*49));c.translate(-C,-C);
    }
    shake*=Math.exp(-dt*14);bob*=Math.exp(-dt*10);
    c.drawImage(plate,0,0,640,640);
    c.save();c.beginPath();c.arc(C,C,R,0,TAU);c.clip();
    jam(c,t);
    for(const p of pulses){
      p.age+=dt;
      const s=clamp(p.age/(p.big?.46:.28),0,1);
      c.globalAlpha=1-s;
      arc(c,p.x,p.y,p.r*(.52+s*1.5),0,TAU,'#fff9e6',10*(1-s)+.1);
      c.globalAlpha=1;
    }
    pulses=pulses.filter(p=>p.age<(p.big?.46:.28));
    for(let j=0;j<trail.length;j++){
      const p=trail[j];p.age+=dt;
      if(j>0){
        const prev=trail[j-1],k=1-p.age/.26;
        if(k>0&&dist(p,prev)<85){
          streak(c,prev.x,prev.y,p.x,p.y,'#6f12321c',39*k);streak(c,prev.x,prev.y-8,p.x,p.y-8,'#fff6cb6e',14*k);
        }
      }
    }
    trail=trail.filter(p=>p.age<.26);
    for(const p of chunks)facePiece(c,p,t);
    for(const b of bubbles){
      const q=Math.min(1,(now-b.spawn)/210),r=b.r*(.94+.08*Math.sin(t*4+b.spawn))*(1-(1-q)**3+.13*Math.sin(q*Math.PI));
      if(r<1)continue;
      dot(c,b.x,b.y+4,r,'#44103942');
      dot(c,b.x,b.y,r,'#fffeee29','#fffde88c',3.3);
      arc(c,b.x,b.y,r*.74,3.53,4.64,'#fff9eb',r*.16);
      dot(c,b.x+r*.24,b.y-r*.63,r*.091,'white');
    }
    c.restore();
    for(const p of whole)drawFruit(p,t,dt);
    for(const p of drops){
      p.age+=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*845;
      const r=p.size*(1-(p.age/p.ttl)**2);
      if(r<=.12)continue;
      if(p.star)confect(c,p.x,p.y,r,p.age*5,p.color);
      else{
        c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(p.dy,p.dx));
        dot(c,0,0,r*1.22,p.color,ink,Math.min(3,.3*r),r);dot(c,-.33*r,-.29*r,.25*r,'#ffeeca');c.restore();
      }
    }
    drops=drops.filter(p=>p.age<p.ttl);c.restore();
    frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
  return ()=>{done=true;events.abort();cancelAnimationFrame(frame);stirSound?.stop();c.clearRect(0,0,640,640)};
}
