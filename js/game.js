{
const $=i=>document.getElementById(i),cv=$('c'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TAU=Math.PI*2,FUR=['#ffb45e','#f58fb0','#a8d86e','#c6a4ff'],TOP=98,M=62,K=TW/440,FONT='"Bowlby One",Impact,sans-serif';
let g=cv.getContext('2d'),S=newGame(Date.now()|0),started=false,scale=1,ox=0,oy=0,dpr=1,fx=[],words=[],shake=0,shove={x:0,y:0},bumpT=[-9,-9,-9],laneT=[-9,-9,-9,-9],slingT=[-9,-9],heaveT={},trails={},drag=null,pick=null,sel=null,knob=null,ghost=null;
let danger=[],hot=new Set(),charge=null,saved=null,aimA=0,slowT=0,readyT=-9,easeT=0,gun='dart',forced=false,demo=0,demoT=0,hands=[],now=0,acc=0,last=0,best=0,quiet=false,msg='',msgT=0,party=-9,partyLen=0,shown=0,lastChain=1,ac,nb;
try{quiet=localStorage.getItem('tilt-quiet')==='1'}catch{}

// Sound: everything is synthesised. Chimes copy the bell bars in old electro-mechanical machines.
const env=(v,d)=>{const a=ac.createGain(),t=ac.currentTime;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);a.connect(ac.destination);return a};
const snd=(f,d,type='triangle',v=.16,to=f)=>{if(quiet||!ac)return;const o=ac.createOscillator(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);o.connect(env(v,d));o.start();o.stop(t+d)};
const chime=(f,v=.2)=>{snd(f,.7,'sine',v);snd(f*2.76,.3,'sine',v*.4);snd(f*5.4,.09,'sine',v*.25)};
const noise=(d,v,fc)=>{if(quiet||!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate/2,ac.sampleRate);const q=nb.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1}const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=nb;f.type='bandpass';f.frequency.value=fc;s.connect(f).connect(env(v,d));s.start();s.stop(ac.currentTime+d)};
const later=(ms,f)=>setTimeout(f,ms),tune=(a,gap=95,v=.2)=>a.forEach((f,i)=>later(i*gap,()=>chime(f,v)));
const knock=n=>{for(let i=0;i<n;i++)later(i*230,()=>{noise(.07,.9,900);snd(130,.09,'square',.3,50)})};
const wake=()=>{try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}};
addEventListener('pointerup',wake,true);

const say=(t,x,y,c='#fff1cf')=>{x=Math.max(70,Math.min(TW-70,x));for(let i=0;i<6&&words.some(w=>Math.abs(w.x-x)<120&&Math.abs(w.y-(now-w.b)*34-y)<22);i++)y-=22;words.push({t,x,y,c,b:now})};
const chips=(x,y,n,c)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,v=60+Math.random()*170;fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,c,b:now,s:3+Math.random()*5,r:a})}if(fx.length>160)fx.splice(0,fx.length-160)};
const show=s=>{party=now;partyLen=s},lit=()=>now-party<partyLen;
const hint=t=>{if(now>=msgT&&msg!==t){msg=t;if(S.phase==='build')$('live').textContent=t}};
const shout=(t,s=1.3)=>{msg=t;msgT=now+s;$('live').textContent=t};
const byId=id=>S.huts.find(h=>h.id===id)||S.pieces.find(p=>p.id===id);

const INFO={board:'Springboard: coils kick, the plank blocks',mud:'Mud: slows the ball, lasts 7 balls',magnet:'Magnet: pushes or pulls',whirl:'Whirlpool: sends the ball back, or aim it',portal:'Portals: in one, out along the other’s arrow',maw:'Giant trapdoor: four meals, a nap after each',glue:'Glue bomb: goo drags the ball down',mine:'Mine: splits the ball into two light halves',cracker:'Firecrackers: six pops, each cracks the ball',trap:'Trapdoor: swallows the ball. Two at most'};
const NAME={board:'Board',mud:'Mud',magnet:'Magnet',whirl:'Whirl',portal:'Portal',glue:'Glue',mine:'Mine',cracker:'Cracker',trap:'Trap',maw:'Giant'};
// The tray shows what today's table offers: everything in a regular game, four pieces on a themed day.
let trayNow='',goT='';
function tray(){const k=offered(S),s=k.join();if(s===trayNow)return;trayNow=s;const n=k.length<6?k.length:Math.ceil(k.length/2);
 $('bits').innerHTML=[k.slice(0,n),k.slice(n)].filter(r=>r.length).map(r=>'<div>'+r.map(k=>`<button data-k="${k}" class="${k===S.star?'star1':''}" aria-label="${INFO[k]}. Costs ${COST[k]} scrap"><canvas width="138" height="84"></canvas><span>${NAME[k]}</span><em>${COST[k]}</em></button>`).join('')+'</div>').join('');$('bits').classList.toggle('one',k.length<6);
 for(const e of $('bits').querySelectorAll('[data-k]')){
  e.addEventListener('pointerdown',v=>{if(e.disabled||drag)return;v.preventDefault();e.setPointerCapture(v.pointerId);drag={k:e.dataset.k,sx:v.clientX,sy:v.clientY,touch:v.pointerType!=='mouse',pid:v.pointerId}});
  e.addEventListener('click',v=>{if(v.detail===0){pick=pick===e.dataset.k?null:e.dataset.k;refresh()}})}icons()}
// Your one move. A piece you have just added or moved can still be adjusted; everything else waits for the next ball.
const same=p=>!!S.mv&&(S.mv.id===p.id||!!p.pair&&S.pieces.find(o=>o.id===S.mv.id)?.pair===p.pair),free=p=>S.draft||!S.mv||S.mv.t!=='boost'&&same(p),moving=p=>{if(!S.mv)mark(S,'move',p.id)};
const locked=()=>{shout('One move per ball. Undo to change it',1.6);snd(160,.12,'square',.08,110)};
function rise(p){if(!boost(S,p))return;sel=pick=null;msgT=0;const w=S.pieces.find(o=>o.id===p.id);ring(w,60,'#ffc629');chips(w.x,w.y,18,'#ffe06b');say(lv(w)>1?'Level '+lv(w)+'!':'Fresh!',w.x,w.y-34,'#ffc629');tune([523,784,1047],70,.2);refresh()}
// Building your own fort: everything is free to move or remove until you press Start.
function bin(p){const l=S.pieces.filter(o=>o===p||p.pair&&o.pair===p.pair);S.scrap+=worth({pieces:l});S.pieces=S.pieces.filter(o=>!l.includes(o));sel=null;msgT=0;snd(400,.14,'square',.08,220);refresh()}
function startOwn(){if(!S.pieces.length){shout('Place a piece first',1.4);return}const p=packUp(S),b=boards(),o=b.find(o=>o.id===S.edit);
 if(!o&&b.length>=MAXB){shout('You have '+MAXB+' boards. Delete one first',2);return}
 if(!o)b.push({id:Math.max(0,...b.map(o=>o.id))+1,n:newName(),p,s:0,b:0});else if(JSON.stringify(o.p)!==JSON.stringify(p))Object.assign(o,{p,s:0,b:0});
 cur=o||b.at(-1);save();begin(false,cur);shout('Saved as '+cur.n,2)}
// Say why a piece won't go somewhere.
const nope=q=>{const o=S.pieces.find(o=>o.k===q?.k&&o.id!==q.id&&Math.hypot(o.x-q.x,o.y-q.y)<44);shout(q?.k==='portal'&&q.y>PORTY?'Portals can’t go that low':o&&!S.draft&&lv(o)>1&&S.scrap<bprice(S,o)?'That boost costs '+bprice(S,o):'No room there',1.3)};
function takeBack(){if(!undo(S))return;sel=pick=null;msgT=0;snd(400,.14,'square',.08,220);refresh()}
function hud(){if(saved)return;const bld=S.phase==='build';for(const e of document.querySelectorAll('[data-k]')){const no=packed(S,e.dataset.k);e.disabled=!bld||no||!!S.mv||S.scrap<COST[e.dataset.k];e.classList.toggle('on',pick===e.dataset.k);const c=e.querySelector('em');const w=no?'Full':''+COST[e.dataset.k];if(c.textContent!==w)c.textContent=w}
 $('go').disabled=!bld;const gt=S.draft?'Start<small>and save it</small>':'Pull<small>and let go</small>';if(goT!==gt)$('go').firstElementChild.innerHTML=goT=gt;const pl=S.phase==='play';$('tray').hidden=!!sel||pl;$('play').hidden=!pl;$('edit').hidden=!sel;$('bits').hidden=!!S.mv;$('moved').hidden=!S.mv;if(S.mv){const p=S.pieces.find(p=>p.id===S.mv.id);$('mt').textContent=p?(NAME[p.k]==='Giant'?'Trap':NAME[p.k])+(S.mv.t==='add'?' added':S.mv.t==='move'?' moved':lv(p)>1?' is now level '+lv(p):' is fresh again'):''}
 if(sel){const mn=same(sel),fr=free(sel),cb=boostable(S,sel);$('sell').textContent=mn?'Undo':lv(sel)>=LVL&&sel.hp>=full(sel)?'Top level':'Boost '+bprice(S,sel);if(S.draft)$('sell').textContent='Remove';$('sell').disabled=!mn&&!cb&&!S.draft;$('move').classList.toggle('lock',!fr);$('turn').classList.toggle('lock',!fr);const m=sel.k==='magnet';$('turn').hidden=!aimable(sel);$('mode').hidden=!m&&sel.k!=='whirl';$('mode').textContent=m?(sel.pull?'Pulls. Tap to push':'Pushes. Tap to pull'):sel.back?'Sends it back':'Fires at arrow';$('deg').textContent=((Math.round(sel.a)%360)+360)%360+'°'}}
// First game only: a glove shows how to place a piece, launch, and tap a hut.
const coach=()=>started&&!saved&&!S.draft&&!L.games&&S.round<2&&(L.taught||0)<3;
function teach(){if(!coach())return;if(S.phase==='build'){if(S.mv||drag||pick||sel||S.round)return;const u=calm?.6:now*.45%1,k=Math.min(1,Math.max(0,(u-.12)/.6)),e=k*k*(3-2*k),[tx,ty]=[[265,480],[85,500],[445,500],[265,320],[265,420]].find(([x,y])=>fits(S,{k:'mud',id:0,x,y,a:0}))||[265,420],x=80+(tx-80)*e,y=690+(ty-690)*e;g.globalAlpha=Math.min(1,u*9,(1-u)*7);piece({k:'mud',id:0,x,y:y-20,a:0,hp:5,icon:1});glove(x,y,u>.1&&u<.8);g.globalAlpha=1;return}
 const d=danger.find(d=>canBrace(byId(d.id)||{})&&d.t<.5);if(d){const p=byId(d.id);glove(p.x+8,p.y+8,d.t<braceFor(S))}}
function refresh(){if(saved)return;tray();if(S.phase==='build')keep();setPrices(S);if(sel&&(S.phase!=='build'||!S.pieces.includes(sel)))sel=null;hud();
 if(S.phase==='build')hint(pick||sel?INFO[pick||(sel.k==='trap'&&lv(sel)>2?'maw':sel.k)]:S.draft?'Your board: '+S.scrap+' scrap left to spend':bossFor(S.round)?'Boss next: '+bossFor(S.round).t+'. '+bossFor(S.round).d:S.mv?'Now hold Pull, then let go':S.scrap<2?'Launch when you are ready':'Add, boost or move one. Or save up');$('go').classList.toggle('call',coach()&&S.phase==='build'&&!!S.mv&&!sel)}
let maxDpr=2,slow=0;
function size(){const r=$('main').getBoundingClientRect();dpr=Math.min(maxDpr,devicePixelRatio||1);cv.width=r.width*dpr;cv.height=r.height*dpr;scale=Math.min(r.width/(W+6),r.height/(H+TOP+4));ox=(r.width-W*scale)/2;oy=(r.height-(H+TOP)*scale)/2+TOP*scale;const m=$('mute').style;m.left=ox+36*scale-22+'px';m.top=oy-48*scale-22+'px';const n=$('help').style;n.left=ox+532*scale-22+'px';n.top=oy-48*scale-22+'px';const f=$('glare').style;f.left=ox+16*scale+'px';f.top=oy+16*scale+'px';f.width=498*scale+'px';f.height=556*scale+'px';paintBack()}


