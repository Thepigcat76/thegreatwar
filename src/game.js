// ================= GAME RULES =================
const POW={
 IL:{n:'Kingdom of Israel',c:'#3fb6d9',f:'E'},GB:{n:'British Empire',c:'#d64545',f:'E'},FR:{n:'France',c:'#4f78c9',f:'E'},RU:{n:'Russian Empire',c:'#4f9d5d',f:'E'},
 DE:{n:'German Empire',c:'#5d6468',f:'C'},AH:{n:'Austria-Hungary',c:'#d4a72c',f:'C'},OT:{n:'Ottoman Empire',c:'#8a46a8',f:'C'},
 BE:{n:'Belgium',c:'#e8833a',f:'E',minor:1},SR:{n:'Serbia',c:'#a8724a',f:'E',minor:1},IT:{n:'Italy',c:'#5fc4a0',f:'E',minor:1},
 BG:{n:'Bulgaria',c:'#9a8f2a',f:'C',minor:1},RO:{n:'Romania',c:'#d48ab0',f:'E',minor:1}};
const MAJORS=['IL','GB','FR','RU','DE','AH','OT'];
const BLURB={IL:'Industrial Levant power. Hold the line against the Ottomans and strike north.',GB:'Wealthy island empire, guarding Egypt and the Channel.',FR:'Stop the German attack on Paris.',RU:'Vast and slow. Two fronts and revolution looming.',DE:'Strongest army, fighting on two fronts. A tougher start.',AH:'Squeezed between Serbia, Russia and soon Italy. A tougher start.',OT:'Huge empire pressed by Russia, Britain and Israel. A tougher start.'};
const Q={DE:1.7,GB:.95,FR:1.0,IL:1.15,AH:1.25,OT:1.2,RU:.75,BE:.9,SR:1,IT:.8,BG:1.05,RO:.8};
const ORDER=['DE','FR','GB','AH','RU','BE','SR','OT','IL','IT','BG','RO'];
const NEUTRAL='#c4bca9';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const LAST=51,EXT=48;
// National character: passive stats, an advantage, a disadvantage and an activated superpower (cd = turns between uses).
const TR={
 IL:{rc:2,up:7,adv:['Citizen army','Divisions cost 2 gold instead of 3'],dis:['Small population','Upkeep is 1 gold per 7 divisions, not 10'],
     sp:{n:'Space Laser',d:'This turn your attacks are 50% stronger and ignore all trenches',cd:6}},
 GB:{rc:4,inc:1.15,land:.9,start:{navy:3},adv:['Rule Britannia','Starts with Navy 3; landings only −10%; +15% income from the Empire'],dis:['Volunteer army','Divisions cost 4 gold'],
     sp:{n:'Imperial Levy',d:'8 colonial divisions arrive in the selected province',cd:8,target:1}},
 FR:{fort:.5,def:1.1,up:8,adv:['Fortress France','Trenches cost half; defenders +10%'],dis:['Bled white','Upkeep is 1 gold per 8 divisions'],
     sp:{n:'They Shall Not Pass',d:'Until your next turn, all your provinces defend 50% harder',cd:6}},
 RU:{rc:2,free:1,tech:1.3,adv:['Russian Steamroller','Divisions cost 2 gold; +1 free division every turn'],dis:['Backward and badly led','Weak troops; research costs 30% more'],
     sp:{n:'Brusilov Offensive',d:'This turn your attacks are 25% stronger',cd:7}},
 DE:{start:{art:1},adv:['Great General Staff','Best troops in Europe; starts with Artillery 1'],dis:['Blockaded','The Royal Navy cuts income 15% from late 1914'],
     sp:{n:'Stormtroopers',d:'This turn your attacks are 20% stronger and ignore 2 trench levels',cd:6}},
 AH:{def:1.15,atk:.9,adv:['Alpine fortresses','Defenders +15%'],dis:['Empire of many peoples','Attacks 10% weaker'],
     sp:{n:'Call on Berlin',d:'6 German divisions arrive in the selected province',cd:8,target:1}},
 OT:{cut:.8,tech:1.3,adv:['Vast and rugged','Cut-off provinces lose only 20%; landings against you are 20% weaker'],dis:['Sick man of Europe','Research costs 30% more'],
     sp:{n:'Holy War',d:'+1 division in every Ottoman province',cd:10}}};
const RC=p=>TR[p]?.rc??3;
// Terrain: d = defender multiplier, a = attacker multiplier
const TERR={P:{n:'Plains',d:1,a:1,e:'Open ground, no bonus'},M:{n:'Mountains',d:1.35,a:1,e:'Defenders +35%'},H:{n:'Hills & forest',d:1.15,a:1,e:'Defenders +15%'},
  W:{n:'Marshes',d:1.2,a:1,e:'Defenders +20%'},D:{n:'Desert',d:1,a:.85,e:'Attackers −15% (heat, no water)'}};
const TMAP={M:'sco tyr bos trn kar erz tif alb swi nor tre gal',H:'ver als lie pra kra lem siv ank kon ada hai jer amm var sof nis zag lyo flo nap sic sar msl ath tes cre mar',
  W:'brl vol min epr',D:'sin bee aqa hej dez bag bas lib cyr ara per cai'};
const RES={coal:{n:'Coal',e:'+1 gold per turn',k:'ruh sil lil nen mid kha sax hai'},oil:{n:'Oil',e:'+2 gold per turn',k:'bak msl buc'},grain:{n:'Grain',e:'Feeds 3 divisions (less upkeep)',k:'kie ode bud bes cai mol pos amm'}};
const terr=i=>{for(const t in TMAP)if(TMAP[t].split(' ').includes(PROV[i][0]))return t;return 'P'};
const res=i=>{for(const r in RES)if(RES[r].k.split(' ').includes(PROV[i][0]))return r;return null};
const resCount=(p,r)=>S.prov.reduce((s,x,i)=>s+(x.o===p&&res(i)===r?1:0),0);
// Difficulty: applies to every country at war with you
const DIFF={easy:{n:'Easy',inc:1,cmb:1,need:0,troop:0,d:'The original balance.'},medium:{n:'Medium',inc:1.06,cmb:1.02,need:-.05,troop:.05,d:'Enemies get +6% gold, +5% starting troops, +2% in battle and attack a little more boldly.'},
  hard:{n:'Hard',inc:1.12,cmb:1.04,need:-.1,troop:.12,d:'Enemies get +12% gold, +12% starting troops, +4% in battle and attack more aggressively.'}};
let diffPick='easy';
const DF=()=>DIFF[S.diff||'easy'];
const hostile=p=>S.me&&enemy(p,S.me);
const bf=(p,k)=>{const b=S.buff?.[p];return b&&S.turn<=b.until&&b[k]!==undefined?b[k]:k==='ign'?0:1};
const navF=(p,j)=>(TR[p]?.land??.7)*(S.prov[j]?.o==='OT'?.8:1);
const lastT=()=>S.last||LAST,endYear=()=>1914+Math.floor((7+lastT())/12);
const fortCost=(f,p)=>Math.ceil((4+2*f)*(TR[p]?.fort??1)),techCost=l=>20+10*l;
let phase='',M,S,pick='IL',V=null,REC=null,SURQ=[],NEWS=[],busy=false,aiming=false,airSel=-1,skip=false,tab='prov',seenLog=0,anim=true;
const $=i=>document.getElementById(i);
const sleep=ms=>new Promise(r=>setTimeout(r,skip?Math.min(ms,30):ms));
// Game modes. 'war' = the historical sides in POW. 'faith' = Catholic Europe, Orthodox Europe, and Protestant Europe with
// the Muslim and Jewish countries, all three at war with each other: everyone fights from the start and the historical events are off.
const MODES={war:{n:'Great War',d:'The Entente against the Central Powers, with the historical events.'},
  faith:{n:'War of Faiths',d:'Three sides, all at war: Catholic Europe led by the Vatican (which rules Italy), Orthodox Europe led by Russia, and Protestant Europe with the Muslim and Jewish countries. The Catholic and Orthodox sides get extra troops and income to keep it fair.',
    side:{FR:'K',AH:'K',IT:'K',BE:'K',RU:'O',SR:'O',BG:'O',RO:'O',GB:'P',DE:'P',OT:'P',IL:'P'},
    blurb:{IT:'The Pope rules all of Italy. Catholic allies on your land borders, enemies across the Mediterranean.',IL:'Safe behind your Ottoman allies. Starts with Navy 2 to strike across the sea.',GB:'Wealthy island empire facing France across the Channel. Hold Egypt.',FR:'Britain to the north, Germany to the east. A tougher start.',RU:'Vast and slow. Germany and Austria-Hungary to the west, the Ottomans to the south.',DE:'Strongest army, surrounded by France, Austria-Hungary and Russia. A tougher start.',AH:'Germany to the north, Russia and the Balkans to the east. A tougher start.',OT:'Huge empire holding the straits and the Caucasus against Russia and Bulgaria.'},
    troops:{K:1.3,O:1.2},inc:{K:1.4,O:1.35}, // starting troops and income per side, tuned with AI-only games

    pow:{IT:{n:'Vatican',minor:0}},majors:['IT'],
    tr:{IT:{inc:1.25,start:{navy:2},adv:["Peter's Pence",'+25% income from the faithful; starts with Navy 2'],dis:['Few soldiers','Weak troops, like the Italian army they came from'],
      sp:{n:'Crusade',d:'This turn attacks by you and all your allies are 25% stronger',cd:8}},IL:{start:{navy:2}},AH:{sp:{n:'Call on Rome',d:'6 papal divisions arrive in the selected province',cd:8,target:1}},DE:{dis:['Blockaded','The Catholic fleets cut income 15% from late 1914']}}}};
const TR0={...TR},POW0={...POW},MAJORS0=[...MAJORS];let modePick='war';
const sideOf=(p,m)=>MODES[m]?.side?.[p]??POW[p]?.f;
function setMode(m){const o=MODES[m]||{};
  for(const p in POW0){POW[p]={...POW0[p],...o.pow?.[p]};if(TR0[p]||o.tr?.[p])TR[p]={...TR0[p],...o.tr?.[p]};else delete TR[p]}
  MAJORS.splice(0,MAJORS.length,...MAJORS0,...(o.majors||[]))}
// Side a nation fights on: 'E'ntente, 'C'entral Powers ('K', 'O' and 'P' in the faith mode), 'L' once it has joined the league of smaller nations,
// or 'X' for a player abandoned by everyone after too many betrayals.
const fac=o=>S?.outcast&&o===S.me?'X':S?.league?.includes(o)?'L':sideOf(o,S?.mode);
const SIDE={E:'Entente',C:'Central Powers',L:'League of Smaller Nations',X:'Standing alone',K:'Catholic Europe',O:'Orthodox Europe',P:'Protestant, Muslim and Jewish alliance'};
const act=o=>S.act[o]===true;
const fkey=(a,b)=>[a,b].sort().join('|');
const enemy=(a,b)=>act(a)&&act(b)&&a!==b&&(fac(a)!==fac(b)||!!S.feud?.[fkey(a,b)]);
const ally=(a,b)=>act(a)&&act(b)&&a!==b&&!enemy(a,b);
const dateOf=t=>{const m=7+t;return MONTHS[m%12]+' '+(1914+Math.floor(m/12))};
const owned=p=>S.prov.map((x,i)=>x.o===p?i:-1).filter(i=>i>=0);
const upkeep=p=>{let t=0;for(const x of S.prov)if(x.o===p)t+=x.t;return Math.floor(Math.max(0,t-3*resCount(p,'grain'))/(TR[p]?.up??10))};
function grossIncome(p){let g=2;S.prov.forEach((x,i)=>{if(x.o===p)g+=(PROV[i][5]||0)+(res(i)==='coal'?1:res(i)==='oil'?2:0)});if(hostile(p))g*=DF().inc;g*=(1+.15*tl(p,'ind'))*(TR[p]?.inc??1);
  if((p==='DE'||p==='AH'&&S.mode!=='faith')&&S.turn>=3)g*=.85;if(POW[p].f==='E'&&S.us)g*=1.2;g*=MODES[S.mode]?.inc?.[fac(p)]??1;return Math.round(g)}
const income=p=>Math.max(2,grossIncome(p)-upkeep(p));
const TECH=[
 {k:'art',n:'Artillery',max:3,d:'Every attack +12%'},
 {k:'ind',n:'War industry',max:3,d:'Income +15%'},
 {k:'arms',n:'Weapons industry',max:3,d:'+1 free division at your capital every turn'},
 {k:'mg',n:'Machine guns',max:3,d:'All your defenders +10%'},
 {k:'navy',n:'Navy',max:3,d:'Land troops on coasts in the same sea; +80 range per level'},
 {k:'air',n:'Aircraft',max:2,from:12,d:'Attack and defence +7%; 2 flights a turn, each carrying up to 3 troops deep behind enemy lines and ignoring trenches'},
 {k:'aa',n:'Anti-aircraft guns',max:2,from:18,d:'Enemy flights over your land are 15% more likely to be shot down'},
 {k:'tank',n:'Tanks',max:2,from:24,d:'Attack +15% and ignore 1 trench level'},
 {k:'med',n:'Field hospitals',max:2,from:30,d:'15% of the troops you lose in battle return to your capital next turn'}];
const tl=(p,k)=>S.tech?.[p]?.[k]||0;
const tcost=(k,l,p)=>Math.round((20+10*l+(k==='tank'?10:0))*(TR[p]?.tech??1));
const canTech=(p,t)=>tl(p,t.k)<t.max&&S.turn>=(t.from||0)&&S.gold[p]>=tcost(t.k,tl(p,t.k),p);
function buyTech(p,t){S.gold[p]-=tcost(t.k,tl(p,t.k),p);S.tech[p][t.k]=tl(p,t.k)+1}
const atkE=p=>(hostile(p)?DF().cmb:1)*Q[p]*(TR[p]?.atk??1)*bf(p,'atk')*(1+.12*tl(p,'art'))*(1+.07*tl(p,'air'))*(1+.15*tl(p,'tank'));
function supplied(o){const P=S.prov,src=[];P.forEach((x,i)=>{if(x.o===o&&PROV[i][7]&&PROV[i][4]===o)src.push(i)});
  if(!src.length)P.forEach((x,i)=>{if(x.o===o&&(PROV[i][5]||0)>=2)src.push(i)});
  const seen=new Set(src),q=src.slice();let navy=!navRange(o);
  while(q.length){const i=q.shift();
    if(!navy&&M.coast.has(i)){navy=true;P.forEach((x,k)=>{if(x.o===o&&M.coast.has(k)&&!seen.has(k)){seen.add(k);q.push(k)}})}
    for(const j of M.adj[i]){if(seen.has(j))continue;const w=P[j].o;if(w===o||ally(w,o)){seen.add(j);q.push(j)}}}
  return seen}
