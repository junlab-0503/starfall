/* ═════════ 채굴 장면 (옆에서 본 굴) ═════════
 저해상도 캔버스에 그리고 픽셀 그대로 키운다. 주인공은 왼쪽 암벽을 파고, 굴은 오른쪽 위에서부터 계단처럼 이어진다.
 암벽에 박힌 광석이 다음에 나올 광물이다. */
const cv=$('scene'),g=cv.getContext('2d');
let IW=0,IH=0,SC=3;   // IW·IH = 보이는 월드 크기(월드 1px = 화면 SC px). 캔버스는 화면 해상도(IW·SC)로 → 그림은 2배 촘촘
const STX=24,STY=9,SL=STY/STX,REACH=34,NOSE_W=22; // 굴 한 칸의 가로/세로 이동, 바닥 기울기, 주인공 발 → 곡괭이가 막장에 닿는 거리(화면 px)
const SWH={w:360,h:500};   // 채굴 화면 크기(떠오르는 글씨 자리 계산용)
function sceneResize(){fitScene();const el=cv.parentElement,r={width:el.clientWidth,height:el.clientHeight};if(!r.width)return;SWH.w=r.width;SWH.h=r.height;   // 테두리 안쪽 크기(캔버스가 늘어나 번지지 않게)
  SC=2;cv.width=Math.round(r.width);cv.height=Math.round(r.height);IW=cv.width/SC;IH=cv.height/SC;g.imageSmoothingEnabled=false}   // 캔버스 = 화면 크기 그대로(모서리 장식이 딱 붙게)
addEventListener('resize',()=>{IW=0});
function fitScene(){}
if(window.ResizeObserver)new ResizeObserver(()=>{IW=0}).observe($('sceneWrap'));
/* 지층 그림(art/strata, 사용자 그림): 배경 = 안 판 채굴층 바위(r, 이음매 없이 반복, 원본 크기 그대로), 판 자리(굴 안) = 판 버전의 어두운 안쪽(m_d) */
const STRATA={};
function strata(L){const o=STRATA[L]||(STRATA[L]={});if(o.ok)return o;if(o.wait)return null;o.wait=1;const n=L+1,keys=['r'+n,'dg'+n].filter(k=>ART['strata_'+k]);let left=keys.length;
  keys.forEach(k=>{const im=new Image();im.onload=()=>{if(!--left)buildStrata(L,o)};im.src=ART['strata_'+k];o[k.replace(/\d+/,'')]=im});return null}
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]}
function buildStrata(L,o){o.rockC=o.r;o.prock=g.createPattern(o.r,'repeat');
  if(o.dg){const W=o.dg.width,H=o.dg.height,[c,x]=cvs(W,H);x.drawImage(o.dg,0,0);const im=x.getImageData(0,0,W,H),rim=new ImageData(W,H),cave=new ImageData(W,H);   // 알파 255 = 굴 안, 200 = 둘레
    for(let p=0;p<im.data.length;p+=4){const a=im.data[p+3];if(!a)continue;for(let k=0;k<3;k++){rim.data[p+k]=im.data[p+k];if(a>230)cave.data[p+k]=im.data[p+k]}rim.data[p+3]=255;if(a>230)cave.data[p+3]=255}
    const[c1,x1]=cvs(W,H);x1.putImageData(rim,0,0);const[c2,x2]=cvs(W,H);x2.putImageData(cave,0,0);o.dg=c1;o.dc=c2}
  o.ok=1}
const GOLD={};
function goldStrata(){if(GOLD.ok)return GOLD;if(!GOLD.im&&ART.strata_gold){GOLD.im=Object.assign(new Image(),{src:ART.strata_gold});GOLD.im.onload=()=>{GOLD.c=GOLD.im;GOLD.p=g.createPattern(GOLD.im,'repeat');const[c,x]=cvs(GOLD.im.width,GOLD.im.height);x.drawImage(GOLD.im,0,0);x.fillStyle='rgba(10,6,3,.7)';x.fillRect(0,0,c.width,c.height);GOLD.dc=c;GOLD.pd=g.createPattern(c,'repeat');GOLD.ok=1}}return null}
// 사용자 그림 스프라이트(art/sprites, 화면 픽셀 크기)
const SPR={};const spr=k=>{if(!SPR[k]&&ART['spr_'+k])SPR[k]=Object.assign(new Image(),{src:ART['spr_'+k]});const im=SPR[k];return im&&im.complete&&im.naturalWidth?im:null};
// 캔버스 좌표로 무늬 채우기: (ax,ay)에 무늬 원점을 두고 사각형을 채움
const digOf=L=>S.digs[L]||0;
let camX=0,camY=0,camInit=false;
const A={joy:0,yawn:0,yawnT:9,sw:-1,step:0,stepT:0,bobT:0,blinkT:2.5,blink:0,shake:0,crackSeed:1,head:0,autoT:0,autoPh:0,botPh:0};
let PARTS=[],FLY=[];
const DUST=Array.from({length:26},()=>({x:Math.random()*400,y:Math.random()*400,v:.3+Math.random()*.7}));
let LMASK=null,LMK='';
function lightMask(){const dim=LOOK[S.layer].dim+(S.ended?-.08:0),k=IW+'x'+IH+'_'+dim.toFixed(2);if(LMK===k)return LMASK;LMK=k;
  const W=Math.ceil(IW*2)+2,H=Math.ceil(IH*2)+2,c=document.createElement('canvas');c.width=W;c.height=H;const t=c.getContext('2d'),img=t.createImageData(W,H),R=Math.max(IW,IH)*.95,cx=W/2,cy=H/2;
  // 계단식 고리(4단계, 점무늬 없이): 그림 위에 점무늬가 끼지 않게
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=Math.hypot(x-cx,(y-cy)*1.1)/R,lv=clamp((d-.22)/.55,0,1),q=Math.ceil(lv*4)/4,a=lv>=1?dim*.95+.05:dim*.9*q;
    const o=(y*W+x)*4;img.data[o]=6;img.data[o+1]=4;img.data[o+2]=10;img.data[o+3]=Math.round(a*255)}
  t.putImageData(img,0,0);LMASK=c;return c}