// Drawing
const circ=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,Math.max(0,r),0,TAU);g.fill()};
const line=(a,b,c,d,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
const box=(x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const text=(t,x,y,s,c)=>{g.font=`400 ${s}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=s*.34;g.strokeStyle=INK;g.strokeText(t,x+1,y+1.6);g.fillStyle=c;g.fillText(t,x,y)};
const plain=(t,x,y,f,c,al='center')=>{g.font=f;g.textAlign=al;g.textBaseline='middle';g.fillStyle=c;g.fillText(t,x,y)};
const bulb=(x,y,on,c='#ffd75e',r=3.6)=>{if(!on&&!still&&!saved)return;stamp('bulb'+(on?c:'off'),x,y,14,14,()=>{circ(0,0,r+1.6,INK);circ(0,0,r+.7,'#9aa8b6');g.fillStyle=on?rg(-1,-1.2,.2,0,0,r,'#fff',c,tint(c,-.25)):rg(-1,-1.2,.2,0,0,r,'#8a6a5a','#3a2028','#1c0f18');g.beginPath();g.arc(0,0,r,0,TAU);g.fill()});if(on)shine(x,y,r*3.6,c,.7)};
// A lamp in a chasing row: slow while idle, fast and coloured during a light show.
const lamp=(i,x,y)=>{const p=lit(),t=calm?0:Math.floor(now*(p?11:S.phase==='play'?4:1.6));bulb(x,y,p?(i+t)%2===0:(i+t)%4===0,p?['#ffd75e','#ff7f9c','#7fe3ff'][(i+t)%3]:'#ffd75e')};
// ---------- 1980s look. Rich art is painted once into sprites, then stamped, so it costs almost nothing per frame.
const INK='#140a1e',RS=Math.min(3,Math.max(2,devicePixelRatio||1)),SP={};
const hex=c=>{c=c.slice(1);if(c.length<6)c=[...c].map(q=>q+q).join('');return[0,2,4].map(i=>parseInt(c.slice(i,i+2),16))};
const tint=(c,t)=>'#'+hex(c).map(v=>Math.round(t>0?v+(255-v)*t:v*(1+t)).toString(16).padStart(2,'0')).join('');
const stops=(q,s)=>{s.forEach((c,i)=>q.addColorStop(Array.isArray(c)?c[0]:i/(s.length-1),Array.isArray(c)?c[1]:c));return q};
const lg=(a,b,c,d,...s)=>stops(g.createLinearGradient(a,b,c,d),s),rg=(x,y,r,X,Y,R,...s)=>stops(g.createRadialGradient(x,y,r,X,Y,R),s);
function stamp(key,x,y,w,h,fn,z=1){let c=SP[key];if(!c){c=SP[key]=document.createElement('canvas');c.width=Math.ceil(w*RS);c.height=Math.ceil(h*RS);const G=g;g=c.getContext('2d');g.scale(RS,RS);g.translate(w/2,h/2);fn();g=G}g.drawImage(c,x-w*z/2,y-h*z/2,w*z,h*z)}
// Coloured light that adds to whatever is under it.
function shine(x,y,r,c,a=1){const o=g.globalAlpha;g.globalAlpha=o*a;stamp('glow'+c,x,y,64,64,()=>{const[R,G,B]=hex(c),q=t=>`rgba(${R},${G},${B},${t})`;g.fillStyle=rg(0,0,0,0,0,32,q(.85),[.25,q(.42)],[.6,q(.1)],q(0));g.fillRect(-32,-32,64,64)},r/32);g.globalAlpha=o}
const shade=(x,y,w,h=w*.8,a=.5)=>{const o=g.globalAlpha;g.globalAlpha=o*a;g.save();g.translate(x,y);g.scale(w/32,h/32);stamp('shade',0,0,64,64,()=>{g.fillStyle=rg(0,0,0,0,0,32,'#04020a',[.55,'#04020acc'],'#04020a00');g.fillRect(-32,-32,64,64)});g.restore();g.globalAlpha=o};
const poly=(...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath()};
const star=(x,y,n,R,r,c,a=0)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<n*2;i++){const q=a+i*Math.PI/n-Math.PI/2,k=i%2?r:R;g.lineTo(x+Math.cos(q)*k,y+Math.sin(q)*k)}g.closePath();g.fill()};
const field=()=>poly(84,14,446,14,516,84,516,574,362,642,362,H,168,H,168,642,14,574,14,84);
const inked=(w=2.2)=>{g.strokeStyle=INK;g.lineWidth=w;g.lineJoin='round';g.stroke()};
// A chrome rail standing off the table: shadow, body, bright line.
function rail(a,b,c,d,w=8){line(a+4,b+8,c+4,d+8,w+1,'#04020a55');line(a,b,c,d,w+3,INK);line(a,b,c,d,w,'#4d5a6b');line(a-.6,b-.6,c-.6,d-.6,w*.66,'#a9b8c8');line(a-1.2,b-1.4,c-1.2,d-1.4,w*.24,'#ffffff')}
function post(x,y,c='#e8402b'){shade(x+3,y+5,9,8,.6);circ(x,y,6.4,INK);circ(x,y,5.4,c);circ(x,y-2,3.6,'#5d6b7a');circ(x,y-2.4,2.9,'#dfe8f0');circ(x-.9,y-3.4,1,'#fff')}
function lens(x,y,r,c,on,k=0){if(!on&&!k&&!still&&!saved)return;if(on||k)shine(x,y,r*(2.3+k),c,on?.85:k*.8);stamp('lens'+c+r+(on?1:0),x,y,r*2+8,r*2+8,()=>{circ(0,0,r+2,INK);circ(0,0,r+.9,'#b9c4cf');circ(0,0,r,INK);const d=on?0:-.68;g.fillStyle=rg(-r*.2,-r*.2,0,0,0,r,tint(c,on?.75:-.42),tint(c,d),tint(c,on?-.2:-.8));g.beginPath();g.arc(0,0,r-.7,0,TAU);g.fill();g.globalAlpha=on?.35:.16;for(let i=0;i<12;i++){const a=i*TAU/12;line(Math.cos(a)*r*.25,Math.sin(a)*r*.25,Math.cos(a)*r*.86,Math.sin(a)*r*.86,.7,'#fff')}g.globalAlpha=1})}
// Seven-segment plasma digits, slanted as on the real displays.
const SEG=[63,6,91,79,102,109,125,7,127,111];
function digit(x,y,n,z=1){stamp('seg'+n,x,y,28,38,()=>{g.transform(1,0,-.11,1,0,0);const s=(on,a,b,c,d)=>{if(on){g.globalAlpha=.3;line(a,b,c,d,7,'#ff5a14');g.globalAlpha=1;line(a,b,c,d,3.6,'#ff7a1f');line(a,b,c,d,1.7,'#ffd08a')}else line(a,b,c,d,3,'#ff7a1f12')},m=n<0?0:SEG[n],w=6.2,h=12;[[-w+2,-h,w-2,-h],[w,-h+2,w,-2],[w,2,w,h-2],[-w+2,h,w-2,h],[-w,2,-w,h-2],[-w,-h+2,-w,-2],[-w+2,0,w-2,0]].forEach((q,i)=>s(m>>i&1,...q))},z)}
function display(x,y,w,n,v,min=1){const s=String(Math.max(0,Math.round(v))).slice(-n);for(let i=0;i<n;i++){const k=i-(n-s.length),d=k>=0?+s[k]:n-i<=min?0:-1;digit(x+w*(i+.5),y,d,w/24)}
 if(n>3)for(const c of[3,6])if(s.length>c){const X=x+w*(n-c)-.5;line(X,y+10.5*w/24,X-1.8,y+14.5*w/24,2.2,'#ff9a3c')}}
let bestIni='',boardArt=null,artBest='',still=false;
function layer(w,h,x,y,fn){const c=document.createElement('canvas');c.width=Math.ceil(w*RS);c.height=Math.ceil(h*RS);const G=g;g=c.getContext('2d');g.scale(RS,RS);g.translate(-x,-y);fn();g=G;return c}
function paintBoard(){let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
 // Cabinet
 box(-3,-3,W+6,H+6,18,'#0d0713');g.strokeStyle='#c2301f';g.lineWidth=1.6;g.beginPath();g.roundRect(1.5,1.5,W-3,H-3,14);g.stroke();
 // Shooter lane
 g.lineCap='butt';const lane=(w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(LX,H-6);g.lineTo(LX,84);g.ellipse(444,84,LX-444,56,0,0,-Math.PI/2,true);g.stroke()};lane(37,INK);lane(34,'#93a3b5');lane(31,'#e6eef5');lane(29,INK);lane(27,'#2b1a3a');lane(16,'#3b2450');lane(5,'#54346d');
 // Painted playfield
 field();g.fillStyle=rg(CX,200,20,CX,300,440,'#2f7fc4',[.35,'#1d4f94'],[.7,'#142a63'],'#0c1238');g.fill();g.save();field();g.clip();
 for(let i=0;i<120;i++){const x=rn()*W,y=rn()*380,r=.4+rn()*1.1;g.globalAlpha=.25+rn()*.6;circ(x,y,r,i%5?'#dff1ff':'#ffd9a0')}g.globalAlpha=1;
 for(const[x,y,r]of[[48,140,7],[474,250,8],[68,262,5],[470,116,5],[212,292,5]]){star(x,y,4,r,r*.14,'#ffffff');}
 // Airbrushed burst behind the bumpers
 g.save();g.translate(CX,184);g.scale(1.12,1.06);for(let i=0;i<18;i++){const a=i*TAU/18;g.fillStyle=rg(0,0,20,0,0,205,i%2?'#ffb52e':'#ff5a2a',[.45,i%2?'#ff7a2acc':'#d9284acc'],[.8,i%2?'#ff4d2a33':'#8f1d6a33'],'#8f1d6a00');g.beginPath();g.moveTo(0,0);g.arc(0,0,205,a,a+TAU/18);g.fill()}g.restore();
 g.fillStyle=rg(CX,184,0,CX,184,120,'#fff3c066','#ffb52e00');g.fillRect(135,60,260,250);
 for(const o of BUMP){circ(o.x,o.y,40,INK);circ(o.x,o.y,38,'#ffc629');circ(o.x,o.y,35,INK);circ(o.x,o.y,33.4,'#1c3f86')}
 // Mountains, then the rabbits' hills, with the ink outlines of silk-screened art
 g.save();g.translate(0,40);g.scale(K,1);g.beginPath();g.moveTo(0,420);for(const[x,y]of[[34,338],[62,372],[104,316],[150,384],[190,352],[226,392],[268,336],[306,380],[348,318],[392,374],[440,334],[440,470],[0,470]])g.lineTo(x,y);g.closePath();g.fillStyle=lg(0,310,0,430,'#7a5bd0','#3a2f86');g.fill();inked(2.4);
 g.globalAlpha=.5;for(const[x,y,w]of[[34,338,18],[104,316,24],[268,336,20],[348,318,24]]){poly(x,y,x+w,y+34,x+w*.35,y+26,x+w*.1,y+38);g.fillStyle='#efe4ff';g.fill()}g.globalAlpha=1;
 const hill=(dy,a,b)=>{g.beginPath();g.moveTo(0,430+dy);g.bezierCurveTo(99,364+dy,143,474+dy,220,462+dy);g.bezierCurveTo(308,474+dy,341,364+dy,440,430+dy);g.lineTo(440,530);g.bezierCurveTo(330,548,275,520,220,532);g.bezierCurveTo(154,520,99,548,0,530);g.closePath();g.fillStyle=lg(0,390+dy,0,530,a,b);g.fill();inked(2.6)};hill(0,'#9be35a','#2f8f4e');
 g.save();g.clip();g.globalAlpha=.3;g.lineWidth=14;g.strokeStyle='#f3ffb0';g.beginPath();g.moveTo(0,436);g.bezierCurveTo(99,370,143,480,220,468);g.bezierCurveTo(308,480,341,370,440,436);g.stroke();g.globalAlpha=.22;for(let i=0;i<9;i++){g.fillStyle='#0f5a3c';g.beginPath();g.ellipse(24+i*50,512+(i%2)*8,40,15,0,0,TAU);g.fill()}g.globalAlpha=1;
 for(let i=0;i<26;i++){const x=20+rn()*400,y=470+rn()*42;line(x,y,x+1.5,y-6,1.3,'#d6ff8a');line(x+3,y,x+3,y-4,1.2,'#1d6b3c')}for(let i=0;i<9;i++)star(38+i*46,497+(i%3)*7,5,4,2,i%2?'#ffe06b':'#ff9ac0');g.restore();g.restore();
 // A quiet, dark well round the drain, so the flippers and darts stand out
 g.save();poly(0,572,TW,572,TW,H,0,H);g.clip();g.fillStyle=lg(0,572,0,690,'#3a1238',[.35,'#210c2a'],'#08040e');g.fillRect(0,570,TW,150);g.restore();
 g.fillStyle=lg(0,662,0,700,'#04020a00',[.6,'#04020af0'],'#04020a');g.fillRect(168,662,194,52);
 // Edge shadow, so the field sits below the rails
 for(let i=0;i<9;i++){field();g.strokeStyle='#04020a16';g.lineWidth=4+i*5;g.stroke()}g.restore();
 // Arrow inserts climbing to the mystery hole
 // Corner plastic and apron
 const plastic=(p,a,b)=>{poly(...p);g.fillStyle=lg(p[0],p[1],p[4],p[5],a,b);g.fill();inked(2);g.save();poly(...p);g.clip();g.globalAlpha=.25;poly(p[0],p[1],p[2],p[3],(p[2]+p[4])/2,(p[3]+p[5])/2);g.fillStyle='#fff';g.fill();g.restore()};
 plastic([5,5,66,5,5,66],'#ff7a3c','#b81f3c');star(23,23,5,13,5.5,'#ffe06b',.35);
 for(const m of[0,1]){g.save();if(m){g.translate(TW,0);g.scale(-1,1)}poly(5,587,162,656,162,H-3,5,H-3);g.fillStyle=lg(0,587,0,H,'#3a4654',[.3,'#1b2029'],'#0b0d13');g.fill();inked(2);line(8,591,159,657.5,1.4,'#c9d6e2');g.restore()}
 g.save();g.translate(82,681);g.transform(1,0,-.18,1,0,0);g.font=`400 32px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=9;g.strokeStyle=INK;g.strokeText('TILT!',0,0);g.lineWidth=4;g.strokeStyle='#e8f2fa';g.strokeText('TILT!',0,0);g.lineWidth=1.6;g.strokeStyle=INK;g.strokeText('TILT!',0,0);g.fillStyle=lg(0,-12,0,12,'#fff3a0',[.45,'#ffb52e'],[.52,'#e8302b'],'#ff8a2a');g.fillText('TILT!',0,0);g.restore();
 box(388,661,114,41,3,INK);box(390,663,110,37,2,'#fff1cf');plain('High score',445,673,'800 12px Nunito,sans-serif','#b81f3c');{const t=(bestIni+' '+best.toLocaleString('en-US')).trim();let z=14;g.font=`400 14px ${FONT}`;z=Math.min(16,14*101/g.measureText(t).width);plain(t,445,689,`400 ${z}px ${FONT}`,INK)};
 for(const m of[0,1]){g.save();if(m){g.translate(TW,0);g.scale(-1,1)}poly(18,538,115,615,18,573);g.fillStyle=lg(18,534,64,600,'#ff5a4a','#8f1d3a');g.fill();inked(2.2);star(36,567,5,8,3.6,'#ffc629',.2);g.restore()}
 // Rails and posts
 for(const r of[[84,14,446,14],[14,84,84,14],[516,84,446,14],[14,84,14,574],[516,84,516,574],[14,574,168,642],[516,574,362,642]])rail(...r);
 for(const[x,y]of[[14,84],[84,14],[446,14],[516,84],[14,574],[516,574]])post(x,y);
 for(const x of[...LANES,LANES[3]+60]){rail(x-30,63,x-30,91,4);post(x-30,62,'#ffc629');post(x-30,92,'#ffc629')}
 // Mystery hole cup
 circ(HOLE.x+2,HOLE.y+4,24,'#04020a77');circ(HOLE.x,HOLE.y,23,INK);g.fillStyle=lg(HOLE.x-20,HOLE.y-20,HOLE.x+20,HOLE.y+20,'#ffffff','#7f8fa0','#dfe8f0');g.beginPath();g.arc(HOLE.x,HOLE.y,21.5,0,TAU);g.fill();circ(HOLE.x,HOLE.y,17.6,INK);g.fillStyle=rg(HOLE.x,HOLE.y+7,2,HOLE.x,HOLE.y,17,'#3a1650','#0a0410','#000');g.beginPath();g.arc(HOLE.x,HOLE.y,16.6,0,TAU);g.fill()}
function table(){if(!boardArt)boardArt=layer(W+6,H+6,-3,-3,paintBoard);g.drawImage(boardArt,-3,-3,W+6,H+6)}
function paintBack(){const b=$('bg'),G=g;artBest=bestIni+best;boardArt=null;const k=Math.min(3,devicePixelRatio||1),R=cv.getBoundingClientRect();b.width=R.width*k;b.height=R.height*k;g=b.getContext('2d');const at=()=>{g.setTransform(k,0,0,k,0,0);g.translate(ox,oy);g.scale(scale,scale)};at();g.save();paintBoard();still=true;for(let i=0;i<13;i++){bulb(14,102+i*38,false);bulb(516,102+i*38,false)}for(const x of LANES)lens(x,LANEY,11.4,'#ffb52e',false);for(let i=0;i<14;i++)lens(LX,595-i*28,4.2,i>10?'#ff4a30':'#ffc629',false);g.restore();at();paintGlass();for(let x=26;x<=W-24;x+=21.3)bulb(x,-TOP+6.5,false);for(let y=-TOP+24;y<=-20;y+=20){bulb(4,y,false);bulb(W-4,y,false)}g.translate(M,0);[1,2,3,4,5,6,8,10].forEach((n,i)=>lens(40+i*52,-21.5,8.6,n>5?'#ff5a3c':'#ffc629',false));buttons();still=false;g=G}
function critterBody(c,up){const m=tint(c,-.42);for(const s of[-1,1]){g.beginPath();g.ellipse(s*4,-9,2.7,5.6,s*.3,0,TAU);g.fillStyle=c;g.fill();inked(1.3);g.beginPath();g.ellipse(s*4,-8.6,1.1,3.4,s*.3,0,TAU);g.fillStyle='#ff9ab0';g.fill();line(s*6,0,s*10,up?-9:4,4.6,INK);line(s*6,0,s*10,up?-9:4,2.6,c)}
 g.beginPath();g.ellipse(0,0,7.7,8.2,0,0,TAU);g.fillStyle=rg(-3,-4,1,0,0,10,tint(c,.55),c,m);g.fill();inked(1.4);g.beginPath();g.ellipse(0,3.5,4.3,3.8,0,0,TAU);g.fillStyle='#fff6e2';g.fill()}
function bumpers(o,i){const k=Math.max(0,1-(now-bumpT[i])/.18),on=S.pay[i]>0;if(on||k)shine(o.x,o.y,52+k*40,k?'#fff0b0':'#ff7a2a',.5+k*.5);
 stamp('bump'+(k?2:on?1:0),o.x,o.y,84,84,()=>{shade(7,12,36,30,.75);circ(0,0,27,INK);g.fillStyle=lg(-20,-20,20,20,'#ffffff','#c9d4de','#6c7a8a');g.beginPath();g.arc(0,0,25.6,0,TAU);g.fill();circ(0,0,20,INK);
  g.fillStyle=lg(-18,0,18,0,'#ffe9b0','#ffb52e','#a84a14');g.fillRect(-16,-8,32,12);
  const c=k?'#ffd27a':on?'#e8302b':'#6f6470',y=-8;circ(0,y+3,22.5,INK);circ(0,y+2.4,21.4,tint(c,-.5));circ(0,y,22,INK);g.fillStyle=rg(-7,y-9,2,0,y,23,tint(c,.55),c,tint(c,-.35));g.beginPath();g.arc(0,y,20.6,0,TAU);g.fill();star(0,y,8,17.5,9,k?'#ffffff':on?'#ffc629':'#98909c',.2);circ(0,y,8.4,INK);circ(0,y,7.2,k?'#fff':on?'#fff1cf':'#857d8a');
  g.globalAlpha=.4;g.fillStyle='#fff';g.beginPath();g.ellipse(-7,y-11,9,4.4,-.6,0,TAU);g.fill();g.globalAlpha=1},1+k*.1);
 for(let j=0;j<PAY;j++){const a=-Math.PI/4+j*TAU/PAY;circ(o.x+Math.cos(a)*3.7,o.y-8+Math.sin(a)*3.7,1.9,j<S.pay[i]?'#e8302b':'#14081e55')}}
function slings(){SLING.forEach((o,i)=>{const k=Math.max(0,1-(now-slingT[i])/.16),[a,b,c,d]=o,l=Math.hypot(c-a,d-b),nx=(i?-1:1)*Math.abs(d-b)/l,ny=-Math.abs(c-a)/l,X=(a+c)/2+nx*k*13,Y=(b+d)/2+ny*k*13;if(k)shine(X,Y,60,'#ffb52e',k);
  line(a+3,b+8,c+3,d+8,7,'#04020a55');for(const[w,q]of[[9,INK],[6,k?'#fff3b0':S.spay[i]?'#fff1cf':'#a89aa4'],[1.8,'#ffffff']]){g.strokeStyle=q;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(X+nx*k*8,Y+ny*k*8,c,d);g.stroke()}
  stamp('spost',a,b,24,26,()=>post(0,0));stamp('spost',c,d,24,26,()=>post(0,0))})}
function flippers(){for(let i=0;i<2;i++){const f=flipSeg(S,i),on=S.flips||S.t-S.sw[i]<.3,z=6,c=on?'#ffc629':'#8d8590';line(f[0]+5,f[1]+11,f[2]+5,f[3]+11,13,'#04020a88');line(f[0],f[1]+2,f[2],f[3]+2,15,INK);line(f[0],f[1]+1,f[2],f[3]+1,12.4,on?'#8f1d1a':'#3d3544');line(f[0],f[1]+1-z,f[2],f[3]+1-z,13.6,INK);line(f[0],f[1]-z,f[2],f[3]-z,11.4,on?'#e8302b':'#5b5262');line(f[0],f[1]-z,f[2],f[3]-z,7,c);line(f[0],f[1]-z-1.8,f[2],f[3]-z-1.8,1.8,tint(c,.7));
  circ(f[0],f[1]-z,6.6,INK);circ(f[0],f[1]-z,5.2,'#8696a6');circ(f[0]-.8,f[1]-z-1,3,'#eef5fb')}
 const n=ballFlips(S.round),was=still;still=true;for(let i=0;i<n;i++)lens(CX+(i%2?1:-1)*(42+(i>>1)*15),698,4.6,'#ffb52e',i<S.flips);still=was}
const roofArt=(t)=>{shade(4,22,34,11,.8);const c=['#e8302b','#d0402b','#7d4236'][t];
 g.beginPath();g.roundRect(-17,-4,34,26,5);g.fillStyle=lg(-17,0,17,0,'#fff3cf','#ffdca0',[.62,'#e0b070'],'#a8743e');g.fill();inked(2);g.globalAlpha=.35;g.fillStyle='#5b2c17';g.fillRect(-16,-3,32,6);g.globalAlpha=1;
 g.beginPath();g.roundRect(-6.5,6,13,15.5,[6.5,6.5,0,0]);g.fillStyle='#4a1f14';g.fill();inked(1.6);
 for(const s of[-1,1]){circ(s*12,9,3.1,INK);circ(s*12,9,2,t>1?'#5b4a3a':'#ffe06b')}
 g.beginPath();g.moveTo(-26,1);g.quadraticCurveTo(-18,-27,0,-28);g.quadraticCurveTo(18,-27,26,1);g.quadraticCurveTo(0,7,-26,1);g.closePath();g.fillStyle=rg(-9,-19,2,0,-6,32,tint(c,.55),[.35,c],[.8,tint(c,-.42)],tint(c,-.6));g.fill();inked(2.2);
 g.save();g.clip();for(const[x,y,r]of[[-12,-7,4.4],[4,-17,3.8],[13,-5,3.6],[-1,-3,2.2],[-20,0,3]]){circ(x+.6,y+.9,r,tint(c,-.5));circ(x,y,r,'#fff6e2')}g.globalAlpha=.45;g.fillStyle='#fff';g.beginPath();g.ellipse(-9,-20,8,3,-.5,0,TAU);g.fill();g.restore();
 if(t){g.strokeStyle=INK;g.lineWidth=2.2;g.lineJoin='round';g.beginPath();g.moveTo(-3,-27);g.lineTo(2,-16);g.lineTo(-5,-8);g.lineTo(1,2);if(t>1){g.moveTo(2,-16);g.lineTo(11,-12);g.lineTo(14,-4)}g.stroke()}};
// A raised shield: a golden dome whose rim runs down like a timer. Afterwards a grey ring fills while the rabbits rest.
function shield(p){const left=p.br-S.t,all=braceFor(S);
 if(left>0&&p.k==='board'){const w=LEN+30,hh=40,hit=Math.max(0,1-(now-(heaveT[p.id]??-9))/.25),A=left<.14&&!calm?.55+.45*Math.sin(now*70):1,P=2*(w-hh)+Math.PI*hh,path=()=>{g.beginPath();g.roundRect(-w/2,-hh/2,w,hh,hh/2)};g.save();g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);g.globalAlpha=A;path();g.fillStyle='#ffc62944';g.fill();if(hit){g.globalAlpha=A*hit*.8;g.fillStyle='#fff';g.fill();g.globalAlpha=A}g.strokeStyle=INK;g.lineWidth=8;g.stroke();g.strokeStyle='#8a5a1e';g.lineWidth=4.5;g.stroke();g.strokeStyle='#fff3b0';g.lineWidth=5;g.setLineDash([P*left/all,P*2]);g.stroke();g.restore();return}
 if(left>0){const u=Math.min(1,(all-left)/.09),R=DOME*(.6+.4*u),hit=Math.max(0,1-(now-(heaveT[p.id]??-9))/.25),A=left<.14&&!calm?.55+.45*Math.sin(now*70):1;g.save();g.globalAlpha=A;
  const c=g.createRadialGradient(p.x,p.y,R*.35,p.x,p.y,R);c.addColorStop(0,'#ffe06b10');c.addColorStop(.75,'#ffc62955');c.addColorStop(1,'#ffe99acc');g.fillStyle=c;g.beginPath();g.arc(p.x,p.y,R,0,TAU);g.fill();if(hit){g.globalAlpha=A*hit*.8;g.fillStyle='#fff';g.fill();g.globalAlpha=A}
  g.lineCap='round';g.strokeStyle=INK;g.lineWidth=8;g.beginPath();g.arc(p.x,p.y,R,0,TAU);g.stroke();g.strokeStyle='#8a5a1e';g.lineWidth=4.5;g.stroke();g.strokeStyle='#fff3b0';g.lineWidth=5;g.beginPath();g.arc(p.x,p.y,R,-Math.PI/2,-Math.PI/2+TAU*Math.max(.02,left/all));g.stroke();g.restore()}
 else if(S.t<p.cd){const u=1-(p.cd-S.t)/REST;g.lineCap='round';g.strokeStyle='#140a1e88';g.lineWidth=6;g.beginPath();g.arc(p.x,p.y,34,0,TAU);g.stroke();g.strokeStyle='#d8cfe4';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y,34,-Math.PI/2,-Math.PI/2+TAU*u);g.stroke()}}
function hut(h,i){const c=FUR[i],up=now-(heaveT[h.id]??-9)<.3||S.t<h.br&&S.phase==='play';
 if(h.hp<=0){stamp('ruin',h.x,h.y+10,76,44,()=>{shade(2,6,32,12,.8);for(let j=0;j<8;j++){g.save();g.translate(-22+j*6.2,4+(j%3)*4);g.rotate(j*1.3);box(-9,-3,18,6,1.5,INK);box(-8,-2,16,4,1,j%3?'#8a5a34':'#b8402f');g.restore()}});return}
 stamp('hut'+(h.hp<40?2:h.hp<70?1:0),h.x,h.y,84,72,()=>roofArt(h.hp<40?2:h.hp<70?1:0));if(h.n)shine(h.x,h.y+13,17,'#ffb04a',.55);
 const sc=hot.has(h.id);if(h.n>0)critter(h.x-22,h.y+16,c,up,sc);if(h.n>1)critter(h.x+22,h.y+16,c,up,sc);if(h.n>2)critter(h.x,h.y+19,c,up,sc);
 if(h.n&&h.hp<FULL&&!calm){const k=Math.sin(now*9+h.x);g.save();g.translate(h.x+(h.n>1?32:-32),h.y+6);g.rotate((h.n>1?1:-1)*(.3+k*.5));line(0,8,0,-3,3.6,INK);line(0,8,0,-3,2.2,'#b8702f');box(-6,-9,12,7.4,2,INK);box(-5,-8,10,5.4,1.2,'#d5e0ea');g.restore()}
 line(h.x-15,h.y+32,h.x+15,h.y+32,7,INK);line(h.x-15,h.y+32,h.x-15+30*h.hp/FULL,h.y+32,4,h.hp<40?'#ff5a3c':'#ffc629');line(h.x-14,h.y+31,h.x-14+28*h.hp/FULL,h.y+31,1.1,'#ffffff88')}