const cut=i=>{const o=S.prov[i].o;return act(o)&&!supplied(o).has(i)};
function cutSet(){const r=new Set(),c={};S.prov.forEach((x,i)=>{if(!act(x.o))return;c[x.o]=c[x.o]||supplied(x.o);if(!c[x.o].has(i))r.add(i)});return r}
// Trenches: TRENCH defence per level. Attacks by air land behind them and ignore them completely.
const TRENCH=.1;
const defE=(i,p,nav)=>{const x=S.prov[i],f=nav==='air'?0:Math.max(0,x.f-(p?Math.max(tl(p,'tank'),bf(p,'ign')):0));return (hostile(x.o)?DF().cmb:1)*TERR[terr(i)].d*(p?1/TERR[terr(i)].a:1)*(cut(i)?(TR[x.o]?.cut??.6):1)*1.8*Q[x.o]*(TR[x.o]?.def??1)*bf(x.o,'def')*(1+TRENCH*f)*(PROV[i][7]?1.3:1)*(1+.1*tl(x.o,'mg'))*(1+.07*tl(x.o,'air'))};
function fight(a,d,ae,de,tr){const a0=a;let r=0;while(a>0&&d>0&&r<400){r++;if(Math.random()<ae/(ae+de)){d--;tr&&tr.push(1)}else{a--;tr&&tr.push(0)}if(a<=a0*.35&&d>0)break}return[a,d]}
// Exact chance that fight() is won: the defender must lose all d before the attacker loses L (falls to 35% and retreats).
function winP(a,d,p){const L=a-Math.floor(a*.35);let t=p**d,w=0;for(let k=0;k<L;k++){w+=t;t*=(d+k)/(k+1)*(1-p)}return Math.min(1,w)}
// Ways to travel, passed around as `nav`: false = by land or lane, true = naval landing, 'air' = flight.
const wayF=(p,i,nav)=>nav===true?navF(p,i):1;
// Aircraft: AIRCAP troops per flight, 2 flights a turn per research level. Over enemy land the whole flight can be shot down.
const AIRCAP=3;
const airRange=p=>tl(p,'air')?200+200*tl(p,'air'):0;
const airLeft=p=>Math.max(0,2*tl(p,'air')-(S.flights?.[p]||0));
const shotP=(p,j)=>{const o=S.prov[j].o;return o===p?0:Math.min(.75,Math.max(.1,.2+.1*tl(o,'air')+.15*tl(o,'aa')-.05*(tl(p,'air')-1)))};
function airTargets(s){const p=S.prov[s].o,R=airRange(p),a=M.site[s];
  return PROV.map((_,j)=>j).filter(j=>j!==s&&(S.prov[j].o===p||enemy(p,S.prov[j].o))&&Math.hypot(M.site[j][0]-a[0],M.site[j][1]-a[1])<=R)}
function odds(a,i,p,nav){const d=S.prov[i].t,up=nav==='air'?1-shotP(p,i):1;if(a<=0)return 0;if(d<=0)return up;const ae=atkE(p)*wayF(p,i,nav),de=defE(i,p,nav);return up*winP(a,d,ae/(ae+de))}
const oddsCol=o=>o>=.65?'var(--good)':o>=.4?'var(--amber)':'var(--bad)';
const oddsWord=o=>o>=.9?'Almost certain':o>=.65?'Likely win':o>=.4?'Even fight':o>=.15?'Unlikely':'Hopeless';

function newGame(me,mode=modePick){
  setMode(mode);S={mode,feud:{},league:null,outcast:false,me,turn:0,sel:-1,amt:'all',us:false,over:null,log:[],gold:{},tech:{},act:{},start:{},flee:{},
     stats:{won:0,lost:0,killed:0,dead:0,taken:0,fell:0},
     prov:PROV.map(p=>({o:p[4],t:p[6]||0,r:p[6]||0,f:0}))};
  for(const k in POW){S.act[k]=mode==='faith'||!['IT','BG','RO'].includes(k);S.gold[k]=POW[k].minor?4:fac(k)==='C'?18:12;S.tech[k]={art:0,ind:0,arms:0,mg:0,air:0,aa:0,tank:0,med:0,navy:k==='GB'?2:['FR','IT','DE'].includes(k)?1:0};Object.assign(S.tech[k],TR[k]?.start||{})}
  S.sp={};S.buff={};S.undo=[];S.flights={};aiming=false;airSel=-1;
  S.gold[me]=15;
  for(const k in POW)S.start[k]=owned(k).length;
  PROV.forEach((q,i)=>{if(q[7])S.prov[i].f=1});
  for(const key of ['ver','als','lie','bel','dam','erz','kar','lem','war','epr','hai'])S.prov[M.id[key]].f=1;
  const tm=MODES[mode].troops;if(tm)S.prov.forEach(x=>{const k=tm[fac(x.o)];if(k){x.t=Math.round(x.t*k);x.r=x.t}});
  S.diff=diffPick;const tb=DIFF[S.diff].troop;
  if(tb)S.prov.forEach(x=>{if(hostile(x.o)){x.t=Math.round(x.t*(1+tb));x.r=x.t}});
  log(`War is declared. You lead the ${POW[me].n}.`,'');
  if(me==='IL'&&mode==='war')log('The Ottoman army gathers at Damascus. Hold Haifa and Gilead.','');
  tab='prov';seenLog=S.log.length;
}
function log(m,k){S.log.unshift({t:S.turn,m,k:k||''});if(S.log.length>80)S.log.length=80}
function news(m,k,s){log(s?`${m}. ${s}`:m,k);NEWS.push({m,k,s})}

function capitulate(def,by){
  const win=Object.keys(POW).filter(p=>enemy(p,def)).sort((x,y)=>(y===S.me)-(x===S.me));
  const own={},q=[];
  for(const p of win)S.prov.forEach((x,i)=>{if(x.o===p&&own[i]===undefined){own[i]=p;q.push(i)}});
  while(q.length){const i=q.shift();for(const j of M.adj[i])if(own[j]===undefined&&act(S.prov[j].o)||own[j]===undefined&&S.prov[j].o===def){own[j]=own[i];q.push(j)}}
  S.act[def]='out';const idx=[],to={},share={};
  S.prov.forEach((x,i)=>{if(x.o===def){const p=own[i]||by;x.o=p;x.t=Math.min(x.t,1);x.r=0;idx.push(i);to[i]=p;share[p]=(share[p]||0)+1}});
  const myF=fac(S.me),parts=Object.entries(share).sort((a,b)=>b[1]-a[1]).map(([p,n])=>`${p===S.me?'you':POW[p].n} ${n}`).join(', ');
  log(`${POW[def].n} has surrendered. Its provinces are divided: ${parts}.`,def===S.me||enemy(S.me,by)?'bad':'good');
  const ev={k:'surr',def,by,idx,to,share};
  if(REC)REC.push(ev);else SURQ.push(ev);
}
function surrender(def){
  if(!act(def))return;
  const c=PROV.findIndex(q=>q[4]===def&&q[7]),holder=S.prov[c].o,n=owned(def).length;
  if(holder!==def&&(n<S.start[def]*.6||n<=1))capitulate(def,holder);
  else if(holder!==def&&!S.flee[def]){S.flee[def]=1;log(`${POW[def].n} has lost ${PROV[c][1]} but fights on.`,fac(def)===fac(S.me)?'bad':'good')}
}
// Field hospitals: wounded collect in S.med as fractions; whole divisions return in reinforce().
function treat(p,lost){const l=tl(p,'med');if(l&&lost>0){S.med||={};S.med[p]=(S.med[p]||0)+lost*.15*l}}
// Start of turn: free divisions and recovered wounded arrive at p's capital, or its most industrial province if that is lost.
function reinforce(p){
  const w=Math.floor((S.med?.[p]||0)+1e-9),n=tl(p,'arms')+(TR[p]?.free||0)+w;if(!n)return;
  const c=owned(p).sort((x,y)=>(PROV[y][7]&&PROV[y][4]===p)-(PROV[x][7]&&PROV[x][4]===p)||(PROV[y][5]||0)-(PROV[x][5]||0))[0];if(c===undefined)return;
  S.prov[c].t+=n;if(w){S.med[p]-=w;if(p===S.me)log(`Field hospitals: ${w} division${w>1?'s':''} recovered at ${PROV[c][1]}.`,'good')}}
function move(p,from,to,n,nav){
  const A=S.prov[from],D=S.prov[to];if(n<=0||n>Math.min(A.r,A.t))return null;
  A.t-=n;A.r-=n;const air=nav==='air';if(air)(S.flights||={})[p]=(S.flights[p]||0)+1;
  if(D.o===p){D.t+=n;return{type:'move'}}
  const wasCut=cut(to),def=D.o,d0=D.t,fort=D.f,shot=air&&Math.random()<shotP(p,to),tr=[],[a,d]=shot?[0,d0]:fight(n,d0,atkE(p)*wayF(p,to,nav),defE(to,p,nav),tr);
  const res={k:'battle',type:'battle',p,def,from,to,a0:n,d0,fort,lostA:n-a,lostD:d0-d,won:!shot&&d<=0,shot,tr,cut:wasCut,nav:nav||false,sp:atkPower(p),guard:guardPower(def)};
  if(!shot)treat(p,res.lostA);treat(def,res.lostD);
  if(res.won){D.o=p;D.t=a;D.r=0;D.f=Math.max(0,D.f-1)}else{D.t=d;D.r=Math.min(D.r,d);A.t+=a}
  A.r=Math.max(0,Math.min(A.r,A.t));
  res.after=[{o:A.o,t:A.t,f:A.f},{o:D.o,t:D.t,f:D.f}];
  if(def===S.me&&p!==S.me){S.stats.dead+=res.lostD;S.stats.killed+=res.lostA;if(res.won)S.stats.fell++}
  if(REC)REC.push(res);
  if(res.won)surrender(def);
  return res;
}

// ================= AI =================
// How much of p's country hangs on each province: value of provinces that would lose supply if it fell.
const spReady=p=>TR[p]?.sp&&act(p)&&S.turn>=(S.sp?.[p]??0);
function useSP(p,target){
  const sp=TR[p].sp,t=S.turn;S.sp=S.sp||{};S.buff=S.buff||{};S.sp[p]=t+sp.cd;
  if(p==='IL')S.buff[p]={atk:1.5,ign:9,until:t};
  if(p==='RU')S.buff[p]={atk:1.25,until:t};
  if(p==='DE')S.buff[p]={atk:1.2,ign:2,until:t};
  if(p==='FR')S.buff[p]={def:1.5,until:p===S.me?t:t+1};
  // Crusade also covers allies; `by` marks a buff that came from someone else's superpower.
  if(p==='IT')for(const q in POW)if(q===p||ally(p,q)){const b=S.buff[q];if(q===p||!b||b.until<t)S.buff[q]={atk:1.25,until:p===S.me?t:t+1,...(q===p?{}:{by:sp.n})}}
  if(p==='GB')S.prov[target].t+=8;
  if(p==='AH')S.prov[target].t+=6;
  if(p==='OT')S.prov.forEach(x=>{if(x.o==='OT')x.t++});
  const where=sp.target?` at ${PROV[target][1]}`:'';
  log(`${POW[p].n}: ${sp.n}${where}! ${sp.d}.`,p===S.me||ally(S.me,p)?'good':'bad');
  if(REC)REC.push({k:'sp',p,target});
}
// For each of p's coastal provinces: enemy troops (with landing penalty) that could reach it by sea.
function navalThreat(p){const t={};S.prov.forEach((x,e)=>{const o=x.o;if(!enemy(p,o)||!navRange(o)||!M.basin[e].length||x.t<=0)return;
  for(const j of navTargets(e))if(S.prov[j].o===p)t[j]=(t[j]||0)+x.t*.7});return t}
function critical(p){const base=supplied(p),mine=owned(p),w={};
  for(const i of mine){if(PROV[i][7]&&PROV[i][4]===p){w[i]=30;continue}
    const o=S.prov[i].o;S.prov[i].o='N';const s=supplied(p);S.prov[i].o=o;
    let c=0;for(const j of mine)if(j!==i&&base.has(j)&&!s.has(j))c+=1+(PROV[j][5]||0);w[i]=c}
  return w}
