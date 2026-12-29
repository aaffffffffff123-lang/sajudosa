/* 사주도사 · 한국 전용 버전 (tteok.js)
 * 천지신명의 속이 떡이다. 맞은 자리가 떡이 되어 주먹에 들러붙어 늘어나고, 칼에는 인절미로 썰려 콩고물에 구르고, 총 대신 콩이 날아가 박힌다.
 * fight.js 가 window.HG_MILD 일 때만 이 파일을 부른다. 원본은 이 파일을 읽지 않는다.
 *
 * 차례
 *  1. 떡 살갗(색·결·콩고물)과 늘어나는 살(셰이더에서 한 번에 당긴다)
 *  2. 늘어나는 힘: 주먹·칼·발에 붙은 살, 끊어지며 돌아오는 출렁임, 가는 떡 가닥
 *  3. 콩고물: 튀는 가루·뽀얀 먼지·바닥에 쌓이는 자리
 *  4. 인절미: 썰려 나온 토막이 떨어져 구르며 고물이 묻는다
 *  5. 콩: 날아가 박히는 콩, 콩총
 *  6. 맞았을 때(fight.js 의 반응을 떡으로 갈아 끼운다)
 *  7. 소리
 *  8. 매 프레임
 */
(function(){
'use strict';
/* 화면 글자: 정육공장 → 떡집, 권총 → 콩총, 걸기 → 포장 */
window.HGTteokHTML=h=>h.replace(/천지신명 정육공장/g,'천지신명 떡집').replace('id="freeNext" disabled>걸기<','id="freeNext" disabled>포장<').replace('aria-label="권총"','aria-label="콩총"').replace('<span class="nm">권총</span>','<span class="nm">콩총</span>').replace(/살 변형/g,'떡 변형').replace('맞은 자리가 파이고 뜯깁니다.','맞은 자리가 파이고 늘어납니다.');

/* ===== 「천지신명 떡집」: 갈고리·레일의 몸 대신, 스티로폼 접시에 담아 랩을 씌우고 값표를 붙여 건다 =====
 * fight-free.js 가 만들 때 불러 간다(D: 그 파일이 받은 도구). */
window.HGTteokShop=function(D){
const {THREE,mk,grp,STD,col,cylGeo,sphereGeo,mergeMeshes,canvasTex,V3,rnd,clamp,lerp,smooth,PI,TAU,AUDIO,G,camHit}=D;
const live=()=>window.HGTteok.live,snd=()=>{const t=live();return t?t.SND:null;};
const W=1.14,H=2.08,YC=-.1,TOP=YC+H/2,BZ=-.17,RZ=.02,RD=.17;
const cD=col('#fbf1df');
// 접시: 둥근 네모, 테두리가 올라온 하얀 스티로폼
const rr=(w,h,r,rev)=>{const x=w/2,y=h/2,p=rev?new THREE.Path():new THREE.Shape();p.moveTo(-x+r,-y);p.lineTo(x-r,-y);p.quadraticCurveTo(x,-y,x,-y+r);p.lineTo(x,y-r);p.quadraticCurveTo(x,y,x-r,y);p.lineTo(-x+r,y);p.quadraticCurveTo(-x,y,-x,y-r);p.lineTo(-x,-y+r);p.quadraticCurveTo(-x,-y,-x+r,-y);return p;};
const foamTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const x=rnd(0,w),y=rnd(0,h),r=rnd(3,8);g.strokeStyle=i%2?`rgba(70,60,60,${rnd(.05,.16)})`:`rgba(255,255,255,${rnd(.2,.5)})`;g.lineWidth=1;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();}},{repeat:[2,3]});
const foams=['#e8574e','#2f9e86','#f0ab2e','#3f86c9','#8a5fc0'].map(c=>STD(c,{map:foamTex,roughness:.72})),foam=foams[0];let made=0;
const plastic=STD('#dfe6e4',{roughness:.45});
const trayGeo=(()=>{const t=new THREE.Group(),o=rr(W,H,.13);o.holes.push(rr(W-.09,H-.09,.1,true));
 const rim=new THREE.ExtrudeGeometry(o,{depth:RD,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:8}),back=new THREE.ExtrudeGeometry(rr(W-.02,H-.02,.12),{depth:.03,bevelEnabled:false,curveSegments:8});
 const l=[new THREE.Mesh(rim,foam),new THREE.Mesh(back,foam)];l[0].position.set(0,YC,BZ);l[1].position.set(0,YC,BZ-.01);
 for(let i=0;i<7;i++){const r=new THREE.Mesh(new THREE.BoxGeometry(W-.2,.02,.012),foam);r.position.set(0,YC-H/2+.26+i*.26,BZ+.026);l.push(r);}
 for(const m of l)t.add(m);t.updateMatrixWorld(true);const g=mergeMeshes(l,new THREE.Matrix4());g.userData.shared=true;return g;})();
// 랩: 몸 위로 팽팽하게 씌운 비닐. 배에서 가장 높다
const PR=[[-1.2,.2],[-1.02,.36],[-.66,.5],[-.32,.71],[-.1,.74],[.12,.66],[.3,.55],[.5,.52],[.72,.34],[1,.16]];
const prof=y=>{for(let i=1;i<PR.length;i++)if(y<=PR[i][0]){const a=PR[i-1],b=PR[i];return lerp(a[1],b[1],smooth(clamp((y-a[0])/(b[0]-a[0]),0,1)));}return .16;};
const filmZ=(x,y)=>{const u=clamp(x/(W/2),-1,1),v=clamp((y-YC)/(H/2),-1,1);return lerp(RZ,prof(y),Math.pow(Math.max(0,1-Math.pow(Math.abs(u),2.9)),.62)*Math.pow(Math.max(0,1-Math.pow(Math.abs(v),8)),.55));};
const filmGeo=(()=>{const g=new THREE.PlaneGeometry(W,H,26,44),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i)+YC;P.setXYZ(i,x,y-TOP,filmZ(x,y)+.012);}g.computeVertexNormals();g.userData.shared=true;return g;})();
const filmTex=canvasTex(512,1024,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.055)';g.fillRect(0,0,w,h);g.lineCap='round';
 // 가장자리에서 가운데로 당겨진 주름
 for(let i=0;i<150;i++){const side=(Math.random()*4)|0,t=Math.random(),x=side===0?0:side===1?w:t*w,y=side===2?0:side===3?h:t*h,cx=w*rnd(.35,.65),cy=h*rnd(.3,.75),L=rnd(.08,.42),ex=lerp(x,cx,L),ey=lerp(y,cy,L);
  const q=g.createLinearGradient(x,y,ex,ey),a=rnd(.12,.6);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.35,`rgba(255,255,255,${a*.8})`);q.addColorStop(1,'rgba(255,255,255,0)');const mx=lerp(x,ex,.5)+rnd(-14,14),my=lerp(y,ey,.5)+rnd(-14,14),wd=rnd(1,3.8),o=wd*.9;const z=g.createLinearGradient(x,y,ex,ey);z.addColorStop(0,`rgba(84,104,116,${a*.55})`);z.addColorStop(.4,`rgba(84,104,116,${a*.42})`);z.addColorStop(1,'rgba(84,104,116,0)');g.strokeStyle=z;g.lineWidth=wd;g.beginPath();g.moveTo(x+o,y+o);g.quadraticCurveTo(mx+o,my+o,ex+o,ey+o);g.stroke();g.strokeStyle=q;g.lineWidth=wd;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,ex,ey);g.stroke();}
 // 번들거리는 빛
 g.filter='blur(5px)';for(const [x0,y0,x1,y1,wd,a] of [[.2,.14,.1,.52,22,.8],[.31,.18,.23,.42,9,.7],[.86,.3,.92,.64,16,.55],[.34,.66,.28,.88,12,.5],[.62,.1,.78,.19,13,.65],[.58,.47,.74,.57,12,.6],[.4,.4,.3,.56,10,.5]]){g.strokeStyle=`rgba(255,255,255,${a})`;g.lineWidth=wd;g.beginPath();g.moveTo(x0*w,y0*h);g.quadraticCurveTo((x0+x1)/2*w-16,(y0+y1)/2*h,x1*w,y1*h);g.stroke();}g.filter='none';});
const filmMat=new THREE.MeshBasicMaterial({map:filmTex,transparent:true,depthWrite:false});
// 붙이는 딱지: 랩 겉면을 따라 휜다
const patchGeo=(w,h,x,y,r)=>{const g=new THREE.PlaneGeometry(w,h,8,8),P=g.attributes.position,c=Math.cos(r),s=Math.sin(r);for(let i=0;i<P.count;i++){const a=P.getX(i),b=P.getY(i),X=x+a*c-b*s,Y=y+a*s+b*c;P.setXYZ(i,X,Y-TOP,filmZ(X,Y)+.022);}g.computeVertexNormals();g.userData.shared=true;return g;};
const priceTex=canvasTex(256,184,(g,w,h)=>{const R=(x,y,a,b,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+a,y,x+a,y+b,r);g.arcTo(x+a,y+b,x,y+b,r);g.arcTo(x,y+b,x,y,r);g.arcTo(x,y,x+a,y,r);g.closePath();};
 R(2,2,w-4,h-4,14);g.save();g.clip();g.fillStyle='#fffdf4';g.fillRect(0,0,w,h);g.fillStyle='#e8452c';g.fillRect(0,0,w,40);g.restore();
 g.fillStyle='#fff';g.font='800 26px "IBM Plex Sans KR","Apple SD Gothic Neo","Noto Sans KR",sans-serif';g.textBaseline='middle';g.textAlign='left';g.fillText('500g',18,22);
 g.fillStyle='#1b1a18';g.font='900 58px "IBM Plex Sans KR","Apple SD Gothic Neo","Noto Sans KR",sans-serif';g.textAlign='right';g.fillText('₩3,000',w-14,76,w-26);
 let x=20;while(x<w-22){const b=rnd(1.5,5.5);g.fillRect(x,112,b,46);x+=b+rnd(2,5);}
 g.strokeStyle='#cdbf9d';g.lineWidth=3;R(2,2,w-4,h-4,14);g.stroke();});
