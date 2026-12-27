// Pure game rules: no drawing, no Math.random, so the same seed and taps always replay the same.
const W=568,H=710,TW=530,CX=265,LX=536,DT=1/120,FULL=100;
const COST={board:4,mud:2,magnet:5,whirl:6,portal:7,glue:4,mine:5,cracker:4,trap:8,maw:15};
// Uses: boards wear by impact; mud and magnets last balls; whirlpools and portals last trips; traps last meals.
// Glue bombs and mines go off once a ball and re-arm for the next one (off marks one that is spent).
const HP={board:100,mud:7,magnet:8,whirl:9,portal:5,glue:4,mine:3,cracker:6,trap:3,maw:4},WEAR=0.45,LVL=3;
// Boosting a piece makes it fresh, bigger and stronger, up to level 3. A giant trap is a trap that starts at the top.
const lv=p=>p.lvl||1,grow=p=>1+.16*(lv(p)-1),full=p=>p.k==='board'||p.k==='trap'?HP[p.k]+(p.k==='trap'&&lv(p)>2?1:0):Math.round(HP[p.k]*(1+.5*(lv(p)-1))*(p.star&&p.k!=='trap'?1.5:1));
const LEN=70,RADP={board:9,mud:0,magnet:14,whirl:26,portal:19,glue:13,mine:13,cracker:15,trap:26,maw:34,hut:23};
const MUDR=34,MAGR=118,MAGF=2300,BLAST=85,TRAPV=390,TRAPR=30,LURE=66,BRACE=.75,REST=.75,DOME=40;
const SLING=[[14,530,118,612],[516,530,412,612]],SPAY=0,BUMP=[{x:160,y:160,r:26},{x:370,y:160,r:26},{x:CX,y:236,r:26}],PAY=1;
const HOLE={x:CX,y:144,r:17},LANES=[175,235,295,355],LANEY=78;
const RAILS=[[14,0,14,574],[516,0,516,574],[14,14,516,14],[14,84,84,14],[516,84,446,14],[14,574,168,642],[516,574,362,642]];
let G=300;
// Starter forts for a regular game. Each line: piece, x, y, angle (or the far end of a portal).
const FORTS=[
 {k:'bouncy',t:'Bouncy',d:'Springboards guard every hut.',f:[['board',89,360,340],['board',441,360,20],['board',202,430,340],['board',328,430,20],['whirl',265,335],['mud',265,520]]},
 {k:'sticky',t:'Sticky',d:'Slow it down, then swallow it.',f:[['mud',265,325],['mud',118,300],['mud',412,300],['glue',178,375],['glue',352,375],['magnet',265,410],['board',202,430,340],['board',328,430,20],['trap',265,560]]},
 {k:'boom',t:'Explosive',d:'Crack it before it cracks you.',f:[['mine',185,345],['mine',345,345],['mud',265,330],['cracker',84,300],['cracker',446,300],['board',202,430,340],['board',328,430,20]]},
 {k:'pull',t:'Magnetic',d:'Bend it away from home.',f:[['magnet',118,330],['magnet',412,330],['mud',265,330],['trap',265,560],['board',202,430,340],['board',328,430,20]]},
 {k:'twist',t:'Twisty',d:'Send it back where it came from.',f:[['whirl',150,340],['whirl',380,340],['portal',265,330,90,72,260,0],['board',202,430,340],['board',328,430,20]]}];
// Your own fort: spend OWN scrap before the first ball. It is kept as a plain list and moved in again next time.
const OWN=38,packUp=S=>S.pieces.map(({k,x,y,a,lvl,pair,pull,back})=>({k,x,y,a,lvl,pair,pull,back}));
const NUDGE=[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]];
// A board as a short code for a link: eleven characters a piece. Reading one never trusts it: moveIn and OWN still decide.
const KINDS=['board','mud','magnet','whirl','portal','glue','mine','cracker','trap'];
const zip=list=>{const t={};let n=0;return list.map(p=>{const v=(p.lvl||1)-1|(p.pull?4:0)|(p.back?8:0),z=p.pair?t[p.pair]??=++n:0,c=(v,l)=>Math.max(0,Math.round(v)).toString(36).padStart(l,'0').slice(-l);return KINDS.indexOf(p.k)+c(p.x*10,3)+c(p.y*10,3)+c((((p.a||0)%360)+360)%360*2,2)+c(v,1)+c(z,1)}).join('')};
function unzip(code){const out=[];if(!/^([0-8][0-9a-z]{10}){1,40}$/.test(code||''))return out;for(let i=0;i<code.length;i+=11){const n=(a,b)=>parseInt(code.slice(i+a,i+b),36),v=n(9,10),k=KINDS[+code[i]];out.push({k,x:n(1,4)/10,y:n(4,7)/10,a:n(7,9)/2%360,lvl:k==='trap'&&(v&3)===2?3:1,pull:!!(v&4),back:!!(v&8),...(n(10,11)?{pair:'z'+n(10,11)}:{})})}return fair(out)?out:[]}
function moveIn(S,list){const twin={};for(const o of list||[]){const p={...o,id:S.nid++,star:0,br:-9,cd:-9,im:-9};if(!(p.k in COST)||p.pair&&list.filter(e=>e.pair===o.pair).length!==2)continue;if(p.pair)p.pair=twin[o.pair]??=p.id;p.hp=full(p);const{x,y}=p;for(const[u,v]of NUDGE){p.x=x+u;p.y=y+v;if(fits(S,p)){S.pieces.push(p);break}}}S.pieces=S.pieces.filter(p=>!p.pair||S.pieces.some(o=>o!==p&&o.pair===p.pair));return S}
// Boards built or shared while a springboard cost 3 and the budget was 35 stay good.
const fair=list=>worth({pieces:list})<=OWN||worth({pieces:list})-list.filter(p=>p.k==='board').length<=35;
const worth=S=>S.pieces.reduce((n,p)=>n+(p.k==='trap'&&lv(p)>2?COST.maw:COST[p.k])/(p.pair?2:1),0);
// A themed table a day, the same for everybody: one star piece, a short tray to add from, and a house rule.
const V=(l,s=1)=>l.flatMap(e=>e[1]===265?[e]:[e,[e[0],530-e[1],e[2],e[3]===undefined?undefined:(540-e[3])%360]]);
const THEMES=[
 {k:'mines',star:'mine',t:'Minefield',d:'Mines set each other off, and re-arm every few seconds.',tray:['mine','board','cracker','magnet'],f:[V([['mine',265,320],['mine',165,325],['mine',75,285],['mine',265,425],['board',89,360,340],['board',202,430,340]]),V([['mine',130,270],['mine',205,340],['mine',265,400],['mine',60,330],['board',150,420,330],['mud',265,520]])]},
 {k:'fire',star:'cracker',t:'Fireworks night',d:'One lit string of crackers lights the next.',tray:['cracker','mud','board','mine'],f:[V([['cracker',265,310],['cracker',165,320],['cracker',75,290],['cracker',265,410],['board',202,430,340],['mud',265,520]]),V([['cracker',120,280],['cracker',190,350],['cracker',265,400],['cracker',60,350],['board',150,425,335],['trap',265,560]])]},
 {k:'storm',star:'magnet',t:'Magnetic storm',d:'Tap one magnet and they all flip.',tray:['magnet','board','mud','trap'],f:[V([['magnet',75,290],['magnet',165,340],['magnet',265,320],['board',202,430,340],['board',89,360,340],['trap',265,560]]),V([['magnet',120,265],['magnet',60,350],['magnet',265,400],['mud',200,340],['board',150,425,335],['trap',265,560]])]},
 {k:'feed',star:'trap',t:'Feeding frenzy',d:'Hungry traps everywhere, and three balls at once.',tray:['trap','mud','board','glue'],f:[V([['trap',265,560],['trap',265,370],['trap',168,300],['board',89,360,340],['board',202,430,340]]),V([['trap',150,560],['trap',265,330],['trap',75,300],['mud',265,420],['board',202,430,340]])]},
 {k:'holes',star:'portal',t:'Rabbit holes',d:'Portals everywhere, and they last twice as long.',tray:['portal','board','cracker','mud'],f:[[['portal',75,300,0,455,520,270],['portal',455,300,180,75,520,270],['portal',265,320,90,265,520,270],['board',202,430,340],['board',328,430,20],['cracker',165,340],['cracker',365,340]],[['portal',150,330,270,380,330,270],['portal',265,420,270,60,290,300],['portal',140,515,270,470,290,240],['board',89,360,340],['board',441,360,20],['mud',265,325]]]},
 {k:'tramp',star:'board',t:'Trampoline park',d:'Springier boards, and a perfect heave costs nothing.',tray:['board','magnet','cracker','trap'],f:[V([['board',89,360,340],['board',202,430,340],['board',150,290,20],['board',265,345,0],['cracker',265,410]]),V([['board',70,330,30],['board',160,390,340],['board',265,440,0],['board',180,300,340],['mud',265,520]])]},
 {k:'spin',star:'whirl',t:'Spin cycle',d:'Whirlpools pass the ball from one to the next.',tray:['whirl','board','mine','mud'],f:[V([['whirl',85,300],['whirl',185,350],['whirl',265,370],['board',202,430,340],['mud',265,525]]),V([['whirl',130,280],['whirl',265,350],['whirl',70,350],['board',150,425,335],['trap',265,560]])]},
 {k:'goo',star:'glue',t:'Sticky situation',d:'Goo lasts more than twice as long.',tray:['glue','mud','board','trap'],f:[V([['glue',265,320],['glue',165,340],['glue',75,295],['mud',265,420],['board',202,430,340]]),V([['glue',130,280],['glue',205,350],['glue',265,410],['mud',75,320],['board',150,425,335],['trap',265,560]])]}],TWISTS=THEMES;
