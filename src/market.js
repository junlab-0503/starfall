/* ═════════ 장터: 광물은 정해진 값, 돈 버는 재미는 지층 출입권 ═════════
 광물  팔 때 = 기본가 × 판매 보너스(탑 층수 · 흥정 솜씨 · 입주자 분야 보너스), 살 때 = 팔 때 × 1.3 (엘라 입주 후 1.21)
 출입권 지층마다 있다. 1장마다 그 지층 광석이 천천히 채굴 보관함으로 들어온다(약 15시간에 본전).
        값 = 기본값 × 분위기 × (1 + 매수 압력). 소문이 돌면 분위기가 움직이고, 조사단 발표로 크게 오르거나 내린다.
 소문  켜 둔 동안 9~11분마다 하나(동시에 최대 2개), 6~8분 뒤 발표. 발표된 값이 그 지층의 새 기준이 된다(저절로 1로 돌아가지 않음). 진짜인지는 처음에 정해져 저장된다.
        추리 단서: 출처의 적중 기록, 다른 사람의 같은 말(진짜일수록 잦음, 1분에 18% 대 4.5%), 그 지층을 캘 때 나오는 흔적, 값의 미리 움직임, 정보원 감정 */
const sellBon=id=>BON.sell*((BON.dem&&BON.dem[ITEMS[id].s])||1);
function bid(id){return ITEMS[id].p*sellBon(id)}
function ask(id){return bid(id)*Math.max(1+.3*BON.spread,ASKF[id]||0)}
/* v36: 장터에서 재료를 사서 제련해 팔면 이득이 나던 것(예: 백금 광석 + 코크스 → 백금괴, 후반엔 27가지 모두 · 최대 +263%) 막기.
   살 때 값에 '바닥'을 둔다: 어떤 레시피든 재료를 가장 싸게 구하는 길(장터에서 사기 또는 그 재료를 직접 제련)로 모아도
   (가장 좋은 제련 기대 개수 1.23 = 성공 97% + 대성공 26% × 결과물 판매가 × 분야 보너스 차이(건축 재료 외 1.1) × 여유 1.02) 이상이 들게, 모자란 레시피는 덜 두루 쓰이는 쪽 재료(같으면 비싼 쪽, 만들어지는 재료면 그 맨 아래 재료) 값을 올린다.
   팔 때 값(bid)은 그대로 → 직접 캔 재료로 제련하는 이득은 예전 그대로. 사는 값만 오른 재료가 생김 */
const ASKF=(()=>{const F={},E=1.23,BASE=1.21,need=r=>1.02*E*(ITEMS[r.out].s==='build'?1:1.1)*ITEMS[r.out].p,made={},U={},KEEP={};RECIPES.forEach(r=>{(made[r.out]=made[r.out]||[]).push(r);U[r.a]=(U[r.a]||0)+1;U[r.b]=(U[r.b]||0)+1});
  SECTIONS.forEach(s=>s.mats.forEach(([id])=>KEEP[id]=1));LAYERS.forEach(L=>{if(L.req)for(const id in L.req.items)KEEP[id]=1});   // 탑 · 개척 재료는 되도록 그대로(모자란 재료 사기가 비싸지지 않게)
  for(const id in ITEMS)F[id]=BASE;
  const cost=(x,d=0)=>{let c=ITEMS[x].p*F[x],via=null;if(d<6)for(const r of made[x]||[]){const k=(cost(r.a,d+1).c+cost(r.b,d+1).c)/E;if(k<c){c=k;via=r}}return{c,via}};
  const raise=(x,k,d=0)=>{const{via}=cost(x);if(via&&d<6){raise(via.a,k,d+1);raise(via.b,k,d+1)}else F[x]*=k};
  for(let it=0;it<60;it++){let bad=0;for(const r of RECIPES){const have=cost(r.a).c+cost(r.b).c,want=need(r);if(have<want*.999){bad++;const ca=cost(r.a).c,cb=cost(r.b).c,x=!!KEEP[r.a]!==!!KEEP[r.b]?(KEEP[r.a]?r.b:r.a):U[r.a]!==U[r.b]?(U[r.a]<U[r.b]?r.a:r.b):(ca>=cb?r.a:r.b),cx=x===r.a?ca:cb;raise(x,(cx+want-have)/cx)}}if(!bad)break}   // 모자란 만큼은 그 레시피에만 쓰이는 재료(보석 원석 등)에 먼저 → 석탄 · 석영 · 연마 가루처럼 두루 쓰는 재료는 되도록 그대로
  for(const id in F)if(F[id]<=BASE*1.0001)delete F[id];return F})();