const saleTex=n=>canvasTex(192,192,(g,w)=>{g.clearRect(0,0,w,w);g.translate(w/2,w/2);g.beginPath();for(let i=0;i<=36;i++){const a=i/36*TAU,r=i%2?90:78;i?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fillStyle='#ffd21f';g.fill();g.beginPath();g.arc(0,0,68,0,TAU);g.fillStyle='#e2231a';g.fill();
 g.fillStyle='#fff';g.font='900 56px "IBM Plex Sans KR","Apple SD Gothic Neo","Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n+'%',0,4,120);g.setTransform(1,0,0,1,0,0);});
const stick=t=>new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const priceMat=stick(priceTex),saleMat=[null,stick(saleTex(30)),stick(saleTex(50))],priceGeo=patchGeo(.36,.26,.24,-.56,.06),saleGeo=patchGeo(.3,.3,-.26,.02,-.16);
const CHAIN=1.04,HOOK_Y=1.7;
const hangGeo=(()=>{const g=new THREE.Group(),l=[];const add=(geo,p,r)=>{const m=new THREE.Mesh(geo,plastic);m.position.set(...p);if(r)m.rotation.set(...r);g.add(m);l.push(m);};
 add(new THREE.BoxGeometry(.11,.06,.12),[0,.03,0]);add(new THREE.BoxGeometry(.03,.09,.014),[0,-.03,BZ+.05]);add(new THREE.BoxGeometry(.24,.07,.02),[0,-CHAIN+TOP+.02,BZ+.05]);add(new THREE.BoxGeometry(.022,.02,.16),[0,0,BZ/2+.02]);g.updateMatrixWorld(true);const q=mergeMeshes(l,new THREE.Matrix4());q.userData.shared=true;return q;})();
const rollGeo=cylGeo(.055,.055,W+.12,18);rollGeo.userData.shared=true;const rollMat=STD('#e9f1f2',{roughness:.3});
function holder(){
 const h=new THREE.Group(),drop=grp(h,[0,-CHAIN,0]);mk(hangGeo,plastic,h,{cast:false,receive:false});
 mk(trayGeo,foams[made++%foams.length],drop,{cast:false,receive:true});const fg=grp(drop,[0,TOP,0]),film=mk(filmGeo,filmMat,fg,{cast:false,receive:false});film.renderOrder=8;
 const price=mk(priceGeo,priceMat,fg,{cast:false,receive:false}),sale=mk(saleGeo,saleMat[1],fg,{cast:false,receive:false});price.renderOrder=9;sale.renderOrder=9;sale.visible=false;
 h.userData.drop=drop;h.userData.hook=drop;h.userData.shop={fg,film,price,sale,roll:null,n:0,t:9,s:1};return h;
}
const st=h=>h&&h.userData.shop;
return {
 store:'palja.kr',db:'palja-free-kr',CHAIN,HOOK_Y,DZ:1.24,CAP:35,count:'포장한 천지신명 ',note:'포장해 둔 떡과 바닥의 콩고물을 전부 치웁니다.',
 holder,
 // 접시 위 자세: 차렷
 pose(r,p){Object.assign(p,{LsF:.02,RsF:.02,LsA:.1+r()*.06,RsA:.1+r()*.06,LeB:.1+r()*.12,ReB:.1+r()*.12,Lcurl:.4,Rcurl:.4,nF:.02,hF:-.02+r()*.1,hR:(r()-.5)*.44,hT:(r()-.5)*.36,LhA:.04,RhA:.04,LkB:.04,RkB:.04,LaF:-.12,RaF:-.12});return p;},
 open(h){const q=st(h);if(!q)return;q.s=0;q.fg.scale.y=1e-3;q.film.visible=q.price.visible=false;q.roll=mk(rollGeo,rollMat,q.fg.parent,{r:[0,0,PI/2],cast:false});q.roll.visible=false;},
 // 접시에 철퍽 붙는다
 press(q,noHalo){const E=q.old,T=live(),S=snd();noHalo(E);if(T)T.whiten(E,.45);E.sp.chest.kick(4,rnd(-1,1),rnd(-1,1));E.sp.head.kick(-3,0,0);if(!E.headDestroyed){E.setEmotion('shock');E.shockT=.7;E.voiceCool=0;AUDIO.voice('yelp',1.1);}
  if(S){S.slap(1.1,.7);S.peel(.7,.2);}if(T){const p=E.bones.chest.getWorldPosition(V3());p.z-=.1;T.KO.cloud(p,V3(0,.2,.6),4,.3);T.KO.grains(p,V3(0,.3,.6),18,{r:.3,max:1.6});}
  camHit({shake:.018});q.sw.kick(2.4);},
 // 랩을 위에서 아래로 좌르륵
 wrap(h,u){const q=st(h);if(!q||q.s>=1)return;const T=live(),E=G.E;u=clamp(u,0,1);if(u<=0)return;if(q.s===0&&snd())snd().film();q.s=u;q.film.visible=true;const k=smooth(u);q.fg.scale.y=Math.max(1e-3,k);
  if(q.roll){q.roll.visible=u<1;const y=TOP-H*k;q.roll.position.set(0,y,filmZ(0,y)+.08);if(u>=1){q.roll.removeFromParent();q.roll=null;}}},
 price(h){const q=st(h);if(!q)return;q.s=1;q.fg.scale.y=1;q.film.visible=q.price.visible=true;if(q.roll){q.roll.removeFromParent();q.roll=null;}if(snd())snd().tag();},
 // 안쪽으로 밀려날수록 할인 딱지가 붙는다
 slot(it,dt){const q=st(it.holder);if(!q)return;if(!q.yaw){q.yaw=1;it.holder.userData.restYaw=(it.line?-1:1)*(.8+(it.seed%7)*.02);}const n=it.k>=4?2:it.k>=2?1:0;if(n!==q.n&&!it.moving){q.n=n;q.t=0;q.sale.visible=n>0;if(n)q.sale.material=saleMat[n];if(n&&it.k<6&&G.time-(this.lastTag||-9)>.12&&!it.first){this.lastTag=G.time;if(snd())snd().tag(.5);}}},
 rope(chain,bar,cuffs){const d=STD('#fbf1df',{roughness:.36,emissive:col('#fbf1df'),emissiveIntensity:.07});chain.geometry=cylGeo(.032,.032,1,10);bar.geometry=cylGeo(.03,.03,1,10);chain.material=bar.material=d;for(const c of cuffs){c.geometry=sphereGeo(16);c.scale.set(.075,.06,.075);c.material=d;}},
 palette(o){const d=(k,c)=>cD.clone().lerp(col(c),k),w=cD.clone().multiplyScalar(.97);return [d(.12,o.cloth[1]),d(.1,o.cloth[0]),d(.2,o.inside),w,col('#b23b32'),d(.1,o.pants),w,col('#1c1c20'),col('#e9e2d2'),d(.55,o.gold),col('#1b1512'),d(.1,'#d8b878'),col('#9a948a')];},
 solid(...ms){for(const m of ms){m.emissive=col('#4a4336');m.emissiveIntensity=.55;m.roughness=.6;}},
 lit(L){if(!L.hemi)return;L.hemi.color.copy(col('#fff7e8'));L.hemi.groundColor.copy(col('#b99a70'));if(L.bounce){L.bounce.color.copy(col('#fff0d8'));L.bounce.intensity=.35;}},
 hall(c){
  const {hall,HALL_W,HALL_END,CEIL,zc,zl}=c,U=3.2;
  // 하얀 타일에 민트색 띠
  const tile=canvasTex(512,768,(g,w,h)=>{const N=8,M=12,a=w/N,b=h/M;g.fillStyle='#c3b99f';g.fillRect(0,0,w,h);for(let j=0;j<M;j++)for(let i=0;i<N;i++){const v=rnd(-7,5),band=j===7,low=j>7;g.fillStyle=band?`rgb(${226+v},${88+v},${70+v})`:low?`rgb(${247+v},${201+v},${98+v})`:`rgb(${250+v},${240+v},${218+v})`;g.fillRect(i*a+1.5,j*b+1.5,a-3,b-3);const q=g.createLinearGradient(i*a,j*b,i*a+a,j*b+b);q.addColorStop(0,'rgba(255,255,255,.35)');q.addColorStop(.4,'rgba(255,255,255,0)');q.addColorStop(1,'rgba(90,90,70,.08)');g.fillStyle=q;g.fillRect(i*a+1.5,j*b+1.5,a-3,b-3);}});
  tile.wrapS=THREE.RepeatWrapping;tile.repeat.set(zl/U,1);const end=tile.clone();end.needsUpdate=true;end.wrapS=THREE.RepeatWrapping;end.repeat.set(HALL_W*2/U,1);
  c.wallMat.map=tile;c.endMat.map=end;c.wallMat.roughness=c.endMat.roughness=.5;c.ceilMat.color.copy(col('#e6d3a6'));for(const m of [c.wallMat,c.endMat,c.ceilMat])m.needsUpdate=true;
  // 방앗간 초록 바닥
  const fl=canvasTex(512,512,(g,w)=>{g.fillStyle='#3c8f6b';g.fillRect(0,0,w,w);for(let i=0;i<260;i++){const x=rnd(0,w),y=rnd(0,w),r=rnd(14,70),q=g.createRadialGradient(x,y,1,x,y,r),l=i%2;q.addColorStop(0,l?'rgba(98,186,142,.07)':'rgba(20,70,52,.06)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);}for(let i=0;i<500;i++){g.fillStyle=i%3?'rgba(16,58,42,.18)':'rgba(190,240,212,.2)';g.fillRect(rnd(0,w),rnd(0,w),rnd(1,3),rnd(1,3));}});fl.wrapS=fl.wrapT=THREE.RepeatWrapping;fl.repeat.set(HALL_W*2/2.4,zl/2.4);
  mk(new THREE.PlaneGeometry(HALL_W*2,zl),STD('#ffffff',{map:fl,roughness:.42}),hall,{r:[-PI/2,0,0],p:[0,.0018,zc],cast:false});c.gm.visible=false;
  // 등: 어두운 형광등 대신 환하게
  c.bgCol.copy(col('#e8cf9a'));c.TUBE_COL.copy(col('#fffbea'));c.tubeOn.color.copy(c.TUBE_COL);c.HEMI_I[0]=.4;c.HEMI_I[1]=.5;c.FILL_I[0]=.34;c.FILL_I[1]=.46;c.hallFill.color.copy(col('#fff3dc'));c.lamp.color.copy(col('#fff6e2'));c.lamp.intensity=1.25;for(const l of c.tubeLights){l.color.copy(col('#fff0d2'));l.userData.base*=.8;l.intensity=l.userData.base;}
  c.iron.color.copy(col('#e4e6e0'));c.iron.metalness=.05;c.iron.roughness=.5;c.ironD.color.copy(col('#b9beb8'));c.ironD.metalness=.15;c.ironD.roughness=.5;c.capMat.color.copy(cD);
  // 벽 아래 진열대: 색색 떡
  const wood=STD('#c89a62',{roughness:.7}),cloth=STD('#fffaf0',{roughness:.9}),T=[];const tb=(g,m,p)=>{const o=new THREE.Mesh(g,m);o.position.set(...p);hall.add(o);T.push(o);};
  const Z0=1.4,NT=15,DZ=.92,x0=HALL_W-.36,len=NT*DZ+.2;const parts={w:[],c:[]};
  for(const s of [-1,1]){const g1=new THREE.Mesh(new THREE.BoxGeometry(.7,.05,len),wood);g1.position.set(s*x0,.7,Z0-len/2+.4);const g2=new THREE.Mesh(new THREE.BoxGeometry(.66,.66,len-.1),wood);g2.position.set(s*(x0+.02),.34,Z0-len/2+.4);hall.add(g1,g2);parts.w.push(g1,g2);
   for(let i=0;i<NT;i++){const t=new THREE.Mesh(new THREE.BoxGeometry(.56,.03,.74),cloth);t.position.set(s*x0,.742,Z0-i*DZ);hall.add(t);parts.c.push(t);}}
  hall.updateMatrixWorld(true);for(const [k,m] of [['w',wood],['c',cloth]]){const g=mergeMeshes(parts[k],new THREE.Matrix4());for(const o of parts[k]){o.removeFromParent();o.geometry.dispose();}mk(g,m,hall,{cast:false,receive:false});}
  const box=new THREE.BoxGeometry(2,2,2,3,3,3);{const P=box.attributes.position,k=5;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),n=Math.pow(Math.abs(x)**k+Math.abs(y)**k+Math.abs(z)**k,1/k);P.setXYZ(i,x/n,y/n,z/n);}box.computeVertexNormals();}
  const B=[],S=[],pastel=['#f7b7c0','#fff6ea','#bfdca0','#f6dd8a'],balls=['#f49fb0','#b6d98f','#fffaf2'];
  for(const s of [-1,1])for(let i=0;i<NT;i++){const z=Z0-i*DZ,kind=(i*2+(s>0?1:0)+(i>>1))%4;
   if(kind===0)for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let l=0;l<4;l++)B.push([s*x0+(a-1)*.17,.775+l*.045,z+(b-1)*.22,.075,.022,.095,pastel[l]]);
   else if(kind===1)for(let l=0;l<3;l++)for(let a=0;a<4-l;a++)for(let b=0;b<5-l;b++)S.push([s*x0+(a-(3-l)/2)*.115,.8+l*.085,z+(b-(4-l)/2)*.125,.056,balls[(a+b+l)%3]]);
   else if(kind===2)for(let l=0;l<2;l++)for(let a=0;a<3;a++)for(let b=0;b<4;b++)B.push([s*x0+(a-1)*.16+(l?.03:0),.8+l*.1,z+(b-1.5)*.165,.066,.05,.07,(a+b+l)%3?'#e2c184':'#ecd5a2']);
   else for(let l=0;l<3;l++)for(let a=0;a<2;a++)for(let b=0;b<3;b++)B.push([s*x0+(a-.5)*.25,.775+l*.05,z+(b-1)*.22,.105,.024,.09,(a+b)%2?'#b9d79a':'#fffaf2']);}
  const d=new THREE.Object3D(),im=(geo,L,f)=>{const m=new THREE.InstancedMesh(geo,STD('#ffffff',{roughness:.45}),L.length);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(L.length*3),3);L.forEach((q,i)=>{f(q);d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,col(q[q.length-1]));});m.frustumCulled=false;m.castShadow=m.receiveShadow=false;hall.add(m);};
  im(box,B,q=>{d.position.set(q[0],q[1],q[2]);d.scale.set(q[3],q[4],q[5]);d.rotation.set(0,rnd(-.04,.04),0);});im(sphereGeo(10),S,q=>{d.position.set(q[0],q[1],q[2]);d.scale.set(q[3],q[3]*.86,q[3]);d.rotation.set(0,0,0);});
  // 천장에 매단 둥근 간판
  const sign=canvasTex(256,256,(g,w)=>{g.clearRect(0,0,w,w);g.beginPath();g.arc(128,128,124,0,TAU);g.fillStyle='#fffdf5';g.fill();g.lineWidth=12;g.strokeStyle='#d8372a';g.beginPath();g.arc(128,128,114,0,TAU);g.stroke();g.fillStyle='#d8372a';g.font='150px "Black Han Sans","IBM Plex Sans KR","Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('떡',128,138);});
  const sm=new THREE.MeshBasicMaterial({map:sign,transparent:true,side:THREE.DoubleSide}),sg=grp(hall,[0,3.3,-9]);mk(new THREE.CircleGeometry(.46,40),sm,sg,{p:[0,0,.05],cast:false,receive:false});mk(cylGeo(.46,.46,.08,40),STD('#d8372a',{roughness:.5}),sg,{r:[PI/2,0,0],cast:false,receive:false});for(const x of [-.22,.22])mk(cylGeo(.008,.008,.5,6),STD('#8b8b85'),sg,{p:[x,.6,0],cast:false,receive:false});
  try{document.fonts&&document.fonts.load('150px "Black Han Sans"','떡').then(()=>{const cv=sign.userData.canvas;if(!cv)return;const g=sign.userData.ctx;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,256,256);g.beginPath();g.arc(128,128,124,0,TAU);g.fillStyle='#fffdf5';g.fill();g.lineWidth=12;g.strokeStyle='#d8372a';g.beginPath();g.arc(128,128,114,0,TAU);g.stroke();g.fillStyle='#d8372a';g.font='150px "Black Han Sans","IBM Plex Sans KR","Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('떡',128,138);sign.needsUpdate=true;},()=>{});}catch(_){}
  {const e=document.createElement('style');e.textContent='#fight.free-mode::after,#fight.free-view::after{background:none!important}#fight.free-mode #freeCount,#fight.free-view #freeCount{color:#fff6df;background:rgba(17,24,25,.82);border-radius:5px;padding:4px 10px;text-shadow:none}';document.head.appendChild(e);}
 }
};
};
window.HGTteok=function(K){
const {THREE,scene,vmScene,camera,vmCam,renderer,G,CAM,VM,AUDIO,BLOOD,CHUNKS,COINS,FX,FLESH,Emperor,PREF,GEO,COMBAT,COMBAT_STAGE,CROWD,BUB,HINTS,FREE,LINES,TROPHY_CARD,TROPHY_FIELD,trophyRng,HEADS,HEAD_FLESH,ARM_CHAIN,LEG_CHAIN,ARM_BASES,LIZ_DIM,
 V3,rnd,pick,clamp,lerp,sat,smooth,damp,backOut,easeOut,easeOut3,mk,grp,STD,col,canvasTex,sphereGeo,cylGeo,capsuleGeo,mergeMeshes,mergeChildren,PI,TAU,UP,$,$$,pickAt,pickAll,pickList,resolveHit,combatActive,camHit,hint}=K;
const Q=()=>new THREE.Quaternion(),M4=()=>new THREE.Matrix4();
const v0=V3(),v1=V3(),v2=V3(),v3=V3(),v4=V3(),q0=Q(),q1=Q(),m0=M4();
const DOUGH='#fbf1df',KO1='#dcb469',KO2='#c4923f',KO3='#efd49a';

/* ===== 1. 떡 살갗 ===== */
// 피는 없다. 저장된 설정(palja.prefs)의 피 값은 건드리지 않는다
{const keep=PREF.blood;Object.defineProperty(PREF,'blood',{get(){return false;},set(){},enumerable:true,configurable:true});
 Object.defineProperty(PREF,'toJSON',{enumerable:false,value(){const o={};for(const k of Object.keys(this))o[k]=this[k];o.blood=keep;return o;}});
 const sw=$('#swBlood');if(sw&&sw.parentElement)sw.parentElement.hidden=true;}
// 살을 잡아당기는 자리 네 개(월드 좌표). 살·눈·입·수염처럼 말랑한 것은 전부 같은 값을 보고 같이 늘어난다
const NP=4,PC=Array.from({length:NP},()=>new THREE.Vector4(0,-99,0,0)),PV=Array.from({length:NP},()=>new THREE.Vector4(0,0,0,2));
const WB=[new THREE.Vector4(0,-99,0,0),new THREE.Vector4(0,-99,0,0)],WT=new THREE.Vector2();
const SOFT={uPC:{value:PC},uPV:{value:PV},uWB:{value:WB},uWT:{value:WT}};
const VDECL=`uniform vec4 uPC[${NP}],uPV[${NP}],uWB[2];uniform vec2 uWT;varying float vPul;
void ttPull(inout vec3 p,inout vec3 n){vec3 P=p;vPul=0.;
 for(int i=0;i<${NP};i++){float R=uPC[i].w;if(R<=0.)continue;vec3 d=P-uPC[i].xyz,V=uPV[i].xyz;float e=dot(d,d)/(R*R),q=1.-e*e;if(e>=1.)continue;
  // 끝은 주먹만 하게 붙어 있고 가운데가 잘록해지는 모양
  float s=uPV[i].w,w=pow(q,s);vec3 g=d*(-4.*s*w*e/(q*R*R));p+=V*w;float L=length(V);vPul=max(vPul,w*min(1.,L*3.2));
  if(L>.03){vec3 a=V/L,l=d-a*dot(d,a);p-=l*min(.66,(L-.03)*1.9)*4.*w*(1.-w)*(.55+.45*w);}
  float k=1.+dot(V,g);if(abs(k)<.06)k=k<0.?-.06:.06;n-=g*dot(V,n)/k;}
 for(int i=0;i<2;i++){float A=uWB[i].w;if(A<=0.)continue;float r=length(P-uWB[i].xyz),t=i==0?uWT.x:uWT.y;p+=normalize(n)*A*exp(-r*r*14.)*sin(r*30.-t*34.);}
}
`;
const VPROJ=`vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
 mvPosition=instanceMatrix*mvPosition;
#endif
 vec4 ttW=modelMatrix*mvPosition;vec3 ttN=(vec4(transformedNormal,0.)*viewMatrix).xyz;ttPull(ttW.xyz,ttN);mvPosition=viewMatrix*ttW;
#ifndef FLAT_SHADED
 vNormal=normalize((viewMatrix*vec4(ttN,0.)).xyz);
#endif
 gl_Position=projectionMatrix*mvPosition;`;
function softVertex(sh){Object.assign(sh.uniforms,SOFT);sh.vertexShader=VDECL+sh.vertexShader.replace('#include <project_vertex>',VPROJ);}
// 색은 그대로 두고 늘어나기만 하는 재질(눈·입술·수염·넥타이 …)
function soften(m){if(!m||m.userData.ttSoft)return m;m.userData.ttSoft=true;m.onBeforeCompile=softVertex;m.customProgramCacheKey=()=>'tt-soft';m.needsUpdate=true;return m;}
const NOISE=`
float th3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float tn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(th3(i),th3(i+vec3(1,0,0)),f.x),mix(th3(i+vec3(0,1,0)),th3(i+vec3(1,1,0)),f.x),f.y),mix(mix(th3(i+vec3(0,0,1)),th3(i+vec3(1,0,1)),f.x),mix(th3(i+vec3(0,1,1)),th3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float tfb(vec3 p){return .5*tn3(p)+.28*tn3(p*2.1+3.7)+.16*tn3(p*4.3+9.1);}
`;
let uAll={value:0};const cDough=col(DOUGH),cK1=col(KO1),cK2=col(KO2),cK3=col(KO3);
/* aDmg: x=떡이 된 정도, y=칼이 지나간 속, z=묻은 콩고물 (fight.js 의 찌그러짐 계산이 채운다) */
// 포장된 몸을 가볍게 굳힐 때(fight-free.js) 떡이 된 자리·묻은 고물 색도 남긴다
function tint(o,i,A,r,g,b){const f=o.material&&o.material.userData.fleshU,D4=o.geometry.attributes.aDmg.array,x=A.getX(i),y=A.getY(i),z=A.getZ(i);if(!f)return [r,g,b];
 const n=.5+.25*Math.sin(x*21+2*Math.sin(y*17+z*9))+.25*Math.sin(z*19+y*23+1.7*Math.sin(x*13)),liz=o.material.userData.fleshKind==='liz',all=liz?0:clamp((f.uAll.value*1.1-n+.12)/.16,0,1),d=Math.max(all,clamp((D4[i*4]+(n-.5)*.2-.1)/.2,0,1),clamp((D4[i*4+1]-.12)/.18,0,1)),k=clamp((D4[i*4+2]*1.3-n*.6)/.3,0,1);
 let R=lerp(r,cDough.r,d),Gg=lerp(g,cDough.g,d),B=lerp(b,cDough.b,d);if(k>0){R=lerp(R,cK1.r,k);Gg=lerp(Gg,cK1.g,k);B=lerp(B,cK1.b,k);}return [R,Gg,B];}
function tteokPatch(mat,kind='skin'){
 const U={uAll,uSs:{value:kind==='liz'?1:0},uDo:{value:cDough},uK1:{value:cK1},uK2:{value:cK2},uK3:{value:cK3},uMatte:{value:0},uBr:{value:col('#fff')},uBr2:{value:col('#fff')},uRim:{value:col('#fff')}};
 mat.userData.fleshKind=kind;mat.userData.fleshU=U;mat.userData.tint=tint;
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,U,SOFT);
  sh.vertexShader='attribute vec4 aDmg;\nvarying vec4 vDmg;\nvarying vec3 vOP;\n'+VDECL+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDmg=aDmg;vOP=position;').replace('#include <project_vertex>',VPROJ);
  sh.fragmentShader='varying vec4 vDmg;\nvarying vec3 vOP;\nvarying float vPul;\nuniform vec3 uDo,uK1,uK2,uK3;uniform float uAll,uMatte,uSs;float ttD=0.,ttP=0.;\n'+NOISE+sh.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
 {float a=tfb(vOP*17.),b=tn3(vOP*62.);
  float all=0.;if(uAll>.004&&uSs<.5){vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vOP*7.6+2.3;q+=1.5*vec3(tn3(q*.9+5.1),tn3(q*.9+17.3),tn3(q*.9+31.7));
   float aa=tn3(q)*.62+tn3(mat3(.6,0.,.8,.0,1.,0.,-.8,0.,.6)*q*2.17+8.)*.26+a*.14;all=smoothstep(aa-.055,aa+.035,uAll*.98-.03);}
  float x=vDmg.x+(a-.44)*.55*step(.002,vDmg.x);
  ttD=max(max(smoothstep(.10,.30,x),all),max(smoothstep(.12,.3,vDmg.y),smoothstep(.05,.2,vPul+(a-.5)*.12)));
  // 쑥떡: 짙은 쑥 가루가 콕콕
  if(uSs>.5){float m=tn3(vOP*120.),k=tn3(vOP*46.+4.);diffuseColor.rgb*=.9+.2*k;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.085,.028),smoothstep(.72,.8,m)*.75);}
  // 떡이 배어 나온 가장자리는 조금 어둡게 눌러 도톰해 보이게
  float ed=ttD*(1.-ttD)*4.;
  vec3 dough=uDo*(.95+.05*b)*(1.-.05*smoothstep(.55,.75,tn3(vOP*24.+5.)));
  diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.3*ed),dough,ttD);
  float pz=clamp(vDmg.z,0.,1.2);
  if(pz>.004){float g=tn3(vOP*230.),h=tfb(vOP*34.+11.);ttP=smoothstep(.62-pz*.62,.80-pz*.62,h*.72+g*.28);
   vec3 ko=mix(uK2,uK1,smoothstep(.2,.55,g));ko=mix(ko,uK3,smoothstep(.62,.85,g));diffuseColor.rgb=mix(diffuseColor.rgb,ko,ttP);}
 }`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,.34,max(ttD,uSs));roughnessFactor=mix(roughnessFactor,1.,ttP);roughnessFactor=max(roughnessFactor,uMatte);`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance=mix(totalEmissiveRadiance,uDo*(.045+.16*pow(1.-ndv,2.4)),ttD*(1.-ttP));}`);
 };
 mat.customProgramCacheKey=()=>'tteok1';mat.needsUpdate=true;return mat;
}
FLESH.patch=tteokPatch;
// 떡 반죽 그 자체(가닥·덩이·단면)
const doughMat=(o={})=>{const m=STD(o.color||DOUGH,{roughness:.36,emissive:col(o.color||DOUGH),emissiveIntensity:.07});return m;};
const DM=doughMat();
{const make=Emperor.prototype._materials;
 Emperor.prototype._materials=function(){
  this._factoryLook=true;const keep=uAll;uAll=this.ttAll={value:0};try{make.call(this);for(const k of ['lining','robeIn'])if(this.M[k])tteokPatch(this.M[k],'cloth');}finally{uAll=keep;}const M=this.M;
  for(const k of ['skinD','blush','lip','shirt','tie','trim','red','eyeW','iris','pupil','lash','hl','hair','hairG','teeth','gum','mouth','tongue','slitLip','repIris','mem','fork','beadJ','beadR','beadW'])soften(M[k]);
  // 잘린 자리·갈라진 배 속도 떡과 고물
  M.slitLip.color.copy(cDough);M.cutSafe.color.copy(cDough);M.cutSafe.roughness=.4;
  // 다시 나오는 팔다리는 쑥 가래떡
  for(const k of ['liz','lizHand']){const m=M[k];m.map=null;m.roughnessMap=null;m.color.copy(col('#8fae63'));m.bumpScale=.0011;m.roughness=.36;m.emissive.copy(col('#5f7a3a'));m.emissiveIntensity=.08;m.needsUpdate=true;}
 };}

/* ===== 2. 늘어나는 힘 ===== */
const TAN=()=>Math.tan(camera.fov*PI/360);
// 1인칭 손·칼·발의 점(vmScene)을 세상 속 자리로: 화면에서 같은 곳, 깊이는 맞은 순간을 기준으로 비례
function toWorld(p,z0,D0,out){v4.copy(p).project(vmCam);const d=D0*Math.pow(clamp(-p.z/z0,.12,1.4),1.75),t=TAN();return out.set(v4.x*t*camera.aspect*d,v4.y*t*d,-d).applyMatrix4(camera.matrixWorld);}
const viewDepth=p=>-v4.copy(p).applyMatrix4(camera.matrixWorldInverse).z;
const pulls=[];
for(let i=0;i<NP;i++)pulls.push({i,on:false,c:V3(),v:V3(),vel:V3(),tip:V3(),lc:V3(),bone:null,R0:.1,R:.1,s:2,mode:'',t:0,follow:null,cut:null,k:1500,z:13});
function freePull(){let b=null;for(const p of pulls)if(!p.on)return p;for(const p of pulls)if(p.mode==='snap'&&(!b||p.t>b.t))b=p;if(b)return b;b=pulls[0];for(const p of pulls)if(p.t>b.t)b=p;letGo(b);return b;}
// 살 한 자리를 잡는다. follow(out): 붙어 있는 것의 월드 자리
function stick(bone,pW,R,follow,o={}){
 const p=freePull();p.on=true;p.mode='stick';p.t=0;p.bone=bone;bone.updateWorldMatrix(true,false);p.lc.copy(pW);bone.worldToLocal(p.lc);p.c.copy(pW);p.v.set(0,0,0);p.vel.set(0,0,0);
 p.R0=R;p.follow=follow;p.press=o.press||0;p.into=(o.into||V3(0,0,-1)).clone();p.hold=o.hold==null?.05:o.hold;p.k=o.k||1500;p.z=o.z||12;p.owner=o.owner||null;p.lim=o.lim||.05;p.sound=o.sound!==false;p.max=0;p.snapV=0;
 p.strings=[];for(const q of o.roots||[]){const s=STR.add(p,q);if(s)p.strings.push(s);}
 return p;
}
function letGo(p){if(!p||!p.on||p.mode!=='stick')return;p.mode='snap';p.t=0;p.follow=null;const L=p.v.length();p.snapV=L;p.vel.copy(p.v).multiplyScalar(-6);for(const s of p.strings)STR.cut(s);if(L>.12&&p.sound)SND.snap(clamp(L/.8,.3,1.2));if(p.done)p.done(L);}
function fieldAt(P,out){out.copy(P);for(const p of pulls){if(!p.on)continue;const R=p.R,d2=P.distanceToSquared(p.c);if(d2>=R*R)continue;{const e=d2/(R*R);out.addScaledVector(p.v,Math.pow(1-e*e,p.s));}}return out;}
const waves=[{t:9,a:0,bone:null,l:V3()},{t:9,a:0,bone:null,l:V3()}];let wi=0;
function wave(bone,pW,a){const w=waves[wi++%2];w.t=0;w.a=a;w.bone=bone;w.l.copy(pW);bone.worldToLocal(w.l);}
function updatePulls(dt){
 for(const p of pulls){
  if(!p.on){PC[p.i].w=0;continue;}
  p.t+=dt;if(!p.bone.parent){p.on=false;PC[p.i].w=0;for(const s of p.strings)STR.cut(s);continue;}
  p.bone.updateWorldMatrix(true,false);p.c.copy(p.lc).applyMatrix4(p.bone.matrixWorld);
  // 손·칼을 바꾸거나 장면이 넘어가 붙잡고 있던 동작이 사라지면, 또는 너무 멀리 늘어나면 바로 끊어진다
  if(p.mode==='stick'&&(p.t>1.5||p.v.length()>1.25||(p.owner&&(G.revival||G.ended||!VM.st.acts.includes(p.owner)))))letGo(p);
  if(p.mode==='stick'){
   p.follow(p.tip);
   // 닿는 순간에는 반죽 속으로 푹 들어갔다가, 빠질 때 딸려 나온다
   if(p.t<p.hold){const u=smooth(p.t/p.hold);p.v.copy(p.into).multiplyScalar(p.press*u);}
   else{const u=smooth((p.t-p.hold)/.05);v1.subVectors(p.tip,p.c);v2.copy(p.into).multiplyScalar(p.press);p.v.lerpVectors(v2,v1,u);}
   p.max=Math.max(p.max,p.v.length());
  }else{
   const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;for(let i=0;i<n;i++){p.vel.addScaledVector(p.v,-p.k*h).multiplyScalar(Math.max(0,1-p.z*h));p.v.addScaledVector(p.vel,h);const y=p.v.dot(p.into);if(y>p.lim)p.v.addScaledVector(p.into,p.lim-y);}
   if(p.t>.9||(p.v.lengthSq()<4e-6&&p.vel.lengthSq()<4e-4)){p.on=false;PC[p.i].w=0;continue;}
  }
  const L=p.v.length();p.R=p.R0*(1-.12*sat(L/.9));p.s=1.7+3.1*sat(L/.8);
  PC[p.i].set(p.c.x,p.c.y,p.c.z,p.R);PV[p.i].set(p.v.x,p.v.y,p.v.z,p.s);
 }
 for(let i=0;i<2;i++){const w=waves[i];w.t+=dt;const a=w.t<.8&&w.bone&&w.bone.parent?w.a*Math.exp(-w.t*6):0;if(a>2e-4){v1.copy(w.l).applyMatrix4(w.bone.matrixWorld);WB[i].set(v1.x,v1.y,v1.z,a);}else WB[i].w=0;if(i)WT.y=w.t;else WT.x=w.t;}
}
/* 가는 떡 가닥: 살과 주먹 사이에 여러 가닥 걸려 있다가 하나씩 끊어져 살 쪽으로 돌아간다 */
const STR=(()=>{
 const N=16,n=9,m=6,vc=N*n*m,P=new Float32Array(vc*3),No=new Float32Array(vc*3),idx=[];
 for(let s=0;s<N;s++)for(let i=0;i<n-1;i++)for(let j=0;j<m;j++){const o=s*n*m,a=o+i*m+j,b=o+i*m+(j+1)%m,c=a+m,d=b+m;idx.push(a,b,c,b,d,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(No,3).setUsage(THREE.DynamicDrawUsage));g.setIndex(idx);
 const mesh=new THREE.Mesh(g,DM);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);
 const L=Array.from({length:N},(_,i)=>({i,on:false,t:0,p:null,la:V3(),off:V3(),r:.004,br:.7,cut:false,e:1,bone:null,A:V3(),B:V3(),B0:V3(),dirty:true}));
 let cur=0;const A=V3(),B=V3(),C=V3(),T=V3(),X=V3(),Y=V3(),p0=V3();
 // root: 붙은 자리 둘레 겉면 점 {bone,p(월드)}
 function add(p,root){const s=L[cur++%N];s.on=true;s.t=0;s.p=p;s.bone=root.bone;s.cut=false;s.e=1;s.r=rnd(.0028,.0062);s.br=rnd(.35,1.02);s.la.copy(root.p);root.bone.updateWorldMatrix(true,false);root.bone.worldToLocal(s.la);
  v1.subVectors(root.p,p.c);v1.addScaledVector(p.into,-v1.dot(p.into));const l=v1.length()||1;s.off.copy(v1).multiplyScalar(rnd(.02,.05)/l);return s;}
 function cut(s){if(s&&s.on&&!s.cut){s.cut=true;s.t=0;s.B0.copy(s.B);}}
 function update(dt){let live=false;
  for(const s of L){const o=s.i*n*m*3;
   if(!s.on){if(s.dirty){s.dirty=false;P.fill(0,o,o+n*m*3);g.attributes.position.needsUpdate=true;}continue;}
   live=true;s.dirty=true;s.t+=dt;const p=s.p;
   if(!s.bone||!s.bone.parent){s.on=false;continue;}
   v1.copy(s.la).applyMatrix4(s.bone.matrixWorld);fieldAt(v1,A);
   if(!s.cut){if(!p.on||p.mode!=='stick'||p.t<p.hold){if(!p.on||p.mode!=='stick')cut(s);s.B.copy(A);if(!s.cut){P.fill(0,o,o+n*m*3);continue;}}
    else{B.copy(p.tip).add(s.off);s.B.copy(B);if(p.v.length()>s.br&&s.br<1)cut(s);}}
   if(s.cut){s.e=Math.max(0,1-s.t/.16);if(s.e<=0){s.on=false;continue;}s.B.lerpVectors(A,s.B0,s.e*s.e);s.B.y-=.25*s.t*(1-s.e);}
   B.copy(s.B);const len=A.distanceTo(B);if(len<1e-4){P.fill(0,o,o+n*m*3);continue;}
   C.addVectors(A,B).multiplyScalar(.5);C.y-=Math.min(.09,len*.12);
   const thin=s.r*clamp(Math.sqrt(.16/Math.max(.05,len)),.45,1.3);
   for(let i=0;i<n;i++){const u=i/(n-1),w=1-u;p0.set(0,0,0).addScaledVector(A,w*w).addScaledVector(C,2*u*w).addScaledVector(B,u*u);T.set(0,0,0).addScaledVector(C,2*(w-u)).addScaledVector(A,-2*w).addScaledVector(B,2*u).normalize();
    X.set(0,0,1);if(Math.abs(T.z)>.9)X.set(0,1,0);X.addScaledVector(T,-X.dot(T)).normalize();Y.crossVectors(T,X);
    // 붙은 끝은 도톰, 가운데는 가늘게. 끊어진 끝에는 방울이 맺힌다
    let r=thin*(1+2.2*Math.pow(1-u,6)+(s.cut?1.6*Math.pow(u,14):2*Math.pow(u,6)));
    for(let j=0;j<m;j++){const a=j/m*TAU,c=Math.cos(a),z=Math.sin(a),k=o+(i*m+j)*3,nx=X.x*c+Y.x*z,ny=X.y*c+Y.y*z,nz=X.z*c+Y.z*z;P[k]=p0.x+nx*r;P[k+1]=p0.y+ny*r;P[k+2]=p0.z+nz*r;No[k]=nx;No[k+1]=ny;No[k+2]=nz;}}
   g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;
  }
  mesh.visible=live;
 }
 function clear(){for(const s of L)s.on=false;}
 return {add,cut,update,clear,mesh};
})();
// 주먹에 붙은 떡 끝(세상 쪽): 가까운 면을 자르는 거리도 이 덩이를 보고 맞춰진다
const tips=[0,1].map(()=>{const m=mk(sphereGeo(14),DM,scene,{cast:false,receive:false});m.visible=false;m.frustumCulled=false;return m;});

/* ---- 주먹에 점점 들러붙는 떡 ---- */
const GLOVE=(()=>{const out={};
 for(const k of ['R','L']){const h=VM.parts[k].fist;if(!h)continue;const g=new THREE.Group(),list=[];const s=k==='R'?-1:1;
  for(const [x,y,z,r] of [[-.033,.012,.034,.017],[-.011,.014,.036,.019],[.011,.013,.034,.017],[.03,.009,.03,.015],[-.02,-.006,.046,.016],[.006,-.01,.05,.018],[.024,-.004,.042,.013],[0,.024,.012,.016],[-.026,.02,.004,.012]]){
   const m=mk(sphereGeo(12),DM,g,{p:[x*s,y,z],s:[r*1.1,r*.62,r],cast:false,receive:false});m.userData.r=r;m.userData.keep=true;list.push(m);}
  g.visible=false;h.add(g);out[k]={g,list,a:0,goal:0};}
 return {add(k,v){const o=out[k];if(o)o.goal=Math.min(1,o.goal+v);},reset(){for(const k in out){out[k].a=out[k].goal=0;}},
  update(dt){for(const k in out){const o=out[k];if(Math.abs(o.a-o.goal)<.001&&(o.g.visible===(o.a>.01)))continue;o.a=damp(o.a,o.goal,10,dt);o.g.visible=o.a>.01;o.list.forEach((m,i)=>{const u=sat(o.a*o.list.length*.75-i*.6),r=m.userData.r*(.2+.8*u)*(u>0?1:0);m.scale.set(r*1.15+1e-5,r*.66+1e-5,r+1e-5);});}}};
})();

/* ===== 3. 콩고물 ===== */
const KO=(()=>{
 const N=380,geo=new THREE.TetrahedronGeometry(1,0),mat=STD('#ffffff',{roughness:1});
 const im=new THREE.InstancedMesh(geo,mat,N);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;im.castShadow=false;im.receiveShadow=true;im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3);scene.add(im);
 const L=[];for(let i=0;i<N;i++){const c=[cK1,cK2,cK3,cK1][i%4];im.setColorAt(i,c);L.push({on:false,p:V3(),v:V3(),s:.004,t:0,life:1,z:true});}
 const d=new THREE.Object3D(),Z=M4().makeScale(0,0,0);let cur=0;for(let i=0;i<N;i++)im.setMatrixAt(i,Z);
 function grains(p,dir,n,o={}){for(let i=0;i<n;i++){const g=L[cur++%N];g.on=true;g.t=0;g.life=rnd(1.2,2.4);g.s=rnd(.0028,.0062)*(o.size||1);g.p.copy(p).add(v4.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(o.r||.02));
  g.v.copy(dir).multiplyScalar(rnd(o.min||.5,o.max||1.8)).add(v4.set(rnd(-1,1),rnd(-.2,1),rnd(-1,1)).multiplyScalar(o.spread==null?.8:o.spread));}}
 // 뽀얀 먼지
 const cloud=canvasTex(128,128,g=>{for(let i=0;i<22;i++){const a=rnd(0,TAU),r=rnd(0,34),x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,q=rnd(14,28),gr=g.createRadialGradient(x,y,0,x,y,q);gr.addColorStop(0,'rgba(255,255,255,.17)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}});
 const puffs=[];for(let i=0;i<26;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloud,transparent:true,depthWrite:false,color:col('#ecd2a0')}));s.visible=false;s.renderOrder=12;scene.add(s);puffs.push({s,on:false,t:0,life:1,v:V3(),a:.6,z:.2,g:1});}
 let pc=0;
 function puff(p,v,size,o={}){const u=puffs[pc++%puffs.length];u.on=true;u.t=0;u.life=o.life||rnd(.55,.95);u.v.copy(v);u.a=o.a||.75;u.z=size;u.g=o.grow||1.5;u.s.position.copy(p);u.s.material.rotation=rnd(0,TAU);u.s.material.color.copy(o.white?col('#fff8ea'):col('#ecd2a0'));u.s.visible=true;return u;}
 function cloudAt(p,dir,n,size,o={}){for(let i=0;i<n;i++)puff(v3.copy(p).add(v4.set(rnd(-1,1),rnd(-.6,1),rnd(-1,1)).multiplyScalar(size*.3)),v4.copy(dir).multiplyScalar(rnd(.2,.7)).add(v2.set(rnd(-.25,.25),rnd(-.05,.3),rnd(-.2,.2))),size*rnd(.7,1.25),o);}
 // 바닥에 쌓인 고물: 알갱이 무늬 도장을 겹쳐 놓는다
 const stampTex=canvasTex(256,256,(g,w,h)=>{const im=g.createImageData(w,h),D=im.data,K=[[222,190,134],[208,172,112],[233,206,156],[194,156,98]],ph=[rnd(0,TAU),rnd(0,TAU),rnd(0,TAU)];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x-128,Y=y-128,a=Math.atan2(Y,X),R=104*(1+.09*Math.sin(a*3+ph[0])+.06*Math.sin(a*5+ph[1])+.05*Math.sin(a*9+ph[2])),r=Math.hypot(X,Y)/R,d=1-smooth((r-.3)/.85),k=(y*w+x)*4,q=Math.random(),c=K[(Math.random()*4)|0],s=.9+.14*Math.random()-.1*smooth((r-.4)/.5);
   D[k]=c[0]*s;D[k+1]=c[1]*s;D[k+2]=c[2]*s;D[k+3]=r>1.28?0:q<d*d*1.15?255*(.75+.25*d):q<d*1.1?90:0;}
  g.putImageData(im,0,0);});
 const FN=150,fm=new THREE.MeshStandardMaterial({map:stampTex,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
 const fl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),fm,FN);fl.frustumCulled=false;fl.receiveShadow=true;fl.castShadow=false;fl.count=0;fl.renderOrder=2;scene.add(fl);
 let fc=0,ft=0;const heap=new Map();
 function floor(x,z,r){if(Math.abs(x)>4||Math.abs(z)>4)return;const i=fc<FN?fc:fc%FN;fc++;d.position.set(x,.0052+(i%7)*.00022,z);d.rotation.set(0,rnd(0,TAU),0);d.scale.setScalar(r*2);d.updateMatrix();fl.setMatrixAt(i,d.matrix);fl.count=Math.min(FN,fc);fl.instanceMatrix.needsUpdate=true;
  const k=Math.round(x*5)+','+Math.round(z*5);heap.set(k,(heap.get(k)||0)+r);}
 const amount=(x,z)=>heap.get(Math.round(x*5)+','+Math.round(z*5))||0;
 let acc=0;
 function update(dt){
  let any=false;for(let i=0;i<N;i++){const g=L[i];if(!g.on){if(!g.z){g.z=true;im.setMatrixAt(i,Z);any=true;}continue;}any=true;g.z=false;g.t+=dt;g.v.y-=7.2*dt;g.v.multiplyScalar(Math.exp(-dt*1.1));g.p.addScaledVector(g.v,dt);
   if(g.p.y<.006||g.t>g.life){g.on=false;if(g.p.y<.02){acc+=1;if(acc>5){acc=0;floor(g.p.x,g.p.z,rnd(.035,.075));}}}
   d.position.copy(g.p);d.rotation.set(i+g.t*7,i*2.1,g.t*5);d.scale.setScalar(g.s);d.updateMatrix();im.setMatrixAt(i,d.matrix);}
  if(any)im.instanceMatrix.needsUpdate=true;im.visible=any;
  for(const u of puffs){if(!u.on)continue;u.t+=dt;const t=u.t/u.life;if(t>=1){u.on=false;u.s.visible=false;continue;}u.v.multiplyScalar(Math.exp(-dt*3.2));u.s.position.addScaledVector(u.v,dt);const s=u.z*(.55+u.g*easeOut(t)*.6);u.s.scale.set(s,s,1);u.s.material.opacity=u.a*(1-t)*(1-t)*Math.min(1,t*14);}
 }
 function clear(){for(const g of L)g.on=false;for(const u of puffs){u.on=false;u.s.visible=false;}fc=0;fl.count=0;heap.clear();}
 return {grains,puff,cloud:cloudAt,floor,amount,update,clear};
})();

/* ===== 4. 인절미 ===== */
const INJ=(()=>{
 const N=40,geo=(()=>{const g=new THREE.BoxGeometry(2,2,2,8,8,8),P=g.attributes.position,k=5;
  // 모서리가 둥글고 가운데가 살짝 부푼 네모 떡
  for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const n=Math.pow(Math.pow(Math.abs(x),k)+Math.pow(Math.abs(y),k)+Math.pow(Math.abs(z),k),1/k),w=1+.035*Math.sin(x*2.3+y*1.7)+.03*Math.sin(z*2.9-y*2.1);P.setXYZ(i,x/n*w,y/n*w*(y>0?1.04:.97),z/n*w);}
  g.computeVertexNormals();return g;})();
 const ko=new THREE.InstancedBufferAttribute(new Float32Array(N),1);ko.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('aKo',ko);
 const mat=STD('#ffffff',{roughness:.38});
 mat.onBeforeCompile=sh=>{sh.uniforms.uK1={value:cK1};sh.uniforms.uK2={value:cK2};sh.uniforms.uK3={value:cK3};
  sh.vertexShader='attribute float aKo;varying float vKo;varying vec3 vOP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKo=aKo;vOP=position+vec3(instanceMatrix[3].z,0.,0.)*0.;');
  sh.fragmentShader='varying float vKo;varying vec3 vOP;uniform vec3 uK1,uK2,uK3;float ttP=0.;\n'+NOISE+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float g=tn3(vOP*17.),h=tfb(vOP*2.7+vKo*3.);ttP=smoothstep(.72-vKo*.72,.92-vKo*.72,h*.7+g*.3);vec3 k=mix(uK2,uK1,smoothstep(.2,.55,g));k=mix(k,uK3,smoothstep(.6,.85,g));diffuseColor.rgb=mix(diffuseColor.rgb*(.95+.05*g),k,ttP);}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,1.,ttP);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.07*(1.-ttP);');};
 mat.customProgramCacheKey=()=>'tt-inj';
 const im=new THREE.InstancedMesh(geo,mat,N);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3).fill(1),3);im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;im.count=0;scene.add(im);
 const L=[],d=new THREE.Object3D(),ax=V3(),c=new THREE.Color();let cur=0;const Z=M4().makeScale(0,0,0);
 function spawn(p,q,s,v,o={}){let k;if(L.length<N){k={i:L.length,p:V3(),v:V3(),q:Q(),w:V3(),s:V3(),ko:0,sq:0,sv:0,t:0,hold:0,rest:false,hit:0,on:true};L.push(k);}else{k=L[cur++%N];}
  k.p.copy(p);k.q.copy(q);k.s.copy(s);k.v.copy(v);k.w.set(rnd(-5,5),rnd(-3,3),rnd(-6,6));k.ko=o.ko||0;k.sq=0;k.sv=0;k.t=0;k.hold=o.hold||0;k.rest=false;k.hit=0;k.on=true;k.lock=o.lock||null;k.last=!!o.last;
  im.setColorAt(k.i,c.copy(o.color||cDough));im.instanceColor.needsUpdate=true;im.count=L.length;return k;}
 const AX=[V3(1,0,0),V3(0,1,0),V3(0,0,1)];
 function step(k,h){
  k.v.y-=9.4*h;k.p.addScaledVector(k.v,h);const wl=k.w.length();if(wl>1e-4){q0.setFromAxisAngle(ax.copy(k.w).divideScalar(wl),wl*h);k.q.premultiply(q0).normalize();}
  // 바닥에 닿는 높이는 지금 기운 네모의 아래쪽 끝
  let e=0,best=0,bi=0,bs=1;for(let j=0;j<3;j++){v1.copy(AX[j]).applyQuaternion(k.q);const y=v1.y,s=j===0?k.s.x:j===1?k.s.y:k.s.z;e+=Math.abs(y)*s;if(Math.abs(y)>best){best=Math.abs(y);bi=j;bs=y<0?-1:1;}}
  e*=.94;
  if(k.p.y<e){k.p.y=e;const imp=-k.v.y;
   if(imp>.5){k.sv-=Math.min(9,imp*3.4);if(k.hit++<3){SND.tuk(clamp(imp/4,.25,1));KO.cloud(v2.set(k.p.x,.02,k.p.z),UP,k.hit<2?3:1,.16);KO.grains(v2,UP,k.hit<2?8:3,{min:.3,max:1.1,r:.06});if(k.hit<2)KO.floor(k.p.x,k.p.z,rnd(.16,.24));}k.ko=Math.min(1,k.ko+.34);}
   k.v.y=imp>.9?imp*.14:0;const f=Math.exp(-h*7);k.v.x*=f;k.v.z*=f;
   const sp=Math.hypot(k.v.x,k.v.z);k.ko=Math.min(1,k.ko+sp*h*2.2+h*.25);
   // 넙적한 면으로 털썩 눕는다
   v1.copy(AX[bi]).applyQuaternion(k.q).multiplyScalar(bs);v2.crossVectors(v1,UP);k.w.multiplyScalar(Math.exp(-h*9)).addScaledVector(v2,h*95);k.w.x+=k.v.z*h*22;k.w.z-=k.v.x*h*22;
   if(sp<.04&&k.w.lengthSq()<.02&&best>.9995&&k.v.y<.05){k.rest=true;k.v.set(0,0,0);k.w.set(0,0,0);}
  }
  // 옥좌와 천지신명 몸에는 파묻히지 않게
  if(Math.abs(k.p.x)<.95&&k.p.z<.12&&k.p.y<.5){k.p.z=.12;k.v.z=Math.abs(k.v.z)*.3;}
  const E=G.E,b=E&&E.bones.pelvis;if(b&&k.p.y<.45){b.getWorldPosition(v3);const x=k.p.x-v3.x,z=k.p.z-v3.z,r=Math.hypot(x,z),m=.27;if(r<m){const u=r>1e-3?1/r:0;k.p.x+=x*u*(m-r)*.3;k.p.z+=(u?z*u:1)*(m-r)*.3;}}
 }
 function update(dt){if(!L.length){im.visible=false;return;}im.visible=true;
  const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;
  for(const k of L){if(!k.on)continue;k.t+=dt;
   if(k.hold>0){k.hold-=dt;if(k.lock){k.lock(k);}if(k.hold<=0){k.lock=null;SND.tak(.9);KO.grains(k.p,k.v,4,{r:.05});}}
   else if(!k.rest)for(let i=0;i<n;i++)step(k,h);
   k.sv+=(-k.sq*620-k.sv*17)*dt;k.sq=clamp(k.sq+k.sv*dt,-.3,.22);}
  // 겹친 떡끼리 밀어낸다
  for(let a=0;a<L.length;a++){const A=L[a];if(!A.on||A.hold>0)continue;for(let b=a+1;b<L.length;b++){const B=L[b];if(!B.on||B.hold>0||(A.rest&&B.rest))continue;v1.subVectors(B.p,A.p);const r=(A.s.x+A.s.y+A.s.z+B.s.x+B.s.y+B.s.z)/6*1.86,d2=v1.lengthSq();if(d2>=r*r||d2<1e-8)continue;const l=Math.sqrt(d2),m=(r-l)*.5;v1.divideScalar(l);if(!A.rest)A.p.addScaledVector(v1,-m);else B.p.addScaledVector(v1,m);if(!B.rest)B.p.addScaledVector(v1,m);else A.p.addScaledVector(v1,-m);}}
  for(const k of L){if(!k.on){im.setMatrixAt(k.i,Z);continue;}
   // 눌렸다 튀는 모양은 위아래(세상) 방향으로
   d.position.copy(k.p);d.position.y+=k.sq*k.s.y*.5;d.quaternion.copy(k.q);d.scale.copy(k.s);d.updateMatrix();
   if(Math.abs(k.sq)>.003){const y=1+k.sq,x=1/Math.sqrt(y);m0.makeScale(x,y,x);m0.setPosition(k.p.x*(1-x),k.p.y*(1-y)+k.sq*0,k.p.z*(1-x));d.matrix.premultiply(m0);}
   im.setMatrixAt(k.i,d.matrix);ko.setX(k.i,k.ko);}
  im.instanceMatrix.needsUpdate=true;ko.needsUpdate=true;
 }
 // 잘린 팔다리 자리(마디 점들)를 따라 네모 떡으로 나눈다. land: 떨어질 바닥 자리
 function fromPath(P,r,push,color,ko=0){
  let len=0;const acc=[0];for(let i=1;i<P.length;i++){len+=P[i].distanceTo(P[i-1]);acc.push(len);}
  const at=(d,out)=>{for(let i=1;i<P.length;i++)if(acc[i]>=d||i===P.length-1){const u=clamp((d-acc[i-1])/Math.max(1e-6,acc[i]-acc[i-1]),0,1);return out.lerpVectors(P[i-1],P[i],u);}return out.copy(P[0]);};
  const n=Math.max(2,Math.round(len/(r*1.32))),step_=len/n;
  for(let i=0;i<n;i++){const c0=at((i+.5)*step_,V3()),a=at(i*step_,V3()),b=at((i+1)*step_,V3());const dir=b.clone().sub(a).normalize();
   // 칼이 지나간 면끼리 마주 보게 줄을 세운다
   const x=V3().crossVectors(UP,dir);if(x.lengthSq()<1e-4)x.set(1,0,0);x.normalize();const y=V3().crossVectors(dir,x).normalize();q1.setFromRotationMatrix(m0.makeBasis(x,y,dir));
   const s=V3(r*rnd(.9,1.02),r*rnd(.84,.95),step_*.5*.985),v=V3(0,rnd(.5,1.3),0),tm=(v.y+Math.sqrt(v.y*v.y+18.8*Math.max(.05,c0.y-r)))/9.4;
   v.x=(push.x+rnd(-.17,.17)-c0.x)/tm;v.z=(push.z+rnd(-.2,.24)-c0.z)/tm;
   spawn(c0,q1,s,v,{hold:.05+.055*(n-1-i),color,ko,last:i===0});}
  return n;
 }
 return {geo,spawn,fromPath,update,clear(){L.length=0;im.count=0;cur=0;},list:L,mesh:im};
})();

/* ===== 5. 콩 ===== */
const BEAN=(()=>{
 const N=190,geo=(()=>{const g=new THREE.SphereGeometry(1,16,12),P=g.attributes.position;for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const b=Math.exp(-(x*x)*5)*(z<0?-z:0);P.setXYZ(i,x*1.32,y*.92,z*.92+b*.34+x*x*-.12);}g.computeVertexNormals();return g;})();
 const mat=STD('#ffffff',{roughness:.2});
 // 콩 배꼽
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,SOFT);sh.vertexShader='varying vec3 vOP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
  sh.fragmentShader='varying vec3 vOP;\n'+NOISE+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float e=length(vec2(vOP.x*1.9,vOP.y*4.2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.62,.44),(1.-smoothstep(.62,.8,e))*step(vOP.z,-.2));diffuseColor.rgb*=.9+.2*tn3(vOP*5.);}');};
 mat.customProgramCacheKey=()=>'tt-bean';
 const im=new THREE.InstancedMesh(geo,mat,N);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3).fill(1),3);im.castShadow=false;im.receiveShadow=true;im.frustumCulled=false;im.count=0;scene.add(im);
 const COL=['#201c22','#201c22','#7c2a20','#201c22','#9a5a33','#a9c06a','#2a2230'].map(col),SZ=[.0155,.0165,.0185,.015,.017,.0135,.016];
 const L=[],Z=M4().makeScale(0,0,0),d=new THREE.Object3D();let cur=0,kind=0;
 function make(){let b;if(L.length<N){b={i:L.length,p:V3(),v:V3(),q:Q(),w:V3(),a:V3(),b:V3(),ln:V3(),lp:V3()};L.push(b);}else{let k=0;do{b=L[cur++%N];}while(b.mode==='fly'&&k++<8);}
  const k=(kind++*3+(Math.random()*3|0))%COL.length;im.setColorAt(b.i,COL[k]);im.instanceColor.needsUpdate=true;im.count=L.length;b.s=SZ[k]*rnd(.92,1.1);b.t=0;b.mode='';b.obj=null;b.f=null;b.age=0;b.cb=null;b.big=1;return b;}
 // 총 끝에서 맞을 자리까지 날아간다
 function shoot(from,to,dur,cb){const b=make();b.mode='fly';b.a.copy(from);b.b.copy(to);b.dur=dur;b.cb=cb;b.p.copy(from);b.q.set(rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();return b;}
 // 살에 박힌다: 살 메시는 가장 가까운 꼭짓점을, 다른 것은 그 자리를 따라간다
 function plant(b,obj,pW,nW,o={}){b.mode='stuck';b.obj=obj;b.t=0;obj.updateWorldMatrix(true,false);b.lp.copy(pW);obj.worldToLocal(b.lp);b.roll=rnd(0,TAU);b.big=o.big||1;b.deep=o.deep==null?.35:o.deep;
  const f=obj.userData.flesh;b.f=f||null;m0.copy(obj.matrixWorld).invert();b.ln.copy(nW).transformDirection(m0);if(f)b.vi=near(f,b.lp);b.g=f?f.g:null;b.nv=f?f.n:0;}
 function near(f,p){const P=f.pos;let m=1e9,j=0;for(let i=0;i<f.n;i++){const x=P[i*3]-p.x,y=P[i*3+1]-p.y,z=P[i*3+2]-p.z,e=x*x+y*y+z*z;if(e<m){m=e;j=i;}}return j;}
 function drop(b,v){b.mode='fall';b.t=0;b.v.copy(v);b.w.set(rnd(-16,16),rnd(-16,16),rnd(-16,16));b.obj=null;b.f=null;b.hit=0;}
 // 이 살(또는 그 아래)에 박힌 콩을 떨어뜨린다
 function dropFrom(set,push){for(const b of L)if(b.mode==='stuck'&&b.obj&&set.has(b.obj)){drop(b,v4.copy(push||UP).multiplyScalar(rnd(.4,1)).add(v3.set(rnd(-.6,.6),rnd(.3,1.4),rnd(0,.8))));}}
 let tock=0;
 function update(dt){tock-=dt;
  if(!L.length){im.visible=false;return;}im.visible=true;
  for(const b of L){let s=b.s*b.big;b.t+=dt;
   if(b.mode==='fly'){const u=sat(b.t/b.dur);b.p.lerpVectors(b.a,b.b,u);b.p.y+=Math.sin(u*PI)*.05;q0.setFromAxisAngle(v1.set(.6,.7,.3).normalize(),dt*30);b.q.premultiply(q0);if(u>=1){const cb=b.cb;b.cb=null;b.mode='wait';if(cb)cb(b);if(b.mode==='wait')b.mode='';}}
   if(b.mode==='stuck'){const o=b.obj;if(!o||!o.parent||o.userData.detached||!inScene(o)){drop(b,v4.set(rnd(-.5,.5),rnd(.2,1),rnd(0,.6)));}
    else{o.updateWorldMatrix(true,false);
     if(b.f){const f=b.f;if(f.g!==b.g||f.n<b.nv){if(f.n<b.nv||b.vi>=f.n)b.vi=near(f,b.lp);b.g=f.g;b.nv=f.n;}const k=b.vi*3;v1.set(f.pos[k],f.pos[k+1],f.pos[k+2]);b.lp.copy(v1);v2.set(f.nor[k],f.nor[k+1],f.nor[k+2]);}else{v1.copy(b.lp);v2.copy(b.ln);}
     v1.applyMatrix4(o.matrixWorld);v2.transformDirection(o.matrixWorld).normalize();fieldAt(v1,b.p);
     const pop=b.t<.16?1+.5*Math.sin(b.t/.16*PI)*(1-b.t/.16):1;b.p.addScaledVector(v2,s*(.62-b.deep)*pop);
     // 넓적한 면이 겉을 보게, 저마다 다른 쪽으로 돌려 눕힌다
     q0.setFromUnitVectors(v3.set(0,0,1),v2);q1.setFromAxisAngle(v3.set(0,0,1),b.roll);b.q.copy(q0).multiply(q1);}}
   else if(b.mode==='fall'){b.v.y-=9.8*dt;b.p.addScaledVector(b.v,dt);const l=b.w.length();if(l>.01){q0.setFromAxisAngle(v1.copy(b.w).divideScalar(l),l*dt);b.q.premultiply(q0);}
    if(b.p.y<s*.86){b.p.y=s*.86;const i=-b.v.y;if(i>.5&&b.hit++<3&&tock<=0){tock=.03;SND.tok(clamp(i/5,.15,.7));}b.v.y=i>.35?i*.36:0;const f=Math.exp(-dt*3.4);b.v.x*=f;b.v.z*=f;b.w.set(b.v.z/s,0,-b.v.x/s);if(!b.v.y&&b.v.lengthSq()<.002){b.mode='rest';b.v.set(0,0,0);}}
    if(b.p.z<-4||Math.abs(b.p.x)>5)b.mode='';}
   if(!b.mode){im.setMatrixAt(b.i,Z);continue;}
   d.position.copy(b.p);d.quaternion.copy(b.q);d.scale.setScalar(s);d.updateMatrix();im.setMatrixAt(b.i,d.matrix);
  }
  im.instanceMatrix.needsUpdate=true;
 }
 function inScene(o){let n=o;while(n.parent)n=n.parent;return n===scene;}
 return {shoot,plant,drop,dropFrom,make,update,clear(){L.length=0;im.count=0;cur=0;},list:L,geo,mat,COL};
})();

// 주먹에 맞아 튀는 작은 떡 부스러기는 살점 대신 하얀 조각으로
FX.add=(add=>function(tex,pos,o={}){if(tex==='bl'||tex==='mist')return null;if(tex==='star')o=Object.assign({},o,{size:(o.size||.12)*.62,color:'#fff3d8'});return add(tex,pos,o);})(FX.add);

/* ===== 7. 소리 ===== */
const SND=(()=>{
 const R=(a,b)=>a+Math.random()*(b-a),ok=()=>AUDIO.kit.ready();
 const T=()=>AUDIO.ctx.currentTime+.002;
 // 찰싹: 젖은 반죽을 손바닥으로 치는 소리(딱 붙는 짧은 파열음 + 낮은 퍽 + 쩍 떨어지는 끈적임)
 function slap(p=1,low=1){if(!ok())return;const {out,drive,osc,nz}=AUDIO.kit,t=T(),o=out(R(-.12,.12),.1),d=drive(o,2.1),j=R(.92,1.1);
  nz(d,t,{dur:.007,peak:1.1*p,f:2900*j,type:'highpass',q:.5,a:.0004});nz(d,t+.001,{dur:.055,peak:1.25*p,f:1500*j,f1:620,q:.75});nz(d,t+.004,{dur:.12,peak:.7*p,f:760*j,f1:260,type:'lowpass',q:1});osc(d,t,{f0:178*j*low,f1:58,dur:.13,peak:.95*p});}
 // 쩌어억: 붙은 반죽이 떨어지는 소리
 function peel(p=1,len=.26){if(!ok())return;const {out,nz}=AUDIO.kit,t=T(),o=out(R(-.12,.12),.08);let a=0;while(a<len){nz(o,t+a,{dur:R(.012,.03),peak:R(.14,.34)*p*(1-a/len*.5),f:R(520,900)*(1+a/len*1.1),q:4.5});a+=R(.012,.026);}nz(o,t,{dur:len,peak:.16*p,a:len*.4,f:480,f1:1400,q:2.4,curve:'lin'});}
 // 탱: 늘어났던 떡이 돌아와 붙는 소리
 function snap(p=1){if(!ok())return;const {out,drive,osc,nz}=AUDIO.kit,t=T(),o=out(R(-.1,.1),.12),d=drive(o,1.7),j=R(.93,1.08);osc(d,t,{type:'triangle',f0:620*j,f1:150,dur:.09,peak:.5*p});osc(d,t+.03,{f0:170*j,f1:92,dur:.16,peak:.75*p});nz(d,t+.03,{dur:.05,peak:.75*p,f:1100*j,f1:420,q:.9});
  for(let i=0;i<4;i++)osc(o,t+.075+i*.062,{f0:(150-i*13)*j,f1:(112-i*9)*j,dur:.055,peak:.26*p*Math.pow(.66,i)});}
 // 도마에 칼 닿는 소리 탁 / 떡 덩이가 떨어지는 툭
 function tak(p=1){if(!ok())return;const {out,osc,nz}=AUDIO.kit,t=T(),o=out(R(-.15,.15),.1),j=R(.92,1.1);nz(o,t,{dur:.006,peak:.9*p,f:3300*j,type:'highpass',q:.5,a:.0004});osc(o,t,{type:'triangle',f0:520*j,f1:300,dur:.045,peak:.7*p});osc(o,t,{f0:210*j,f1:130,dur:.06,peak:.6*p});nz(o,t+.012,{dur:.05,peak:.26*p,f:900,f1:500,q:2.2});}
 let tukT=0;
 function tuk(p=1){if(!ok())return;const t=T();if(t<tukT)return;tukT=t+.028;const {out,osc,nz}=AUDIO.kit,o=out(R(-.35,.35),.12),j=R(.85,1.15);osc(o,t,{f0:150*j,f1:62,dur:.1,peak:.8*p});nz(o,t,{dur:.05,peak:.5*p,f:620*j,f1:260,type:'lowpass',q:.8});nz(o,t+.004,{dur:.03,peak:.22*p,f:1500,q:1});}
 // 콩: 총에서 퐁, 박힐 때 톡
 function pong(){if(!ok())return;const {out,osc,nz}=AUDIO.kit,t=T(),o=out(.12,.07),j=R(.94,1.08);osc(o,t,{f0:260*j,f1:940*j,dur:.06,peak:.85});osc(o,t+.004,{f0:120,f1:70,dur:.06,peak:.5});nz(o,t,{dur:.03,peak:.55,f:1000,q:.9});nz(o,t+.03,{dur:.05,peak:.12,f:2600,q:1.4});}
 function tok(p=1){if(!ok())return;const {out,osc,nz}=AUDIO.kit,t=T(),o=out(R(-.3,.3),.08),j=R(.9,1.2);osc(o,t,{type:'triangle',f0:1250*j,f1:760*j,dur:.028,peak:.6*p});nz(o,t,{dur:.006,peak:.5*p,f:3200*j,q:1});}
 function plok(p=1){if(!ok())return;const {out,drive,osc,nz}=AUDIO.kit,t=T(),o=out(R(-.15,.15),.09),d=drive(o,1.6),j=R(.92,1.12);osc(d,t,{type:'triangle',f0:820*j,f1:240,dur:.045,peak:.8*p});osc(d,t,{f0:190*j,f1:90,dur:.07,peak:.7*p});nz(d,t+.002,{dur:.03,peak:.6*p,f:1300*j,f1:600,q:1.2});}
 // 칼이 떡을 가르는 소리: 스윽 + 쩍
 function cut(p=1){if(!ok())return;const {out,nz,osc}=AUDIO.kit,t=T(),o=out(R(-.15,.15),.08);nz(o,t,{dur:.075,peak:.42*p,f:1500,f1:3200,q:1.2,a:.006});nz(o,t+.02,{dur:.06,peak:.5*p,f:900,f1:430,q:2.4});osc(o,t+.01,{f0:170,f1:90,dur:.06,peak:.4*p});}
 // 가래떡이 밀려 나오는 소리
 function squeeze(p=1,len=.32){if(!ok())return;const {out,nz,osc}=AUDIO.kit,t=T(),o=out(R(-.2,.2),.1);osc(o,t,{type:'triangle',f0:120*R(.9,1.1),f1:310,dur:len,peak:.3*p,a:len*.5,curve:'lin'});nz(o,t,{dur:len,peak:.34*p,a:len*.35,f:420,f1:900,q:3.2,curve:'lin'});for(let i=0;i<5;i++)nz(o,t+i*len/5+R(0,.02),{dur:.03,peak:.24*p,f:R(500,1100),q:4});}
 function pop(p=1){if(!ok())return;const {out,osc,nz}=AUDIO.kit,t=T(),o=out(R(-.2,.2),.1);osc(o,t,{f0:360,f1:1150,dur:.05,peak:.55*p});nz(o,t,{dur:.012,peak:.3*p,f:2400,q:1});}
 // 고물에 사레들린 푸흡
 function poof(p=1){if(!ok())return;const {out,nz}=AUDIO.kit,t=T(),o=out(R(-.1,.1),.16);nz(o,t,{dur:.24,peak:.5*p,a:.012,f:1900,f1:700,q:.7});nz(o,t,{dur:.16,peak:.4*p,a:.006,f:500,f1:240,type:'lowpass',q:.8});}
 // 쩝쩝: 입안에서 떡 씹는 소리
 function munch(p=1){if(!ok())return;const {out,nz,osc}=AUDIO.kit,t=T(),o=out(R(-.4,.4),.1);for(let i=0;i<3;i++){const a=t+i*R(.15,.19);nz(o,a,{dur:.045,peak:.3*p,f:R(700,1100),f1:420,q:3});osc(o,a,{f0:210,f1:120,dur:.05,peak:.2*p});nz(o,a+.06,{dur:.02,peak:.16*p,f:1900,q:2.5});}}
 // 랩 좌르륵 / 딱지 붙이는 소리
 function film(p=1){if(!ok())return;const {out,nz}=AUDIO.kit,t=T(),o=out(R(-.1,.1),.12);nz(o,t,{dur:.3,peak:.4*p,a:.03,f:2600,f1:5200,q:.7});for(let i=0;i<16;i++)nz(o,t+i*.017+R(0,.008),{dur:.014,peak:R(.2,.5)*p,f:R(3000,7000),type:'highpass',q:.6});}
 function tag(p=1){if(!ok())return;const {out,nz,osc}=AUDIO.kit,t=T(),o=out(R(-.2,.2),.1);nz(o,t,{dur:.012,peak:.8*p,f:2400,q:.8});osc(o,t,{f0:260,f1:140,dur:.05,peak:.5*p});nz(o,t+.012,{dur:.05,peak:.2*p,f:5200,q:1});}
 function crinkle(p=1,n=6,span=.3){if(!ok())return;const {out,nz}=AUDIO.kit,t=T(),o=out(R(-.3,.3),.14);for(let i=0;i<n*2;i++)nz(o,t+R(0,span),{dur:R(.008,.03),peak:R(.1,.32)*p,f:R(2200,6500),q:1.4});}
 // 떡집 안쪽에서 들려오는 떡방아(쿵, 떡)와 시루에서 김 빠지는 소리
 let pound=1.4,steam=6;
 function room(wanted,occupied,dt=0){if(!wanted||!ok())return;pound-=dt;steam-=dt;const {out,nz,osc}=AUDIO.kit;
  if(pound<=0){pound=2.4;const t=T(),o=out(.4,.6);osc(o,t,{f0:96,f1:46,dur:.22,peak:.085,a:.004});nz(o,t,{dur:.06,peak:.034,f:320,q:.8,type:'lowpass'});const u=t+.66;osc(o,u,{f0:176,f1:118,dur:.07,peak:.045,a:.003});nz(o,u,{dur:.06,peak:.04,f:780,f1:420,q:1.1});}
  if(steam<=0){steam=R(10,17);nz(out(-.5,.6),T()+.2,{dur:1.5,peak:.02,a:.3,f:3400,f1:2300,q:.6});}}
 return {slap,peel,snap,tak,tuk,pong,tok,plok,cut,squeeze,pop,poof,munch,film,tag,crinkle,room};
})();

/* ===== 6. 맞았을 때 ===== */
const ORIG={};for(const k of ['neckKnife','detachLimb','vomitCoins','applyPose','openCutCap','haloUpdate'])ORIG[k]=Emperor.prototype[k];
const jobs=[],later=(t,fn)=>jobs.push({t:G.time+t,fn});
const boneOf=(E,info)=>{const s=info.obj&&info.obj.userData.seg;return (s&&E.bones[s])||E.bones.chest;};
// 주먹: 붙잡고 있는 팔(act)마다 살 한 자리
const acts=new Map();
function fistTip(side,z0,D0,out){const H=VM.parts.H[side];v3.set(0,.002,.046).multiplyScalar(H.scale||1).applyQuaternion(H.q).add(H.p);return toWorld(v3,z0,D0,out);}
function onFist(a,r,info){
 const E=G.E;if(!E||!info)return;const part=info.part,bone=boneOf(E,info),D0=viewDepth(info.point),H=VM.parts.H[a.side];
 v3.set(0,.002,.046).multiplyScalar(H.scale||1).applyQuaternion(a.Q1).add(a.target);const z0=-v3.z;
 const head=HEADS.test(part),belly=part==='belly',limb=/^(arm|hand|thigh|shin|foot)/.test(part);
 const heavy=a.kind!=='jab',R=belly?.21:head?.128:limb?.085:.17,press=(belly?.15:head?.07:limb?.03:.07)*(heavy?1.3:1);
 const p=stick(bone,info.point,R,out=>fistTip(a.side,z0,D0,out),{press,into:info.dir,hold:.055,owner:a,k:belly?760:1250,z:belly?13:14,lim:belly?.06:head?.035:.025,roots:rootsAt(a.sx,a.sy,D0,R*.5,limb?3:5)});
 a.tt=p;a.ease=u=>back(a,u);a.dur=a.dur.slice();a.dur[2]=.06;a.dur[3]=heavy?.7:.6;a.total=a.dur.reduce((x,y)=>x+y,0);acts.set(a.side,a);
 GLOVE.add(a.side,.085);SND.peel(.8,.34);
}
// 화면에서 이 자리 둘레의 겉면 점 몇 개(가닥이 걸릴 자리)
function rootsAt(x,y,D,r,n){const E=G.E,out=[],list=pickList(),px=r/(TAN()*D)*innerHeight/2;if(!list)return out;
 for(let i=0;i<n;i++){const a=(i+rnd(-.3,.3))/n*TAU,q=px*rnd(.55,1.15),h=pickAt(x+Math.cos(a)*q,y+Math.sin(a)*q,list);if(!h||!h.obj.userData.flesh)continue;const b=E.bones[h.obj.userData.seg];if(b)out.push({bone:b,p:h.point});}return out;}
// 칼: 찔렀다 뽑으면 칼끝에 떡이 딸려 나온다
function knifeTip(z0,D0,out){const H=VM.parts.H.R;v3.set(0,0,(VM.parts.KREACH-.045)*H.scale).applyQuaternion(H.q).add(H.p);return toWorld(v3,z0,D0,out);}
function onStab(a,info){
 const E=G.E,bone=boneOf(E,info),D0=viewDepth(info.point),head=HEADS.test(info.part);
 const p=stick(bone,info.point,head?.085:info.part==='belly'?.12:.095,out=>knifeTip(-a.target.z,D0,out),{press:.03,into:info.dir,hold:.07,owner:a,k:1300,z:14,lim:.02,roots:rootsAt(a.sx,a.sy,D0,.04,4)});
 a.tt=p;a.ease=u=>back(a,u);a.slip=u=>sat(u/.2);a.dur=a.dur.slice();a.dur[2]=.15;a.dur[3]=.72;a.total=a.dur.reduce((x,y)=>x+y,0);
}
const UB=.64;
function back(a,u){
 if(!a.tt)return easeOut3(u);
 const top=a.tool==='knife'?.94:.7;
 if(u<UB){const s=u/UB;return top*(1-Math.pow(1-s,2.1))+.006*Math.sin(s*60)*s;}
 if(a.tt.owner===a&&a.tt.mode==='stick')letGo(a.tt);
 return top+(1-top)*backOut((u-UB)/(1-UB),1.2);
}
{const attack=VM.attack;VM.attack=function(kind,x,y,info){
  // 붙어 있던 손을 다시 쓰면 그 자리에서 떼고 나간다
  if(VM.st.tool==='hand'){const side=VM.st.nextHand,o=acts.get(side);if(o&&o.tt&&VM.st.acts.includes(o)&&o.t>o.contact+.045){if(o.tt.owner===o)letGo(o.tt);VM.st.acts.splice(VM.st.acts.indexOf(o),1);acts.delete(side);}}
  return attack.call(VM,kind,x,y,info);};
 const oc=VM.st.onContact;
 VM.st.onContact=a=>{const take=Emperor.prototype.takeHit;const E=G.E;let grabbed=null;
  if(E){const own=E.takeHit;E.takeHit=function(h){grabbed=h;return take.call(this,h);};try{a._r=oc(a);}finally{delete E.takeHit;}}else a._r=oc(a);
  const r=a._r;delete a._r;
  if(r&&r.hit&&!r.blocked&&!r.hard&&grabbed){const info={part:grabbed.part,obj:grabbed.obj,point:grabbed.point.clone(),dir:grabbed.dir.clone(),normal:grabbed.normal};if(a.tool==='hand')onFist(a,r,info);else if(a.tool==='knife')onStab(a,info);}
  return r;};
}
// 콩총: 대나무 대롱에 나무 손잡이, 위에 콩을 수북이 담은 됫박
const GUN=(()=>{
 const g=VM.parts.gun,M=VM.parts.M;M.brass.visible=false;
 for(const c of [...g.children])if(c!==g.userData.flash){c.visible=false;c.userData.off=true;}
 if(g.userData.light&&g.userData.light.parent)g.remove(g.userData.light);g.userData.light={intensity:0};
 for(const c of g.userData.flash.children)c.visible=false;
 const bam=canvasTex(128,256,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,0);q.addColorStop(0,'#8a9a3c');q.addColorStop(.3,'#c6cf6d');q.addColorStop(.55,'#b3bf55');q.addColorStop(1,'#7f8f36');c.fillStyle=q;c.fillRect(0,0,w,h);for(let i=0;i<60;i++){c.fillStyle=`rgba(${i%2?'70,84,24':'226,232,160'},${rnd(.05,.16)})`;c.fillRect(rnd(0,w),0,rnd(1,3),h);}});
 const wood=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#b87f45';c.fillRect(0,0,w,h);for(let i=0;i<46;i++){const y=rnd(0,h);c.strokeStyle=`rgba(${i%3?'92,54,22':'222,170,110'},${rnd(.12,.34)})`;c.lineWidth=rnd(1,3);c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+rnd(-7,7),w*.7,y+rnd(-7,7),w,y+rnd(-4,4));c.stroke();}});
 const BA=STD('#ffffff',{map:bam,roughness:.42}),NO=STD('#8f9c44',{roughness:.5}),WO=STD('#ffffff',{map:wood,roughness:.62}),IN=STD('#3a2a18',{roughness:.9}),RO=STD('#c9a25c',{roughness:.8});
 const t=new THREE.Group();g.add(t);const o={cast:false,receive:false};
 // 대롱(앞은 속이 비어 있다)과 마디
 mk(cylGeo(.0165,.0172,.25,20,true),BA,t,{p:[0,.047,.03],r:[PI/2,0,0],...o});mk(cylGeo(.0125,.0125,.03,18,true),(()=>{const m=IN.clone();m.side=THREE.BackSide;return m;})(),t,{p:[0,.047,.142],r:[PI/2,0,0],...o});
 mk(new THREE.RingGeometry(.0122,.0166,24),STD('#e6dfa0',{roughness:.6}),t,{p:[0,.047,.1552],...o});mk(new THREE.CircleGeometry(.0125,20),IN,t,{p:[0,.047,.128],...o});
 for(const z of [-.085,-.01,.075])mk(new THREE.TorusGeometry(.0172,.0028,8,24),NO,t,{p:[0,.047,z],...o});
 mk(sphereGeo(16),NO,t,{p:[0,.047,-.095],s:[.0168,.0168,.007],...o});
 // 손잡이와 방아쇠
 mk(new THREE.BoxGeometry(.021,.092,.036),WO,t,{p:[0,-.024,-.05],r:[.26,0,0],...o});mk(new THREE.BoxGeometry(.023,.016,.12),WO,t,{p:[0,.022,-.012],...o});
 mk(new THREE.TorusGeometry(.0165,.0026,8,20,PI),WO,t,{p:[0,.006,.012],r:[0,PI/2,PI],...o});mk(new THREE.BoxGeometry(.004,.016,.004),NO,t,{p:[0,.004,.014],r:[-.25,0,0],...o});
 for(const z of [-.032,.026])mk(new THREE.TorusGeometry(.0262,.0024,6,20),RO,t,{p:[0,.036,z],s:[.82,1.05,1],...o});
 // 됫박
 const box=grp(t,[0,.0645,-.02]);box.scale.setScalar(.8);const W=.074,H=.036,T=.0055;for(const [w,h,d,x,y,z] of [[W,T,W,0,0,0],[W,H,T,0,H/2,W/2],[W,H,T,0,H/2,-W/2],[T,H,W,W/2,H/2,0],[T,H,W,-W/2,H/2,0]])mk(new THREE.BoxGeometry(w,h,d),WO,box,{p:[x,y,z],...o});
 mk(new THREE.BoxGeometry(W-.006,.004,W-.006),IN,box,{p:[0,H*.55,0],...o});
 const bm=new THREE.InstancedMesh(BEAN.geo,STD('#ffffff',{roughness:.22}),64);bm.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(64*3),3);bm.frustumCulled=false;box.add(bm);
 const d=new THREE.Object3D(),B=[];for(let i=0;i<64;i++){const r=Math.sqrt((i+.5)/64)*.94,a=i*2.399,x=clamp(Math.cos(a)*r*1.12,-.96,.96)*.031,z=clamp(Math.sin(a)*r*1.12,-.96,.96)*.031,y=H*.62+(1-r*r)*.017+rnd(-.0015,.0015);B.push({x,y,z,a:rnd(0,TAU),b:rnd(-.6,.6),s:rnd(.0052,.0064),j:0,v:0});bm.setColorAt(i,BEAN.COL[(i*5)%7]);}
 let kick=0,shake=0;
 function lay(){for(let i=0;i<64;i++){const b=B[i];d.position.set(b.x,b.y+Math.max(0,b.j),b.z);d.rotation.set(b.b+b.j*60,b.a,b.b*.7);d.scale.setScalar(b.s);d.updateMatrix();bm.setMatrixAt(i,d.matrix);}bm.instanceMatrix.needsUpdate=true;}lay();
 const air=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(64,64,c=>{const q=c.createRadialGradient(32,32,4,32,32,31);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.6,'rgba(255,255,255,.75)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,64,64);}),transparent:true,depthWrite:false,opacity:0}));air.position.set(0,.047,.165);t.add(air);
 function fire(){kick=1;for(const b of B)if(Math.random()<.75)b.v=rnd(.12,.42);}
 function update(dt){if(!g.visible||(kick<=0&&!B.some(b=>b.j>0||b.v>0)))return;kick=Math.max(0,kick-dt*7);for(const b of B)if(b.j>0||b.v>0){b.v-=3.4*dt;b.j+=b.v*dt;if(b.j<=0){b.j=0;b.v=b.v<-.12?-b.v*.35:0;}}lay();
  air.material.opacity=kick*.8;const s=.03+.05*(1-kick);air.scale.set(s,s,1);air.visible=kick>.01;}
 const muzzle=new THREE.Vector3(0,.047,.158);
 return {fire,update,muzzle,node:g,toy:t};
})();
VM.fire=(fire=>function(x,y,info){const ok=fire.call(VM,x,y,info);return ok;})(VM.fire);
VM.st.onFire=(sx,sy)=>{
 if(G.inputLocked)return;GUN.fire();camHit({shake:.004});
 if(G.mode!=='fight'||!G.E)return;
 GUN.node.updateWorldMatrix(true,false);const m=v0.copy(GUN.muzzle).applyMatrix4(GUN.node.matrixWorld);
 const hits=pickAll(sx,sy),h=hits[0];
 if(!h){const far=V3(sx/innerWidth*2-1,1-sy/innerHeight*2,.5).unproject(camera).sub(camera.position).normalize(),to=camera.position.clone().addScaledVector(far,6.5);const from=toWorld(m,.42,1.1,V3());BEAN.shoot(from,to,.2,b=>BEAN.drop(b,far.multiplyScalar(-1.2).add(V3(rnd(-1,1),rnd(.5,1.6),0))));return;}
 const from=toWorld(m,.42,1.1,V3()),o=h.obj;o.updateWorldMatrix(true,false);const lp=o.worldToLocal(h.point.clone()),dur=clamp(from.distanceTo(h.point)/26,.05,.11),ln=h.normal.clone().transformDirection(m0.copy(o.matrixWorld).invert());
 BEAN.shoot(from,h.point,dur,b=>{
  // 날아가는 사이 몸이 움직였으면 같은 살 자리로
  if(G.inputLocked||!o.parent||o.userData.detached){BEAN.drop(b,V3(rnd(-.6,.6),rnd(.4,1.2),rnd(.2,.8)));return;}
  o.updateWorldMatrix(true,false);h.point.copy(lp).applyMatrix4(o.matrixWorld);h.normal.copy(ln).transformDirection(o.matrixWorld);
  const r=resolveHit('gun','shot',h,'R');
  if(r.blocked||r.hard||/^(crown|tablet|halo)$/.test(h.part)){SND.tok(1);BEAN.drop(b,h.normal.clone().multiplyScalar(rnd(1,1.8)).add(V3(rnd(-.7,.7),rnd(.4,1.4),0)));return;}
  SND.plok(1);plantBean(b,h);
 });
};
function plantBean(b,h){
 const E=G.E,i=h.part==='eyeL'?0:h.part==='eyeR'?1:-1;
 // 눈에 맞으면 눈동자 자리에 콩이 들어앉는다
 if(i>=0&&E.eyes[i]&&!E.eyes[i].ttBean){const e=E.eyes[i];e.ttBean=b;e.eg.updateWorldMatrix(true,false);const p=e.eg.localToWorld(V3(0,0,e.r*1.0)),n=V3(0,0,1).transformDirection(e.eg.matrixWorld);BEAN.plant(b,e.eg,p,n,{big:1.55,deep:.3});return;}
 BEAN.plant(b,h.obj,h.point,h.normal);
}
Object.assign(Emperor.prototype,{
 // 사람 몸이 망가지는 연출은 전부 끈다
 headChunks(){},bluntHead(){},gunHead(){},progressHeadGun(){return false;},ejectEye(){return false;},ejectRepEye(){return false;},knockTooth(){},peelSkin(){},throwSkinFlakes(){},unmaskHead(){return false;},screenSplat(){},_gunLine(){},
 bluntHit(part,seg,pt,n,dir,tool,kind,P,h){
  const heavy=kind==='hook'||kind==='upper',face=HEADS.test(part);this.hitCount=(this.hitCount||0)+1;
  if(face&&part!=='crown'&&part!=='beard')this.faceHits++;
  if((part==='crown'||HEAD_FLESH.test(part))&&this.crownOn!==false){this.crownTilt=(this.crownTilt||0)+(part==='crown'?.45:.15)*P*(kind==='upper'?1.6:1);if(this.crownTilt>1.15||(heavy&&part==='crown'&&Math.random()<.5))this.knockCrown(dir);else AUDIO.crown(.5);}
  const bone=this.bones[seg]||this.bones.chest;wave(bone,pt,(part==='belly'?.02:.011)*Math.min(1.6,P));
  if(/^(arm|hand)/.test(part)&&Math.random()<(heavy?.5:.2))this.doAct('shake',{side:part.endsWith('L')?'L':'R',dur:.9,prio:1});
 },
 makeWound(seg,pt,n,dir,tool,kind,h){
  if(tool==='gun'){wave(this.bones[seg]||this.bones.chest,pt,.006);return;}
  if(kind==='stab'){KO.cloud(pt,n,2,.09);KO.grains(pt,n,5,{r:.015});return;}
  KO.grains(pt,n,4,{r:.02,max:1.2});
  const limb=this.limbOf(h.part);
  if(limb){const P=h.slashPath&&h.slashPath.length>=2?h.slashPath:null,a=P?P[0].point:h.slashFrom||pt,b=P?P[P.length-1].point:pt,len=a.distanceTo(b);this.progressLimbCut(seg,h.part,pt,n,this.angleOnSurface(a,b,n),h.strokeId,len,dir,false,len*.47);return;}
  if(h.slashFrom&&h.part==='belly'&&(h.obj===this.belly||h.obj===this.tie)&&seg==='spine')this.progressAbdomenCut(h.slashFrom,pt,n,this.angleOnSurface(h.slashFrom,pt,n),h.strokeId,h.slashFrom.distanceTo(pt));
 },
 // 팔다리: 한 번 그으면 그 자리가, 두 번 그으면 통째로 떡이 되고, 세 번째에 인절미로 썰린다
 progressLimbCut(seg,part,pW,nW,angle,strokeId,len,dir){
  const key=this.limbOf(part);if(!key)return 0;const C=this.limbCut[key],bone=this.bones[seg];if(!C||!bone||bone.userData.detached)return 0;
  const sid=strokeId==null?'limb-'+(++this.cutStrokeFallback):strokeId,j=this.cutJointAt(seg,pW);if(!j)return 0;
  if(C.last===sid)return C.hits;C.last=sid;C.hits++;const side=key.slice(-1),i=side==='L'?0:1,arm=key[0]==='a';
  if(bone.userData.lizard||C.hits>=3){if(this.detachLimb(j,nW,dir))return 99;}
  doughLimb(this,key,pW,C.hits===1?.14:.9);KO.cloud(pW,nW,2,.1);
  if(C.hits===2){if(arm){this.armLimp[i]=1;if(this.act&&(this.act.side===side||this.act.both))this.endAct();this.releaseIK(side,8);this.sp[side].kick(-6,0,(i?1:-1)*5);}else{this.legLimp[i]=1;this.limp[i]=1;this.sp[side+'k'].kick(10);this.sp.drop.kick(-1.8);}}
  this.doFlinch('shock',1);return C.hits;
 },
 // 목: 두 번까지는 머리가 기우뚱, 세 번째에 머리가 떡처럼 주르륵 늘어졌다가 탱 하고 돌아온다
 neckKnife(h,kind,pt,n,dir){if(kind!=='slash'||!h.slashFrom)return;ORIG.neckKnife.call(this,h,kind,pt,n,dir);},
 knifeHead(region,h,kind,pt,n,dir){if(region==='beard'||this.inThroat(this.headLocal(pt)))this.neckKnife(h,kind,pt,n,dir);},
 neckStage(k,pt,n,dir,side){
  const neck=this.bones.neck;KO.cloud(pt,n,2,.1);this.bigEvent=true;paintNeck(this,k);
  if(k<3){this.loll.sp.t=k===1?-.14:-.24;this.loll.sr.t=side*(k===1?.13:.24);this.loll.sr.kick(side*4);this.doFlinch('shock',1);this.setEmotion('scared');this.shockT=1.6;this.voiceCool=0;AUDIO.voice('gasp',1);this.voiceCool=G.time+.5;return;}
  dropHead(this);
 },
 severHead(){return false;},capNeck(){},
 applyDeform(part,seg,pt,n,dir,tool,kind,h){
  if(!this.fleshList||!PREF.deform)return;
  let target=h.obj&&h.obj.userData.flesh;
  if(!target&&HEAD_FLESH.test(part)){let lower=false;for(let o=h.obj;o&&this.jaw;o=o.parent)if(o===this.jaw){lower=true;break;}const s=lower?this.chin:this.skull;target=s&&s.userData.flesh;}
  const only=target&&target.mesh.parent&&!target.mesh.userData.detached?[target]:[];
  if(target&&this.skull&&this.chin){if(target.mesh===this.skull)only.push(this.chin.userData.flesh);else if(target.mesh===this.chin)only.push(this.skull.userData.flesh);}
  const into=dir.clone().normalize(),head=HEAD_FLESH.test(part),limb=/^(arm|hand|thigh|shin|wrist|ankle)/.test(part);
  if(tool==='hand'){const heavy=kind!=='jab';
   const R=part==='belly'?.14:part==='chest'?.12:head?.078:.07,d=part==='belly'?(heavy?.02:.013):part==='chest'?.012:head?(heavy?.03:.021):.014;
   this.deform('dent',pt,into,R,d,{bruise:heavy?1.1:.85,rim:head?.42:.7,only});
  }else if(tool==='knife'){
   if(kind==='slash'&&h.slashPath&&h.slashPath.length>=2&&this.limbOf(part))this.limbGroove(h.slashPath,into);
   else if(kind==='slash'&&h.slashFrom)this.deform('groove',pt,into,head?.0085:.0085,.015,{bW:h.slashFrom,only});
   else this.deform('dent',pt,into,.05,.012,{bruise:1,rim:.3,only});
  }else if(tool==='gun')this.deform('dent',pt,into,head?.05:limb?.045:.06,.012,{bruise:.8,rim:.3,only});
 },
});
/* ---- 팔다리가 떡이 되고, 썰리고, 가래떡으로 다시 나온다 ---- */
const doughs=[];
// 이 자리에서부터 r 만큼 떡으로 물든다(한꺼번에가 아니라 번져 나가게)
function doughLimb(E,key,pW,r){for(const m of E.limbMeshes(key)){const g=m.geometry;if(!g.attributes.aDmg)continue;if(Object.values(GEO).includes(g)){m.geometry=g.clone();m.geometry.userData={};}
  m.updateWorldMatrix(true,false);doughs.push({m,c:m.worldToLocal(pW.clone()),r,t:0});}}
function updateDough(dt){for(let q=doughs.length-1;q>=0;q--){const o=doughs[q];o.t+=dt;const u=sat(o.t/.3),R=o.r*u,g=o.m.geometry,D=g.attributes.aDmg,P=g.attributes.position;if(!o.m.parent||!D){doughs.splice(q,1);continue;}
  const a=D.array,b=P.array;for(let i=0,n=D.count;i<n;i++){const x=b[i*3]-o.c.x,y=b[i*3+1]-o.c.y,z=b[i*3+2]-o.c.z,e=R-Math.sqrt(x*x+y*y+z*z);if(e>0){const w=Math.min(1,e*22+.25);if(a[i*4]<w)a[i*4]=w;}}D.needsUpdate=true;if(u>=1)doughs.splice(q,1);}}
function paintNeck(E,k){const m=E.neckMesh,f=m&&m.userData.flesh;if(f){for(let i=0;i<f.n;i++)f.dmg[i*4]=Math.max(f.dmg[i*4],k*.4);f.g.attributes.aDmg.needsUpdate=true;}}
const cGreen=col('#a3bd78');
Object.assign(Emperor.prototype,{
 detachLimb(joint,hitN,dir){
  const bone=this.bones[joint];if(!bone||bone.userData.detached||this.detached.has(joint))return false;
  const base=joint.slice(0,-1),side=joint.slice(-1),arm=ARM_BASES.has(base),names=(arm?ARM_CHAIN:LEG_CHAIN).map(c=>c[0]),P=[],green=!!bone.userData.lizard;bone.updateWorldMatrix(true,true);
  for(let i=Math.max(0,names.indexOf(base));i<names.length;i++){const b=this.bones[names[i]+side];if(b&&!b.userData.detached)P.push(b.getWorldPosition(V3()));}
  const end=this.bones[(arm?'wrist':'ankle')+side];if(end&&!end.userData.detached)P.push(end.localToWorld(arm?V3(0,-.12,0):V3(0,-.035,.1)));
  const set=new Set();bone.traverse(o=>set.add(o));BEAN.dropFrom(set,UP);
  if(!ORIG.detachLimb.call(this,joint,hitN,dir))return false;
  // 떨어진 팔다리 대신 인절미
  const b=(this.bits||[]).find(x=>x.obj===bone);if(b){this.retireBit(b);this.bits=this.bits.filter(x=>!x.dead);}
  if(P.length<2)P.push(P[0].clone().add(V3(0,-.1,.05)));
  const at=this.bones.pelvis.getWorldPosition(V3()),sx=(side==='L'?-1:1)*(this.combat&&this.combat.mode==='ground'?.5:.4);
  INJ.fromPath(P,(arm?.062:.078)*(green?.86:1),V3(at.x+sx,0,at.z+(this.combat&&this.combat.mode==='ground'?.25:.02)),green?cGreen:cDough);
  KO.cloud(P[0],V3(0,.3,1),4,.2);KO.grains(P[0],V3(0,.4,1),14,{r:.05,max:1.6});SND.cut(1);
  return true;
 },
 // 잘린 자리: 둥글게 부푼 떡 단면
 detailCutCap(g,r,outer,rx,s){const geo=GEO.ttCap||(GEO.ttCap=new THREE.SphereGeometry(1,30,10,0,TAU,0,PI/2)),m=mk(geo,DM,g,{s:[r*1.02,r*.26,r*1.02],r:[s<0?PI:0,0,0],cast:false});m.userData.noHit=true;m.userData.cutRim=true;return g;},
 openCutCap(r){if(r.cap&&r.cap.userData.cap)r.cap.userData.opened=true;},
 // 다시 나오는 팔다리: 굵기가 고른 쑥 가래떡, 끝을 집어 만든 손
 lizSeg(name,b,s,nm){
  const M=this.M,R=LIZ_DIM[name],arm=ARM_BASES.has(name),ra=arm?.052:.08,F=o=>Object.assign({flow:true},o),part=arm?'arm'+nm:(name==='hip'||name==='thighMid'||name==='knee')?'thigh'+nm:'shin'+nm;
  if(R.ball){const m=mk(sphereGeo(22),M.liz,b,F({s:ra*1.01,part}));m.userData.keep=true;m.userData.lizBall=true;}
  if(R.len){const key='ttSeg:'+name;mk(GEO[key]||(GEO[key]=capsuleGeo(ra,R.len*1.02,22)),M.liz,b,F({p:[0,R.c,0],part:name==='knee'?'shin'+nm:part}));}
  if(name==='wrist')b.userData.hand=this._lizHand(b,s,'hand'+nm);
  if(name==='ankle')b.userData.foot=this._lizFoot(b,s,'foot'+nm);
 },
 _lizHand(wr,s,part){
  const M=this.M,h={fingers:[],thumb:null};
  mk(capsuleGeo(.044,.03,18),M.liz,wr,{p:[0,-.006,0],part,flow:true});mk(sphereGeo(22),M.liz,wr,{p:[0,-.066,.003],s:[.035,.052,.05],part,flow:true});
  for(let i=0;i<4;i++){const f=grp(wr,[-s*.004,-.102+(i===0||i===3?.006:0),.031-i*.0205]);mk(capsuleGeo(.0132,.014,12),M.liz,f,{p:[0,-.009,0],part,cast:false});const f2=grp(f,[0,-.021,0]);mk(capsuleGeo(.0126,.012,12),M.liz,f2,{p:[0,-.007,0],part,cast:false});h.fingers.push({f,f2});}
  const t=grp(wr,[-s*.012,-.04,.045]);t.rotation.set(-.5,0,-s*.5);mk(capsuleGeo(.0145,.02,12),M.liz,t,{p:[0,-.013,0],part});const t2=grp(t,[0,-.03,0]);mk(capsuleGeo(.0135,.012,12),M.liz,t2,{p:[0,-.007,0],part});h.thumb={t,t2};
  return h;
 },
 _lizFoot(ank,s,part){
  const M=this.M,toes=[];mk(sphereGeo(22),M.liz,ank,{p:[0,-.02,.045],s:[.068,.044,.112],part,flow:true});
  for(let k=-1;k<=1;k++){const g=grp(ank,[k*.034,-.032,.135]);g.rotation.set(-.1,k*.25,0);toes.push(g);mk(sphereGeo(14),M.liz,g,{p:[0,0,.012],s:[.021,.019,.026],part});}
  return {toes};
 },
 // 잘린 자리에서 가래떡이 한 줄로 쭈욱 밀려 나오고 끝에서 손이 뽁 돋는다
 updateRegrow(dt){
  const Q_=this.regrowQ;if(!Q_||!Q_.length)return;
  for(let k=Q_.length-1;k>=0;k--){const r=Q_[k];
   if(r.parent.userData.detached||(r.root&&r.root.userData.detached)||(!r.built&&(this.state==='dead'||(this.down&&this.down.type==='final')))){Q_.splice(k,1);continue;}
   if(this.holdRegrow&&!r.built)continue;
   r.t+=dt;if(!r.built){if(r.t<0)continue;this.buildLizardLimb(r);r.built=true;r.t=0;SND.squeeze(1,1);}
   if(!r.segs){Q_.splice(k,1);continue;}
   const n=r.segs.length,T=(r.arm?1.15:1.35)*(.4+.6*n/3),u=sat(r.t/T)*n,wob=Math.sin(r.t*17)*.05*(1-sat(r.t/(T+.3)));
   for(let j=0;j<n;j++){const S=r.segs[j],g=sat(u-j);for(const x of [S.cg,S.fg,S.rb])if(x)x.visible=false;
    S.sg.visible=g>0;S.sg.scale.set(1+.07*(1-g)+wob*.4,Math.max(.001,g),1+.07*(1-g)+wob*.4);S.sg.rotation.set(0,0,0);S.bg.visible=g>.05;S.bg.scale.setScalar(Math.max(.001,sat(g*3)));
    (j+1<n?r.segs[j+1].b:r.tip).position.copy(r.rest[j+1]).multiplyScalar(g);}
   const H=r.hand,h=sat((r.t-T)/.22);H.hb.visible=H.hr.visible=false;H.hg.visible=h>0;H.hg.scale.setScalar(Math.max(.001,backOut(h,2.4)));
   if(h>0&&!r.woke){r.woke=true;SND.pop(.9);KO.cloud(r.tip.getWorldPosition(v0),V3(0,0,1),2,.12);}
   if(r.jolt)r.jolt.rotation.z+=wob;
   if(r.arm&&h>0){const a=this.arms[r.side==='L'?0:1];if(a.hand===r.tip.userData.hand)this.setCurl(a,.9*Math.sin(sat((r.t-T-.15)/.5)*PI));}
   if(r.t>=T+.75){for(const S of r.segs)S.sg.visible=S.bg.visible=true;Q_.splice(k,1);this.onRegrown(r);}
  }
 },
 // 배를 맞으면 엽전과 함께 콩고물이 푸흡
 vomitCoins(n,p){ORIG.vomitCoins.call(this,n,p);if(this.headGone||this.state==='dead'||G.time<(this.ttCough||0))return;this.ttCough=G.time+.3;
  later(.07,()=>{const F=this.headFrame&&this.headFrame();if(!F||G.E!==this)return;F.updateWorldMatrix(true,false);const m=F.localToWorld(V3(0,-.115,.235)),d=V3(0,-.25,1).transformDirection(F.matrixWorld).normalize();
   KO.cloud(m,d.clone().multiplyScalar(2.4),5,.15,{life:.8});KO.grains(m,d,18,{r:.02,min:.9,max:2.4,spread:.5});SND.poof(.85);});},
 applyPose(p){
  ORIG.applyPose.call(this,p);const head=this.bones.head,H=this.ttHead;if(!head||head.userData.detached)return;if(!this._ttRest)this._ttRest=head.position.clone();
  if(!H){if(this._ttOff){this._ttOff=false;head.position.copy(this._ttRest);}return;}
  const neck=this.bones.neck;neck.updateWorldMatrix(true,false);neck.getWorldQuaternion(q0).invert();head.position.copy(this._ttRest).add(v0.copy(H.u).applyQuaternion(q0));this._ttOff=true;
  // 옆으로 넘어가 거꾸로 매달린다(얼굴은 계속 나를 본다)
  const w=1-sat(Math.abs(H.f));head.rotation.set(head.rotation.x*w+H.nod,head.rotation.y*w,head.rotation.z*w-H.side*H.f*2.72+H.sway,'ZYX');
 },
 haloUpdate(dt){
  ORIG.haloUpdate.call(this,dt);const H=this.ttHead,h=this.halo;if(!H){if(h&&h.ttOff){h.ttOff=false;h.root.rotation.set(0,0,0);}return;}
  // 후광은 머리가 있던 자리에 그대로 떠 있다
  if(h&&h.on&&h.root.parent===this.bones.head){const head=this.bones.head,neck=this.bones.neck;head.updateWorldMatrix(true,false);v0.copy(this._ttRest);neck.localToWorld(v0);neck.getWorldQuaternion(q0);v0.add(v1.set(0,.3,-.268).applyQuaternion(q0));head.worldToLocal(v0);h.root.position.copy(v0);head.getWorldQuaternion(q1).invert().multiply(q0);h.root.quaternion.copy(q1);h.ttOff=true;}
 },
});
/* 머리가 주르륵: 목이 떡처럼 늘어나 옆으로 축 넘어가 거꾸로 매달렸다가 탱 하고 제자리로 */
const NECK=new K.DynTube(16,16,DM,{cast:true});NECK.mesh.visible=false;scene.add(NECK.mesh);
const NP_=Array.from({length:16},()=>V3()),NR_=new Array(16).fill(.05);
function dropHead(E){if(E.ttHead||E.headGone)return;E.neckCut.hits=0;E.neckCut.strokes.clear();E.loll.sp.t=0;E.loll.sr.t=0;
 // 칼·총은 오른쪽에 들고 있으니 얼굴이 가리지 않게 왼쪽으로 늘어진다
 E.ttHead={t:0,f:0,vf:.6,u:V3(),nod:0,sway:0,side:VM.st.tool!=='hand'||E.loll.sr.x>0?-1:1,back:false,home:false};if(E.crownOn!==false)E.knockCrown(V3(E.ttHead.side*.6,.5,.4));
 E.endAct();E.guardHold=0;E.guard=0;E.panic=1.3;E.setEmotion('shock');E.shockT=3;E.voiceCool=0;AUDIO.voice('gasp',1.2);E.voiceCool=G.time+1.2;SND.squeeze(1,.55);E.bigEvent=true;}
function updateHead(E,dt){
 const H=E&&E.ttHead;if(!H){NECK.mesh.visible=false;return;}
 H.t+=dt;const hang=H.t<2.2,n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;
 if(!hang&&!H.back){H.back=true;SND.snap(1.2);E.voiceCool=0;}
 for(let i=0;i<n;i++){const k=hang?lerp(10,34,sat(H.t/.5)):430,c=hang?3.4:11;H.vf+=(((hang?1:0)-H.f)*k-H.vf*c)*h;H.f+=H.vf*h;}
 const f=H.f,a=Math.abs(f);H.u.set(H.side*.27*f,.2*Math.sin(sat(a)*PI)-.15*a*a+(hang?Math.sin(H.t*7)*.016*sat(a):0),.24*sat(a));
 H.sway=hang?Math.sin(H.t*4.4)*.13*sat(a)*Math.exp(-H.t*.35):0;H.nod=damp(H.nod,hang?.1:0,6,dt);
 if(H.back&&!H.home&&f<.06){H.home=true;SND.slap(1,1.1);AUDIO.voice('yelp',1);const p=E.bones.head.getWorldPosition(v0);wave(E.bones.head,p,.014);p.y+=.02;KO.cloud(p,V3(0,.2,1),3,.18);camHit({shake:.012});}
 if(H.back&&H.t>3&&a<.01&&Math.abs(H.vf)<.1){E.ttHead=null;NECK.mesh.visible=false;return;}
 const ch=E.bones.chest,hd=E.bones.head,nk=E.bones.neck;ch.updateWorldMatrix(true,false);hd.updateWorldMatrix(true,false);
 const A=nk.localToWorld(v0.set(0,-.02,.01)),B=hd.localToWorld(v1.set(0,.03,-.015));hd.getWorldQuaternion(q0);v4.set(0,1,0).applyQuaternion(q0);nk.getWorldQuaternion(q1);
 v2.set(0,.16+.26*sat(a),.05).applyQuaternion(q1).add(A);v3.copy(B).addScaledVector(v4,-(.05+.26*sat(a)));
 let len=0;for(let i=0;i<16;i++){const u=i/15,w=1-u;NP_[i].set(0,0,0).addScaledVector(A,w*w*w).addScaledVector(v2,3*w*w*u).addScaledVector(v3,3*w*u*u).addScaledVector(B,u*u*u);if(i)len+=NP_[i].distanceTo(NP_[i-1]);}
 const thin=clamp(Math.sqrt(.15/Math.max(.1,len)),.42,1);for(let i=0;i<16;i++){const u=i/15;NR_[i]=.096*lerp(1,thin,Math.pow(Math.sin(u*PI),.7));}
 NECK.update(NP_,NR_);NECK.mesh.visible=a>.03;
}
/* ---- 바닥에 넘어지면 콩고물이 묻고, 밟은 발에도 들러붙는다 ---- */
function coat(E){const y0=.2;for(const f of E.fleshList||[]){const m=f.mesh;if(!m.parent||m.userData.detached)continue;m.updateWorldMatrix(true,false);const e=m.matrixWorld.elements;let ch=false;for(let i=0;i<f.n;i++){const y=e[1]*f.pos[i*3]+e[5]*f.pos[i*3+1]+e[9]*f.pos[i*3+2]+e[13];if(y<y0){const w=sat((y0-y)/.12+.25);if(f.dmg[i*4+2]<w){f.dmg[i*4+2]=w;ch=true;}}}if(ch)f.g.attributes.aDmg.needsUpdate=true;}}
let lastMode='';
function watch(E){
 const b=E&&E.combat;if(!b){lastMode='';return;}
 if(b.mode!==lastMode){if(b.mode==='ground'&&lastMode==='fall'){for(let i=0;i<9;i++){const a=rnd(0,TAU),r=rnd(.05,.6);KO.floor(b.x+Math.cos(a)*r,b.z+Math.sin(a)*r*.7,rnd(.18,.32));}
   for(let i=0;i<6;i++){const a=i/6*TAU;KO.cloud(v0.set(b.x+Math.cos(a)*.35,.06,b.z+Math.sin(a)*.3),v1.set(Math.cos(a)*1.6,.5,Math.sin(a)*1.4),2,.34,{life:1.1,a:.6});}
   KO.grains(v0.set(b.x,.1,b.z),UP,40,{r:.3,min:.6,max:1.9});SND.tuk(1);coat(E);}lastMode=b.mode;}
 if(b.mode==='ground')E._ttCoat=(E._ttCoat||0)+1;if(E._ttCoat>45){E._ttCoat=0;coat(E);}
 const a=COMBAT.foot;
 if(a&&a.done&&!a.tt){const o=a.obj,seg=o.userData.seg,bone=E.bones[seg]||E.bones.chest,pt=o.localToWorld(a.local.clone()),D0=viewDepth(pt),boot=COMBAT_STAGE.boot,sole=out=>{boot.updateMatrixWorld(true);return out.set(-.002,.022,-.03).applyMatrix4(boot.matrixWorld);};sole(v0);const z0=-v0.z;
  a.tt=stick(bone,pt,/belly|chest|pelvis/.test(a.part)?.2:.13,out=>{sole(v3);return toWorld(v3,z0,D0,out);},{press:.1,into:V3(0,-1,-.1).normalize(),hold:.08,k:800,z:13,lim:.05});SND.slap(1.1,.7);SND.peel(.8,.3);KO.cloud(pt,UP,3,.2);}
 if(foot&&foot!==a&&foot.tt)letGo(foot.tt);foot=a;
}
let foot=null;

/* ---- 피·살점을 콩고물로 ---- */
BLOOD.spray=(p,dir,n,o={})=>{if(o.kind==='spit')return;if(o.kind==='dust'){KO.cloud(p,dir,2,.16);KO.grains(p,dir,5,{r:.04});}else KO.grains(p,dir,Math.min(7,Math.ceil(n*.25)),{max:1.5});};
BLOOD.emit=()=>null;BLOOD.addWound=()=>null;BLOOD.decal=()=>null;BLOOD.rim=()=>null;BLOOD.lump=()=>false;BLOOD.paintFloor=()=>{};
BLOOD.startRiv=(f=>function(a,b,c,o={}){return o.kind==='tear'?f(a,b,c,o):null;})(BLOOD.startRiv);
CHUNKS.spawn=()=>null;CHUNKS.burst=()=>{};

/* ---- 소리 갈아 끼우기 ---- */
AUDIO.hit=(hit=>function(tool,kind,part,p,blocked){if(blocked||part==='crown'||part==='halo')return hit(tool,kind,part,p,blocked);
 if(tool==='hand')SND.slap(kind==='jab'?.9:1.08,/belly|chest|pelvis/.test(part)?.8:1);else if(tool==='knife')SND.cut(kind==='slash'?.75:1);})(AUDIO.hit);
AUDIO.gunshot=()=>SND.pong();AUDIO.pull=()=>SND.peel(1,.4);AUDIO.chop=()=>SND.tak(1.1);AUDIO.rip=AUDIO.peel=p=>SND.peel(p||1,.2);AUDIO.squelch=p=>SND.squeeze((p||.5)*.8,.26);AUDIO.boneOut=p=>SND.squeeze(p||.6,.22);AUDIO.scaleSet=p=>SND.squeeze((p||.5)*.9,.24);AUDIO.pop=()=>SND.pop(.8);AUDIO.crack=p=>SND.tuk(p||.6);AUDIO.hiss=()=>SND.snap(.4);AUDIO.drip=p=>{};AUDIO.spurt=()=>{};AUDIO.chain=(p,n,sp)=>SND.crinkle((p||1)*.8,n,sp);AUDIO.hookIn=()=>{};AUDIO.factoryRoom=SND.room;AUDIO.railRoll=(d,p)=>SND.crinkle(.6,9,.5);AUDIO.railStop=p=>SND.tak(.5*(p||1));AUDIO.behead=AUDIO.skullCrush=AUDIO.jawRip=AUDIO.blowout=AUDIO.snip=AUDIO.jawPop=()=>SND.cut(1);
AUDIO.voice=(v=>function(name,k,...r){return v(name==='scream'?'yelp':name==='gurgle'?'cough':name,k,...r);})(AUDIO.voice);
HINTS.gun='누르면 쏘기 · 꾹 누르면 연사';G.shopName='천지신명_떡집_';FREE.waistSlash=()=>{};
// 도구 카드: 권총 → 콩총
{const sy=document.getElementById('fi-gun');
 if(sy)sy.innerHTML=`<path d="M22 26l-3.4 14.6h8.6L30 26z" fill="#b87f45" stroke="#241c2b" stroke-width="2.6" stroke-linejoin="round"/>
 <path d="M5 19.4h36a2 2 0 0 1 2 2v5.2a2 2 0 0 1-2 2H5z" fill="#b9c65c" stroke="#241c2b" stroke-width="2.6" stroke-linejoin="round"/>
 <path d="M15 19.4v9.2M31.500 19.4v9.2" stroke="#6f7d2c" stroke-width="2"/><path d="M7.500 22h31" stroke="#e6ecab" stroke-width="1.600" stroke-linecap="round"/>
 <path d="M16.500 12.500h15.500l-1.800 7H18.300z" fill="#d49a5a" stroke="#241c2b" stroke-width="2.6" stroke-linejoin="round"/>
 <g stroke="#241c2b" stroke-width="1.700"><circle cx="19.600" cy="10.600" r="3" fill="#f0d08a"/><circle cx="28.600" cy="10.600" r="3" fill="#f0d08a"/><circle cx="24.200" cy="8.400" r="3.200" fill="#8f3a34"/></g>`;}

/* ===== 8. 추종자들: 떨어진 고물과 떡을 주워 먹고, 천지신명이 쓰러지면 떡메로 쳐서 다시 빚는다 ===== */
const FOLK=(()=>{
 const C=CROWD.kit,people=CROWD.people,R=CROWD.root,A0=V3(),A1=V3(),A2=V3(),A3=V3(),A4=V3(),A5=V3();
 const powTex=canvasTex(256,256,g=>{const c=['#dcac54','#c6903e','#f0d69e','#d2a04a'];for(let i=0;i<1700;i++){const a=rnd(0,TAU),r=Math.pow(Math.random(),.6),x=128+Math.cos(a)*r*50,y=180+Math.sin(a)*r*33,q=rnd(1,3.4)*(1.15-r*.7);if((Math.abs(x-128)<19&&Math.abs(y-177)<6)||Math.random()<r*.6)continue;g.fillStyle=c[i%4];g.globalAlpha=rnd(.55,1)*(1-r*.55);g.fillRect(x,y,q,q);}g.globalAlpha=1;},{srgb:true});
 const powMat=new THREE.MeshStandardMaterial({map:powTex,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 const bitTex=canvasTex(96,96,(c,w,h)=>{c.fillStyle='#dcb064';c.fillRect(0,0,w,h);const q=['#c08a38','#f3dca6','#e9c47c','#a8772e'];for(let i=0;i<1500;i++){c.fillStyle=q[i%4];c.globalAlpha=rnd(.35,.9);const z=rnd(1,2.6);c.fillRect(rnd(0,w),rnd(0,h),z,z);}c.globalAlpha=1;},{srgb:true}),bitMat=STD('#ffffff',{map:bitTex,roughness:1});
 const EAT=[[-.64,.2],[.64,.2],[-.78,-.26],[.78,-.26],[-1.04,.42],[1.04,.42]],LOOK=i=>Math.atan2(-EAT[i][0]*.42,.8);
 for(const p of people){
  const skin=p.head.children[0].material,pow=mk(p.face.geometry,powMat,p.head,{s:1.012,cast:false,receive:false});pow.renderOrder=2;pow.visible=false;
  const ch=[-1,1].map(k=>{const m=mk(sphereGeo(14),skin,p.head,{p:[k*.047,-.031,.034],cast:false,receive:false});m.visible=false;return m;});
  const bit=mk(INJ.geo,bitMat,scene,{cast:true});bit.visible=false;
  p.tt={on:false,u:0,n:0,size:.04,took:false,cube:null,full:0,haste:0,peck:0,pow,ch,bit,spot:V3(),job:'',wait:0};
 }
 const eating=p=>R.visible&&p.root.visible&&!p.hidden&&!C.rev.on&&!C.grab.on&&!G.revival&&!G.ended&&(C.state.watching||C.state.mode==='revive'||(C.state.mode==='grab'&&p.i<2));
 function free(T){const k=T.cube;if(k){k.owner=null;k.lock=null;if(k.hold>1)k.hold=.001;}T.cube=null;T.bit.visible=false;}
 // 다음에 주울 것: 가까운 인절미가 있으면 그것, 없으면 바닥의 고물
 function pick(p){
  const T=p.tt;free(T);let best=null,bd=1.15;p.root.getWorldPosition(A0);
  // 떡을 앞에 두고 이쪽을 보고 앉는다. 천지신명 몸과도, 옆 사람과도 떨어진다
  const sd=EAT[p.i][0]<0?-1:1,seat=k=>{let x=k.p.x+sd*.05-R.position.x,z=k.p.z-.27-R.position.z;if(Math.abs(x)<.5&&z>-.42&&z<.42)x=.5*sd;if(Math.abs(x)<.3)x=.3*sd;return people.some(q=>q!==p&&q.tt.on&&Math.hypot(q.goal.x-x,q.goal.z-z)<.34)?null:[x,z];};let at=null;
  for(const k of INJ.list){if(!k.on||!k.rest||k.owner||k.p.y>.3||(k.p.x-R.position.x)*sd<.12||k.p.z-R.position.z>.78||k.p.z-R.position.z<-.5)continue;const d=Math.hypot(k.p.x-A0.x,k.p.z-A0.z);if(d<bd){const q=seat(k);if(q){bd=d;best=k;at=q;}}}
  if(best){best.owner=p;T.cube=best;T.spot.copy(best.p);const x=at[0],z=at[1];if(Math.hypot(x-p.x,z-p.z)>.05)C.goTo(p,x,z,{speed:4.5});p.goal.ry=Math.atan2(best.p.x-R.position.x-x,best.p.z-R.position.z-z);}
  else{const h=EAT[p.i];if(Math.hypot(p.x-h[0],p.z-h[1])>.3)C.goTo(p,h[0]+rnd(-.05,.05),h[1]+rnd(-.05,.05),{speed:4.5});p.goal.ry=LOOK(p.i)+rnd(-.2,.2);
   A1.set(Math.sin(p.goal.ry),0,Math.cos(p.goal.ry)).multiplyScalar(.28);T.spot.set(p.goal.x+R.position.x+A1.x+rnd(-.06,.06),.02,p.goal.z+R.position.z+A1.z+rnd(-.04,.04));if(KO.amount(T.spot.x,T.spot.z)<.12)KO.floor(T.spot.x,T.spot.z,rnd(.07,.12));}
 }
 function begin(p){const T=p.tt,g=p.goal;T.on=true;T.u=p.i*.17%1*.12;T.n=0;T.took=false;T.mess=Math.max(T.mess||0,.45);g.kneel=true;g.arms='eat';g.y=-.13;g.rx=.14;g.py=.325;g.px=0;g.pz=.1;g.prx=-.06;const h=EAT[p.i];C.goTo(p,h[0],h[1],{speed:6,face:[h[0]*.5,h[1]+.8]});pick(p);}
 function stop(p){const T=p.tt;T.on=false;free(T);if(p.goal.arms==='eat')C.stance(p,'stand');}
 const fwd=(p,x,y,z,out)=>p.root.localToWorld(out.set(x,y,z));
 const BITE=[.36,.48,.6,.71,.82],LEFT=[1,.87,.72,.55,.37,0];let chew=0;
 function eat(p,dt){
  const T=p.tt,g=p.goal;T.haste=Math.max(0,T.haste-dt*.5);if(p.run>.4){T.bit.visible=false;return;}
  T.u+=dt*(1+T.haste*1.1)/2.7;if(T.u>=1){T.u-=1;T.n=0;T.took=false;T.bit.visible=false;pick(p);}
  // 허리를 숙여 두 손으로 집고 → 입 앞에 들고 → 조금씩 베어 문다 → 손을 내린다
  const u=T.u,A=smooth(sat(u/.13)),B=smooth(sat((u-.18)/.1)),D=smooth(sat((u-.88)/.12));g.rx=.1+.64*A*(1-B);
  p.root.updateWorldMatrix(true,true);
  A2.copy(T.spot);if(T.cube)A2.copy(T.cube.p);A2.y=Math.max(.03,A2.y);p.head.localToWorld(A3.set(0,-.062,.1+T.size*.8));fwd(p,0,.2,.16,A1);
  A4.copy(A1).lerp(A2,A).lerp(A3,B).lerp(A1,D);A4.y+=Math.sin(sat((u-.18)/.1)*PI)*.04;
  if(!T.took&&u>.15){T.took=true;KO.grains(A2,UP,3,{max:.8});const k=T.cube;T.size=k?clamp((k.s.x+k.s.y+k.s.z)/3,.034,.05):.034;if(k){k.on=false;k.owner=null;k.lock=null;T.cube=null;}}
  while(T.took&&T.n<BITE.length&&u>BITE[T.n]){T.n++;T.peck=1;T.full=Math.min(1,T.full+.24);T.mess=Math.min(1,(T.mess||0)+.12);KO.grains(A3,A0.set(0,.1,.3),3,{max:.6,size:.8});if(G.time-chew>.13){chew=G.time;SND.munch(.42);}}
  const z=T.took?LEFT[T.n]:0,w=T.size*(T.took?.55+.45*z:1)+.012;T.bit.visible=z>0;
  if(z>0){T.bit.position.copy(A4);p.head.getWorldQuaternion(T.bit.quaternion);T.bit.scale.set(T.size*(.45+.55*z),T.size*(.5+.5*z),T.size*z);}
  fwd(p,0,0,0,A1);for(const k of ['L','R']){const s=k==='L'?-1:1;fwd(p,s*w,-.006,-.012,A5);A5.sub(A1).add(A4);C.placeArmIK(p,p.arms[k],A5,s,[.36,-.14,-.08]);}
  T.full=Math.max(0,T.full-dt*.12);
 }
 function dress(p,dt){
  const T=p.tt,f=T.full,on=f>.02&&p.root.visible;T.pow.visible=T.mess>0&&p.root.visible;for(let i=0;i<2;i++){const m=T.ch[i];m.visible=on;if(on){const w=1+.16*Math.sin(G.time*13+i*2.2)*sat(f*3);m.scale.set((.022+.021*f)*w,(.021+.018*f)*(2-w),(.023+.02*f)*w);}}
  T.peck=Math.max(0,T.peck-dt*5);if(T.on&&p.run<.4&&T.peck>0)p.head.rotation.x+=.16*Math.sin(T.peck*PI);
  if(on&&T.on&&p.run<.4)p.head.rotation.x+=Math.abs(Math.sin(G.time*7+p.i))*.07;
 }
 CROWD.witnessHit=power=>{
  if(!C.state.watching&&C.state.mode!=='revive')return;const E=G.E;if(!E||C.rev.on||G.ended||G.inputLocked)return;E.bones.spine.getWorldPosition(A0);let any=false;
  for(const p of people){const T=p.tt;if(!T.on)continue;any=true;T.haste=1;p.root.getWorldPosition(A1);A2.subVectors(A1,A0);A2.y=.5;KO.grains(A0,A2.normalize(),5,{r:.12,min:.8,max:2,spread:.5});}
 };
 /* ---- 되살리기: 떡메 ---- */
 const wood=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#c79a63';c.fillRect(0,0,w,h);for(let i=0;i<50;i++){const y=rnd(0,h);c.strokeStyle=`rgba(${i%3?'104,64,28':'236,194,138'},${rnd(.1,.3)})`;c.lineWidth=rnd(1,3);c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+rnd(-6,6),w*.7,y+rnd(-6,6),w,y+rnd(-4,4));c.stroke();}},{srgb:true});
 const WM=STD('#ffffff',{map:wood,roughness:.7}),HL=.56;
 const MAL=[0,1].map(i=>{const g=new THREE.Group();scene.add(g);g.visible=false;mk(cylGeo(.0125,.015,HL+.05,12),WM,g,{p:[0,HL/2,0]});const h=grp(g,[0,HL,0]);mk(cylGeo(.066,.062,.23,22),WM,h,{r:[PI/2,0,0]});
  const gum=mk(sphereGeo(16),DM,h,{p:[0,0,.112],s:[.062,.058,.022],cast:false});return {g,h,gum,i,w:0,tt:null,n:0};});
 const POUND=[[-.73,.06],[.73,.06]],KNEAD=[[-.52,.56],[.52,.56],[-.5,-.62],[.5,-.62]];
 const J={on:false,t0:0,hits:[],sq:0,sv:0,E:null,b:V3(),done:false};
 // 내리치는 자리: 뒤로 기대앉은 배의 윗면
 function belly(E,out){E.bones.chest.updateWorldMatrix(true,false);return E.bones.chest.localToWorld(out.set(0,-.02,.235));}
 const RT=V3(),FWD=V3();
 CROWD.reviveStart=function(at,E){
  const rev=C.rev,RS=C.REV_SHIFT,away=people.map(p=>!p.root.visible||p.hidden||!R.visible);for(const p of people)stop(p);
  Object.assign(rev,{on:true,E,gather:false,arrived:0,sphere:0,impact:false,done:false});C.showAll();C.setMode('revive',at);C.clearEvents();
  J.on=true;J.t0=at+RS;J.E=E;J.sq=J.sv=0;J.lo=0;J.done=false;J.hits=[];let t=2,gap=.56,k=0;while(t<6.35){J.hits.push({t,i:k++%2,did:false});t+=gap;gap=Math.max(.3,gap*.94);}
  for(let i=0;i<6;i++){const p=people[i],T=p.tt;T.job='';
   if(away[i]){p.goal.x=C.SIDES[i][0]*1.6;p.goal.z=C.SIDES[i][1]+.5;p.x=p.goal.x;p.z=p.goal.z;p.root.visible=true;p.hidden=false;}
   C.sched(1.8+i*.05,()=>{C.stance(p,'stand');C.mood(p,'wail');});
   const d=i*.07,q=i<2?POUND[i]:KNEAD[i-2];
   C.sched(RS+.12+d,()=>{C.goTo(p,q[0],q[1],{face:[0,i<2?-.08:i<4?.05:-.4],speed:7.5});C.stance(p,'stand');C.mood(p,'wail');if(i<2){T.job='mallet';p.goal.arms='tt';MAL[i].g.visible=true;MAL[i].w=0;p.goal.py=.2;p.goal.pz=-.1;p.goal.prx=0;p.paper.visible=false;}});
   if(i>1)C.sched(RS+1.05+d,()=>{T.job='knead';const g=p.goal;g.kneel=i<4;g.arms='tt';g.y=i<4?-.13:.015;g.rx=i<4?.42:.12;g.py=.09;g.px=0;g.pz=.1;g.prx=-1.25;p.paper.visible=false;C.mood(p,'plead');});
  }
  // 말은 떡메를 든 둘이 번갈아 한다(말풍선이 천지신명 얼굴을 가리지 않게 양 끝에서)
  for(const [k,[,text,t]] of [...C.LINES.wail,...C.LINES.pray].entries()){const w=k%2;C.sched(t+RS,()=>BUB.say({obj:people[w].head,off:V3(w?.12:-.12,k>1?.36:.1,0),cam:'main'},text,0,{voice:C.VOICE.crowd[w],stable:true}));}
 };
 CROWD.gatherStart=()=>{};
 CROWD.impact=()=>{C.rev.impact=true;for(const m of MAL)if(m.tt){letGo(m.tt);m.tt=null;}for(const p of people)p.shakeT=G.time;};
 function endPound(){J.on=false;for(const m of MAL){m.g.visible=false;m.tt=null;}for(const p of people){p.tt.job='';p.paper.visible=true;if(p.goal.arms==='tt')C.stance(p,'stand');}}
 function pound(dt){
  const E=J.E,t=G.time-J.t0;if(!E||!E.root.parent){if(J.on)endPound();return;}
  if(E.revive)E.revive=null;belly(E,J.b);
  const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;for(let i=0;i<n;i++){J.sv+=(-J.sq*300-J.sv*11)*h;J.sq+=J.sv*h;}J.sq=clamp(J.sq,-.34,.3);
  // 퍼질러진 반죽이었다가, 칠수록 제 모양을 찾아간다
  {const g=t<1.9?smooth(sat((t+1.1)/1.6)):1-smooth(sat((t-1.9)/4.4))*.75;J.lo=damp(J.lo,g*.2,9,dt);const y=(1-J.lo)*(1+J.sq),x=1+J.lo*.75-J.sq*.4;E.root.scale.set(x,y,x);}
  // 떡메 둘이 번갈아
  for(const M of MAL){const p=people[M.i],T=p.tt;if(T.job!=='mallet')continue;const s=M.i?1:-1;
   let last=null,next=null;for(const q of J.hits)if(q.i===M.i){if(q.t<=t)last=q;else if(!next)next=q;}
   // 1=내리친 자리, 0=들어 올린 자리
   let w=0;if(next){const d=next.t-t;if(d<.11)w=Math.pow(1-d/.11,1.7);}if(last&&w===0){const a=t-last.t;w=a<.07?1:1-smooth(sat((a-.07)/.26));}
   if(last&&!last.did){last.did=true;hit(M,p,last);}
   M.w=w;p.goal.rx=lerp(-.16,.62,w);p.root.updateWorldMatrix(true,true);
   fwd(p,0,.42,.1,A0);p.root.getWorldQuaternion(q0);A1.set(0,0,1).applyQuaternion(q0);
   // 내리칠 곳: 배 위. 손잡이 끝은 가슴 앞
   A2.copy(J.b);A2.x+=s*.07;A2.y=Math.max(.2,J.b.y+.1);
   A3.copy(A0).addScaledVector(A1,lerp(.05,.17,w));A3.y+=lerp(.17,.02,w);if(p.run>.4){A3.y-=.1;}
   A4.subVectors(A2,A3);const aH=Math.atan2(A4.dot(A1),A4.y),a=lerp(-.62,aH,w);
   M.g.position.copy(A3);A4.copy(UP).multiplyScalar(Math.cos(a)).addScaledVector(A1,Math.sin(a)).normalize();
   A5.crossVectors(UP,A1).normalize();M.g.quaternion.setFromRotationMatrix(m0.makeBasis(A5,A4,v0.crossVectors(A5,A4)));M.g.updateWorldMatrix(true,true);
   for(const [k,u,g] of [['L',.02,-1],['R',.17,1]]){M.g.localToWorld(A5.set(0,u,0));C.placeArmIK(p,p.arms[k],A5,g,[.3,-.2,-.05]);}
   if(M.tt&&w<.12){letGo(M.tt);M.tt=null;}
  }
  // 나머지는 떡메가 올라간 사이에 손을 넣어 뒤집고 매만진다
  let near=9;for(const q of J.hits)near=Math.min(near,Math.abs(q.t-t));const pat=smooth(sat((near-.07)/.09));
  for(let i=2;i<6;i++){const p=people[i];if(p.tt.job!=='knead'||p.run>.5)continue;p.root.updateWorldMatrix(true,true);const s=p.x<0?-1:1,b=i<4?E.bones.spine.localToWorld(A3.set(0,-.02,.24)):E.bones.head.localToWorld(A3.set(0,.13,.02));
   for(const k of ['L','R']){const g=k==='L'?-1:1,ph=Math.sin(G.time*15+g*1.4+i)*.03;A0.copy(b);A0.x+=s*(i<4?.22:.19)+g*.04;A0.z+=(i<4?-.02:.04)+g*.06;A0.y+=ph+(i<4?.02:0);fwd(p,g*.12,.42,.2,A1);A0.lerp(A1,1-pat*.9);C.placeArmIK(p,p.arms[k],A0,g,[.3,-.15,-.05]);}
   p.goal.rx=.3+.2*pat;}
  if(!J.done&&t>=6.9)J.done=true;
 }
 function hit(M,p,q){
  const E=J.E,b=J.b,s=M.i?1:-1;M.n++;J.sv-=5.6;for(const k of ['head','chest'])if(E.sp&&E.sp[k]&&E.sp[k].kick)E.sp[k].kick(k==='head'?9:3,0,s*rnd(1,4));SND.slap(1.25,.62);SND.tuk(1);KO.cloud(A0.set(b.x+s*.07,b.y+.03,b.z+.05),UP,3,.24,{a:.6});KO.grains(A0,UP,9,{r:.1,min:.7,max:2});wave(E.bones.spine,A0,.035);
  if(M.tt)letGo(M.tt);M.g.updateWorldMatrix(true,true);const pt=V3(b.x+s*.07,b.y+.01,b.z);M.tt=stick(E.bones.chest,pt,.2,out=>M.h.localToWorld(out.set(0,0,.1)),{press:.05,into:V3(0,-1,0),hold:.06,k:900,z:13,lim:.05});SND.peel(.8,.24);camHit({shake:.012});
  for(const f of E.fleshList||[]){if(!f.mesh.parent||f.mesh.userData.detached)continue;const D=f.disp;let any=false;for(let i=0;i<D.length;i++)if(D[i]){D[i]*=.86;any=true;}if(any){const l=[];for(let i=0;i<f.n;i++)l.push(i);f._commit(l,true);}}
 }
 // 새로 나온 몸: 갓 쪄낸 떡처럼 김이 나고 말랑하게 출렁인다
 const FR={E:null,t:9,sq:0,sv:0};
 function fresh(dt){
  if(FR.t>3.2)return;FR.t+=dt;const E=FR.E;if(!E||!E.root.parent){FR.t=9;return;}
  const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;for(let i=0;i<n;i++){FR.sv+=(-FR.sq*170-FR.sv*6.5)*h;FR.sq+=FR.sv*h;}const y=1+FR.sq,x=1/Math.sqrt(y);E.root.scale.set(x,y,x);if(FR.t>3.2)E.root.scale.set(1,1,1);
  FR.p=(FR.p||0)+dt;if(FR.p>.038&&FR.t<2.6){FR.p=0;E.bones.chest.getWorldPosition(A0);const a=rnd(-1.5,1.5);A0.x+=Math.sin(a)*rnd(.34,.52);A0.z+=Math.cos(a)*.34+.1;A0.y+=rnd(-.45,.85);KO.puff(A0,A1.set(rnd(-.12,.12),rnd(.55,1.1),.05),rnd(.42,.78),{white:true,a:1.5*Math.min(1,(2.8-FR.t)),life:rnd(1.1,1.8),grow:2.1});}
 }
 function swapped(E){J.E=null;endPound();FR.E=E;FR.t=0;FR.sq=-.42;FR.sv=0;for(const p of pulls){p.on=false;PC[p.i].w=0;}STR.clear();BEAN.clear();}
 function update(dt){
  for(const p of people){const T=p.tt,want=eating(p);if(want&&!T.on&&p.goal.arms!=='cheer')begin(p);else if(!want&&T.on)stop(p);if(T.on)eat(p,dt);dress(p,dt);}
  if(J.on)pound(dt);fresh(dt);
 }
 function reset(){J.on=false;J.E=null;FR.t=9;for(const m of MAL){m.g.visible=false;m.tt=null;}for(const p of people){const T=p.tt;T.on=false;T.job='';T.full=T.mess=0;T.haste=0;free(T);T.pow.visible=false;T.ch[0].visible=T.ch[1].visible=false;}}
 return {update,reset,swapped,people,MAL,J,FR};
})();

/* ===== 족친 기록: 콩고물 벌판에 줄지어 놓인, 천지신명 얼굴 떡살로 찍은 절편 ===== */
TROPHY_FIELD.NECK_Y=.245;
TROPHY_CARD.skin=(()=>{
 const COLS=['#fff8ea','#f39fae','#a7cc7f','#f4c95c','#b795d4'],HAZE=[246,222,172];let relief=null;const cakes=new Map();
 const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;c.getContext('2d',{willReadFrequently:true});return c;};
 const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mixc=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)),rgb=(c,a=1)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
 // 얼굴 떡살: 놀이 때 머리를 그대로 하얗게 빚어 정면에서 한 장 굽는다
 function face(){
  if(relief)return relief;const E=new Emperor(G.result,0),stage=new THREE.Scene(),mats=[];stage.add(E.root);
  const lt=new THREE.MeshStandardMaterial({color:col('#ffffff'),roughness:.85,side:THREE.DoubleSide}),dk=new THREE.MeshStandardMaterial({color:col('#a98d6c'),roughness:.9,side:THREE.DoubleSide}),md=new THREE.MeshStandardMaterial({color:col('#d9c6a6'),roughness:.9,side:THREE.DoubleSide});mats.push(lt,dk,md);
  const dark=new Set(['hair','hairF','hairG','brow','mouth','pupil','iris','lash'].map(k=>E.M[k]).filter(Boolean)),mid=new Set(['eyeW','lip','lacRed','boardTop','gold','goldD'].map(k=>E.M[k]).filter(Boolean));
  E.setEmotion('smug');E.updateFace(1,0,true);const keep=new Set();E.bones.head.traverse(o=>keep.add(o));if(E.crown)E.crown.traverse(o=>keep.add(o));if(E.halo)E.halo.root.traverse(o=>keep.delete(o));
  E.root.traverse(o=>{if(o.isMesh){const m=Array.isArray(o.material)?o.material[0]:o.material;if(!keep.has(o)||!m||m.transparent&&m.opacity<.6)o.layers.set(5);else{o.layers.set(0);o.material=dark.has(m)?dk:mid.has(m)?md:lt;}}else if(o.isSprite||o.isPoints||o.isInstancedMesh)o.layers.set(5);});
  E.root.updateMatrixWorld(true);const b=new THREE.Box3();E.bones.head.traverse(o=>{if(o.isMesh&&keep.has(o)&&o.layers.test(camera.layers))b.expandByObject(o);});const c=b.getCenter(V3()),z=b.getSize(V3()),h=Math.max(z.x,z.y)*.53;
  const view=new THREE.OrthographicCamera(-h,h,h,-h,.01,20);view.position.set(c.x,c.y+.12,c.z+4);view.lookAt(c);view.updateMatrixWorld(true);
  stage.add(new THREE.HemisphereLight('#ffffff','#b99b74',.62));const k=new THREE.DirectionalLight('#ffffff',.85);k.position.set(-1.6,1.5,1.6);stage.add(k);
  const T=new THREE.WebGLRenderTarget(512,512),px=new Uint8Array(512*512*4),P={t:renderer.getRenderTarget(),c:renderer.getClearColor(new THREE.Color()),a:renderer.getClearAlpha(),au:renderer.autoClear,e:renderer.toneMappingExposure,sh:renderer.shadowMap.enabled};T.texture.encoding=THREE.sRGBEncoding;
  try{renderer.setRenderTarget(T);renderer.setClearColor(0x000000,0);renderer.autoClear=true;renderer.toneMappingExposure=1;renderer.clear();renderer.render(stage,view);renderer.readRenderTargetPixels(T,0,0,512,512,px);}
  finally{renderer.setRenderTarget(P.t);renderer.setClearColor(P.c,P.a);renderer.autoClear=P.au;renderer.toneMappingExposure=P.e;T.dispose();}
  const o=cv(512),g=o.getContext('2d'),d=g.createImageData(512,512);for(let y=0;y<512;y++)d.data.set(px.subarray((511-y)*2048,(512-y)*2048),y*2048);g.putImageData(d,0,0);
  stage.remove(E.root);E.destroy();mats.forEach(m=>m.dispose());return relief=o;
 }
 // 절편 한 장
 function cake(i){
  if(cakes.has(i))return cakes.get(i);const S=640,o=cv(S),g=o.getContext('2d'),c=hex(COLS[i]),lo=mixc(c,[120,74,30],.34),hi=mixc(c,[255,255,255],.75),M=S/2;
  const edge=(r,w)=>{g.beginPath();for(let k=0;k<=240;k++){const a=k/240*TAU,q=r+w*Math.cos(a*18);k?g.lineTo(M+Math.cos(a)*q,M+Math.sin(a)*q):g.moveTo(M+q,M);}g.closePath();};
  // 옆면 두께 → 윗면
  g.save();g.translate(7,10);edge(292,7);g.fillStyle=rgb(mixc(c,[110,66,24],.46));g.fill();g.restore();
  edge(292,7);const q=g.createRadialGradient(M-120,M-150,30,M,M,330);q.addColorStop(0,rgb(hi));q.addColorStop(.5,rgb(c));q.addColorStop(1,rgb(mixc(c,[150,96,44],.2)));g.fillStyle=q;g.fill();g.save();g.clip();
  const em=(path,w)=>{g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.save();g.translate(-2.4,-2.8);g.strokeStyle=rgb(lo,.75);path();g.stroke();g.restore();g.save();g.translate(2.4,2.8);g.strokeStyle=rgb(hi,.95);path();g.stroke();g.restore();g.strokeStyle=rgb(mixc(c,[140,90,40],.12));path();g.stroke();};
  em(()=>{g.beginPath();g.arc(M,M,268,0,TAU);},5);em(()=>{g.beginPath();g.arc(M,M,212,0,TAU);},6);
  for(let k=0;k<18;k++){const a=k/18*TAU;em(()=>{g.beginPath();for(let j=0;j<=20;j++){const u=j/20,b=a+(u-.5)*.3,r=216+44*Math.sin(u*PI);const X=M+Math.cos(b)*r,Y=M+Math.sin(b)*r;j?g.lineTo(X,Y):g.moveTo(X,Y);}},5);g.fillStyle=rgb(lo,.5);g.beginPath();g.arc(M+Math.cos(a)*236,M+Math.sin(a)*236,5,0,TAU);g.fill();}
  // 얼굴: 그늘만 옮겨 와 같은 반죽에서 도드라진 것처럼
  const f=face(),z=468;g.save();g.shadowColor=rgb(lo,.8);g.shadowBlur=9;g.shadowOffsetX=5;g.shadowOffsetY=7;const t=cv(512),h=t.getContext('2d');h.drawImage(f,0,0);h.globalCompositeOperation='source-in';h.fillStyle=rgb(c);h.fillRect(0,0,512,512);g.drawImage(t,M-z/2,M-z/2+2,z,z);g.restore();
  h.globalCompositeOperation='source-over';h.clearRect(0,0,512,512);h.drawImage(f,0,0);h.globalCompositeOperation='multiply';h.fillStyle=rgb(mixc(c,[255,255,255],.12));h.fillRect(0,0,512,512);h.globalCompositeOperation='destination-in';h.drawImage(f,0,0);g.drawImage(t,M-z/2,M-z/2+2,z,z);
  const r=trophyRng(i*77+5);for(let k=0;k<420;k++){const a=r()*TAU,d=Math.sqrt(r())*290;g.fillStyle=k%3?'rgba(200,146,66,.55)':'rgba(236,198,128,.7)';const w=1+r()*3;g.fillRect(M+Math.cos(a)*d,M+Math.sin(a)*d*(k%2?1:.96)+(k%2?0:12),w,w);}
  g.restore();cakes.set(i,o);return o;
 }
 const steps=new Map();function graded(i,depth){const k=clamp(Math.floor((depth-1)/.9),0,5),key=i+':'+k;if(steps.has(key))return steps.get(key);const R=[640,512,256,192,128,96][k],o=cv(R),g=o.getContext('2d');g.drawImage(cake(i),0,0,R,R);g.globalCompositeOperation='source-atop';g.fillStyle=rgb(HAZE,[0,.12,.24,.36,.46,.54][k]);g.fillRect(0,0,R,R);steps.set(key,o);return o;}
 let heapArt=null;function heap(){if(heapArt)return heapArt;const o=cv(512,160),g=o.getContext('2d'),r=trophyRng(31);const q=g.createLinearGradient(0,0,0,160);q.addColorStop(0,'#e9bf72');q.addColorStop(1,'#cf9a48');g.fillStyle=q;g.beginPath();g.moveTo(0,160);for(let k=0;k<=64;k++){const u=k/64;g.lineTo(u*512,160-Math.pow(Math.sin(u*PI),.8)*(96+16*Math.sin(u*21)+9*Math.sin(u*47)));}g.lineTo(512,160);g.closePath();g.fill();g.globalCompositeOperation='source-atop';for(let k=0;k<5200;k++){g.fillStyle=['rgba(176,122,48,.5)','rgba(255,226,162,.75)','rgba(214,164,84,.7)'][k%3];const w=1+r()*3;g.fillRect(r()*512,r()*160,w,w);}
  g.globalCompositeOperation='source-over';for(let k=0;k<520;k++){const u=r(),y=160-Math.pow(Math.sin(u*PI),.8)*(100+30*r());g.fillStyle=k%2?'#d9a552':'#f0cd88';const w=1+r()*3;g.fillRect(u*512,y,w,w);}return heapArt=o;}
 return {
  async art(layout,rest){await rest();face();for(let i=0;i<COLS.length;i++){await rest();cake(i);}return {};},
  alt:n=>'족친 천지신명 '+n+'놈. 콩고물 벌판에 줄지어 놓인 천지신명 얼굴 무늬 떡.',
  draw(layout,text,art,{canvasOf,drawText,textWidth}){
   const W=1080,H=1350,canvas=canvasOf(W,H),g=canvas.getContext('2d'),hz=layout.horizon,r=trophyRng(99);
   const sky=g.createLinearGradient(0,0,0,hz);sky.addColorStop(0,'#58a9d8');sky.addColorStop(.62,'#a9d9ea');sky.addColorStop(1,'#fbe7bd');g.fillStyle=sky;g.fillRect(0,0,W,hz+2);
   // 구름
   for(let i=0;i<9;i++){const x=r()*W,y=hz*(.2+r()*.62),s=50+r()*110;for(let k=0;k<7;k++){const a=x+(k-3)*s*.42,b=y+Math.sin(k*2.1+i)*s*.1,q=g.createRadialGradient(a,b,0,a,b,s*(.62-Math.abs(k-3)*.09));q.addColorStop(0,'rgba(255,255,255,.72)');q.addColorStop(.55,'rgba(255,255,255,.4)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.save();g.translate(a,b);g.scale(1,.6);g.translate(-a,-b);g.fillRect(a-s,b-s,s*2,s*2);g.restore();}}
   // 콩고물 언덕과 벌판
   for(let k=0;k<3;k++){g.fillStyle=['#eccf95','#e6c27f','#e0b468'][k];g.beginPath();g.moveTo(0,hz+30);for(let x=0;x<=W;x+=12)g.lineTo(x,hz+8*k-26+k*6-Math.sin(x*.004+k*2.1)*22-Math.sin(x*.011+k)*9);g.lineTo(W,hz+30);g.closePath();g.fill();}
   const gr=g.createLinearGradient(0,hz,0,H);gr.addColorStop(0,'#eccb8a');gr.addColorStop(.35,'#dfae5c');gr.addColorStop(1,'#bf8534');g.fillStyle=gr;g.fillRect(0,hz+10,W,H-hz);
   for(let i=0;i<46;i++){const u=Math.pow(r(),1.4),y=hz+16+u*(H-hz),x=r()*W,w=60+u*420,h=5+u*46,q=g.createRadialGradient(x,y,0,x,y,w);q.addColorStop(0,i%2?'rgba(255,232,176,.28)':'rgba(140,86,26,.2)');q.addColorStop(1,'rgba(0,0,0,0)');g.save();g.translate(x,y);g.scale(1,h/w);g.translate(-x,-y);g.fillStyle=q;g.fillRect(x-w,y-w,w*2,w*2);g.restore();}
   for(let i=0;i<30000;i++){const u=Math.pow(r(),1.25),y=hz+12+u*(H-hz-12),w=.7+u*3.1*r();g.fillStyle=['rgba(150,96,34,.4)','rgba(255,228,168,.6)','rgba(206,152,72,.55)'][i%3];g.fillRect(r()*W,y,w,w*.8);}
   for(const h of layout.heads){if(h.empty)continue;const i=((h.ordinal*7+(h.ordinal>>2))%COLS.length+COLS.length)%COLS.length,p=graded(h.hero?0:i,h.depth),s=h.size*1.03,fy=h.y+s*.44;
    g.fillStyle='rgba(96,56,14,.32)';g.beginPath();g.ellipse(h.x+s*.14,fy+s*.015,s*.56,s*.075,0,0,TAU);g.fill();
    g.save();g.translate(h.x,h.y);g.rotate(h.tilt*.8);g.drawImage(p,-s/2,-s/2,s,s);g.restore();const hw=s*.92,hh=hw*160/512;g.drawImage(heap(),h.x-hw/2,fy+s*.05-hh*.78,hw,hh);}
   const low=g.createLinearGradient(0,1030,0,H);low.addColorStop(0,'rgba(255,240,206,0)');low.addColorStop(.5,'rgba(255,240,206,.78)');low.addColorStop(1,'rgba(255,240,206,.96)');g.fillStyle=low;g.fillRect(0,1030,W,H-1030);
   const ink='#5a2f10';g.fillStyle=ink;
   if(globalThis.SajuLang&&SajuLang.language!=='ko'){g.textAlign='center';g.font='700 64px Georgia, serif';g.fillText(text.title,540,110,970);g.font='700 144px Georgia, serif';g.fillText(text.count+' '+text.unit,540,1262,960);if(text.footer){g.font='22px system-ui';g.fillText(text.footer,540,1316);}return {canvas};}
   const tw=textWidth('song',text.title,62,16);drawText(g,'song',text.title,62,540-tw/2,110,16);const nw=textWidth('song',text.count,176),uw=textWidth('song',text.unit,92),x0=540-(nw+12+uw)/2;drawText(g,'song',text.count,176,x0,1262);drawText(g,'song',text.unit,92,x0+nw+12,1262);
   if(text.footer){g.fillStyle='rgba(90,47,16,.75)';g.font='20px "IBM Plex Sans KR",sans-serif';g.textAlign='center';g.fillText(text.footer,540,1316);}
   return {canvas};
  }};
})();

/* ===== 욕은 삐 ===== */
{const mask=s=>String(s).replace(/씨발|좆/g,'삐—').replace(/\bThe fuck\b/g,'The ♪♪♪♪').replace(/\bshit(?:ty)?\b/g,'♪♪♪♪').replace(/クソ/g,'ピー').replace(/他妈|他媽|操蛋/g,'♪♪');
 const say=BUB.say;BUB.say=(at,text,...r)=>{const t=window.SajuLang?SajuLang.text(text):text,m=mask(t);return say(at,m===t?text:m,...r);};}

/* ===== 9. 매 프레임 ===== */
function reset(){FOLK.reset();for(const p of pulls){p.on=false;PC[p.i].w=0;}STR.clear();KO.clear();INJ.clear();BEAN.clear();GLOVE.reset();acts.clear();doughs.length=0;jobs.length=0;NECK.mesh.visible=false;}
let lastE=null;
function update(sim,dt){
 const E=G.E;if(E!==lastE){lastE=E;if(G.revival)FOLK.swapped(E);else if(!G.revived)reset();}
 for(let i=jobs.length-1;i>=0;i--)if(G.time>=jobs[i].t){const j=jobs.splice(i,1)[0];j.fn();}
 for(let i=whites.length-1;i>=0;i--){const w=whites[i];w.t+=dt/w.dur;w.a.value=lerp(w.v,1,smooth(sat(w.t)));if(w.t>=1)whites.splice(i,1);}
 watch(E);updateHead(E,sim);updateDough(sim);updatePulls(sim);STR.update(sim);INJ.update(sim);BEAN.update(sim);KO.update(sim);FOLK.update(sim);GLOVE.update(dt);GUN.update(dt);
 const A=E&&E.ttAll?E.ttAll:uAll;if(whites.some(w=>w.a===A)){}else if(FOLK.FR.t<2.2)A.value=1-smooth(sat((FOLK.FR.t-.75)/1.2));else A.value=damp(A.value,G.mode==='fight'&&G.started?(G.revival&&G.revival.swapped?0:G.revived?sat((23-G.bar)/20)*.95:sat((74-G.bar)/70)*.95):0,1.2,dt);
 let k=0;for(const p of pulls)if(p.on&&p.mode==='stick'&&p.t>p.hold&&k<2){const m=tips[k++];m.visible=true;m.position.copy(p.tip);m.scale.setScalar(.028);}while(k<2)tips[k++].visible=false;
}
const whites=[];function whiten(E,dur){if(E&&E.ttAll)whites.push({a:E.ttAll,v:E.ttAll.value,t:0,dur});}
return window.HGTteok.live={whiten,FOLK,INJ,BEAN,update,reset,pulls,KO,SND,STR,DM,get all(){return G.E&&G.E.ttAll?G.E.ttAll.value:0;}};
};
})();
