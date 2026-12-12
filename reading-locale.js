/* The short international edition uses the causes already selected by the Korean reading.
   All chart calculations, including the optional transit worker, operate on the original data. */
(() => {
  'use strict';
  const api = window.SajuLang;
  if (!api) return;
  const text = key => api.entry(key);
  const fmt = (key, ...args) => api.format(key, ...args);
  const tr = value => api.text(value);
  function paragraph(value, className) {
    const p = document.createElement('p');
    if (className) p.className = className;
    p.textContent = value;
    return p;
  }
  function youthWork(head) {
    const groups = {
      '다 끝낸 뒤에야 고칠 곳이 보입니다.':'checking', '방법을 말하면 그 일을 맡게 됩니다.':'voice',
      '준비한 만큼 곧바로 인정받지는 못합니다.':'support', '함께 시작한 일도 끝에는 혼자 남습니다.':'shared',
      '함께할 사람이 바뀌면 처음부터 맞춥니다.':'change'
    };
    return 'youth.' + (groups[head] || 'burden');
  }
  function sectionCopy(section, youth) {
    const {id,cause,ruleKey,head} = section;
    if (youth) {
      if (id === 'work') return text(youthWork(head));
      if (id === 'money') return text('youth.' + (['paper','interrupted'].includes(cause) ? 'moneyPrep' : ['share','holding'].includes(cause) ? 'moneyShare' : 'money'));
      if (id === 'office') return text(['challenge','mixed'].includes(cause) ? 'youth.officeVoice' : 'youth.office');
      if (id === 'home' && head === '같이 있고 싶은 마음에도 맞출 조건이 있습니다.') return text('youth.home');
    }
    return text(id+'.'+(id==='body' ? ruleKey : cause)) || text(id+'.base');
  }
  function periodHeading(p) {
    const title = p.title || '';
    const lastYear = title.match(/^(\d{4})년의 문제/);
    if (lastYear) return fmt('priorIssue',lastYear[1]);
    const plain = title.replace(/ (해|달|10년)(였습니다|입니다)?$/,'');
    return text(plain) || text(title) || fmt('scopeCycle', p.g || p.year || '');
  }
  function period(p, escape) {
    const date = new Intl.DateTimeFormat(api.language, {timeZone:'Asia/Seoul',year:'numeric',month:'short',day:'numeric'});
    const h = s => escape(String(s));
    const range = (a,b) => date.format(a) + ' – ' + date.format(b-1);
    const dates = p.narrative?.dates || [];
    const main = periodHeading(p);
    // The result template supplies the heading; native and transit details share the same periods.
    let body = '';
    const prefix = (p.text||'').replace(/^(?:\d{4}년(?:에는 |부터의 흐름에서는 )|이번 달에는 )/,'');
    const native = text(prefix);
    if (native && native!==main) body += '<p class="period-paragraph">'+h(native)+'</p>';
    if (dates.length) {
      body += '<details class="period-dates"><summary>'+h(tr('시기 자세히 보기'))+'</summary><dl>';
      for (const d of dates) {
        const source=(p.starPeriods||[]).find(e=>d.sourceIds.includes(e.id));
        const label = source ? tr(source.label)+' · '+text(source.valence==='adverse'?'periodHard':'periodHelp') : tr(d.label);
        const approx = d.evidence.some(e=>e.unknownBirthTime);
        body += '<div><dt>'+h(label)+'</dt><dd>'+d.ranges.map(r=>h(approx ? fmt('{0} 무렵',range(r.start,r.end)) : range(r.start,r.end))).join('<br>')+'</dd></div>';
      }
      body += '</dl></details>';
    }
    return body;
  }
  function paperVerdict(v,domainLines) {
    if(!domainLines)domainLines=Object.fromEntries(v.domains.map(s=>[s.id,sectionCopy(s,v.life?.stage==='youth')]));
    const thread=v.verdictEvidence?.thread;
    const conclusion=text('verdict.'+thread);
    const leadDomain=v.verdictEvidence?.domains?.[0];
    const lead=leadDomain==='origin'?text('origin.'+v.origin.key):domainLines[leadDomain];
    return conclusion ? [lead,conclusion].filter(Boolean).join(' ') :
      [domainLines.work,domainLines.money,domainLines.family].filter(Boolean).join(' ');
  }
  function render(R, v, facts) {
    const get = id => document.getElementById(id);
    const a=R.reading.a, ds=Object.fromEntries(v.domains.map(s=>[s.id,s])), youth=v.life?.stage==='youth';
    const domainLines=Object.fromEntries(v.domains.map(s=>[s.id,sectionCopy(s,youth)]));
    const portrait=get('portrait-text'), first=v.portrait[0]?.match(/^[^.?!]+[.?!]/)?.[0];
    const disposition=v.age<13?'y':a.structure.exposed?'shown':'quiet';
    const social=text('pair.'+a.structure.god+'.'+disposition);
    portrait.replaceChildren(...[text(first)||fmt('approach',tr(facts.self)),social].filter(Boolean).map(t=>paragraph(t)));
    get('portrait-symbol').querySelector('span').textContent=text('symbol.'+a.dayStem);
    const replaceAfterTitle=(id,...values)=>{
      const box=get(id),title=box.querySelector('h3');
      box.replaceChildren(...(title?[title]:[]),...values.filter(Boolean).map(t=>paragraph(t)));
    };
    replaceAfterTitle('origin',text('origin.'+v.origin.key));
    replaceAfterTitle('boss-line',fmt('paired',tr(facts.boss),tr(facts.self)),text('boss.'+v.keys.boss));
    const coreKey = v.core.cause;
    const broad = {owl_food:'checking',resource_blocks_output:'checking',wealth_weak_self:'reckoning',weak_wealth:'reckoning',month_structure:'patience',day_palace_hit:'relation',month_palace_hit:'change',month_day_clash:'change',climate:'rhythm'};
    const core=text('core.'+coreKey)||text('core.'+broad[coreKey])||text('work.'+coreKey)||text('core.patience');
    get('core-title').textContent=tr(a.structure.name);
    get('core-body').replaceChildren(paragraph(youth ? fmt('approach',tr(facts.self)) : core));
    for(const sec of v.domains) {
      const box=get('sec-'+sec.id),head=box.querySelector('.sec-label');
      box.replaceChildren(head,paragraph(domainLines[sec.id],'woven-paragraph'));
      if(sec.relocationCost) box.append(paragraph(text('relocation')));
    }
    get('verdict').textContent=paperVerdict(v,domainLines);
    const caution=get('caution');
    const warning=text(v.cautions[0])||text('caution.'+(youth?'youth':ds.money.cause))||text('caution.base');
    caution.replaceChildren(caution.querySelector('b'),paragraph(warning));
    const details=get('saju-details');
    const known=R.reading.pillars.filter(p=>p.known).length;
    details.querySelector('.chart-note').textContent=fmt('approach',tr(facts.self))+' '+fmt('basisKnown',known)+'.';
    // Korean gives a Hangul reading beside each glyph. Use the local names in the other editions.
    for(const glyph of details.querySelectorAll('.hj')) {
      const name=glyph.nextElementSibling;
      const element=name.textContent.split('·').pop().trim();
      name.textContent=[text('stemBranch.'+glyph.textContent),element].filter(Boolean).join(' · ');
    }
    for(const td of details.querySelectorAll('table.manse tbody tr:last-child td')) {
      const stage=text('stage.'+td.textContent);
      if(stage)td.textContent=stage;
    }
    const basis=details.querySelector('.chart-basis');
    const lines=[[tr('집안'),text('origin.'+v.origin.key)],[tr('격국'),tr(a.structure.name)],[tr('일간'),tr(facts.self)]];
    basis.replaceChildren(...lines.map(([label,value])=>{
      const li=document.createElement('li'),b=document.createElement('b');b.textContent=label;
      li.append(b,document.createTextNode(value));return li;
    }));
    const note=document.createElement('div');note.className='edition-note';note.id='edition-note';note.textContent=text('localEdition')+' · ';
    const button=document.createElement('button');button.type='button';button.textContent=text('readOriginal');
    button.addEventListener('click',()=>{const sel=document.querySelector('#result-screen .saju-language');sel.value='ko';sel.dispatchEvent(new Event('change',{bubbles:true}));});
    note.append(button);get('r-birth').after(note);
  }
  window.SajuEdition={render,period,periodHeading,paperVerdict};
})();