function quote(id,n,dir){return n*(dir>0?ask(id):bid(id))}
function sell(id,n){n=Math.min(n,cnt(id));if(n<=0)return 0;const t=bid(id)*n;add(id,-n);S.gold+=t;S.earned+=t;S.bestSale=Math.max(S.bestSale,t);return t}
function buy(id,n){const c=ask(id),k=Math.max(0,Math.min(n,Math.floor(S.gold/c),space()));if(k){S.gold-=c*k;add(id,k)}return{k,t:c*k}}
// 로봇이 캔 n개를 지층의 나올 확률대로 나눈다 (많으면 하나씩 굴리지 않고, 쇠맥 찾기 · 보석 눈썰미 포함)
function splitDrops(n,L=S.layer){const o={};if(n>2000){const d=dropW(L),tot=d.reduce((s,x)=>s+x[1],0);let left=n;d.forEach(([id,w],i)=>{const k=i===d.length-1?left:Math.min(left,Math.round(n*w/tot));if(k>0)o[id]=k;left-=k})}
  else for(let i=0;i<n;i++){const id=rollDrop(L);o[id]=(o[id]||0)+1}
  for(const id in o)o[id]=Math.round(o[id]*(1+extraP(ITEMS[id].s)));return o}
// 넘친 광석 팔기: 원석 값의 50% (핀의 자동 판매 장치를 키우면 더 비싸게). 싼 것부터가 아니라, 보관함에 못 들어간 바로 그 광석을 판다
function sellOverflow(id,n){if(n<=0)return 0;const g=bid(id)*n*ofMul(ul('refiner'));S.gold+=g;S.earned+=g;S.ofN=(S.ofN||0)+n;S.ofG=(S.ofG||0)+g;return g}
// 채굴 보관함으로 (넘치면 판매)
function toBox(id,n){const b=Math.min(n,Math.max(0,boxCap()-boxUsed()));if(b>0)boxAdd(id,b);if(n>b)sellOverflow(id,n-b)}

/* ── 지층 출입권 ── */
const layerAvg=i=>{const d=LAYERS[i].drops,t=d.reduce((s,x)=>s+x[1],0);return d.reduce((s,x)=>s+ITEMS[x[0]].p*x[1],0)/t};
const passBase=i=>BAL.pass.k*layerAvg(i)*Math.pow(BAL.pass.g,i);        // 기본값: 그 지층이 열릴 무렵 몇 분치 수입
const passPer=()=>BAL.pass.per||10,passMax=()=>BAL.pass.max+passPer()*ul('bulk');   // 지층마다 가질 수 있는 장수(기본 + 루카 '큰손 거래처' 단계마다)
const passDiv=i=>passBase(i)/(BAL.pass.pay*3600);                       // 1장이 1초에 벌어 주는 값(광석으로)
const PM=i=>S.pm[i]||(S.pm[i]={m:1,a:1,imp:0});   // m: 지금 분위기, a: 마지막 발표로 정해진 기준(소문이 없을 땐 m이 a 쪽으로)
const passPrice=i=>passBase(i)*PM(i).m*(1+PM(i).imp);
const passHeld=i=>(S.pass[i]&&S.pass[i].n)||0;
// 사고팔기: 한 장 살 때마다 값이 0.1%씩 밀리고(시간이 지나면 풀림), 팔 때는 밀린 만큼 먼저 되돌리고 값을 매긴다
//  → 산 그 자리에서 되팔면 정확히 본전(값이 밀린 덕에 생기는 무위험 수익 없음)
// (v36) 구매 직후 1분 동안 이익을 +1%로 묶던 잠금은 뺌: 소문 발표 직전에 사서 한탕 노리는 것도 출입권의 재미(사용자 요청)
function passBuy(i,n){const P=PM(i);n=Math.min(n,passMax()-passHeld(i));let k=0,t=0;while(k<n){const c=passPrice(i);if(S.gold<c)break;S.gold-=c;t+=c;P.imp+=.001;k++}
  if(k){const h=S.pass[i]||(S.pass[i]={n:0,c:0});h.n+=k;h.c+=t}return{k,t}}
// 판매 견적: 실제로 팔 때와 똑같은 계산 → 화면의 수익률 = 팔았을 때 수익률
function passQuote(i,n){const P=PM(i),h=S.pass[i];if(!h||!h.n)return{k:0,t:0,gain:0,cost:0};n=Math.min(n,h.n);
  const v=passBase(i)*P.m;let t=0,imp=P.imp;for(let k=0;k<n;k++){imp-=.001;t+=v*(1+imp)}
  const cost=h.c/h.n*n;return{k:n,t,gain:t-cost,cost}}
