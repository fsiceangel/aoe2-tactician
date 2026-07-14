(function () {
  'use strict';
  const D = window.CIV_DATA, BO = window.BUILD_ORDERS, ST = window.STRATEGY, TM = window.TEAM || {};
  if (!D || !BO || !ST) { document.getElementById('empty').innerHTML = '<p>数据加载失败，请用本地服务器或 gh-pages 打开。</p>'; return; }

  const POS_CN = { pocket: '中卫', flank: '边卫' };
  const POS_GUIDE = {
    pocket: '中卫(pocket)：被队友挡在中间，前期安全。任务 = 猛发育 / 出骑士暴本，当队伍的火力点和救火队——去支援被压的队友、用攻城帮破对面塔墙。',
    flank: '边卫(flank)：在外侧直接对枪，像 1v1 阿拉伯。任务 = 封墙守住自己 + 弓/斥候骚扰对面边卫，前期别崩；优势了把兵和攻城往中路送支援队伍。',
  };

  const MAP_CN = { arabia: '阿拉伯', arena: '竞技场', blackforest: '黑森林' };
  const MAP_HINT = {
    arabia: '开阔图：前期就会交战，压制/经济都要会。',
    arena: '有围墙：开局绝对安全，比拼城堡/帝王成型与破门。',
    blackforest: '树林封路：封口暴经济，比拼帝王成品大军平推。',
  };
  const CAT_CN = { ranged: '远程', cav: '骑兵', inf: '步兵', siege: '攻城', sup: '辅助', navy: '海军' };
  const CAT_ORDER = ['ranged', 'cav', 'inf', 'siege', 'sup', 'navy'];
  // 英文->拼音首字母，方便群友打拼音搜索
  const PY = {
    Armenians:'ymny',Aztecs:'aztk',Bengalis:'mjl',Berbers:'bbe',Bohemians:'bxmy',Britons:'bld',
    Bulgarians:'bjly',Burgundians:'bgd',Burmese:'md',Byzantines:'bzt',Celts:'ket',Chinese:'zg',
    Cumans:'km',Dravidians:'dlpt',Ethiopians:'ezebya',Franks:'flk',Georgians:'gljy',Goths:'gt',
    Gurjaras:'qzl',Hindustanis:'ydst',Huns:'xn',Incas:'yj',Italians:'ydl',Japanese:'rb',
    Jurchens:'nz',Khitans:'qd',Khmer:'gm',Koreans:'gl',Lithuanians:'ltw',Magyars:'mze',Malay:'ml',
    Malians:'mali',Mapuche:'mpq',Mayans:'my',Mongols:'mg',Muisca:'myska',Persians:'bs',Poles:'bl',
    Portuguese:'pty',Romans:'lm',Saracens:'sls',Shu:'shu',Sicilians:'xxl',Slavs:'slf',Spanish:'xby',
    Tatars:'dd',Teutons:'condun',Tupi:'tp',Turks:'tej',Vietnamese:'yn',Vikings:'wj',Wei:'wei',Wu:'wu',
  };

  let curCiv = null, curMap = 'arabia', curMode = 'solo', curPos = 'pocket';
  const $ = (id) => document.getElementById(id);
  const emblem = (k) => 'img/civs/' + k.toLowerCase() + '.png';

  // ---------- 民族选择面板 ----------
  const civList = Object.values(D.civs).sort((a, b) => a.name.localeCompare(b.name, 'zh'));
  function buildGrid(filter) {
    const f = (filter || '').trim().toLowerCase();
    const grid = $('civGrid'); grid.innerHTML = '';
    civList.forEach(c => {
      const hay = (c.name + ' ' + c.key + ' ' + (PY[c.key] || '')).toLowerCase();
      if (f && hay.indexOf(f) < 0) return;
      const el = document.createElement('div');
      el.className = 'civ-cell';
      el.innerHTML = `<img src="${emblem(c.key)}" onerror="this.style.visibility='hidden'" alt="">
        <div><div class="cn">${c.name}</div><div class="en">${c.key}</div></div>`;
      el.onclick = () => { selectCiv(c.key); closeModal(); };
      grid.appendChild(el);
    });
    if (!grid.children.length) grid.innerHTML = '<div style="color:var(--dim);padding:20px">没找到匹配的文明</div>';
  }
  function openModal() { $('civModal').classList.remove('hidden'); $('civSearch').value = ''; buildGrid(''); $('civSearch').focus(); }
  function closeModal() { $('civModal').classList.add('hidden'); }
  $('civPickerBtn').onclick = openModal;
  $('civModalClose').onclick = closeModal;
  $('civModal').onclick = (e) => { if (e.target === $('civModal')) closeModal(); };
  $('civSearch').oninput = (e) => buildGrid(e.target.value);

  // ---------- 地图切换 ----------
  $('mapTabs').addEventListener('click', (e) => {
    const b = e.target.closest('.map-tab'); if (!b) return;
    curMap = b.dataset.map;
    document.querySelectorAll('.map-tab').forEach(t => t.classList.toggle('active', t === b));
    $('mapHint').textContent = MAP_HINT[curMap];
    if (curCiv) render();
  });
  $('mapHint').textContent = MAP_HINT[curMap];

  // ---------- 单挑/团队 模式切换 ----------
  $('modeSeg').addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn'); if (!b) return;
    curMode = b.dataset.mode;
    document.querySelectorAll('#modeSeg .seg-btn').forEach(x => x.classList.toggle('active', x === b));
    $('posSeg').classList.toggle('hidden', curMode !== 'team');
    if (curCiv) render();
  });
  // ---------- 中卫/边卫 位置切换 ----------
  $('posSeg').addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn'); if (!b) return;
    curPos = b.dataset.pos;
    document.querySelectorAll('#posSeg .seg-btn').forEach(x => x.classList.toggle('active', x === b));
    if (curCiv) render();
  });

  // ---------- 选择文明 ----------
  function selectCiv(key) {
    curCiv = key;
    $('civPickerImg').src = emblem(key);
    $('civPickerImg').style.visibility = 'visible';
    $('civPickerName').textContent = D.civs[key].name + ' · ' + key;
    render();
  }

  // ---------- 渲染 ----------
  function esc(s){return (s||'').replace(/[&<>]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[m]));}

  function milOverview(c) {
    const byCat = {};
    Object.entries(c.lines).forEach(([k, v]) => { (byCat[v.cat] = byCat[v.cat] || []).push(v); });
    let html = '<div class="mil-cats">';
    CAT_ORDER.forEach(cat => {
      if (!byCat[cat]) return;
      html += `<div class="mil-cat"><div class="mc-t">${CAT_CN[cat]}</div><div class="mil-lines">`;
      byCat[cat].forEach(v => {
        const cls = v.full ? 'full' : 'partial';
        const dot = v.full ? '★' : '◐';
        // label=该线基础单位官方名，max=能升到的最高官方名；相同则只显示一次
        const label = (v.label && v.label !== v.max) ? `<span class="ml-label">${v.label}</span>` : '';
        html += `<div class="mil-pill ${cls}" title="${v.full?'已满级':'最高只能升到'+v.max+'（未满级）'}">
          <span class="ml-dot">${dot}</span>${label}<span class="ml-max">${v.max}</span></div>`;
      });
      html += '</div></div>';
    });
    html += '</div><div class="ml-legend"><b>★ 满级</b>（这条线能升到顶，可放心当主力）　<i>◐ 不满级</i>（最高只能到所示等级，是短板）</div>';
    return html;
  }

  function keyTechs(c) {
    return '<div class="tech-chips">' + D.keytechDefs.map(t => {
      const has = c.keytechs[t.id];
      return `<span class="tech-chip ${has ? 'yes' : 'no'}">${t.label}<small>${t.note}</small></span>`;
    }).join('') + '</div>';
  }

  function recCard(rec, idx) {
    const bo = BO[rec.bo];
    if (!bo) return '';
    const steps = bo.steps.map(s => `<li>${esc(s)}</li>`).join('');
    const note = rec.note ? `<div class="rec-note"><b>${esc(rec.noteLabel || '本文明专属调整')}：</b>${esc(rec.note)}</div>` : '';
    return `<div class="rec" data-i="${idx}">
      <div class="rec-head">
        <span class="rec-tag">${esc(bo.tag)}</span>
        <span class="rec-title">${esc(rec.title || bo.name)}</span>
        <span class="rec-why">${esc(rec.why || '')}</span>
        <span class="rec-toggle">展开攻略 ▾</span>
      </div>
      <div class="rec-body">
        ${note}
        <div class="bo-meta"><span>📋 ${esc(bo.name)}</span><span>🥩 资源：${esc(bo.food)}</span></div>
        <div class="bo-summary">${esc(bo.summary)}</div>
        <ol class="bo-steps">${steps}</ol>
      </div>
    </div>`;
  }

  // 文明头部（map-badge 内容随模式变化）
  function civHead(c, s, badgeLabel, badgeName) {
    return `<div class="civ-head">
      <img src="${emblem(c.key)}" onerror="this.style.visibility='hidden'" alt="">
      <div>
        <h2 class="ch-name">${c.name}<span class="ch-en">${c.key}</span></h2>
        <div>
          ${c.type ? `<span class="ch-type">${esc(c.type)}</span>` : ''}
          ${s.tier ? `<span class="ch-tier">强度 ${esc(s.tier)}</span>` : ''}
        </div>
      </div>
      <div class="map-badge"><div class="mb-label">${esc(badgeLabel)}</div><div class="mb-name">${esc(badgeName)}</div></div>
    </div>`;
  }
  // 威胁 + 军事概览 + 关键科技 + 文明加成（两模式共用）
  function threatCard(c, s) {
    const sigChips = (s.sig || []).map(x => `<span class="sig-chip">${esc(x)}</span>`).join('');
    return `<div class="card threat">
      <h2>🛡️ 对面玩「${c.name}」会怎么打你</h2>
      <p>${esc(s.threat || '暂无')}</p>
      ${sigChips ? `<div class="sig">标志兵种：${sigChips}</div>` : ''}
    </div>`;
  }
  function infoCards(c) {
    return `
      <div class="card"><h2>📊 精简科技树 · 军事概览</h2>${milOverview(c)}</div>
      <div class="card"><h2>🔑 关键科技（决定强弱）</h2>${keyTechs(c)}</div>
      <div class="card"><h2>📜 文明加成（游戏内官方文本）</h2><div class="bonus-body">${c.bonusHtml || '—'}</div></div>`;
  }
  function wireRecs(R) {
    R.querySelectorAll('.rec-head').forEach(h => {
      h.onclick = () => {
        const rec = h.parentElement;
        rec.classList.toggle('open');
        h.querySelector('.rec-toggle').textContent = rec.classList.contains('open') ? '收起 ▴' : '展开攻略 ▾';
      };
    });
    const first = R.querySelector('.rec'); if (first) first.querySelector('.rec-head').click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function render() {
    $('empty').classList.add('hidden');
    $('result').classList.remove('hidden');
    if (curMode === 'team') return renderTeam();
    return renderSolo();
  }

  function renderSolo() {
    const c = D.civs[curCiv], s = ST[curCiv] || {};
    const R = $('result');
    const strong = (s.strong || []).map(x => `<li>${esc(x)}</li>`).join('');
    const weak = (s.weak || []).map(x => `<li>${esc(x)}</li>`).join('');
    const recs = (s.maps && s.maps[curMap]) ? s.maps[curMap] : [];
    const recHtml = recs.length ? recs.map(recCard).join('')
      : '<div style="color:var(--dim)">该地图暂无专门推荐，可参考“军事概览”按强势兵种自由发挥。</div>';

    R.innerHTML = `
      ${civHead(c, s, '当前地图', MAP_CN[curMap])}
      ${s.pos ? `<div class="card bar-accent"><b style="color:var(--gold)">一句话定位：</b>${esc(s.pos)}</div>` : ''}
      ${threatCard(c, s)}
      <div class="card recs">
        <h2>⚔️ 我方用「${c.name}」· ${MAP_CN[curMap]}推荐打法 <span class="tag">点卡片展开开局攻略</span></h2>
        ${recHtml}
      </div>
      ${(strong || weak) ? `<div class="card"><h2>⚖️ 强点 / 短板</h2><div class="sw-grid">
        <div class="sw-box sw-strong"><div class="sw-t">✔ 强点</div><ul>${strong||'<li>—</li>'}</ul></div>
        <div class="sw-box sw-weak"><div class="sw-t">✘ 短板</div><ul>${weak||'<li>—</li>'}</ul></div>
      </div></div>` : ''}
      ${infoCards(c)}
    `;
    wireRecs(R);
  }

  function renderTeam() {
    const c = D.civs[curCiv], s = ST[curCiv] || {}, t = TM[curCiv] || { best: '皆可', why: '' };
    const R = $('result');
    const posObj = t[curPos];
    const fallbackBo = curPos === 'pocket' ? 'pocket_knights' : 'flank_archers';
    const bo = posObj ? posObj.bo : fallbackBo;
    const tip = posObj ? posObj.tip
      : `该文明没做专属${POS_CN[curPos]}攻略，按通用${POS_CN[curPos]}打法即可（更推荐位置：${t.best}）。`;
    // 选的位置是否契合
    const fit = (t.best === POS_CN[curPos]) || t.best === '皆可';
    const fitTag = fit
      ? `<span class="pos-fit good">✔ 适合${POS_CN[curPos]}</span>`
      : `<span class="pos-fit bad">⚠ 更适合${t.best}</span>`;
    const rec = { bo, title: BO[bo] ? BO[bo].name : '', why: '', note: tip, noteLabel: '本文明位置打法' };

    R.innerHTML = `
      ${civHead(c, s, '团队位置', POS_CN[curPos] + (curPos === 'pocket' ? ' / pocket' : ' / flank'))}

      <div class="card team-pos bar-accent">
        <h2>🧭 团队定位：${esc(t.best)} ${fitTag}</h2>
        <p style="color:var(--muted);font-size:14px;margin:0">${esc(t.why || '')}</p>
        <div class="pos-guide">${esc(POS_GUIDE[curPos])}</div>
      </div>

      <div class="card team-bonus-card">
        <h2>🤝 团队加成（你能带给队伍的）</h2>
        <div class="tb-text">${esc(c.teamBonus || '（无团队加成数据）')}</div>
      </div>

      <div class="card recs">
        <h2>⚔️ ${c.name} · 打「${POS_CN[curPos]}」推荐 <span class="tag">点卡片展开开局攻略</span></h2>
        ${recCard(rec, 0)}
      </div>

      ${threatCard(c, s)}
      ${infoCards(c)}
    `;
    wireRecs(R);
  }
})();