function furnish(S,list){for(const[k,x,y,a=90,u,v,w]of list){const mk=(x,y,a,o)=>{const p={id:S.nid++,k,x,y,a,back:k==='whirl',pull:false,br:-9,cd:-9,im:-9,star:k===S.star?1:0,...o};p.hp=full(p);S.pieces.push(p)};if(k==='portal'){const pair=S.nid;mk(x,y,a,{pair});mk(u,v,w,{pair})}else mk(x,y,a)}return S}
const hash=t=>{let v=2166136261;for(const c of t)v=Math.imul(v^c.charCodeAt(0),16777619);return v|0},BASE={...COST},price=(S,k)=>BASE[k],setPrices=S=>{for(const k in BASE)COST[k]=price(S,k)};
// Every fifth ball is a boss. It is announced while you build, and each one has a weakness.
const BOSSES=[{k:'fire',t:'Fire ball',d:'Put it out with a dart'},{k:'twins',t:'Twin balls',d:'Two at once'},{k:'iron',t:'Iron ball',d:'Shrugs off mud, glue and magnets. Mines split it'},{k:'hydra',t:'Triple ball',d:'Three at once'}],bossFor=n=>n%5===4?BOSSES[Math.floor(n/5)%4]:null;
const LEAK0=.06,LEAK1=.022;
const HURT=0.115;
// Keeping the ball in play is the machine's aim, not yours. After OVER seconds it boils: hits get harder and harder,
// boards splinter, magnets cut out and the bonus drops to x1. One piece also pays only PAYS times a ball.
const OVER=26,PAYS=5,late=S=>S.phase==='play'&&S.t>OVER,boil=S=>late(S)?1+(S.t-OVER)/5:1;
const isLine=p=>p.k==='board',canBrace=p=>p.k==='hut'||p.k==='board',aimable=p=>p.k==='board'||p.k==='whirl'||p.k==='portal';
const ballR=n=>Math.min(19,11+n*1.6),ballFlips=n=>Math.min(8,4+n),mass=n=>1+n*.15+n*n*.018+Math.max(0,n-8)**2*.07;
let NOW=0;
function rnd(S){S.seed=(S.seed+0x6D2B79F5)|0;let t=Math.imul(S.seed^S.seed>>>15,1|S.seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function newGame(seed,day='',mod='',fort=-1){const S={v:13,seed,day,mod,round:0,phase:'build',drops:0,last:0,scrap:4,score:0,loot:0,heaves:0,hits:0,juice:.5,top:0,most:1,nid:1,t:0,balls:[],pieces:[],goo:[],limps:[],boosts:[],folk:[],used:[],lit:[0,0,0,0],sw:[-9,-9],
 huts:[[89,415],[202,486],[328,486],[441,415]].map(([x,y],i)=>({id:'h'+i,k:'hut',x,y,r:23,hp:FULL,n:2,c:i,br:-9,cd:-9,im:-9}))};if(mod==='rich')S.scrap=70;if(mod==='crowd')for(const h of S.huts)h.n=3;aim(S);if(mod==='limpet')for(let i=0;i<3;i++)spawnLimpet(S,[]);for(const l of S.limps)l.b=-9;const T=THEMES.find(t=>t.k===mod);if(T){S.star=T.star;S.tray=T.tray;furnish(S,T.f[Math.max(0,fort)%T.f.length])}else if(FORTS[fort])furnish(S,FORTS[S.fort=fort].f);return S}
function aim(S){if(S.day)S.seed=hash(S.day+':'+S.round);S.skill=Math.floor(rnd(S)*4);S.darts=2;S.harps=Math.max(2,S.harps||0);S.fuses=S.round?S.fuses||0:1;S.shots=[];for(const l of[...S.limps,...S.boosts])l.b=-9;S.shot=0;S.heat=0;S.dark=-9;S.flips=ballFlips(S.round);S.pay=[PAY,PAY,PAY];S.spay=[SPAY,SPAY];S.goo=[];S.mv=S.snap=null;S.q=[];S.used=[];S.links=0;S.kinds={};S.paid={};S.rally=0;for(const p of S.pieces)p.off=0;S.balls=[];S.sw=[-9,-9];S.t=0}
function ball(S,o){return{id:S.nid++,pw:1,gen:0,bz:1,grip:0,ax:o.x,ay:o.y,at:S.t,fl:-9,hc:-9,ht:-9,hx:0,hy:1,hold:null,rot:0,w:0,darts:[],limps:[],turbo:-9,crk:0,ck:-9,broken:0,...o}}
// u is how far the plunger was pulled, 0 to 1. The spring is never quite the same twice.
// Last stand: with one hut left, the machine hits harder every ball.
function launch(S,u=.5){S.phase='play';S.t=0;S.snap=S.mv=null;if(S.huts.filter(h=>h.hp>0).length===1)S.last++;for(const p of[...S.pieces,...S.huts]){p.br=p.cd=p.im=p.snap=p.tc=-9;p.fresh=p.z=0}const v=(100+u*487)*(.94+rnd(S)*.12);
 S.balls=[ball(S,{x:LX,y:650,vx:0,vy:0,r:ballR(S.round),hold:{k:'lane',s:0,v}})];
 const boss=bossFor(S.round);if(boss){const a=S.balls[0],more=(n,pw)=>{a.pw=pw;for(let i=1;i<=n;i++)S.balls.push(ball(S,{x:LX,y:700,vx:0,vy:0,r:a.r*.9,pw,hold:{k:'lane',s:-75*i,v:v*(.75+rnd(S)*.5)}}))};
  if(boss.k==='fire')a.turbo=16;if(boss.k==='iron'){a.iron=1;a.pw=1.5}if(boss.k==='twins')more(1,.75);if(boss.k==='hydra')more(2,.65)}
 if(S.mod==='feed'){const a=S.balls[0];a.pw=.7;for(const i of[1,2])S.balls.push(ball(S,{x:LX,y:700,vx:0,vy:0,r:a.r*.85,pw:.7,hold:{k:'lane',s:-70*i,v:v*(.7+rnd(S)*.5)}}))}
 if(S.mod==='twin'){const a=S.balls[0];a.pw=.6;S.balls.push(ball(S,{x:LX,y:700,vx:0,vy:0,r:a.r*.85,pw:.6,hold:{k:'lane',s:-70,v:v*(.8+rnd(S)*.4)}}))}}
const LANE1=566,LANE2=118;
function lanePos(s){if(s<LANE1)return[LX,650-s];const a=Math.min(1,(s-LANE1)/LANE2)*Math.PI/2;return[444+(LX-444)*Math.cos(a),84-56*Math.sin(a)]}
const dark=S=>S.t<S.dark;
// Shove the whole table. Three quick shoves are fine; a fourth tilts it and your machines go dark.
function nudge(S,dx,dy,ev){if(S.phase!=='play'||dark(S)||S.balls.every(b=>b.hold))return false;S.heat++;if(S.heat>3){S.dark=S.t+5;S.heat=0;S.used=[];S.links=0;S.kinds={};ev.push({k:'tilted'});return true}
 for(const b of S.balls)if(!b.hold){b.vx+=dx*190;b.vy=dy?Math.min(b.vy,40)-210:b.vy-25}ev.push({k:'nudge',dx,dy});return true}
// Tap a piece while the ball is in play and it does its trick on command.
function fire(S,p,ev){if(dark(S)||S.t<p.tc)return false;
 if(canBrace(p))return brace(S,p);
 if(p.k==='magnet'){p.pull=!p.pull;p.tc=S.t+.35;if(S.mod==='storm')for(const o of S.pieces)if(o!==p&&o.k==='magnet'){o.pull=!o.pull;o.tc=p.tc;ev.push({k:'flipmag',x:o.x,y:o.y,pull:o.pull})}ev.push({k:'flipmag',x:p.x,y:p.y,pull:p.pull});return true}
 if(p.k==='mine'||p.k==='glue'){if(p.off)return false;const b=S.balls.filter(b=>!b.hold&&Math.hypot(b.x-p.x,b.y-p.y)<BLAST+b.r).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];bang(S,p,ev,p.k==='mine'?b:null);return true}
 if(p.k==='cracker'){if(S.t<p.cd)return false;popCracker(S,p,S.balls.find(b=>!b.hold&&Math.hypot(b.x-p.x,b.y-p.y)<58+b.r),ev);return true}
 if(p.k==='trap'){if(S.t<p.cd)return false;p.snap=S.t+.5;p.tc=S.t+1.2;ev.push({k:'snap',x:p.x,y:p.y});return true}
 if(p.k==='portal'){p.a+=180;p.tc=S.t+.35;ev.push({k:'turned',x:p.x,y:p.y});return true}
 if(p.k==='whirl'){const b=S.balls.find(b=>b.hold?.id===p.id);if(!b)return false;b.hold.t=0;return true}return false}
function ends(p){const a=p.a*Math.PI/180,l=LEN/2,c=Math.cos(a)*l,s=Math.sin(a)*l;return[p.x-c,p.y-s,p.x+c,p.y+s]}
function near(x,y,[a,b,c,d]){const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));return[a+u*t,b+v*t]}
// Push the ball out of an obstacle. A fresh ball is lively (bz=1); every bounce takes some of that away.
function touch(b,x,y,rad,e,rub=0){let nx=b.x-x,ny=b.y-y,d=Math.hypot(nx,ny);if(d>=rad)return null;if(d<.01){nx=0;ny=-1;d=1}nx/=d;ny/=d;b.x=x+nx*rad;b.y=y+ny*rad;
 const v=b.vx*nx+b.vy*ny;if(v<0){const k=1+Math.min(.95,e*(.6+.75*b.bz)*(b.limps?.length?.6:1));b.vx-=k*v*nx;b.vy-=k*v*ny;if(v<-60){if(rub){const t=(b.vy*nx-b.vx*ny)*rub;b.vx+=t*ny;b.vy-=t*nx}b.bz*=.955;b.ht=NOW;b.hv=-v;b.hx=nx;b.hy=ny}}return{nx,ny,v:Math.max(0,-v)}}
