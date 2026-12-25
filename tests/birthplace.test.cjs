const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const W=require('../western.js'),html=read('index.html');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j);};
const api=vm.runInNewContext(slice("'use strict';",'function icon(')+slice('const PLACES=','const PLACE_MAP=')+';({PLACES,homeRegion,regionOrder,computeChart})',{Date,Intl,console});
const plain=x=>JSON.parse(JSON.stringify(x)),PLACES=plain(api.PLACES),LANGS=['zh-Hans','zh-Hant','en','ja'];
const D=Object.fromEntries(LANGS.map(l=>[l,JSON.parse(read('locales/'+l+'.json'))]));
const region=name=>PLACES.find(g=>g[0]===name),mainland=region('중국 본토');
const say=(l,ko)=>l==='ko'?ko:D[l][ko],every=ko=>['ko',...LANGS].map(l=>say(l,ko));
const placeOf=key=>{const p=PLACES.flatMap(g=>g[1]).find(p=>p[0]===key);return {name:p[1],lon:p[2],lat:W.LATITUDES[key],tz:p[3]||'KR',std:p[4]==null?9:p[4]};};
const chart=(key,y,m,d,h,mi=0)=>api.computeChart({y,m,d,h,mi,unknown:false,male:true,place:placeOf(key),occurrence:0});

// 12월 12일까지 '중국·대만·홍콩' 한 묶음이라 크게 항의받을 뻔했다. 다시 합쳐지면 여기서 걸린다.
const APART=/대만|타이완|타이베이|홍콩|마카오|台湾|台灣|臺灣|台北|臺北|香港|澳门|澳門|マカオ|Taiwan|Taipei|Hong ?Kong|Maca[uo]/i;
const CHINA=/중국|中国|中國|China/i;

test('대만·홍콩·마카오는 중국 본토와 나란한 지역이고, 어느 언어에서도 한 이름으로 묶이지 않는다',()=>{
 for(const name of ['중국 본토','홍콩','마카오','대만'])assert.equal(PLACES.filter(g=>g[0]===name).length,1,name);
 for(const g of PLACES)for(const label of every(g[0]))assert(!(CHINA.test(label)&&APART.test(label)),label);
 assert.deepEqual(['zh-Hans','zh-Hant','en','ja'].map(l=>D[l]['중국 본토']),['中国大陆','中國大陸','Mainland China','中国本土']);
 assert.deepEqual(['zh-Hans','zh-Hant','en','ja'].map(l=>D[l]['대만']),['台湾','臺灣','Taiwan','台湾']);
});

test('본토의 성과 도시에는 대만·홍콩·마카오가 하나도 없다',()=>{
 const shengs=[...new Set(mainland[1].map(p=>p[5]))];
 assert.equal(shengs.length,31);
 for(const name of [...shengs,...mainland[1].map(p=>p[1])])for(const label of every(name))assert(label&&!APART.test(label),name+' → '+label);
 for(const g of PLACES)for(const p of g[1]){
  assert.equal(p[3]==='Asia/Shanghai',g===mainland,p[0]);assert.equal(p[3]==='Asia/Taipei',g[0]==='대만',p[0]);
  assert.equal(p[3]==='Asia/Hong_Kong',g[0]==='홍콩',p[0]);assert.equal(p[3]==='Asia/Macau',g[0]==='마카오',p[0]);
  assert.equal(Boolean(p[5]),g===mainland,'성은 본토에만: '+p[0]);
 }
 // 대만 섬과 펑후 자리에 놓인 본토 도시가 없는지 좌표로도 본다
 for(const p of mainland[1])assert(!(p[2]>119.3&&p[2]<122.1&&W.LATITUDES[p[0]]>21.8&&W.LATITUDES[p[0]]<25.4),p[0]);
});

test('대만을 중국의 한 곳으로 적은 말과 나라를 고르라는 말이 화면 글에 없다',()=>{
 const wrong=/대만성|중국 ?대만|중국[·,/]\s?(?:대만|홍콩)|(?:대만|홍콩)[·,/]\s?중국|台湾省|臺灣省|台灣省|中国台湾|中國臺灣|中國台灣|中国[·・、]\s?(?:台湾|香港)|中國[·・、]\s?(?:臺灣|台灣|香港)|大陆·台湾|大陸·臺灣|中华台北|中華台北|Taiwan,? (?:Province|China)|Chinese Taipei|China(?:,| &| and) (?:Taiwan|Hong Kong)/i;
 for(const f of ['index.html','i18n.js','reading-locale.js',...LANGS.map(l=>'locales/'+l+'.json')])assert(!wrong.test(read(f)),f+' '+(read(f).match(wrong)||[''])[0]);
 const sheet=slice('id="placeSheet"','<!-- 시간 드럼 -->'),words=[...sheet.matchAll(/>([^<>]*[가-힣][^<>]*)</g)].map(m=>m[1].trim());
 assert(words.length>=8);
 for(const word of words)for(const label of every(word))assert(label&&!/국가|나라|国家|國家|\bcountr|\bnation/i.test(label)&&!/^(?:国|國)$/.test(label),word+' → '+label);
});