function passSell(i,n){const q=passQuote(i,n);if(!q.k)return q;const h=S.pass[i];PM(i).imp-=.001*q.k;
  S.gold+=q.t;S.earned+=q.t;h.c-=q.cost;h.n-=q.k;if(!h.n)delete S.pass[i];return q}
const passValue=()=>Object.keys(S.pass||{}).reduce((s,i)=>s+passQuote(+i,passHeld(i)).t,0);   // 지금 다 팔면 받는 값
// 출입권 수입: 보유한 출입권만큼 그 지층 광석이 천천히 채굴 보관함으로
function passDividend(sec){for(const i in S.pass||{}){const v=passHeld(i)*passDiv(+i)*sec/layerAvg(+i);S.pdv=S.pdv||{};S.pdv[i]=(S.pdv[i]||0)+v;const n=Math.floor(S.pdv[i]);if(n>0){S.pdv[i]-=n;const o=splitDrops(n,+i);for(const id in o)toBox(id,o[id])}}}

/* ── 소문 ── */
const SOURCES={'루카':{rel:.74,end:['대요!','대요. 제 감은 틀린 적이 없거든요!']},'바우':{rel:.8,end:['다는구먼.','다니께, 믿어 보슈.']},'서린':{rel:.86,end:['다는 기록이 있어요.','을 가능성이 높아요.']},
  '꼬마 핀':{rel:.6,end:['대요!! 진짜예요!','대요! 제가 들었어요!']},'술집 손님':{rel:.45,end:['다더라!','다던데? 히끅.']},'낯선 여행자':{rel:.33,end:['다던데… 글쎄.','다는 소문이 있지.']}};
const SRC_N=Object.keys(SOURCES);
// 루카의 소문 감정: Lv.1 적중 50% → 레벨마다 +5% → Lv.9 90%
const INTEL_MAX=9,intelAcc=l=>l>0?.45+.05*Math.min(l,INTEL_MAX):0;
const short=id=>ITEMS[id].n.replace(/ (원석|광석)$/,'');
// 소문 크기: 작음 · 중간 · 큼. good = 좋은 소식(진짜면 값이 오름), 나쁜 소식은 진짜면 내림
// up: 좋은 소문이 사실일 때 오르는 폭, dn: 나쁜 소문이 사실일 때 내리는 폭(좋은 소문이 헛소문이면 dn의 절반만큼 내리고, 나쁜 소문이 헛소문이면 dn의 0.4배만큼 오름)
const RUM_SIZE=[{p:.4,up:[.1,.2],dn:[.06,.1]},{p:.42,up:[.28,.5],dn:[.1,.18]},{p:.18,up:[.63,1.05],dn:[.2,.27]}];   // v26: 등락폭 30% 줄임(출입권 수익이 너무 커서)
// 그 지층의 가장 귀한 고유 광석(소문 · 단서에 씀)
const layerGem=L=>RAW.filter(id=>ITEMS[id].L===L+1).sort((a,b)=>ITEMS[b].p-ITEMS[a].p)[0];
// v36: 소문 21가지(좋은 소식 크기마다 4 · 나쁜 소식 크기마다 3). 말끝(대요 · 다는구먼 …)이 붙으므로 모두 받침 있는 글자로 끝남
function rumorText(r){const L=LAYERS[r.L],top=short(layerGem(r.L)),pre=`B${r.L+1} ${L.n}`;
  if(!r.good)return[[`${pre} 갱도에 물이 차오르고 있`,`${pre} 갱도 입구에 낙석이 쌓였`,`${pre} 일꾼들 사이에 감기가 돌고 있`],
    [`${pre} 광맥이 바닥나 가고 있`,`${pre}에서 나오는 ${top} 품질이 떨어졌`,`${pre} 갱도에 유독 가스가 새고 있`],
    [`${pre} 천장이 약해져 조사단이 막을 수도 있`,`${pre}에 큰 지진이 날 거라는 예언이 나왔`,`${pre} 광산을 왕실이 몰수할 수도 있`]][r.size][r.v%3];
  return[[`${pre} 쪽 광맥이 조금 넓어졌`,`${pre}에서 ${top} 부스러기가 늘었`,`${pre} 갱도에 새 버팀목이 들어가 작업이 빨라졌`,`${pre}에서 캐 온 ${top}의 빛깔이 유난히 좋`],
    [`${pre}에서 새 ${top} 줄기가 나왔`,`${pre} 아래에 숨은 갱도가 있`,`상단들이 ${pre} 출입권을 사들이고 있`,`${pre}에서 쓰던 옛 지도가 발견됐`],
    [`${pre} 깊은 곳에 ${top} 대광맥이 잠들어 있`,`${pre}에서 전설의 ${top} 무더기가 나왔`,`왕실 조사단이 ${pre} 개발을 서두르기로 했`,`${pre}에서 별빛이 새어 나오는 동굴이 열렸`]][r.size][r.v%4]}