function atLeast(b,h,s){if(b.limps?.length)s*=.72;const v=b.vx*h.nx+b.vy*h.ny;if(v<s){b.vx+=(s-v)*h.nx;b.vy+=(s-v)*h.ny}}
// Chain: how many different machines have been touched this ball. Multiball doubles it.
const chain=S=>Math.max(1,Math.min(10,S.links||0)),times=S=>late(S)?1:chain(S)*(S.balls.length>1?2:1)*(S.mod==='heavy'||S.mod==='turbo'?2:1);
function use(S,p,pts){const id=p.pair?'p'+p.pair:p.id;if(p.k!=='hut'&&!S.used.includes(id)){S.used.push(id);const c=(S.kinds??={})[p.k]=(S.kinds[p.k]||0)+1;if(c<=3||p.k===S.star){S.links=(S.links||0)+1;S.juice=Math.min(1,S.juice+.08);S.top=Math.max(S.top,S.links)}}const n=(S.paid??={})[id]=(S.paid[id]||0)+1;const w=n<=PAYS?pts*(p.k===S.star?2:1)*times(S):0;S.score+=w;return w}
const harm=(S,b,v)=>Math.max(0,v-55)*HURT*mass(S.round+(S.mod==='heavy'?3:0))*b.pw*(1+.25*Math.min(2,b.limps.length))*(hotBall(S,b)?HOT:1)*(1+.5*S.last)*boil(S);
function flipK(S,i){const u=S.t-S.sw[i];return u<0||u>.3?0:u<.05?u/.05:u<.12?1:1-(u-.12)/.18}
function flipSeg(S,i){const k=flipK(S,i);return i?[362,642,298+k*4,668-k*52]:[168,642,232-k*4,668-k*52]}
function gone(S,b){S.balls=S.balls.filter(o=>o!==b)}
function bang(S,p,ev,b){if(p.hp<=0||p.off)return;if(S.mod!=='mines'||p.wr!==S.round)p.hp--;p.wr=S.round;p.off=1;p.re=S.t+8;use(S,p,20);
 if(p.k==='glue'){ev.push({k:'splat',x:p.x,y:p.y});S.goo.push({x:p.x,y:p.y,r:30,b:S.t});for(let i=0,m=3+3*lv(p);i<m;i++){const a=(i+rnd(S))*Math.PI*2/m,d=28+rnd(S)*(40+12*lv(p));S.goo.push({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d,r:16+rnd(S)*13,b:S.t})}return}
 const BL=BLAST*grow(p);ev.push({k:'boom',x:p.x,y:p.y});
 for(const o of S.balls){if(o.hold)continue;const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy)||1;if(d<BL+o.r){o.vx=dx/d*380;o.vy=dy/d*380}}
 // The ball that set it off breaks in two, each half as heavy. Quarters break up for good.
 if(b){if(b.gen<2){const c=Math.cos(.65),s=Math.sin(.65),mk=q=>ball(S,{x:b.x,y:b.y,vx:b.vx*c-q*b.vy*s,vy:q*b.vx*s+b.vy*c,r:Math.max(7,b.r*.76),pw:b.pw*.5,gen:b.gen+1,bz:b.bz});gone(S,b);const A=mk(1),B=mk(-1),d=Math.hypot(b.vx,b.vy)||1;A.x-=b.vy/d*A.r;A.y+=b.vx/d*A.r;B.x+=b.vy/d*B.r;B.y-=b.vx/d*B.r;S.balls.push(A,B);S.most=Math.max(S.most,S.balls.length);ev.push({k:'split',x:b.x,y:b.y,n:S.balls.length})}
  else{const n=100*times(S);S.score+=n;gone(S,b);ev.push({k:'shatter',x:b.x,y:b.y,n})}}
 for(const q of[...S.pieces,...S.huts]){if(q.hp<=0||Math.hypot(q.x-p.x,q.y-p.y)>(S.mod==='mines'&&q.k==='mine'?135:BL))continue;if(q.k==='mine'||q.k==='glue')bang(S,q,ev,null);else if(canBrace(q)){const n=q.k==='hut'?12:25;q.hp-=n;ev.push({k:q.hp<=0?'smash':'crack',t:q.k,n,x:q.x,y:q.y})}}}