const charW=()=>({x:-digOf(S.layer)*STX,y:digOf(S.layer)*STY}); // 발 위치(월드)
function crackPaths(){const R=rng(A.crackSeed),out=[];for(let k=0;k<5;k++){let x=0,y=-6-R()*16;const p=[[x,y]];for(let j=0;j<7;j++){x-=1+R()*2.2;y+=(R()-.5)*4;p.push([x,y])}out.push(p)}return out}
let CRACKS=crackPaths();
function oreBlobs(){const R=rng(A.crackSeed*7+3),out=[];for(let i=0;i<4;i++)out.push([-3-R()*10,-6-R()*20,1.6+R()*1.8]);return out}
let BLOBS=oreBlobs();
function newWall(){A.crackSeed=(Math.random()*1e9)|0;CRACKS=crackPaths();BLOBS=oreBlobs();if(!S.next)S.next=rollDrop(S.layer)}
function swing(){A.sw=0}
function full(){return space()<=0}
// 셈(탑 6층)이 돌아오기 전에 창고가 처음 가득 찼을 때 한 번만 알려 줌(S.whHint에 기록, 다시 켜도 안 나옴)
function whHintCheck(){if(S.whHint||!S.tutDone||tenantIn('셈')||!full()||!$('story').hidden||!$('titleScr').hidden||!$('entry').hidden)return;S.whHint=1;save();
  story([{k:'창고',t:'창고가 가득 찼어요!',b:'창고가 꽉 찼어요. 탑을 6층까지 지으면 창고지기 셈이 돌아와 창고를 넓혀 줄 거예요.',portrait:SECTIONS[1].t,hide:true,extra:'<div class="row-btns" style="justify-content:center;margin:2px 0 4px"><button class="px-btn lamp" id="whGo" type="button">탑으로 가기</button></div>'}])}
const HERO={img:null};if(typeof ART!=='undefined'&&ART.hero&&typeof HERO_META!=='undefined'){const im=new Image();im.onload=()=>{HERO.img=im};im.src=ART.hero}
// 곡괭이질 7장: 들어 올림 → 머리 위 → 내려찍기 → 부딪힘 → 따라가기 → 거두기. 쉬기 · 걷기 · 기쁨 · 하품 · 창고 가득(누워 쉬기)
function heroFrameKey(sit,t){if(sit)return'sleep';if(A.sw>=0){const s=A.sw;return s<.2?'sw0':s<.4?'sw1':s<.5?'sw2':s<.62?'sw3':s<.8?'sw4':'sw5'}
  if(A.joy>0)return A.joy>.45?'joy':'happy';if(A.stepT>0)return'walk'+((t*14|0)%6);if(A.yawn>0)return'yawn';return(A.idleT||9)<.9?'ready':'rest'} // 휘두른 직후엔 곡괭이를 든 채, 조금 지나면 똑바로 서 있기
// 채굴 입력은 직전 1초 동안 30번까지만 인정(터치 · 키보드 같음). 넘친 입력은 피해 · 골드 · 치명타 · 소리 모두 없음. 손으로 하는 플레이엔 닿지 않는 값
const TAP_MAX=30,TAPQ=[];
function tapAllowed(now){   // hooks.js의 doTap 감싸개(효과음)보다 앞에서 검사
  while(TAPQ.length&&now-TAPQ[0]>=1000)TAPQ.shift();if(TAPQ.length>=TAP_MAX)return false;TAPQ.push(now);return true}
function doTap(){
  if(!veinOn()&&full()&&!(ul('autosell')&&autoSellRoom())){A.head=.5;floatText('창고가 가득 찼어요!','#ff8a7a');return}   // v30: 황금 광맥 동안엔 광석 대신 골드만 나오니 창고가 차도 캔다(예전엔 여기서 막혀 골드 0)
  swing();let d=tapPower();if(Math.random()<critP()){d*=3;A.shake=3;const w=charW();for(let i=0;i<10;i++)PARTS.push({x:w.x-10,y:w.y-14,vx:-30+Math.random()*60,vy:-60-Math.random()*50,life:.6,c:'#fff2b0',sz:1,star:Math.random()<.4});floatText('강타!','#ffd36a')}
  applyDmg(d,false);veinGold(VEIN_K.tap,true);
}
// 알뜰 정리(셈): 창고가 가득 차면 가장 싼 원석을 팔아 자리를 만든다
let autoSellT=0;
function autoSellRoom(){const ids=ORDER.filter(id=>cnt(id)>0&&ITEMS[id].L&&!isLocked(id)).sort((a,b)=>bid(a)-bid(b));if(!ids.length)return false;const id=ids[0],k=Math.min(cnt(id),Math.max(1,Math.ceil(cap()*.05)));
  const t=sell(id,k);if(!t)return false;if(performance.now()-autoSellT>4000){autoSellT=performance.now();log(`셈이 ${ITEMS[id].n} ${k}개를 판매해 창고 공간을 만들었어요: +${big(t)}G`)}invDirty=true;return space()>0}