function gadget(p,ghost,bad){const x=p.x,y=p.y,T=calm?0:now;
 if(p.k==='magnet'){const c=p.pull?'#3fa8ff':'#ff4a35',off=S.phase==='play'&&S.t<p.cd;if(!p.icon&&!off){const a=g.globalAlpha;for(let i=0;i<3;i++){const u=((T*.7+i/3)%1),q=p.pull?1-u:u;g.globalAlpha=(1-q)*.6;g.strokeStyle=c;g.lineWidth=2.5;g.beginPath();g.arc(x,y,16+q*(MAGR-22),0,TAU);g.stroke()}g.globalAlpha=a;shine(x,y,34,c,.5)}
  stamp('mag'+c,x,y,48,48,()=>{shade(4,12,20,12,.8);const u=()=>{g.beginPath();g.arc(0,-1,11,Math.PI,0);g.lineTo(11,13);g.moveTo(-11,-1);g.lineTo(-11,13);g.stroke()};g.lineCap='butt';g.lineWidth=11.5;g.strokeStyle=INK;u();g.translate(0,3);u();g.lineWidth=8.6;g.strokeStyle=tint(c,-.5);u();g.translate(0,-3);g.strokeStyle=c;u();g.lineWidth=2;g.strokeStyle=tint(c,.65);g.beginPath();g.arc(-.6,-1.6,12.6,Math.PI*1.05,Math.PI*1.7);g.stroke();for(const s of[-1,1]){g.fillStyle=lg(s*11-4,0,s*11+4,0,'#ffffff','#8fa0b0');g.fillRect(s*11-4.3,8,8.6,6);g.fillStyle='#5d6b7a';g.fillRect(s*11-4.3,14,8.6,2.6)}});if(!p.icon)dots(p,25,p.hp,3)}
 if(p.k==='whirl'){shine(x,y,p.icon?26:42,'#35b8e8',.45);stamp('whirl',x,y,64,64,()=>{circ(3,5,28,'#04020a66');circ(0,0,28.5,INK);g.fillStyle=lg(-20,-20,20,20,'#fff','#7f8fa0','#e6eef5');g.beginPath();g.arc(0,0,27,0,TAU);g.fill();circ(0,0,24,INK);g.fillStyle=rg(0,0,2,0,0,23,'#06122e','#0e5a9e','#38c4ee');g.beginPath();g.arc(0,0,23,0,TAU);g.fill()});
  g.save();g.translate(x,y);g.rotate(T*(S.balls.some(b=>b.hold?.id===p.id)?16:3));stamp('spiral',0,0,50,50,()=>{g.lineCap='round';for(let i=0;i<3;i++){g.strokeStyle=i%2?'#e6fbff':'#8fe4f8';g.lineWidth=3;g.beginPath();for(let j=0;j<=16;j++){const u=j/16,a=u*4.2+i*TAU/3;g.lineTo(Math.cos(a)*(5+u*16),Math.sin(a)*(5+u*16))}g.stroke()}});g.restore();
  if(!p.back)arrow(p,37);if(!p.icon)dots(p,p.back?35:37,p.hp,3)}
 if(p.k==='glue'){shine(x,y,24,'#a8f03c',.4);stamp('glue',x,y-2,40,48,()=>{shade(4,12,18,11,.8);circ(0,2,14.4,INK);g.fillStyle=rg(-4,-3,1,0,2,14,'#f4ffc0','#b7e34a','#5d8f14');g.beginPath();g.arc(0,2,13,0,TAU);g.fill();g.save();g.beginPath();g.arc(0,2,13,0,TAU);g.clip();g.fillStyle='#5f9414';g.beginPath();g.moveTo(-14,5);g.quadraticCurveTo(-7,16,-2,6);g.quadraticCurveTo(5,18,14,5);g.lineTo(14,20);g.lineTo(-14,20);g.fill();g.restore();g.globalAlpha=.8;g.fillStyle='#fff';g.beginPath();g.ellipse(-5,-4,4,2.4,-.6,0,TAU);g.fill();g.globalAlpha=1;box(-5.4,-18,10.8,8.6,2,INK);box(-4,-16.6,8,6,1.4,'#b8702f')});if(!p.icon)dots(p,24)}
 if(p.k==='mine'){stamp('mine',x,y,44,44,()=>{shade(4,7,20,16,.85);for(let i=0;i<8;i++){const a=i*TAU/8;line(Math.cos(a)*9,Math.sin(a)*9,Math.cos(a)*16.5,Math.sin(a)*16.5,6,INK);line(Math.cos(a)*9,Math.sin(a)*9,Math.cos(a)*16,Math.sin(a)*16,3,'#8f9fb0')}circ(0,0,13.4,INK);g.fillStyle=rg(-4,-5,1,0,0,13,'#c5d2de','#56636f','#171c22');g.beginPath();g.arc(0,0,12,0,TAU);g.fill();circ(0,0,5.4,INK)});const f=!p.off&&Math.sin(T*6)>0;if(!p.icon)dots(p,24);circ(x,y,4,f?'#ff5a3c':'#7d170f');if(f)shine(x,y,20,'#ff3a20',.9)}
 if(p.k==='trap'){g.save();if(!p.icon){g.translate(x,y);g.scale(1.2,1.2);g.translate(-x,-y)}stamp('trap',x,y,56,56,()=>{circ(2,4,25,'#04020a66');circ(0,0,24.6,INK);g.fillStyle=lg(-18,-18,18,18,'#f0b878','#9a5a28','#5b2c12');g.beginPath();g.arc(0,0,23,0,TAU);g.fill();circ(0,0,19.6,INK);g.fillStyle=rg(0,-4,2,0,0,19,'#3a1650','#0a0410','#000');g.beginPath();g.arc(0,0,18.6,0,TAU);g.fill();g.beginPath();g.arc(0,0,18.6,.35,Math.PI-.35);g.closePath();g.fillStyle=lg(0,6,0,19,'#e8a860','#8a4a1c');g.fill();inked(1.6);for(const d of[-7,1,9])line(d,8,d,17,1.6,'#5b2c12');for(let i=0;i<6;i++){const a=i*TAU/6+.5;circ(Math.cos(a)*21.3,Math.sin(a)*21.3,1.3,'#ffe6b8')}});const o=!p.icon&&S.balls.find(b=>!b.hold),D=o?Math.hypot(o.x-x,o.y-y)||1:1,ex=o?(o.x-x)/D*1.9:0,ey=o?(o.y-y)/D*1.9:0,big=o&&D<LURE*1.6?1.3:1;for(const s of[-1,1]){circ(x+s*6.4,y-4,3.6*big,'#ffc629');circ(x+s*6.4+ex,y-4+ey,1.7*big,'#080403')}g.restore();if(!p.icon)dots(p,33)}
 if(p.k==='portal'){const c=(p.pair||0)&&S.pieces.find(q=>q.pair===p.pair)===p?'#b06cf0':'#ff5ab8';shine(x,y,p.icon?22:38,c,.6);stamp('port'+c,x,y,48,48,()=>{circ(2,4,20,'#04020a66');circ(0,0,20,INK);g.fillStyle=lg(-14,-14,14,14,tint(c,.75),c,tint(c,-.5));g.beginPath();g.arc(0,0,18.4,0,TAU);g.fill();circ(0,0,13.6,INK);g.fillStyle=rg(0,0,1,0,0,13,'#fff',[.25,c],'#1c0f33');g.beginPath();g.arc(0,0,12.6,0,TAU);g.fill()});
  g.save();g.translate(x,y);g.rotate(-T*4);stamp('pspin'+c,0,0,30,30,()=>{for(let i=0;i<3;i++){g.strokeStyle=i%2?'#fff':tint(c,.5);g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.arc(0,0,4+i*3.2,i*2,i*2+2.2);g.stroke()}});g.restore();arrow(p,27);if(!p.icon)dots(p,p.a%360>45&&p.a%360<135?-27:28,p.hp,3)}
 if(p.k==='cracker'){const n=p.hp;stamp('crk'+n,x,y,60,48,()=>{shade(3,12,25,9,.7);line(-20,-10,20,-10,4,INK);line(-20,-10,20,-10,2.2,'#f2b968');for(let i=0;i<6;i++){const X=-17.5+i*7,c=['#ff3a35','#2fa8e0','#ffc629'][i%3];if(i<n){box(X-3.9,-9.4,7.8,22,2.5,INK);g.fillStyle=lg(X-3,0,X+3,0,tint(c,.6),c,tint(c,-.5));g.beginPath();g.roundRect(X-2.7,-8,5.4,19,1.6);g.fill();g.fillStyle='#fff1cf';g.fillRect(X-2.7,-1,5.4,3.2);line(X,-9,X+1.6,-15,1.8,'#fff1cf')}else line(X,-10,X-1,-5,2,'#7d6a55')}});if(!p.icon&&n){const f=Math.sin(T*18)>0,X=x-16+(n-1)*7;circ(X,y-17,f?3.2:2.2,f?'#ffe06b':'#ff7a3c');shine(X,y-17,f?17:11,'#ff9a2a')}}
 if(bad){g.globalAlpha=.55;circ(x,y,RADP[p.k]+5,'#ff1f1f');g.globalAlpha=1}}
const arrow=(p,r)=>{g.save();g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);poly(r+8,0,r-6,-9.5,r-6,9.5);g.fillStyle=INK;g.fill();poly(r+5,0,r-4.4,-6.6,r-4.4,6.6);g.fillStyle='#ffc629';g.fill();g.restore()};
function piece(p,ghost,bad){const G=!p.icon&&!isLine(p)?grow(p):1;if(G>1){g.save();g.translate(p.x,p.y);g.scale(G,G);g.translate(-p.x,-p.y)}piece1(p,ghost,bad);if(G>1)g.restore();
 if(!p.icon&&lv(p)>1){const n=lv(p)-1,y=isLine(p)?p.y-20:p.y-(p.k==='mud'?30:RADP[p.k])*G-9;for(let i=0;i<n;i++){const x=p.x+(i-(n-1)/2)*18;star(x,y,5,11,5,INK);star(x,y,5,8.6,3.9,'#ffc629')}}}
function piece1(p,ghost,bad){g.globalAlpha=ghost&&!p.icon?.8:p.off&&S.phase==='play'?.4:1;
 if(p.k==='mud'){stamp('mud'+(p.hp<3?1:0),p.x,p.y,84,80,()=>{const b=(k,c)=>{g.beginPath();for(let i=0;i<=30;i++){const a=i/30*TAU,r=(MUDR+Math.sin(a*5+1)*3)*k;g.lineTo(Math.cos(a)*r,Math.sin(a)*r*.92)}g.fillStyle=c;g.fill()};b(1.05,INK);b(1,rg(-8,-10,2,0,0,36,'#b8824a','#7d4e28','#4a2a14'));g.globalAlpha=.8;for(const[x,y,r]of[[-10,-6,11],[13,9,6],[-14,15,4],[8,-15,5]]){circ(x,y+1.4,r,'#3a1f0e');circ(x,y,r*.92,'#94643a')}g.fillStyle='#ffe6c0';for(const[x,y,w]of[[-14,-11,5],[11,6.4,2.6],[6,-17,2.4]]){g.beginPath();g.ellipse(x,y,w,w*.45,-.5,0,TAU);g.fill()}g.globalAlpha=1;if(p.hp<3){g.strokeStyle='#3a1f0e';g.lineWidth=1.8;g.beginPath();for(const a of[.4,2,3.7,5.2]){g.moveTo(Math.cos(a)*10,Math.sin(a)*10);g.lineTo(Math.cos(a+.2)*20,Math.sin(a+.2)*20);g.lineTo(Math.cos(a)*30,Math.sin(a)*28)}g.stroke()}});if(!p.icon&&!ghost)dots(p,24);if(bad){g.globalAlpha=.5;circ(p.x,p.y,MUDR,'#ff1f1f')}}
 else if(!isLine(p))gadget(p,ghost,bad);
 else{const l=LEN/2,k=Math.max(0,1-(now-(heaveT[p.id]??-9))/.22),up=S.phase==='play'&&S.t<p.br||k>0,c=9+k*7,a=p.a*Math.PI/180;
  if(!ghost){const nx=-Math.sin(a),ny=Math.cos(a);for(const s of[-1,1])critter(p.x+nx*18+Math.cos(a)*s*14,p.y+ny*18+Math.sin(a)*s*14,FUR[(p.id+(s>0))%4],up,hot.has(p.id))}
  if(!p.icon){const X=Math.cos(a)*l,Y=Math.sin(a)*l;line(p.x-X+4,p.y-Y+9,p.x+X+4,p.y+Y+9,14,'#04020a55')}
  const w=bad?'#e83030':'#e9a35b';g.save();g.translate(p.x,p.y);g.rotate(a);line(-l,6,l,6,11.5,INK);line(-l,-c,l,-c,7.4,INK);line(-l,6.4,l,6.4,8,tint(w,-.5));line(-l,4,l,4,8,w);line(-l,1.8,l,1.8,1.8,tint(w,.65));for(const x of[-20,0,20]){line(x,1,x,7.4,1.6,tint(w,-.45));circ(x+10,4,1.2,tint(w,-.55))}
  g.lineJoin='round';for(const[q,z]of[[INK,5],[bad?'#e83030':'#7f8fa0',3.2],[bad?'#ff9a9a':'#f4f9fd',1.3]]){g.strokeStyle=q;g.lineWidth=z;g.beginPath();for(let i=0;i<=10;i++)g.lineTo(-l+3+i*(2*l-6)/10,i%2?-c+1:-1);g.stroke()}
  line(-l,-c,l,-c,4.8,k?'#fff3a0':'#ff3f7a');line(-l,-c-1.1,l,-c-1.1,1.3,'#ffd0e0');
  for(let i=0;i<(FULL-p.hp)/34;i++)line(-24+i*24,-2,-17+i*24,9,2.6,INK);g.restore()}g.globalAlpha=1}
// Mirror-finish ball: sky above, a dark horizon, warm table light below.
function ballArt(r,rot,k){const z=r/30,sheen=()=>{g.beginPath();g.arc(0,0,29.2,0,TAU);g.fillStyle=rg(-9,-12,4,0,0,30,'#ffffff44',[.5,'#ffffff00'],[.8,'#04020a33'],'#04020a99');g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(-10,-15,7,4.4,-.6,0,TAU);g.fill();g.strokeStyle='#0a0e18';g.lineWidth=1.8;g.stroke};
 if(k<3){stamp('metal'+k,0,0,64,64,()=>{mirror();if(k){g.globalCompositeOperation='multiply';circ(0,0,29,k===1?'#ff9460':'#ffd23a');g.globalCompositeOperation='source-over';circ(-10,-15,3.4,'#fff8e0')}},z);return}
 g.save();g.rotate(rot);stamp('skin'+k,0,0,64,64,()=>{g.beginPath();g.arc(0,0,29.6,0,TAU);g.save();g.clip();
  if(k===3){g.fillStyle=rg(0,0,2,0,0,30,'#d8f4ff','#5ab4f0','#1b3f9a');g.fillRect(-30,-30,60,60);for(const[c,o]of[['#ff7a2a',0],['#fff1cf',.5],['#ff3f7a',1]]){g.strokeStyle=c;g.lineWidth=5.5;g.lineCap='round';g.beginPath();g.moveTo(-26,-8+o*14);g.bezierCurveTo(-8,-26+o*16,8,22-o*4,27,2+o*10);g.stroke()}}
  if(k===4){circ(0,0,30,'#15121c');circ(3,-1,14,'#fff');plain('8',3,0,`400 21px ${FONT}`,'#15121c')}
  if(k===5){circ(0,0,30,'#fff8f0');g.strokeStyle='#ff6a6a';g.lineWidth=1.3;for(let i=0;i<9;i++){const a=i*TAU/9+.3;g.beginPath();g.moveTo(Math.cos(a)*30,Math.sin(a)*30);g.quadraticCurveTo(Math.cos(a+.2)*23,Math.sin(a+.2)*23,Math.cos(a-.05)*18,Math.sin(a-.05)*18);g.stroke()}circ(3,0,14.5,INK);g.fillStyle=rg(3,0,2,3,0,13,'#b8ff7a','#3fae5a','#14603c');g.beginPath();g.arc(3,0,13,0,TAU);g.fill();circ(3,0,6.6,INK);circ(0,-4,2.6,'#fff')}
  if(k===6){g.fillStyle='#2a2038';g.fillRect(-30,-30,60,60);const C=['#ff5ab8','#7fe3ff','#ffe06b','#c6a4ff','#ffffff','#8dff9a'];for(let y=-4;y<=4;y++)for(let x=-5;x<=5;x++){const v=y*6.6,w=Math.sqrt(Math.max(0,900-v*v))/30;box(x*6.4*w-2.6*w,v-2.7,5.4*w,5.4,.8,C[Math.abs(x*5+y*7+x*y)%6])}}
  if(k===9){g.fillStyle=rg(-8,-10,2,0,0,31,'#8b8794','#4a4654','#1d1a26');g.fillRect(-30,-30,60,60);for(const w of[[7,'#14111c'],[4.4,'#5d5868']]){g.strokeStyle=w[1];g.lineWidth=w[0];g.beginPath();g.moveTo(-30,0);g.lineTo(30,0);g.moveTo(0,-30);g.lineTo(0,30);g.stroke()}for(let i=0;i<8;i++){const a=i*TAU/8+.39;circ(Math.cos(a)*22,Math.sin(a)*22,3.4,'#14111c');circ(Math.cos(a)*22-.5,Math.sin(a)*22-.6,2.3,'#b6b0c2')}}
  if(k===7){g.fillStyle=rg(-8,-8,2,0,0,30,'#fbf8ea','#cfcabb','#8d887c');g.fillRect(-30,-30,60,60);for(const[x,y,q]of[[-9,-6,8],[11,-13,5],[9,10,9],[-13,14,5],[22,1,4],[-22,-3,3.5],[0,-23,4]]){circ(x,y,q,'#a39d8e');circ(x+.9,y+1.1,q*.84,'#bdb7a7')}}
  if(k===8){circ(0,0,30,'#f7b7cf');g.fillStyle='#fff6e2';g.beginPath();g.ellipse(0,13,14,11,0,0,TAU);g.fill();for(const s of[-1,1]){circ(s*10,-5,6.4,'#fff');circ(s*9,-4,3.4,INK);circ(s*8,-5.6,1.2,'#fff');line(s*10,11,s*25,8,1.4,INK);line(s*10,14,s*25,16,1.4,INK)}g.fillStyle='#ff5a90';g.beginPath();g.ellipse(0,5,4,2.8,0,0,TAU);g.fill();box(-4.4,14,4.2,7,1,INK);box(.2,14,4.2,7,1,INK);box(-3.6,14,3,6,1,'#fff');box(.8,14,3,6,1,'#fff')}
  g.restore();g.strokeStyle='#0a0e18';g.lineWidth=1.8;g.stroke()},z);g.restore();stamp('sheen',0,0,64,64,sheen,z)}
const mirror=()=>{const R=30;g.fillStyle=rg(-10,-13,2,0,0,R,'#ffffff',[.22,'#eaf4fb'],[.55,'#93a9bd'],[.85,'#38485a'],'#141a24');g.beginPath();g.arc(0,0,R,0,TAU);g.fill();g.save();g.clip();g.globalAlpha=.55;g.beginPath();g.moveTo(-R,4);g.quadraticCurveTo(0,17,R,4);g.lineTo(R,9);g.quadraticCurveTo(0,23,-R,9);g.fillStyle='#0c1426';g.fill();g.globalAlpha=.75;g.beginPath();g.moveTo(-R,10);g.quadraticCurveTo(0,24,R,10);g.lineTo(R,R);g.lineTo(-R,R);g.fillStyle=lg(0,14,0,R,'#ff9a3c','#b8304a');g.fill();g.globalAlpha=1;g.restore();g.fillStyle='#fff';g.beginPath();g.ellipse(-10,-14,7,4.6,-.6,0,TAU);g.fill();circ(-1,-20,1.8,'#fff');g.beginPath();g.arc(0,0,R-.8,0,TAU);g.strokeStyle='#0a0e18';g.lineWidth=1.8;g.stroke()};
function steel(b){const r=b.r,k=S.phase==='play'?Math.max(0,1-(S.t-b.ht)/.14)*.3*b.bz:0;shade(b.x+6,b.y+10,r*1.35,r*1.15,.75);g.save();g.translate(b.x,b.y);if(k){const a=Math.atan2(b.hy,b.hx);g.rotate(a);g.scale(1-k,1+k*.8);g.rotate(-a)}
 if(b.broken){g.rotate(b.rot);const R=r*1.25,m=b.broken;g.beginPath();g.arc(-m*r*.35,0,R,-Math.PI/2,Math.PI/2,m<0);for(const[i,y]of[[.3,.62],[-.22,.3],[.26,-.05],[-.2,-.4],[.2,-.7]])g.lineTo(-m*r*.35+i*r,y*R);g.closePath();g.fillStyle=INK;g.lineWidth=3;g.strokeStyle=INK;g.stroke();g.save();g.clip();g.translate(-m*r*.35,0);ballArt(R,0,b.iron?9:L.skin);g.restore();g.rotate(-b.rot)}
 else{ballArt(r,b.rot||0,b.iron?9:L.skin);if(b.crk){g.rotate(b.rot);g.strokeStyle='#0a0e18';g.lineWidth=1.9;g.lineJoin='round';for(let i=0;i<b.crk;i++){const a=i*2.4+.5,P=(t,o)=>[Math.cos(a+o)*r*t,Math.sin(a+o)*r*t];g.beginPath();g.moveTo(...P(.98,0));g.lineTo(...P(.68,.28));g.lineTo(...P(.5,-.2));g.lineTo(...P(.12,.3));g.moveTo(...P(.68,.28));g.lineTo(...P(.8,.62));g.stroke()}g.rotate(-b.rot)}}
 for(const l of b.limps||[]){const a=b.rot+l.a;limpet(Math.cos(a)*(r+4),Math.sin(a)*(r+4),a+Math.PI/2+(S.t<l.im?Math.sin(S.t*80)*.2:0),.82)}
 if(b.darts?.length)for(const d of b.darts){const a=b.rot+d.a;(d.h?harpoon:dart)(Math.cos(a)*(r+(d.h?-3:1)),Math.sin(a)*(r+(d.h?-3:1)),a+(S.t<d.im?Math.sin(S.t*70)*.35:0),27)}g.restore();if(b.fz>S.t)lit4(b)}
function paintGlass(){box(-3,-TOP,W+6,TOP-5,[20,20,6,6],'#0d0713');g.strokeStyle='#c2301f';g.lineWidth=1.6;g.beginPath();g.roundRect(1.5,-TOP+4.5,W-3,TOP-14,[16,16,4,4]);g.stroke();
 g.save();g.beginPath();g.roundRect(11,-TOP+13,W-22,TOP-25,9);g.clip();g.fillStyle=lg(0,-TOP+13,0,-18,'#1a1f66',[.45,'#6a2a8f'],[.75,'#e8403c'],'#ffb52e');g.fillRect(0,-TOP,W,TOP);for(let i=0;i<30;i++){const a=Math.PI+i*Math.PI/30;g.fillStyle=i%2?'#ffffff12':'#14082222';g.beginPath();g.moveTo(W/2,-14);g.arc(W/2,-14,300,a,a+Math.PI/30);g.fill()}
 g.fillStyle='#14082e';g.beginPath();g.moveTo(0,-14);for(const[x,y]of[[0,-34],[30,-52],[52,-36],[86,-58],[118,-34],[450,-34],[484,-60],[514,-38],[542,-56],[568,-36],[568,-10],[0,-10]])g.lineTo(x,y);g.fill();g.restore();g.strokeStyle='#8696a6';g.lineWidth=2;g.beginPath();g.roundRect(11,-TOP+13,W-22,TOP-25,9);g.stroke();
 const win=(x,y,w,h)=>{box(x-2.6,y-2.6,w+5.2,h+5.2,6,INK);g.strokeStyle='#c9d6e2';g.lineWidth=1.3;g.beginPath();g.roundRect(x-1.8,y-1.8,w+3.6,h+3.6,5);g.stroke();g.fillStyle=lg(0,y,0,y+h,'#080307','#1a0a0a');g.beginPath();g.roundRect(x,y,w,h,4);g.fill()};
 g.translate(M,0);const L='800 13.5px Nunito,sans-serif';for(const[t,x]of[['Ball',4],['Score',101],['Scrap',340]]){g.lineWidth=4;g.strokeStyle=INK;g.lineJoin='round';g.font=L;g.textAlign='left';g.textBaseline='middle';g.strokeText(t,x,-69.5);plain(t,x,-69.5,L,'#fff1cf','left')}
 win(37,-82,46,25);win(145,-82,172,25);win(384,-82,46,25);win(4,-52.5,436,18);g.translate(-M,0)}