// The turret fires plunger darts over the table, so only a ball can stop one.
const TUR={x:CX,y:684},DARTV=900,HARPV=1150,FUSE=4.5,FUSER=110;
// A lit ball blows up when its fuse runs out. An untouched ball breaks in two; one already cracked or split is gone for good.
// Huts and machines in reach are hurt too, the closer the worse.
function cannon(S,b,ev){b.fz=0;const{x,y}=b,dead=b.broken||b.gen>0||b.crk>1,n=(dead?200:50)*times(S);S.score+=n;ev.push({k:'kaboom',x,y,n,dead});
 if(dead)gone(S,b);else{b.hold=null;b.crk=CRACKS-1;crackBall(S,b,ev)}
 for(const o of S.balls){if(o===b||o.hold)continue;const u=o.x-x,v=o.y-y,d=Math.hypot(u,v)||1;if(d<FUSER){o.vx+=u/d*260;o.vy+=v/d*260}}
 for(const p of[...S.pieces,...S.huts]){if(p.hp<=0)continue;const[u,v]=isLine(p)?near(x,y,ends(p)):[p.x,p.y],d=Math.hypot(u-x,v-y);if(d>FUSER)continue;const c=1-d/FUSER;
  if(p.k==='mine'||p.k==='glue'){bang(S,p,ev,null);continue}const m=p.k==='hut'?Math.round(8+34*c):p.k==='board'?Math.round(15+55*c):c>.5?2:1;p.hp-=m;
  if(p.k==='hut'&&p.hp>0)evict(S,p,x,y,ev);ev.push({k:p.hp<=0?'smash':'crack',t:p.k,n:canBrace(p)?m:0,x:p.x,y:p.y})}}
// The top hole takes turns: ammo, a limpet, a turbo. Ammo you do not fire stays for the next ball.
const DROPS=['ammo','limpet','turbo'],nextDrop=S=>DROPS[(S.drops||0)%3];
function drop(S,ev){const k=nextDrop(S);S.drops=(S.drops||0)+1;if(k==='limpet')spawnLimpet(S,ev);else if(k==='turbo')spawnBoost(S,ev);else{S.harps++;S.fuses++;ev.push({k:'ammo',x:HOLE.x,y:HOLE.y})}}
// Limpets: the top hole shakes one loose onto the table. They cling to whatever rolls over them.
const LIMPR=11,CRACKS=4;
// A turbo is the machine's prize: it mends the ball, throws off anything stuck to it and makes it fast and fierce.
const TURBO=6,HOT=1.7,hotBall=(S,b)=>S.t<b.turbo;
function freeSpot(S){for(let i=0;i<60;i++){const x=40+rnd(S)*(TW-80),y=265+rnd(S)*340;
  if(S.huts.some(h=>h.hp>0&&Math.hypot(h.x-x,h.y-y)<44)||BUMP.some(o=>Math.hypot(o.x-x,o.y-y)<48)||[...S.limps,...S.boosts].some(o=>Math.hypot(o.x-x,o.y-y)<40)||S.pieces.some(p=>spots(p).some(([u,v])=>Math.hypot(u-x,v-y)<RADP[p.k]+18))||[...RAILS,...SLING,[168,642,232,668],[362,642,298,668]].some(g=>{const[u,v]=near(x,y,g);return Math.hypot(u-x,v-y)<20}))continue;return[x,y]}return null}
function spawnLimpet(S,ev){if(S.limps.length>4)S.limps.shift();const p=freeSpot(S);if(!p)return;S.limps.push({x:p[0],y:p[1],b:S.t,f:rnd(S)<.5?-1:1});ev.push({k:'limpet',x:p[0],y:p[1]})}
function spawnBoost(S,ev){if(S.boosts.length>2)S.boosts.shift();const p=freeSpot(S);if(!p)return;S.boosts.push({x:p[0],y:p[1],b:S.t});ev.push({k:'boost',x:p[0],y:p[1]})}
function boosts(S,b,ev){for(const o of S.boosts)if(S.t-o.b>.5&&Math.hypot(b.x-o.x,b.y-o.y)<b.r+13){o.gone=1;b.turbo=S.t+TURBO;b.crk=Math.max(0,b.crk-2);b.limps=[];b.darts=[];b.bz=1;const v=Math.hypot(b.vx,b.vy)||1,f=Math.max(1,470/v);b.vx*=f;b.vy*=f;ev.push({k:'power',x:o.x,y:o.y})}S.boosts=S.boosts.filter(o=>!o.gone)}
// A dart or a harpoon can smash a turbo before the ball gets to it.
function smashBoost(S,x,y,rad,ev){for(const o of S.boosts)if(Math.hypot(x-o.x,y-o.y)<rad){o.gone=1;S.score+=75*times(S);S.juice=Math.min(1,S.juice+.1);ev.push({k:'defused',x:o.x,y:o.y,n:75*times(S)})}const n=S.boosts.length;S.boosts=S.boosts.filter(o=>!o.gone);return S.boosts.length<n}
// Rabbits live in the huts, two to begin with. They do the repairs and the heaving. A hit throws one out;
// it tumbles, sees stars, then walks home, or to the nearest hut with a free bed.
const BEDS=3,MEND=.45,REST_MEND=4,INCOME=2;
const bed=(S,f)=>{const h=S.huts.find(h=>h.id===f.home);if(h.hp>0&&h.n<BEDS)return h;return S.huts.filter(h=>h.hp>0&&h.n<BEDS).sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0]};
function toss(S,f,dx,dy){const d=Math.hypot(dx,dy)||1,v=95+rnd(S)*70;f.s='fly';f.t=0;f.vx=dx/d*v+(rnd(S)-.5)*60;f.vy=dy/d*v+(rnd(S)-.5)*60}
function evict(S,h,x,y,ev){if(h.n<1)return;h.n--;const f={id:S.nid++,x:h.x,y:h.y,home:h.id,c:h.c};toss(S,f,h.x-x,h.y-y);S.folk.push(f);ev.push({k:'evict',x:h.x,y:h.y})}
// Two rabbits hold up each springboard. When it gives out they run to the hut in the worst shape, patch it, and move in if there is a bed.
// Not once the ball is boiling: a wall of boards must never be a way to keep the ball up.
const PATCH=10,HELPV=78;
function free2(S,p,ev){if(late(S))return;const a=p.a*Math.PI/180;for(const s of[-1,1]){const f={id:S.nid++,x:p.x-Math.sin(a)*18+Math.cos(a)*s*14,y:p.y+Math.cos(a)*18+Math.sin(a)*s*14,home:'',c:(p.id+(s>0))%4,help:1};toss(S,f,s,-.4);f.vx*=.6;f.vy*=.6;S.folk.push(f)}ev.push({k:'freed',x:p.x,y:p.y})}
const needy=(S,f)=>{let h=S.huts.find(h=>h.id===f.to&&h.hp>0);if(!h){h=S.huts.filter(h=>h.hp>0).sort((a,b)=>Math.round(a.hp/8)-Math.round(b.hp/8)||a.n-b.n||Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0];f.to=h?.id}return h};
const lend=(h,f)=>{h.hp=Math.min(FULL,h.hp+PATCH);f.gone=1;return h.n<BEDS?(h.n++,true):false};
function folk(S,ev){for(const h of S.huts){if(h.hp<=0){if(h.n)while(h.n)evict(S,h,h.x+rnd(S)-.5,h.y+rnd(S)-.5,ev)}else if(h.hp<FULL)h.hp=Math.min(FULL,h.hp+h.n*MEND*DT)}
 for(const f of S.folk){f.t+=DT;if(f.s==='fly'){f.x+=f.vx*DT;f.y+=f.vy*DT;if(f.t>.75){f.s=f.help&&!f.hurt?'walk':'daze';f.t=0}}
  else if(f.s==='daze'){if(f.t>1.1){f.s='walk';f.t=0}}
  else if(f.help){const h=needy(S,f);if(h){const x=h.x-f.x,y=h.y+14-f.y,d=Math.hypot(x,y);if(d<12){const stay=lend(h,f);ev.push({k:'helped',x:h.x,y:h.y,stay})}else{f.x+=x/d*HELPV*DT;f.y+=y/d*HELPV*DT}}}
  else{const h=bed(S,f);if(h){const x=h.x-f.x,y=h.y+14-f.y,d=Math.hypot(x,y);if(d<12){h.n++;f.gone=1;ev.push({k:'home',x:h.x,y:h.y,moved:h.id!==f.home})}else{f.x+=x/d*46*DT;f.y+=y/d*46*DT}}}
  f.x=Math.max(32,Math.min(TW-32,f.x));f.y=Math.max(105,Math.min(Math.min(620,642-Math.max(0,Math.abs(f.x-CX)-97)*.442),f.y));
  if(f.s!=='fly')for(const b of S.balls)if(!b.hold&&Math.hypot(b.x-f.x,b.y-f.y)<b.r+8){toss(S,f,b.vx+(f.x-b.x)*6,b.vy+(f.y-b.y)*6);f.hurt=1;ev.push({k:'bowl',x:f.x,y:f.y});break}}
 if(S.folk.some(f=>f.gone))S.folk=S.folk.filter(f=>!f.gone)}