// One flight a turn at most, when a small force has a fair chance: weakly held provinces, preferring industry and capitals.
function aiFly(p){
  if(!airLeft(p)||Math.random()<.5)return;
  const src=owned(p).map(i=>{const x=S.prov[i],front=M.adj[i].some(j=>enemy(p,S.prov[j].o));return[i,Math.min(AIRCAP,front?Math.floor(x.r*.3):Math.min(x.r,x.t-(PROV[i][7]?5:1)))]}).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const memo={};let b=null,bs=0;
  for(const[i,n]of src)for(const j of airTargets(i)){const o=memo[n+'|'+j]??=odds(n,j,p,'air'),v=o*(1+(PROV[j][5]||0)*.15+(PROV[j][7]?.5:0));if(o>=.5&&v>bs){bs=v;b=[i,j,n]}}
  if(!b)return;
  const[i,j,n]=b,def=S.prov[j].o,r=move(p,i,j,n,'air');if(!r)return;
  if(r.shot){if(def===S.me)log(`Your troops at ${PROV[j][1]} shot down a ${POW[p].n} transport (${n} divisions lost).`.replace('(1 divisions','(1 division'),'good')}
  else if(r.won)log(`${POW[p].n} landed by air and took ${PROV[j][1]} from ${POW[def].n}.`,fac(def)===fac(S.me)?'bad':fac(p)===fac(S.me)?'good':'');
  else if(def===S.me)log(`Your troops at ${PROV[j][1]} beat off an air landing by ${POW[p].n} (they lost ${r.lostA}, you lost ${r.lostD}).`,'good');
}
function ai(p){
  const mine=owned(p);if(!mine.length)return;
  const W=critical(p),crit=i=>Math.min(W[i]||0,12),sup=supplied(p),pocket=new Set(mine.filter(i=>!sup.has(i)));
  // enemy fleets: troops that could land on each of our coasts
  const navThr=navalThreat(p);
  const threat=i=>M.adj[i].reduce((s,j)=>s+(enemy(p,S.prov[j].o)?S.prov[j].t:0),0)+(navThr[i]||0)*.6;
  const front=mine.filter(i=>M.adj[i].some(j=>enemy(p,S.prov[j].o))||navThr[i]>0);
  if(spReady(p)&&front.length&&Math.random()<.6){const tg=front.slice().sort((a,b)=>threat(b)-threat(a))[0];
    if(!['FR','GB','AH'].includes(p)||threat(tg)>S.prov[tg].t*.8)useSP(p,tg)}
  const flak=Object.keys(POW).some(q=>enemy(p,q)&&tl(q,'air')); // no use for anti-aircraft guns until an enemy flies
  for(const t of TECH.filter(t=>t.k!=='aa'||flak).sort(()=>Math.random()-.5))if(S.gold[p]>=tcost(t.k,tl(p,t.k),p)+6&&canTech(p,t)&&Math.random()<.3){buyTech(p,t);break}

  for(const i of front.slice().sort((a,b)=>threat(b)+crit(b)-threat(a)-crit(a))){const x=S.prov[i];
    if(threat(i)>x.t*(crit(i)?1.4:1.1)&&x.f<2&&S.gold[p]>=fortCost(x.f,p)+RC(p)*2&&Math.random()<.5){S.gold[p]-=fortCost(x.f,p);x.f++}}
  const pool=front.length?front:[mine.find(i=>PROV[i][7])??mine[0]];
  const cap=mine.find(i=>PROV[i][7]);
  while(cap!==undefined&&S.prov[cap].t<5&&S.gold[p]>=RC(p)){S.gold[p]-=RC(p);S.prov[cap].t++}
  const add={};
  while(S.gold[p]>=RC(p)){S.gold[p]-=RC(p);
    let best=pool[0],bv=-1e9;for(const i of pool){const v=threat(i)*1.1-S.prov[i].t-(add[i]||0)*1.5+Math.random()*2+(PROV[i][7]?2:0)+crit(i)*.45;if(v>bv){bv=v;best=i}}
    S.prov[best].t++;add[best]=(add[best]||0)+1}
  let landings=0;
  for(const i of mine.sort(()=>Math.random()-.5)){
    const x=S.prov[i];if(x.o!==p||x.r<=0)continue;
    let best=-1,bs=0,bnav=false;
    const cand=landings<2?reach(i):M.adj[i];
    for(const j of cand){const y=S.prov[j];if(!enemy(p,y.o))continue;const nv=isNav(i,j);
      const sc=(y.t===0?99:x.r*atkE(p)*(nv?navF(p,j):1)/(y.t*defE(j,p))+(PROV[j][7]?.25:0))+(M.adj[j].some(k=>pocket.has(k))?.4:0)-(nv?.25:0);if(sc>bs){bs=sc;best=j;bnav=nv}}
    const c=crit(i),need=1.75+c*.1+(hostile(p)?DF().need:0);
    if(best<0||bs<need)continue;
    const others=M.adj[i].some(j=>j!==best&&enemy(p,S.prov[j].o))||navThr[i]>0;
    // keep a garrison able to hold this province, more when much of the country depends on it
    const oth=M.adj[i].reduce((s,j)=>s+(j!==best&&enemy(p,S.prov[j].o)?S.prov[j].t*atkE(S.prov[j].o):0),0)+(navThr[i]||0)*.6;
    let keep=others?Math.ceil(x.r*.3):0;
    if(c>0&&oth>0)keep=Math.max(keep,Math.ceil(oth*(1+c*.05)/(defE(i)/1.15)));
    const n=Math.min(x.r,x.t-keep);
    if(n<=0)continue;
    const y=S.prov[best];if(y.t>0&&n*atkE(p)*(bnav?navF(p,best):1)/(y.t*defE(best,p))+(PROV[best][7]?.25:0)+(M.adj[best].some(k=>pocket.has(k))?.4:0)-(bnav?.25:0)<need)continue;
    const def=S.prov[best].o,r=move(p,i,best,n,bnav);if(bnav)landings++;
    if(r&&r.won)log(`${POW[p].n} ${bnav?'landed at and took':'took'} ${PROV[best][1]} from ${POW[def].n}.`,fac(def)===fac(S.me)?'bad':fac(p)===fac(S.me)?'good':'');
    else if(r&&def===S.me)log(`Your troops at ${PROV[best][1]} held off ${POW[p].n} (they lost ${r.lostA}, you lost ${r.lostD}).`,'good');
    if(!act(p))return;
  }
  aiFly(p);if(!act(p))return;
  const now=owned(p),dist={},q=[];
  for(const i of now)if(M.adj[i].some(j=>enemy(p,S.prov[j].o))){dist[i]=0;q.push(i)}
  while(q.length){const i=q.shift();for(const j of M.adj[i])if(S.prov[j].o===p&&dist[j]===undefined){dist[j]=dist[i]+1;q.push(j)}}
  for(const i of now){const x=S.prov[i];if(!(dist[i]>0)||x.r<=0)continue;
    const keep=Math.min(x.r,PROV[i][7]?5:crit(i)>=4?2:0);
    const nx=M.adj[i].filter(j=>S.prov[j].o===p&&dist[j]<dist[i]).sort((a,b)=>S.prov[a].t-S.prov[b].t)[0];
    if(nx!==undefined&&x.r-keep>0)move(p,i,nx,x.r-keep)}
}

function events(){
  const t=S.turn,myF=fac(S.me);
  checkOutcast();formLeague();
  if(S.mode==='faith'){if(t===3)news('The Catholic fleets blockade Germany (-15% income)',enemy(S.me,'DE')?'good':'bad');return}
  const join=(k,msg)=>{S.act[k]=true;S.gold[k]=10;S.prov.forEach(x=>{if(x.o===k)x.r=x.t});news(msg,fac(k)===myF?'good':'bad')};
  if(t===9&&S.act.IT===false)join('IT','Italy joins the Entente');
  if(t===14&&S.act.BG===false)join('BG','Bulgaria joins the Central Powers');
  if(t===24&&S.act.RO===false)join('RO','Romania joins the Entente');
  if(t===32){S.us=true;news('The United States enters the war: Entente income +20%',myF==='E'?'good':'bad');
    if(act('FR')){const b=S.prov[M.id.bre];if(b.o==='FR'){b.t+=10;log('American divisions land in Brittany.',myF==='E'?'good':'bad')}}}
  if(t===39&&act('RU')){
    const lost=S.start.RU-owned('RU').length;
    if(S.me==='RU'){S.prov.forEach(x=>{if(x.o==='RU')x.t=Math.ceil(x.t*.7)});news('Revolution! Mutinies cost you a third of your army','bad')}
    else if(lost>=1||!['ber','vie','con'].some(k=>S.prov[M.id[k]].o==='RU')){S.act.RU='out';news('Revolution in Russia: it leaves the war',myF==='E'?'bad':'good')}
    else log('Unrest grips Russia, but the Tsar holds on.','')
  }
  if(t===3)news('The Royal Navy blockades Germany and Austria-Hungary (-15% income)',myF==='C'?'bad':'good');
}
// Once more than half of all countries are out, the survivors with fewer provinces than average leave their old sides
// and unite against the larger ones. Happens once; needs two members and a great power left outside to fight.
function formLeague(){
  const all=Object.keys(POW),live=all.filter(act);
  if(S.league||all.filter(p=>S.act[p]==='out').length<=all.length/2)return;
  const avg=live.reduce((s,p)=>s+owned(p).length,0)/live.length,mem=live.filter(p=>owned(p).length<avg&&fac(p)!=='X'),big=live.filter(p=>!mem.includes(p));
  if(mem.length<2||!big.some(p=>MAJORS.includes(p)))return;
  S.league=mem;for(const a of mem)for(const b of mem)delete S.feud[fkey(a,b)];
  const nm=l=>l.map(p=>p===S.me?'you':POW[p].n).join(', ').replace(/, ([^,]*)$/,' and $1'),me=mem.includes(S.me);
  news(me?'You join a league of smaller nations':'Smaller nations unite against '+(big.length===1&&big[0]===S.me?'you':'the great'),me?'':'bad',`Allied: ${nm(mem)}. Their enemies: ${nm(big)}.`);
}
// Distinct allies the player has attacked. After more than two, every ally (present and future) becomes an enemy.
const MAXBETRAY=2;
const betrayed=()=>S.betrayed||=Object.keys(S.feud).map(k=>k.split('|')).filter(k=>k.includes(S.me)).map(k=>k.find(p=>p!==S.me));
function checkOutcast(){
  if(S.outcast||betrayed().length<=MAXBETRAY)return;
  const lost=Object.keys(POW).filter(p=>ally(S.me,p));S.outcast=true;if(S.league)S.league=S.league.filter(p=>p!==S.me);
  news('Nobody trusts you any more','bad',`You betrayed ${betrayed().length} allies. ${lost.length?`Now at war with you: ${lost.map(p=>POW[p].n).join(', ')}.`:'No nation will side with you again.'}`);
}
async function showNews(){for(const n of NEWS.splice(0))await banner(n.m,n.s||'',n.k==='good'?'#7cc47c':n.k==='bad'?'#e06055':'#ece6d6',n.s?3200:1700)}
// Industry to beat: all enemies together, or in the three-sided faith mode the strongest other side.
const rivals=()=>{const l=Object.keys(SIDE).filter(f=>f!==fac(S.me)).map(score);return S.mode==='faith'?Math.max(...l):l.reduce((a,b)=>a+b,0)};
function score(f){let s=0;S.prov.forEach((x,i)=>{if(fac(x.o)===f&&S.act[x.o]===true)s+=PROV[i][5]||0});return s}
function checkEnd(){
  if(S.over)return;
  const myF=fac(S.me);
  if(S.act[S.me]==='out'||!owned(S.me).length)S.over={win:false,t:'Defeat',m:`The ${POW[S.me].n} has surrendered in ${dateOf(S.turn)}.`};
  else if(MAJORS.filter(p=>fac(p)!==myF).every(p=>S.act[p]!==true))S.over={win:true,t:'Victory',m:`Every enemy great power has surrendered by ${dateOf(S.turn)}. The ${POW[S.me].n} dictates the peace.`};
  else if(!S.endless&&S.turn>lastT()){if(!S.accepted){S.pendingExt=true;return}const a=score(myF),b=rivals();
    S.over=a>b?{win:true,t:'Victory',m:`The guns fall silent in November ${endYear()}. Your alliance holds ${a} industry against the enemy's ${b}.`}:{win:false,t:'Defeat',m:`The guns fall silent in November ${endYear()}. Your alliance holds ${a} industry against the enemy's ${b}.`}}
}

// ================= TURN FLOW =================
async function endTurn(){
  if(!S||S.over||busy)return;
  busy=true;phase='enemy';skip=false;aiming=false;S.undo=[];airSel=-1;S.sel=-1;
  const before=S.prov.map(x=>({...x})),myProvs=owned(S.me).length;
  REC=[];NEWS=[];
  for(const p of ORDER)if(p!==S.me&&act(p))ai(p);
  const rec=REC;REC=null;
  checkEnd();
  if(!S.over){S.turn++;S.flights={};events();for(const p in POW)if(act(p)){S.gold[p]+=income(p);reinforce(p)}S.prov.forEach(x=>x.r=x.t);checkEnd()}
  const myF=fac(S.me);let extra=0;
  const show=rec.filter(e=>e.k==='surr'||(e.k==='sp'&&e.p!==S.me)||e.def===S.me||((e.won&&(fac(e.p)===myF||fac(e.def)===myF))&&extra++<8));
  V=before;render();
  if(show.length){
    await banner('Enemy turn',`${show.filter(e=>e.def===S.me).length?'Your provinces are under attack!':'Watch the fronts move'}`,'#e06055',1100);
    for(const e of show){if(skip)break;if(e.k==='battle')await mapBattle(e);else if(e.k==='sp')await showSP(e.p,e.target,`${POW[e.p].n}: ${TR[e.p].sp.n}!`,1900);else{applySurr(e);render();await banner(`${POW[e.def].n} surrenders!`,shareText(e),POW[e.def].c,1800)}}
  }
  V=null;render();
  if(S.over){busy=false;phase='';render();showEnd();return}
  if(show.length)await goHome();
  if(S.pendingExt){S.pendingExt=false;
    if(await extendPrompt()){S.last=lastT()+EXT;news(`The war goes on: fighting continues until November ${endYear()}`,'');render()}
    else{S.accepted=true;checkEnd();busy=false;phase='';render();showEnd();return}}
  phase='turn';const lostP=myProvs-owned(S.me).length;
  await banner('Your turn',`${dateOf(S.turn)} · +${income(S.me)} gold${lostP>0?` · ${lostP} province${lostP>1?'s':''} lost`:lostP<0?` · ${-lostP} province${lostP<-1?'s':''} gained`:''}`,'#d2a64e',1300);
  await showNews();
  busy=false;phase='';skip=false;render();
}
const shareText=e=>'Lands divided: '+Object.entries(e.share).sort((a,b)=>b[1]-a[1]).map(([p,n])=>`${p===S.me?'you':POW[p].n} ${n}`).join(' · ');
function applySurr(e){for(const i of e.idx){V[i].o=e.to[i];V[i].t=Math.min(V[i].t,1)}}
async function mapBattle(e){
  ensureVisible(e.to);
  const fx=$('gFx'),a=M.site[e.from],b=M.site[e.to],c=POW[e.p].c;
  fx.innerHTML=arrow(a,b,c,true,e.nav);
  await sleep(450);await strike(e);
  fx.insertAdjacentHTML('beforeend',`<circle class="boom" cx="${b[0]}" cy="${b[1]}" r="14" fill="#ffcf6a"/><circle class="boom" cx="${b[0]}" cy="${b[1]}" r="9" fill="#ff5a2a"/>`);
  Object.assign(V[e.from],e.after[0]);Object.assign(V[e.to],e.after[1]);render();
  const myF=fac(S.me),good=e.won?fac(e.p)===myF:fac(e.def)===myF,col=good?'#7cc47c':'#e06055',lbl=e.shot?'Shot down!':e.won?(e.def===S.me?'Lost!':'Taken'):(e.def===S.me?'Held!':'Held');
  const w=lbl.length*7+14;
  fx.insertAdjacentHTML('beforeend',`<g class="pop"><rect x="${b[0]-w/2}" y="${b[1]-31}" width="${w}" height="16" rx="8" fill="${col}" stroke="#0008"/><text x="${b[0]}" y="${b[1]-23}" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="700" fill="#111">${lbl}</text></g>`);
  await sleep(e.def===S.me?950:650);
  fx.innerHTML='';
}
function arrow(a,b,c,animate,nav){
  const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,k=Math.min(30,L*.2);
  const cx=mx+nx*k,cy=my+ny*k,ex=b[0]-(b[0]-cx)/Math.hypot(b[0]-cx,b[1]-cy)*11,ey=b[1]-(b[1]-cy)/Math.hypot(b[0]-cx,b[1]-cy)*11;
  const ang=Math.atan2(ey-cy,ex-cx),h=9,p1=[ex+Math.cos(ang)*h,ey+Math.sin(ang)*h],p2=[ex+Math.cos(ang+2.4)*h,ey+Math.sin(ang+2.4)*h],p3=[ex+Math.cos(ang-2.4)*h,ey+Math.sin(ang-2.4)*h];
  return `<path class="${animate?'draw':''}" d="M${a[0]},${a[1]}Q${cx},${cy} ${ex},${ey}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/><path class="${animate?'draw':''}" d="M${a[0]},${a[1]}Q${cx},${cy} ${ex},${ey}" stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round" ${nav?'stroke-dasharray="7 5"':''}/>${nav?`<use href="#${nav==='air'?'plane':'ship'}" x="${cx-9}" y="${cy-9}" width="18" height="18"/>`:''}<polygon points="${p1} ${p2} ${p3}" fill="${c}" stroke="#fff" stroke-width="1.6"/>`;
}
async function banner(t,s,c,ms){
  const b=$('banner');b.querySelector('.bt').textContent=t;b.querySelector('.bt').style.color=c;b.querySelector('.bs').textContent=s;
  b.style.background=`linear-gradient(90deg,transparent,#0b0c09ee 15%,#0b0c09ee 85%,transparent)`;
  b.classList.add('on');await sleep(ms);b.classList.remove('on');await sleep(200);
}

