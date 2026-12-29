/* Presentation only. The chart, reading editor and saved game use their original keys. */
(() => {
  'use strict';
  const supported = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant'];
  const storageKey = 'sajudosa.language';
  const valid = v => v === 'auto' || supported.includes(v);
  function preference() {
    const override = new URL(location.href).searchParams.get('lang');
    if (valid(override)) return override;
    try { const v = localStorage.getItem(storageKey); if (valid(v)) return v; } catch {}
    return 'auto';
  }
  function resolve(v) {
    if (v !== 'auto') return v;
    for (const tag of [...navigator.languages || [], navigator.language]) {
      try {
        const loc = new Intl.Locale(tag);
        if (loc.language === 'zh') return loc.maximize().script === 'Hant' ? 'zh-Hant' : 'zh-Hans';
        if (supported.includes(loc.language)) return loc.language;
      } catch {}
    }
    return 'ko';
  }
  const cache = new Map(), textNodes = new WeakMap(), attributes = new WeakMap();
  const attrs = ['aria-label', 'aria-valuetext', 'title', 'placeholder', 'alt', 'label', 'data-short'];
  const ignore = 'style,script,noscript,option[lang],input,textarea,[data-literal]';
  const hasKorean = /[가-힣ㄱ-ㅎ]/;
  const normalize = s => s.replace(/\s+/g, ' ').trim().replace(/팔자입니다/g, '운명입니다').replace(/ 사주입니다/g, ' 운명입니다');
  let dictionary = {}, lang = 'ko', preferred = preference(), revision = 0, ready = false, observer;
  const memo = new Map();
  const direct = key => Object.hasOwn(dictionary,key) ? dictionary[key] : undefined;
  const format = (key,...values) => (direct(key) ?? key).replace(/\{(\d+)\}/g, (_, i) => values[i]);
  function timeOfDay(period, hour, minute) {
    const pm = ['오후','저녁','밤','낮'].includes(period) && !(period === '밤' && +hour === 12);
    const h = (+hour % 12) + (pm ? 12 : 0);
    return String(h).padStart(2,'0') + ':' + String(minute || 0).padStart(2,'0');
  }
  function day(y,m,d,leap) {
    const values = lang === 'en' ? [y, String(m).padStart(2,'0'),String(d).padStart(2,'0')].filter(Boolean).join('-')
      : (y ? y+'年' : '')+m+'月'+d+'日';
    return leap ? format('윤달 {0}',values) : values;
  }
  function compound(s,depth) {
    const recurse = part => lookup(part, depth+1);
    let m;
    if ((m=s.match(/^약 (\d+)$/))) return '≈'+m[1];
    if ((m=s.match(/^(\d{4})년 (\d+)월$/))) return lang==='en'?m[1]+'-'+m[2].padStart(2,'0'):m[1]+'年'+m[2]+'月';
    if ((m=s.match(/^(\d{4})년의 문제가 다시 겹친 해였습니다$/)))return format('priorIssue',m[1]);
    if ((m=s.match(/^(.*)님의 운세$/))) return format('{0}님의 운세',m[1]);
    if ((m=s.match(/^(.*)님을 보니$/))) return format('{0}님을 보니',m[1]);
    if ((m=s.match(/^1900년부터 (\d+)년 사이로 입력해 주세요\.$/))) return format('{0}년부터 {1}년 사이로 입력해 주세요.','1900',m[1]);
    if ((m=s.match(/^(오전|오후|새벽|저녁|아침|낮|밤) (\d+)시(?: (\d+)분)?$/))) return timeOfDay(m[1],m[2],m[3]);
    if ((m=s.match(/^([가-힣]+) (\d+)시~(?:([가-힣]+) )?(\d+)시$/))) {
      const start=timeOfDay(m[1],m[2]),h=(+start.slice(0,2)+2)%24;
      return start+'–'+String(h).padStart(2,'0')+':00';
    }
    if ((m=s.match(/^(?:([양음]력) )?(?:(\d{4})년 )?(윤달 |윤)?(\d+)월 (\d+)일$/)))
      return [m[1] && direct(m[1]),day(m[2],m[4],m[5],m[3])].filter(Boolean).join(' ');
    if ((m=s.match(/^(윤)?(\d+)월$/))) return m[1] ? format('윤달 {0}',m[2]) : lang==='en'?m[2]:m[2]+'月';
    if ((m=s.match(/^(\d+)(년|일|분|세|점|개)$/))) {
      if(lang==='en') return ['세','점'].includes(m[2]) ? format(m[2]==='세'?'만 {0}세':'{0}점',m[1]) : m[1];
      const unit={년:'年',일:'日',분:'分',세:lang==='ja'?'歳':'岁',점:lang==='ja'?'点':'分',개:lang==='ja'?'個':'个'}[m[2]];
      return m[1]+(lang==='zh-Hant'&&unit==='岁'?'歲':lang==='zh-Hant'&&unit==='个'?'個':unit);
    }
    if ((m=s.match(/^(약 )?(?:만 )?(\d+)세(?: (\d+)개월)?( 무렵)?$/))) return format(m[1]||m[4]?'약 만 {0}세':'만 {0}세',m[2])+(m[3]?' '+format('{0}개월',m[3]):'');
    if ((m=s.match(/^(양력|음력) (.*)$/))) return direct(m[1])+' '+recurse(m[2]);
    if ((m=s.match(/^\((.+)\)$/))) return '('+recurse(m[1])+')';
    if ((m=s.match(/^(.+)띠$/)) && direct(m[1])) return format('{0}띠',direct(m[1]));
    if ((m=s.match(/^(.+), (.+)에서 태어난 (남자|여자)(?:, (.+띠))?$/))) return [recurse(m[1]),recurse(m[2]),direct(m[3]),m[4]&&recurse(m[4])].filter(Boolean).join(' · ');
    if ((m=s.match(/^(\d{4})년 (\d+)월 (\d+)일 (\d+:\d+)(.*)$/))) return day(m[1],m[2],m[3])+ ' '+m[4]+recurse(m[5]);
    if ((m=s.match(/^10년 흐름은 (\d+)년(?: (\d+)월| 무렵)부터 시작합니다\.$/))) return format('10년 흐름 시작 {0}',m[2]?m[1]+'-'+m[2].padStart(2,'0'):m[1]);
    if ((m=s.match(/^지금은 (\d+)년에 시작한 흐름을 지나고 있습니다\.$/))) return format('현재 흐름 시작 {0}',m[1]);
    if ((m=s.match(/^(\d+)년까지 · (.+)부터 10년$/))) return format('{0}부터 10년 · {1}년까지',recurse(m[2]),m[1]);
    if ((m=s.match(/^\d{4}년부터의 흐름에서는 |^\d{4}년에는 |^이번 달에는 /))) {
      const body=recurse(s.slice(m[0].length)),year=m[0].match(/\d{4}/);
      return year?format(m[0].includes('부터')?'연도 흐름 {0} {1}':'연도 {0} {1}',year[0],body):format('월간 흐름 {0}',body);
    }
    if ((m=s.match(/^(.+) (해|달|10년)(였습니다)?$/)) && direct(m[1]))
      return format(m[3]?'지난 시기 {0} {1}':'시기 {0} {1}',direct(m[1]),format('단위 '+m[2]));
    if ((m=s.match(/^([\d.]+°) · 오차 ([\d.]+°)$/))) return format('{0} · 오차 {1}',m[1],m[2]);
    if ((m=s.match(/^([^\s]+) (\d+°.*|[\d.]+%|\d+개|겉에 없음)$/)) && direct(m[1])) return direct(m[1])+' '+recurse(m[2]);
    if ((m=s.match(/^([가-힣]+)·([가-힣]+) (합|육각|사각|삼각|대립)$/))) return [recurse(m[1]),recurse(m[2])].join(' · ')+' — '+recurse(m[3]);
    if ((m=s.match(/^([甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]+) (.+)$/))) return m[1]+' '+recurse(m[2]);
    if ((m=s.match(/^(족친 천지신명|걸어 둔 천지신명|포장한 천지신명) ([\d,]+)놈$/))) return format(m[1]+' {0}놈',m[2]);
    if ((m=s.match(/^족친 기록 ([\d,]+)명을 지울까요\?$/))) return format('족친 기록 {0}명을 지울까요?',m[1]);
    if ((m=s.match(/^사주 흐름의 적용 (.+)$/))) return direct('사주 흐름의 적용')+' · '+recurse(m[1]);
    if ((m=s.match(/^(.+) · 다음 전환 (.+)$/))) return recurse(m[1])+' '+direct('· 다음 전환')+' '+recurse(m[2]);
    if ((m=s.match(/^(.+) 기준$/))) return format('{0} 기준',recurse(m[1]));
    if ((m=s.match(/^(.+) 무늬 책갈피$/))) return format('{0} 무늬 책갈피',recurse(m[1]));
    if ((m=s.match(/^(.+)격$/)) && direct(m[1])) return format('{0}격',direct(m[1]));
    if ((m=s.match(/^(.+) (무렵)$/))) return format('{0} 무렵',recurse(m[1]));
    if ((m=s.match(/^(.+) (?:~|–) (.+)$/)) || (m=s.match(/^(.+일)~(.+일)$/))) return recurse(m[1])+' – '+recurse(m[2]);
    const sentences=s.split(/(?<=[.!?])\s+/);
    if(sentences.length>1) return sentences.map(recurse).join(' ');
    if(s.includes(' · ')) return s.split(' · ').map(recurse).join(' · ');
    if(s.includes('·')) return s.split('·').map(recurse).join(' · ');
    if(s.includes(' / ')) return s.split(' / ').map(recurse).join(' / ');
    return undefined;
  }
  function lookup(raw,depth=0) {
    if(!raw || !hasKorean.test(raw) || lang==='ko' || depth>10) return raw;
    const s=normalize(raw),saved=memo.get(s);
    if(saved!==undefined)return saved;
    const found=direct(s) ?? compound(s,depth) ?? s;
    if(memo.size>16000)memo.clear();
    memo.set(s,found);return found;
  }
  function display(value) {
    if(typeof value!=='string' || lang==='ko' || !hasKorean.test(value))return value;
    return value.replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,s,b)=>a+lookup(s)+b);
  }
  function nodeText(node) {
    if(!node.parentElement || node.parentElement.closest(ignore) || node.parentElement.closest('#fxtext'))return;
    const now=node.nodeValue,record=textNodes.get(node);
    const source=record && now===record.output ? record.source : now;
    if(!hasKorean.test(source))return;
    const output=lang!=='ko' && source.trim()==='일' && node.parentElement.closest('#dateSheet') ? format('dayWheel') : display(source);
    textNodes.set(node,{source,output});
    if(output!==now)node.nodeValue=output;
  }
  function attr(el,name) {
    const now=el.getAttribute(name);if(now===null)return;
    let saved=attributes.get(el);
    const record=saved?.get(name),source=record && now===record.output?record.source:now;
    if(!hasKorean.test(source))return;
    if(!saved){saved=new Map();attributes.set(el,saved);}
    const output=lang!=='ko' && name==='aria-label' && el.id==='drumD'?format('dayWheel'):display(source);saved.set(name,{source,output});
    if(output!==now)el.setAttribute(name,output);
  }
  function visit(root) {
    if(root.nodeType===3){nodeText(root);return;}
    if(root.nodeType!==1 || root.matches('style,script,noscript'))return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode(node){
      if(node.nodeType===1 && node.matches('style,script,noscript,option[lang],textarea,[data-literal],#fxtext'))return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }});
    let n=root;
    do {
      if(n.nodeType===3)nodeText(n);
      else if(n.hasAttributes())for(const a of attrs)if(n.hasAttribute(a))attr(n,a);
    }while(n=walker.nextNode());
  }
  function watch() {
    observer?.disconnect();
    if(!document.body)return;
    observer=new MutationObserver(records=>{
      const added=new Set();
      for(const r of records){
        if(r.type==='childList')for(const n of r.addedNodes)added.add(n);
        else if(r.type==='characterData')nodeText(r.target);
        else attr(r.target,r.attributeName);
      }
      for(const n of added)if(n.isConnected&&!added.has(n.parentNode))visit(n);
    });
    if(lang!=='ko')observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs});
  }
  function apply() {
    if(!ready || !document.body)return;
    observer?.disconnect();visit(document.body);
    document.title=display('사주도사');
    for(const el of document.querySelectorAll('meta[name="description"],meta[property^="og:"],meta[name^="twitter:"]'))attr(el,'content');
    const locales={ko:'ko_KR',en:'en_US',ja:'ja_JP','zh-Hans':'zh_CN','zh-Hant':'zh_TW'};
    document.querySelector('meta[property="og:locale"]').content=locales[lang];
    for(const el of document.querySelectorAll('.saju-language'))el.value=preferred;
    watch();document.documentElement.classList.remove('locale-loading');
    document.dispatchEvent(new CustomEvent('sajulanguagechange',{detail:lang}));
  }
  async function load(choice) {
    const target=resolve(choice),token=++revision;
    preferred=choice;ready=false;
    try {
      if(target!=='ko'&&!cache.has(target)) {
        const req=fetch(new URL('locales/'+target+'.json',scriptBase)).then(r=>{if(!r.ok)throw Error('Locale '+r.status);return r.json();});
        cache.set(target,req);
      }
      const next=target==='ko'?{}:await cache.get(target);
      if(token!==revision)return;
      dictionary=next;lang=target;ready=true;memo.clear();document.documentElement.lang=lang;apply();
    } catch {
      cache.delete(target);
      if(token===revision){preferred=lang===resolve('auto')?'auto':lang;ready=true;apply();}
    }
  }
  const scriptBase=document.currentScript.src;
  function wrap(ctx,value,width) {
    const rows=[];
    for(const p of String(value).split('\n')){
      let line='';
      const parts=lang==='en'?p.match(/\S+\s*/g)||[]:Array.from(p);
      for(const part of parts){
        if(line && ctx.measureText((line+part).trimEnd()).width>width){rows.push(line.trimEnd());line='';}
        if(ctx.measureText(part.trimEnd()).width>width){
          for(const ch of part){if(line && ctx.measureText(line+ch).width>width){rows.push(line);line='';}line+=ch;}
        }else line+=part;
      }
      rows.push(line.trimEnd());
    }
    return rows;
  }
  window.SajuLang={text:display,entry:direct,format,wrap,get language(){return lang;}};
  if(resolve(preferred)!=='ko')document.documentElement.classList.add('locale-loading');
  document.addEventListener('change',e=>{
    if(!e.target.matches('.saju-language')||!valid(e.target.value))return;
    const v=e.target.value,url=new URL(location.href);
    try{if(v==='auto')localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,v);url.searchParams.delete('lang');}
    catch{url.searchParams.set('lang',v);}
    if(url.href!==location.href)history.replaceState(history.state,'',url);
    load(v);
  });
  document.addEventListener('DOMContentLoaded',apply,{once:true});
  window.addEventListener('languagechange',()=>{if(preferred==='auto')load('auto');});
  load(preferred);
})();