// Between balls everyone gets home, but only those who were already there did any mending.
function settleFolk(S){for(const h of S.huts)if(h.hp>0)h.hp=Math.min(FULL,h.hp+h.n*REST_MEND);for(const f of S.folk){if(f.help){const h=needy(S,f);if(h)lend(h,f)}else{const h=bed(S,f);if(h)h.n++}}S.folk=[]}
function tag(S,n){if(!S.used.includes(n)){S.used.push(n);S.links=(S.links||0)+1;S.juice=Math.min(1,S.juice+.08);S.top=Math.max(S.top,S.links)}}
function limpets(S,b,ev){for(const o of S.limps)if(S.t-o.b>.5&&Math.hypot(b.x-o.x,b.y-o.y)<b.r+LIMPR*.7){o.gone=1;b.limps.push({a:Math.atan2(o.y-b.y,o.x-b.x)-b.rot,hp:3+(rnd(S)<.5?1:0),im:S.t+.2});b.vx*=.5;b.vy*=.5;tag(S,'limpet');S.score+=20*times(S);ev.push({k:'cling',x:o.x,y:o.y})}
 if(S.limps.some(o=>o.gone))S.limps=S.limps.filter(o=>!o.gone);
 if(!b.limps.length)return;b.vy+=G*.55*DT;const cap=b.limps.length>1?185:240,sp=Math.hypot(b.vx,b.vy);if(sp>cap){const f=1-(1-cap/sp)*Math.min(1,5*DT);b.vx*=f;b.vy*=f}
 // The shell is a lump on one side, so the ball lurches as it comes round.
 for(const l of b.limps){const a=b.rot+l.a;b.vx+=Math.cos(a)*210*DT;b.vy+=Math.sin(a)*90*DT;if(S.t-b.ht<DT*1.5&&S.t>l.im){l.im=S.t+.18;if(--l.hp<=0)ev.push({k:'unstuck',x:b.x+Math.cos(a)*b.r,y:b.y+Math.sin(a)*b.r});else ev.push({k:'chip',x:b.x+Math.cos(a)*b.r,y:b.y+Math.sin(a)*b.r})}}
 b.limps=b.limps.filter(l=>l.hp>0)}
// Cracks add up. Firecrackers start them, and hard knocks spread them, until the ball breaks in half.
function crackBall(S,b,ev){if(b.broken)return;b.crk++;b.ck=S.t+.35;ev.push({k:'ballcrack',x:b.x,y:b.y,n:b.crk});if(b.crk<CRACKS)return;
 const n=100*times(S);S.score+=n;gone(S,b);for(const i of[-1,1])S.balls.push(ball(S,{x:b.x+i*b.r*.8,y:b.y,vx:i*90+b.vx*.4,vy:-120+b.vy*.3,r:Math.max(8,b.r*.8),pw:b.pw*.6,gen:2,bz:.25,broken:i,rot:0,w:i*8}));S.most=Math.max(S.most,S.balls.length);S.broke=(S.broke||0)+1;ev.push({k:'broke',x:b.x,y:b.y,n})}
const ammo=(S,k)=>k==='harp'?S.harps:k==='fuse'?S.fuses??1:S.darts;
function shootDart(S,a,ev,kind='dart'){const harp=kind==='harp'||kind===true,fz=kind==='fuse';if(S.phase!=='play'||ammo(S,harp?'harp':kind)<1||dark(S)||!S.balls.some(b=>!b.hold))return false;if(harp)S.harps--;else if(fz)S.fuses--;else S.darts--;const x=Math.sin(a),y=-Math.cos(a),v=harp?HARPV:DARTV;S.shots.push({x:TUR.x+x*26,y:TUR.y+y*26,vx:x*v,vy:y*v,h:harp?1:0,f:fz?1:0});ev.push({k:harp?'launchharp':'pew',x:TUR.x+x*26,y:TUR.y+y*26});return true}
const inWay=(S,x,y)=>BUMP.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+3)||S.huts.some(o=>o.hp>0&&Math.hypot(o.x-x,o.y-y)<o.r)||S.pieces.some(p=>{if(!isLine(p))return false;const[u,v]=near(x,y,ends(p));return Math.hypot(u-x,v-y)<10})
function stepShots(S,ev){for(const d of S.shots){d.x+=d.vx*DT;d.y+=d.vy*DT;if(smashBoost(S,d.x,d.y,20,ev)&&!d.h){d.gone=1;continue}
  const b=S.balls.find(b=>!b.hold&&Math.hypot(b.x-d.x,b.y-d.y)<b.r+9);
  if(b&&d.f){b.fz=S.t+FUSE;b.turbo=-9;d.gone=1;S.hits++;tag(S,'fuse');S.score+=40*times(S);ev.push({k:'lit',x:b.x,y:b.y,w:40*times(S)})}
  else if(b){const k=d.h?.05:.06;b.darts.push({a:Math.atan2(-d.vy,-d.vx)-b.rot,hp:d.h?4:2,t:S.t,h:d.h});b.vx=b.vx*.3+d.vx*k;b.vy=b.vy*.3+d.vy*k;b.w=(rnd(S)<.5?-1:1)*7;b.turbo=-9;d.gone=1;S.hits++;tag(S,d.h?'harpoon':'dart');S.score+=(d.h?50:30)*times(S);ev.push({k:d.h?'spear':'thunk',x:b.x,y:b.y,w:(d.h?50:30)*times(S)});if(d.h)crackBall(S,b,ev)}
  else if(d.x<16||d.x>TW-16||d.y<16){d.gone=1;ev.push({k:'dartmiss',x:d.x,y:d.y})}
  else if(!d.h&&!d.f&&inWay(S,d.x,d.y)){d.gone=1;ev.push({k:'blocked',x:d.x,y:d.y})}}S.shots=S.shots.filter(d=>!d.gone)}
const clearTo=(S,x,y,gap)=>{const d=Math.hypot(x-TUR.x,y-TUR.y),u=(x-TUR.x)/d,v=(y-TUR.y)/d;for(let s=26;s<d-gap;s+=6)if(inWay(S,TUR.x+u*s,TUR.y+v*s))return false;return true};
// With several balls: one with a clear line first, then the one carrying the fewest darts (counting any still in the air), then the lowest.
function aimAt(S,kind='dart'){const v=kind==='harp'?HARPV:DARTV,T=copy(S),want=new Set(S.balls.filter(b=>!b.hold).map(b=>b.id)),ok=[];
 for(let n=1;n<110&&want.size&&T.phase==='play';n++){step(T,[]);for(const b of T.balls)if(want.has(b.id)&&!b.hold&&26+v*n*DT>=Math.hypot(b.x-TUR.x,b.y-TUR.y)-b.r*.5){want.delete(b.id);const a=Math.atan2(b.x-TUR.x,TUR.y-b.y);if(Math.abs(a)>1.45)continue;ok.push({a,x:b.x,y:b.y,id:b.id,lit:b.fz>T.t,n:b.darts.length,shut:kind==='dart'&&!clearTo(S,b.x,b.y,b.r+9)})}}
 NOW=S.t;const now=id=>S.balls.find(b=>b.id===id).y;ok.sort((p,q)=>(kind==='fuse'?p.lit-q.lit:p.shut-q.shut)||p.n-q.n||now(q.id)-now(p.id));return ok[0]||{}}