function buttons(){for(const[x,y,c]of[[-26,-48,'#2fa8e0'],[470,-48,'#ffc629']])stamp('btn'+c,x,y,42,42,()=>{shade(2,4,20,18,.6);circ(0,0,17,INK);g.fillStyle=lg(-12,-12,12,12,'#fff','#7f8fa0');g.beginPath();g.arc(0,0,15.6,0,TAU);g.fill();circ(0,0,13.4,INK);g.fillStyle=rg(-4,-5,1,0,0,13,tint(c,.7),c,tint(c,-.35));g.beginPath();g.arc(0,0,12.6,0,TAU);g.fill()});}
function backglass(){const p=lit();
 if(p&&!calm)for(let i=0;i<4;i++)shine(70+i*142,-40,90,['#ff7a2a','#ffd75e'][(i+Math.floor(now*9))%2],.55);
 g.translate(M,0);display(38,-69.5,21.6,2,S.round+1);display(149,-69.5,23.4,7,shown,2);display(385,-69.5,21.6,2,Math.min(99,S.scrap));
 let s=21;const m=msg.toUpperCase(),f=z=>`400 ${z}px VT323,"Courier New",monospace`;g.font=f(s);const w=g.measureText(m).width;if(w>428)s*=428/w;const hotm=now<msgT,c=hotm?'#ffe06b':'#ff8a2a';g.globalAlpha=.4;plain(m,222.8,-43,f(s),'#ff4a10');g.globalAlpha=1;plain(m,222,-43,f(s),c);
 // While you build, the top three scores; in play, the multiplier lamps.
 if(S.phase!=='play'){box(1,-32,442,21.5,5,INK);const f='400 20px VT323,"Courier New",monospace';for(let i=0;i<3;i++){const e=plates[i],x=3.5+i*146.2;box(x,-30.3,144,18,3,'#1d0b0b');if(e){plain(i+1+' '+e.i,x+12,-20.8,f,e.me?'#7fe3ff':'#ffd08a','left');plain(num(e.s),x+133,-20.8,f,e.me?'#7fe3ff':'#ff8a2a','right')}else plain('---',x+72,-20.8,f,'#6a3a1a')}}
 else{const q=S.phase==='play'?times(S):0;[1,2,3,4,5,6,8,10].forEach((n,i)=>{const on=q>=n,x=40+i*52;lens(x,-21.5,8.6,n>5?'#ff5a3c':'#ffc629',on);plain('x'+n,x,-21,`800 ${n>9?9.5:11.5}px Nunito,sans-serif`,on?INK:'#fff1cf')});}
 g.save();g.translate(-377,-19);g.fillStyle=INK;g.beginPath();g.moveTo(343,-32);g.lineTo(346,-32);g.lineTo(351,-36);g.lineTo(351,-22);g.lineTo(346,-26);g.lineTo(343,-26);g.fill();if(quiet)line(343,-22,359,-36,2.6,'#ff3a20');else{g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(351,-29,5,-.8,.8);g.stroke()}g.restore();plain('?',470,-47,`400 19px ${FONT}`,INK);
 g.translate(-M,0);
 let i=0;for(let x=26;x<=W-24;x+=21.3)lamp(i++,x,-TOP+6.5);for(let y=-TOP+24;y<=-20;y+=20){lamp(i+(y+TOP)/20|0,4,y);lamp(i+1+(y+TOP)/20|0,W-4,y)}}
function inserts(){LANES.forEach((x,i)=>{const on=S.lit[i]||lit(),k=Math.max(0,1-(now-laneT[i])/.4);const tgt=!S.shot&&S.skill===i&&S.phase!=='lost';if(tgt){const q=calm?.8:.5+.5*Math.sin(now*7);poly(x,LANEY-15,x-11,LANEY-32,x+11,LANEY-32);g.fillStyle=INK;g.fill();poly(x,LANEY-18.5,x-7.6,LANEY-30,x+7.6,LANEY-30);g.fillStyle=tint('#ff4a90',-.5+q*.7);g.fill();shine(x,LANEY-25,24,'#ff4a90',q)}
  lens(x,LANEY,11.4,'#ffb52e',!!on,k);plain('TILT'[i],x,LANEY+1,`400 14px ${FONT}`,on?INK:'#ffe6b0')});
 const h=S.balls.some(b=>b.hold?.k==='hole');if(h)shine(HOLE.x,HOLE.y,56,'#c05aff',.7+.3*Math.sin(now*20));for(let i=0;i<8;i++){const a=i*TAU/8,on=h?(i+Math.floor(now*16))%3===0:(i+Math.floor(calm?0:now*2))%8===0,X=HOLE.x+Math.cos(a)*19.4,Y=HOLE.y+Math.sin(a)*19.4;circ(X,Y,1.9,on?'#ff5a3c':'#5d4a55');if(on)shine(X,Y,9,'#ff5a3c')}
 if(!h){const k=nextDrop(S);g.save();g.translate(HOLE.x,HOLE.y+(calm?0:Math.sin(now*2.4)*1.2));if(k==='ammo')crate(0,0,.56);else if(k==='limpet')limpet(0,-1,0,.68,true);else{g.scale(.62,.62);fuel({x:0,y:0})}g.restore()}
 for(let i=0;i<13;i++){lamp(i,14,102+i*38);lamp(i+2,516,102+i*38)}}
function critter(x,y,c,up,scared){const hop=calm?0:S.phase==='build'?Math.abs(Math.sin(now*3+x))*2.5:0;shade(x+2,y+9,9,4,.6);y-=hop+(up?3:0);stamp('rab'+c+(up?1:0),x,y,30,36,()=>critterBody(c,up));
 const b=S.balls.reduce((m,o)=>!m||Math.hypot(o.x-x,o.y-y)<Math.hypot(m.x-x,m.y-y)?o:m,null),a=b?Math.atan2(b.y-y,b.x-x):Math.PI/2;for(const s of[-1,1]){circ(x+s*3,y-2.5,scared?3:2.5,'#fff');circ(x+s*3+Math.cos(a),y-2.5+Math.sin(a),1.3,INK)}
 if(scared)circ(x,y+3.4,1.7,'#7d170f')}
const dots=(p,y)=>{const m=p.icon?HP[p.k]:Math.min(9,full(p)),w=Math.min(34,m*7),n=Math.max(0,p.hp*m/full(p));box(p.x-w/2-1.6,p.y+y-3.6,w+3.2,7.2,3,INK);for(let j=0;j<m;j++){g.fillStyle=j<n?n/m<.4?'#ff5a3c':'#ffc629':'#4a3a55';g.fillRect(p.x-w/2+j*w/m+.6,p.y+y-2,w/m-1.2,4)}};
const pull=()=>charge===null?0:(t=>t%2<1?t%2:2-t%2)((now-charge)/1.05);
// A plunger dart: (x,y) is the rubber cup, a points along the shaft.
function dart(x,y,a,l=24){g.save();g.translate(x,y);g.rotate(a);line(5,0,l,0,5,'#140a1e');line(5,0,l,0,3.2,'#f2b968');g.fillStyle='#140a1e';g.beginPath();g.arc(0,0,9.5,-Math.PI/2,Math.PI/2);g.fill();g.fillStyle='#ff4d4d';g.beginPath();g.arc(0,0,7.8,-Math.PI/2,Math.PI/2);g.fill();line(0,-7,0,7,3,'#ff8a80');g.restore()}
// A limpet: a ribbed, ridged cone with a scalloped rim. Its tip points along -y before turning.
function limpetArt(face){const x=0,y=0,a=0,z=1;g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);if(face){g.fillStyle='#04191b66';g.beginPath();g.ellipse(2,8,17,6,0,0,TAU);g.fill()}
 g.fillStyle='#f08a5d';g.beginPath();g.ellipse(0,7,13,5,0,0,TAU);g.fill();
 const rim=k=>{const t=k/10;return[-16+32*t,6+Math.sin(t*Math.PI)*5+(k%2?2:-.4)]},tip=[2,-13];
 g.beginPath();g.moveTo(...tip);g.quadraticCurveTo(-8,-7,...rim(0));for(let k=1;k<=10;k++)g.lineTo(...rim(k));g.quadraticCurveTo(10,-6,...tip);g.closePath();g.fillStyle='#d9c39a';g.fill();g.save();g.clip();
 g.fillStyle='#8a6a48';for(let k=0;k<10;k+=2){g.beginPath();g.moveTo(...tip);g.lineTo(...rim(k));g.lineTo(...rim(k+1));g.fill()}
 g.strokeStyle='#fff6dc88';g.lineWidth=1.4;for(const t of[.42,.72]){g.beginPath();g.ellipse(1,-13+t*19,17*t,5.5*t,0,0,Math.PI);g.stroke()}
 g.fillStyle='#140a1e33';g.beginPath();g.moveTo(...tip);g.lineTo(16,14);g.lineTo(5,14);g.fill();g.restore();
 g.strokeStyle='#140a1e';g.lineWidth=1.8;g.lineJoin='round';g.beginPath();g.moveTo(...tip);g.quadraticCurveTo(-8,-7,...rim(0));for(let k=1;k<=10;k++)g.lineTo(...rim(k));g.quadraticCurveTo(10,-6,...tip);g.stroke();circ(2,-12,2.2,'#fff1cf');
 if(face)for(const s of[-1,1]){circ(s*4.5,11,2.7,'#fff');circ(s*4.5,11.5,1.3,'#140a1e')}g.restore()}
