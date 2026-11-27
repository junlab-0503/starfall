// v36 확인: 세공 실패 = 한 단계 아래 · 게임 종료(앱 연결 결과 확인) · 출입권 잠금 없음 · 별빛 여운 = 광맥 골드 · 소문 신뢰도/종류 ·
//          월세 무한정(켜 둔 동안 · 자리 비운 동안) · 장터에서 사서 제련해 팔면 손해 · 일괄 판매 잠금 · 후반 지층 석탄 · 석영
// 사용: node t46.js dist/starfall_dev.html
const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();fs.writeFileSync('dbg46.html','<!doctype html><html><head><meta charset=utf8><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+fs.readFileSync(process.argv[2],'utf8')+'</body></html>');
const ok=(c,m)=>console.log((c?'OK  ':'FAIL')+' '+m);
async function page(init){const c=await b.newContext({...devices['Pixel 5'],locale:'ko-KR'});if(init)await c.addInitScript(init);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/dbg46.html');await p.waitForTimeout(900);
  await p.evaluate(()=>{$('titleScr').hidden=true;$('entry').hidden=true;STQ.length=0;$('story').hidden=true;S.tutDone=true;S.prologue=true;S.unlocked=8;S.floors=30;S.gold=1e9;S.ntq=[];S.ntDone=['셈','핀','루카','미르','린'];CR().met=1;refreshBonus();setTab('mine');renderAll()});
  return{p,c,errs}}
const {p,c,errs}=await page();
// 1) 세공: 실패하면 한 단계 아래(+0은 그대로), 경고 문구, 옛 저장 세공품 판매가 유지
const cr=await p.evaluate(()=>{const R=Math.random;Math.random=()=>.999;const o={};CR().a={k:'gold',n:5,base:1000,lv:6,t:0};CRAFT_BUSY=false;const r=craftTry();o.lv=CR().a.lv;o.rlv=r.lv;
  CR().a.lv=0;CRAFT_BUSY=false;craftTry();o.lv0=CR().a.lv;Math.random=R;
  CR().a={k:'gold',n:5,base:1000,lv:3,t:0};openSheet('craft');renderCraft();o.w3=$('crBody').innerText;CR().a.lv=0;renderCraft();o.w0=$('crBody').innerText;closeSheet();
  const d=JSON.parse(JSON.stringify(S));d.craft={a:{k:'gold',n:5,base:1000,lv:8,t:0},rec:{},met:1};const c2=cleanSave(d).craft;o.mig=Math.round(craftPrice(c2.a));o.old=Math.floor(1000*CRAFT_M_V35[8]);
  const d2=JSON.parse(JSON.stringify(S));d2.craft={a:{k:'gold',n:5,base:1000,lv:8,t:0},rec:{},met:1,mv:36};o.keep=cleanSave(d2).craft.a.base;CR().a=null;return o});
ok(cr.lv===5&&cr.rlv===5&&cr.lv0===0,`세공 실패 → 한 단계 아래(+6 → +${cr.lv}), +0은 그대로(+${cr.lv0})`);
ok(/실패하면 \+2 단계로 내려가요/.test(cr.w3)&&/실패해도 \+0 그대로예요/.test(cr.w0)&&!/깨져/.test(cr.w3+cr.w0),'경고 문구: "실패하면 +2 단계로 내려가요" · +0은 "실패해도 +0 그대로예요"');
ok(Math.abs(cr.mig-cr.old)<=1&&cr.keep===1000,`옛 저장(+8)의 세공품 판매가 그대로 ${cr.old}G → ${cr.mig}G, 새 저장은 기준 가치 그대로`);
// 세공 경제: 가장 잘 팔아도 기준 가치의 약 1.3배(무한 수익 없음)
const ev=await p.evaluate(()=>{const P=CRAFT_P,M=CRAFT_M,f=.05;let V=M.slice();for(let it=0;it<20000;it++){const W=V.slice();for(let l=0;l<10;l++)W[l]=Math.max(M[l],-f*M[l]+P[l+1]*V[l+1]+(1-P[l+1])*V[Math.max(0,l-1)]);V=W}return V[0]});
ok(ev>1.1&&ev<1.6,`세공 최선 기대값 기준 가치의 ${ev.toFixed(2)}배(예전 1.22배 수준, 무한 수익 아님)`);
// 2) 출입권: 산 직후 값이 올라도 그대로 이익
const ps=await p.evaluate(()=>{const L=2;PM(L).imp=0;PM(L).m=1;passBuy(L,10);PM(L).m*=1.4;const q=passQuote(L,10);passSell(L,999);PM(L).m=1;return q.gain/q.cost});
ok(ps>.35,`출입권 산 직후 +40% → 이익 ${(ps*100).toFixed(1)}% (1분 잠금 없음)`);
// 3) 별빛 여운: 광맥 시간 30초 고정 · 골드 +7%/단계
const vh=await p.evaluate(()=>{S.up.vheat=10;startVein();const o={len:S.vein.left,m:veinMul()};endVein();S.up.vheat=0;return o});
ok(vh.len===30&&Math.abs(vh.m-1.7)<1e-9,`별빛 여운 10단계: 광맥 ${vh.len}초 그대로 · 골드 ×${vh.m}`);
// 4) 소문: 21가지 · 신뢰도 막대 · 사실이면 오르는지/내리는지
const rm=await p.evaluate(async()=>{const set=new Set();for(const good of [true,false])for(let s=0;s<3;s++)for(let v=0;v<12;v++)set.add(rumorText({L:4,good,size:s,v,src:'루카'}));
  S.rum=[];newRumor();const r=S.rum[0];S.mkSub='pass';setTab('market');renderAll();await new Promise(r=>setTimeout(r,150));const t=$('rumors').innerText;
  const p0=rumorTrust(r);r.echo.push('바우','서린');r.clue=2;r.brk=20;const p1=rumorTrust(r);return{n:set.size,t,p0,p1,good:r.good}});
ok(rm.n===21,`소문 문장 ${rm.n}가지(예전 9가지)`);
ok(/신뢰도/.test(rm.t)&&/\d+%/.test(rm.t)&&/(매우 높음|높음|반반|낮음|매우 낮음)/.test(rm.t)&&/사실이면 출입권이 (올라요|내려요)/.test(rm.t),'소문 칸: 신뢰도 % · 등급 · 사실이면 오르는지/내리는지');
ok(rm.p1>rm.p0,`단서가 쌓이면 신뢰도가 오름 ${(rm.p0*100).toFixed(0)}% → ${(rm.p1*100).toFixed(0)}%`);
// 5) 월세: 켜 둔 동안 상한 없음 · 48시간 비우면 48시간치 · 금고 = 수입 +10%/단계
const rt=await p.evaluate(()=>{S.rentAcc=0;S.up.safe=0;const r0=rentPerSec();S.rentAcc=r0*3600*100;const before=S.rentAcc;
  const g=catchUp(48*3600);const got=g?g.rent:0;S.up.safe=5;const r5=rentPerSec();S.up.safe=0;S.rentAcc=0;return{r0,got,want:r0*48*3600,big:before,m:r5/r0}});
ok(rt.r0>0&&Math.abs(rt.got-rt.want)<1e-6*rt.want,`48시간 비우면 월세 48시간치 그대로(${Math.round(rt.got)}G, 상한 없음)`);
ok(Math.abs(rt.m-1.5)<1e-9,`월세 금고 5단계 = 월세 +50% (×${rt.m.toFixed(2)})`);
// 6) 장터: 재료를 사서(또는 산 재료로 만들어) 제련해 팔면 손해 — 가장 좋은 조건에서도
const ar=await p.evaluate(()=>{S.floors=99;S.furnace=5;S.up.great=10;S.up.haggle=10;refreshBonus();const E=successRate()+greatRate(),made={};RECIPES.forEach(r=>(made[r.out]=made[r.out]||[]).push(r));
  const memo={},acq=x=>{if(memo[x])return memo[x];let c=ask(x);for(const r of made[x]||[]){const k=(acq(r.a)+acq(r.b))/E;if(k<c)c=k}return memo[x]=c};
  let w=-9;for(const r of RECIPES)w=Math.max(w,E*bid(r.out)/(acq(r.a)+acq(r.b))-1);const plat=E*bid('platbar')/(ask('platinum')+ask('coke'))-1;
  S.floors=30;S.furnace=0;S.up.great=0;S.up.haggle=0;refreshBonus();return{w,plat,sellSame:bid('quartz')===ITEMS.quartz.p*sellBon('quartz')}});
ok(ar.w<0&&ar.plat<0,`사서 제련해 팔기: 가장 남는 레시피도 ${(ar.w*100).toFixed(0)}% · 백금 광석+코크스 ${(ar.plat*100).toFixed(0)}% (모두 손해)`);
ok(ar.sellSame,'파는 값은 그대로(직접 캔 재료로 제련하는 이득은 예전과 같음)');
// 7) 일괄 판매 잠금
const lk=await p.evaluate(async()=>{S.inv={stone:50,copper:40,clay:30};S.lock={};openSheet('store');INVF='raw';renderInv();await new Promise(r=>setTimeout(r,100));
  document.querySelector('[data-lock="copper"]').click();await new Promise(r=>setTimeout(r,50));const on=document.querySelector('[data-lock="copper"]').classList.contains('on');
  const g0=S.gold;sellAll('raw');const o={on,copper:cnt('copper'),stone:cnt('stone'),gain:S.gold>g0};
  S.inv={stone:5,copper:9};S.lock={stone:1,copper:1};o.allLocked=$('sellRaw').disabled||(renderInv(),$('sellRaw').disabled);
  S.inv={copper:9,stone:5};S.lock={stone:1};autoSellRoom();o.auto={copper:cnt('copper'),stone:cnt('stone')};
  const d=JSON.parse(JSON.stringify(S));d.lock={copper:1,nope:1,stone:0};o.saved=JSON.stringify(cleanSave(d).lock);closeSheet();return o});
ok(lk.on&&lk.copper===40&&lk.stone===0&&lk.gain,`잠근 구리는 원석 전체 판매에서 빠짐(구리 ${lk.copper}개 남음, 돌 ${lk.stone}개)`);
ok(lk.allLocked,'전부 잠겨 있으면 [원석 전체 판매] 꺼짐');
ok(lk.auto.stone===5&&lk.auto.copper<9,`셈의 자동 판매도 잠근 돌은 안 팖(돌 ${lk.auto.stone} · 구리 ${lk.auto.copper})`);
ok(lk.saved==='{"copper":1}','잠금 저장: 없는 광물 · 꺼진 값은 버림 '+lk.saved);
// 8) 후반 지층: 석탄 · 석영 비중
const lt=await p.evaluate(()=>LAYERS.slice(5).map(L=>{const t=L.drops.reduce((s,d)=>s+d[1],0),w=id=>(L.drops.find(d=>d[0]===id)||[0,0])[1];return Math.round((w('coal')+w('quartz'))/t*100)}));
ok(lt.every(x=>x>=11),`B6~B13 석탄 + 석영 비중 ${lt.join('% · ')}% (예전 9~17%)`);
ok(errs.length===0,'오류 없음 '+JSON.stringify(errs.slice(0,3)));await c.close();
// 9) 게임 종료: 앱 연결 결과를 끝까지 확인
for(const [nm,init,want] of [['앱 종료 성공(starfallNative.exitApp)',()=>{window.__ex=0;window.starfallNative={exitApp:()=>{window.__ex++;return Promise.resolve()}}},'native'],
  ['Capacitor 플러그인이 실패를 돌려줌(미구현)',()=>{window.__ex=0;window.Capacitor={Plugins:{App:{exitApp:()=>{window.__ex++;return Promise.reject(new Error('not implemented'))},addListener:()=>{}}}}},'fail']]){
  const q=await page(init);await q.p.evaluate(()=>{exitAsk();$('exitYes').click()});await q.p.waitForTimeout(900);
  const r=await q.p.evaluate(()=>({ex:window.__ex,toast:[...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' / ')}));
  if(want==='native')ok(r.ex===1&&!/닫지 못했어요/.test(r.toast),`${nm}: 앱 종료 요청 ${r.ex}번`);
  else ok(r.ex===1&&/앱을 닫지 못했어요/.test(r.toast),`${nm}: 멈추지 않고 소리를 되살리고 안내 — "${r.toast}"`);
  await q.c.close()}
await b.close()})();