// Superpower effects on the map. STRIKE plays when a boosted attack hits a province (France: when a guarded province is attacked);
// SPFX plays on activation: a small effect over the capital (CHARGE), or arriving troops for the powers that bring them. All return SVG for #gFx; .sfx classes animate it, --d is the start delay.
const STRIKE={
  // Space Laser: a beam from orbit burns the target
  IL:(x,y)=>[[-13,.22,3],[12,.34,3],[0,0,9]].map(([o,d,w])=>`<g class="sfx beam" style="--d:${d}s"><rect x="${x+o-w}" y="${y-1200}" width="${w*2}" height="1200" fill="#4fe3ff" opacity=".4"/><rect x="${x+o-w*.35}" y="${y-1200}" width="${w*.7}" height="1200" fill="#eaffff"/></g>`).join('')+burst(x,y,24,'#4fe3ff',.2)+burst(x-13,y,10,'#4fe3ff',.4)+burst(x+12,y,10,'#4fe3ff',.5)+burst(x,y,13,'#fff',.35),
  // Brusilov Offensive: artillery barrage
  RU:(x0,y0)=>[[-12,-7],[10,4],[-2,12],[14,-11],[-15,7],[2,-2]].map(([ox,oy],n)=>{const x=x0+ox,y=y0+oy,d=n*.11;return `<line class="sfx shell" style="--d:${d}s" x1="${x+26}" y1="${y-70}" x2="${x+20}" y2="${y-54}" stroke="#ffe9b0" stroke-width="2.5" stroke-linecap="round"/>`+burst(x,y,13,'#ff7a2a',d+.28)+burst(x,y,6,'#ffe08a',d+.3)}).join(''),
  // Stormtroopers: gas clouds roll over the trenches
  DE:(x,y)=>[[-14,2,14],[12,-6,15],[1,11,12],[-4,-12,12],[17,9,11]].map(([ox,oy,r],n)=>`<circle class="sfx gas" style="--d:${n*.09}s" cx="${x+ox}" cy="${y+oy}" r="${r}" fill="#b9c95a"/>`).join('')+burst(x,y,14,'#ff7a2a',.6),
  // Crusade: rays of light and a cross over the target
  IT:(x,y)=>`<g class="sfx rays">${Array.from({length:12},(_,k)=>`<path d="M${x},${y}L${x-6},${y-80}L${x+6},${y-80}Z" transform="rotate(${k*30} ${x} ${y})" fill="#ffe27a" opacity=".55"/>`).join('')}</g>`+ring(x,y,'#ffe27a',.2)+`<path class="sfx rise" style="--d:.1s" d="M${x-3.5},${y-40}h7v10h10v7h-10v20h-7v-20h-10v-7h10Z" fill="#fff6d0" stroke="#a87a1c" stroke-width="1.4"/>`,
  // They Shall Not Pass: a shield rises over the defended province
  FR:(x,y,i)=>`<path class="sfx glow" d="${M.shape[i]}" fill="#cfe2ff"/><path class="sfx rise" style="--d:.1s" d="M${x-16},${y-18}Q${x-7},${y-18} ${x},${y-25}Q${x+7},${y-18} ${x+16},${y-18}V${y}Q${x+14},${y+14} ${x},${y+21}Q${x-14},${y+14} ${x-16},${y}Z" fill="#4f78c9" fill-opacity=".85" stroke="#fff" stroke-width="2.4"/>`+ring(x,y,'#cfe2ff',.35)};
// The attack power boosting p's attacks right now (Crusade also covers allies), or null.
const atkPower=p=>{const b=S.buff?.[p];return b?.atk&&S.turn<=b.until?(b.by?'IT':p):null};
const guardPower=p=>bf(p,'def')>1?p:null;
// Plays the superpower effects of battle result r over the target, if any.
async function strike(r){
  const k=r.shot?[]:[r.sp,r.guard].filter(q=>STRIKE[q]);if(!anim||!k.length)return;
  const[x,y]=M.site[r.to];$('gFx').insertAdjacentHTML('beforeend',k.map(q=>STRIKE[q](x,y,r.to)).join(''));await sleep(1150);
}
// While picking where a superpower's troops arrive: dims every other province, so your own stand out in their normal colour.
const dimOthers=()=>`<g opacity=".55" fill="#14150f" stroke="#14150f" stroke-width=".8" pointer-events="none">${S.prov.map((x,i)=>x.o===S.me?'':`<path d="${M.shape[i]}"/>`).join('')}</g>`;
const CHARGE={
  // Space Laser: energy gathers into a growing orb, then flashes
  IL:(x,y)=>Array.from({length:12},(_,k)=>{const a=k*Math.PI/6,r=38+k%3*9;return `<circle class="sfx suck" style="--d:${k%4*.16}s;--dx:${(Math.cos(a)*r).toFixed(1)}px;--dy:${(Math.sin(a)*r).toFixed(1)}px" cx="${x}" cy="${y}" r="2.6" fill="#eaffff" stroke="#4fe3ff" stroke-width="1.2"/>`}).join('')+`<circle class="sfx orb" cx="${x}" cy="${y}" r="17" fill="#4fe3ff" fill-opacity=".45"/><circle class="sfx orb" cx="${x}" cy="${y}" r="9" fill="#eaffff"/>`+ring(x,y,'#4fe3ff',1.15),
  // Brusilov Offensive: a battery fires its opening salvo
  RU:(x,y)=>[-13,0,13].map((o,k)=>burst(x+o,y-10,8,'#ff8a2a',k*.22)+`<line class="sfx launch" style="--d:${k*.22}s" x1="${x+o}" y1="${y-10}" x2="${x+o-3}" y2="${y-20}" stroke="#ffe9b0" stroke-width="3" stroke-linecap="round"/>`+burst(x+o,y-10,8,'#ff8a2a',k*.22+.7)+`<line class="sfx launch" style="--d:${k*.22+.7}s" x1="${x+o}" y1="${y-10}" x2="${x+o-3}" y2="${y-20}" stroke="#ffe9b0" stroke-width="3" stroke-linecap="round"/>`).join(''),
  // Stormtroopers: chevrons surge forward out of a puff of gas
  DE:(x,y)=>[[-9,4],[9,5],[0,-3]].map(([ox,oy],n)=>`<circle class="sfx gas" style="--d:${n*.12}s" cx="${x+ox}" cy="${y+oy}" r="10" fill="#b9c95a"/>`).join('')+[0,1,2].map(k=>`<path class="sfx rise" style="--d:${.15+k*.14}s" d="M${x-11},${y-12-k*9}l11,-8l11,8v6l-11,-8l-11,8Z" fill="#d6ea4a" stroke="#111" stroke-width="1.2"/>`).join(''),
  // Crusade: a cross appears
  IT:(x,y)=>ring(x,y,'#ffe27a',.15)+`<path class="sfx rise" d="M${x-3},${y-38}h6v9h9v6h-9v17h-6v-17h-9v-6h9Z" fill="#fff6d0" stroke="#a87a1c" stroke-width="1.3"/>`+ring(x,y,'#ffe27a',.75),
  // They Shall Not Pass: a small shield is raised
  FR:(x,y)=>ring(x,y,'#cfe2ff',.15)+`<path class="sfx rise" d="M${x-10},${y-32}Q${x-4},${y-32} ${x},${y-37}Q${x+4},${y-32} ${x+10},${y-32}V${y-21}Q${x+9},${y-13} ${x},${y-8}Q${x-9},${y-13} ${x-10},${y-21}Z" fill="#4f78c9" stroke="#fff" stroke-width="1.8"/>`};
const SPFX={
  // Imperial Levy: a convoy sails in from the Atlantic to the nearest port, then marches on
  GB:c=>{const[x,y]=M.site[c.target],port=[...M.coast].sort((a,b)=>dist2(a,c.target)-dist2(b,c.target))[0]??c.target,[px,py]=M.site[port];
    return [0,1,2].map(k=>`<use class="sfx sail" style="--d:${k*.16}s;--dx:-170px;--dy:-24px" href="#ship" x="${px-11-k*13}" y="${py-11+(k-1)*12}" width="22" height="22"/>`).join('')+(port!==c.target?`<g class="sfx pops" style="--d:.8s">${arrow([px,py],[x,y],c.col,false)}</g>`:'')+plus(x,y,8,c.col,1)},
  // Call on Berlin / Rome: allied columns march in from that capital
  AH:c=>{const faith=S.mode==='faith',from=M.site[M.id[faith?'rom':'ber']],[x,y]=M.site[c.target],col=POW[faith?'IT':'DE'].c;
    return arrow(from,[x,y],col,true)+[0,1,2,3,4,5].map(k=>`<rect class="sfx sail" style="--d:${k*.1}s;--dx:${from[0]-x}px;--dy:${from[1]-y}px" x="${x-5}" y="${y-4}" width="10" height="8" rx="2" fill="${col}" stroke="#fff"/>`).join('')+plus(x,y,6,col,1)},
  // Holy War: crescents rise and every province gains a division
  OT:c=>c.own.map((i,k)=>{const[x,y]=M.site[i],d=k%9*.06;return ring(x,y,c.col,d)+`<path class="sfx rise" style="--d:${d}s" d="M${x+4},${y-25}a8,8 0 1 0 0,14a6.4,6.4 0 1 1 0,-14Z" fill="#ffe27a" stroke="#4a3500" stroke-width=".8"/>`+plus(x,y+18,1,c.col,d+.3)}).join('')};