function limpet(x,y,a,z=1,face){if(z<=0)return;g.save();g.translate(x,y);g.rotate(a);stamp('limp'+(face?1:0),0,0,44,44,()=>limpetArt(face),z);g.restore()}
const flame=(x,y,h,w,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x,y-h);g.quadraticCurveTo(x+w*1.3,y-h*.2,x+w*.8,y+h*.45);g.quadraticCurveTo(x,y+h*.85,x-w*.8,y+h*.45);g.quadraticCurveTo(x-w*1.2,y,x-w*.35,y-h*.35);g.quadraticCurveTo(x-w*.1,y-h*.5,x,y-h);g.fill()};
function crate(x,y,z=1){stamp('crate',x,y,56,56,()=>{shade(4,12,22,12,.8);box(-18,-18,36,36,4,INK);g.fillStyle=lg(-16,-16,16,16,'#e9b06a','#a8683a','#6e3d1e');g.fillRect(-16,-16,32,32);for(const v of[-16,10.5]){g.fillStyle='#c98a4a';g.fillRect(-16,v,32,5.5);g.fillStyle='#5b2c1266';g.fillRect(-16,v+5,32,1)}line(-13,9,13,-9,6.5,'#5b2c12');line(-13,9,13,-9,4,'#d39a5a');for(const[X,Y]of[[-13,-13],[13,-13],[-13,13],[13,13]])circ(X,Y,1.5,'#3a1a0c');harpoon(-9,7,-.62,23)},z)}
function fuel(o){const p=calm?0:Math.sin(now*7+o.x),y=o.y;shine(o.x,y,42+p*5,'#ff3d1f',.9);g.save();g.translate(o.x,y);g.rotate(calm?0:-now*1.4);for(const[k,c]of[[18.5,'#140a1e'],[16,'#ff3d1f']]){g.fillStyle=c;g.beginPath();for(let i=0;i<20;i++){const a=i*TAU/20,q=i%2?k*.74:k;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();g.fill()}g.restore();circ(o.x,y,10.5,'#140a1e');flame(o.x,y,8+p,5.5,'#ffc629');flame(o.x,y+2,4.5,2.8,'#fff1cf')}
// A rabbit out of its hut: tumbling, dazed or trudging home.
function rabbit(f){const fly=f.s==='fly',z=fly?Math.sin(Math.min(1,f.t/.75)*Math.PI)*30:f.s==='walk'?Math.abs(Math.sin(f.t*9))*4:0;g.globalAlpha=.3;g.fillStyle='#04191b';g.beginPath();g.ellipse(f.x,f.y+9,8,3,0,0,TAU);g.fill();g.globalAlpha=1;g.save();g.translate(f.x,f.y-z);if(fly)g.rotate(f.t*13);g.scale(1.15,1.15);critter(0,0,FUR[f.c],fly,fly);g.restore();
 if(f.s==='daze')for(let i=0;i<3;i++){const a=now*5+i*TAU/3;text('*',f.x+Math.cos(a)*11,f.y-14+Math.sin(a)*4,13,'#ffc629')}}
const aiming=()=>saved&&demoAim;
function turret(){const x=TUR.x,y=TUR.y;if(aiming()){for(let i=2;i<26;i++){const X=x+Math.sin(aimA)*i*24,Y=y-Math.cos(aimA)*i*24;if(X<20||X>TW-20||Y<20)break;circ(X,Y,3.6-i*.07,'#ffc629')}}
 critter(x,y+9,'#7fe3ff',false,false);g.save();g.translate(x,y);g.rotate(aimA);if(ammo(S,gun)>0)(gun==='harp'?harpoon:gun==='fuse'?bomb:dart)(0,gun==='harp'?-34:-29,Math.PI/2,gun==='harp'?32:26);box(-7,-21,14,26,4,'#140a1e');box(-5,-19,10,22,3,dark(S)&&S.phase==='play'?'#6b6b6b':'#ff6a4d');line(-5,-14,5,-14,2,'#ffd0c4');g.restore();circ(x,y+4,6,'#e8e2d4');circ(x,y+4,2.5,'#140a1e')}
function clock(z=1){box(-3*z,-23*z,6*z,6*z,1,INK);box(-6*z,-26*z,12*z,5*z,2*z,INK);circ(0,0,19*z,INK);g.fillStyle=lg(-14*z,-14*z,14*z,14*z,'#fff','#8fb4d8','#e6f4ff');g.beginPath();g.arc(0,0,17.4*z,0,TAU);g.fill();circ(0,0,14*z,'#12325e');for(let i=0;i<12;i++){const a=i*TAU/12;line(Math.cos(a)*11*z,Math.sin(a)*11*z,Math.cos(a)*12.4*z,Math.sin(a)*12.4*z,1.6*z,'#bfe6ff')}const a=slowT>0?-Math.PI/2+(1-slowT/SLOWT)*TAU:-1;line(0,0,Math.cos(a)*9.5*z,Math.sin(a)*9.5*z,2.8*z,'#ffc629');circ(0,0,2.4*z,'#fff')}
// Barbed steel. (x,y) is the point; a runs back along the shaft.
// The lit head of a fuse dart, and the fuse on a ball that has caught.
const spark=(x,y,r)=>{const k=calm?1:.75+Math.random()*.5;shine(x,y,r*5*k,'#ff9a2a');for(let i=0;i<5;i++){const a=i*TAU/5+(calm?0:now*9);line(x,y,x+Math.cos(a)*r*1.5*k,y+Math.sin(a)*r*1.5*k,1.6,i%2?'#ffe06b':'#ff7a1f')}circ(x,y,r*.6,'#fff3b0')};
function bomb(x,y,a,l=24){g.save();g.translate(x,y);g.rotate(a);line(5,0,l,0,5,INK);line(5,0,l,0,3,'#f2b968');circ(0,0,9.5,INK);circ(0,0,8,'#2a2c36');circ(-2.5,-3,2,'#8b93a6');g.restore();spark(x+Math.cos(a)*l,y+Math.sin(a)*l,3.4)}
function lit4(b){const T=b.fz-S.t,r=b.r,u=1-T/FUSE,p=calm?0:Math.max(0,Math.sin(T*TAU*(T<1.5?4:2)));
 g.globalAlpha=.1+.2*u;circ(b.x,b.y,FUSER,'#ff5a1f');g.globalAlpha=.75;g.strokeStyle='#ffc629';g.lineWidth=2.5;g.setLineDash([9,8]);g.beginPath();g.arc(b.x,b.y,FUSER,0,TAU);g.stroke();g.setLineDash([]);g.globalAlpha=1;
 g.fillStyle=rg(b.x-r*.35,b.y-r*.45,1,b.x,b.y,r,'#8b93a6','#2a2c36','#07080c');g.beginPath();g.arc(b.x,b.y,r+.6,0,TAU);g.fill();inked(2);if(p>.1){g.globalAlpha=p*.6*u;circ(b.x,b.y,r,'#ff3a1f');g.globalAlpha=1}
 const n=8+14*(1-u);g.lineCap='round';for(const[c,w]of[[INK,5],['#f2b968',2.6]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(b.x+r*.5,b.y-r*.8);g.quadraticCurveTo(b.x+r*.6,b.y-r-n*.8,b.x+r*.5+n*.8,b.y-r-n*.6);g.stroke()}spark(b.x+r*.5+n*.8,b.y-r-n*.6,3.8);
 text(String(Math.ceil(T)),b.x,b.y+1,r*1.25,'#ffc629')}
function harpoon(x,y,a,l=30){g.save();g.translate(x,y);g.rotate(a);line(2,0,l,0,6,INK);line(2,0,l,0,3.6,'#8fa3b8');line(3,-.9,l,-.9,1.2,'#f4f9fd');for(const s of[-1,1]){line(l-7,0,l,s*6,3.6,INK);line(l-7,0,l,s*6,1.9,'#ff6a4d')}poly(-9,0,6,-8,3,0,6,8);g.fillStyle='#dfe9f2';g.fill();inked(1.8);g.restore()}
function shooter(){const u=pull(),k=u*30,since=S.phase==='play'?S.t:9,y=650+k-(since<.12?10:0),r=ballR(S.round);
 for(const[c,w]of[[INK,4.6],['#8696a6',3],['#f4f9fd',1.1]])for(let i=0;i<9;i++)line(LX-8+(i%2)*16,y+14+i*(42-k)/9,LX-8+((i+1)%2)*16,y+14+(i+1)*(42-k)/9,w,c);
 box(LX-12.4,y+2.6,24.8,11.8,4,INK);g.fillStyle=lg(LX-11,0,LX+11,0,'#ff9a6a','#e8302b','#7d170f');g.beginPath();g.roundRect(LX-11,y+4,22,9,3);g.fill();
 const b=S.phase==='build';for(let i=0;i<14;i++){const on=b&&charge!==null&&u*14>i;lens(LX,595-i*28,4.2,i>10?'#ff4a30':'#ffc629',on)}
 if(b)steel({iron:bossFor(S.round)?.k==='iron',x:LX,y:y+3-Math.min(r,15),r:Math.min(r,15),ht:-9})}
let moved=false;
function draw(){if(artBest!==bestIni+best)paintBack();const s=calm?0:shake,x=shove.x+(Math.random()-.5)*s,y=shove.y+(Math.random()-.5)*s,go=Math.abs(x)+Math.abs(y)>.15;if(go||moved){$('bg').style.transform=go?`translate(${x}px,${y}px)`:'';moved=go}
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cv.width,cv.height);g.translate(ox+(go?x:0),oy+(go?y:0));g.scale(scale,scale);world()}
function rolling(b){if(late(S))shine(b.x,b.y,b.r*(2.6+(calm?0:Math.sin(now*14)*.3)),'#ff3d1f',.9);const t=trails[b.id]||[];t.forEach((q,i)=>{g.globalAlpha=i/t.length*.3;circ(q[0],q[1],b.r*i/t.length,S.balls.length>1?'#ffe39a':'#cfe8ff')});g.globalAlpha=1;
 if(hotBall(S,b)){const v=Math.hypot(b.vx,b.vy)||1,a=Math.atan2(b.vy,b.vx)-Math.PI/2;shine(b.x,b.y,70,'#ff5a1f',.9);g.save();g.translate(b.x,b.y);g.rotate(a);const k=calm?0:Math.sin(now*40)*5;flame(0,-b.r*.4,b.r*2.5+k,b.r*1.15,'#ff3d1f');flame(0,-b.r*.2,b.r*1.8-k,b.r*.8,'#ffc629');g.restore()}steel(b)}
function world(){if(saved)table();if(drag?.q||pick){g.fillStyle='#ffc6291f';g.beginPath();g.moveTo(20,98);g.lineTo(510,98);g.lineTo(510,571);g.lineTo(364,634);g.lineTo(166,634);g.lineTo(20,571);g.fill()}
 if(lit()&&!calm){for(let i=0;i<5;i++)shine([90,350,220,80,360][i],[180,180,320,430,430][i],130,['#ffb52e','#ff4a90','#35b8e8'][(i+Math.floor(now*8))%3],.4)}
 inserts();
 for(const o of S.goo){const u=(S.t-o.b)/5,q=o.r*Math.min(1,u*30+.2)*(1-u*u*.6);g.globalAlpha=Math.max(0,Math.min(1,(1-u)*2)*.85);circ(o.x,o.y,q,'#9fd136');circ(o.x-q*.3,o.y-q*.3,q*.25,'#e9ffab')}g.globalAlpha=1;
 const under=p=>p.k==='mud'||p.k==='trap';S.pieces.filter(under).forEach(p=>piece(p));slings();flippers();turret();shooter();S.pieces.filter(isLine).forEach(p=>piece(p));
 for(const o of S.boosts)fuel(o);
 for(const l of S.limps)limpet(l.x,l.y,l.f*.12+(calm?0:Math.sin(now*2+l.x)*.05),Math.min(1.15,(S.t-l.b)*4+(S.phase==='play'?0:9)),true);
 // Standing things are drawn from the back of the table to the front, so the ball passes behind caps and roofs.
 const up=[];BUMP.forEach((o,i)=>up.push([o.y+2,()=>bumpers(o,i)]));S.huts.forEach((o,i)=>up.push([o.y+4,()=>hut(o,i)]));S.pieces.forEach(p=>{if(!under(p)&&!isLine(p))up.push([p.y,()=>piece(p)])});S.folk.forEach(f=>up.push([f.y+(f.s==='fly'?60:0),()=>rabbit(f)]));S.balls.forEach(b=>up.push([b.hold?999:b.y,()=>rolling(b)]));
 up.sort((a,b)=>a[0]-b[0]);for(const o of up)o[1]();
 for(const d of S.shots)(d.h?harpoon:d.f?bomb:dart)(d.x,d.y,Math.atan2(-d.vy,-d.vx));
 knob=null;if(sel&&S.phase==='build'){const R=RADP[sel.k]*grow(sel)+(isLine(sel)?36:20);g.setLineDash([5,6]);g.strokeStyle='#fff1cf';g.lineWidth=2;g.beginPath();g.arc(sel.x,sel.y,R,0,TAU);g.stroke();g.setLineDash([]);if(aimable(sel)&&!ghost&&!drag?.q){const a=(sel.a-(isLine(sel)?90:0))*Math.PI/180,q=R+24;knob=[sel.x+Math.cos(a)*q,sel.y+Math.sin(a)*q];line(sel.x+Math.cos(a)*(R-4),sel.y+Math.sin(a)*(R-4),...knob,3,'#ffc629');circ(...knob,12,'#140a1e');circ(...knob,9.5,'#ffc629')}
  if(sel.pair){const q=S.pieces.find(p=>p.pair===sel.pair&&p!==sel);if(q){g.setLineDash([3,7]);line(sel.x,sel.y,q.x,q.y,2.5,'#e2b8ff');g.setLineDash([])}}}
 if(now-readyT<2&&!saved){const u=(now-readyT)/2,z=calm?1:1+Math.max(0,.25-u)*3;g.save();g.globalAlpha=Math.min(1,(1-u)*4);g.translate(CX,338);g.scale(z,z);shine(0,0,190,'#35b8e8',.9);g.save();g.translate(0,-52);g.scale(1.5,1.5);clock();g.restore();text('SLOW TIME',0,6,44,'#7fe3ff');text('is ready!',0,44,26,'#fff');g.restore();for(const b of S.balls)if(!b.hold)rolling(b)}
 if(S.phase==='play'){for(const d of danger){const p=byId(d.id);if(!p||S.t<p.br)continue;const ok=d.t<braceFor(S),rest=S.t<p.cd||p.k==='hut'&&!p.n;g.beginPath();g.arc(p.x,p.y,34+d.t*62,0,TAU);g.lineWidth=ok?9.5:6.5;g.strokeStyle='#140a1e99';g.stroke();g.strokeStyle=rest?'#ffffff55':ok?'#ffc629':'#fff';g.lineWidth=ok?6:3.5;g.stroke()}
  for(const p of[...S.huts,...S.pieces])if(p.hp>0&&canBrace(p))shield(p);
  if(lookT&&!saved&&S.balls.length>1){const b=S.balls.find(b=>b.id===lookT.id);if(b&&!b.hold){g.save();g.translate(b.x,b.y);g.rotate(calm?0:now*2);g.lineCap='round';for(const[c,w]of[[INK,6.5],[lookT.shut?'#ff6a4d':'#8ee04e',3.5]]){g.strokeStyle=c;g.lineWidth=w;for(let i=0;i<4;i++){g.beginPath();g.arc(0,0,b.r+8,i*TAU/4+.3,i*TAU/4+1.25);g.stroke()}}g.restore()}}}
 if(drag?.up){const o=drag.up;shine(o.x,o.y,90,'#ffc629',.9);g.strokeStyle='#ffc629';g.lineWidth=4;g.beginPath();g.arc(o.x,o.y,46+(calm?0:Math.sin(now*9)*4),0,TAU);g.stroke();text(lv(o)<LVL?'Boost to level '+(lv(o)+1):'Make it fresh',o.x,Math.max(120,o.y-64),22,'#ffc629')}else if(drag?.q)piece(drag.q,true,!drag.ok);if(ghost)piece(ghost,true,true);
 if(S.phase==='play'&&dark(S)){g.fillStyle='#04090acc';g.globalAlpha=.55;field();g.fill();g.globalAlpha=1;text('TILT',CX,320,64,'#ff6a4d')}
 if(late(S)){field();g.fillStyle='#ff3a10';g.globalAlpha=calm?.12:.1+.06*Math.sin(now*6);g.fill();g.globalAlpha=1}
 if(slowT>0&&S.phase==='play'){field();g.fillStyle='#2a7bff';g.globalAlpha=.16;g.fill();g.strokeStyle='#7fd0ff';g.globalAlpha=.5;g.lineWidth=10;g.stroke();g.globalAlpha=1}
 if(!saved)teach();
 if(!saved)backglass();
 fx=fx.filter(f=>now-f.b<.7);for(const f of fx){const t=now-f.b;g.globalAlpha=1-t/.7;if(f.fly){const u=t/.7,e=u*u*(3-2*u);g.globalAlpha=1;crate(HOLE.x+(TUR.x-HOLE.x)*e+Math.sin(u*Math.PI)*70,HOLE.y+(TUR.y-HOLE.y)*e,1.15-.4*u);continue}if(f.ring){g.strokeStyle=f.c;g.lineWidth=10*(1-t/.7);g.beginPath();g.arc(f.x,f.y,f.ring*Math.min(1,t*4),0,TAU);g.stroke();continue}g.save();g.translate(f.x+f.vx*t,f.y+f.vy*t+240*t*t);g.rotate(f.r+t*9);g.fillStyle=f.c;g.fillRect(-f.s,-f.s/3,f.s*2,f.s*.7);g.restore()}
 words=words.filter(w=>now-w.b<.9);for(const w of words){const t=now-w.b;g.globalAlpha=Math.min(1,(.9-t)*3);text(w.t,w.x,w.y-t*34,20,w.c)}g.globalAlpha=1}

const ring=(e,r,c)=>fx.push({ring:r,x:e.x,y:e.y,b:now,c});
const ON={overtime:()=>{shake=9;shout('Overtime! The ball is boiling and the bonus is off',2.6);tune([392,330,262],150,.2);noise(.5,.5,500)},bossdown:()=>{show(3);knock(2);shout('Boss beaten! +1,000 and 3 scrap',2.6);tune([523,659,784,1047,1319,1568],80,.2)},evict:e=>{say('Eek!',e.x,e.y-44,'#f7b7cf');snd(900,.18,'sine',.2,1500);later(120,()=>snd(1400,.3,'sine',.14,500))},
 home:e=>{say(e.moved?'New home!':'Home!',e.x,e.y-28,'#a8d86e');tune([784,988],70,.12)},bowl:e=>{say('Oof!',e.x,e.y-20,'#f7b7cf');snd(700,.2,'sine',.18,1200)},
 boost:e=>{say('Turbo!',e.x,e.y-26,'#ff8a5c');ring(e,40,'#ff6a4d');snd(160,.35,'sawtooth',.12,480);shout('A turbo! Tap it to shoot it first',2)},
 power:e=>{show(1);shake=9;say('Turbo ball!',e.x,e.y-26,'#ff8a5c');shout('Turbo ball! Mended, fast and fierce',1.8);chips(e.x,e.y,26,'#ff8a3c');ring(e,60,'#ff6a4d');snd(120,.7,'sawtooth',.2,760);noise(.5,.5,700)},
 defused:e=>{say('Fizzled! +'+e.n,e.x,e.y-24,'#a8d86e');chips(e.x,e.y,16,'#ff8a3c');ring(e,36,'#fff1cf');noise(.3,.4,2600);tune([784,1047],70,.18)},
 limpet:e=>{say('Limpet!',e.x,e.y-20,'#f5c89a');ring(e,30,'#f5c89a');snd(260,.16,'sine',.2,520);later(90,()=>snd(200,.12,'sine',.2,340))},
 cling:e=>{say('Shlup!',e.x,e.y-24,'#f5c89a');chips(e.x,e.y,6,'#d9c39a');snd(520,.24,'sine',.3,110);noise(.1,.25,500)},
 chip:e=>{chips(e.x,e.y,4,'#d9c39a');noise(.03,.3,2600)},unstuck:e=>{say('Limpet off!',e.x,e.y-22);chips(e.x,e.y,16,'#d9c39a');noise(.09,.45,1900);snd(700,.1,'triangle',.18,1100)},
 crackle:e=>{say('Bang!',e.x,e.y-24,'#ffc629');for(const c of['#ff4d4d','#ffc629','#7fe3ff'])chips(e.x,e.y,9,c);ring(e,44,'#ffd98a');shake=8;for(let i=0;i<5;i++)later(i*42,()=>noise(.04,.7-i*.1,1200+i*500));snd(150,.16,'square',.2,50)},
 ballcrack:e=>{if(e.n<CRACKS)say('Crack '+e.n+' of '+CRACKS,e.x,e.y+34,'#e6eef1');chips(e.x,e.y,5,'#c9d2d6');noise(.05,.6,3400);snd(1500,.05,'square',.07,700)},
 broke:e=>{show(2.2);say('Broken! +'+e.n,e.x,e.y-26,'#ffc629');shout('Ball broken! The flippers cannot save it',2.2);chips(e.x,e.y,36,'#c9d2d6');ring(e,60,'#fff');shake=18;noise(.25,.9,1600);snd(190,.4,'sawtooth',.24,40);tune([659,880,1175],90)},pew:e=>{ring(e,26,'#ffd98a');snd(620,.12,'square',.14,180);noise(.06,.5,900)},
 thunk:e=>{say('Thwop!',e.x,e.y-26,'#ff8f7d');ring(e,34,'#ff8f7d');snd(240,.2,'sine',.3,90);noise(.05,.5,500);later(60,()=>snd(420,.14,'triangle',.14,300));shake=5},
 dartmiss:e=>{chips(e.x,e.y,5,'#ff4d4d');noise(.04,.25,800)},twang:e=>{snd(190,.32,'sawtooth',.1,150);snd(380,.2,'triangle',.12,300);say('Twang',e.x,e.y-12)},
 pop:e=>{chips(e.x,e.y,6,'#f2b968');snd(300,.07,'sine',.24,900)},
 lit:e=>{ring(e,46,'#ffc629');say('Lit!',e.x,e.y-30,'#ffc629');shout('Four seconds. Get it away from your huts!',1.8);noise(.6,.5,4200);snd(300,.3,'sawtooth',.1,900)},
 kaboom:e=>{say(e.dead?'Blown to bits! +'+num(e.n):'Kaboom! +'+num(e.n),e.x,e.y-34,'#ffc629');chips(e.x,e.y,46,'#ff8a3c');chips(e.x,e.y,20,'#c9d2d6');ring(e,FUSER,'#ffd98a');ring(e,FUSER*.6,'#ff5a1f');shake=26;snd(90,.8,'sawtooth',.36,22);noise(.7,1,220);show(.8)},
 launchharp:e=>{ring(e,34,'#cfe3f5');snd(900,.16,'sawtooth',.12,120);noise(.1,.7,1700);shake=4},
 spear:e=>{say('Harpooned!',e.x,e.y-26,'#cfe3f5');ring(e,44,'#fff');shake=8;noise(.07,.8,2600);snd(1300,.3,'triangle',.2,1250);snd(140,.2,'square',.16,60)},
 blocked:e=>{say('Blocked',e.x,e.y-18);chips(e.x,e.y,6,'#ff4d4d');noise(.05,.4,600);snd(170,.08,'square',.08,90)},
 skill:e=>{show(1.8);say('Skill shot! +'+e.n,LANES[e.i],LANEY+34,'#ffc629');shout('Skill shot! +'+e.n+' and 1 scrap',2);tune([784,988,1175,1568],75)},
 nudge:e=>{shove={x:e.dx*16,y:e.dy?-14:0};noise(.14,.8,140);snd(75,.16,'square',.16,45);if(S.heat>1.9)shout('Careful, one more could tilt it',1)},
 tilted:()=>{shake=14;shout('TILT! Your machines are dark for 5 seconds',2.4);snd(220,.9,'sawtooth',.2,40);noise(.4,.6,200)},
 flipmag:e=>{say(e.pull?'Pull':'Push',e.x,e.y-26,e.pull?'#8fd8ff':'#ff8f7d');snd(e.pull?300:520,.12,'square',.1,e.pull?520:300)},
 snap:e=>{say('Snap!',e.x,e.y-28,'#ffc629');noise(.06,.6,1500);snd(160,.1,'square',.12,60)},turned:e=>{ring(e,34,'#e2b8ff');snd(700,.12,'sine',.12,1000)},rail:e=>{snd(190+Math.random()*40,.05,'sine',Math.min(.14,e.v/3000));noise(.03,Math.min(.2,e.v/1800),2400)},
 bump:e=>{bumpT[e.i]=now;const n=e.n||1;noise(.05,.35,700+n*90);snd(170+n*18,.07,'square',.1,90);if(e.pay||n>2)chime([523,659,784][e.i]*2**(Math.min(12,(n-1)*2)/12),.18);if(e.pay){if(n<3)say('+1',e.x,e.y-34,'#ffc629');chips(e.x,e.y,3,'#ffc629')}if(n>3)shout('Bumper rally x'+n,.9);if(n===6){show(1);say('Rally!',CX,120,'#ff9ac0')}},
 sling:e=>{slingT[e.i]=now;noise(.05,.5,1500);snd(260,.09,'square',.12,520);if(e.pay){say('+1',e.x,e.y-24,'#ffc629');chime(988,.1)}},
 flip:()=>{noise(.05,.5,420);snd(110,.07,'square',.12,200)},
 thwack:e=>{chips(e.x,e.y,5,'#ffc629');noise(.06,.4,1300);snd(230,.09,'square',.1,120)},
 lane:e=>{laneT[e.i]=now;chime(587*2**(e.i/6),.24);shout('Lit the '+['first T','I','L','last T'][e.i]+'. Spell TILT for a bonus')},roll:e=>{laneT[e.i]=now;chime(880,.1)},
 spell:e=>{show(2.4);shout('TILT spelled! +'+e.n+' and 2 scrap',2.2);tune([523,659,784,1047,784,1047,1319],85);LANES.forEach(x=>chips(x,LANEY,8,'#ffc629'))},
 ammo:e=>{fx.push({fly:1,x:e.x,y:e.y,b:now});say('+1 harpoon, +1 fuse',e.x,e.y+46,'#ffc629');shout('Ammo! One more harpoon, one more fuse',2);later(650,()=>{ring({x:TUR.x,y:TUR.y},44,'#ffc629');snd(330,.08,'square',.12,660);later(90,()=>snd(660,.1,'square',.12,990))})},
 hole:()=>{shout('Mystery hole…',1.2);for(let i=0;i<14;i++)later(i*75,()=>{noise(.05,.12+i*.02,300+i*60);snd(150+i*22,.05,'square',.04)})},
 mystery:e=>{show(1);say(e.t,e.x,e.y-28,'#ffc629');shout('Mystery: '+e.t,1.5);tune([784,1047,1319],70)},kick:e=>{chips(e.x,e.y,12,'#ff8a3c');ring(e,46,'#ffd98a');noise(.1,.8,500);snd(90,.14,'square',.24,300);shake=6},
 heave:e=>{heaveT[e.p]=now;say('Heave!',e.x,e.y-26,'#ffc629');if(e.n>2)say('-'+e.n,e.x,e.y-26,'#ff8f7d');chips(e.x,e.y,10,'#fff1cf');shake=5;snd(300,.22,'triangle',.25,900);chime(988,.12)},
 boing:e=>{heaveT[e.p]=now;chips(e.x,e.y,5,'#ff8fa8');snd(180,.28,'triangle',.24,720);snd(720,.18,'sine',.08,360)},
 crack:e=>{say('-'+e.n,e.x,e.y-26,e.t==='hut'?'#ff8f7d':'#fff1cf');chips(e.x,e.y,8,'#e9a35b');shake=Math.min(14,2+e.n*.25);snd(160,.16,'sawtooth',.16,60);noise(.08,.3,1100)},
 smash:e=>{const h=e.t==='hut';say(h?'Hut lost!':'Splinters!',e.x,e.y-26,'#ff8f7d');chips(e.x,e.y,26,'#e9a35b');shake=16;snd(130,.4,'sawtooth',.24,30);noise(.3,.6,500);if(h){shout('A hut is down!');later(150,()=>snd(392,.25,'triangle',.18,330));later(380,()=>snd(330,.4,'triangle',.18,220))}},
 tilt:e=>{say('Shake it loose!',e.x,e.y-26,'#ffc629');shake=12;snd(90,.25,'square',.14,60)},
 squelch:()=>{snd(140,.2,'sine',.24,70);noise(.12,.15,260)},hum:()=>snd(200,.35,'sawtooth',.05,420),
 zap:e=>{say('Zap!',e.x,e.y-26,'#8fd8ff');ring(e,60,'#8fd8ff');snd(900,.2,'sawtooth',.12,120);noise(.12,.3,3000)},
 swirl:e=>{say('Whoosh',e.x,e.y-36,'#c9f4ff');snd(260,.6,'sine',.2,820)},spit:e=>{chips(e.x,e.y,12,'#7fdcf2');snd(700,.14,'triangle',.2,260)},
 warp:e=>{ring(e,34,'#e2b8ff');ring({x:e.u,y:e.w},44,'#e2b8ff');snd(300,.16,'sine',.2,1300);later(110,()=>snd(1300,.2,'sine',.16,500))},
 splat:e=>{say('Splat!',e.x,e.y-26,'#d6ff70');chips(e.x,e.y,22,'#b7e34a');shake=6;snd(220,.3,'sine',.28,50);noise(.2,.4,350)},
 boom:e=>{say('Boom!',e.x,e.y-26,'#ffc629');chips(e.x,e.y,34,'#ff8a3c');ring(e,BLAST,'#ffd98a');shake=18;snd(110,.5,'sawtooth',.3,25);noise(.45,.9,260)},
 split:e=>{show(2.2);shout(e.n>2?e.n+' balls! Points doubled':'Multiball! Points doubled',2);tune([659,784,988,1319],80,.22)},
 shatter:e=>{say('Shattered! +'+e.n,e.x,e.y-20,'#ffc629');chips(e.x,e.y,40,'#c9d2d6');shake=14;show(1.2);[2100,2700,3300,2400].forEach((f,i)=>later(i*45,()=>chime(f,.1)))},
 trapped:e=>{say('Gulp! +'+e.n,e.x,e.y-28,'#ffc629');show(1.4);shout('Swallowed! +'+e.n,1.6);snd(420,.4,'sine',.28,70);later(300,()=>tune([523,784,1047],80))},
 rearm:e=>{ring(e,26,'#ff8a3c');snd(900,.05,'square',.05,1300)},
 skim:e=>{say('Too fast! Tap me',e.x,e.y-28);snd(500,.08,'square',.06)},clack:()=>noise(.03,.4,3200),
 out:e=>{snd(200,.4,'sine',.16,60);if(e.left)shout(e.left+(e.left>1?' balls':' ball')+' to go')},
 drain:()=>{if(slowT>0&&!saved){S.juice=Math.max(S.juice,slowT/SLOWT);slowT=0}trails={};danger=[];hot.clear();const h=S.huts.find(h=>h.hp>0);if(h)say('Hooray!',h.x,h.y-30);show(1);tune([523,659,784],90,.16);refresh();},
 lost:()=>{danger=[];hot.clear();trails={};snd(300,.8,'sawtooth',.14,60);later(1100,finish)}};
function handle(ev){if(!saved&&!L.games)for(const e of ev)if(e.k==='heave')L.taught=(L.taught||0)+1;if(!saved&&ev.length)tally(ev);for(const e of ev)ON[e.k]?.(e);
 if(ev.length){hud();const c=chain(S);if(c>lastChain&&c>1&&S.balls.length){say('Chain x'+c,CX,330,'#ffc629');chime(440*2**(c/6),.24);later(70,()=>chime(660*2**(c/6),.18))}lastChain=S.phase==='play'?c:1}}
function frame(ms){const gap=ms-last;if(started&&gap<200){slow=slow*.98+(gap>24?1:0)*.02;if(slow>.5&&dpr>1.25){maxDpr=dpr-.35;slow=0;size()}}
 const d=Math.min(.05,(ms-last)/1000||0);last=ms;now+=d;shove.x*=Math.exp(-11*d);shove.y*=Math.exp(-11*d);if(saved){demoFrame(d);requestAnimationFrame(frame);return}
 shake=shake>.4?shake*Math.exp(-9*d):0;
 if(Math.abs(S.score-shown)<.5)shown=S.score;else shown+=(S.score-shown)*Math.min(1,d*7);
 if(S.phase==='play'&&S.balls.length&&started){danger=predict(S,1);hot=new Set(danger.map(e=>e.id));const t=Math.min(9,...danger.map(e=>e.t));
  // Time eases off as a hit approaches; less so on later balls.
  for(const b of S.balls)if(b.fz>S.t){const k=Math.ceil((b.fz-S.t)*(b.fz-S.t<1.5?4:1));if(k!==tickK){tickK=k;snd(b.fz-S.t<1.5?1500:1100,.04,'square',.09)}}
  if(slowT>0){const o=slowT;slowT-=d;if(Math.floor(o*2)!==Math.floor(slowT*2))snd(slowT<2?1200:900,.03,'square',.07);if(slowT<=0){slowT=0;shout('Back to full speed!',1);snd(200,.5,'sine',.16,700)}}
  if(easeT>0)easeT-=d;
  const slowly=coach()&&t<.32;acc+=d*(easeT>0?.3:1)*(slowly?.35:1)*(slowT>0?.36:(t<.45?Math.min(.8,.55+S.round*.04):.88)*Math.min(1.25,1+Math.max(0,S.round-3)*.025));const ev=[];while(acc>=DT&&S.phase==='play'){acc-=DT;step(S,ev)}
  for(const b of S.balls){const q=trails[b.id]??=[];q.push([b.x,b.y]);if(q.length>12)q.shift()}
  if(S.phase==='play')hint(slowT>0?'Slow time! '+Math.ceil(slowT)+' seconds':danger.some(e=>S.t<byId(e.id)?.br)?'Shield up!':t<braceFor(S)?coach()?'Tap the hut now!':'Tap it now!':t<9?'Get ready to tap…':S.juice>=1?'Slow time is ready. Press the clock!':S.flips?`The machine has ${S.flips} flip${S.flips>1?'s':''} left`:'Out of flips. Let it drain!');handle(ev)}
 else if(S.phase==='build'&&now>=msgT&&msg.startsWith('Swallowed'))refresh();
 if(S.phase==='play'){$('heat').style.width=(dark(S)?100:S.heat/3*100)+'%';const j=slowT>0?slowT/SLOWT:S.juice,full=S.juice>=1&&!(slowT>0);$('juice').style.height=j*100+'%';$('slow').classList.toggle('full',full);$('slow').classList.toggle('on',slowT>0);$('hl').textContent=slowT>0?Math.ceil(slowT)+' s':full?'Press me!':Math.floor(S.juice*100)+'%';$('dn').textContent=S.darts;$('hn').textContent=S.harps;$('fn').textContent=ammo(S,'fuse');$('fuse').classList.toggle('out',!ammo(S,'fuse'));$('harp').classList.toggle('out',!S.harps);$('dart').classList.toggle('out',!S.darts);if(++lookN%3===0){const z=S.darts&&!dark(S)?aimAt(S):{},w=z.a===undefined?'':z.shut?'Not clear':'Clear';lookT=w?z:null;if(w!==lookW){lookW=w;$('ds').textContent=w||'Wait';$('dart').classList.toggle('shut',w==='Not clear');$('dart').classList.toggle('open',w==='Clear')}}}
 draw();requestAnimationFrame(frame)}

// Input
const SLOWT=6;
const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left-ox)/scale,(e.clientY-r.top-oy)/scale]};
const make=(K,x,y)=>{const k=real(K),p={id:S.nid,k,lvl:K==='maw'?3:1,star:k===S.star?1:0,x,y,a:isLine({k})?(x>CX?340:20):90,back:k==='whirl',pull:false,fresh:1,br:-9,cd:-9,im:-9};p.hp=full(p);p.cost=COST[K];return p};
const match=(k,x,y)=>k==='maw'?null:S.pieces.filter(p=>p.k===k&&Math.hypot(p.x-x,p.y-y)<44&&boostable(S,p)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
const settle=q=>{if(fits(S,q))return true;if(!isLine(q))return false;const a=q.a;for(const n of[0,35,-35,70,-70,90]){q.a=a+n;if(fits(S,q))return true}q.a=a;return false};
function put(q){if(S.mv||S.scrap<q.cost)return;mark(S,'add',q.id);
 if(q.k==='portal'){S.pieces.push(q);let z;for(const[x,y]of[[TW-q.x,q.y],[CX,330],[145,555],[385,555],[CX,560],[72,260],[458,260],[CX,510],[145,290],[385,290]]){const t={...make('portal',x,y),id:S.nid+1};if(Math.hypot(x-q.x,y-q.y)>70&&fits(S,t)){z=t;break}}if(!z){if(S.draft)S.pieces.pop();else undo(S);shout('No room for its twin');return}q.pair=z.pair=S.nid;S.pieces.push(z);S.nid++}else S.pieces.push(q);
 S.scrap-=q.cost;S.nid++;pick=null;sel=aimable(q)||q.k==='magnet'?q:null;msgT=0;noise(.05,.4,800);snd(240,.1,'square',.1,420);chips(q.x,q.y+8,6,'#fff1cf');refresh();if(q.pair)shout('Tap each portal to place and aim it',2)}
function turn(p,a){if(!free(p))return false;const o=p.a;p.a=a;const ok=fits(S,p);p.a=o;if(!ok)return false;moving(p);p.a=a;p.back=false;hud();return true}
// Thumb pads under the table: the finger never covers the piece.
$('move').addEventListener('pointerdown',v=>{if(!sel||drag)return;v.preventDefault();if(!free(sel)){locked();return}$('move').setPointerCapture(v.pointerId);drag={pad:1,pid:v.pointerId,lx:v.clientX,ly:v.clientY,x:sel.x,y:sel.y}});
$('turn').addEventListener('pointerdown',v=>{if(!sel||drag)return;v.preventDefault();if(!free(sel)){locked();return}$('turn').setPointerCapture(v.pointerId);drag={dial:1,pid:v.pointerId,lx:v.clientX,a:sel.a}});
const STEPS={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]};
$('move').onkeydown=v=>{const n=STEPS[v.key];if(!n||!sel||!free(sel))return;v.preventDefault();const q={...sel,x:sel.x+n[0],y:sel.y+n[1]};if(fits(S,q)){moving(sel);sel.x=q.x;sel.y=q.y;refresh()}};
$('turn').onkeydown=v=>{const n=STEPS[v.key];if(!n||!sel)return;v.preventDefault();turn(sel,sel.a+(n[0]||n[1])*1.25)};
$('mode').onclick=()=>{if(!sel)return;if(sel.k==='magnet')sel.pull=!sel.pull;else sel.back=!sel.back;snd(sel.pull||sel.back?300:500,.1,'square',.08);refresh()};
$('sell').onclick=()=>{if(sel)S.draft?bin(sel):same(sel)?takeBack():rise(sel)};$('undo').onclick=takeBack;$('ok').onclick=()=>{sel=null;refresh()};
function tap(x,y){const n=[...S.huts.filter(h=>h.hp>0),...S.pieces.filter(p=>p.k!=='mud')].map(p=>[Math.hypot(p.x-x,p.y-y)-(hot.has(p.id)?22:0),p]).sort((a,b)=>a[0]-b[0])[0];
  if(n&&n[0]<58){const ev=[];if(fire(S,n[1],ev)){if(canBrace(n[1])){snd(420,.16,'triangle',.2,840);snd(1260,.2,'sine',.06)}handle(ev)}else if(dark(S))shout('Tilted! Nobody can do a thing',.7);else if(n[1].k==='hut'&&!n[1].n)shout('Nobody is home to heave!',.9);else if(canBrace(n[1]))shout(S.t<n[1].br?'The shield is already up':'Resting. Wait for the grey ring to fill',1)}}