test('맨 위 지역은 화면 언어와 기기 시간대로 정하고 나머지 순서는 그대로 둔다',()=>{
 const top=(lang,tz)=>plain(api.regionOrder(lang,tz))[0][0],names=PLACES.map(g=>g[0]);
 for(const tz of ['Asia/Shanghai','Asia/Taipei','Asia/Hong_Kong','Asia/Seoul','America/New_York',''])assert.equal(top('zh-Hans',tz),'중국 본토',tz);
 for(const tz of ['Asia/Taipei','Asia/Shanghai','Asia/Seoul','America/New_York',''])assert.equal(top('zh-Hant',tz),'대만',tz);
 assert.equal(top('zh-Hant','Asia/Hong_Kong'),'홍콩');assert.equal(top('zh-Hant','Asia/Macau'),'마카오');
 assert.equal(top('ja','Asia/Tokyo'),'일본');assert.equal(top('ja','Europe/Paris'),'일본');
 for(const tz of ['Asia/Seoul','America/New_York',''])assert.equal(top('ko',tz),names[0]);
 for(const [tz,want] of Object.entries({'America/New_York':'미국·캐나다','America/Phoenix':'미국·캐나다','Pacific/Honolulu':'미국·캐나다','America/Sao_Paulo':'유럽·기타','Europe/London':'유럽·기타','Europe/Madrid':'유럽·기타','Asia/Dubai':'유럽·기타','Australia/Perth':'오세아니아','Pacific/Auckland':'오세아니아','Asia/Singapore':'동남아시아','Asia/Saigon':'동남아시아','Asia/Tokyo':'일본','Asia/Taipei':'대만','Asia/Hong_Kong':'홍콩','Asia/Macau':'마카오','Asia/Shanghai':'중국 본토','Asia/Seoul':names[0],'UTC':names[0],'':names[0]}))assert.equal(top('en',tz),want,tz);
 for(const [lang,tz] of [['zh-Hans','Asia/Shanghai'],['zh-Hant','Asia/Taipei'],['ja','Asia/Tokyo'],['en','Europe/London'],['ko','Asia/Seoul']]){
  const list=plain(api.regionOrder(lang,tz)).map(g=>g[0]);assert.equal(list.length,names.length);
  assert.deepEqual(list.slice(1),names.filter(n=>n!==list[0]));
 }
 assert(!/region\.js|cdn-cgi|geojs|api\.country/.test(slice('function homeRegion(','const PLACE_MAP=')));
});

test('본토는 성마다 도시가 빠짐없이 있고 이름은 다섯 언어로 모두 있다',()=>{
 const count={};for(const p of mainland[1])count[p[5]]=(count[p[5]]||0)+1;
 assert.deepEqual(count,{베이징:1,톈진:1,허베이:11,'산시(산서)':11,네이멍구:12,랴오닝:14,지린:9,헤이룽장:13,상하이:1,장쑤:13,저장:11,안후이:16,푸젠:9,장시:11,산둥:16,허난:18,후베이:17,후난:14,광둥:21,광시:14,하이난:18,충칭:1,쓰촨:21,구이저우:9,윈난:16,티베트:7,'산시(섬서)':10,간쑤:14,칭하이:8,닝샤:5,신장:26});
 assert.equal(region('대만')[1].length,20);
 const all=PLACES.flatMap(g=>g[1]),keys=all.map(p=>p[0]),ko=all.map(p=>p[1]);
 assert.equal(new Set(keys).size,keys.length);assert.equal(new Set(ko).size,ko.length,'같은 한글 이름');
 for(const l of LANGS){
  // 여수와 저장성 리수이는 한자가 원래 같다(麗水). 같은 지역 안에서만 겹치지 않으면 된다
  for(const g of PLACES){const seen=new Map();for(const p of g[1]){const label=D[l][p[1]];assert(label&&!/[가-힣]/.test(label),l+' '+p[1]);assert(!seen.has(label),l+' '+label+': '+seen.get(label)+', '+p[1]);seen.set(label,p[1]);}}
  for(const g of PLACES)for(const word of [g[0],...g[1].map(p=>p[5]).filter(Boolean)])assert(D[l][word]&&!/[가-힣]/.test(D[l][word]),l+' '+word);
 }
 for(const p of mainland[1])assert(p[2]>73&&p[2]<135.2&&W.LATITUDES[p[0]]>18&&W.LATITUDES[p[0]]<53.6,p[0]);
 for(const p of region('대만')[1])assert(p[2]>118&&p[2]<122.1&&W.LATITUDES[p[0]]>21.8&&W.LATITUDES[p[0]]<26.4,p[0]);
});