function applyDmg(d,auto){
  S.hp-=d;const w=charW(),wx=faceWX()+1,wy=w.y-14;
  const T=PICK_TIERS[pickTier()][3];
  if(!auto){for(let i=0;i<4;i++)PARTS.push(chip(wx,wy+(Math.random()-.5)*10,14+Math.random()*60,-40-Math.random()*50,2.2+Math.random()));tierFx(T,wx,wy);A.shake=Math.max(A.shake,1)}
  if(S.hp<=0)breakWall(auto);
}
function tierFx(T,x,y){const add=(n,c,o)=>{for(let i=0;i<n;i++)PARTS.push(Object.assign({x,y,vx:(Math.random()-.3)*90,vy:-30-Math.random()*70,life:.45,c,sz:1},o||{}))};
  if(T==='dust')add(4,'#c9b49a',{vy:-15,life:.6,sz:2});
  if(T==='spark')add(5,'#ffb35c');
  if(T==='spark2'){add(7,'#fff2b0');add(3,'#ffb35c')}
  if(T==='trail'){add(6,'#d7a8ff');add(3,'#ffffff',{life:.3})}
  if(T==='ember'){add(8,'#ff7a3d',{vy:-60});add(4,'#ffd36a')}
  if(T==='star'){add(8,'#fff6c8',{star:1,life:.7});add(4,'#bfe0f6')}}
function breakWall(auto){
  const L=S.layer,hp=layerHp(L);let n=0;const got={};
  if(auto&&!S.tutDone&&L===0){S.hp=hp;got.stone=1}   // 튜토리얼 동안 드릴 로봇은 돌만(새 광석은 직접 캐서 발견하게)
  const td=!auto&&!S.tutDone&&L===0&&S.tutBrk<TUT_DROPS.length?TUT_DROPS[S.tutBrk]:null;   // 튜토리얼: 정해진 광석(탑 1층 재료가 바로 모이게)
  if(td){S.hp=hp;S.tutBrk++;got[td]=td==='stone'?2:1}
  else if(!got.stone||!auto)while(S.hp<=0&&n<400){S.hp+=hp;n++;const id=n===1?(S.next||rollDrop(L)):rollDrop(L);got[id]=(got[id]||0)+1+(Math.random()<extraP(ITEMS[id].s)?1:0)}
  const w=charW();
  {const fx0=faceWX()+1;for(let i=0;i<10;i++)PARTS.push(chip(fx0+Math.random()*4,w.y-26+Math.random()*24,12+Math.random()*85,-40-Math.random()*60,5+Math.random()*3))}   // 깨진 바위 조각: 주인공 뒤쪽 굴 바닥에 잠깐 쌓임
  // 황금 광맥이 나타난 동안엔 광석 대신 골드만(골드는 탭 · 드릴이 veinGold로 캠)
  if(veinOn()){for(let i=0;i<8;i++)PARTS.push({x:w.x-12+Math.random()*8,y:w.y-20+Math.random()*16,vx:Math.random()*60,vy:-50-Math.random()*50,life:.8,c:'#ffd23f',sz:1,star:1})}
  else for(const id in got)gain(id,got[id],auto);
  rumorClue(L);S.digs[L]=digOf(L)+1;A.stepT=.3;A.shake=2;S.next=!S.tutDone&&L===0&&S.tutBrk<TUT_DROPS.length?TUT_DROPS[S.tutBrk]:rollDrop(L);newWall();
  if(!S.journal.includes(0)&&S.mined>=1)revealJournal(0);
}
// 캔 광석: 창고 → (드릴 로봇이면) 채굴 보관함 → 넘치면 판매
let ofFxT=0;
// 최근 채굴 수입(숯의 선물에 씀): 캔 광석 값 + 황금 광맥 골드를 모아 1초마다 10분 평균(지수 평균)으로
let MR_ACC=0;
function mrTick(){S.mr=(S.mr||0)+(MR_ACC-(S.mr||0))/600;MR_ACC=0}
// v29: 창고가 가득 차서 직접 캔 광석을 놓칠 때 — 작은 알림(2.5초에 한 번만, 겹치지 않게) + 창고 단추가 붉게 한 번 깜빡. 채굴 · 창고 계산은 그대로
let FULLW=0;
function fullWarn(){const now=performance.now();if(now-FULLW<2500)return;FULLW=now;floatText('창고가 가득 차 광석을 얻지 못했어요.','#ff9a7a');const b=$('whBtn');if(b){b.classList.remove('warn');void b.offsetWidth;b.classList.add('warn')}}
function gain(id,n,auto){S.mined+=n;MR_ACC+=bid(id)*n;if(!S.seen.includes(id))A.joy=.9;if(!auto&&space()<n&&ul('autosell'))autoSellRoom();let ok=Math.min(n,space());
  if(ok<n){let rest=n-ok;if(auto){const b=Math.min(rest,Math.max(0,boxCap()-boxUsed()));if(b>0){boxAdd(id,b);rest-=b}const g=sellOverflow(id,rest);if(g&&performance.now()-ofFxT>1500){ofFxT=performance.now();floatText(`넘친 광석 자동 판매: +${big(g)}G`,'#ffd36a')}}else{S.lost=(S.lost||0)+rest;fullWarn()}}if(ok>0){add(id,ok);invDirty=true;const w=charW();FLY.push({id,x0:w.x-12,y0:w.y-18,t:0});floatText(`+${ok} ${ITEMS[id].n}`,'#fff',id)}}