cv.addEventListener('pointerdown',v=>{const[x,y]=at(v);if(y<-6&&S.phase==='build'&&!drag&&started){tab=S.day?'day':'all';menu('scores');return}
 if(S.phase==='play'){if(!atTurbo(x,y))tap(x,y);return}
 if(S.phase!=='build'||drag)return;
 if(sel&&knob&&Math.hypot(knob[0]-x,knob[1]-y)<28){cv.setPointerCapture(v.pointerId);drag={spin:sel,pid:v.pointerId};return}
 if(pick){const o=match(pick,x,y);if(o){rise(o);return}const q=make(pick,x,y);if(settle(q))put(q);else nope(q);return}
 const p=S.pieces.map(p=>[Math.hypot(p.x-x,p.y-y),p]).sort((a,b)=>a[0]-b[0])[0];
 if(p&&p[0]<42){cv.setPointerCapture(v.pointerId);drag={p:p[1],k:p[1].k,sx:v.clientX,sy:v.clientY,touch:v.pointerType!=='mouse',pid:v.pointerId}}else if(sel){sel=null;refresh()}});
addEventListener('pointermove',v=>{if(!drag||v.pointerId!==drag.pid)return;
 if(drag.pad){drag.x+=(v.clientX-drag.lx)/scale;drag.y+=(v.clientY-drag.ly)/scale;drag.lx=v.clientX;drag.ly=v.clientY;drag.x=Math.max(20,Math.min(TW-20,drag.x));drag.y=Math.max(98,Math.min(628,drag.y));const q={...sel,x:drag.x,y:drag.y};if(fits(S,q)){if(q.x!==sel.x||q.y!==sel.y)moving(sel);sel.x=q.x;sel.y=q.y;ghost=null}else ghost=q;return}
 if(drag.dial){drag.a+=(v.clientX-drag.lx)*.9;drag.lx=v.clientX;$('turn').style.backgroundPositionX=drag.a*1.1+'px';const a=Math.round(drag.a/3)*3;if(a!==sel.a&&turn(sel,a))snd(1500,.015,'square',.03);return}
 if(drag.spin){const[x,y]=at(v),p=drag.spin;turn(p,Math.round((Math.atan2(y-p.y,x-p.x)*180/Math.PI+(isLine(p)?90:0))/3)*3);return}
 if(!drag.q&&Math.hypot(v.clientX-drag.sx,v.clientY-drag.sy)<9)return;
 if(drag.p&&!free(drag.p))return;let[x,y]=at(v);if(drag.touch)y-=84;drag.up=drag.p?null:match(drag.k,x,y);if(drag.up){drag.q={...drag.up};drag.ok=true;drag.y=v.clientY;return}const q=drag.p?{...drag.p,x,y}:make(drag.k,x,y);drag.ok=settle(q);drag.q=q;drag.y=v.clientY});
addEventListener('pointerup',v=>{if(!drag||v.pointerId!==drag.pid)return;const d=drag;drag=null;ghost=null;
 if(d.pad||d.dial||d.spin){refresh();return}
 if(!d.q){if(d.p){sel=d.p;pick=null}else pick=pick===d.k?null:d.k;msgT=0;refresh();return}
 if(d.up){rise(d.up);return}
 if(d.p){if(d.ok){moving(d.p);Object.assign(d.p,{x:d.q.x,y:d.q.y,a:d.q.a});sel=null}refresh();if(!d.ok)nope(d.q);return}
 refresh();if(d.ok)put(d.q);else nope(d.q)});
addEventListener('pointercancel',()=>{drag=null;ghost=null});
// The Launch button is the plunger: hold to pull back, let go to fire.
const shoot=f=>{charge=null;$('go').classList.remove('held');if(S.phase!=='build')return;pick=sel=drag=null;lastChain=1;acc=0;msgT=0;launch(S,f);noise(.12,.7,300);snd(70,.35,'sawtooth',.18,200+f*400);hud();keep();const boss=bossFor(S.round);if(boss){show(1.6);shout(boss.t+'! '+boss.d,2.4);snd(110,.9,'sawtooth',.2,55);later(300,()=>snd(98,.9,'sawtooth',.2,49))}else if(S.last)shout('Last stand! The machine hits '+Math.round(S.last*50)+'% harder',2.2)};
const pullBack=()=>{if(S.phase!=='build'||!started||charge!==null)return;if(S.draft){startOwn();return}charge=now;pick=null;$('go').classList.add('held');msgT=0;hint('Let go to launch. Aim for the pink arrow');snd(120,.25,'sine',.08,90)};
$('go').addEventListener('pointerdown',v=>{if(drag)return;v.preventDefault();$('go').setPointerCapture(v.pointerId);pullBack()});
$('go').addEventListener('pointerup',()=>{if(charge!==null)shoot(pull())});$('go').addEventListener('pointercancel',()=>{charge=null;$('go').classList.remove('held')});
const shoveIt=(x,y)=>{const ev=[];if(nudge(S,x,y,ev))handle(ev)};
for(const[id,x,y]of[['nl',-1,0],['nu',0,-1],['nr',1,0]])$(id).addEventListener('pointerdown',v=>{v.preventDefault();shoveIt(x,y)});
addEventListener('keydown',v=>{if(saved||!$('card').hidden)return;if(v.key==='s')slowGo();if(v.key===' '&&!v.repeat&&S.phase==='build'&&(document.activeElement===document.body||document.activeElement===$('go'))){v.preventDefault();pullBack()}
 const n={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1]}[v.key];if(n&&S.phase==='play'&&!v.repeat){v.preventDefault();shoveIt(...n)}});
addEventListener('keyup',v=>{if(v.key===' '&&charge!==null){v.preventDefault();shoot(pull())}});
// One tap fires, always. The shot aims itself, but picking a clear moment is the player's job: a dart fired at a hut is a dart wasted.
const AMMO={dart:'Out of darts until the next ball',harp:'Out of harpoons until the next ball',fuse:'Out of fuses. The top hole has more'};
const no=t=>{shout(t,1);snd(170,.09,'square',.08,90)};
function loose(id,to){if(drag||S.phase!=='play')return;gun=id;if(!ammo(S,id)){no(AMMO[id]);return}if(dark(S)){no('Tilted! Nobody can do a thing');return}
 const t=to||aimAt(S,id);if(t.a===undefined){no('Wait for the ball');return}
 aimA=t.a;const ev=[];if(shootDart(S,t.a,ev,id)){ring(t,28,t.shut?'#ff6a4d':'#ffc629');handle(ev)}}
for(const id of['dart','harp','fuse'])$(id).addEventListener('pointerdown',v=>{v.preventDefault();loose(id)});
// Tapping a turbo shoots it: a dart if the line is clear, or else a harpoon.
function atTurbo(x,y){const o=S.boosts.find(o=>Math.hypot(o.x-x,o.y-y)<30);if(!o)return false;const t={a:Math.atan2(o.x-TUR.x,TUR.y-o.y),x:o.x,y:o.y};if(S.darts&&clearTo(S,o.x,o.y,20))loose('dart',t);else if(S.harps)loose('harp',t);else loose('dart',{...t,shut:true});return true}
let lookN=0,lookW='',lookT=null;
let tickK=0;
const slowGo=()=>{if(slowT>0)return;if(useSlow(S)){slowT=SLOWT;readyT=-9;count('slow');show(1);shout('Slow time! Six seconds',1.4);snd(900,.9,'sine',.24,160);tune([1047,784,523,392],120,.14)}else if(S.phase==='play')shout(dark(S)?'Tilted! Nobody can do a thing':'Heaves, chains and skill shots charge the clock',1.2)};
$('slow').addEventListener('pointerdown',v=>{v.preventDefault();slowGo()});$('slow').addEventListener('click',v=>{if(v.detail===0)slowGo()});
// Help: each page is a tiny scripted game running on the real rules and the real drawings.
let demoAim=false,rate=1,flag=0,btn=null;
const P=(k,x,y,o)=>{const p={...make(k,x*K,y),id:S.nid++,fresh:0,...o};S.pieces.push(p);return p};
const B=(x,y,vx,vy,r=14)=>{S.phase='play';S.t=1;S.shot=1;S.balls=[ball(S,{x:x*K,y,vx:vx*K,vy,r})]};
const mix=(a,b,t)=>a+(b-a)*(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t)),act=f=>{const ev=[];f(ev);handle(ev)};
const once=(n,f)=>{if(flag<n){flag=n;f()}};
const lead=b=>{let x=b.x,y=b.y;for(let i=0;i<4;i++){const t=Math.hypot(x-TUR.x,y-TUR.y)/DARTV;x=b.x+b.vx*t;y=b.y+b.vy*t+G*t*t/2}return Math.atan2(x-TUR.x,TUR.y-y)};
const tapShot=(t,kind)=>{btn=['Tap',0,t>.6&&t<1?1:0];rate=t<.8?.45:.8;if(t>.8)once(1,()=>{const z=aimAt(S,kind);if(z.a!==undefined){aimA=z.a;ring(z,28,'#ffc629');act(ev=>shootDart(S,z.a,ev,kind))}});if(t>1.6)btn=null};
const PAGES=[
{t:'You want the ball gone',p:'You live on a pinball table, and the flippers belong to the machine. Protect your huts until the ball drains. Every new ball is heavier and faster, and every fifth is a boss.',v:[30,350,380,360],d:4.6,
 on(){B(205,375,8,-120);S.flips=0}},
{t:'One move a ball',p:'You start with a fort. Between balls you get one move: add a piece, boost one, or move one. Or just launch, and save your scrap for something bigger. Changed your mind? Press Undo.',v:[14,170,412,330],d:6,
 on(){},tick(t){if(t<1.4){const x=mix(300,110*K,t/1.2),y=mix(560,300,t/1.2);drag={q:{...make('board',x,y),a:20},ok:true};hands=[[x+6,y+70,1]]}
  else{once(1,()=>{drag=null;sel=P('board',110,300,{a:20});chips(110*K,308,8,'#fff1cf')});if(t<3.2){sel.a=mix(20,55,(t-1.7)/1.2);btn=['Slide to turn',mix(-40,40,(t-1.7)/1.2),1]}else once(2,()=>{sel=null;B(122,205,0,40)})}}},
{t:'Boost what works',p:'Drag a piece onto one of the same kind, or tap it and press Boost. It comes back fresh, bigger and stronger, up to level three. Level three costs double. Gold stars show the level.',v:[60,200,320,300],d:5.4,
 on(){P('magnet',220,350)},tick(t){const m=S.pieces[0],u=t<2.4?t:t-2.2;if(u<1.3&&t<3.6){const x=mix(330,m.x,u/1.1),y=mix(480,m.y,u/1.1);drag={q:{...make('magnet',x,y)},ok:true};if(u>.85)drag.up=m;hands=[[x+6,y+(u>.85?8:50),1]]}else{drag=null}if(t>1.4)once(1,()=>{m.lvl=2;m.hp=full(m);ring(m,60,'#ffc629');chips(m.x,m.y,18,'#ffe06b');say('Level 2!',m.x,m.y-40,'#ffc629')});if(t>3.6)once(2,()=>{m.lvl=3;m.hp=full(m);ring(m,70,'#ffc629');chips(m.x,m.y,24,'#ffe06b');say('Level 3!',m.x,m.y-46,'#ffc629')})}},
{t:'Pull the plunger',p:'Hold the button to pull back, then let go. Your timing sets the power. Land on the letter with the pink arrow for a skill shot.',v:[0,0,478,710],d:5,
 on(){S.skill=1},tick(t){if(t>.6&&t<1.17){if(charge===null)charge=now;btn=['Pull and let go',0,1]}else if(t>=1.17)once(1,()=>{charge=null;launch(S,.54)});else btn=['Pull and let go',0,0]}},
{t:'Brace for impact',p:'A ring closes on whatever the ball will hit next. When it turns yellow, tap that hut or board. A golden shield goes up and throws the ball back. Its rim runs down like a clock. Then a grey ring fills while the rabbits rest. Later, heavy balls hurt a little even through a shield.',v:[50,280,340,270],d:3.6,
 on(){B(160,295,3,0)},tick(){const e=danger[0];if(e&&!flag&&e.t<.42)once(1,()=>brace(S,byId(e.id)));if(flag<1||S.t<1.95){const h=S.huts[1];hands=[[h.x+4,h.y+8,flag?1:0]]}rate=.7}},
{t:'Rabbits do the repairs',p:'Two rabbits live in each hut, mending it and heaving the ball. A hit knocks one loose, and it has to walk home, or to a new home. An empty hut cannot be mended or braced.',v:[60,310,320,260],d:7,
 on(){B(196,330,-14,40);S.flips=0;S.huts[1].hp=80},tick(t){if(t>1.6)once(1,()=>{S.balls=S.balls.map(b=>({...b,x:398,y:550,vx:0,vy:60}))});if(!S.balls.length&&S.folk.length){S.phase='play'}rate=.85}},
{t:'Set things off',p:'Tap your other pieces while the ball rolls. Mines and glue bombs go off once a ball, magnets flip between push and pull, portals reverse, trapdoors snap.',v:[60,170,370,300],d:4,
 on(){P('mine',290,335);B(238,292,12,-70)},tick(t){hands=t<1.1?[[353,336,t>.6?1:0]]:[];if(t>.65)once(1,()=>act(ev=>fire(S,S.pieces[0],ev)));rate=.7}},
{t:'Slow balls are safe balls',p:'Fast, heavy balls do the most damage. Slow one with mud, glue or a dart. A trapdoor draws in any ball that is not flying, and tapping it snaps up a fast one. It eats three times, but big balls fill it sooner.',v:[60,190,320,300],d:4.4,
 on(){P('mud',220,325);P('trap',220,415);B(220,280,0,0)}},
{t:'Crack it open',p:'A pack has six firecrackers, and each pop cracks the ball, and hard knocks spread the cracks. At four it breaks in two. The halves still do damage, but the flippers cannot save them.',v:[60,190,320,330],d:5,
 on(){P('cracker',220,350);B(222,285,0,30);S.balls[0].crk=2},tick(){rate=.75}},
{t:'Watch the top hole',p:'The picture inside shows what the next ball to land there shakes loose. They take turns: ammo, a limpet, a turbo. Ammo is one more harpoon and one more fuse, and what you do not fire stays for the next ball.',v:[60,90,330,340],d:4.6,
 on(){B(220,112,0,20);S.balls[0].hc=-9;S.pay=[0,0,0]},tick(){rate=.8}},
{t:'Limpets are your friends',p:'A limpet clings to the ball and makes it slow, lumpy and low. It is a bit heavier too, so mind your huts until a few knocks crack the shell off.',v:[60,90,330,340],d:6,
 on(){S.drops=1;B(220,112,0,20);S.balls[0].hc=-9;S.pay=[0,0,0]},tick(t){const l=S.limps[0];if(l)once(1,()=>{l.x=300*K;l.y=330;l.b=-9});if(t>2)once(2,()=>{B(292,282,-10,0);S.balls[0].hc=99});rate=.8}},
{t:'Fire a plunger dart',p:'You get two per ball. Tap, and the dart flies at the ball. Huts, bumpers and boards stop it, so watch the button: green means clear. Fire when it is red and you waste the dart. With several balls, it goes for a clear one with the fewest darts in it. A stuck dart makes the ball slow and clumsy.',v:[40,330,380,380],d:5.6,
 on(){B(236,395,-22,-170);S.flips=0},tick(t){tapShot(t,'dart')}},
{t:'Turbos are trouble',p:'A turbo mends the ball, shakes off anything stuck to it, and makes it fast and fierce for six seconds. Tap it to shoot it first, or slow a turbo ball with a dart.',v:[40,240,380,470],d:6.4,
 on(){S.boosts=[{x:300,y:340,b:-9}];S.flips=0;B(140,300,10,-60)},tick(t){if(t<1.5)hands=[[306,350,t>.6&&t<1?1:0]];if(t>.8)once(1,()=>{const a=Math.atan2(300-TUR.x,TUR.y-340);aimA=a;act(ev=>shootDart(S,a,ev))});if(t>2.6)once(2,()=>{B(250,285,-2,30);S.boosts=[{x:300,y:330,b:-9}];S.flips=0});rate=t<1?.45:.8}},
{t:'Harpoons go through anything',p:'You also get two harpoons per ball. They aim themselves too, and nothing blocks them. A hit cracks the ball and stays stuck in it, even through the flippers. Four cracks break it in two.',v:[40,240,380,470],d:5.4,
 on(){gun='harp';B(170,290,20,-60);S.balls[0].crk=1;S.flips=0},tick(t){tapShot(t,'harp')}},
{t:'Light the fuse',p:'You start with one, and the top hole has more. It turns the ball into a lit cannonball. It cracks the ball in two, or destroys one already cracked, but anything inside the circle gets hurt, your huts included. Send it somewhere safe.',v:[40,200,380,440],d:6.4,
 on(){gun='fuse';B(236,395,-16,-190);S.balls[0].crk=2;S.flips=0},tick(t){const b=S.balls[0];tapShot(t,'fuse');if(b?.fz)once(2,()=>{b.fz=S.t+1.7})}},
{t:'Slow down time',p:'Heaves, chains and skill shots charge the clock. When it flashes, press it: the ball slows to a crawl for six seconds, so you can brace, aim and tap in peace.',v:[40,200,380,370],d:5.6,
 on(){B(150,300,40,-150)},tick(t){btn=['Slow time',0,t>.7&&t<1.2?1:0];if(t>1)slowT=Math.max(.1,SLOWT-(t-1)*1.3);rate=t>1?.3:.9}},
{t:'Nudge, but do not tilt',p:'The arrows shove the whole table. Three quick nudges are fine. A fourth tilts it, and everything you built goes dark for five seconds.',v:[14,340,412,370],d:5.6,
 on(){B(262,370,0,20);S.flips=0},tick(t){btn=['Nudge',-70,0];for(const[i,at]of[[1,.45],[2,.75]])if(t>at)once(i,()=>act(ev=>nudge(S,-.35,0,ev)));if(t>.4&&t<1)btn=['Nudge',-70,1];if(t>3)once(3,()=>{S.phase='play';S.balls=[];S.dark=S.t+9;shake=12});rate=.8}},
{t:'Do not stall',p:'You score by getting rid of the ball, not by keeping it. After 26 seconds it boils: every hit gets harder, boards splinter and the bonus drops to x1.',v:[40,200,380,470],d:5,
 on(){P('board',168,430,{a:20});P('board',272,430,{a:340});P('board',74,360,{a:20});P('board',366,360,{a:340});B(200,250,30,0);S.t=OVER-1}},
{t:'Know your pieces',p:'Every piece touched by one ball raises your multiplier, but only three of a kind count. Mix them up.',list:1}];
const LONG={board:['Springboard','The coil side kicks the ball. The plank side blocks it.'],mud:['Mud','Slows the ball. Lasts seven balls.'],magnet:['Magnet','Pushes or pulls. Lasts eight balls.'],whirl:['Whirlpool','Spins the ball and sends it back, or where you aim.'],portal:['Portals','In one, out near the other’s arrow. Five trips.'],glue:['Glue bomb','Bursts into goo that drags the ball down. Four bursts, one a ball.'],cracker:['Firecrackers','Six pops. Each one cracks the ball and kicks it away.'],mine:['Mine','Splits the ball in two. Points double. Three blasts, one a ball.'],trap:['Trapdoor','Draws the ball in and swallows it. Three meals, two traps at most.'],maw:['Giant trapdoor','A huge mouth, but slow balls only. Four meals, and a nap after each.']};
$('list').innerHTML='<div>'+Object.keys(LONG).map(k=>`<div><canvas width="186" height="114" data-i="${k}"></canvas><span><strong>${LONG[k][0]}, ${COST[k]} scrap</strong>${LONG[k][1]}</span></div>`).join('')+'</div>';
$('dots').innerHTML=PAGES.map(()=>'<i></i>').join('');
function scene(){const c=PAGES[demo];S=newGame(77);setPrices(S);S.phase='build';S.flips=3;fx=[];words=[];trails={};danger=[];hot=new Set();drag=sel=charge=ghost=null;slowT=0;gun='dart';demoAim=false;aimA=0;hands=[];btn=null;rate=1;flag=0;demoT=0;acc=0;shake=0;lastChain=1;c.on?.()}
function page(i){demo=Math.max(0,Math.min(PAGES.length-1,i));const c=PAGES[demo];$('bt').textContent=c.t;$('bp').textContent=c.p;$('hc').hidden=!!c.list;$('list').hidden=!c.list;$('bb').disabled=!demo;$('bn').textContent=demo<PAGES.length-1?'Next':forced?'Again':'Play';[...$('dots').children].forEach((e,j)=>e.className=j===demo?'on':'');scene()}
function openHelp(){if(saved)return;if(drag)drag=null;saved={S,slowT,readyT,gun,fx,words,trails,danger,hot,shown,lastChain,sel,quiet,msg,msgT,acc,aimA,party};charge=null;$('go').classList.remove('held');quiet=true;$('book').hidden=false;page(0);$('bn').focus({preventScroll:true})}
function closeHelp(){if(!saved)return;({S,slowT,readyT,gun,fx,words,trails,danger,hot,shown,lastChain,sel,quiet,msg,msgT,acc,aimA,party}=saved);saved=null;setPrices(S);drag=charge=ghost=null;hands=[];btn=null;shake=0;$('book').hidden=true;refresh();if(S.phase==='play'){easeT=1.4;msgT=0;shout('Ready? Here it comes…',1.4)}}
// A cartoon glove; down means it is pressing.
function glove(x,y,down){g.save();g.translate(x,y+(down?0:7));g.rotate(-.35);if(down){g.globalAlpha=.4;circ(0,0,17+(now*30)%12,'#fff');g.globalAlpha=1}for(const[c,e]of[['#140a1e',3],['#fff',0]]){box(-6-e,-3-e,12+e*2,34+e*2,7,c);box(-13-e,22-e,33+e*2,27+e*2,11,c);box(-20-e,24-e,15+e*2,13+e*2,7,c)}box(-11,47,29,9,4,'#e8402b');g.restore()}
function demoFrame(d){const c=PAGES[demo];if(c.list)return;demoT+=d;if(demoT>c.d)scene();hands=[];btn=null;
 if(S.phase==='play'&&S.balls.length){danger=predict(S,1);hot=new Set(danger.map(e=>e.id))}else danger=[];
 c.tick?.(demoT,d);shake*=Math.exp(-9*d);
 if(S.phase==='play'&&!S.balls.length&&S.folk.length){const ev=[];S.t+=d;for(let i=0;i<d/DT;i++)folk(S,ev);handle(ev)}
 if(S.phase==='play'&&S.balls.length){acc+=d*rate;const ev=[];while(acc>=DT&&S.phase==='play'&&S.balls.length){acc-=DT;step(S,ev)}for(const b of S.balls){const q=trails[b.id]??=[];q.push([b.x,b.y]);if(q.length>12)q.shift()}handle(ev)}
 const h=$('hc'),r=h.getBoundingClientRect();if(!r.width)return;if(h.width!==Math.round(r.width*dpr)||h.height!==Math.round(r.height*dpr)){h.width=Math.round(r.width*dpr);h.height=Math.round(r.height*dpr)}
 const G=g,[vx,vy,vw,vh]=[c.v[0]*K,c.v[1],c.v[2]*K,c.v[3]],z=Math.min(r.width/vw,r.height/vh);g=h.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#0d0713';g.fillRect(0,0,r.width,r.height);
 const X=r.width/2-(vx+vw/2)*z+(Math.random()-.5)*shake+shove.x,Y=r.height/2-(vy+vh/2)*z+(Math.random()-.5)*shake;shove.x*=Math.exp(-11*d);g.translate(X,Y);g.scale(z,z);world();for(const q of hands)glove(...q);
 if(btn){g.setTransform(dpr,0,0,dpr,0,0);const x=r.width/2,y=r.height-44;box(x-110,y-25,220,50,14,'#140a1e');box(x-107,y-22,214,44,12,btn[2]?'#ff7f9c':'#ffc629');plain(btn[0],x,y+1,`400 16px ${FONT}`,'#140a1e');glove(x+btn[1],y+8,btn[2])}g=G}