// A stuck dart drags, wobbles and gets in the way. Its shaft bends against walls and never props the ball up:
// each knock flicks the ball away from the wall, and after two knocks (or six seconds) the dart pops off.
function dartDrag(S,b,ev){const n=b.darts.length;b.w+=((n?Math.sin(S.t*5)*7:b.vx/b.r)-b.w)*3*DT;b.rot+=b.w*DT;if(!n)return;
 const cap=n>1?150:215,sp=Math.hypot(b.vx,b.vy);if(sp>cap){const f=1-(1-cap/sp)*Math.min(1,7*DT);b.vx*=f;b.vy*=f}b.vx+=Math.sin(S.t*8+b.id)*150*DT;
 for(const d of b.darts){const a=b.rot+d.a,x=b.x+Math.cos(a)*(b.r+24),y=b.y+Math.sin(a)*(b.r+24);
  if(S.t>(d.im||0))for(const g of RAILS){const[u,v]=near(x,y,g);if(Math.hypot(x-u,y-v)<5){const c=near(b.x,b.y,g),nx=b.x-c[0],ny=b.y-c[1],l=Math.hypot(nx,ny)||1;b.vx+=nx/l*90;b.vy+=ny/l*90;b.w=-b.w*1.2;d.hp--;d.im=S.t+.3;ev.push({k:'twang',x,y});break}}
  if(d.hp<=0||S.t-d.t>(d.h?10:6)){d.gone=1;ev.push({k:'pop',x,y})}}b.darts=b.darts.filter(d=>!d.gone)}
function useSlow(S){if(S.phase!=='play'||S.juice<1||dark(S))return false;S.juice=0;return true}
function popCracker(S,p,b,ev){p.hp--;p.cd=S.t+.45;if(S.mod==='fire'&&!(S.t-p.lit<2)){p.lit=S.t;for(const o of S.pieces)if(o!==p&&o.k==='cracker'&&!(S.t-o.lit<2)&&!S.q.some(e=>e.id===o.id)&&Math.hypot(o.x-p.x,o.y-p.y)<175)S.q.push({t:S.t+.16+Math.hypot(o.x-p.x,o.y-p.y)/900,id:o.id})}use(S,p,20);ev.push({k:'crackle',x:p.x,y:p.y});if(!b)return;const x=b.x-p.x,y=b.y-p.y,d=Math.hypot(x,y)||1;b.vx=x/d*300;b.vy=y/d*300;crackBall(S,b,ev);if(lv(p)>1&&S.balls.includes(b))crackBall(S,b,ev)}
function mystery(S,ev){const r=rnd(S),h=S.huts.filter(h=>h.hp>0&&h.hp<FULL).sort((a,b)=>a.hp-b.hp)[0];let t;
 if(r<.35&&h){h.hp=Math.min(FULL,h.hp+35);t='Hut patched!'}else if(r<.65){S.scrap+=2;S.loot+=2;t='+2 scrap!'}else{const n=100*times(S);S.score+=n;t='+'+n+'!'}ev.push({k:'mystery',x:HOLE.x,y:HOLE.y,t})}