let FLOATS=[];
function floatText(t,c,id){const wrap=$('sceneWrap');const ex=id&&FLOATS.find(f=>f.id===id&&f.life>.3);
  const gid=id==='$g'||id==='$d';if(ex){ex.n+=gid?ex.add:1;ex.el.querySelector('b').textContent=gid?`${id==='$d'?'드릴 ':''}+${big(ex.n)}G`:`+${ex.n} ${ITEMS[id].n}`;ex.life=1.3;ex.pop=.2;FLOATS.splice(FLOATS.indexOf(ex),1);FLOATS.unshift(ex);return}
  const el=document.createElement('div');el.className='ftxt';el.style.color=c;el.innerHTML=(id&&ITEMS[id]?ico(id):'')+`<b>${t}</b>`;wrap.appendChild(el);
  FLOATS.unshift({el,id,n:1,life:1.3,y:0,slot:0,pop:.2});while(FLOATS.length>4){FLOATS.pop().el.remove()}}
function stepFloats(dt){if(!FLOATS.length)return;const w=charW(),H=SWH.h,sx=(w.x-camX)*SC,base=(w.y-40-camY)*SC;   // 크기는 sceneResize 때 재 둔 값(매 프레임 레이아웃 강제 계산 안 함)
  FLOATS.forEach((f,i)=>{f.life-=dt;f.pop=Math.max(0,f.pop-dt);f.slot=i*24;f.y=Math.min(f.y+dt*14,12);
    let y=base-f.y-f.slot;y=clamp(y,62,H-80);const tr=`translate(${Math.round(clamp(sx-30,6,SWH.w-190))}px,${Math.round(y)}px) scale(${(1+f.pop).toFixed(2)})`,op=Math.min(1,f.life*2.2).toFixed(2);if(f.tr!==tr){f.tr=tr;f.el.style.transform=tr}if(f.op!==op){f.op=op;f.el.style.opacity=op}});
  FLOATS=FLOATS.filter(f=>{if(f.life<=0){f.el.remove();return false}return true})}
let invDirty=false;
function update(dt){
  const w=charW(),tx=w.x-IW*.46,ty=w.y-IH*.62;if(!camInit){camX=tx;camY=ty;camInit=true}camX+=(tx-camX)*Math.min(1,dt*6);camY+=(ty-camY)*Math.min(1,dt*6);
  if(A.sw>=0){A.sw+=dt/.26;A.idleT=0;if(A.sw>=1)A.sw=-1}else A.idleT=(A.idleT||0)+dt;
  A.stepT=Math.max(0,A.stepT-dt);A.bobT+=dt;A.blinkT-=dt;if(A.blinkT<0){A.blink=.14;A.blinkT=2+Math.random()*3}A.blink=Math.max(0,A.blink-dt);A.head=Math.max(0,A.head-dt);A.joy=Math.max(0,A.joy-dt);A.yawn=Math.max(0,A.yawn-dt);if(A.sw<0&&!full()){A.yawnT-=dt;if(A.yawnT<0){A.yawn=1.2;A.yawnT=14+Math.random()*12}}else A.yawnT=Math.max(A.yawnT,6);A.shake=Math.max(0,A.shake-dt*8);
  // 자동 드릴
  // 시작 화면 · 광맥 입구 장면이 떠 있는 동안엔 드릴도 기다림
  if(S.auto>0&&S.autoOn&&$('titleScr').hidden&&$('entry').hidden){A.autoT+=dt;A.botPh+=dt*(10+Math.min(14,4*Math.log2(1+autoRate())));while(A.autoT>=.25){A.autoT-=.25;applyDmg(autoDps()*.25,true);veinGold(VEIN_K.drill,false)}}
  const fwx=faceWX()+1;
  PARTS.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.grav?260:140)*dt;p.life-=dt;
    // 돌 조각: 막장(주인공 앞 바위) 쪽으로는 못 가고, 주인공 뒤 굴 바닥에 떨어져 튕긴 뒤 잠깐 쌓였다 사라짐
    if(p.grav){if(p.x<fwx){p.x=fwx;p.vx=Math.abs(p.vx)*.4}const fl=w.y+(w.x+6-p.x)*SL-1;if(p.y>fl){p.y=fl;if(p.vy>50){p.vy*=-.3;p.vx*=.6}else{p.vy=0;p.vx*=.7}}}});
  PARTS=PARTS.filter(p=>p.life>0);if(PARTS.length>120)PARTS.splice(0,PARTS.length-120);
  FLY.forEach(f=>f.t+=dt);FLY=FLY.filter(f=>f.t<.6);
  stepFloats(dt);
}
/* 배경 캐시: 바위 무늬 + 판 굴 흔적을 화면보다 조금 큰 캔버스 한 장에 그려 두고, 카메라가 움직이는 동안엔 그 한 장만 옮겨 붙인다.
   다시 그리는 때: 한 칸 더 팠을 때 · 지층/황금 광맥/화면 크기가 바뀔 때 · 카메라가 여백(BGM)을 벗어날 때. 그림 · 위치는 예전과 픽셀 단위로 같음 */