const burst=(x,y,r,c,d)=>`<circle class="sfx burst" style="--d:${d}s" cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const ring=(x,y,c,d)=>`<circle class="sfx burst" style="--d:${d}s" cx="${x}" cy="${y}" r="16" fill="none" stroke="${c}" stroke-width="4"/>`;
const plus=(x,y,n,c,d)=>`<g class="sfx pops" style="--d:${d}s"><rect x="${x-13}" y="${y-29}" width="26" height="16" rx="8" fill="${c}" stroke="#fff"/><text x="${x}" y="${y-21}" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="#fff">+${n}</text></g>`;
const dist2=(a,b)=>(M.site[a][0]-M.site[b][0])**2+(M.site[a][1]-M.site[b][1])**2;
// Announces p's superpower and plays its activation effect, with the banner on the other half of the map.
async function showSP(p,target,title,ms){
  const sp=TR[p].sp,col=p===S.me?'#d2a64e':POW[p].c;small=CHARGE[p];
  const own=(V||S.prov).map((x,i)=>x.o===p?i:-1).filter(i=>i>=0),home=own.find(i=>PROV[i][7]&&PROV[i][4]===p)??own[0],hit=sp.target&&target>=0?[target]:small&&own.length?[home]:own,fx=$('gFx'),b=$('banner');
  const inView=i=>{const[x,y]=M.site[i];return x>vb.x&&x<vb.x+vb.w&&y>vb.y&&y<vb.y+vb.h};
  if(sp.target)centerOn(target);else if(hit.length&&!hit.some(inView))centerOn(hit[0]);
  fx.innerHTML=!anim||!own.length?'':small?small(...M.site[home]):SPFX[p]({own,target,col:POW[p].c});
  const ys=hit.filter(inView).map(i=>M.site[i][1]),side=ys.reduce((s,y)=>s+y,0)/(ys.length||1)<vb.y+vb.h*.55?'bot':'top';
  b.classList.add(side);await banner(title,sp.d,col,ms);b.classList.remove(side);fx.innerHTML='';
}

// ================= PLAYER ACTIONS =================
async function order(from,to){
  if(busy||S.over)return;
  const x=S.prov[from],n=amount(x);if(n<=0){toast('No troops ready there this turn.');return}
  const name=PROV[to][1],def=S.prov[to].o,nav=via(from,to);
  if(ally(S.me,def)){if(!await confirmWar(def,n,to,nav))return;const bt=betrayed();if(!bt.includes(def))bt.push(def);S.feud[fkey(S.me,def)]=true;log(`You declared war on your former ally, the ${POW[def].n}.`,'bad');checkOutcast();S.confirm=to}
  if(def!==S.me){const od=odds(n,to,S.me,nav);if(od<.25&&S.confirm!==to){S.confirm=to;toast(`Only ${Math.round(od*100)}% chance to win. Recruit first, or click again to attack anyway.`);return}}
  S.confirm=-1;
  const r=move(S.me,from,to,n,nav);if(!r)return;
  if(r.type==='move'){
    const m=`Moved ${n} division${n>1?'s':''} to ${name}.`;log(m,'');(S.undo||=[]).push({from:PROV[from][0],to:PROV[to][0],n,m,air:nav==='air'});
    $('gFx').innerHTML=arrow(M.site[from],M.site[to],POW[S.me].c,true,nav);setTimeout(()=>$('gFx').innerHTML='',700);
    if(S.prov[from].r<=0)S.sel=-1;render();toast(`${n} division${n>1?'s':''} moved to ${name}.`);return}
  busy=true;phase='battle';
  S.stats[r.won?'won':'lost']++;S.stats.killed+=r.lostD;S.stats.dead+=r.lostA;if(r.won)S.stats.taken++;
  log(r.shot?`Your flight to ${name} was shot down (lost ${r.lostA}).`:r.won?`You took ${name} from ${POW[def].n} (lost ${r.lostA}, killed ${r.lostD}).`:`Attack on ${name} failed (lost ${r.lostA}, killed ${r.lostD}).`,r.won?'good':'bad');
  V=S.prov.map(p=>({...p}));Object.assign(V[from],{t:V[from].t-(r.won?0:r.a0-r.lostA)});Object.assign(V[to],{o:def,t:r.d0,f:r.fort});
  render();
  $('gFx').innerHTML=arrow(M.site[from],M.site[to],POW[S.me].c,true,nav);
  await strike(r);
  await battleModal(r,from,to);
  $('gFx').innerHTML='';V=null;
  if(S.prov[from].r<=0)S.sel=-1;
  render();
  if(r.won){flash(to);
    // breakthrough: push into neighbouring enemy provinces left with no defenders
    const adv=[];
    for(const j of M.adj[to]){const y=S.prov[j],src=S.prov[to];if(src.t<=1)break;
      if(enemy(S.me,y.o)&&y.t<=0){const d2=y.o;y.o=S.me;y.t=1;y.r=0;y.f=Math.max(0,y.f-1);src.t--;adv.push(j);S.stats.taken++;log(`Your troops advanced unopposed into ${PROV[j][1]} (${POW[d2].n}).`,'good');surrender(d2)}}
    if(adv.length){render();$('gFx').innerHTML=adv.map(j=>arrow(M.site[to],M.site[j],POW[S.me].c,true)).join('');
      await sleep(500);adv.forEach(flash);toast(`Breakthrough! Advanced unopposed into ${adv.map(j=>PROV[j][1]).join(', ')}.`);await sleep(500);$('gFx').innerHTML=''}}
  for(const e of SURQ.splice(0))await banner(`${POW[e.def].n} surrenders!`,shareText(e),POW[e.def].c,2000);
  await showNews();
  busy=false;phase='';checkEnd();render();if(S.over)showEnd();
}
// Take back this turn's friendly moves, newest first (attacks can't be undone). Moved troops wait at their
// destination, so returning them is safe whatever else was ordered since.
const lastMove=()=>{const u=S.undo?.at(-1);if(!u)return null;const a=M.id[u.from],b=M.id[u.to],A=S.prov[a],B=S.prov[b];
  return A?.o===S.me&&B?.o===S.me&&B.t-B.r>=u.n?{...u,a,b}:null};
function undoMove(){
  if(!S||busy||S.over)return;const u=lastMove();if(!u)return;
  S.undo.pop();if(u.air)S.flights[S.me]--;S.prov[u.b].t-=u.n;S.prov[u.a].t+=u.n;S.prov[u.a].r+=u.n;
  const k=S.log.findIndex(l=>l.t===S.turn&&l.m===u.m);if(k>=0){S.log.splice(k,1);seenLog=Math.max(0,seenLog-1)}
  aiming=false;S.confirm=-1;S.sel=u.a;$('gFx').innerHTML='';ensureVisible(u.a);render();
  toast(`${u.n} division${u.n>1?'s':''} returned to ${PROV[u.a][1]}.`)}
$('undoBtn').onclick=undoMove;
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&$('startOv').hidden&&$('helpOv').hidden&&$('battle').hidden){e.preventDefault();undoMove()}});
function extendPrompt(){return new Promise(done=>{
  const bx=$('battle'),myF=fac(S.me),a=score(myF),b=rivals();
  bx.innerHTML=`<div class="bm"><div class="ttl">November ${endYear()}: armistice?</div>
    <p class="sub" style="font-size:15px;margin:10px auto;max-width:46ch">${lastT()===LAST?'The war has reached its historical end.':'The extended war has reached its end date.'} If you accept the armistice, the side holding more industry wins.</p>
    <div class="vs" style="margin:12px 0"><div style="width:${a/(a+b||1)*100}%;background:#3f7d4f">You ${a}</div><div style="width:${b/(a+b||1)*100}%;background:#8a3a34;justify-content:flex-end">${b} ${S.mode==='faith'?'Strongest rival':'Enemy'}</div></div>
    <p class="sub" style="font-size:15px;margin:6px auto 12px;max-width:46ch">${a>b?'You would win now.':'You would lose now.'} Or fight on for four more years, until November ${endYear()+4}. You can extend again then, as often as you like.</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button id="xNo" class="gold">Accept the armistice</button><button id="xYes">Fight on until ${endYear()+4}</button></div></div>`;
  bx.hidden=false;const close=v=>{bx.hidden=true;bx.innerHTML='';done(v)};$('xYes').onclick=()=>close(true);$('xNo').onclick=()=>close(false)})}
function confirmWar(o,n,to,nav){return new Promise(done=>{
  const nb=new Set([...betrayed(),o]).size;
  const bx=$('battle'),od=Math.round(odds(n,to,S.me,nav)*100),tr=owned(o).reduce((a,i)=>a+S.prov[i].t,0);
  bx.innerHTML=`<div class="bm"><div class="ttl" style="color:var(--bad)">Declare war on ${POW[o].n}?</div>
    <p class="sub" style="font-size:15px;margin:10px auto;max-width:44ch">They are on your side right now. Attacking ${PROV[to][1]} breaks the alliance: their ${tr} divisions will treat you as an enemy, and your territory stops counting as friendly for their supply. ${nb>MAXBETRAY?`<b style="color:var(--bad)">This is betrayal number ${nb}: all your remaining allies will turn on you.</b>`:`Your other allies stay with you, but this is betrayal ${nb} of ${MAXBETRAY} they will tolerate.`}</p>
    <div class="sides" style="grid-template-columns:1fr 1fr"><div><div class="num" style="font-size:34px">${n}</div><div class="role">your attackers</div></div><div><div class="num" style="font-size:34px">${S.prov[to].t}</div><div class="role">their defenders · ${od}% to win</div></div></div>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button id="wYes" style="background:var(--bad);border-color:var(--bad);color:#fff;font-weight:600">Declare war and attack</button><button id="wNo">Stay allies</button></div></div>`;
  bx.hidden=false;busy=true;const close=v=>{bx.hidden=true;bx.innerHTML='';busy=false;done(v)};$('wYes').onclick=()=>close(true);$('wNo').onclick=()=>close(false);$('wNo').focus()})}
function battleModal(r,from,to){
  return new Promise(async done=>{
    $('toast').classList.remove('on');
    const bx=$('battle'),cA=POW[r.p].c,cD=POW[r.def].c;
    const uA=Math.max(1,Math.ceil(r.a0/36)),uD=Math.max(1,Math.ceil(Math.max(r.d0,1)/36));
    const pips=(n,u)=>Array.from({length:Math.ceil(n/u)},()=>'<i></i>').join('');
    bx.innerHTML=`<div class="bm" id="bmBox"><div class="ttl">Battle of ${PROV[to][1]}</div><div class="sub">${PROV[from][1]} attacks${terr(to)!=='P'?` · ${TERR[terr(to)].n.toLowerCase()} (${TERR[terr(to)].e.toLowerCase()})`:''}${r.nav==='air'?' · <span style="color:#9fc6d8">by air</span>':r.nav?' · <span style="color:#9fc6d8">landing from the sea (−30%)</span>':''}${r.fort?r.nav==='air'?' · trenches bypassed':` · defenders in trenches (level ${r.fort})`:''}${PROV[to][7]?' · fortress capital':''}${r.cut?' · <span style="color:#ff6a5f">defenders cut off (−40%)</span>':''}</div>
      <div class="sides"><div class="side"><div class="who"><span class="sw" style="background:${cA}"></span>${POW[r.p].n}</div><div class="num" id="nA">${r.a0}</div><div class="role">attackers</div><div class="pips" id="pA" style="--c:${cA}">${pips(r.a0,uA)}</div></div>
      <div class="vsx">VS</div>
      <div class="side"><div class="who"><span class="sw" style="background:${cD}"></span>${POW[r.def].n}</div><div class="num" id="nD">${r.d0}</div><div class="role">defenders</div><div class="pips" id="pD" style="--c:${cD}">${pips(r.d0,uD)}</div></div></div>
      <div class="stamp" id="stamp"></div><div class="res" id="bres"></div><button class="gold" id="bOk" hidden>Continue</button></div>`;
    bx.hidden=false;
    let a=r.a0,d=r.d0;const pA=$('pA').children,pD=$('pD').children;
    const upd=()=>{$('nA').textContent=a;$('nD').textContent=d;[...pA].forEach((p,i)=>p.classList.toggle('x',i>=Math.ceil(a/uA)));[...pD].forEach((p,i)=>p.classList.toggle('x',i>=Math.ceil(d/uD)))};
    if(anim&&r.tr.length){const dt=Math.max(22,Math.min(110,1700/r.tr.length));
      for(const s of r.tr){if(s)d--;else a--;upd();if(s){$('nD').classList.remove('shake');void $('nD').offsetWidth;$('nD').classList.add('shake')}else{$('nA').classList.remove('shake');void $('nA').offsetWidth;$('nA').classList.add('shake')}await new Promise(z=>setTimeout(z,dt))}}
    else{a=r.a0-r.lostA;d=r.d0-r.lostD;upd()}
    await new Promise(z=>setTimeout(z,180));
    const st=$('stamp');st.textContent=r.shot?'SHOT DOWN':r.won?'VICTORY':'REPULSED';st.className='stamp on '+(r.won?'win':'lose');
    $('bres').innerHTML=r.shot?`The transport was shot down before it could land. All ${r.a0} aboard are lost.`:r.won?`<b>${PROV[to][1]}</b> is yours. ${r.a0-r.lostA} troops move in. Enemy lost ${r.lostD}, you lost ${r.lostA}.`:`${r.a0-r.lostA} survivors fall back to ${PROV[from][1]}. You lost ${r.lostA}, enemy lost ${r.lostD}.`;
    const ok=$('bOk');ok.hidden=false;ok.focus();
    let closed=false;const close=()=>{if(closed)return;closed=true;bx.hidden=true;bx.innerHTML='';done()};
    ok.onclick=close;bx.onclick=e=>{if(e.target===bx)close()};
    setTimeout(close,anim?4500:2500);
  });
}
// Your troops as "ready (+next turn)" (recruits, and divisions that already moved or fought); plain total otherwise.
const waiting=x=>x.o===S.me&&phase!=='enemy'&&!S.over?Math.max(0,x.t-x.r):0;
const troops=x=>waiting(x)?`${x.r} (+${waiting(x)})`:String(x.t);
// Flight orders: on for one selected province at a time, so choosing another province switches back to land and sea.
const byAir=()=>airSel>=0&&airSel===S.sel&&S.prov[airSel].o===S.me&&airLeft(S.me)>0;
function amount(x){const n=S.amt==='all'?x.r:S.amt==='half'?Math.ceil(x.r/2):Math.min(1,x.r);return byAir()?Math.min(AIRCAP,n):n}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2600)}
function flash(i){const fx=$('gFx'),b=M.site[i];fx.insertAdjacentHTML('beforeend',`<circle class="boom" cx="${b[0]}" cy="${b[1]}" r="16" fill="#fff"/>`);setTimeout(()=>fx.innerHTML='',800)}
// Player superpower. Targeted ones need a province: without one, enter aiming mode and let the next map click choose it.
function fireSP(i=-1){
  const me=S.me,sp=TR[me].sp;if(busy||S.over||!spReady(me))return;
  if(sp.target&&!(i>=0&&S.prov[i].o===me)){aiming=true;render();return}
  aiming=false;useSP(me,i);if(sp.target)S.sel=i;busy=true;phase='start';render();
  showSP(me,i,`${sp.n}!`,1900).then(()=>{busy=false;phase='';render()})}
function renderSP(){
  const b=$('spBtn'),me=S.me,sp=TR[me]?.sp;b.hidden=!sp;if(!sp)return;
  const rdy=spReady(me),wait=(S.sp?.[me]??0)-S.turn,bf=S.buff?.[me],on=bf&&!bf.by&&S.turn<=bf.until;
  b.disabled=!rdy||!!S.over||busy;b.classList.toggle('rdy',!b.disabled);b.classList.toggle('aim',aiming);
  b.title=`${sp.n}: ${sp.d}`;
  b.innerHTML=aiming?'✕ Cancel':`★ ${sp.n}${on?' <small>active</small>':rdy?'':` <small>in ${wait} turn${wait>1?'s':''}</small>`}`}
$('spBtn').onclick=()=>{if(!S||busy||S.over)return;if(aiming){aiming=false;render()}else fireSP()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&S&&!busy&&(aiming||airSel>=0)){aiming=false;airSel=-1;render()}});
function clickProv(i){
  if(!S||S.over||busy)return;
  if(aiming){if(S.prov[i].o===S.me)fireSP(i);else toast('Pick one of your own provinces.');return}
  const s=S.sel;
  if(s>=0&&s!==i&&validTarget(s,i)){order(s,i);return}
  S.sel=s===i?-1:i;tab='prov';if(S.sel>=0)ensureVisible(S.sel);render();
}
const isLane=(a,b)=>M.sea.has(a+'-'+b);
const navRange=p=>tl(p,'navy')?80+80*tl(p,'navy'):0;
function navTargets(s){const p=S.prov[s].o,R=navRange(p);if(!R||!M.basin[s].length)return[];const a=M.site[s];
  return PROV.map((_,j)=>j).filter(j=>j!==s&&!M.adj[s].includes(j)&&(S.prov[j].o===p||enemy(p,S.prov[j].o))&&M.basin[j].some(b=>M.basin[s].includes(b))&&Math.hypot(M.site[j][0]-a[0],M.site[j][1]-a[1])<=R)}
const reach=s=>M.adj[s].concat(navTargets(s));
const isNav=(s,j)=>!M.adj[s].includes(j);
const via=(s,j)=>byAir()?'air':isNav(s,j);
const targets=s=>byAir()?airTargets(s):reach(s);
const validTarget=(s,i)=>S.prov[s].o===S.me&&S.prov[s].r>0&&targets(s).includes(i)&&(S.prov[i].o===S.me||act(S.prov[i].o));

// ================= RENDER =================
const colOf=o=>act(o)?POW[o].c:NEUTRAL;
let OD={};
function buildSvg(){
  $('loading').remove();M.sea=new Set();M.coast=new Set();for(const[a,b]of M.edges){if(a>=0&&b===-1)M.coast.add(a);if(b>=0&&a===-1)M.coast.add(b)}
  $('gWild').innerHTML=`<path d="${M.wild}" fill="var(--wild)" stroke="var(--wild)" stroke-width=".8"/>`;
  $('gLand').innerHTML=M.shape.map((d,i)=>`<path class="pv" data-i="${i}" d="${d}" stroke-width=".8"/>`).join('');
  $('gLanes').innerHTML=M.lanes.map(([i,j])=>{const a=M.site[i],b=M.site[j],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,o=Math.min(22,L*.3);
    if(![.35,.5,.65].some(t=>isSea(a[0]+dx*t,a[1]+dy*t)))return`<line x1="${a[0]+ux*12}" y1="${a[1]+uy*12}" x2="${b[0]-ux*12}" y2="${b[1]-uy*12}" stroke="#3a2e22" stroke-width="5" stroke-dasharray="1.2 3.5" opacity=".8"/><line x1="${a[0]+ux*12}" y1="${a[1]+uy*12}" x2="${b[0]-ux*12}" y2="${b[1]-uy*12}" stroke="#3a2e22" stroke-width="1.4" opacity=".85"/>`;
    M.sea.add(i+'-'+j);M.sea.add(j+'-'+i);
    const port=(x,y)=>`<g><circle cx="${x}" cy="${y}" r="6.5" fill="#f4efe2" stroke="#1d2b33" stroke-width="1"/><use href="#anchor" x="${x-5}" y="${y-5}" width="10" height="10"/></g>`;
    return`<line x1="${a[0]+ux*o}" y1="${a[1]+uy*o}" x2="${b[0]-ux*o}" y2="${b[1]-uy*o}" stroke="#1d2b33" stroke-width="1.6" stroke-dasharray="5 4" opacity=".85"/>${L>60?`<use href="#ship" x="${mx-8}" y="${my-8}" width="16" height="16"/>`:''}${port(a[0]+ux*o,a[1]+uy*o)}${port(b[0]-ux*o,b[1]-uy*o)}`}).join('');
  const TI={M:['▲▲','#5a4630'],H:['⌒⌒','#3d5a2a'],W:['≈≈','#2f5d6b'],D:['∴∴','#8a6a2a']},RI={coal:['■','#1b1b1b'],oil:['●','#111'],grain:['✱','#a8820e']};
  $('gNames').innerHTML=PROV.map((p,i)=>{const[x,y]=M.site[i],t=TI[terr(i)],r=res(i)&&RI[res(i)];
    return `<text class="nm" x="${x}" y="${y+15}">${p[1]}</text>${t?`<text class="nm tg" x="${x-(r?6:0)}" y="${y+23}" style="fill:${t[1]}">${t[0]}</text>`:''}${r?`<text class="nm tg" x="${x+(t?9:0)}" y="${y+23}" style="fill:${r[1]}">${r[0]}</text>`:''}`}).join('');
}
function render(){
  if(!S)return;
  const P=V||S.prov,land=$('gLand').children;
  P.forEach((x,i)=>{const c=colOf(x.o);land[i].setAttribute('fill',c);land[i].setAttribute('stroke',c)});
  let b0='',b1='',b2='';
  for(const[a,b,d]of M.edges){if(a<0||b<0)b0+=d;else if(P[a].o===P[b].o)b1+=d;else b2+=d}
  $('gBord').innerHTML=`<path d="${b1}" stroke="#0003" stroke-width=".6" fill="none"/><path d="${b0}" stroke="#1d2b33" stroke-width="1.1" fill="none"/><path d="${b2}" stroke="#151510" stroke-width="1.8" fill="none"/>`;
  // selection overlay + odds labels
  OD={};let ov='',labels='';const s=S.sel;
  if(aiming&&!V)ov+=dimOthers();
  else if(s>=0&&!V){ov+=`<path d="${M.shape[s]}" fill="#fff" opacity=".35" pointer-events="none"/>`;
    if(S.prov[s].o===S.me&&S.prov[s].r>0&&!S.over){const n=amount(S.prov[s]);
      if(byAir())ov+=`<circle cx="${M.site[s][0]}" cy="${M.site[s][1]}" r="${airRange(S.me)}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="8 6" opacity=".8" pointer-events="none"/>`;
      for(const j of targets(s)){const o=S.prov[j].o,nv=via(s,j);
        if(nv===true&&(o===S.me||act(o)))ov+=`<line x1="${M.site[s][0]}" y1="${M.site[s][1]}" x2="${M.site[j][0]}" y2="${M.site[j][1]}" stroke="#eaf6fb" stroke-width="1.6" stroke-dasharray="3 4" opacity=".9" pointer-events="none"/>`;
        if(o===S.me)ov+=`<path d="${M.shape[j]}" fill="url(#hatch)" pointer-events="none"/>`;
        else if(act(o)){const al=ally(S.me,o);ov+=`<path d="${M.shape[j]}" fill="url(#${al?'hatchY':'hatchR'})" pointer-events="none"/>`;
          const od=OD[j]=odds(n,j,S.me,nv),[cx,cy]=M.site[j],t=(nv===true?'⚓':'')+Math.round(od*100)+'%';
          const lw=(al?14:0)+16+t.length*5;labels+=`<g class="odd" pointer-events="none"><rect x="${cx-lw/2}" y="${cy-27}" width="${lw}" height="14" rx="7" fill="${od>=.65?'#7cc47c':od>=.4?'#e3b341':'#e06055'}" stroke="${al?'#ffd34d':'#111'}" stroke-width="${al?1.6:1}"/><text x="${cx}" y="${cy-20}">${al?'ally ':''}${t}</text></g>`}}}}
  $('gOver').innerHTML=ov;
  const CUT=V?new Set():cutSet();
  $('gChips').innerHTML=P.map((x,i)=>{
    const[cx,cy]=M.site[i];
    if(!act(x.o))return PROV[i][7]?`<use href="#star" x="${cx-6}" y="${cy-6}" width="12" height="12"/>`:'';
    const t=troops(x),w=8+t.replace(/[ ()]/g,"").length*6+(waiting(x)?8:0),c=POW[x.o].c;
    const cap=PROV[i][7]?`<use href="#star" x="${cx-w/2-13}" y="${cy-6}" width="12" height="12"/>`:'';
    const forts=x.f?`<rect x="${cx-w/2}" y="${cy+7}" width="${w}" height="${1.6+x.f*1.2}" fill="#1b1a12"/>`:'';
    const ring=!V&&x.o===S.me&&x.r>0&&!S.over?`<rect x="${cx-w/2-2.5}" y="${cy-9.5}" width="${w+5}" height="19" rx="6" fill="none" stroke="#fff" stroke-width="1.6"/>`:'';
    const cm=CUT.has(i)?`<rect x="${cx-w/2-4}" y="${cy-11}" width="${w+8}" height="22" rx="7" fill="none" stroke="#ff3b2f" stroke-width="1.6" stroke-dasharray="3 2"/><g transform="translate(${cx+w/2+2},${cy-12})"><circle r="5.5" fill="#ff3b2f" stroke="#111" stroke-width=".8"/><path d="M-2.6-2.6L2.6 2.6M2.6-2.6L-2.6 2.6" stroke="#fff" stroke-width="1.5"/></g>`:'';
    return `<g class="chip" pointer-events="none">${cap}${ring}${cm}<rect x="${cx-w/2}" y="${cy-7}" width="${w}" height="14" rx="4" fill="${c}"/><text x="${cx}" y="${cy+4}">${t}</text>${forts}</g>`}).join('')+labels;
  $('hDate').textContent=dateOf(S.endless?S.turn:Math.min(S.turn,lastT()));$('hGold').textContent=S.gold[S.me];
  $('prog').style.width=(S.endless?100:Math.min(S.turn,lastT())/lastT()*100)+'%';
  const eb=$('endBtn');eb.disabled=!!S.over||busy;eb.textContent=phase==='enemy'?'Enemy moving…':phase==='battle'?'Battle…':'End turn ▶';
  eb.classList.toggle('pulse',!busy&&!S.over&&owned(S.me).every(i=>S.prov[i].r===0||!M.adj[i].some(j=>enemy(S.me,S.prov[j].o))));
  const um=!busy&&!S.over&&lastMove();$('undoBtn').hidden=!um;if(um)$('undoBtn').title=`Return ${um.n} from ${PROV[um.b][1]} to ${PROV[um.a][1]} (Ctrl+Z)`;
  renderSP();renderHint();renderTabs();renderPane();save();
}
function renderHint(){
  const h=$('hint');let n='',t='',btn='';
  const s=S.sel,me=S.me;
  if(S.over){n='★';t=`The war is over: ${S.over.t.toLowerCase()}.`;btn='<button data-h="res">Results</button>'}
  else if(phase==='enemy'){n='!';t='Enemy turn: watch their attacks on the map.';btn='<button data-h="skip">Skip ▶▶</button>'}
  else if(phase==='battle'){n='⚔';t='Battle in progress…'}
  else if(busy){n='★';t='Get ready…'}
  else if(aiming){n='★';t=`${TR[me].sp.n}: click one of your highlighted provinces. The divisions arrive there and can move next turn.`}
  else if(s<0){const ready=owned(me).filter(i=>S.prov[i].r>0&&reach(i).some(j=>enemy(me,S.prov[j].o)));
    if(ready.length){n='1';t='Click one of your provinces. A white ring means its troops can still move.'}
    else{n='✓';t='Your front-line troops have all moved. Recruit or dig trenches, or press End turn.'}}
  else if(S.prov[s].o!==me){n='1';t=`${PROV[s][1]} isn't yours. Click one of your own provinces to give orders.`}
  else if(byAir()){n='✈';t=`Flight from ${PROV[s][1]}: click a striped province inside the circle. Up to ${AIRCAP} troops; over enemy land they can be shot down (included in the %).`}
  else if(S.prov[s].r>0){n='2';t='Click a red-striped province to attack it (the % is your chance to win), or a white-striped one to move troops there.'}
  else{n='2';t='These troops have already moved this turn. You can still recruit or dig trenches here.'}
  const bb=S.buff?.[me];if(bb&&S.turn<=bb.until&&!busy)t=`★ ${bb.by||TR[me].sp.n} is active. `+t;
  h.innerHTML=`<span class="n">${n}</span><span class="t">${t}</span>${btn}`;
}
$('hint').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.h==='skip')skip=true;if(b.dataset.h==='res')showEnd()});
function renderTabs(){
  const nl=S.log.length-seenLog;
  $('tabs').innerHTML=[['prov','Orders'],['nat','Nation'],['war','War'],['log','News']].map(([k,l])=>`<button data-t="${k}" class="${tab===k?'on':''}">${l}${k==='log'&&nl>0&&tab!=='log'?`<i>${Math.min(nl,99)}</i>`:''}</button>`).join('');
}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;tab=b.dataset.t;if(tab==='log')seenLog=S.log.length;render()});
const sw=o=>`<span class="sw" style="background:${colOf(o)}"></span>`;
function traitCard(p,mine){const t=TR[p];if(!t)return'';const sp=t.sp,rdy=spReady(p),wait=(S.sp?.[p]??0)-S.turn,b=S.buff?.[p],on=b&&!b.by&&S.turn<=b.until;
  return `<div class="card trait"><h3>National character</h3>
    <div class="tr good"><b>▲ ${t.adv[0]}</b><span>${t.adv[1]}</span></div>
    <div class="tr bad"><b>▼ ${t.dis[0]}</b><span>${t.dis[1]}</span></div>
    <div class="tr sp"><b>★ Superpower: ${sp.n}</b><span>${sp.d}. Can be used every ${sp.cd} turns.</span>
    ${mine?(on?'<span class="spon">Active this turn</span>':`<button data-sp="1" class="gold" ${!rdy||S.over||busy?'disabled':''}>${rdy?`Activate ${sp.n}${sp.target?(S.sel>=0&&S.prov[S.sel].o===p?` in ${PROV[S.sel][1]}`:' (then pick a province)'):''}`:`Ready in ${wait} turn${wait>1?'s':''}`}</button>`):(rdy?'<span class="spon">Ready to use</span>':`<span class="muted">Ready in ${wait} turn${wait>1?'s':''}</span>`)}</div></div>`}