function stepBall(S,b,ev){
 if(b.hold?.k==='lane'){const h=b.hold,L=LANE1+LANE2;h.s+=(1050-(1050-Math.max(300,h.v))*h.s/L)*DT;[b.x,b.y]=lanePos(h.s);if(h.s>=L){b.hold=null;b.x=444;b.y=28;b.vx=-h.v;b.vy=0;b.at=S.t;b.ax=b.x;b.ay=b.y;ev.push({k:'gate'})}return}
 if(b.hold){const h=b.hold,o=h.k==='hole'?HOLE:S.pieces.find(p=>p.id===h.id);h.t-=DT;
  if(o){const w=h.k==='hole'?3:13,a=h.a+(1-h.t)*(h.k==='hole'?26:17);b.x=o.x+Math.cos(a)*w;b.y=o.y+Math.sin(a)*w}
  if(h.t<=0||!o){let q,s;if(h.k==='hole'){q=(25+rnd(S)*130)*Math.PI/180;s=340;b.hc=S.t+1.6;mystery(S,ev);ev.push({k:'kick',x:b.x,y:b.y})}
   else{s=Math.min(520,Math.max(340,Math.hypot(h.vx,h.vy)*1.1));q=!o||o.back?Math.atan2(-h.vy,-h.vx):o.a*Math.PI/180;if(o&&S.mod==='spin'){const w=S.pieces.filter(w=>w.k==='whirl'&&w!==o&&w.id!==b.from).sort((u,v)=>Math.hypot(u.x-o.x,u.y-o.y)-Math.hypot(v.x-o.x,v.y-o.y))[0];b.from=o.id;if(w&&(b.ps=(b.ps||0)+1)<5){q=Math.atan2(w.y-o.y,w.x-o.x)-.06;s=500}}if(o){o.cd=S.t+(b.ps>4?4:.7);if(S.mod!=='spin'||S.round%2)o.hp--}ev.push({k:'spit',x:b.x,y:b.y})}
   b.vx=Math.cos(q)*s;b.vy=Math.sin(q)*s;b.hold=null;b.at=S.t}return}
 b.vy+=G*DT;if(b.broken)b.vy+=G*.35*DT;dartDrag(S,b,ev);limpets(S,b,ev);boosts(S,b,ev);
 for(const p of S.pieces){const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy)||1;
  if(p.k==='mud'&&!b.iron&&d<MUDR*grow(p)+b.r*.4){const f=Math.exp(-3.4*(1+.3*(lv(p)-1))*DT);b.vx*=f;b.vy*=f;if(!S.used.includes(p.id)){use(S,p,10);ev.push({k:'squelch',x:p.x,y:p.y})}}
  if(p.k==='trap'&&!b.iron&&d<LURE*grow(p)&&S.t>p.cd&&!dark(S)){const f=1000*Math.max(0,1-d/LURE/grow(p))*DT;b.vx-=dx/d*f;b.vy-=dy/d*f;const s=Math.exp(-1.6*DT);b.vx*=s;b.vy*=s}
  if(p.k==='magnet'&&!b.iron&&!late(S)&&d<MAGR*grow(p)&&S.t>p.cd&&!dark(S)){const f=(p.pull?-1:1)*MAGF*(1+.35*(lv(p)-1))*(1-d/MAGR/grow(p))*DT;b.vx+=dx/d*f;b.vy+=dy/d*f;if(!S.used.includes(p.id)&&d<MAGR*.8){use(S,p,10);ev.push({k:'hum',x:p.x,y:p.y})}
   // A pulling magnet can only grip for a moment before it overheats and flings the ball off.
   if(p.pull&&d<b.r+20){b.grip+=DT;if(b.grip>.6){const q=Math.atan2(dy,dx)+(rnd(S)-.5)*1.6;b.vx=Math.cos(q)*360;b.vy=Math.sin(q)*360;b.grip=0;p.z=(p.z||0)+1;p.cd=S.t+(p.z>2?99:1.3);ev.push({k:'zap',x:p.x,y:p.y})}}}}
 if(!b.iron&&S.goo.some(o=>Math.hypot(b.x-o.x,b.y-o.y)<o.r+b.r*.5)){b.vx*=Math.exp(-6*DT);b.vy+=(125-b.vy)*(1-Math.exp(-6*DT))}
 const sp=Math.hypot(b.vx,b.vy);const top=hotBall(S,b)?740:620;if(sp>top){b.vx*=top/sp;b.vy*=top/sp}
 const y0=b.y;b.x+=b.vx*DT;b.y+=b.vy*DT;
 if((y0-LANEY)*(b.y-LANEY)<0){const i=LANES.findIndex(x=>Math.abs(x-b.x)<30);if(i>=0){const miss=!S.shot&&i!==S.skill;if(!S.shot){S.shot=1;if(i===S.skill){const n=200*times(S);S.score+=n;S.scrap+=1;S.loot+=1;S.juice=Math.min(1,S.juice+.35);ev.push({k:'skill',i,n})}}S.score+=10*times(S);if(!S.lit[i]){S.lit[i]=1;if(S.lit.every(Boolean)){S.lit=[0,0,0,0];const n=300*times(S);S.score+=n;S.scrap+=2;S.loot+=2;ev.push({k:'spell',n})}else ev.push({k:'lane',i,miss})}else ev.push({k:'roll',i,miss})}}
 for(const r of RAILS){const[x,y]=near(b.x,b.y,r);const h=touch(b,x,y,b.r,.45,.14);if(h&&h.v>90)ev.push({k:'rail',x,y,v:h.v})}
 // Slingshots: the rubber kickers above the flippers throw the ball back up the table.
 SLING.forEach((o,i)=>{const[x,y]=near(b.x,b.y,o),h=touch(b,x,y,b.r+5,.6);if(!h)return;if(h.v>18){atLeast(b,h,b.broken?170:300+90*b.bz);b.vx+=(rnd(S)-.5)*90;const pay=S.spay[i]>0?1:0;if(pay){S.spay[i]--;S.scrap++;S.loot++;S.score+=10*times(S)}ev.push({k:'sling',i,x,y,pay})}});
 BUMP.forEach((o,i)=>{const h=touch(b,o.x,o.y,o.r+b.r,.8);if(h){atLeast(b,h,b.broken?190:330+140*b.bz);b.pp=S.t-(b.pt??-9)<1.1?b.pp+1:1;b.pt=S.t;if(b.pp<7){const T=BUMP.map(k=>[k.x-b.x,k.y-b.y]).filter((k,j)=>j!==i&&(k[0]*h.nx+k[1]*h.ny)/Math.hypot(...k)>-.1);if(T.length){const k=T[Math.floor(rnd(S)*T.length)],l=Math.hypot(...k),s=Math.hypot(b.vx,b.vy);let x=h.nx*.35+k[0]/l*.65,y=h.ny*.35+k[1]/l*.65-.12;const m=Math.hypot(x,y)||1;b.vx=x/m*s+(rnd(S)-.5)*60;b.vy=y/m*s}}const pay=S.pay[i]>0?1:0;if(pay){S.pay[i]--;S.scrap++;S.loot++;S.score+=10*times(S)}if(b.pp>2&&(S.rally=(S.rally||0)+1)<=25)S.score+=10*b.pp*times(S);ev.push({k:'bump',i,x:o.x,y:o.y,pay,n:b.pp})}});
 if(S.t>b.hc&&Math.hypot(b.x-HOLE.x,b.y-HOLE.y)<17&&Math.hypot(b.vx,b.vy)<540&&!S.balls.some(o=>o.hold?.k==='hole')){b.hold={k:'hole',t:1.1,a:0};S.score+=50*times(S);ev.push({k:'hole',x:HOLE.x,y:HOLE.y});drop(S,ev);return}
 // The machine sees the ball coming and starts its swing early, so the flipper meets the ball on the way up.
 for(let i=0;i<2;i++){const g=flipSeg(S,i),[x,y]=near(b.x,b.y,g);
  if(S.flips>0&&!b.broken&&S.t-S.sw[i]>.3&&S.t-b.fl>.3&&b.vy>0&&b.y<y&&Math.hypot(b.x-x,b.y-y)<b.r+6+b.vy*.045){S.sw[i]=S.t;S.flips--;ev.push({k:'flip',i})}
  const h=touch(b,x,y,b.r+5,.2);if(h&&!b.broken&&S.t-S.sw[i]<.13&&S.t-b.fl>.25&&b.y<y+4){const o=BUMP[Math.floor(rnd(S)*3)],vy=555+rnd(S)*70,rise=Math.max(60,b.y-o.y-30),t=(vy-Math.sqrt(Math.max(900,vy*vy-2*G*rise)))/G;b.vy=-vy;b.vx=Math.max(-390,Math.min(390,(o.x-b.x)/t+(rnd(S)-.5)*110));b.fl=S.t;if(b.darts.some(d=>!d.h)){b.darts=b.darts.filter(d=>d.h);ev.push({k:'pop',x:b.x,y:b.y})}
   // A flipper scrapes away the goo it swings through.
   S.goo=S.goo.filter(o=>Math.hypot(o.x-b.x,o.y-b.y)>o.r+b.r+6);ev.push({k:'thwack',x,y})}}
 for(const p of[...S.huts,...S.pieces]){if(p.hp<=0||p.k==='mud')continue;const d=Math.hypot(b.x-p.x,b.y-p.y);
  if(p.k==='magnet'){touch(b,p.x,p.y,13+b.r,.4);continue}
  if(p.k==='mine'||p.k==='glue'){if(!p.off&&d<13+b.r){bang(S,p,ev,b);if(p.k==='mine')return}continue}
  if(p.k==='cracker'){if(d<14+b.r&&S.t>p.cd&&!dark(S)){popCracker(S,p,b,ev);if(!S.balls.includes(b))return}continue}
  if(p.k==='whirl'){if(d<22*grow(p)&&S.t>p.cd&&!dark(S)){b.hold={k:'whirl',id:p.id,t:.6,a:Math.atan2(b.y-p.y,b.x-p.x),vx:b.vx,vy:b.vy};use(S,p,20);ev.push({k:'swirl',x:p.x,y:p.y});return}continue}
  if(p.k==='portal'){if(d<17*grow(p)&&S.t>p.cd&&!dark(S)){const q=S.pieces.find(o=>o.pair===p.pair&&o!==p);if(!q)continue;const s=Math.max(260,Math.hypot(b.vx,b.vy)),a=q.a*Math.PI/180+(rnd(S)-.5)*0.6;use(S,p,20);b.x=q.x+Math.cos(a)*10;b.y=q.y+Math.sin(a)*10;b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;b.at=S.t;p.cd=q.cd=S.t+.45;if(S.mod!=='holes'||(S.warps=(S.warps||0)+1)%2){p.hp--;q.hp--}ev.push({k:'warp',x:p.x,y:p.y,u:q.x,w:q.y});return}continue}
  if(p.k==='trap'){const sn=S.t<p.snap;if(d<(sn?50:TRAPR)*grow(p)&&S.t>p.cd&&!dark(S)){if(sn||Math.hypot(b.vx,b.vy)<TRAPV*(1-.07*(lv(p)-1))){p.hp-=S.star==='trap'&&S.round<8?1:Math.max(1,1+Math.floor(S.round/8)-(lv(p)>2?1:0));p.cd=S.t+(lv(p)>2?4:1);use(S,p,0);const n=Math.round(150*times(S)/(S.star==='trap'?2:1));S.score+=n;ev.push({k:'trapped',x:p.x,y:p.y,n});gone(S,b);return}if(S.t>p.im){ev.push({k:'skim',x:p.x,y:p.y});p.im=S.t+.6}}continue}
  const R=p.k==='hut'&&S.t<p.br?DOME:p.r||0;let x=p.x,y=p.y,rad=R+b.r,face=false;if(p.k==='board'){[x,y]=near(b.x,b.y,ends(p));rad=b.r+8;const a=p.a*Math.PI/180;face=(b.x-x)*Math.sin(a)-(b.y-y)*Math.cos(a)>rad*.35}
  const h=touch(b,x,y,rad,p.k==='hut'?.5:face?.9:.35,face?0:.14);if(!h)continue;
  const hit={x:x+h.nx*R,y:y+h.ny*R,p:p.id,b:b.id};
  if(S.t<p.br){atLeast(b,h,430);p.im=S.t+.2;S.heaves++;S.juice=Math.min(1,S.juice+.2);const w=use(S,p,25);p.cd=p.br;const n=Math.round(harm(S,b,h.v)*leak(S)*(p.k==='board'?S.mod==='tramp'?0:WEAR/(1+.6*(lv(p)-1)):1)+(late(S)&&p.k==='board'?12*boil(S):0));p.hp-=n;ev.push({k:'heave',n,w,...hit});if(p.hp<=0)ev.push({k:'smash',t:p.k,x:hit.x,y:hit.y})}
  else{if(face&&!dark(S))atLeast(b,h,S.mod==='tramp'?520:430);
   if(S.t>p.im&&h.v>70){p.im=S.t+.25;const n=Math.max(1,Math.round(harm(S,b,h.v)*(p.k==='hut'?1:(face?.7:.85)*WEAR/(1+.6*(lv(p)-1)))+(late(S)&&p.k==='board'?12*boil(S):0)));p.hp-=n;if(p.k!=='hut')use(S,p,10);else if(p.hp>0&&n>5)evict(S,p,b.x,b.y,ev);ev.push({k:p.hp<=0?'smash':face?'boing':'crack',t:p.k,n,...hit})}}}
 if(b.crk&&b.ht===S.t&&S.t>b.ck&&b.hv>265){crackBall(S,b,ev);if(!S.balls.includes(b))return}
 // Nothing may hold a ball for long: if it has barely moved for two seconds the table shakes it free.
 if(Math.hypot(b.x-b.ax,b.y-b.ay)>42){b.ax=b.x;b.ay=b.y;b.at=S.t}
 if(S.t-b.at>2){b.at=S.t;b.vy=-340;b.vx=(rnd(S)-.5)*420;ev.push({k:'tilt',x:b.x,y:b.y});for(const p of S.pieces){if(p.k==='magnet'){p.cd=S.t+1.5;if(late(S)&&Math.hypot(b.x-p.x,b.y-p.y)<b.r+34)p.hp=0}if(isLine(p)){const[x,y]=near(b.x,b.y,ends(p));if(Math.hypot(b.x-x,b.y-y)<b.r+16)p.hp-=40}}}
 if(b.y>H+25){gone(S,b);ev.push({k:'out',left:S.balls.length})}}