const BGC={c:null,x:null,k:'',ax:0,ay:0},BGM=96;
function bgCache(L,st,gv,d,DM,K,CW,CH,bite){
  let ox=Math.round((BGC.ax-camX)*K),oy=Math.round((BGC.ay-camY)*K);
  const key=[L,d,gv?1:0,CW,CH,K,bite].join(),ok=BGC.k===key&&Math.abs(ox)<=BGM-K-2&&Math.abs(oy)<=BGM-2;
  if(!ok){const W=CW+2*BGM,H=CH+2*BGM;if(!BGC.c){[BGC.c,BGC.x]=cvs(W,H)}else if(BGC.c.width!==W||BGC.c.height!==H){BGC.c.width=W;BGC.c.height=H;BGC.x.imageSmoothingEnabled=false}
    const x=BGC.x,ax=Math.floor(camX),ay=Math.floor(camY);BGC.ax=ax;BGC.ay=ay;BGC.k=key;ox=Math.round((ax-camX)*K);oy=Math.round((ay-camY)*K);
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);
    // 배경: 안 판 바위(카메라와 같이 움직임). 황금 광맥이 나타난 동안은 금맥 바위
    const im=gv?gv.c:st.rockC,tw=im.width,th=im.height,pox=(((-ax*K+BGM)%tw)+tw)%tw,poy=(((-ay*K+BGM)%th)+th)%th;
    x.save();x.translate(pox,poy);x.fillStyle=x.createPattern(im,'repeat');x.fillRect(-pox,-poy,W,H);x.restore();
    // 판 굴: 굴 띠(사용자 그림을 고른 높이로 편 것)를 판 길을 따라 3칸마다 + 지금 파는 칸(막장)에 찍음.
    // 바위 띠까지(dg) 먼저 모두, 굴 안(dc)을 위에 모두 → 한 줄로 이어진 굴. 막장 띠의 왼쪽 끝(둥근 벽)이 주인공 곡괭이 앞. 황금 광맥 동안엔 굴 안만
    // bite: 지금 바위를 캔 만큼 막장이 조금씩 파고듦(굴 안만 왼쪽 아래로 밀어 한 번 더)
    // 바위 띠(dg)는 3칸마다 고정된 띠에서만 그림 → 파고 내려가도 뒤쪽 바위가 따라 움직이지 않음.
    //   지금 칸 앞의 다음 고정 띠(F)는 막장(둥근 코) 뒤쪽만 잘라서 그리고, 지금 칸은 굴 안(dc)만 그려 막장을 만든다
    if(st.dg){const RS=Math.round(REACH*SL),sx=i=>(-i*STX+6-ax)*K-REACH-DM[0]+BGM,sy=i=>(i*STY-ay)*K+RS-DM[1]+BGM,TW=st.dg.width,TH=st.dg.height,list=[];
      for(let i=d-((d%3+3)%3||3);i>=d-48&&i>=0;i-=3){const px=sx(i),py=sy(i);if(px>W||py+TH<0)break;if(px+TW<0||py>H)continue;list.push([px,py])}
      list.reverse();const F=d%3?d+3-d%3:d,face=sx(d)+DM[0];
      if(!gv){list.forEach(([px,py])=>x.drawImage(st.dg,px,py));
        x.save();x.beginPath();x.rect(face+NOSE_W,0,W,H);x.clip();x.drawImage(st.dg,sx(F),sy(F));x.restore()}
      list.forEach(([px,py])=>x.drawImage(st.dc,px,py));
      // 지금 칸의 굴 안은 막장부터 가장 가까운 고정 띠의 막장까지만(그 뒤는 고정 띠의 굴 안 그대로 → 굴 가장자리도 움직이지 않음)
      {const last=list.length?list[list.length-1][0]+DM[0]+NOSE_W+2:W;x.save();x.beginPath();x.rect(0,0,last,H);x.clip();x.drawImage(st.dc,sx(d),sy(d));
       if(bite)x.drawImage(st.dc,sx(d)-bite,sy(d)+Math.round(bite*SL));x.restore()}}}
  return{c:BGC.c,ox:ox-BGM,oy:oy-BGM}}