$('help').onclick=openHelp;$('bx').onclick=closeHelp;
// A page cannot lock the phone upright, so lying it on its side pauses the game and shows how to turn it back, with the help pages.
const flat=matchMedia('(orientation:landscape) and (max-height:540px) and (pointer:coarse)');
function turned(){document.body.classList.toggle('land',flat.matches);if(flat.matches){if(!saved){openHelp();forced=true}}else if(forced){forced=false;closeHelp()}}
flat.addEventListener('change',turned);$('bb').onclick=()=>page(demo-1);$('bn').onclick=()=>{if(demo===PAGES.length-1){if(forced)page(0);else closeHelp()}else page(demo+1)};
let swipe=null;$('book').addEventListener('pointerdown',v=>{swipe=[v.clientX,v.clientY]});$('book').addEventListener('pointerup',v=>{if(!swipe)return;const x=v.clientX-swipe[0],y=v.clientY-swipe[1];swipe=null;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.5)page(demo+(x<0?1:-1))});
addEventListener('keydown',v=>{if(!saved)return;if(v.key==='Escape'&&!forced)closeHelp();if(v.key==='ArrowRight')page(demo+1);if(v.key==='ArrowLeft')page(demo-1)});

// ---------- What brings people back: a daily table, missions that earn stars, balls to unlock, and a score board.
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Math.round(n).toLocaleString('en-US'),plural=(n,w)=>n+' '+w+(n===1?'':'s');
const MS=[['bump',60,'Hit bumpers # times'],['skill',1,'Land # skill shot(s)'],['thunk',3,'Stick # darts to the ball'],['rally',8,'Get a bumper rally of #',1],['heave',8,'Heave the ball # times'],['trapped',2,'Swallow # balls with trapdoors'],
 ['broke',1,'Break # ball(s) in half'],['chain',6,'Reach a chain of # pieces',1],['home',5,'See # rabbits home safe'],['daily',1,'Finish # daily table(s)'],['slow',3,'Use slow time # times'],['split',2,'Split the ball # times'],
 ['spell',1,'Spell TILT # time(s)'],['sling',25,'Hit slingshots # times'],['survive',10,'Outlast # balls in one game',1],['cling',2,'Get # limpets on the ball'],['warp',6,'Send the ball through portals # times'],['defused',2,'Smash # turbos'],['score',20000,'Score # in one game',1],['swirl',5,'Swirl the ball # times']];