function renderPane(){
  const me=S.me,g=S.gold[me];let h='';
  if(tab==='prov'){
    const s=S.sel;
    if(s<0){
      const ready=owned(me).filter(i=>S.prov[i].r>0&&M.adj[i].some(j=>enemy(me,S.prov[j].o)));
      h=`<div class="card"><h3>Your orders</h3><p class="muted">Pick a province on the map, or jump to one of your front-line provinces with troops ready:</p></div>`;
      if(ready.length)h+=`<div class="tgt">${ready.map(i=>`<button class="tc" data-sel="${i}" style="--c:${POW[me].c}"><span class="a">${PROV[i][1]}</span><span class="chance">${S.prov[i].r} ready</span><span class="b">Borders ${M.adj[i].filter(j=>enemy(me,S.prov[j].o)).map(j=>PROV[j][1]).join(', ')}</span></button>`).join('')}</div>`;
      else h+=`<p class="muted">No front-line troops are waiting for orders. Recruit, dig in, or press <b>End turn</b>.</p>`;
    }else{
      const x=S.prov[s],P=PROV[s],o=x.o,mine=o===me&&!S.over;
      h=`<div class="card"><h3>${act(o)?POW[o].n:(o==='N'?'Neutral country':POW[o].n+' (not at war yet)')}${o===me?' · yours':enemy(me,o)?(fac(o)===fac(me)?' · at war with you (former ally)':' · enemy'):act(o)?' · ally':''}</h3>
        <div class="big">${sw(o)}${P[1]}${P[7]?' <svg width="18" height="18"><use href="#star" width="18" height="18"/></svg>':''}</div>
        <div class="pills"><span class="pill">Troops <b>${act(o)?troops(x):'none'}</b>${o===me?waiting(x)?' next turn':' · all ready':''}</span><span class="pill">Trenches <b>${x.f}/3</b></span><span class="pill">Industry <b>${P[5]||0}</b></span><span class="pill" title="${TERR[terr(s)].e}">${TERR[terr(s)].n}${terr(s)!=='P'?` · <b>${TERR[terr(s)].e}</b>`:''}</span>${res(s)?`<span class="pill">${RES[res(s)].n} · <b>${RES[res(s)].e}</b></span>`:''}${P[7]?'<span class="pill"><b>Capital</b></span>':''}${act(o)&&cut(s)?`<span class="pill cutp">✂ Cut off: −40% defence</span>`:''}</div>${act(o)&&cut(s)?`<p class="muted" style="margin-top:8px">${o===me?'This province has no friendly route back to your capital. Reconnect it, or it will be easy to attack.':'No route back to its capital, so its troops are out of supply and easier to beat.'}</p>`:''}
        ${!act(o)?`<p class="muted" style="margin-top:8px">You can't enter neutral countries.</p>`:''}</div>`;
      if(mine){
        if(x.r>0){
          const air=byAir(),cap=v=>air?Math.min(AIRCAP,v):v,n=amount(x),od0=j=>OD[j]??0,al=airLeft(me);
          let nb=targets(s).filter(j=>S.prov[j].o===me||act(S.prov[j].o)).sort((a,b)=>(S.prov[a].o===me)-(S.prov[b].o===me)||(air?od0(b)-od0(a):0));
          const more=air?nb.length:0;if(air)nb=nb.filter(j=>S.prov[j].o!==me).slice(0,8);
          const blocked=air?[]:M.adj[s].filter(j=>!act(S.prov[j].o));
          const sea=j=>air?S.prov[j].o===me?'':` <span class="sea">✈ ${Math.round(shotP(me,j)*100)}% shot down</span>`:isNav(s,j)?' <span class="sea">⚓ landing −30%</span>':isLane(s,j)?' <span class="sea">⚓ by sea</span>':'';
          if(tl(me,'air'))h+=`<div class="seg"><button data-air="" class="${air?'':'on'}">Land and sea</button><button data-air="1" class="${air?'on':''}" ${al?'':'disabled'}>✈ By air (${al} left)</button></div>`;
          h+=`<div class="card"><h3>1 · How many troops to send?</h3><div class="seg">${['all','half','one'].map(k=>`<button data-amt="${k}" class="${S.amt===k?'on':''}">${{all:`${cap(x.r)<x.r?'Max':'All'} (${cap(x.r)})`,half:`Half (${cap(Math.ceil(x.r/2))})`,one:'One'}[k]}</button>`).join('')}</div>
            <h3>2 · Where to?</h3>${nb.length?`<div class="tgt">${nb.map(j=>{const y=S.prov[j];
              if(y.o===me)return `<button class="tc" data-go="${j}" style="--c:${POW[me].c}"><span class="a">Move to ${PROV[j][1]}${sea(j)}</span><span class="chance" style="color:var(--dim)">${y.t} → ${y.t+n}</span></button>`;
              const od=OD[j]??odds(n,j,me,via(s,j));
              return `<button class="tc" data-go="${j}" style="--c:${POW[y.o].c}"><span class="a">${ally(me,y.o)?'Betray &amp; attack':'Attack'} ${PROV[j][1]}${sea(j)}</span><span class="chance" style="color:${oddsCol(od)}">${Math.round(od*100)}%</span><span class="b">${n} of yours vs ${y.t} ${POW[y.o].n}${y.f?air?', trenches ignored':` in trenches (lvl ${y.f})`:''}${PROV[j][7]?', capital':''} · ${oddsWord(od)}${cut(j)?'<br><span class="cutn">✂ Cut off from their capital: defenders −40%</span>':''}${terr(j)!=='P'?`<br><span style="color:#d8c79a">${TERR[terr(j)].n}: ${TERR[terr(j)].e.toLowerCase()}</span>`:''}${ally(me,y.o)?'<br><span class="cutn">⚠ Your ally: attacking declares war on them</span>':''}</span><span class="bar"><i style="width:${od*100}%;background:${oddsCol(od)}"></i></span></button>`}).join('')}</div>`:`<p class="muted">${air?'No enemy provinces in range.':'No neighbours you can enter.'}</p>`}${air?`<p class="muted" style="margin-top:8px">✈ ${more} provinces in range${nb.length?'; the best attacks are listed':''}. Click any striped one on the map, including your own to move troops there safely. If a flight is shot down, everyone aboard is lost.</p>`:''}
            ${air?'':(()=>{const nt=navalThreat(me)[s];return nt?`<p class="cutn" style="margin-top:8px">⚓ Enemy fleets can land up to ${Math.round(nt/.7)} troops here.</p>`:''})()}
            ${air?'':M.basin[s].length&&!navRange(me)?'<p class="muted" style="margin-top:8px">⚓ This is a coastal province. Research <b>Navy</b> in the Nation tab to land troops on other coasts.</p>':M.basin[s].length?`<p class="muted" style="margin-top:8px">⚓ Your navy (level ${tl(me,'navy')}) can land troops on coasts in the same sea within range. Landings fight 30% weaker.</p>`:''}
            ${blocked.length?`<div class="tgt" style="margin-top:8px">${blocked.map(j=>{const o=S.prov[j].o;return `<div class="tc off" style="--c:${colOf(o)}"><span class="a">${PROV[j][1]}${sea(j)}</span><span class="chance" style="color:var(--dim)">${act(o)?'Ally':'Neutral'}</span><span class="b">${act(o)?`${POW[o].n} is on your side. You can't attack allies.`:o==='N'?'Neutral country. Armies can\'t enter.':`${POW[o].n} hasn't joined the war yet.`}</span></div>`}).join('')}</div>`:''}</div>`;
        }else h+=`<div class="card"><p class="muted">These troops have already moved this turn. New recruits can move next turn.</p></div>`;
        h+=`<div class="card"><h3>Build here</h3><div class="act">
          <button data-a="rec1" ${g<RC(me)?'disabled':''}><b>Recruit 1</b><small>${RC(me)} gold · ready next turn</small></button>
          <button data-a="rec5" ${g<RC(me)*5?'disabled':''}><b>Recruit 5</b><small>${RC(me)*5} gold · ready next turn</small></button>
          <button class="w" data-a="fort" ${x.f>=3||g<fortCost(x.f,me)?'disabled':''}><b>${x.f>=3?'Trenches at maximum':'Dig trenches (level '+(x.f+1)+')'}</b><small>${x.f>=3?'Defenders here already fight at full strength.':fortCost(x.f,me)+' gold · defenders here fight 10% harder per level, except against air attacks'}</small></button></div>
          ${g<RC(me)?'<p class="muted" style="margin-top:8px">Not enough gold. You earn more at the start of each turn.</p>':''}</div>`;
      }
      h+=`<button data-sel="-1">Close</button>`;
    }
  }
  if(tab==='nat'){
    const gi=grossIncome(me),up=upkeep(me);
    h=`<div class="card"><h3>${POW[me].n}</h3><div class="big">${sw(me)}${g} gold</div>
      <div class="kv" style="margin-top:10px"><span>Income</span><b>+${gi} from ${owned(me).length} provinces</b><span>Upkeep</span><b>−${up} for ${owned(me).reduce((a,i)=>a+S.prov[i].t,0)} divisions</b><span>Resources</span><b>${['coal','oil','grain'].map(r=>`${RES[r].n} ${resCount(me,r)}`).join(' · ')}</b><span>Next turn</span><b>+${income(me)} gold</b></div></div>
      ${traitCard(me,true)}
      <div class="card"><h3>Research</h3><div class="act">${TECH.map(t=>{const l=tl(me,t.k),lock=S.turn<(t.from||0),mx=l>=t.max;
        return `<button data-tech="${t.k}" ${!canTech(me,t)||S.over?'disabled':''}><b>${t.n} ${l}/${t.max}</b><small>${t.d}${mx?' · maxed':lock?` · available from ${dateOf(t.from)}`:` · ${tcost(t.k,l,me)} gold`}</small></button>`}).join('')}</div></div>`;
  }
  if(tab==='war'){
    const myF=fac(me),a=score(myF),b=rivals(),tot=a+b||1,left=lastT()-S.turn+1;
    h=`<div class="card"><h3>Who is winning? (industry held)</h3><div class="vs"><div style="width:${a/tot*100}%;background:#3f7d4f">You ${a}</div><div style="width:${b/tot*100}%;background:#8a3a34;justify-content:flex-end">${b} ${S.mode==='faith'?'Strongest rival':'Enemy'}</div></div>
      <p class="muted" style="margin-top:8px">Difficulty: <b>${DF().n}</b>. ${S.endless?'Endless war: no armistice. Fight until one side surrenders.':left>0?`${left} turns until the armistice in November ${endYear()}${lastT()>LAST?'':' (you can extend it then)'}.`:'The war is over.'} Enemy great powers still fighting: ${MAJORS.filter(p=>fac(p)!==myF&&act(p)).map(p=>POW[p].n).join(', ')||'none'}.</p></div>`;
    const list=Object.keys(POW).filter(k=>S.act[k]!==false),mx=Math.max(...list.map(k=>owned(k).reduce((s,i)=>s+S.prov[i].t,0)),1);
    for(const f of ['X','L','E','C','K','O','P'].filter(f=>list.some(k=>fac(k)===f)))h+=`<div class="card"><h3>${SIDE[f]}${f===myF?' (your side)':''}</h3><div class="pw">${list.filter(k=>fac(k)===f).map(k=>{const tr=owned(k).reduce((s,i)=>s+S.prov[i].t,0);
      return `<div class="r ${S.act[k]==='out'?'out':''}"><span>${sw(k)} <span class="nmx">${POW[k].n}</span>${k===me?' (you)':''}</span><span>${act(k)?`${owned(k).length} prov · ${tr} div`:'surrendered'}</span><span class="bar"><i style="width:${act(k)?tr/mx*100:0}%;background:${POW[k].c}"></i></span>${TR[k]&&act(k)&&k!==me?`<span class="muted" style="grid-column:1/-1;font-size:12.5px">▲ ${TR[k].adv[0]} · ▼ ${TR[k].dis[0]} · ★ ${TR[k].sp.n} ${spReady(k)?`<b style="color:${enemy(me,k)?'var(--bad)':'var(--brass)'}">ready</b>`:`in ${(S.sp?.[k]??0)-S.turn}`}</span>`:''}</div>`}).join('')}</div></div>`;
  }
  if(tab==='log'){
    let last=-1,lh='';for(const l of S.log){if(l.t!==last){lh+=`<div class="m">${dateOf(l.t)}</div>`;last=l.t}lh+=`<div class="${l.k}">${l.m}</div>`}
    h=`<div class="card"><h3>Dispatches</h3><div id="log">${lh}</div></div>`;
  }
  $('pane').innerHTML=h;
}
$('pane').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!S||S.over||busy)return;const me=S.me,s=S.sel,x=S.prov[s];
  if(b.dataset.sp){fireSP(s);return}
  aiming=false;
  if(b.dataset.sel!==undefined){S.sel=+b.dataset.sel;if(S.sel>=0)centerOn(S.sel);render();return}
  if(b.dataset.amt){S.amt=b.dataset.amt;render();return}
  if(b.dataset.air!==undefined){airSel=b.dataset.air?s:-1;render();return}
  if(b.dataset.go){order(s,+b.dataset.go);return}
  const a=b.dataset.a;
  if(a==='rec1'||a==='rec5'){const n=a==='rec1'?1:5;if(S.gold[me]>=n*RC(me)){S.gold[me]-=n*RC(me);x.t+=n;toast(`${n} division${n>1?'s':''} raised in ${PROV[s][1]}. They can move next turn.`)}}
  if(a==='fort'&&x.f<3&&S.gold[me]>=fortCost(x.f,me)){S.gold[me]-=fortCost(x.f,me);x.f++;toast(`Trenches at ${PROV[s][1]} are now level ${x.f}.`)}
  if(b.dataset.tech){const t=TECH.find(t=>t.k===b.dataset.tech);if(canTech(me,t)){buyTech(me,t);toast(`${t.n} level ${tl(me,t.k)}: ${t.d.toLowerCase()}.`)}}
  render();
});
$('endBtn').addEventListener('click',endTurn);

// ================= HOVER TOOLTIP =================
const tip=$('tip');
function showTip(e){
  if(!S||busy){tip.style.display='none';return}
  const el=e.target.closest?.('[data-i]');if(!el){tip.style.display='none';return}
  const i=+el.dataset.i,x=S.prov[i],o=x.o,s=S.sel;
  let h=`<b>${PROV[i][1]}</b> <span style="color:var(--dim)">· ${TERR[terr(i)].n}${res(i)?' · '+RES[res(i)].n:''}</span><br>${act(o)?`${POW[o].n} · ${troops(x)} troops${x.f?` · trenches ${x.f}`:''}`:o==='N'?'Neutral':'Not at war yet'}${act(o)&&cut(i)?'<br><span style="color:#ff6a5f">✂ Cut off from capital: −40% defence</span>':''}`;
  if(s>=0&&s!==i&&validTarget(s,i))h+=S.prov[i].o===S.me?`<br><span style="color:var(--brass)">Click to move ${amount(S.prov[s])} here</span>`:`<br><span style="color:${oddsCol(OD[i]??0)}">Click to attack · ${Math.round((OD[i]??0)*100)}% to win</span>`;
  else if(act(o)&&o!==S.me&&!enemy(S.me,o))h+=`<br><span style="color:var(--dim)">Your ally. Attacking it declares war.</span>`;
  else if(o===S.me&&x.r>0&&s!==i)h+=`<br><span style="color:var(--brass)">${x.r} ready · click to give orders</span>`;
  tip.innerHTML=h;tip.style.display='block';
  const r=$('mapWrap').getBoundingClientRect();let lx=e.clientX-r.left+14,ly=e.clientY-r.top+14;
  if(lx>r.width-240)lx-=250;if(ly>r.height-80)ly-=90;tip.style.left=lx+'px';tip.style.top=ly+'px';
}

// ================= PAN / ZOOM =================
const svg=$('map');let vb={x:0,y:0,w:W,h:H};
const MINVB=120,maxVB=asp=>Math.max(W,H/asp)*1.15; // narrowest and widest view, in map units
// Applies vb. The room to pan shrinks while zooming out, so the fully zoomed-out view is always centred on the map.
function setVB(){const r=svg.getBoundingClientRect(),asp=r.width?r.height/r.width:H/W,mw=maxVB(asp);vb.w=Math.min(mw,Math.max(MINVB,vb.w));vb.h=vb.w*asp;
  const k=Math.min(1,(mw-vb.w)/(mw*.5)),fit=(v,len,size)=>{const c=(size-len)/2,room=k*Math.max(0,size/2-len*.1);return Math.min(c+room,Math.max(c-room,v))};
  vb.x=fit(vb.x,vb.w,W);vb.y=fit(vb.y,vb.h,H);
  svg.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);svg.classList.toggle('z',vb.w<W/2.2)}
addEventListener('resize',()=>setVB());
function zoomAt(f,px,py){const r=svg.getBoundingClientRect();f=Math.min(maxVB(r.height/r.width||H/W)/vb.w,Math.max(MINVB/vb.w,f)); // stop at the limits, or the view would drift
  const sc=Math.max(vb.w/r.width,vb.h/r.height),ox=(r.width-vb.w/sc)/2,oy=(r.height-vb.h/sc)/2;
  const mx=vb.x+(px-r.left-ox)*sc,my=vb.y+(py-r.top-oy)*sc;vb.w*=f;vb.h*=f;const nsc=sc*f;vb.x=mx-(px-r.left-ox)*nsc;vb.y=my-(py-r.top-oy)*nsc;setVB()}
async function goHome(){const c=owned(S.me).find(i=>PROV[i][7])??owned(S.me)[0];if(c===undefined)return;
  const[x,y]=M.site[c],x0=vb.x,y0=vb.y,tx=x-vb.w/2,ty=y-vb.h/2,N=skip?1:14;
  for(let k=1;k<=N;k++){const t=k/N,e=t*(2-t);vb.x=x0+(tx-x0)*e;vb.y=y0+(ty-y0)*e;setVB();await new Promise(r=>setTimeout(r,N>1?22:0))}}
function centerOn(i){const[x,y]=M.site[i];vb.x=x-vb.w/2;vb.y=y-vb.h/2;setVB()}
function ensureVisible(i){const[x,y]=M.site[i],mx=vb.w*.15,my=vb.h*.18;if(x<vb.x+mx||x>vb.x+vb.w-mx||y<vb.y+my||y>vb.y+vb.h-my)centerOn(i)}
// Fingers (or the mouse) on the map. `down` is where the current drag started; `pinch` the last distance and midpoint of two fingers.
const ptr=new Map();let down=null,moved=false,pinch=null;
const twoFingers=()=>{const[a,b]=[...ptr.values()];return{d:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}};
// Whenever a finger is added or lifted, start over from the current view, or the map would jump back to where an older drag began.
function regrip(){pinch=ptr.size===2?twoFingers():null;down=null;if(ptr.size===1){const[x,y]=[...ptr.values()][0];down={x,y,vx:vb.x,vy:vb.y}}}
svg.addEventListener('pointerdown',e=>{if(e.isPrimary)ptr.clear(); // first finger: forget any whose release the browser never reported
  ptr.set(e.pointerId,[e.clientX,e.clientY]);tip.style.display='none';regrip();
  if(ptr.size===1){down.i=e.target.closest('[data-i]')?.dataset.i;moved=false}else moved=true});
svg.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId)){if(e.pointerType==='mouse')showTip(e);return}ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch){const n=twoFingers(),r=svg.getBoundingClientRect(),sc=Math.max(vb.w/r.width,vb.h/r.height);
    vb.x-=(n.x-pinch.x)*sc;vb.y-=(n.y-pinch.y)*sc;zoomAt(pinch.d/n.d,n.x,n.y);pinch=n;return}
  if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(!moved&&Math.hypot(dx,dy)<7)return;
  if(!moved){moved=true;svg.setPointerCapture(e.pointerId);svg.classList.add('drag')}
  const r=svg.getBoundingClientRect(),sc=Math.max(vb.w/r.width,vb.h/r.height);vb.x=down.vx-dx*sc;vb.y=down.vy-dy*sc;setVB()});
const lift=e=>{if(!ptr.delete(e.pointerId))return;svg.classList.remove('drag');const i=down?.i;regrip();
  if(e.type==='pointerup'&&!ptr.size&&!moved&&i!==undefined)clickProv(+i)};
svg.addEventListener('pointerup',lift);svg.addEventListener('pointercancel',lift);
svg.addEventListener('pointerleave',()=>tip.style.display='none');
svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.deltaY>0?1.15:1/1.15,e.clientX,e.clientY)},{passive:false});
// Keep the browser from zooming or scrolling the page itself. iOS Safari ignores user-scalable=no, so its touches are blocked here:
// a second finger as soon as it lands (once a pinch has begun it can't be cancelled), and any drag outside something that scrolls.
// If the page got zoomed anyway, nothing is blocked (or there would be no way back out) and unzoom() tries to reset it.
const pageZoomed=()=>(window.visualViewport?.scale??1)>1.02;
const canScroll=el=>{const s=el.closest?.('#pane,.ov,#battle');return!!s&&s.scrollHeight>s.clientHeight};
const block=e=>{if(!pageZoomed()&&e.cancelable)e.preventDefault()},active={passive:false};
for(const t of['gesturestart','gesturechange','dblclick'])document.addEventListener(t,block,active);
document.addEventListener('touchstart',e=>{if(e.touches.length>1)block(e)},active);
document.addEventListener('touchmove',e=>{if(e.touches.length>1||!canScroll(e.target))block(e)},active);
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},active);
function unzoom(){
  const z=pageZoomed();document.documentElement.classList.toggle('zoomed',z);if(!z)return;
  const m=document.querySelector('meta[name=viewport]'),c=m.content;m.content='width=device-width,initial-scale=1';requestAnimationFrame(()=>{m.content=c;scrollTo(0,0)})}
document.addEventListener('touchend',e=>{if(!e.touches.length&&pageZoomed())setTimeout(unzoom,50)});
window.visualViewport?.addEventListener('resize',()=>document.documentElement.classList.toggle('zoomed',pageZoomed()));
const zc=f=>{const r=svg.getBoundingClientRect();zoomAt(f,r.left+r.width/2,r.top+r.height/2)};
$('zIn').onclick=()=>zc(1/1.4);$('zOut').onclick=()=>zc(1.4);
$('zFit').onclick=()=>{const r=svg.getBoundingClientRect(),asp=r.height/r.width;vb.w=Math.max(W,H/asp);vb.h=vb.w*asp;vb.x=(W-vb.w)/2;vb.y=(H-vb.h)/2;setVB()};
function focusCap(){if(!S)return;const c=owned(S.me).find(i=>PROV[i][7])??owned(S.me)[0];if(c===undefined)return;const[x,y]=M.site[c],r=svg.getBoundingClientRect();vb.w=r.width<600?340:W/2.2;vb.h=vb.w*(r.height/r.width||1);vb.x=x-vb.w/2;vb.y=y-vb.h/2;setVB()}
$('zCap').onclick=focusCap;

// ================= SETUP / END =================
function showEnd(){
  const o=S.over,st=$('endStamp');st.textContent=o.win?'VICTORY':'DEFEAT';st.style.color=o.win?'var(--good)':'var(--bad)';
  $('endP').textContent=o.m;
  const k=S.stats;
  $('endStats').innerHTML=[['Difficulty',DF().n],['Battles won',k.won],['Attacks failed',k.lost],['Provinces captured',k.taken],['Enemy losses',k.killed],['Your losses',k.dead],['Provinces now',owned(S.me).length]].map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('');
  const c=svg.cloneNode(true);c.removeAttribute('id');c.setAttribute('viewBox',`0 0 ${W} ${H}`);c.querySelector('#gOver').innerHTML='';c.querySelector('#gFx').innerHTML='';
  c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));c.querySelectorAll('.chip').forEach(n=>n.remove());
  $('endMap').innerHTML='';$('endMap').appendChild(c);
  $('endOv').hidden=false;
}
function drawMode(){$('modeSeg').innerHTML=Object.entries(MODES).map(([k,m])=>`<button data-m="${k}" class="${modePick===k?'on':''}">${m.n}</button>`).join('');$('modeTxt').textContent=MODES[modePick].d;$('story').hidden=modePick!=='war'}
$('modeSeg').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){modePick=b.dataset.m;drawPicks()}});
function drawPicks(){setMode(modePick);if(!MAJORS.includes(pick))pick='IL';drawMode();$('picks').innerHTML=MAJORS.map(k=>{const t=TR[k];return `<button data-p="${k}" class="${pick===k?'on':''}"><span class="sw" style="background:${POW[k].c}"></span>${POW[k].n}${k==='IL'&&modePick==='war'?' · recommended':''}<small>${SIDE[sideOf(k,modePick)]}. ${MODES[modePick].blurb?.[k]??BLURB[k]}</small><small class="pt"><span style="color:var(--good)">▲ ${t.adv[0]}</span> · <span style="color:var(--bad)">▼ ${t.dis[0]}</span><br><span style="color:var(--brass)">★ ${t.sp.n}</span>: ${t.sp.d}</small></button>`}).join('')}
function drawDiff(){$('diffSeg').innerHTML=Object.entries(DIFF).map(([k,d])=>`<button data-d="${k}" class="${diffPick===k?'on':''}">${d.n}</button>`).join('');$('diffTxt').textContent=DIFF[diffPick].d}
$('diffSeg').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(b){diffPick=b.dataset.d;drawDiff()}});drawDiff();
$('picks').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){pick=b.dataset.p;drawPicks()}});
$('startBtn').onclick=async()=>{newGame(pick);if($('longChk').checked)S.endless=true;$('startOv').hidden=true;render();focusCap();
  let first=true;try{first=!localStorage.getItem('gw-help')}catch(e){}
  if(first){$('helpOv').hidden=false;try{localStorage.setItem('gw-help','1')}catch(e){}}
  else{busy=true;phase='start';render();await banner('Your turn',`${dateOf(0)} · War is declared`,'#d2a64e',1300);busy=false;phase='';render()}};
$('againBtn').onclick=()=>{$('endOv').hidden=true;$('startOv').hidden=false;$('backBtn').hidden=true;S=null;drawPicks()};
$('lookBtn').onclick=()=>{$('endOv').hidden=true};
$('helpBtn').onclick=()=>{$('helpOv').hidden=false};
// Changelog, newest first. Each player sees it once per version: to announce an update, add an entry on top with a new `v`.
const CHANGES=[
 {v:1,d:'December 2026',l:[
  ['Superpower animations','Every superpower has its own effect when activated, and attack powers strike the province you attack.'],
  ['Trenches','Each level now gives +10% defence instead of +15%.'],
  ['New research: anti-aircraft guns','From February 1916. Enemy flights over your land are 15% more likely to be shot down per level.'],
  ['New research: field hospitals','From February 1917. 15% of the troops you lose in battle per level return to your capital next turn.'],
  ['Aircraft','Air attacks now ignore trenches completely, but aircraft can only be researched from August 1915 instead of February.'],
  ['Russia is weaker','Its troops fight a little worse, and Brusilov Offensive gives +25% attack instead of +40%.'],
  ['The Vatican is stronger','In War of Faiths it now earns +25% income instead of +20%.'],
  ['iPad and phone','The page no longer scrolls or zooms by accident, and the map and panel always fit on the screen. The panel is now always visible.'],
  ['Map zoom','Zooming all the way out now shows the whole map, centred, instead of drifting towards Britain. Pinching on a touchscreen no longer makes the map jump.']]}];
const NEWSKEY='gw-changes';
function showChanges(){$('newsList').innerHTML=CHANGES.map(c=>`<h3>${c.d}</h3><ul>${c.l.map(([t,s])=>`<li><b>${t}:</b> ${s}</li>`).join('')}</ul>`).join('');$('newsOv').hidden=false}
function changesOnce(){let seen=0;try{seen=+localStorage.getItem(NEWSKEY)||0}catch(e){}if(seen<CHANGES[0].v)showChanges()}
$('newsClose').onclick=()=>{$('newsOv').hidden=true;try{localStorage.setItem(NEWSKEY,CHANGES[0].v)}catch(e){}};
$('newsBtn').onclick=showChanges;
$('helpClose').onclick=()=>{$('helpOv').hidden=true};
$('animChk').onchange=e=>{anim=e.target.checked};

// ================= SAVING =================
// Autosave to localStorage after every render outside animations. Provinces are matched by key and missing fields
// filled from a new game, so saves survive most changes to the code or map.
const SAVE='gw-save';let saving=false;
function save(){if(!saving||!S||busy)return;try{localStorage.setItem(SAVE,JSON.stringify({keys:PROV.map(p=>p[0]),S}))}catch(e){}}
function loadSave(){
  try{const d=JSON.parse(localStorage.getItem(SAVE)),o=d?.S;if(!o||!POW[o.me]||!Array.isArray(o.prov))return null;
    newGame(o.me,o.mode||'war');const b=S,r={...b,...o};
    for(const k in b)if(b[k]&&o[k]&&typeof b[k]==='object'&&!Array.isArray(b[k]))r[k]={...b[k],...o[k]};
    for(const p in b.tech)r.tech[p]={...b.tech[p],...o.tech?.[p]};
    r.prov=PROV.map((p,i)=>({...b.prov[i],...o.prov[d.keys.indexOf(p[0])]}));r.sel=-1;r.confirm=-1;
    return r}catch(e){console.warn('Could not load the saved game',e);return null}finally{S=null}}
$('newBtn').onclick=()=>{if(busy)return;aiming=false;$('backBtn').hidden=!S;drawPicks();$('startOv').hidden=false};
$('backBtn').onclick=()=>{$('startOv').hidden=true;setMode(S.mode);render()};

function boot(d){
  if(typeof d3==='undefined'||!d3.Delaunay){$('loading').textContent='The map library could not load. Reload to try again.';return}
  M=buildMap();buildSvg();drawPicks();setVB();
  const hot=d&&d.prov&&d.me&&d.stats&&d.tech;if(!hot)d=loadSave();
  if(d){S=d;setMode(S.mode);seenLog=S.log.length;saving=true;S.prov.forEach(x=>{if(!(x.t>=0))x.t=0;x.r=Math.max(0,Math.min(x.r,x.t))});for(const k in S.tech)if(S.tech[k].navy===undefined)S.tech[k].navy=k==='GB'?2:['FR','IT','DE'].includes(k)?1:0;$('startOv').hidden=true;render();if(!hot)focusCap();if(S.over)showEnd()}
  else{newGame('IL');render();S=null;saving=true}
  changesOnce();
}
window.claude?.hot?.snapshot?.(()=>S);
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