// 바위를 캔 만큼 막장이 파고드는 정도(화면 px, 0 · 4 · 8 · 12)
function digBite(L){return Math.min(3,Math.floor(clamp(1-S.hp/layerHp(L),0,1)*4))*4}
// 발밑 그림자(화면 좌표, 가운데 x · 바닥 y · 폭)
function shadow(cx,y,w){g.fillStyle='rgba(8,4,2,.38)';g.fillRect(Math.round(cx-w/2)+2,y-2,w-4,1);g.fillRect(Math.round(cx-w/2),y-1,w,2);g.fillRect(Math.round(cx-w/2)+2,y+1,w-4,1)}
// 막장(주인공이 캐는 바위 면)의 월드 x
const faceWX=()=>charW().x+6-(REACH+digBite(S.layer))/SC;
// 돌 조각 입자: rk = 조각 그림 번호(그림은 rockChunks)
const chip=(x,y,vx,vy,life)=>({x,y,vx,vy,life,grav:1,rk:Math.random()*8|0,c:LOOK[S.layer].rock,sz:2});
// 돌 조각 그림 8개: 그 지층 바위 그림에서 작은 조각을 떼어 모서리를 깎고, 위는 밝게 · 아래와 가장자리는 어둡게
function rockChunks(o,im){if(o.chunks)return o.chunks;const out=[],R=rng(77);
  for(let i=0;i<8;i++){const w=4+(R()*5|0),h=3+(R()*4|0),[c,x]=cvs(w,h);x.drawImage(im,R()*(im.width-w)|0,R()*(im.height-h)|0,w,h,0,0,w,h);
    const d=x.getImageData(0,0,w,h),p=d.data;
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const k=(yy*w+xx)*4,cx=(xx+.5)/w-.5,cy=(yy+.5)/h-.5,rr=cx*cx+cy*cy;
      if(rr>.3){p[k+3]=0;continue}const f=(rr>.19||yy===h-1)?.5:(cy<-.15?1.3:1.05);for(let q=0;q<3;q++)p[k+q]=Math.min(255,p[k+q]*f)}
    x.putImageData(d,0,0);out.push(c)}
  return o.chunks=out}