const rumorSay=r=>{const E=SOURCES[r.src].end;return rumorText(r)+E[r.v%E.length]};
function newRumor(){if(S.unlocked<1)return;const w=[];for(let i=0;i<S.unlocked;i++)if(!S.rum.some(r=>r.L===i))w.push([i,Math.pow(i+1,2)]);if(!w.length)return;
  let x=Math.random()*w.reduce((s,a)=>s+a[1],0),L=w[0][0];for(const[i,v]of w){if((x-=v)<0){L=i;break}}
  let u=Math.random(),size=0;for(let k=0;k<3;k++){if((u-=RUM_SIZE[k].p)<0){size=k;break}}
  const src=SRC_N[Math.random()*SRC_N.length|0],good=Math.random()<clamp(.37-.35*Math.log(PM(L).a||1),.12,.9),truth=Math.random()<SOURCES[src].rel,R=RUM_SIZE[size],rnd=a=>a[0]+Math.random()*(a[1]-a[0]);
  const r={id:(S.rumN=(S.rumN||0)+1),L,size,good,truth,src,v:Math.random()*12|0,t:0,dur:360+Math.random()*120,echo:[],clue:0,up:rnd(R.up),dn:rnd(R.dn),m0:PM(L).m};
  const acc=intelAcc(S.intel);r.hint=acc?(Math.random()<acc?r.truth:!r.truth):null;r.acc=acc;
  S.rum.push(r);log(`새 소문: ${r.src} "${rumorSay(r)}"`,true);const nd=$('newsDot');if(nd&&S.tab!=='market')nd.hidden=false}
// v36 소문 신뢰도: 지금까지 보이는 단서로 '사실일 확률'을 계산해 그대로 보여 줌(게임이 쓰는 확률 그대로 · 베이즈)
//  출처 평판(사람마다 정해진 적중률) → 같은 말(진짜면 1분에 18%, 가짜면 4.5% · 시간이 지나도 없으면 조금 내려감) → 채굴 단서(바위 하나에 3% 대 0.75%) → 루카 감정(적중률만큼)
function rumorTrust(r){const rel=(SOURCES[r.src]||{rel:.5}).rel,lg=Math.log;let lo=lg(rel/(1-rel));
  lo+=r.echo.length*lg(.18/.045)-(.18-.045)*r.t/60;
  const c=r.clue||0,b=Math.max(c,r.brk||0);lo+=c*lg(.03/.0075)+(b-c)*lg(.97/.9925);
  if(r.hint!=null){const a=clamp(r.acc||intelAcc(S.intel)||.5,.5,.99);lo+=(r.hint?1:-1)*lg(a/(1-a))}
  return 1/(1+Math.exp(-clamp(lo,-12,12)))}
const trustLabel=p=>p>=.8?'매우 높음':p>=.6?'높음':p>=.4?'반반':p>=.2?'낮음':'매우 낮음';
// 진짜·가짜일 때 발표 순간의 값 변화(분위기 배율)
const rumMove=r=>r.good?(r.truth?1+r.up:1-r.dn*.5):(r.truth?1-r.dn*1.1:1+r.dn*.4);
function rumorTick(dt){S.rum.forEach(r=>{r.t+=dt;const f=Math.min(1,r.t/r.dur),P=PM(r.L);
    // 발표 전: 사람들 기대만큼 조금, 진짜면 누군가 미리 사들여서 조금 더 움직인다
    const mv=r.good?r.up:r.dn,exp=(r.good?1:-1)*.12*mv+(r.truth?1:-.6)*(r.good?1:-1)*.1*mv;P.m+=(r.m0*(1+exp*f)-P.m)*Math.min(1,dt*.05);
    // 다른 사람의 같은 말: 진짜면 1분에 8%, 가짜면 2%
    if(Math.random()<dt/60*(r.truth?.18:.045)){const o=SRC_N.filter(n=>n!==r.src&&!r.echo.includes(n));if(o.length){const n=o[Math.random()*o.length|0];r.echo.push(n);log(`${n}도 같은 얘기를 들었대요. B${r.L+1} 지층 소문이에요.`)}}
    if(r.t>=r.dur)announce(r)});
  S.rum=S.rum.filter(r=>!r.done)}
