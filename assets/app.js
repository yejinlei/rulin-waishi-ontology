/* 《儒林外史》本体论站 · 渲染内核
 * 页面只保留骨架（导航 + <main id="main-content">），
 * 全部内容由本文件按需 fetch data/*.json 后渲染——数据不写进 HTML。
 * 参考 yejinlei 数字园林 / 三国演义深度本体论 的体例：多页面 + data 层 + app.js。
 */
(function () {
  'use strict';

  /* ---------------- 工具 ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const _cache = {};
  async function J(name) {
    if (_cache[name]) return _cache[name];
    const res = await fetch('data/' + name, { cache: 'no-cache' });
    if (!res.ok) throw new Error(name + ' HTTP ' + res.status);
    const d = await res.json();
    _cache[name] = d;
    return d;
  }

  const mount = (html) => { const m = $('#main-content'); m.innerHTML = html; return m; };
  const chartBox = (id, h) => `<div class="chart"><div id="${id}" style="height:${h}px"></div></div>`;
  const sec = (t, en) => `<section><h2 class="section-title">${esc(t)}<span class="en">${esc(en || '')}</span></h2>`;

  function mkChart(id, opt) {
    const node = document.getElementById(id);
    if (!node || !window.echarts) return null;
    const c = echarts.init(node, null, { renderer: 'canvas' });
    c.setOption(opt);
    if (window.ResizeObserver) new ResizeObserver(() => c.resize()).observe(node.parentElement || node);
    else window.addEventListener('resize', () => c.resize());
    return c;
  }

  const CN = { '零': 0, '〇': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '百': 100 };
  function cn2num(s) {
    let n = 0, sec = 0;
    for (const ch of s) {
      const v = CN[ch]; if (v == null) continue;
      if (v === 10 || v === 100) { if (sec === 0) sec = 1; n += sec * v; sec = 0; }
      else sec = v;
    }
    return n + sec;
  }

  /* ---------------- 导航 ---------------- */
  async function buildNav() {
    const site = await J('site.json');
    const cur = document.body.dataset.page || 'home';
    const box = $('#topnav-links');
    if (box) box.innerHTML = site.nav.map((n) =>
      `<a href="${n.href}"${n.key === cur ? ' class="active"' : ''}>${esc(n.label)}</a>`).join('');
    const curLabel = (site.nav.find((n) => n.key === cur) || {}).label;
    if (curLabel) document.title = site.meta.title + ' · ' + curLabel;
    return site;
  }

  /* ---------------- 首页 · 导论总览 ---------------- */
  async function home() {
    const [site, ent, ch, ed, facs] = await Promise.all([J('site.json'), J('entities.json'), J('chapters.json'), J('editions.json'), J('facsimile.json')]);
    const m = site.meta, st = site.stats;

    const kpis = [
      ['56', '回', '全书回目'], ['58', '位', '登场人物'], ['51', '条', '关系边'],
      ['15', '个', '版本节点'], [String(facs.stats.volumes), '册', '公版影印'], ['8', '轴', '主题维度'], ['6', '类', '顶层实体']
    ].map(([v, u, k]) => `<div class="kpi"><div class="v">${v}<small>${u}</small></div><div class="k">${k}</div></div>`).join('');

    const axisCards = site.axes.map((a) => `
      <div class="card axis-card" style="--ax:${a.color}">
        <div class="no">${esc(a.n)}</div>
        <h3>${esc(a.name)}<span class="tag">${esc(a.tag)}</span></h3>
        <p>${esc(a.desc)}</p>
        <div class="chips">${a.chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
      </div>`).join('');

    const unitBand = ch.hui.map((h) => {
      const no = h[0];
      const u = ch.units.find((x) => no >= x.from && no <= x.to) || {};
      return `<div title="第${no}回 ${esc(h[1])} ${esc(h[2])}" style="flex:1;height:44px;background:${u.color || '#ddd2bf'};opacity:${0.55 + (no % 3) * 0.15}"></div>`;
    }).join('');

    const unitCards = ch.units.map((u) => `
      <div class="card" style="border-top:4px solid ${u.color}">
        <h3>${esc(u.name)}</h3>
        <p>${esc(u.desc)}</p>
        <div class="chips"><span class="chip">第 ${u.from}–${u.to} 回</span></div>
      </div>`).join('');

    const exCards = ch.excerpts.map((e) => `
      <div class="card">
        <h3>${esc(e.title)}</h3>
        <p style="color:var(--ink-3);font-size:13px">${esc(e.src)}</p>
        <p style="margin-top:8px">${esc(e.text)}</p>
        <p style="margin-top:8px;color:var(--dian);font-size:14px">${esc(e.view)}</p>
      </div>`).join('');

    const facCards = facs.items.map((it) => `
      <div class="card">
        <h3>${esc(it.name)}<span class="tag">${esc(it.era)}</span></h3>
        <p style="color:var(--ink-3);font-size:13px">${esc(it.scope)}　·　${esc(it.license)}</p>
        <div style="display:flex;gap:12px;margin:10px 0;align-items:flex-start">
          <img src="${esc(it.dir)}/page_001.jpg" alt="${esc(it.short)} 书影" loading="lazy"
               style="width:108px;border:1px solid var(--line);border-radius:3px">
          <p style="margin:0;font-size:14px">${esc(it.highlights[0])}</p>
        </div>
        <p style="margin-top:10px">
          <a class="btn zhu" href="facsimile.html#pdf">在线阅览 PDF</a>
          <a class="btn" href="${esc(it.pdf)}" target="_blank" rel="noopener">PDF 原书</a>
          <a class="btn" href="facsimile.html">逐页图像</a>
        </p>
      </div>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">数字园林 · 一册一山河</span>
        <h1>${esc(m.title)}<span class="seal">儒</span></h1>
        <p class="sub">RULIN WAISHI · DEEP ONTOLOGY</p>
        <p class="intro">${esc(m.author)}（${esc(m.era)}）· ${esc(m.gist)}
          本站以“文献—本体—主题”三线贯通，用 <strong>六轴 · 七层 · N 实例</strong> 的正交本体重构儒林世界，
          数据全部外置为 JSON，页面按需读取渲染。</p>
      </header>

      ${sec('关键数据', 'At a Glance')}
        <div class="kpis">${kpis}</div>
      </section>

      ${sec('六轴本体 · 总览', 'Six Axes')}
        <p class="section-note">六个正交维度回答六类互不重叠的问题：怎么写、写了谁、谁连谁、在哪里、凭什么、为什么。</p>
        <div class="grid g3 reveal">${axisCards}</div>
      </section>

      ${sec('八类儒林群像', 'Figure Types')}
        <div class="grid g2">
          ${chartBox('cTypes', 340)}
          ${chartBox('cPlace', 340)}
        </div>
      </section>

      ${sec('叙事单元 · 五十六回色带', 'Narrative Units')}
        <p class="section-note">全书按“连环短篇”结成十二个叙事单元，以“递入”衔接、以“互见”补足。色带每格为一回，悬停可见回目。</p>
        <div style="display:flex;gap:2px;border-radius:4px;overflow:hidden;margin-bottom:20px">${unitBand}</div>
        <div id="unitAcc"></div>
      </section>

      ${sec('名段速览', 'Signature Passages')}
        <div class="grid g2 reveal">${exCards}</div>
      </section>

      ${sec('版本研究', 'Editions')}
        <div class="timeline" id="tlMini"></div>
      </section>

      ${sec('古本影印 · 在线阅览', 'Facsimile Reader')}
        <p class="section-note">公版早期刊本的影印件已收入站内共 ${facs.stats.volumes} 册、${facs.stats.pages} 页：关西大学《增補齊省堂全圖儒林外史》全六卷（CC0）与日本国立国会图书馆藏明治训点本首卷（PDM），既可按图像逐页翻阅，也可不下载、直接在线打开 PDF 原书。</p>
        <div class="grid g2 reveal">${facCards}</div>
      </section>
    `);

    // 图表
    mkChart('cTypes', {
      tooltip: {},
      grid: { left: 90, right: 24, top: 16, bottom: 24 },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: ent.types.map((t) => t.name), axisLabel: { fontSize: 13 } },
      series: [{
        type: 'bar', barWidth: '58%',
        data: ent.types.map((t) => ({ value: t.n, itemStyle: { color: t.color, borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: 'right', fontSize: 12 }
      }]
    });
    mkChart('cPlace', {
      tooltip: { valueFormatter: (v) => v + ' 次' },
      radar: {
        indicator: ent.places.map((p) => ({ name: p.name, max: 160 })),
        radius: '66%', axisName: { fontSize: 12, color: '#5b5348' }
      },
      series: [{
        type: 'radar',
        areaStyle: { opacity: 0.25 }, lineStyle: { color: '#a8322d', width: 2 },
        itemStyle: { color: '#a8322d' },
        data: [{ value: ent.places.map((p) => p.n), name: '出现次数' }]
      }]
    });

    // 叙事单元折叠
    const acc = ch.units.map((u) => `
      <details>
        <summary><span class="badge2" style="background:${u.color}">${u.from}–${u.to}</span>${esc(u.name)}</summary>
        <div class="dbody">${esc(u.desc)}
          <div style="margin-top:10px">${ch.hui.filter((h) => h[0] >= u.from && h[0] <= u.to)
        .map((h) => `<div style="font-size:14px;padding:2px 0">第${h[0]}回 <b>${esc(h[1])}</b> ${esc(h[2])}</div>`).join('')}</div>
        </div>
      </details>`).join('');
    $('#unitAcc').innerHTML = acc;

    // 版本 mini 时间轴
    $('#tlMini').innerHTML = ed.editions.map((e) => `
      <div class="tl-item">
        <div class="era">${esc(e.era)}</div>
        <div class="nm">${esc(e.name)}　<span style="font-size:12px;color:var(--ink-3)">${esc(e.hui)} 回</span></div>
        <div class="nt">${esc(e.note)}</div>
      </div>`).join('');
  }

  /* ---------------- 本体架构 ---------------- */
  async function ontology() {
    const [on, ent, rel, tp, cm] = await Promise.all([J('ontology.json'), J('entities.json'), J('relations.json'), J('topics.json'), J('commentary.json')]);
    const om = on.meta;

    const layers = on.layers.map((l) => `
      <div class="layer">
        <div class="lid">${esc(l.id)}</div>
        <div class="lbody">
          <div class="lname">${esc(l.name)}<span class="len">${esc(l.en)}</span></div>
          <p>${esc(l.desc)}</p>
          <div class="covers">${l.covers.map((c) => `<span>${esc(c)}</span>`).join('')}</div>
        </div>
      </div>`).join('');

    // 轴 × 层 矩阵
    const lid = on.layers.map((l) => l.id);
    const matrix = on.axes.map((a) => `
      <tr>
        <th style="color:${a.color}">${esc(a.n)} ${esc(a.name)}</th>
        ${lid.map((x) => `<td style="text-align:center">${a.layerSpan.includes(x) ? '<span style="color:' + a.color + ';font-weight:800">●</span>' : '<span style="color:#ddd2bf">·</span>'}</td>`).join('')}
      </tr>`).join('');

    const axisCards = on.axes.map((a) => `
      <div class="card axis-card" style="--ax:${a.color}">
        <div class="no">${esc(a.no)}</div>
        <h3>${esc(a.name)}<span class="tag">${esc(a.en)}</span></h3>
        <p>${esc(a.desc)}</p>
        <div class="chips">${a.keyClasses.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
      </div>`).join('');

    const classes = on.classes.map((c) => `
      <details>
        <summary><span class="badge2">${esc(c.id)}</span>${esc(c.name)}${c.sup ? ` <span style="font-size:12px;color:var(--ink-3)">⊂ ${esc(c.sup)}</span>` : ''}</summary>
        <div class="dbody">
          <div style="margin-bottom:6px"><span class="chip">轴 ${esc(c.axis)}</span> <span class="chip">层 ${esc(c.layer)}</span>${c.count != null ? ` <span class="chip">实例 ${c.count}</span>` : ''}</div>
          <p>${esc(c.desc || '')}</p>
          ${c.sub ? `<div style="margin-top:8px"><b style="font-size:13.5px">子类：</b>${c.sub.map((s) => `<span class="chip" style="margin:3px 4px 0 0">${esc(s)}</span>`).join('')}</div>` : ''}
          ${c.dataProps ? `<div style="margin-top:8px"><b style="font-size:13.5px">数据属性：</b>${c.dataProps.map((s) => `<span class="chip" style="margin:3px 4px 0 0">${esc(s)}</span>`).join('')}</div>` : ''}
        </div>
      </details>`).join('');

    const opRows = on.objectProperties.map((p) => `
      <tr><td><b>${esc(p.name)}</b><br><span style="font-size:12px;color:var(--ink-3)">${esc(p.en)}</span></td>
      <td>${esc(p.dom)} → ${esc(p.range)}</td>
      <td><span class="chip">${esc(p.layer)}</span></td>
      <td>${p.items.map((i) => `<span class="chip" style="margin:2px 3px 0 0">${esc(i)}</span>`).join('')}</td></tr>`).join('');

    const dpRows = on.datatypeProperties.map((p) => `
      <tr><td><b>${esc(p.name)}</b></td><td>${esc(p.id)}</td><td>${esc(p.dom)}</td><td>${esc(p.range)}</td></tr>`).join('');

    const figChips = ent.types.map((t) => `<span class="chip" style="border-color:${t.color};color:${t.color}">${esc(t.name)} · ${t.n}</span>`).join('');
    const cmtChips = cm.commentators.map((c) => `<span class="chip">${esc(c.full)}</span>`).join('');
    const thChips = tp.theme_total ? Object.keys(tp.theme_total).map((k) => `<span class="chip">${esc(k)}</span>`).join('') : '';
    const claimCards = on.vocabularies.claimLevel.terms.map((t) => `
      <div class="card"><h3>${esc(t.label)}</h3><p>${esc(t.desc)}</p></div>`).join('');
    const relChips = on.vocabularies.relationKind.terms.map((t) => `<span class="chip">${esc(t.label)}</span>`).join('');

    const tripleRows = on.triples.map((t) => `
      <tr><td>${esc(t.s)}</td><td>${esc(t.p)}</td><td>${esc(t.o)}</td><td><span class="chip">${esc(t.axis)}</span></td><td style="color:var(--ink-3)">${esc(t.note || '')}</td></tr>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">本体规范 · TBox</span>
        <h1>本体架构<span class="seal">本</span></h1>
        <p class="sub">${esc(om.architecture)}</p>
        <p class="intro">${esc(om.scope)}</p>
      </header>

      ${sec('架构总纲', 'Architecture')}
        <div class="grid g4 reveal">
          <div class="kpi"><div class="v">6<small>轴</small></div><div class="k">横向分类维度</div></div>
          <div class="kpi"><div class="v">7<small>层</small></div><div class="k">纵向抽象阶梯</div></div>
          <div class="kpi"><div class="v">${on.classes.length}<small>类</small></div><div class="k">顶层与子类</div></div>
          <div class="kpi"><div class="v">${on.objectProperties.reduce((s, p) => s + p.items.length, 0)}<small>项</small></div><div class="k">对象属性取值</div></div>
        </div>
        <p class="section-note" style="margin-top:14px">${esc(om.formalism)}　叙述时间跨度：${esc(om.storySpan)}。</p>
      </section>

      ${sec('七层抽象阶梯', 'Seven Layers')}
        ${layers}
      </section>

      ${sec('六轴 × 七层 矩阵', 'Axis × Layer')}
        <p class="section-note">轴回答“横向属于哪一类”，层回答“纵向处于哪一抽象级”，二者独立取值、正交分离。</p>
        <table><thead><tr><th>轴 \\ 层</th>${lid.map((x) => `<th style="text-align:center">${esc(x)}</th>`).join('')}</tr></thead>
        <tbody>${matrix}</tbody></table>
      </section>

      ${sec('七轴释义', 'Axis Definitions')}
        <div class="grid g3 reveal">${axisCards}</div>
      </section>

      ${sec('类与子类', 'Classes')}
        ${classes}
      </section>

      ${sec('对象属性', 'Object Properties')}
        <table><thead><tr><th>属性</th><th>定义域 → 值域</th><th>层</th><th>取值</th></tr></thead><tbody>${opRows}</tbody></table>
      </section>

      ${sec('数据属性', 'Datatype Properties')}
        <table><thead><tr><th>名称</th><th>标识</th><th>宿主类</th><th>类型</th></tr></thead><tbody>${dpRows}</tbody></table>
      </section>

      ${sec('受控词表', 'Vocabularies')}
        <p class="section-note">形象类型（八类儒林群像）</p>
        <div class="chips" style="margin-bottom:18px">${figChips}</div>
        <p class="section-note">主题轴（八大主题）</p>
        <div class="chips" style="margin-bottom:18px">${thChips}</div>
        <p class="section-note">关系类型（人物—人物）</p>
        <div class="chips" style="margin-bottom:18px">${relChips}</div>
        <p class="section-note">评点家（九家）</p>
        <div class="chips" style="margin-bottom:18px">${cmtChips}</div>
        <p class="section-note">结论三级</p>
        <div class="grid g3 reveal">${claimCards}</div>
      </section>

      ${sec('三元组样例', 'Triples')}
        <table><thead><tr><th>主体</th><th>谓语</th><th>客体</th><th>轴</th><th>注</th></tr></thead><tbody>${tripleRows}</tbody></table>
      </section>
    `);
  }

  /* ---------------- 儒林图谱 ---------------- */
  async function graph() {
    const [ent, rel] = await Promise.all([J('entities.json'), J('relations.json')]);
    const tmap = {}; ent.types.forEach((t) => { tmap[t.id] = t; });
    const pmap = {}; ent.people.forEach((p) => { pmap[p.id] = p; });

    const cats = ent.types.map((t) => ({ name: t.name, itemStyle: { color: t.color } }));
    const nodes = ent.people.map((p) => ({
      id: p.id, name: p.name, value: p.size || 10,
      symbolSize: Math.max(14, Math.min(46, (p.size || 10) * 0.75)),
      category: ent.types.findIndex((t) => t.id === p.type),
      label: { show: (p.size || 0) >= 34 }
    }));
    const links = rel.edges.filter((e) => pmap[e[0]] && pmap[e[1]]).map((e) => ({
      source: e[0], target: e[1], kind: e[2],
      lineStyle: { width: 1.2, curveness: 0.08, color: '#c9bfa8' }
    }));

    const list = ent.people.slice().sort((a, b) => (b.size || 0) - (a.size || 0))
      .map((p) => `<button data-id="${p.id}">${esc(p.name)}</button>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">人物谱系轴 · 社会关系轴</span>
        <h1>儒林图谱<span class="seal">谱</span></h1>
        <p class="sub">FIGURE RELATION NETWORK</p>
        <p class="intro">${ent.people.length} 位人物、${rel.edges.length} 条关系边，按八类形象着色。点击节点或右侧人物索引，查看小传与关系。</p>
      </header>

      ${sec('关系网络', 'Network')}
        <div class="split">
          ${chartBox('cGraph', 620)}
          <div>
            <div class="sidebar">
              <h4>人物索引（按出场权重）</h4>
              <div class="plist" id="plist">${list}</div>
            </div>
            <div id="detail"><div class="empty">点选一位人物，查看其小传与关联。</div></div>
          </div>
        </div>
      </section>

      ${sec('关系维度', 'Relation Dimensions')}
        <div class="grid g2 reveal">
          ${rel.dimensions.map((d) => `<div class="card"><h3>${esc(d.t)}</h3><div class="chips">${d.items.map((i) => `<span class="chip">${esc(i)}</span>`).join('')}</div></div>`).join('')}
        </div>
      </section>
    `);

    const chart = mkChart('cGraph', {
      tooltip: {
        formatter: (x) => x.dataType === 'edge' ? `${esc(x.data.kind)}` : `${esc(x.data.name)}`
      },
      legend: [{ data: cats.map((c) => c.name), bottom: 0, textStyle: { fontSize: 12 } }],
      series: [{
        type: 'graph', layout: 'force', roam: true, draggable: true,
        categories: cats, data: nodes, links: links,
        force: { repulsion: 220, edgeLength: [60, 140], gravity: 0.08 },
        emphasis: { focus: 'adjacency', label: { show: true } },
        lineStyle: { opacity: 0.7 }
      }]
    });

    function showDetail(p) {
      const t = tmap[p.type] || {};
      const rels = rel.edges.filter((e) => e[0] === p.id || e[1] === p.id)
        .map((e) => {
          const other = e[0] === p.id ? pmap[e[1]] : pmap[e[0]];
          return other ? `<span class="chip">${esc(e[2])} · ${esc(other.name)}</span>` : '';
        }).join('');
      $('#detail').innerHTML = `
        <div class="pname serif" style="font-size:19px;font-weight:800">${esc(p.name)}</div>
        <div style="margin:6px 0"><span class="chip" style="border-color:${t.color || '#999'};color:${t.color || '#999'}">${esc(t.name || '')}</span>
          <span class="chip">第 ${esc(p.ch)} 回登场</span>${p.native ? `<span class="chip">${esc(p.native)}</span>` : ''}</div>
        <div style="color:var(--dian);font-weight:700;font-size:14px">${esc(p.role || '')}</div>
        <p style="font-size:14.5px;margin:8px 0 0">${esc(p.bio || '')}</p>
        ${rels ? `<div style="margin-top:10px"><b style="font-size:13.5px">关联：</b><div class="chips" style="margin-top:6px">${rels}</div></div>` : ''}`;
    }
    if (chart) chart.on('click', (p) => { if (p.dataType === 'node' && pmap[p.data.id]) showDetail(pmap[p.data.id]); });
    $('#plist').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const p = pmap[b.dataset.id]; if (!p) return;
      showDetail(p);
      if (chart) { chart.dispatchAction({ type: 'highlight', name: p.name }); }
    });
  }

  /* ---------------- 人物志 ---------------- */
  async function people() {
    const ent = await J('entities.json');
    const tmap = {}; ent.types.forEach((t) => { tmap[t.id] = t; });

    const tags = `<button class="ftag" data-t="all" aria-pressed="true">全部 ${ent.people.length}</button>` +
      ent.types.map((t) => `<button class="ftag" data-t="${t.id}" aria-pressed="false"
        style="--c:${t.color}">${esc(t.name)} ${ent.people.filter((p) => p.type === t.id).length}</button>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">人物谱系轴</span>
        <h1>人物志<span class="seal">人</span></h1>
        <p class="sub">DRAMATIS PERSONAE</p>
        <p class="intro">全书 58 位人物，按对待功名富贵的姿态分为八类。可按形象筛选、按姓名检索。</p>
      </header>
      ${sec('人物索引', 'Index')}
        <div class="filters">
          <input type="search" id="q" placeholder="输入姓名或身份检索…">
          ${tags}
        </div>
        <div class="grid g3 reveal" id="plist"></div>
      </section>
    `);

    let flt = 'all', kw = '';
    function render() {
      const list = ent.people.filter((p) =>
        (flt === 'all' || p.type === flt) &&
        (!kw || (p.name + p.role + (p.native || '') + (p.alias || '')).includes(kw)));
      $('#plist').innerHTML = list.length ? list.map((p) => {
        const t = tmap[p.type] || {};
        return `<div class="card person-card">
          <div class="pname">${esc(p.name)}${p.alias ? `<span style="font-size:12px;color:var(--ink-3)">　${esc(p.alias)}</span>` : ''}</div>
          <div class="pmeta"><span class="chip" style="border-color:${t.color};color:${t.color}">${esc(t.name || '')}</span> 第 ${esc(p.ch)} 回</div>
          <div class="prole">${esc(p.role || '')}${p.native ? '　·　' + esc(p.native) : ''}</div>
          <div class="pbio">${esc(p.bio || '')}</div>
        </div>`;
      }).join('') : '<div class="notice">没有匹配的人物。</div>';
    }
    $('#q').addEventListener('input', (e) => { kw = e.target.value.trim(); render(); });
    $$('.ftag').forEach((b) => b.addEventListener('click', () => {
      flt = b.dataset.t;
      $$('.ftag').forEach((x) => { x.setAttribute('aria-pressed', String(x === b)); x.style.color = x === b ? '#fff' : (x.dataset.t === 'all' ? '' : (tmap[x.dataset.t] || {}).color); x.style.background = x === b ? (x.dataset.t === 'all' ? 'var(--dian)' : (tmap[x.dataset.t] || {}).color) : ''; });
      render();
    }));
    render();
  }

  /* ---------------- 回目结构 ---------------- */
  async function chapters() {
    const ch = await J('chapters.json');
    const band = ch.hui.map((h) => {
      const u = ch.units.find((x) => h[0] >= x.from && h[0] <= x.to) || {};
      return `<div title="第${h[0]}回 ${esc(h[1])} ${esc(h[2])}" style="flex:1;height:52px;background:${u.color};opacity:.72"></div>`;
    }).join('');

    const acc = ch.units.map((u) => `
      <details>
        <summary><span class="badge2" style="background:${u.color}">第 ${u.from}–${u.to} 回</span>${esc(u.name)}</summary>
        <div class="dbody">
          <p>${esc(u.desc)}</p>
          <table style="margin-top:10px"><thead><tr><th style="width:70px">回次</th><th>上句</th><th>下句</th></tr></thead><tbody>
          ${ch.hui.filter((h) => h[0] >= u.from && h[0] <= u.to).map((h) => `<tr><td>${h[0]}</td><td>${esc(h[1])}</td><td>${esc(h[2])}</td></tr>`).join('')}
          </tbody></table>
        </div>
      </details>`).join('');

    const ex = ch.excerpts.map((e) => `
      <div class="card">
        <h3>${esc(e.title)}</h3>
        <p style="color:var(--ink-3);font-size:13px">${esc(e.src)}</p>
        <p style="margin-top:8px">${esc(e.text)}</p>
        <p style="margin-top:8px;color:var(--dian);font-size:14px">${esc(e.view)}</p>
      </div>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">回目叙事轴</span>
        <h1>回目结构<span class="seal">回</span></h1>
        <p class="sub">56 CHAPTERS · 12 UNITS</p>
        <p class="intro">五十六回结成十二个叙事单元。结构“虽云长篇，颇同短制”，以“递入”衔接、以“互见”补足。</p>
      </header>
      ${sec('五十六回色带', 'Chapter Band')}
        <div style="display:flex;gap:2px;border-radius:4px;overflow:hidden;margin-bottom:18px">${band}</div>
        <div class="chips">${ch.units.map((u) => `<span class="chip dot" style="color:${u.color}">■ ${esc(u.name)}</span>`).join('')}</div>
      </section>
      ${sec('十二个叙事单元', 'Twelve Units')}
        ${acc}
      </section>
      ${sec('名篇名段', 'Excerpts')}
        <div class="grid g2 reveal">${ex}</div>
      </section>
    `);
  }

  /* ---------------- 版本研究 ---------------- */
  async function editions() {
    const [ed, va] = await Promise.all([J('editions.json'), J('variants.json')]);
    const em = ed.meta;

    const tl = ed.editions.map((e) => `
      <div class="tl-item">
        <div class="era">${esc(e.era)}</div>
        <div class="nm">${esc(e.no)}　${esc(e.name)}　<span style="font-size:12px;color:var(--ink-3)">${esc(e.hui)} 回 · ${esc(e.reform)}</span></div>
        <div class="nt">${esc(e.note)}</div>
      </div>`).join('');

    const featRows = ed.editions.map((e) => `
      <tr><td style="text-align:center">${esc(e.no)}</td><td>${esc(e.era)}</td><td><b>${esc(e.name)}</b></td>
      <td>${esc(e.carrier)}</td><td style="text-align:center">${esc(e.hui)}</td><td>${esc(e.status)}</td>
      <td>${esc(e.commentary)}</td><td>${esc(e.series)}</td></tr>`).join('');

    const relRows = ed.relations.map((r) => `
      <tr><td>${esc(r.from)}</td><td><span class="chip">${esc(r.type)}</span></td><td>${esc(r.to)}</td>
      <td style="color:var(--ink-3)">${esc(r.note)}</td></tr>`).join('');

    const debateCards = ed.debates.map((d) => `
      <div class="card">
        <h3>${esc(d.q)}</h3>
        <p>${esc(d.intro)}</p>
        <table style="margin-top:8px"><thead><tr><th>主张</th><th>出处</th><th>实况</th></tr></thead><tbody>
        ${d.points.map((p) => `<tr><td><b>${esc(p.claim)}</b></td><td>${esc(p.src)}</td><td>${esc(p.state)}</td></tr>`).join('')}
        </tbody></table>
        <p style="margin-top:8px;color:var(--dian);font-size:14px">${esc(d.conclusion)}</p>
      </div>`).join('');

    const cmCards = ed.commentary.map((c) => `
      <div class="card"><h3>${esc(c.name)}<span class="tag">${esc(c.era)}</span></h3><p>${esc(c.note)}</p></div>`).join('');

    const dl = ed.texts.map((t) => `
      <div class="card">
        <h3>${esc(t.name)}</h3>
        <p>${esc(t.note || '')}</p>
        <div class="chips">
          <span class="chip">${esc(t.hui)} 回</span>
          <span class="chip">${(t.cjk / 10000).toFixed(1)} 万汉字</span>
          <span class="chip">${esc(t.script)}</span>
          ${t.src ? `<span class="chip">${esc(t.src)}</span>` : ''}
        </div>
        <p style="margin-top:12px"><a class="btn" href="data/text/${encodeURIComponent(t.file)}" download>下载全文</a></p>
      </div>`).join('');

    const avRows = ed.availability.map((a) => `
      <tr><td><b>${esc(a.name)}</b></td><td>${esc(a.fulltext)}</td><td>${esc(a.facsimile)}</td><td>${esc(a.holding)}</td></tr>`).join('');

    const yx = va.variant_summary.yixing_top.slice(0, 26).map((it) => `
      <tr><td style="font-size:16px">${esc(it[0][0])}</td><td style="font-size:16px">${esc(it[0][1])}</td>
      <td style="text-align:right">${it[1]}</td></tr>`).join('');

    const segCards = va.variant_summary.chapters_with_segdiff.map((h) => {
      const c = va.by_chapter[String(h)];
      const seg = c.segdiff.map((s) => `<p style="margin-top:8px"><span class="chip">${s[0] === 'insert' ? '见古今本多出' : '5000言本多出'}</span><br>${esc(s[1].slice(0, 150))}</p>`).join('');
      return `<div class="card"><h3>第 ${h} 回</h3><p style="color:var(--ink-3);font-size:13px">两本于此回有整段性差异</p>${seg}</div>`;
    }).join('');

    mount(`
      <header class="hero">
        <span class="badge">文献版本轴</span>
        <h1>版本研究<span class="seal">版</span></h1>
        <p class="sub">EDITIONS · TEXTUAL CRITICISM</p>
        <p class="intro">${esc(em.abstract)}</p>
      </header>

      ${sec('版本研究概览', 'At a Glance')}
        <div class="kpis">
          <div class="kpi"><div class="v">${ed.editions.length}<small>个</small></div><div class="k">版本节点</div></div>
          <div class="kpi"><div class="v">4<small>说</small></div><div class="k">回数之争</div></div>
          <div class="kpi"><div class="v">${ed.commentary.length}<small>家</small></div><div class="k">评点系统</div></div>
          <div class="kpi"><div class="v">${va.texts.length}<small>种</small></div><div class="k">数字全文</div></div>
        </div>
        <p class="section-note" style="margin-top:14px">${esc(em.method)}</p>
      </section>

      ${sec('版本源流时间轴', 'Timeline')}
        <div class="timeline">${tl}</div>
      </section>

      ${sec('版本特征矩阵', 'Attributes')}
        <p class="section-note">每个版本节点登记载体、回数、存佚、藏地、评点与所属系统，构成版本本体的属性层。</p>
        <table><thead><tr><th>序</th><th>年代</th><th>版本</th><th>载体</th><th>回数</th><th>存佚</th><th>评点</th><th>系统</th></tr></thead><tbody>${featRows}</tbody></table>
      </section>

      ${sec('谱系派生关系', 'Lineage')}
        <p class="section-note">版本之间的覆刻、增订、增补、会校关系，是版本本体里的对象属性实例。</p>
        <table><thead><tr><th>源头</th><th>关系</th><th>对象</th><th>说明</th></tr></thead><tbody>${relRows}</tbody></table>
      </section>

      ${sec('版本研究专题', 'Debates')}
        <div class="grid g2 reveal">${debateCards}</div>
      </section>

      ${sec('评点系统', 'Commentary')}
        <div class="grid g2 reveal">${cmCards}</div>
      </section>

      ${sec('数字全文实测对照', 'Compared Texts')}
        <p class="section-note">三份可获取的全文：两份简体五十六回全，一份繁体且残缺。逐回汉字数对照，可见规模相埒而文字各有所本。</p>
        ${chartBox('cCmp', 440)}
      </section>

      ${sec('异文类型学', 'Variant Readings')}
        <p class="section-note">两简体本逐回比对，替换块共 ${va.variant_summary.rep_total} 处，其中异形字对 ${va.variant_summary.yixing_total} 处；下表列出高频异形字。</p>
        <div class="split">
          <table><thead><tr><th>5000言本</th><th>见古今本</th><th style="text-align:right">次数</th></tr></thead><tbody>${yx}</tbody></table>
          <div>${segCards}</div>
        </div>
      </section>

      ${sec('可获得全文的数字版本', 'Downloadable')}
        <div class="grid g3 reveal">${dl}</div>
      </section>

      ${sec('版本可得性矩阵', 'Availability')}
        <table><thead><tr><th>版本</th><th>数字全文</th><th>影印 / 馆藏</th><th>收藏</th></tr></thead><tbody>${avRows}</tbody></table>
      </section>
    `);

    const chs = Object.keys(va.by_chapter);
    mkChart('cCmp', {
      tooltip: { trigger: 'axis' },
      legend: { data: ['5000言本', '见古今本'], top: 0 },
      grid: { left: 60, right: 24, top: 40, bottom: 60 },
      xAxis: { type: 'category', data: chs, axisLabel: { fontSize: 11 } },
      yAxis: { type: 'value', name: '汉字数', nameTextStyle: { fontSize: 11 } },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 8 }],
      series: [
        { name: '5000言本', type: 'bar', data: chs.map((c) => va.by_chapter[c].cjk5000), itemStyle: { color: '#2c4a6e' } },
        { name: '见古今本', type: 'bar', data: chs.map((c) => va.by_chapter[c].cjkjg), itemStyle: { color: '#c1913c' } }
      ]
    });
  }

  /* ---------------- 主题分析 ---------------- */
  async function topics() {
    const [tp, st, ent] = await Promise.all([J('topics.json'), J('stats.json'), J('entities.json')]);
    const themes = Object.keys(tp.theme_total);
    const tmap = {}; ent.types.forEach((t) => { tmap[t.id] = t; });

    const bars = ['#a8322d', '#2c4a6e', '#4a6741', '#7c5a8c', '#c1913c', '#b03a2e', '#6d5b8c', '#2e7d78'];

    // 热力图数据
    const hm = [];
    themes.forEach((th, i) => {
      const arr = tp.theme_by_chapter[th] || {};
      for (let c = 1; c <= 56; c++) hm.push([c - 1, i, arr[String(c)] || 0]);
    });

    const bg20 = tp.bigrams.slice(0, 20);
    const pf = Object.keys(st.person_freq).map((k) => st.person_freq[k])
      .sort((a, b) => b.count - a.count).slice(0, 20);
    const pl = Object.keys(st.place_freq).map((k) => ({ name: k, n: st.place_freq[k] }))
      .sort((a, b) => b.n - a.n);

    const themeCards = themes.map((th, i) => `
      <div class="card" style="border-top:4px solid ${bars[i % bars.length]}">
        <h3>${esc(th)}</h3>
        <p style="font-family:var(--serif);font-size:28px;font-weight:800;color:${bars[i % bars.length]}">${tp.theme_total[th]}</p>
        <p>全书出现次数</p>
      </div>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">主题义理轴</span>
        <h1>主题分析<span class="seal">题</span></h1>
        <p class="sub">THEMATIC ANALYSIS</p>
        <p class="intro">“功名富贵”四字为一篇之骨，由此生发八大主题。以下以通文本统计，量化各主题的分布与强度。</p>
      </header>

      ${sec('八大主题轴', 'Themes')}
        <div class="grid g4 reveal">${themeCards}</div>
      </section>

      ${sec('主题强度', 'Theme Intensity')}
        ${chartBox('cTheme', 360)}
      </section>

      ${sec('主题 × 回目 热力图', 'Theme × Chapter')}
        <p class="section-note">纵向为八大主题，横向为五十六回；颜色越深，该主题在该回越浓。可见礼教孝节于第四十八回前后骤浓，诗酒风流聚于名士会集诸回。</p>
        <div class="chart-scroll"><div class="chart" style="min-width:820px"><div id="cHeat" style="height:340px"></div></div></div>
      </section>

      ${sec('高频语汇', 'Top Bigrams')}
        ${chartBox('cBi', 520)}
      </section>

      ${sec('人物出场频次', 'Character Frequency')}
        ${chartBox('cPf', 520)}
      </section>

      ${sec('地理出现频次', 'Place Frequency')}
        ${chartBox('cPl', 320)}
      </section>
    `);

    mkChart('cTheme', {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 100, right: 30, top: 16, bottom: 24 },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: themes, axisLabel: { fontSize: 13 } },
      series: [{
        type: 'bar', barWidth: '60%',
        data: themes.map((th, i) => ({ value: tp.theme_total[th], itemStyle: { color: bars[i % bars.length], borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: 'right', fontSize: 12 }
      }]
    });

    mkChart('cHeat', {
      tooltip: { formatter: (p) => `第 ${p.value[0] + 1} 回<br>${themes[p.value[1]]}：${p.value[2]}` },
      grid: { left: 96, right: 20, top: 16, bottom: 40 },
      xAxis: { type: 'category', data: Array.from({ length: 56 }, (_, i) => i + 1), name: '回', nameLocation: 'end', axisLabel: { fontSize: 9, interval: 4 } },
      yAxis: { type: 'category', data: themes, axisLabel: { fontSize: 12 } },
      visualMap: { min: 0, max: Math.max(1, ...hm.map((h) => h[2])), calculable: true, orient: 'horizontal', left: 'center', bottom: 0, inRange: { color: ['#f6f1e7', '#c1913c', '#a8322d'] } },
      series: [{ type: 'heatmap', data: hm, progressive: 2000, itemStyle: { borderColor: '#f6f1e7', borderWidth: 0.5 } }]
    });

    mkChart('cBi', {
      tooltip: {},
      grid: { left: 80, right: 40, top: 16, bottom: 24 },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', inverse: true, data: bg20.map((b) => b[0]), axisLabel: { fontSize: 12 } },
      series: [{
        type: 'bar', barWidth: '62%',
        data: bg20.map((b) => b[1]),
        itemStyle: { color: '#2c4a6e', borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', fontSize: 11 }
      }]
    });

    mkChart('cPf', {
      tooltip: {},
      grid: { left: 80, right: 40, top: 16, bottom: 24 },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', inverse: true, data: pf.map((p) => p.name), axisLabel: { fontSize: 12 } },
      series: [{
        type: 'bar', barWidth: '62%',
        data: pf.map((p) => ({ value: p.count, itemStyle: { color: (tmap[p.type] || {}).color || '#888', borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: 'right', fontSize: 11 }
      }]
    });

    mkChart('cPl', {
      tooltip: {},
      grid: { left: 60, right: 30, top: 24, bottom: 24 },
      xAxis: { type: 'category', data: pl.map((p) => p.name), axisLabel: { fontSize: 12 } },
      yAxis: { type: 'value' },
      series: [{
        type: 'bar', barWidth: '50%',
        data: pl.map((p) => p.n), itemStyle: { color: '#4a6741', borderRadius: [4, 4, 0, 0] },
        label: { show: true, position: 'top', fontSize: 12 }
      }]
    });
  }

  /* ---------------- 全文阅读 · 正文与批语 ---------------- */
  const RV_JCOLOR = {
    '卧评': '#a8322d', '黄评': '#2c4a6e', '齐评': '#3a6b4a', '天二评': '#b07d2a',
    '天一评': '#8a6a1f', '石史评': '#7a5a8a', '萍叟评': '#4a6b7a', '平步青': '#8a6a4a',
    '约评': '#6b6b6b', '评': '#8a8072'
  };
  const RV_EDS = [
    { k: '会校本', label: '会校本·含批语' },
    { k: '维基文库底本', label: '维基文库' },
    { k: '5000言本', label: '5000言 简体' },
    { k: '汉典繁体本', label: '汉典 繁体' },
    { k: '白话今译', label: '白话今译' }
  ];
  const RV_JUDGES = ['卧评', '黄评', '齐评', '天二评', '天一评', '石史评', '萍叟评', '平步青', '约评', '评'];

  async function read() {
    const idx = await J('reader/index.json');
    const chapters = idx.chapters || [];
    const state = { no: 1, ed: '会校本', judges: new Set(['卧评', '黄评', '齐评', '天二评']), onlyAnno: false, baihua: true };
    const cache = {};
    const get = async (n) => { const k = String(n).padStart(2, '0'); if (!cache[k]) cache[k] = await J('reader/' + k + '.json'); return cache[k]; };

    const chapOpts = chapters.map((c) => `<option value="${c.no}">${esc(c.title)}</option>`).join('');
    const edBtns = RV_EDS.map((e) => `<button data-ed="${esc(e.k)}">${esc(e.label)}</button>`).join('');
    const jdBtns = RV_JUDGES.map((j) => `<button data-j="${esc(j)}">${esc(j)}</button>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">正文 · 九家批语</span>
        <h1>全文阅读<span class="seal">阅</span></h1>
        <p class="sub">FULL TEXT · COMMENTARY</p>
        <p class="intro">正文按原文位置夹注九家批语，可逐家开关；并可在会校本、5000言、汉典繁体、白话今译四种底本间逐回对读。正文与批语外置于 <code>data/reader/</code>，不写入网页。</p>
      </header>
      ${sec('阅读器', 'Reader')}
        <div class="card rv-bar">
          <div class="rv-row">
            <label class="rv-lab">回目<select id="rv-chap">${chapOpts}</select></label>
            <button class="btn" id="rv-prev">‹ 上一回</button>
            <button class="btn" id="rv-next">下一回 ›</button>
            <span class="rv-lab" id="rv-count"></span>
          </div>
          <div class="rv-row"><span class="rv-lab">底本</span><div class="rv-btns" id="rv-eds">${edBtns}</div></div>
          <div class="rv-row"><span class="rv-lab">评家</span><div class="rv-btns" id="rv-judges">${jdBtns}</div></div>
          <div class="rv-row">
            <label class="rv-chk"><input type="checkbox" id="rv-only"> 只看批语</label>
            <label class="rv-chk"><input type="checkbox" id="rv-bai" checked> 附白话</label>
            <span class="rv-note">夹批按原文位置置于句间，颜色随评家；会校本另附回末总评，白话今译为逐句今译。</span>
          </div>
        </div>
        <div class="card rv-body" id="rv-body"><div class="loading">正在读取正文…</div></div>
      </section>
    `);

    function anno(b) {
      const col = RV_JCOLOR[b.s] || '#8a8072';
      return `<div class="rv-anno" style="color:${col}"><span class="src">${esc(b.s || '评')}</span>${esc(b.t)}</div>`;
    }

    async function render() {
      const d = await get(state.no);
      const isHui = state.ed === '会校本';
      const na = (d['会校本'] || []).filter((b) => b.k === 'anno').length;
      let html = `<div class="rv-hd">${esc(d.title)}</div>`;
      html += `<div class="rv-src">底本 ${esc(state.ed)}${isHui ? '　·　夹批 ' + na + ' 条　·　回末总评 ' + (d['回末总评'] || []).length + ' 条' : ''}</div>`;

      if (isHui) {
        for (const b of (d['会校本'] || [])) {
          if (b.k === 'main') { if (!state.onlyAnno) html += `<p class="rv-p">${esc(b.t)}</p>`; }
          else if (state.judges.has(b.s)) html += anno(b);
        }
        const ends = (d['回末总评'] || []).filter((b) => state.judges.has(b.s));
        if (ends.length) html += `<div class="rv-end"><h4>回末总评</h4>${ends.map((b) => anno(b)).join('')}</div>`;
      } else {
        html += (d[state.ed] || []).map((t) => `<p class="rv-p">${esc(t)}</p>`).join('');
      }

      if (state.baihua && state.ed !== '白话今译' && (d['白话今译'] || []).length) {
        html += `<div class="rv-bai"><h4>白话今译 · 本回</h4>${d['白话今译'].map((t) => `<p>${esc(t)}</p>`).join('')}</div>`;
      }

      $('#rv-body').innerHTML = html;
      $('#rv-body').scrollTop = 0;
      $('#rv-chap').value = String(state.no);
      $('#rv-count').textContent = `第 ${state.no} / ${chapters.length} 回`;
      $$('#rv-eds button').forEach((b) => b.classList.toggle('on', b.dataset.ed === state.ed));
      $$('#rv-judges button').forEach((b) => b.classList.toggle('on', state.judges.has(b.dataset.j)));
    }

    function go(n) {
      n = Math.min(chapters.length, Math.max(1, n));
      state.no = n; location.hash = '#' + n; render();
    }

    $('#rv-chap').addEventListener('change', (e) => go(+e.target.value));
    $('#rv-prev').addEventListener('click', () => go(state.no - 1));
    $('#rv-next').addEventListener('click', () => go(state.no + 1));
    $('#rv-eds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.ed = b.dataset.ed; render(); } });
    $('#rv-judges').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const j = b.dataset.j;
      if (state.judges.has(j)) state.judges.delete(j); else state.judges.add(j);
      render();
    });
    $('#rv-only').addEventListener('change', (e) => { state.onlyAnno = e.target.checked; render(); });
    $('#rv-bai').addEventListener('change', (e) => { state.baihua = e.target.checked; render(); });

    const h = parseInt((location.hash || '').replace('#', ''), 10);
    state.no = (h >= 1 && h <= chapters.length) ? h : 1;
    render();
  }

  /* ---------------- 评点研究 ---------------- */
  async function commentary() {
    const cm = await J('commentary.json');
    const m = cm.meta, st = cm.stats, cmt = cm.commentators;
    const per = cm.per_chapter_counts;
    const cmap = {}; cmt.forEach((c) => { cmap[c.name] = c; });

    const kpis = [
      [st.commentators, '家', '评点评家'], [st.entries, '条', '评语条目'],
      [st.chapters, '回', '覆盖回目'], [(st.chars / 10000).toFixed(1) + '万', '字', '评语总字数']
    ].map(([v, u, k]) => `<div class="kpi"><div class="v">${v}<small>${u}</small></div><div class="k">${k}</div></div>`).join('');

    const cards = cmt.map((c) => `
      <div class="card" style="border-top:4px solid ${c.color}">
        <h3>${esc(c.full)}<span class="tag">${esc(c.name)}</span></h3>
        <p style="color:var(--ink-3);font-size:13px">${esc(c.era)}　·　${c.count} 条</p>
        <p>${esc(c.note)}</p>
      </div>`).join('');

    const chapOpts = Object.keys(per).map((n) => {
      const t = cm.by_chapter[n].title.replace(/^第[一二三四五六七八九十]+回/, '').trim();
      return `<option value="${n}">第${n}回　${esc(t)}</option>`;
    }).join('');

    const sampleCards = cmt.slice(0, 6).map((c) => `
      <div class="card" style="border-left:4px solid ${c.color}">
        <h3>${esc(c.full)}</h3>
        <p style="font-size:13.5px;color:var(--ink-3)">例：</p>
        <p>${esc((cm.samples[c.name] || [])[0] || '')}</p>
      </div>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">评点轴</span>
        <h1>评点研究<span class="seal">评</span></h1>
        <p class="sub">COMMENTARY &amp; EVALUATION</p>
        <p class="intro">${esc(m.abstract)}</p>
      </header>

      ${sec('评点系统数据', 'At a Glance')}
        <div class="kpis" style="grid-template-columns:repeat(4,1fr)">${kpis}</div>
        <p class="section-note" style="margin-top:12px">评语数据取自公开数字文本《${esc(m.source)}》，按“评家＋回次＋位置”结构化，原文未改。</p>
      </section>

      ${sec('评语家分布', 'Distribution')}
        ${chartBox('cDist', 380)}
      </section>

      ${sec('九家评点', 'Nine Commentators')}
        <p class="section-note">卧评为现存最早、影响最大者；齐评与天目山樵评流传最广；黄评至 20 世纪后期方被发现整理。</p>
        <div class="grid g3 reveal">${cards}</div>
      </section>

      ${sec('逐回评语密度', 'Per Chapter')}
        <p class="section-note">横轴为回次，纵轴为该回评语条数；夹批与回末总评一并计入。</p>
        ${chartBox('cPer', 300)}
      </section>

      ${sec('逐回评语检阅', 'Browse by Chapter')}
        <p class="section-note">选择回次，查看该回夹批（含眉批）与回末总评的原始评语。</p>
        <div class="filters"><select id="csel" class="vsel">${chapOpts}</select></div>
        <div id="cpanel"></div>
      </section>

      ${sec('评语样例', 'Samples')}
        <div class="grid g3 reveal">${sampleCards}</div>
      </section>
    `);

    mkChart('cDist', {
      tooltip: { trigger: 'item', formatter: '{b}：{c} 条（{d}%）' },
      legend: { bottom: 0, type: 'scroll', textStyle: { fontSize: 12 } },
      series: [{
        type: 'pie', radius: ['34%', '64%'], center: ['50%', '44%'],
        label: { formatter: '{b} {d}%', fontSize: 11 },
        data: cmt.map((c) => ({ name: c.full, value: c.count, itemStyle: { color: c.color } }))
      }]
    });
    mkChart('cPer', {
      tooltip: { trigger: 'axis' },
      grid: { left: 48, right: 20, top: 24, bottom: 44 },
      xAxis: { type: 'category', data: Object.keys(per), axisLabel: { fontSize: 10, interval: 4 }, name: '回', nameLocation: 'end' },
      yAxis: { type: 'value', name: '条' },
      series: [{ type: 'bar', data: Object.values(per), itemStyle: { color: '#8a5a44', borderRadius: [3, 3, 0, 0] } }]
    });

    const panel = $('#cpanel');
    function showChap(n) {
      const d = cm.by_chapter[n];
      const chip = (s) => `<span class="chip" style="border-color:${(cmap[s] || {}).color || '#999'};color:${(cmap[s] || {}).color || '#999'}">${esc(s)}</span>`;
      const inline = d.inline.length ? d.inline.map((c) =>
        `<div style="padding:7px 0;border-bottom:1px dashed var(--line)"><b>夹批</b> ${chip(c.s)}　${esc(c.t)}</div>`).join('')
        : '<p style="color:var(--ink-3)">本回无夹批。</p>';
      const blocks = d.blocks.length ? d.blocks.map((b) =>
        `<details style="margin-top:10px"><summary>${chip(b.name)} 回末总评</summary><div class="dbody">${esc(b.text)}</div></details>`).join('')
        : '';
      panel.innerHTML = `<div class="card" style="margin-top:6px">
        <h3 style="margin-bottom:10px">第${n}回　${esc(d.title.replace(/^第[一二三四五六七八九十]+回/, '').trim())}</h3>
        <p style="font-size:13.5px;color:var(--ink-3)">夹批 ${d.inline.length} 条　·　回末总评 ${d.blocks.length} 段</p>
        <div style="margin-top:10px">${inline}</div>${blocks}</div>`;
    }
    $('#csel').addEventListener('change', (e) => showChap(+e.target.value));
    showChap(1);
  }

  /* ---------------- 影印区 ---------------- */
  async function facsimile() {
    const fd = await J('facsimile.json');
    const m = fd.meta, st = fd.stats, items = fd.items;
    const pdfMb = items.reduce((s2, i) => s2 + (i.pdf_mb || 0), 0).toFixed(1);

    const kpis = [
      [st.volumes, '册', '公版影印本'],
      [st.pages, '页', '影印总页数'],
      [pdfMb, 'MB', '阅览版 PDF'],
      [st.transcripts, '份', 'VLM 转录稿']
    ].map(([v, u, k]) => `<div class="kpi"><div class="v">${v}<small>${u}</small></div><div class="k">${k}</div></div>`).join('');

    const cards = items.map((it) => `
      <div class="card">
        <h3>${esc(it.name)}<span class="tag">${esc(it.era)}</span></h3>
        <p style="color:var(--ink-3);font-size:13px">${esc(it.holding)}　·　${esc(it.license)}</p>
        <div style="display:flex;gap:14px;margin:10px 0;align-items:flex-start">
          <img src="${esc(it.dir)}/page_001.jpg" alt="${esc(it.short)} 书影" loading="lazy"
               style="width:132px;border:1px solid var(--line);border-radius:3px">
          <div>
            <div class="chips">
              <span class="chip">${it.pages} 页</span>
              <span class="chip">${esc(it.scope)}</span>
              <span class="chip">${esc(it.carrier)}</span>
              ${it.system ? `<span class="chip">${esc(it.system)}</span>` : ''}
            </div>
            <p style="margin-top:8px;font-size:14px">${esc(it.note)}</p>
          </div>
        </div>
        <p style="margin-top:10px">
          <a class="btn zhu" href="${esc(it.pdf)}" target="_blank" rel="noopener">在线阅览 PDF</a>
          <a class="btn" href="${esc(it.pdf)}" download>下载 PDF（${it.pdf_mb} MB）</a>
          <a class="btn" href="${esc(it.transcript)}" download>VLM 转录稿</a>
          <a class="btn" href="${esc(it.source_url)}" target="_blank" rel="noopener">馆藏原址</a>
        </p>
        <details style="margin-top:8px"><summary>版本要点</summary><div class="dbody">
          ${it.highlights.map((h) => `<div style="padding:3px 0">· ${esc(h)}</div>`).join('')}
          <p style="margin-top:6px;color:var(--ink-3);font-size:13px">来源：${esc(it.source)}　${esc(it.license)}</p>
        </div></details>
      </div>`).join('');

    const thCards = items.map((it) => `
      <div class="card"><h3>${esc(it.short)} 转录稿</h3>
        <p style="color:var(--ink-3);font-size:13px">约 ${(it.transcript_chars / 10000).toFixed(1)} 万字（含标点与异体）</p>
        <p>${esc(it.transcript)}</p>
        <p style="margin-top:8px"><a class="btn" href="${esc(it.transcript)}" download>下载转录稿</a></p>
      </div>`).join('');

    mount(`
      <header class="hero">
        <span class="badge">文献版本轴 · 影印</span>
        <h1>影印区<span class="seal">影</span></h1>
        <p class="sub">PUBLIC DOMAIN FACSIMILES</p>
        <p class="intro">${esc(m.abstract)}</p>
      </header>

      ${sec('影印数据', 'At a Glance')}
        <div class="kpis" style="grid-template-columns:repeat(4,1fr)">${kpis}</div>
        <p class="section-note" style="margin-top:12px">${esc(m.scope)}</p>
      </section>

      ${sec('所收影印本', 'Volumes')}
        <div class="grid g2 reveal">${cards}</div>
      </section>

      ${sec('逐页阅览', 'Page by Page')}
        <p class="section-note">切换影印本逐页翻阅，页面图像按需加载、不写入网页。${esc(m.reader_note)}</p>
        <div class="filters"><select id="fvSel" class="vsel">${items.map((it, i) => `<option value="${i}">${esc(it.short)}（${it.pages} 页）</option>`).join('')}</select></div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div style="text-align:center">
            <img id="fvImg" alt="影印页" style="max-width:100%;max-height:70vh;border:1px solid var(--line);border-radius:3px">
            <div style="display:flex;gap:10px;justify-content:center;align-items:center;margin-top:10px;flex-wrap:wrap">
              <button class="ftag" id="fvPrev">← 上一页</button>
              <span id="fvInfo" style="font-size:13px;color:var(--ink-3)"></span>
              <button class="ftag" id="fvNext">下一页 →</button>
              <input type="number" id="fvJump" min="1" placeholder="页码" style="width:78px;padding:4px 6px">
            </div>
          </div>
          <div id="fvThumbs" style="display:flex;flex-wrap:wrap;gap:4px;max-height:200px;overflow:auto;border-top:1px solid var(--line);padding-top:10px"></div>
        </div>
      </section>

      <section id="pdf">
        <h2 class="section-title">PDF 原书 · 在线阅览<span class="en">Read the PDF Online</span></h2>
        <p class="section-note">${esc(m.pdf_note || 'PDF 原书可在页内直接阅览，无需下载；翻页依赖浏览器内置 PDF 阅读器。')}</p>
        <div class="filters">
          <select id="pdfSel" class="vsel">${items.map((it, i) => `<option value="${i}">${esc(it.name)}（${it.pages} 页）</option>`).join('')}</select>
          <a id="pdfOpen" class="btn zhu" href="${esc(items[0].pdf)}" target="_blank" rel="noopener">新窗口打开</a>
          <a id="pdfDl" class="btn" href="${esc(items[0].pdf)}" download>下载 PDF</a>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;align-items:center;margin-bottom:12px;flex-wrap:wrap">
          <button class="ftag" id="pdfPrev">← 上一页</button>
          <span id="pdfInfo" style="font-size:13px;color:var(--ink-3)"></span>
          <button class="ftag" id="pdfNext">下一页 →</button>
          <input type="number" id="pdfJump" min="1" placeholder="转到页码" style="width:104px;padding:4px 6px">
        </div>
        <iframe id="pdfFrame" title="影印 PDF 在线阅览"
                style="width:100%;height:80vh;border:1px solid var(--line);border-radius:4px;background:#fff"></iframe>
      </section>

      ${sec('文字转录', 'Transcription')}
        <p class="section-note">${esc(m.vlm_note)}</p>
        <div class="grid g2 reveal">${thCards}</div>
      </section>

      ${sec('来源与馆藏', 'Sources')}
        <table><thead><tr><th>册</th><th>来源</th><th>许可</th><th>馆藏</th></tr></thead><tbody>
        ${items.map((it) => `<tr><td><b>${esc(it.short)}</b></td><td>${esc(it.source)}</td><td>${esc(it.license)}</td><td>${esc(it.holding)}</td></tr>`).join('')}
        </tbody></table>
        <div class="grid g2 reveal" style="margin-top:14px">
          ${fd.collections.map((c) => `<div class="card"><h3>${esc(c.name)}</h3><p>${esc(c.note)}</p>
            <p style="margin-top:8px"><a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">访问馆藏</a></p></div>`).join('')}
        </div>
      </section>
    `);

    let vi = 0, pn = 1;
    const pageName = (it, n) => it.dir + '/page_' + String(n).padStart(3, '0') + '.jpg';
    function show() {
      const it = items[vi];
      $('#fvImg').src = pageName(it, pn);
      $('#fvInfo').textContent = `${it.short}　第 ${pn} / ${it.pages} 页`;
      $$('#fvThumbs img').forEach((im) => { im.style.outline = (+im.dataset.p === pn) ? '2px solid var(--dian)' : 'none'; });
    }
    function renderVol() {
      const it = items[vi];
      pn = 1;
      $('#fvThumbs').innerHTML = Array.from({ length: it.pages }, (_, i) =>
        `<img src="${pageName(it, i + 1)}" data-p="${i + 1}" loading="lazy" alt="第${i + 1}页"
             style="width:58px;height:auto;border:1px solid var(--line);border-radius:2px;cursor:pointer">`).join('');
      show();
    }
    $('#fvSel').addEventListener('change', (e) => { vi = +e.target.value; renderVol(); });
    $('#fvPrev').addEventListener('click', () => { pn = Math.max(1, pn - 1); show(); });
    $('#fvNext').addEventListener('click', () => { pn = Math.min(items[vi].pages, pn + 1); show(); });
    $('#fvJump').addEventListener('change', (e) => { const v = +e.target.value; if (v >= 1 && v <= items[vi].pages) { pn = v; show(); } });
    $('#fvThumbs').addEventListener('click', (e) => { const im = e.target.closest('img'); if (im) { pn = +im.dataset.p; show(); } });
    renderVol();

    /* PDF 原书在线阅览 */
    let pi = 0, pp = 1;
    function showPdf() {
      const it = items[pi];
      pp = Math.min(Math.max(1, pp), it.pages);
      $('#pdfFrame').src = it.pdf + '#page=' + pp;
      $('#pdfInfo').textContent = `${it.short}　第 ${pp} / ${it.pages} 页`;
      $('#pdfOpen').href = it.pdf;
      $('#pdfDl').href = it.pdf;
      $('#pdfJump').value = '';
    }
    $('#pdfSel').addEventListener('change', (e) => { pi = +e.target.value; pp = 1; showPdf(); });
    $('#pdfPrev').addEventListener('click', () => { pp -= 1; showPdf(); });
    $('#pdfNext').addEventListener('click', () => { pp += 1; showPdf(); });
    $('#pdfJump').addEventListener('change', (e) => { const v = +e.target.value; if (v >= 1) { pp = v; showPdf(); } });
    showPdf();

    if (location.hash === '#pdf') { const el = $('#pdf'); if (el) el.scrollIntoView(); }
  }

  /* ---------------- 路由 ---------------- */

  /* ---------------- 版本本体 · 多版本实体抽取 ---------------- */
  async function vontology() {
    const v = await J('edition_ontology.json');
    const m = v.meta, vs = v.versions, ev = v.entityViews;
    const fams = m.families || [];

    const famColor = (f) => f.indexOf('五十六') >= 0 ? '#2c4a6e'
      : (f.indexOf('六十') >= 0 ? '#a8322d' : (f.indexOf('训点') >= 0 ? '#c1913c' : '#4a6741'));

    const famCards = fams.map((f) => {
      const list = vs.filter((x) => x.family === f);
      const ids = list.map((x) => x.id);
      const cov = ev.filter((e) => ids.some((i) => e.byVersion[i])).length;
      return `<div class="card" style="border-top:3px solid ${famColor(f)}">
        <h3>${esc(f)}</h3>
        <p>${list.length} 种文本 · 覆盖实体 ${cov} / ${m.entityTotal}</p>
        <p style="font-size:13px;color:var(--ink-3)">${list.map((x) => esc(x.name)).join('、')}</p>
      </div>`;
    }).join('');

    const covRows = vs.map((x) => `
      <tr><td><b>${esc(x.name)}</b></td><td>${esc(x.family)}</td><td>${esc(x.script)}</td>
      <td style="text-align:center">${esc(x.declaredHui == null ? '—' : x.declaredHui)}</td>
      <td style="text-align:center">${esc(x.chaptersFound == null ? 'OCR' : x.chaptersFound)}</td>
      <td style="text-align:right">${x.cjk.toLocaleString()}</td>
      <td style="text-align:center"><b>${x.entitiesFound}</b> / ${x.entitiesTotal}</td>
      <td style="color:var(--ink-3)">${esc(x.note || x.role)}</td></tr>`).join('');

    const head = vs.map((x) => `<th title="${esc(x.name)}">${esc(x.id)}</th>`).join('');
    const matRows = ev.map((e) => {
      const tds = vs.map((x) => {
        const r = e.byVersion[x.id];
        return `<td style="text-align:center;${r ? '' : 'color:#ccc'}">${r ? r.count : '·'}</td>`;
      }).join('');
      return `<tr><td><b>${esc(e.name)}</b></td><td style="color:var(--ink-3)">${esc(e.type)}</td>${tds}</tr>`;
    }).join('');

    const varRows = v.variantForms.map((w) => `
      <tr><td><b>${esc(w.simpForm)}</b></td><td>${esc(w.tradForm)}</td>
      <td style="color:var(--ink-3)">${w.simpIn.length} 本（简）</td>
      <td style="color:var(--ink-3)">${w.tradIn.length} 本（繁）</td></tr>`).join('');

    const d = v.diff;
    const shared = d.sharedByAllFull56.map((n) => `<span class="chip">${esc(n)}</span>`).join(' ');
    const absent = d.absentInGutenberg.map((n) => `<span class="chip" style="color:#a8322d">${esc(n)}</span>`).join(' ');
    const oa = v.ontologyAdditions;

    mount(`
    ${sec('版本本体', 'Version Ontology')}
      <p>${esc(m.abstract)}</p>
      <div class="grid" style="margin:14px 0">
        <div class="card"><div class="big">${m.versionTotal}</div><div class="cap">版本文本</div></div>
        <div class="card"><div class="big">${m.entityTotal}</div><div class="cap">本体实体</div></div>
        <div class="card"><div class="big">${v.variantForms.length}</div><div class="cap">繁简异体</div></div>
        <div class="card"><div class="big">${d.sharedByAllFull56.length}</div><div class="cap">五十六回全本共见</div></div>
      </div>
      <div class="grid">${famCards}</div>
    </section>

    ${sec('各版本实体覆盖', 'Coverage')}
      ${chartBox('voCov', 340)}
      <table><thead><tr><th>版本</th><th>系统</th><th>字体</th><th>声明回数</th><th>实测回数</th>
        <th style="text-align:right">汉字数</th><th style="text-align:center">实体命中</th><th>说明</th></tr></thead>
        <tbody>${covRows}</tbody></table>
    </section>

    ${sec('实体 · 版本矩阵', 'Entity × Edition')}
      <p class="cap">行＝实体（本名｜类型），列＝版本 id；数值为该实体在该版本原文中的出现次数，“·”表示未见。繁体与影印转录本以繁体用字计数。</p>
      <div style="overflow:auto;max-height:70vh;border:1px solid var(--line);border-radius:8px">
        <table style="min-width:900px"><thead><tr><th>实体</th><th>类</th>${head}</tr></thead>
        <tbody>${matRows}</tbody></table>
      </div>
    </section>

    ${sec('繁简异体', 'Variant Forms')}
      <p class="cap">同一实体在简体本与繁体（含影印转录）本中的用字对照，共 ${v.variantForms.length} 条。</p>
      <table><thead><tr><th>简体用字</th><th>繁体用字</th><th>简体本</th><th>繁体本</th></tr></thead>
      <tbody>${varRows}</tbody></table>
    </section>

    ${sec('版本差分', 'Diff')}
      <h3>五十六回本系统五份完整文本共有实体（${d.sharedByAllFull56.length}）</h3>
      <p>${shared}</p>
      <h3 style="margin-top:14px">古登堡本缺席实体（${d.absentInGutenberg.length}）</h3>
      <p>${absent}</p>
      <p class="cap">${esc(d.note)}</p>
    </section>

    ${sec('本体扩充', 'Ontology Additions')}
      <div class="grid">
        <div class="card"><h3>新增类</h3>${oa.classes.map((c) => `<p><b>${esc(c.label)}</b>（${esc(c.id)}）：${esc(c.note)}</p>`).join('')}</div>
        <div class="card"><h3>对象属性</h3>${oa.objectProperties.map((c) => `<p><b>${esc(c.id)}</b>　${esc(c.domain)} → ${esc(c.range)}</p>`).join('')}</div>
      </div>
      <table><thead><tr><th>主语</th><th>属性</th><th>宾语</th><th>备注</th></tr></thead><tbody>
        ${oa.triplesSample.map((t) => `<tr><td>${esc(t.s)}</td><td>${esc(t.p)}</td><td>${esc(t.o)}</td><td>${esc(t.n == null ? '' : t.n)}</td></tr>`).join('')}
      </tbody></table>
      <p class="cap">完整数据见 <code>data/edition_ontology.json</code>；方法：${esc(m.method)}</p>
    </section>`);

    mkChart('voCov', {
      tooltip: { trigger: 'axis' },
      grid: { left: 150, right: 30, top: 30, bottom: 40 },
      xAxis: { type: 'value', max: m.entityTotal, name: '实体命中数' },
      yAxis: { type: 'category', data: vs.map((x) => x.id), axisLabel: { fontSize: 11 } },
      series: [{
        type: 'bar', data: vs.map((x) => ({ value: x.entitiesFound, itemStyle: { color: famColor(x.family) } })),
        label: { show: true, position: 'right', fontSize: 11 }
      }]
    });
  }

  /* ---------------- 专题深研 · 六个创意主题 ---------------- */
  async function deepdive() {
    const dd = await J('deepdive.json');
    const fmtL = (v) => (v >= 10000 ? (v / 10000).toFixed(1) + '万' : v >= 10 ? Math.round(v).toString() : v.toFixed(2));
    const TABS = [['money', '儒林账簿', '银两'], ['rank', '功名阶梯', '科第'], ['names', '字里玄机', '命名'],
      ['gather', '雅集巡礼', '集会'], ['decay', '变质切片', '人物'], ['style', '文脉指纹', '文体']];
    const tabbar = TABS.map((t, i) => `<button class="tab${i === 0 ? ' on' : ''}" data-t="${t[0]}">${t[1]}<small>${t[2]}</small></button>`).join('');
    const mo = dd.money, rk = dd.rank, nm = dd.names, ga = dd.places.gatherings, pl = dd.places.places, dc = dd.decay, st = dd.style;

    const topEntry = mo.entries.slice().sort((a, b) => b.liang - a.liang)[0];
    const tierRows = Object.entries(mo.tiers).map(([k, v]) => `<tr><td>${esc(k)}</td><td style="text-align:right">${v}</td></tr>`).join('');
    const catList = Object.entries(mo.categories).sort((a, b) => b[1] - a[1]);
    const catBtn = catList.map((c, i) => `<button class="chipbtn${i === 0 ? ' on' : ''}" data-cat="${esc(c[0])}">${esc(c[0])} <b>${c[1]}</b></button>`).join('');
    const moneyRows = (cat) => (cat === '全部' ? mo.entries : mo.entries.filter((e) => e.cat === cat))
      .slice().sort((a, b) => b.liang - a.liang).slice(0, 48)
      .map((e) => `<div class="mrow"><span class="amt">${esc(fmtL(e.liang))}<i>两</i></span><span class="ct">${esc(e.cat)}</span><span class="ch">第${e.ch}回</span><span class="tx">${esc(e.text)}</span></div>`).join('');

    const mxStair = Math.max(...rk.stair.map((x) => x.n));
    const stairRows = rk.stair.map((s) => `<div class="barrow"><span>${esc(s.name)}</span><i style="width:${Math.round(s.n / mxStair * 100)}%"></i><b>${s.n}</b></div>`).join('');
    const mxOff = Math.max(...rk.official.map((x) => x.n));
    const offRows = rk.official.map((s) => `<div class="barrow alt"><span>${esc(s.name)}</span><i style="width:${Math.round(s.n / mxOff * 100)}%"></i><b>${s.n}</b></div>`).join('');
    const stairCards = rk.people_stairs.map((t) => `<div class="card"><h3>${esc(t.tier)}<span class="tag">${t.n} 人</span></h3>
      <p class="ppl">${t.people.map((p) => `<span class="chip">${esc(p.name)}</span>`).join('')}</p></div>`).join('');

    const nameCards = nm.items.map((it) => `<div class="card">
      <h3>${esc(it.name)}<span class="tag">第 ${esc(it.ch)} 回</span></h3>
      <p class="mean">${esc(it.mean)}</p><p>${esc(it.note)}</p>
      ${it.evidence.map((e) => `<p class="quote">「${esc(e)}」</p>`).join('')}</div>`).join('');
    const ybRows = nm.youbang.first_class.map((r) => `<tr><td>${esc(r[0])}</td><td><b>${esc(r[1])}</b></td><td>${esc(r[2])}</td></tr>`).join('');

    const gaCards = ga.items.map((g, i) => `<div class="card ga" style="border-top:4px solid ${['#c1913c', '#7c5a8c', '#a8322d', '#2e7d78'][i]}">
      <h3>${esc(g.name)}</h3>
      <p class="meta">第 ${esc(g.ch)} 回 · ${esc(g.where)}</p>
      <p><b>与者</b>：${esc(g.who)}</p><p>${esc(g.note)}</p></div>`).join('');

    const dcCards = dc.persons.map((p) => `<div class="card">
      <h3>${esc(p.name)}<span class="tag">${esc(p.type)}</span></h3><p class="arc">${esc(p.arc)}</p>
      <div class="flow">${p.nodes.map((n) => `<div class="node"><span class="dot"></span>
        <b>第${n.ch}回 · ${esc(n.tag)}</b>
        ${n.text && n.text[0] ? `<p class="quote">「${esc(n.text[0])}」</p>` : ''}</div>`).join('')}</div></div>`).join('');

    const profs = Object.entries(st.profiles);
    const styleRows = profs.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td style="text-align:right">${v.cjk.toLocaleString()}</td>
      <td style="text-align:right">${v.avg_sent}</td><td style="text-align:right">${v.punct_rate}%</td>
      <td style="text-align:right">${v.func_rate}%</td><td style="text-align:right">${v.bigram_ttr}%</td>
      <td style="text-align:right">${v.sim_to_base}%</td></tr>`).join('');

    mount(`
      <header class="hero small">
        <span class="badge">专题深研 · 六个切口</span>
        <h1>${esc(dd.meta.title)}<span class="seal">研</span></h1>
        <p class="intro">${esc(dd.meta.intro)}</p>
      </header>
      <div class="tabs" id="ddTabs">${tabbar}</div>
      <div id="ddPanels">
        <div data-p="money">
          ${sec('儒林账簿 · 银子与功名', 'Ledger')}
          <p class="section-note">把全书每一处写到钱的地方抽出来，以“两”为纲。共 <b>${mo.total_entries}</b> 条，折银约 <b>${fmtL(mo.total_liang)} 两</b>；最大一笔为第 ${topEntry.ch} 回的 <b>${fmtL(topEntry.liang)} 两</b>。</p>
          <div class="grid g2">${chartBox('ddMoney', 320)}${chartBox('ddCat', 320)}</div>
          <div class="grid g2">
            <div class="card"><h3>数目阶梯</h3><table><tbody>${tierRows}</tbody></table></div>
            <div class="card"><h3>分类占比</h3><p class="cap">按用途分类，点标签可筛下方条目。</p>
              <div class="chips">${catBtn}</div></div>
          </div>
          </section>
          ${sec('代表条目', 'Entries')}
          <div id="ddMoneyList">${moneyRows(catList[0][0])}</div>
          </section>
        </div>
        <div data-p="rank" style="display:none">
          ${sec('功名阶梯 · 谁在上面', 'Ranks')}
          <p class="section-note">科举造出一级级台阶：童生、秀才、监生、贡生、举人、进士、翰林。全书对这些身份词的称引，本身就是一部“梯子志”。</p>
          <div class="grid g2">${chartBox('ddStair', 340)}${chartBox('ddOff', 340)}</div>
          <div class="grid g2">
            <div class="card"><h3>科第身份词 · 频次明细</h3>${stairRows}</div>
            <div class="card"><h3>官职名 · 频次明细</h3>${offRows}</div>
          </div>
          </section>
          ${sec('人物 · 功名身位', 'Figures by Rank')}
          <div class="grid g3">${stairCards}</div>
          </section>
          ${sec('逐回密度', 'Per Chapter')}
          ${chartBox('ddRankCh', 320)}
          </section>
        </div>
        <div data-p="names" style="display:none">
          ${sec('字里玄机 · 象形谐音与隐语', 'Ciphers')}
          <p class="section-note">${esc(nm.note)}</p>
          <div class="grid g2">${nameCards}</div>
          </section>
          ${sec('幽榜 · 末回的反讽', 'The Ghost List')}
          <div class="card"><p>${esc(nm.youbang.note)}</p>
            <table><thead><tr><th>名次</th><th>姓名</th><th>籍贯</th></tr></thead><tbody>${ybRows}</tbody></table>
            ${nm.youbang.evidence.map((e) => `<p class="quote">「${esc(e)}」</p>`).join('')}</div>
          </section>
        </div>
        <div data-p="gather" style="display:none">
          ${sec('雅集巡礼 · 四场大聚会', 'Assemblies')}
          <p class="section-note">${esc(ga.note)}</p>
          <div class="grid g2">${gaCards}</div>
          </section>
          ${sec('儒林舆图 · 地名分布', 'Places')}
          ${chartBox('ddPlace', 380)}
          </section>
        </div>
        <div data-p="decay" style="display:none">
          ${sec('变质切片 · 堕落的弧线', 'Decay')}
          <p class="section-note">${esc(dc.note)}</p>
          <div class="grid g2">${dcCards}</div>
          </section>
        </div>
        <div data-p="style" style="display:none">
          ${sec('文脉指纹 · 版本文体计量', 'Stylometry')}
          <p class="section-note">把五种版本压成可比的文体指标：平均句长、标点密度、虚词频率、字符二元组多样性，以及与维基文库底本的字符分布相似度（余弦）。</p>
          <div class="grid g2">${chartBox('ddStyle', 380)}
            <div class="card"><h3>指标对照</h3><table><thead><tr><th>版本</th><th>汉字数</th><th>平均句长</th><th>标点率</th><th>虚词率</th><th>二元TTR</th><th>相似度</th></tr></thead><tbody>${styleRows}</tbody></table>
              <p class="cap">繁体本用字字形与简体底本不同，故字符分布相似度自然偏低；白话今译字数更多、句略长，而骨架仍近。</p></div>
          </div>
          </section>
        </div>
      </div>
    `);

    const CD = {
      ddMoney: () => ({ tooltip: { trigger: 'axis' }, legend: { top: 0, data: ['银两支额', '笔数'] },
        grid: { left: 56, right: 56, top: 34, bottom: 40 },
        xAxis: { type: 'category', data: Object.keys(mo.by_chapter) },
        yAxis: [{ type: 'log', name: '两' }, { type: 'value', name: '笔数', splitLine: { show: false } }],
        series: [{ name: '银两支额', type: 'bar', data: Object.values(mo.by_chapter).map((x) => Math.max(1, x.sum)), itemStyle: { color: '#a8322d' }, barWidth: '58%' },
          { name: '笔数', type: 'line', yAxisIndex: 1, data: Object.values(mo.by_chapter).map((x) => x.count), smooth: true, lineStyle: { color: '#2c4a6e' }, itemStyle: { color: '#2c4a6e' } }] }),
      ddCat: () => ({ tooltip: { trigger: 'item', valueFormatter: (v) => v + ' 条' }, grid: { left: 82, right: 30, top: 16, bottom: 20 },
        xAxis: { type: 'value' }, yAxis: { type: 'category', data: catList.map((c) => c[0]) },
        series: [{ type: 'bar', barWidth: '56%', data: catList.map((c) => ({ value: c[1], itemStyle: { color: '#c1913c', borderRadius: [0, 4, 4, 0] } })), label: { show: true, position: 'right' } }] }),
      ddStair: () => ({ tooltip: {}, grid: { left: 74, right: 30, top: 16, bottom: 20 }, xAxis: { type: 'value' },
        yAxis: { type: 'category', data: rk.stair.map((s) => s.name) }, series: [{ type: 'bar', barWidth: '56%', data: rk.stair.map((s) => ({ value: s.n, itemStyle: { color: '#2c4a6e', borderRadius: [0, 4, 4, 0] } })), label: { show: true, position: 'right' } }] }),
      ddOff: () => ({ tooltip: {}, grid: { left: 74, right: 30, top: 16, bottom: 20 }, xAxis: { type: 'value' },
        yAxis: { type: 'category', data: rk.official.map((s) => s.name) }, series: [{ type: 'bar', barWidth: '56%', data: rk.official.map((s) => ({ value: s.n, itemStyle: { color: '#4a6741', borderRadius: [0, 4, 4, 0] } })), label: { show: true, position: 'right' } }] }),
      ddRankCh: () => ({ tooltip: { trigger: 'axis' }, legend: { top: 0 }, grid: { left: 50, right: 30, top: 34, bottom: 40 },
        xAxis: { type: 'category', data: Array.from({ length: 56 }, (_, i) => i + 1) }, yAxis: { type: 'value' },
        series: ['秀才', '举人', '进士', '翰林'].map((w, i) => ({ name: w, type: 'line', smooth: true, data: rk.by_chapter[w].slice(1), lineStyle: { color: ['#2c4a6e', '#a8322d', '#c1913c', '#2e7d78'][i] }, itemStyle: { color: ['#2c4a6e', '#a8322d', '#c1913c', '#2e7d78'][i] } })) }),
      ddPlace: () => ({ tooltip: { trigger: 'item', valueFormatter: (v) => v + ' 次' }, grid: { left: 70, right: 60, top: 16, bottom: 20 },
        xAxis: { type: 'value' }, yAxis: { type: 'category', data: pl.slice(0, 16).map((p) => p.name).reverse() },
        series: [{ type: 'bar', barWidth: '56%', data: pl.slice(0, 16).map((p) => ({ value: p.n, itemStyle: { color: '#7c5a8c', borderRadius: [0, 4, 4, 0] } })), label: { show: true, position: 'right' } }] }),
      ddStyle: () => ({ tooltip: {}, legend: { top: 0, data: profs.map((p) => p[0]) }, radar: { radius: '64%',
        indicator: [{ name: '平均句长', max: 30 }, { name: '标点率%', max: 25 }, { name: '虚词率%', max: 20 }, { name: '二元TTR%', max: 40 }, { name: '与底本相似%', max: 110 }], axisName: { fontSize: 11, color: '#5b5348' } },
        series: [{ type: 'radar', areaStyle: { opacity: 0.08 }, symbolSize: 4,
          data: profs.map(([k, v], i) => ({ value: [v.avg_sent, v.punct_rate, v.func_rate, v.bigram_ttr, v.sim_to_base], name: k, lineStyle: { color: ['#a8322d', '#2c4a6e', '#4a6741', '#c1913c', '#2e7d78'][i] }, itemStyle: { color: ['#a8322d', '#2c4a6e', '#4a6741', '#c1913c', '#2e7d78'][i] } })) }] }),
    };

    const inited = {};
    const panels = $$('#ddPanels [data-p]');
    function ensure(t) {
      $$(`#ddPanels [data-p="${t}"] .chart`).forEach((box) => {
        const node = box.firstElementChild;
        const id = node && node.id;
        if (id && !inited[id] && CD[id]) inited[id] = mkChart(id, CD[id]());
      });
      Object.keys(inited).forEach((k) => inited[k] && inited[k].resize && inited[k].resize());
    }
    function show(t) {
      $$('#ddTabs .tab').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
      panels.forEach((p) => { p.style.display = p.dataset.p === t ? '' : 'none'; });
      setTimeout(() => ensure(t), 0);
    }
    $('#ddTabs').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) show(b.dataset.t); });
    show('money');

    const ml = $('#ddMoneyList');
    $$('#ddPanels [data-cat]').forEach((b) => b.addEventListener('click', () => {
      $$('#ddPanels [data-cat]').forEach((x) => x.classList.toggle('on', x === b));
      ml.innerHTML = moneyRows(b.dataset.cat);
    }));
  }

  const PAGES = { home, ontology, graph, people, chapters, editions, vontology, facsimile, commentary, topics, read, deepdive };

  async function boot() {
    try { await buildNav(); } catch (e) { /* 导航失败不阻断正文 */ }
    const page = document.body.dataset.page || 'home';
    try {
      await (PAGES[page] || home)();
    } catch (e) {
      mount(`<div class="notice" style="margin-top:40px"><b>数据未能加载：</b>${esc(e.message)}。
        本页内容由 <code>data/*.json</code> 按需读取生成。若你是<b>直接双击打开 HTML</b>（file:// 协议），
        浏览器会阻止读取本地数据文件；请改用本地服务器或部署后的网址访问，例如在本目录执行
        <code>python3 -m http.server 8000</code>，再打开 http://localhost:8000/。</div>`);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