function draw(t){
  const L=S.layer,d=digOf(L);
  const sh=A.shake>0?Math.round((Math.random()-.5)*2):0;
  const K=SC,CW=cv.width,CH=cv.height,st=strata(L);g.setTransform(1,0,0,1,sh*K,0);
  // 굴 띠(사용자 그림 dg/dc). DUG_META[L] = [막장 x, 막장 바닥 y, 굴 높이](띠 그림 안 px)
  // 주인공은 막장 바로 앞(곡괭이가 닿는 거리 REACH)에 서고, 캔 만큼(bite) 막장과 함께 조금씩 앞으로
  const w=charW(),DM=(typeof DUG_META!=='undefined'&&DUG_META[L])||[24,120,84],bite=digBite(L),
    hS0=Math.round((w.x+6-camX)*K),fS0=Math.round((w.y-camY)*K),heroS=hS0-bite,fyS=fS0+Math.round(bite*SL),
    faceS=heroS-REACH,ffS=fyS+Math.round(REACH*SL),fx=faceS/K,fy=ffS/K,kk=K/2,gv=st&&veinOn()&&goldStrata();   // heroS · fyS: 주인공 발, faceS · ffS: 막장 · 막장 바닥(화면 px), kk: 스프라이트 배율
  if(st){
    // 배경(바위 + 판 굴)은 미리 그려 둔 한 장을 붙이기만 함 → 매 프레임 큰 그림 수십 장을 다시 그리지 않음(렉 줄이기)
    const bc=bgCache(L,st,gv,d,DM,K,CW,CH,bite);g.drawImage(bc.c,bc.ox,bc.oy);
  }else{g.fillStyle=LOOK[L].dark;g.fillRect(0,0,CW,CH)}
  g.setTransform(K,0,0,K,sh*K,0);
  // 막장에 박힌 다음 광석 · 금(막장 왼쪽 바위)
  const R=ramp(ITEMS[S.next||'stone'].c);
  BLOBS.forEach(b=>{const cx=fx+b[0],cy=fy+b[1],r=b[2];for(let yy=-3;yy<=3;yy++)for(let xx=-3;xx<=3;xx++){const dd=Math.hypot(xx,yy*1.1);if(dd>r)continue;g.fillStyle=dd>r-.9?R[0]:(xx+yy<-1?R[4]:xx+yy<1?R[3]:R[2]);g.fillRect(Math.round(cx+xx),Math.round(cy+yy),1,1)}});
  if(((t*1.3)%2)<.25){const b=BLOBS[0];g.fillStyle='#fff';g.fillRect(Math.round(fx+b[0]-1),Math.round(fy+b[1]-2),1,1)}
  const dmg=clamp(1-S.hp/layerHp(L),0,1);if(dmg>0){g.fillStyle='rgba(0,0,0,.75)';CRACKS.forEach((c,k)=>{const n=Math.floor(dmg*c.length*1.2-(k%2));for(let j=0;j<Math.min(n,c.length);j++)g.fillRect(Math.round(fx+c[j][0]),Math.round(fy+c[j][1]),1,1)})}
  // 숯: 주인공 뒤 굴 바닥(오르막). 선물 상자는 숯 옆. 발밑 그림자로 바닥에 붙어 있게
  g.setTransform(1,0,0,1,sh*K,0);
  {const catF=full()||S.autoOn&&S.auto>0&&Math.sin(t*.3)>.6?'sleep':(Math.sin(t*2)>.7?'tail':'sit'),cs=spr('cat_'+catF),cx=hS0+56,cy=fS0-Math.round(56*SL);
    shadow(cx,cy,20);
    if(cs){const cw=Math.round(cs.width*kk),ch=Math.round(cs.height*kk);g.drawImage(cs,cx-Math.round(cw/2),cy-ch+kk*2,cw,ch)}
    const gf=spr('gift');if(gf&&giftReady()){const bw=Math.round(gf.width*kk),bh=Math.round(gf.height*kk),bb=(Math.floor(t*3)%2)*2;g.drawImage(gf,cx+Math.round(14*kk),cy-bh-bb+kk*2,bw,bh)}}
  g.setTransform(K,0,0,K,sh*K,0);
  if(boostOn()&&Math.random()<.5)PARTS.push({x:w.x-4+Math.random()*24,y:w.y-30+Math.random()*24,vx:0,vy:-20,life:.6,c:'#ffe9a8',sz:1,star:Math.random()<.3});
  // 드릴 로봇: 드릴 끝이 막장에 닿게(주인공과 겹치고, 주인공이 앞에 그려짐 → 드릴이 주인공이 아니라 바위를 파는 것으로 보임)
  if(S.auto>0){const st2=!S.autoOn?'off':full()&&boxUsed()>=boxCap()?'full':'on',ph=st2==='off'?1:Math.floor(A.botPh)%3+1,bs=spr(`robot_${st2}${ph}`);
    if(bs){g.setTransform(1,0,0,1,sh*K,0);const bw=Math.round(bs.width*kk),bh=Math.round(bs.height*kk),body=Math.round(55*kk),rx=faceS-8-(bw-body),ry=fyS+5;shadow(rx+(bw-body)+Math.round(body*.6),ry,Math.round(body*.7));g.drawImage(bs,rx,ry-bh+kk*2,bw,bh);g.setTransform(K,0,0,K,sh*K,0)}
    if(st2==='full'&&Math.random()<.2)PARTS.push({x:w.x+4,y:w.y-14,vx:(Math.random()-.5)*6,vy:-14,life:1,c:'rgba(180,170,160,.7)',sz:2})}
  // 주인공: 직접 그린 스프라이트(art/hero)
  const sit=full()&&!veinOn()&&A.sw<0,fxw=Math.round(w.x+6-camX)-bite/K,fyw=Math.round(w.y-camY)+Math.round(bite*SL)/K;
  g.setTransform(1,0,0,1,sh*K,0);shadow(heroS-2,fyS,24);g.setTransform(K,0,0,K,sh*K,0);
  if(HERO.img){const k=heroFrameKey(sit,t),[sx,sy,sw,sh,fx]=HERO_META[k],hs=HERO_META._s||1,bob=k==='rest'&&Math.sin(A.bobT*2.2)>.6?1:0;
    g.drawImage(HERO.img,sx,sy,sw,sh,fxw-fx/hs,fyw-sh/hs+1+bob,sw/hs,sh/hs);   // 2배 도트를 절반 크기로 → 화면 1px = 그림 1px
    if(sit){const z=(t*.8)%1;g.fillStyle=`rgba(232,224,255,${(1-z).toFixed(2)})`;const zx=fxw+8+z*4,zy=fyw-18-z*10;g.fillRect(zx,zy,3,1);g.fillRect(zx+1,zy+1,1,1);g.fillRect(zx,zy+2,3,1)}}
  // 입자
  const CK=st?rockChunks(gv||st,gv?gv.c:st.rockC):null;
  PARTS.forEach(p=>{if(p.rk!=null&&CK)return;g.globalAlpha=clamp(p.life*2.5,0,1);g.fillStyle=p.c;const x=Math.round(p.x-camX),y=Math.round(p.y-camY);if(p.star){g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)}else g.fillRect(x,y,p.sz,p.sz)});
  // 돌 조각: 그 지층 바위 그림에서 뗀 작은 조각(화면 픽셀 크기) → 배경과 같은 결
  if(CK){g.setTransform(1,0,0,1,sh*K,0);PARTS.forEach(p=>{if(p.rk==null)return;const im=CK[p.rk%CK.length];g.globalAlpha=clamp(p.life*1.5,0,1);g.drawImage(im,Math.round((p.x-camX)*K-im.width/2),Math.round((p.y-camY)*K)-im.height+2)});g.setTransform(K,0,0,K,sh*K,0)}
  g.globalAlpha=1;
  // 조명: 헬멧 등불 주변만 밝게, 계단식 고리
  const lx=Math.round(fxw-9),ly=Math.round(fyw-28),dm=lightMask();g.drawImage(dm,lx-dm.width/2,ly-dm.height/2);
  // 떠다니는 먼지
  DUST.forEach(d=>{const x=Math.round(((d.x+t*d.v*6)%IW+IW)%IW),y=Math.round(((d.y-t*d.v*3)%IH+IH)%IH);const dd=Math.hypot(x-lx,y-ly);if(dd<IW*.35){g.globalAlpha=(1-dd/(IW*.35))*.7;g.fillStyle='#fff3d0';g.fillRect(x,y,1,1)}});g.globalAlpha=1;
  // 날아가는 광석 → 창고
  FLY.forEach(f=>{const k=f.t/.6,e=k*k,x=f.x0-camX+((IW-14)-(f.x0-camX))*e,y=f.y0-camY+(10-(f.y0-camY))*e-Math.sin(k*Math.PI)*20;g.drawImage(icon16(f.id),Math.round(x-8),Math.round(y-8))});
  g.setTransform(1,0,0,1,0,0);
}
cv.addEventListener('pointerdown',e=>{e.preventDefault();doTap()});
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName)||S.tab!=='mine'||$('story').hidden===false)return;if(e.code==='Space'||e.code==='Enter'){e.preventDefault();doTap()}});
function setLayer(i){if(i>=S.unlocked)return;S.layer=i;S.hp=layerHp(i);S.next=rollDrop(i);newWall();camInit=false;renderMineHud();renderLayers()}
/* 황금 광맥: 어느 탭에 있든 다음 광맥까지의 시간이 흐르고(8~14분, 노을이 입주하면 30% 짧게), 나타나면 30초 동안 탭 · 자동 드릴이 골드를 직접 캐냄.
   다른 탭에 있을 때 나타나면 작은 알림 띠(누르면 채굴 화면으로). 골드는 채굴 화면에서 캘 때만 나옴.
   이야기 창 · 시작 화면 · 입구 장면이 떠 있거나 앱이 뒤로 간 동안엔 멈춤 (한 번에 켜 두고 4분치를 탭 40번에 나눠, 최대 6분치) */