function step(S,ev){G=S.mod==='moon'?190:300;S.t+=DT;NOW=S.t;S.goo=S.goo.filter(o=>S.t-o.b<(S.mod==='goo'?12:5));
 if(S.balls.some(b=>!b.hold))S.heat=Math.max(0,S.heat-.4*DT);
 for(const b of[...S.balls])if(S.balls.includes(b))stepBall(S,b,ev);
 for(const b of[...S.balls])if(b.fz&&S.t>=b.fz&&S.balls.includes(b))cannon(S,b,ev);
 if(S.q.length){const due=S.q.filter(e=>S.t>=e.t);if(due.length){S.q=S.q.filter(e=>S.t<e.t);for(const e of due){const p=S.pieces.find(p=>p.id===e.id&&p.hp>0);if(p&&S.t>p.cd)popCracker(S,p,S.balls.find(b=>!b.hold&&Math.hypot(b.x-p.x,b.y-p.y)<72+b.r),ev)}}}
 if(S.mod==='mines')for(const p of S.pieces)if(p.off&&p.k==='mine'&&S.t>p.re){p.off=0;ev.push({k:'rearm',x:p.x,y:p.y})}
 folk(S,ev);if(S.shots.length)stepShots(S,ev);
 for(let i=0;i<S.balls.length;i++)for(let j=i+1;j<S.balls.length;j++){const a=S.balls[i],b=S.balls[j];if(a.hold||b.hold)continue;let x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1,o=a.r+b.r-d;if(o<=0)continue;x/=d;y/=d;a.x-=x*o/2;a.y-=y*o/2;b.x+=x*o/2;b.y+=y*o/2;const v=(a.vx-b.vx)*x+(a.vy-b.vy)*y;if(v>0){a.vx-=v*x;a.vy-=v*y;b.vx+=v*x;b.vy+=v*y;if(v>80)ev.push({k:'clack',x:a.x+x*a.r,y:a.y+y*a.r})}}
 for(const p of S.pieces)if(p.hp<=0&&isLine(p))free2(S,p,ev);
 S.pieces=S.pieces.filter(p=>p.hp>0);
 if(!S.huts.some(h=>h.hp>0)){S.phase='lost';S.balls=[];ev.push({k:'lost'});return}
 if(S.t>OVER&&S.t-DT<=OVER){S.flips=0;ev.push({k:'overtime'})}if(S.t>75)S.balls=[];
 if(!S.balls.length)done(S,ev)}
function done(S,ev){if(bossFor(S.round)&&S.t>.5){S.score+=1000;S.scrap+=3;ev.push({k:'bossdown'})}S.score+=50*S.huts.filter(h=>h.hp>0).length;S.round++;S.phase='build';S.scrap+=INCOME;settleFolk(S);
 S.pieces=S.pieces.filter(p=>p.k!=='mud'&&p.k!=='magnet'||--p.hp>0);for(const p of S.pieces)if(isLine(p))p.hp=Math.min(FULL,p.hp+Math.max(15,36-S.round));aim(S);ev.push({k:'drain'})}
// The moment to brace gets shorter, and even a perfect heave lets some of a heavy ball through.
const braceFor=S=>Math.max(.5,BRACE-.0125*S.round),leak=S=>Math.min(.6,LEAK0+LEAK1*S.round);
function brace(S,p){if(S.t<p.cd||dark(S)||p.k==='hut'&&!p.n)return false;p.br=S.t+braceFor(S);p.cd=p.br+REST;return true}
// One move between balls: add a piece, boost one, or move one. snap remembers the table so the move can be taken back.
const offered=S=>S.tray||Object.keys(COST),real=k=>k==='maw'?'trap':k;
function mark(S,t,id){if(S.draft)return;if(!S.mv)S.snap=JSON.stringify([S.pieces,S.scrap,S.nid]);S.mv={t,id}}
function undo(S){if(!S.snap)return false;[S.pieces,S.scrap,S.nid]=JSON.parse(S.snap);S.snap=S.mv=null;return true}
const bprice=(S,p)=>price(S,p.k)*(lv(p)>1&&!p.star?2:1),boostable=(S,p)=>!S.mv&&!S.draft&&S.scrap>=bprice(S,p)&&offered(S).includes(p.k)&&(lv(p)<LVL||p.hp<full(p));
function boost(S,p){if(!boostable(S,p))return false;mark(S,'boost',p.id);S.scrap-=bprice(S,p);for(const q of S.pieces)if(q===p||p.pair&&q.pair===p.pair){q.lvl=Math.min(LVL,lv(q)+1);q.hp=full(q)}return true}
const copy=S=>JSON.parse(JSON.stringify(S));
// The next thing each ball will strike that the critters can brace. Used for the closing rings.
function predict(S,max){const T=copy(S);for(const p of[...T.pieces,...T.huts])if(canBrace(p))p.br=p.im=-9;const out=[],seen=new Set();
 for(let t=0;t<max&&T.phase==='play';t+=DT){const ev=[];step(T,ev);for(const e of ev)if(e.p&&!seen.has(e.b)){seen.add(e.b);if(!out.some(o=>o.id===e.p))out.push({id:e.p,t})}if(seen.size&&T.balls.every(b=>seen.has(b.id)))break}NOW=S.t;return out}
const spots=p=>{if(!isLine(p))return[[p.x,p.y]];const e=ends(p);return[0,.25,.5,.75,1].map(t=>[e[0]+(e[2]-e[0])*t,e[1]+(e[3]-e[1])*t])};
const TRAPS=2,PORTY=525,packed=(S,k,id)=>real(k)==='trap'&&S.star!=='trap'&&S.pieces.filter(p=>p.k==='trap'&&p.id!==id).length>=TRAPS;
function fits(S,q){if(packed(S,q.k,q.id)||q.k==='portal'&&q.y>PORTY)return false;const R=RADP[q.k]*grow(q);if(q.y<100||q.y>626||q.x<22||q.x>TW-22)return false;
 return spots(q).every(([x,y])=>[...RAILS,...SLING].every(r=>{const[u,v]=near(x,y,r);return Math.hypot(x-u,y-v)>R+2})&&BUMP.every(o=>Math.hypot(x-o.x,y-o.y)>o.r+R+6)&&Math.hypot(x-HOLE.x,y-HOLE.y)>HOLE.r+R+6&&[[168,642,232,668],[362,642,298,668]].every(r=>{const[u,v]=near(x,y,r);return Math.hypot(x-u,y-v)>R+34})
  &&[...S.huts.filter(h=>h.hp>0),...S.pieces].every(p=>p.id===q.id||(q.k==='mud'||p.k==='mud')&&!(q.k==='mud'&&p.k==='mud')&&p.k!=='hut'||spots(p).every(([u,v])=>Math.hypot(x-u,y-v)>(p.k==='mud'&&q.k==='mud'?40:q.k==='mud'?20:R+(p.k==='hut'?RADP.hut:RADP[p.k]*grow(p))+1))))}