// 2026-12-25 이전부터 있던 80곳: [열쇠, 이름, 경도, 위도, 시간대, 표준시]
const BEFORE=[
 ['서울·경기·인천',[['seoul','서울',126.978,37.5665,'KR',9],['incheon','인천',126.705,37.4563,'KR',9],['suwon','수원',127.029,37.2636,'KR',9],['seongnam','성남',127.138,37.42,'KR',9],['goyang','고양',126.832,37.6584,'KR',9],['uijeongbu','의정부',127.034,37.7381,'KR',9]]],
 ['강원',[['chuncheon','춘천',127.73,37.8813,'KR',9],['wonju','원주',127.92,37.3422,'KR',9],['gangneung','강릉',128.876,37.7519,'KR',9],['sokcho','속초',128.592,38.207,'KR',9]]],
 ['충청·대전·세종',[['daejeon','대전',127.385,36.3504,'KR',9],['sejong','세종',127.289,36.48,'KR',9],['cheongju','청주',127.489,36.6424,'KR',9],['chungju','충주',127.926,36.991,'KR',9],['cheonan','천안',127.114,36.8151,'KR',9]]],
 ['전라·광주',[['gwangju','광주',126.852,35.1595,'KR',9],['jeonju','전주',127.148,35.8242,'KR',9],['gunsan','군산',126.737,35.9677,'KR',9],['mokpo','목포',126.392,34.8118,'KR',9],['yeosu','여수',127.662,34.7604,'KR',9],['suncheon','순천',127.487,34.9506,'KR',9]]],
 ['경상·부산·대구·울산',[['busan','부산',129.075,35.1796,'KR',9],['daegu','대구',128.601,35.8714,'KR',9],['ulsan','울산',129.311,35.5384,'KR',9],['pohang','포항',129.343,36.019,'KR',9],['gyeongju','경주',129.225,35.8562,'KR',9],['andong','안동',128.729,36.5684,'KR',9],['gumi','구미',128.344,36.1195,'KR',9],['changwon','창원',128.681,35.228,'KR',9],['jinju','진주',128.108,35.18,'KR',9],['gimhae','김해',128.889,35.2285,'KR',9],['tongyeong','통영',128.433,34.8544,'KR',9],['ulleung','울릉도',130.906,37.4845,'KR',9]]],
 ['제주',[['jeju','제주',126.531,33.4996,'KR',9],['seogwipo','서귀포',126.56,33.2541,'KR',9]]],
 ['북한',[['pyongyang','평양',125.754,39.0392,'Asia/Pyongyang',9],['kaesong','개성',126.554,37.9708,'Asia/Pyongyang',9],['hamhung','함흥',127.536,39.9183,'Asia/Pyongyang',9]]],
 ['일본',[['tokyo','도쿄',139.692,35.6895,'Asia/Tokyo',9],['osaka','오사카',135.502,34.6937,'Asia/Tokyo',9],['fukuoka','후쿠오카',130.402,33.5904,'Asia/Tokyo',9],['sapporo','삿포로',141.354,43.0618,'Asia/Tokyo',9]]],
 ['중국 본토',[['beijing','베이징',116.407,39.9042,'Asia/Shanghai',8],['shanghai','상하이',121.474,31.2304,'Asia/Shanghai',8],['shenyang','선양',123.431,41.8057,'Asia/Shanghai',8],['yanji','옌지(연길)',129.509,42.8913,'Asia/Shanghai',8],['qingdao','칭다오',120.383,36.0671,'Asia/Shanghai',8]]],
 ['홍콩',[['hongkong','홍콩',114.169,22.3193,'Asia/Hong_Kong',8]]],
 ['대만',[['taipei','타이베이',121.565,25.033,'Asia/Taipei',8]]],
 ['동남아시아',[['hanoi','하노이',105.854,21.0285,'Asia/Ho_Chi_Minh',7],['hochiminh','호찌민',106.66,10.8231,'Asia/Ho_Chi_Minh',7],['bangkok','방콕',100.502,13.7563,'Asia/Bangkok',7],['manila','마닐라',120.984,14.5995,'Asia/Manila',8],['singapore','싱가포르',103.82,1.3521,'Asia/Singapore',8],['kualalumpur','쿠알라룸푸르',101.687,3.139,'Asia/Kuala_Lumpur',8],['jakarta','자카르타',106.846,-6.2088,'Asia/Jakarta',7]]],
 ['미국·캐나다',[['newyork','뉴욕',-74.006,40.7128,'America/New_York',-5],['washington','워싱턴 D.C.',-77.037,38.9072,'America/New_York',-5],['atlanta','애틀랜타',-84.388,33.749,'America/New_York',-5],['chicago','시카고',-87.63,41.8781,'America/Chicago',-6],['dallas','댈러스',-96.797,32.7767,'America/Chicago',-6],['houston','휴스턴',-95.37,29.7604,'America/Chicago',-6],['denver','덴버',-104.99,39.7392,'America/Denver',-7],['losangeles','로스앤젤레스',-118.244,34.0522,'America/Los_Angeles',-8],['sanfrancisco','샌프란시스코',-122.419,37.7749,'America/Los_Angeles',-8],['seattle','시애틀',-122.332,47.6062,'America/Los_Angeles',-8],['honolulu','호놀룰루',-157.858,21.3069,'Pacific/Honolulu',-10],['toronto','토론토',-79.383,43.6532,'America/Toronto',-5],['vancouver','밴쿠버',-123.121,49.2827,'America/Vancouver',-8]]],
 ['유럽·기타',[['london','런던',-0.128,51.5074,'Europe/London',0],['paris','파리',2.352,48.8566,'Europe/Paris',1],['berlin','베를린',13.405,52.52,'Europe/Berlin',1],['frankfurt','프랑크푸르트',8.682,50.1109,'Europe/Berlin',1],['moscow','모스크바',37.618,55.7558,'Europe/Moscow',3],['dubai','두바이',55.271,25.2048,'Asia/Dubai',4],['saopaulo','상파울루',-46.633,-23.5505,'America/Sao_Paulo',-3]]],
 ['오세아니아',[['sydney','시드니',151.209,-33.8688,'Australia/Sydney',10],['melbourne','멜버른',144.963,-37.8136,'Australia/Melbourne',10],['brisbane','브리즈번',153.026,-27.4698,'Australia/Brisbane',10],['auckland','오클랜드',174.763,-36.8485,'Pacific/Auckland',12]]]
];
test('전부터 있던 80곳은 이름·자리·시간대가 하나도 바뀌지 않았다',()=>{
 assert.equal(BEFORE.flatMap(g=>g[1]).length,80);
 for(const [name,list] of BEFORE)for(const [key,ko,lon,lat,tz,std] of list){
  const p=(region(name)||[,[]])[1].find(p=>p[0]===key);assert(p,name+' '+ko);
  assert.deepEqual([p[1],p[2],W.LATITUDES[key],p[3]||'KR',p[4]==null?9:p[4]],[ko,lon,lat,tz,std]);
 }
 const kept=PLACES.map(g=>g[0]).filter(n=>n!=='마카오');assert.deepEqual(kept,BEFORE.map(g=>g[0]));
});