const COUNTED=new Set(MS.map(m=>m[0])),need=q=>Math.ceil(MS[q.m][1]*(1+q.l*.5)),told=q=>{const n=need(q);return MS[q.m][2].replace('#',num(n)).replace('(s)',n>1?'s':'')};
const SKINS=[['Steel',0],['Copper',3],['Gold',7],['Marble',12],['Eight ball',18],['Eyeball',25],['Disco ball',34],['Moon',44],['Rabbit',55]];
const HOUSE=[['BUN',40000,12],['HOP',25000,10],['EAR',15000,8],['TUX',8000,6],['DOT',3000,4]].map(([i,s,b])=>({i,s,b,house:1}));
const PEEK=0;let peek=0;
const dayNo=(d=new Date())=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)+peek,today=()=>new Date(dayNo()*864e5).toISOString().slice(0,10),twist=()=>({...THEMES[dayNo()%THEMES.length],i:Math.floor(dayNo()/THEMES.length)%2});
let L={rev:0,ini:'AAA',top:[],days:{},stars:0,next:0,miss:[],skin:0,streak:0,last:0,games:0},others=[],shared=false,alone=false,push=()=>{},entry=null,run={stars:0,done:[]},view='',tab='all',plates=[];
try{const o=JSON.parse(localStorage.getItem('tilt-life')||'null');if(o?.miss)L={...L,...o};else{const b=+localStorage.getItem('tilt7-best')||0;if(b)L.top=[{i:'AAA',s:b,b:0}]}}catch{}
const fill=()=>{L.miss=L.miss.filter(q=>!q.done&&MS[q.m]);while(L.miss.length<3){L.miss.push({m:L.next%MS.length,l:Math.floor(L.next/MS.length),p:0});L.next++}};fill();
const KEEP='tilt-game',keep=()=>{if(saved)return;try{if(started&&S.phase!=='lost'&&(S.round||S.pieces.length||S.phase==='play'))localStorage.setItem(KEEP,JSON.stringify(S))}catch{}},forget=()=>{try{localStorage.removeItem(KEEP)}catch{}};
const kept=()=>{try{const o=JSON.parse(localStorage.getItem(KEEP)||'null');if(o?.v<13&&o.score&&o.round){const e={i:L.ini,s:o.score,b:o.round};if(o.day){if(!(L.days[o.day]?.s>=e.s))L.days[o.day]=e}else L.top=[...L.top,e].sort((a,b)=>b.s-a.s).slice(0,10);localStorage.removeItem(KEEP);save()}if(o?.v===13&&o.pieces.some(p=>!(p.k in HP))){o.pieces=o.pieces.filter(p=>p.k in HP);o.mv=o.snap=null}if(o?.v===13)for(const p of o.pieces)p.hp=Math.min(p.hp,full(p));return o?.v===13&&o.phase!=='lost'&&(!o.day||o.day===today())?o:null}catch{return null}};
// Leaving a game for a new one still puts its score on the board.
const bank=()=>{if(S.phase==='lost'||!S.score||!S.round)return;const e={i:L.ini,s:S.score,b:S.round};entry=e;if(S.day){const o=L.days[S.day];if(!o||e.s>o.s)L.days[S.day]=e}else{L.top.push(e);L.top.sort((a,b)=>b.s-a.s);L.top=L.top.slice(0,10)}L.games++;save();push()};
let saveT=0;const save=()=>{L.rev++;try{localStorage.setItem('tilt-life',JSON.stringify(L))}catch{}clearTimeout(saveT);saveT=setTimeout(()=>push(),700)};
const streak=()=>L.last>=dayNo()-1?L.streak:0;
function board(daily){const k=today(),mine=(daily?[L.days[k]].filter(Boolean):L.top).map(e=>({...e,me:1})),rest=others.flatMap(o=>daily?(o.day?.k===k?[o.day]:[]):o.top);return[...mine,...rest,...daily?[]:HOUSE].sort((a,b)=>b.s-a.s).slice(0,10)}
function crown(){const t=board(false)[0];best=t?t.s:0;bestIni=t?t.i:'';plates=board(!!S.day).slice(0,3)}
function count(k,n=1){for(const q of L.miss){const m=MS[q.m];if(m[0]!==k||q.done)continue;q.p=Math.min(need(q),m[3]?Math.max(q.p,n):q.p+n);if(q.p>=need(q)){q.done=1;L.stars++;run.stars++;run.done.push(told(q));later(250,()=>{show(1.8);shout('Mission done! '+told(q),2.4);tune([523,784,1047,1319,1568],80,.2)});save()}}}
let wasFull=false;
function tally(ev){const f=S.juice>=1;if(f&&!wasFull&&S.phase==='play'){readyT=now;show(2);shout('SLOW TIME READY! Press the clock',2.6);tune([523,659,784,1047,784,1047,1319,1568],70,.24);later(560,()=>knock(1))}wasFull=f;for(const e of ev){if(COUNTED.has(e.k))count(e.k);if(e.k==='bump')count('rally',e.n);if(e.k==='drain'){count('survive',S.round);count('score',S.score);save()}}count('chain',S.top)}
// Boards people build. The first version kept a single one in L.own.
const MAXB=8,boards=()=>L.boards??=L.own?.length?[{id:1,n:'My fort',p:L.own,s:0,b:0}]:[],title=t=>String(t||'').replace(/[^\p{L}\p{N} '’!?.&-]/gu,'').trim().slice(0,18);
const any=a=>a[Math.floor(Math.random()*a.length)],newName=()=>any(['Carrot','Clover','Burrow','Thistle','Cabbage','Turnip','Radish','Bramble'])+' '+any(['Corner','Fortress','Alley','Hollow','Hotel','Keep','Palace','Heights']);
let cur=null,editing=null,dare=null,pack=null,sure=false;
function begin(daily,fort=0){const B=fort?.p?fort:null,dr=fort==='draft';if(B&&worth({pieces:B.p})>OWN){editing=B;begin(false,'draft');return}
 bank();forget();slowT=easeT=acc=0;readyT=-9;fill();run={stars:0,done:[]};entry=null;S=daily?newGame(hash(today()),today(),twist().k,twist().i):newGame(Date.now()|0,'','',B||dr?-1:+fort||0);
 if(B){moveIn(S,B.p);S.board={id:B.id||0,n:B.n,p:B.p}}if(B?.aim)S.dare={s:B.aim,by:B.by};if(daily?.aim)S.dare={s:daily.aim,by:daily.by};
 if(dr){S.draft=1;S.edit=editing?.id||0;S.scrap=OWN;moveIn(S,editing?.p);S.scrap-=worth(S);while(S.scrap<0)S.scrap+=worth({pieces:[S.pieces.pop()]})}
 setPrices(S);fx=[];words=[];trails={};shown=0;sel=pick=drag=null;crown();go();if(daily)shout(twist().d,4);else if(dr)shout('Spend '+OWN+' scrap. Press Start when it is ready',3);else if(!B||B.id){L.fort=B?'b'+B.id:fort;save()}}
// ---------- Sharing: a message, and a link that carries the whole board inside it.
const HOME=window.TILT?.link||'https://kevinhegg.github.io/tilt/';
const linkFor=k=>HOME+'#'+(k.d?'d='+k.d:'b='+zip(k.p)+'&n='+encodeURIComponent(k.n).replace(/[!'.]/g,c=>'%'+c.charCodeAt(0).toString(16)))+(k.s?'&s='+k.s:'')+'&i='+L.ini;
const lineFor=k=>k.d?`I scored ${num(k.s)} on today’s Tilt! table, ${k.n}. Can you beat it?`:!k.s?`I built a Tilt! board called ${k.n}. How long can you last on it?`:k.f?`I scored ${num(k.s)} in Tilt! with the ${k.n} fort. Can you beat it?`:`I scored ${num(k.s)} on ${k.mine?'my ':'the '}Tilt! board ${k.n}. Can you beat it?`;
const stage=f=>f==='day'?newGame(1,today(),twist().k,twist().i):f==='dare'?dare.d?stage('day'):moveIn(newGame(1,'','',-1),dare.p):f==='cur'?moveIn(newGame(1,'','',-1),cur.p):f[0]==='b'?moveIn(newGame(1,'','',-1),boards().find(o=>o.id===+f.slice(1))?.p):f==='none'?newGame(1):newGame(1,'','',+f);
function scenery(){table();BUMP.forEach(bumpers);const m=p=>p.k==='mud'||p.k==='trap';S.pieces.filter(m).forEach(p=>piece(p));S.pieces.filter(p=>!m(p)).forEach(p=>piece(p));S.huts.forEach(hut)}
function shot(k){const c=document.createElement('canvas'),G=g,S0=S;c.width=1080;c.height=1350;g=c.getContext('2d');try{
  g.fillStyle=lg(0,0,0,1350,'#5a1a4e','#2a0f3c','#120718');g.fillRect(0,0,1080,1350);const fit=(t,y,s,col)=>{g.font=`400 ${s}px ${FONT}`;const w=g.measureText(t).width;text(t,540,y,w>960?s*960/w:s,col)};
  fit(k.s?num(k.s):k.n,96,k.s?118:92,'#ffc629');fit(k.s?(k.f?k.n+' fort':k.n)+(k.b?', '+plural(k.b,'ball'):''):'Built by '+(L.ini==='AAA'?'a friend':L.ini),200,44,'#fff1cf');
  S=k.d?stage('day'):moveIn(newGame(1,'','',-1),k.p);g.save();g.beginPath();g.roundRect(70,262,940,938,34);g.fillStyle=INK;g.fill();g.beginPath();g.roundRect(80,272,920,918,26);g.clip();g.translate(80,272);const z=920/TW;g.scale(z,z);g.translate(0,-104);scenery();g.restore();
  fit(k.s?'Tilt! Can you beat it?':'Tilt! Can you last?',1250,50,'#ffc629');plain(HOME.replace(/^https:\/\/|\/$/g,''),540,1312,'800 30px Nunito,sans-serif','#f3dcec')}finally{g=G;S=S0}
 return c.toDataURL('image/jpeg',.9)}
const tell=t=>{if($('sst'))$('sst').textContent=t};
const share=k=>{pack=k;back2=view;pack.pic=shot(k);menu('share')};let back2='home';
async function send(){if(!navigator.share){copyLink();return}
 try{await navigator.share({title:'Tilt!',text:lineFor(pack),url:linkFor(pack)});tell('Shared.')}catch(e){if(e.name!=='AbortError')tell('Sharing did not open here. Copy the link instead.')}}
const copyLink=()=>{const t=lineFor(pack)+'\n'+linkFor(pack),bad=()=>{tell('Copy this:');const a=$('sin');a.hidden=false;a.value=t;a.select()};if(!navigator.clipboard?.writeText){bad();return}navigator.clipboard.writeText(t).then(()=>tell('Copied. Paste it anywhere.'),bad)};
// Someone else's link. Nothing in it is trusted: names are cleaned, and the pieces must fit and stay within the budget.
function readLink(hash){const q=new URLSearchParams(hash.replace(/^#/,'')),aim=Math.max(0,Math.min(5e6,Math.floor(+q.get('s'))||0)),i=ini(q.get('i')),by=i==='AAA'?'A friend':i,p=unzip(q.get('b'));
 if(p.length&&moveIn(newGame(1,'','',-1),p).pieces.length)return{p,n:title(q.get('n'))||'Mystery board',aim,by};return q.get('d')===today()?{d:today(),n:twist().t,aim,by}:null}
const ready=()=>{easeT=1.4;shout('Ready? Here it comes…',1.4)};
addEventListener('visibilitychange',()=>{if(document.hidden){drag=null;ghost=null;charge=null;$('go').classList.remove('held')}else if(started&&!saved&&S.phase==='play')ready()});
function go(){$('card').hidden=true;view='';started=true;msgT=0;show(1.2);tune([392,523,659,784],110,.16);refresh()}
function finish(){if(saved)return;started=false;slowT=0;L.games++;count('score',S.score);count('survive',S.round);const e={i:L.ini,s:S.score,b:S.round},k=S.day;entry=e;let first=false;
 if(k){const o=L.days[k];if(!o||e.s>o.s)L.days[k]=e;if(L.last!==dayNo()){L.streak=L.last===dayNo()-1?L.streak+1:1;L.last=dayNo();L.stars++;run.stars++;first=true}count('daily');for(const d of Object.keys(L.days).sort().slice(0,-14))delete L.days[d]}
 else if(e.s>0){L.top.push(e);L.top.sort((a,b)=>b.s-a.s);L.top=L.top.slice(0,10)}
 {const o=S.board?.id&&boards().find(o=>o.id===S.board.id);if(o&&S.score>(o.s||0)){o.s=S.score;o.b=S.round}}
 const at=board(!!k).findIndex(o=>o.me&&o.s===e.s);run.rank=at+1;run.first=first;save();crown();if(at===0){knock(3);show(3.5)}else if(at>0){knock(1);show(2)}forget();menu('over')}
// ---------- Menus
const bar=q=>`<li class="${q.done?'ok':''}"><span>${told(q)}</span><em>${q.done?'Done':num(q.p)+' of '+num(need(q))}</em><i><b style="width:${Math.min(100,q.p/need(q)*100)}%"></b></i></li>`;
const missions=()=>`<h2>Missions<em class="star">${plural(L.stars,'star')}</em></h2><ul class="ms">${L.miss.map(bar).join('')}</ul>`;
const VIEWS={
home(){const t=twist(),d=L.days[today()],busy=S.phase!=='lost'&&(S.round>0||S.pieces.length>0||S.phase==='play'),n=streak();
 return`<h1 class="big">Tilt!</h1>${L.games?'':'<p>You live on a pinball table. The machine wants the ball in play. You want it gone.</p>'}
 ${busy?'<button class="main" data-a="resume">'+(S.draft?'Back to building':'Back to my game')+'</button>':''}<button class="${busy?'alt':'main'}" data-a="play">${busy?'New game':'Play'}</button>
 <button class="day fort" data-a="daily"><canvas width="312" height="300" data-f="day"></canvas><span><b>${t.t}</b>${t.d} ${t.star==='glue'?'Glue scores':NAME[t.star]+'s score'} double.<em>${d?'Your best today: '+num(d.s):'One star for finishing'}${n?', '+n+'-day streak':''}</em></span></button>${PEEK?`<div class="row" style="margin-bottom:10px"><button data-a="peek">Test copy: see the next day</button></div>`:''}${busy&&!S.draft?'<p class="fine">A new game ends this one. Its score is kept.</p>':''}
 ${missions()}<div class="row"><button data-a="scores">Top scores</button><button data-a="balls">Balls</button><button data-a="how">How to play</button></div>`},
fort(){const own=boards().length;return`<h1>Pick your fort</h1><div class="forts">${FORTS.map((f,i)=>`<button class="fort${L.fort===i?' last':''}" data-a="fort${i}"><canvas width="312" height="176" data-f="${i}"></canvas><b>${f.t}</b><span>${f.d}</span></button>`).join('')}<button class="fort${L.fort?.[0]==='b'?' last':''}" data-a="${own?'mine':'fresh'}"><canvas width="312" height="176" data-f="${own?'b'+(boards().find(o=>'b'+o.id===L.fort)||boards().at(-1)).id:'none'}"></canvas><b>${own?'Your boards':'Build your own'}</b><span>${own?plural(own,'board')+' saved. Play, change or share.':'Spend '+OWN+' scrap, save it, share it.'}</span></button></div><div class="row"><button data-a="home">Back</button></div>`},
mine(){return`<h1>Your boards</h1><div class="forts">${boards().map(o=>`<button class="fort${L.fort==='b'+o.id?' last':''}" data-a="open${o.id}"><canvas width="312" height="176" data-f="b${o.id}"></canvas><b>${esc(o.n)}</b><span>${o.s?'Best: '+num(o.s):'Not played yet'}</span></button>`).join('')}</div>${boards().length<MAXB?'<button class="alt" data-a="fresh">Build a new board</button>':'<p class="fine">Eight boards is the most you can keep.</p>'}<div class="row"><button data-a="play">Back</button></div>`},
one(){return`<h1>Your board</h1><canvas class="shot" width="624" height="560" data-f="cur" data-y="112"></canvas><label class="nm">Name<input id="nm" maxlength="18" autocomplete="off" value="${esc(cur.n)}"></label><p class="mid">${cur.s?'Your best: '+num(cur.s)+', '+plural(cur.b,'ball'):'Not played yet'}</p><button class="main" data-a="playOne">Play</button><div class="row"><button data-a="editOne">Change</button><button data-a="shareOne">Share</button><button data-a="dropOne">${sure?'Really delete?':'Delete'}</button></div><div class="row"><button data-a="mine">Back</button></div>`},
share(){return`<h1>Share</h1><img class="shot" id="pic" alt="${esc(lineFor(pack))}" src="${pack.pic}"><button class="main" data-a="send">Share</button><div class="row"><button data-a="copyLink">Copy link</button></div><p class="fine" id="sst" role="status">${pack.d?'Sends your score and a link to today’s table.':'Sends '+(pack.s?'your score and ':'')+'a link that opens this exact board.'}</p><textarea id="sin" hidden readonly rows="3"></textarea><div class="row"><button data-a="unshare">Back</button>${PEEK?'<button data-a="tryLink">Test copy: open the link</button>':''}</div>`},
dare(){return`<h1>${esc(dare.n)}</h1><p class="mid">${dare.aim?esc(dare.by)+' scored '+num(dare.aim)+(dare.d?' on today’s table.':' on this board.')+' Can you beat it?':esc(dare.by)+' built this board. How long can you last?'}</p><canvas class="shot" width="624" height="560" data-f="dare" data-y="112"></canvas><button class="main" data-a="take">Play it</button><div class="row">${dare.d?'':'<button data-a="keepIt">Keep this board</button>'}<button data-a="home">Not now</button></div>`},
over(){const r=run.rank,d=S.day,A=S.dare,o=S.board?.id&&boards().find(o=>o.id===S.board.id);return`<h1>${r===1?'Top score!':r&&!d?'On the board!':'Flattened'}</h1><p class="big">${num(S.score)}</p><p class="mid">${A?.s?(S.score>A.s?'You beat '+esc(A.by)+' by '+num(S.score-A.s)+'! ':esc(A.by)+' is still ahead by '+num(A.s-S.score)+'. '):''}${d?twist().t+'. ':S.board?esc(o?.n||S.board.n)+'. ':''}Outlasted ${plural(S.round,'ball')}. Longest chain: ${S.top}.${run.first?' '+plural(L.streak,'day')+' in a row!':''}</p>
 ${r?`<div class="ini" role="group" aria-label="Your initials"><strong>Number ${r}${d?' today':''}. Your initials:</strong>${[0,1,2].map(i=>`<div><button data-a="up${i}" aria-label="Letter ${i+1}, next"><svg viewBox="0 0 20 12"><path d="M3 10 10 3l7 7"/></svg></button><b id="l${i}">${esc(L.ini[i])}</b><button data-a="dn${i}" aria-label="Letter ${i+1}, previous"><svg viewBox="0 0 20 12"><path d="M3 2l7 7 7-7"/></svg></button></div>`).join('')}</div>`:''}
 ${missions()}${run.stars?`<p class="mid star">${plural(run.stars,'star')} earned this game${next()}</p>`:''}
 <button class="main" data-a="${d?'daily':S.board?'again':'play'}">Play again</button><div class="row">${S.score?'<button data-a="shareOver">Share</button>':''}<button data-a="home">Menu</button><button data-a="scores">Top scores</button></div>`},
scores(){const d=tab==='day',b=board(d);return`<h1>Top scores</h1><div class="row tabs"><button data-a="tabAll" aria-pressed="${!d}">All time</button><button data-a="tabDay" aria-pressed="${d}">Today’s table</button></div>
 ${b.length?`<ol class="tops">${b.map((e,i)=>`<li class="${e.me?'me':''}"><span>${i+1}</span><b>${esc(e.i)}</b><span>${e.house?'house':e.b?plural(e.b,'ball'):''}</span><strong>${num(e.s)}</strong></li>`).join('')}</ol>`:`<p>No scores yet today. ${twist().t}: be the first.</p>`}
 <p class="fine">${shared&&!alone?'Everyone who plays here shares this board.':shared?'You can see everyone’s scores. Yours stay on this device until the board can be reached.':'Scores are saved on this device.'}</p><button class="main" data-a="back">${from?'Back':'Back to my game'}</button>${from?'':'<div class="row"><button data-a="home">Menu</button><button data-a="how">How to play</button></div>'}`},
balls(){return`<h1>Balls</h1><p>Missions and daily tables earn stars. You have ${plural(L.stars,'star')}.</p><div class="balls">${SKINS.map(([n,c],i)=>`<button data-a="ball${i}" aria-pressed="${L.skin===i}" ${L.stars<c?'disabled':''}><canvas width="120" height="120" data-b="${i}"></canvas><span>${n}</span><em>${L.stars<c?plural(c,'star'):L.skin===i?'In play':'Use'}</em></button>`).join('')}</div><button class="main" data-a="back">Back</button>`}};
const next=()=>{const s=SKINS.find(s=>s[1]>L.stars);if(!s)return'';const n=s[0].toLowerCase();return`. ${s[1]-L.stars} more for the ${/ball$/.test(n)?n:n+' ball'}`};
let from='home';
// A small picture of a starting table.
function preview(c){const G=g,K0=S,f=c.dataset.f;S=stage(f);g=c.getContext('2d');const z=c.width/TW;g.scale(z,z);g.translate(0,-(c.dataset.y||(f==='day'?118:262)));scenery();S=K0;g=G}
function menu(v){if(v==='scores'||v==='balls'){if(view&&view!=='scores'&&view!=='balls')from=view;else if(!view)from=''}view=v;if(v==='home')fill();$('cd').innerHTML=VIEWS[v]();$('card').hidden=false;$('card').scrollTop=0;for(const c of $('cd').querySelectorAll('[data-f]'))preview(c);
 if(v==='balls')for(const c of $('cd').querySelectorAll('canvas')){const G=g;g=c.getContext('2d');g.translate(60,58);g.scale(1.7,1.7);const k=+c.dataset.b;shade(3,24,27,8,.6);ballArt(30,k===3?.4:0,k);if(L.stars<SKINS[k][1]){g.globalAlpha=.6;circ(0,0,31,INK);g.globalAlpha=1}g=G}}
const AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const ACT={peek:()=>{peek=(peek+1)%16;menu('home')},play:()=>menu('fort'),fort0:()=>begin(false,0),fort1:()=>begin(false,1),fort2:()=>begin(false,2),fort3:()=>begin(false,3),fort4:()=>begin(false,4),fresh:()=>{editing=null;begin(false,'draft')},mine:()=>{sure=false;menu(boards().length?'mine':'fort')},playOne:()=>begin(false,cur),editOne:()=>{editing=cur;begin(false,'draft')},
 dropOne:()=>{if(!sure){sure=true;menu('one');return}sure=false;L.boards=boards().filter(o=>o!==cur);if(L.fort==='b'+cur.id)L.fort=0;save();ACT.mine()},shareOne:()=>share({n:cur.n,p:cur.p,s:cur.s,b:cur.b,mine:1}),
 shareOver:()=>{const o=S.board?.id&&boards().find(o=>o.id===S.board.id),F=FORTS[S.fort];if(!F&&!S.day&&!S.board)S.board={id:0,n:'My fort',p:boards()[0]?.p||[]};share(S.day?{d:S.day,n:twist().t,s:S.score,b:S.round}:S.board?{n:o?.n||S.board.n,p:S.board.p,s:S.score,b:S.round,mine:!!S.board.id}:{f:1,n:F.t,p:packUp(newGame(1,'','',S.fort)),s:S.score,b:S.round})},
 again:()=>begin(false,{...S.board,...(S.dare?{aim:S.dare.s,by:S.dare.by}:{})}),send,copyLink,unshare:()=>menu(back2),tryLink:()=>{dare=readLink(linkFor(pack).split('#')[1]);menu(dare?'dare':'home')},
 take:()=>begin(dare.d?dare:false,dare.d?0:dare),keepIt:()=>{const b=boards();if(b.length>=MAXB){ACT.mine();return}b.push(cur={id:Math.max(0,...b.map(o=>o.id))+1,n:dare.n,p:dare.p,s:0,b:0});save();menu('one')},daily:()=>begin(true),resume:()=>{go();if(S.phase==='play')ready()},home:()=>menu('home'),scores:()=>{tab=view==='over'&&S.day?'day':'all';menu('scores')},balls:()=>menu('balls'),how:openHelp,back:()=>from?menu(from):go(),tabAll:()=>{tab='all';menu('scores')},tabDay:()=>{tab='day';menu('scores')}};
$('card').addEventListener('click',v=>{const b=v.target.closest('[data-a]');if(!b||b.disabled)return;wake();const a=b.dataset.a;if(ACT[a]){snd(520,.06,'square',.06);ACT[a]();return}
 if(a.startsWith('open')){cur=boards().find(o=>o.id===+a.slice(4));sure=false;menu(cur?'one':'mine');return}
 if(a.startsWith('ball')){L.skin=+a.slice(4);save();chime(784);menu('balls');return}
 const i=+a[2],d=a[0]==='u'?1:-1,s=[...L.ini];s[i]=AZ[(AZ.indexOf(s[i])+d+AZ.length)%AZ.length];L.ini=s.join('');if(entry)entry.i=L.ini;$('l'+i).textContent=s[i];snd(700+d*80,.04,'square',.06);crown();save()});
$('card').addEventListener('input',v=>{if(v.target.id==='nm'&&cur){cur.n=title(v.target.value)||'My board';save()}});
$('card').addEventListener('keydown',v=>{if(v.target.id==='nm'&&v.key==='Enter')v.target.blur()});
// A pinch or double tap must never zoom the table. iPhones ignore the page's zoom limit, so pinches are refused here, and if one gets through the page snaps back.
for(const t of['gesturestart','gesturechange','gestureend'])document.addEventListener(t,v=>v.preventDefault(),{passive:false});
for(const t of['touchstart','touchmove'])document.addEventListener(t,v=>{if(v.touches.length>1&&v.cancelable&&(t==='touchmove'||!v.target.closest?.('button,.pad')))v.preventDefault()},{passive:false});
document.addEventListener('dblclick',v=>v.preventDefault());
let zoomT=0;const view1=document.querySelector('meta[name=viewport]'),VP='width=device-width,initial-scale=1,maximum-scale=1';
const unzoom=()=>{if(!((window.visualViewport?.scale||1)>1.01))return;view1.content=VP+',minimum-scale=1,user-scalable=no';setTimeout(()=>{view1.content=VP;scrollTo(0,0)},60)};
window.visualViewport?.addEventListener('resize',()=>{clearTimeout(zoomT);zoomT=setTimeout(unzoom,250)});
// ---------- Shared scores and your own progress on every device, where the page is allowed to keep them.
const ini=t=>(String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,'')+'AAA').slice(0,3),clean=e=>({i:ini(e?.i),s:Math.max(0,Math.min(1e8,Number(e?.s)||0)),b:Math.max(0,Math.min(999,Number(e?.b)||0))});
// The public board (GitHub Pages): two database functions, one to read both boards and one to post a game.
// Three-letter words that become BUN on the public board, encoded so they are not on show here.
const BAD=RegExp('^('+atob('QVNTfEE1NXxDVU18Q05UfENPS3xESUt8RElDfEZBR3xGQVB8RlVDfEZVS3xGVVF8R0FZfEpBUHxKRVd8S0tLfEtJS3xOQVp8TklHfE4xR3xQSVN8U0VYfFNIVHxTTFR8VElUfFdPUHxXVEY=')+')$');
async function webBoard(){const T=window.TILT;let me;try{me=localStorage.getItem('tilt-player');if(!me){me=crypto.randomUUID();localStorage.setItem('tilt-player',me)}}catch{me=crypto.randomUUID()}
 const call=async(fn,body)=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),9000);try{const q=await fetch(T.url+'/rest/v1/rpc/'+fn,{method:'POST',signal:a.signal,headers:{apikey:T.key,'content-type':'application/json'},body:JSON.stringify(body)});if(!q.ok)throw Error(q.status);return await q.json()}finally{clearTimeout(t)}};
 const load=async()=>{const k=today(),o=await call('tilt_board',{p_player:me,p_day:k});others=[...(o.top||[]).filter(e=>!e.me).map(e=>({top:[clean(e)]})),...(o.day||[]).filter(e=>!e.me).map(e=>({top:[],day:{...clean(e),k}}))];shared=true;crown();if(view==='scores')menu('scores')};
 let sent='';push=async()=>{const e=entry;if(!e||e.s<1)return;e.id??=crypto.randomUUID();const now=e.id+e.i;if(sent===now)return;sent=now;try{await call('tilt_post',{p_id:e.id,p_player:me,p_ini:BAD.test(e.i)?'BUN':e.i,p_score:e.s,p_balls:e.b,p_day:S.day||null});alone=false;await load()}catch{sent='';alone=true}};
 await load();setInterval(()=>{if(view==='scores'&&!document.hidden)load().catch(()=>{})},60000)}
async function cloud(){if(window.TILT?.url)return webBoard();const c=window.claude;if(!c?.use)return;const[db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db)return;const id=user?await user.id():null;
 db.collection('scores').limit(500).onSnapshot(s=>{others=s.docs.filter(d=>d.id!==id).map(d=>{const v=d.data()||{};return{top:(Array.isArray(v.top)?v.top:[]).slice(0,5).map(clean).filter(e=>e.s),day:v.day?.k?{...clean(v.day),k:String(v.day.k)}:null}});shared=true;crown();if(view==='scores')menu('scores')},()=>{});
 if(!id)return;const mine=db.doc('data/users/'+id+'/progress');let busy=false,again=false,priv=true;
 try{const s=await mine.get(),o=s.exists?s.data():null;if(o?.miss){const tops=[...L.top,...(o.top||[]).map(e=>({...e}))],all=[];for(const e of tops.sort((a,b)=>b.s-a.s))if(!all.some(q=>q.s===e.s&&q.b===e.b))all.push(e);const days={...o.days};for(const k in L.days)if(!days[k]||L.days[k].s>days[k].s)days[k]=L.days[k];
   const newer=o.rev>L.rev?JSON.parse(JSON.stringify(o)):L;L={...newer,rev:Math.max(o.rev,L.rev),stars:Math.max(o.stars||0,L.stars),top:all.slice(0,10),days:JSON.parse(JSON.stringify(days))};fill();crown();if(view)menu(view)}}catch{priv=false}
 push=async()=>{if(busy){again=true;return}busy=true;const plain=JSON.parse(JSON.stringify(L)),k=Object.keys(L.days).sort().pop();if(priv)await mine.set(plain).catch(()=>{});
  if(L.games)await db.doc('scores/'+id).set({top:L.top.slice(0,5).map(e=>({i:e.i,s:e.s,b:e.b})),day:k?{k,i:L.days[k].i,s:L.days[k].s,b:L.days[k].b}:null}).then(()=>{alone=false},()=>{alone=true});busy=false;if(again){again=false;push()}};if(L.games)push()}
const mute=()=>{$('mute').setAttribute('aria-label',quiet?'Turn sound on':'Turn sound off')};mute();
$('mute').onclick=()=>{quiet=!quiet;try{localStorage.setItem('tilt-quiet',quiet?1:0)}catch{}mute();if(!quiet)chime(784)};
// The tray buttons use the same drawings as the table.
function icons(){const G=g;for(const c of document.querySelectorAll('[data-k] canvas,[data-i]')){const k=c.dataset.i||c.parentNode.dataset.k,z=c.width/138;g=c.getContext('2d');g.setTransform(z,0,0,z,c.width/2,c.height/2);if(!k)continue;g.clearRect(-200,-200,400,400);const s={board:1.25,mud:1.05,whirl:1.15,portal:1.7,trap:1.35,cracker:1.7,maw:1.85}[k]||2.1;g.scale(s,s);piece({k:real(k),id:0,x:0,y:k==='portal'?-3:0,a:k==='board'?-12:90,back:true,hp:HP[k],icon:1},true)}g=$('slow').querySelector('canvas').getContext('2d');g.setTransform(3,0,0,3,78,84);clock();g=G}
// Keep a game in progress when the page reloads for a new version.
const hr=window.claude?.hot;hr?.snapshot?.(()=>({S:saved?saved.S:S,started}));
const boot=d=>{const o=kept();if(d?.S?.v===13){S=d.S;setPrices(S);shown=S.score;if(d.started&&S.phase!=='lost'){started=true;$('card').hidden=true}}else if(o){S=o;setPrices(S);shown=S.score}if(location.hash.length>3){dare=readLink(location.hash);try{history.replaceState(null,'',location.pathname+location.search)}catch{}}if(!$('card').hidden||dare){started=false;menu(dare?'dare':'home')}addEventListener('hashchange',()=>{if(location.hash.length>3)location.reload()});crown();cloud().catch(()=>{});size();const ro=new ResizeObserver(size);ro.observe($('main'));icons();refresh();document.fonts?.ready.then(()=>{size()});requestAnimationFrame(frame);turned()};
hr?.ready?hr.ready(boot):boot(hr?.data);
window.__tilt=()=>S;window.__help=openHelp;window.__demo=(i,t)=>{page(i);for(let k=0;k<t*60;k++){now+=1/60;demoFrame(1/60)}};window.__pull=pull;window.__draw=()=>{draw();g.getImageData(0,0,1,1)};
}