function announce(r){const P=PM(r.L),before=passPrice(r.L);P.m=clamp(r.m0*rumMove(r),.15,8);P.a=P.m;r.done=1;const ch=passPrice(r.L)/before-1;
  const rec=S.srcRec[r.src]||(S.srcRec[r.src]={h:0,n:0});rec.n++;if(r.truth)rec.h++;
  const h=passHeld(r.L),msg=`조사단 발표: "${rumorText(r)}다" — ${r.truth?'사실로 확인됐어요!':'헛소문으로 밝혀졌어요.'} B${r.L+1} 출입권 ${ch>=0?'+':''}${Math.round(ch*100)}%`;
  S.rumDone.unshift({id:r.id,L:r.L,src:r.src,txt:rumorSay(r),truth:r.truth,ch,held:h,at:S.clock});S.rumDone=S.rumDone.slice(0,4);log(msg,true);const nd=$('newsDot');if(nd&&S.tab!=='market')nd.hidden=false}
// 채굴 단서: 소문이 도는 지층을 캐면 가끔 흔적이 나온다 (진짜면 훨씬 자주)
function rumorClue(L){for(const r of S.rum){if(r.L!==L)continue;r.brk=(r.brk||0)+1;if(Math.random()<(r.truth?.03:.0075)){r.clue++;const t=r.good?`B${L+1} 바위틈에서 ${short(layerGem(L))} 부스러기가 반짝였어요`:`B${L+1} 바닥이 평소보다 축축해요`;
    log(`발견한 단서: ${t} (소문과 관련 있을지도 몰라요)`);if(typeof floatText==='function'&&S.tab==='mine')floatText('단서 발견!','#ffd36a')}}}

/* 매초: 날짜, 출입권 분위기(작은 흔들림 → 1로 돌아옴), 매수 압력 풀림, 소문, 출입권 수입. offline=true면 새 소문 · 출입권 수입 없이 시간만 */
function tickMarket(dt,offline){S.clock+=dt;S.day+=dt/DAY;
  for(let i=0;i<S.unlocked;i++){const P=PM(i),inR=S.rum.some(r=>r.L===i);if(!inR)P.m+=((P.a||1)-P.m)*Math.min(1,dt/1200)+.002*Math.sqrt(dt)*gauss();P.m=clamp(P.m,.15,8);P.imp*=Math.exp(-dt/90)}
  rumorTick(dt);
  if(!offline){S.rumT=(S.rumT??300)-dt;if(S.rumT<=0){if(S.rum.length<2&&tenantIn('루카'))newRumor();S.rumT=540+Math.random()*120}passDividend(dt)}}

// 앱을 꺼 둔 동안: 소문 발표는 진행되고, 드릴 로봇(스위치가 켜져 있을 때만) · 출입권 수입은 '켜 두고 1시간'치까지만. 월세는 비운 시간 그대로 상한 없이(v36)
function catchUp(sec){const away=sec;sec=Math.min(sec,16*3600);if(sec<180)return null;   // 3분 이상 비웠을 때부터
  const steps=Math.min(2000,Math.floor(sec/5)),st=sec/steps;for(let i=0;i<steps;i++)tickMarket(st,true);
  const E=offEquiv(sec),full=sec*offEff()/OFF_FILL>=offCapH()*3600; // E: 켜 두고 플레이한 것으로 치는 초
  const rent=Math.max(0,rentPerSec()*away);S.rentAcc+=rent;
  const box0={...(S.box||{})},ofG0=S.ofG||0,ofN0=S.ofN||0;
  // 드릴 로봇: 스위치가 켜져 있을 때만(켜 둔 동안과 같은 규칙). 꺼 두면 자리를 비운 동안에도 쉰다
  const drill=S.auto>0&&S.autoOn;if(drill){const all=splitDrops(Math.floor(playRate()*E));for(const id in all)toBox(id,all[id])}
  passDividend(E);
  const ores={};for(const id in S.box||{}){const d=S.box[id]-(box0[id]||0);if(d>0)ores[id]=d}
  return{sec,rent,ores,sold:{n:(S.ofN||0)-ofN0,g:(S.ofG||0)-ofG0},full,drillOff:S.auto>0&&!S.autoOn}}