test('태어난 도시의 경도와 당시 시계로 시주를 정한다',()=>{
 const near=(a,b)=>assert(Math.abs(a-b)<.02,a+' vs '+b);
 // 균시차는 어디서 태어나든 같으므로 두 도시의 차이는 경도 차이 × 4분이다
 near(chart('chengdu',1995,6,1,11,30).correction-chart('beijing',1995,6,1,11,30).correction,4*(placeOf('chengdu').lon-116.407));
 assert.equal(chart('chengdu',1995,6,1,11,30).idx[3]%12,5,'청두 11시 30분은 사시');
 assert.equal(chart('beijing',1995,6,1,11,30).idx[3]%12,6,'베이징 11시 30분은 오시');
 // 1986~1991년 중국 서머타임
 for(const key of ['chengdu','guangzhou','urumqi','lhasa']){assert.equal(chart(key,1988,7,1,12).offsetSec,9*3600,key);assert.equal(chart(key,1995,7,1,12).offsetSec,8*3600,key);}
 for(const key of ['kaohsiung','macau','hongkong'])assert.equal(chart(key,1995,7,1,12).offsetSec,8*3600,key);
 for(const p of mainland[1])assert.equal(chart(p[0],2001,3,4,5,6).idx.length,4,p[0]);
});

test('입력칸은 다른 칸과 같은 창 여는 방식을 쓰고 옛 목록 상자는 남아 있지 않다',()=>{
 assert(!/birth-place/.test(html));
 for(const id of ['placeBtn','placeVal','placeSheet','placeTitle','placePreview','shengLabel','drumR','drumS','drumC','placeCancel','placeOk'])assert.equal(html.split('id="'+id+'"').length,2,id);
 assert(/openPicker\('placeSheet','placeBtn'\)/.test(html)&&/\['dateSheet','timeSheet','placeSheet'\]/.test(html));
 assert(/picked\.place=null;/.test(slice('function resetAll(){',"$('go-home')")));
});