const VEIN_SEC=30,veinSec=()=>VEIN_SEC;   // v36: 시간은 30초 고정(미르의 '별빛 여운'은 시간 대신 골드를 늘림 → veinMul)
const veinMul=()=>veinMulAt(ul('vheat'));
// 황금 광맥 골드: 탭 1번 = pot×tap, 드릴 0.25초마다 pot×drill (pot = 지금 채굴 수입 4분치). v24: 둘 다 절반(1/40 → 1/80, 1/400 → 1/800)
const VEIN_K={tap:1/80,drill:1/800};
const veinClock=()=>!document.hidden&&$('story').hidden&&$('titleScr').hidden&&$('entry').hidden;
const minePlaying=()=>S.tab==='mine'&&veinClock();
const veinOn=()=>!!S.vein&&S.vein.left>0&&minePlaying();
function veinTick(){if(!veinClock())return;if(S.vein){if((S.vein.left-=1)<=0)endVein();else veinPop();return}if(!S.tutDone)return;if((S.veinT-=1)<=0)startVein()}
function startVein(){const pot=Math.max(100,Math.round(playIncome()*240));S.vein={left:veinSec(),pot,got:0,len:veinSec()};S.veinT=(480+Math.random()*360)*(BON.veinFast||1);
  A.joy=.9;sfx('rare');if(S.tab==='mine'){toast(`황금 광맥 발견! ${veinSec()}초 동안 채굴하면 골드를 얻을 수 있어요.`);for(let i=0;i<30;i++)PARTS.push({x:camX+Math.random()*IW,y:camY+Math.random()*IH,vx:0,vy:-10,life:1.2,c:'#ffd23f',sz:1,star:Math.random()<.5})}
  veinPop();renderMineHud()}
// 알림 띠: 황금 광맥이 떠 있는데 다른 탭을 보고 있을 때만
function veinPop(){const el=$('veinPop'),on=!!S.vein&&S.tab!=='mine';if(el.hidden===on){el.hidden=!on}if(on)$('veinPopT').textContent=`${Math.max(0,Math.ceil(S.vein.left))}초`}
function endVein(){const g=S.vein?S.vein.got:0;S.vein=null;veinPop();if(g>0)log(`황금 광맥이 사라졌어요. 이번에 얻은 골드: +${big(g)}G`,true);renderMineHud()}
function veinGold(k,tap){if(!veinOn())return;const v=S.vein,amt=Math.max(1,Math.round(v.pot*k*veinMul()));   // 상한 없음: 캐는 만큼 골드(예전엔 한 번에 pot×1.5까지라 그 뒤엔 탭 · 드릴 모두 0)
  v.got+=amt;S.gold+=amt;S.earned+=amt;MR_ACC+=amt;
  if(!tap){A.vAuto=(A.vAuto||0)+amt;if(gtime()-(A.vAutoT||0)>1000){A.vAutoT=gtime();const ex=FLOATS.find(f=>f.id==='$d'&&f.life>.3);if(ex)ex.add=A.vAuto;floatText(`드릴 채굴 보상 +${big(A.vAuto)}G`,'#ffd23f','$d');const f0=FLOATS[0];if(f0&&f0.id==='$d'&&!ex)f0.n=A.vAuto;A.vAuto=0}}   // 드릴 몫은 한 줄에 쌓여 보임(탭 표시에 밀려 사라지지 않게)
  if(tap){const ex=FLOATS.find(f=>f.id==='$g'&&f.life>.3);if(ex)ex.add=amt;floatText(`+${big(amt)}G`,'#ffd23f','$g');const f0=FLOATS[0];if(f0&&f0.id==='$g'&&!ex)f0.n=amt;sfx('coin');const w=charW();for(let i=0;i<5;i++)PARTS.push({x:w.x-12,y:w.y-16,vx:-20+Math.random()*40,vy:-50-Math.random()*30,life:.6,c:'#ffd23f',sz:1,star:Math.random()<.5})}}

