/* ==========================================================================
   Module 02: 关键词资产看板
   ========================================================================== */
window.SeoM2 = (() => {
  function openActionEditor(kwItem) {
    const A = window.SeoApp;
    const saved = A.state.kwActions[kwItem.keyword] || {};
    const curAction = saved.action ?? kwItem.action ?? '';
    const curOwner = saved.owner || 'SEO 专员';
    const curStatus = saved.status || '待执行';
    const curNote = saved.note || '';

    A.openModal(
      `编辑关键词优化动作：${kwItem.keyword}`,
      `${kwItem.brand_type} · ${kwItem.intent} · 当前排名 ${A.fmtPos(kwItem.cur_rank)} · 目标页 ${kwItem.target_url}`,
      `<form id="kwEditForm" class="stack">
        <div class="form-grid">
          <div>
            <label class="field-label">优化动作</label>
            <input id="keAction" class="input" value="${A.esc(curAction)}" />
          </div>
          <div>
            <label class="field-label">执行状态</label>
            <select id="keStatus" class="input">
              ${['待执行', '进行中', '已上线观察', '已完成'].map(s => `<option value="${s}" ${curStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">负责人</label>
            <input id="keOwner" class="input" value="${A.esc(curOwner)}" />
          </div>
          <div>
            <label class="field-label">目标承接 URL</label>
            <input class="input mono" value="${A.esc(kwItem.target_url)}" disabled />
          </div>
        </div>
        <div>
          <label class="field-label">周会复盘备注</label>
          <textarea id="keNote" rows="3" class="input" placeholder="记录内链建设、Title 改动日期或竞品动态...">${A.esc(curNote)}</textarea>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn" onclick="window.SeoApp.closeModal()">取消</button>
          <button type="submit" class="btn btn-primary">保存到本地词库台账</button>
        </div>
      </form>`
    );

    document.getElementById('kwEditForm')?.addEventListener('submit', e => {
      e.preventDefault();
      A.saveKwAction(kwItem.keyword, {
        action: document.getElementById('keAction').value.trim(),
        status: document.getElementById('keStatus').value,
        owner: document.getElementById('keOwner').value.trim(),
        note: document.getElementById('keNote').value.trim(),
      });
      A.closeModal();
      A.toast(`已更新关键词「${kwItem.keyword}」优化动作`);
      A.render();
    });
  }

  function render(root) {
    const A = window.SeoApp;
    const C = window.SeoCharts;
    const d = A.state.data.m2;
    const s = d.summary;
    const cfg = A.state.cfg;

    const ui = A.state.ui;
    const subTab = ui.m2SubTab || 'pos4_10';
    const kwSearch = (ui.m2Search || '').toLowerCase();
    const kwBrand = ui.m2Brand || 'ALL';
    const kwIntent = ui.m2Intent || 'ALL';
    const kwBand = ui.m2Band || 'ALL';
    const gapType = ui.m2GapType || 'ALL';

    const ctrl = document.getElementById('pageControls');
    if (ctrl) {
      ctrl.innerHTML = `<span class="pill pill-neutral">DataForSEO 快照 2026-12-23 · GSC 30d/7d 美国实测</span>`;
    }

    // Weekly Executive Priority Brief Strip ("每周告诉我哪些在增长、哪些优先投入资源")
    const topRise = (d.weekly_movers?.rising || []).slice(0, 3);
    const topDrop = (d.weekly_movers?.dropped_p1 || []).slice(0, 2);
    const topP4 = (d.opportunities?.pos4_10 || []).slice(0, 3);
    const topLowCtr = (d.opportunities?.high_imp_low_ctr || []).slice(0, 2);

    const decisionHtml = A.renderDecisionStrip([
      {
        q: '本周哪些关键词在增长？(7d WoW)',
        tag: `上升 ${d.weekly_movers?.rising?.length || 0} 词`,
        tagCls: 'pos',
        metric: `+${A.fmtNum(s.newly_p1_count)} <span class="muted" style="font-size:12px;font-weight:500">新进首页词</span>`,
        body: topRise.map(r => `<b>${A.esc(r.query)}</b> (+${r.click_diff}点击, #${r.pos})`).join('；') || '持续监测中',
      },
      {
        q: '本周最紧急防御（跌出首页）',
        tag: `跌出 ${s.dropped_p1_count} 词`,
        tagCls: s.dropped_p1_count > 5 ? 'neg' : 'warn',
        metric: `${A.fmtNum(s.dropped_p1_count)} <span class="muted" style="font-size:12px;font-weight:500">重点回防词</span>`,
        body: topDrop.map(r => `<b>${A.esc(r.keyword)}</b> (#${r.prev_rank}→#${r.cur_rank}, 量${A.fmtCompact(r.volume)})`).join('；') || '无核心大词跌出',
      },
      {
        q: '本周最值得优先投入（4–10 冲 Top 3）',
        tag: '高 ROI 突破',
        tagCls: 'brand',
        metric: `${A.fmtNum(s.pos4_10)} <span class="muted" style="font-size:12px;font-weight:500">全站 4–10 位词</span>`,
        body: topP4.map(r => `<b>${A.esc(r.keyword)}</b> (#${r.rank}, 月搜${A.fmtCompact(r.search_volume)})`).join('；') || '—',
      },
      {
        q: '最快零成本提量（高曝光低 CTR）',
        tag: '改 Title 即见效',
        tagCls: 'warn',
        metric: `${A.fmtNum(s.low_ctr_count)} <span class="muted" style="font-size:12px;font-weight:500">低 CTR 词</span>`,
        body: topLowCtr.map(r => `<b>${A.esc(r.query)}</b> (曝${A.fmtCompact(r.impressions)}, CTR ${r.ctr_pct}%)`).join('；') || '—',
      },
    ]);

    // 6-card Ranking Asset Strip
    const top10Pct = Math.min(100, Math.round(s.top10_count / Math.max(1, cfg.top10Kw) * 100));
    const assetCards = `
      <div class="grid-6">
        <div class="kpi-card highlight">
          <div class="kpi-label"><span>Top 3 关键词数</span><span class="pill pill-pos">#1: ${A.fmtNum(s.pos1)}</span></div>
          <div class="kpi-val">${A.fmtNum(s.top3_count)}</div>
          <div class="kpi-sub">#2–3: ${A.fmtNum(s.pos2_3)} 词</div>
        </div>
        <div class="kpi-card highlight">
          <div class="kpi-label"><span>Top 10 首页词数</span><span class="pill pill-brand">${top10Pct}% 目标</span></div>
          <div class="kpi-val">${A.fmtNum(s.top10_count)}</div>
          <div class="progress-track"><div class="progress-fill pos" style="width:${top10Pct}%"></div></div>
          <div class="kpi-sub">4–10 位 ${A.fmtNum(s.pos4_10)} · 目标 ${A.fmtNum(cfg.top10Kw)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Top 20 关键词数</span></div>
          <div class="kpi-val">${A.fmtNum(s.top20_count)}</div>
          <div class="kpi-sub">11–20 潜力词 ${A.fmtNum(s.pos11_20)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>全站排名词 / 估值</span></div>
          <div class="kpi-val">${A.fmtNum(s.total_kw)}</div>
          <div class="kpi-sub">ETV ${A.fmtNum(s.organic_etv)} · 广告等值 ${A.fmtUsd(s.organic_paid_value_usd)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>新进 / 跌出首页</span></div>
          <div class="kpi-val"><span class="pos">+${s.newly_p1_count}</span> / <span class="neg">-${s.dropped_p1_count}</span></div>
          <div class="kpi-sub">内部竞争主题 ${s.cannib_count} 组</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>竞品缺词池 (Gaps)</span></div>
          <div class="kpi-val">${A.fmtNum(s.missing_gaps + s.lagging_gaps)}</div>
          <div class="kpi-sub">MISSING ${s.missing_gaps} · LAGGING ${s.lagging_gaps}</div>
        </div>
      </div>
    `;

    // Filter Core Keyword Library
    const filteredLib = (d.core_library || []).filter(r => {
      if (kwSearch && !r.keyword.toLowerCase().includes(kwSearch) && !r.target_url.toLowerCase().includes(kwSearch) && !r.category.toLowerCase().includes(kwSearch)) return false;
      if (kwBrand !== 'ALL' && r.brand_type !== kwBrand) return false;
      if (kwIntent !== 'ALL' && r.intent !== kwIntent) return false;
      if (kwBand === 'top3' && !(r.cur_rank && r.cur_rank <= 3.5)) return false;
      if (kwBand === 'p4_10' && !(r.cur_rank && r.cur_rank > 3.5 && r.cur_rank <= 10.5)) return false;
      if (kwBand === 'p11_20' && !(r.cur_rank && r.cur_rank > 10.5 && r.cur_rank <= 20.5)) return false;
      if (kwBand === 'p20p' && !(r.cur_rank && r.cur_rank > 20.5)) return false;
      return true;
    });

    const coreLibRowsHtml = filteredLib.slice(0, 80).map((r, idx) => {
      const saved = A.state.kwActions[r.keyword];
      const actText = saved?.action || r.action;
      const statusBadge = saved?.status
        ? `<span class="pill ${saved.status === '已完成' ? 'pill-pos' : saved.status === '进行中' ? 'pill-brand' : 'pill-warn'}" style="margin-left:4px">${A.esc(saved.status)}</span>` : '';
      const intentCls = r.intent === '交易' ? 'pill-pos' : r.intent === '商业' ? 'pill-brand' : r.intent === '品牌导航' ? 'pill-cobalt' : 'pill-neutral';
      return `<tr>
        <td>
          <strong>${A.esc(r.keyword)}</strong>
          <div class="muted" style="font-size:11px">${A.esc(r.category)} · ${A.esc(r.brand_type)}</div>
        </td>
        <td><span class="pill ${intentCls}">${A.esc(r.intent)}</span></td>
        <td>
          <div class="url-cell" title="${A.esc(r.target_url)}">${r.target_url !== '—' ? `<a class="url-link" href="${A.fullUrl(r.target_url)}" target="_blank" rel="noopener">${A.esc(r.target_url)}</a>` : '<span class="muted">—</span>'}</div>
          <div class="muted" style="font-size:10.5px">${A.esc(r.page_type)}</div>
        </td>
        <td class="num">${A.rankChip(r.cur_rank)}</td>
        <td class="num">${r.prev_rank != null ? A.rankChip(r.prev_rank) : '<span class="muted">—</span>'}</td>
        <td class="num">${r.cur_rank != null && r.prev_rank != null ? A.fmtDelta(r.cur_rank, r.prev_rank, { mode: 'rank' }) : '<span class="muted">—</span>'}</td>
        <td class="num">
          <b>${r.clicks != null ? A.fmtNum(r.clicks) : '—'}</b>
          ${r.search_volume ? `<div class="muted" style="font-size:10.5px">月搜 ${A.fmtCompact(r.search_volume)}</div>` : ''}
        </td>
        <td class="num">${r.ctr_pct != null ? A.fmtPct(r.ctr_pct, 2) : (r.kd != null ? `KD ${r.kd}` : '—')}</td>
        <td>
          <button class="action-edit-btn" data-edit-kw="${idx}" title="点击在线编辑优化动作与执行状态">${A.esc(actText)}</button>${statusBadge}
        </td>
      </tr>`;
    }).join('');

    // Sub-tab Content (Opportunities, Movers, Low-CTR, Cannibalization, Gaps)
    let subHtml = '';
    if (subTab === 'pos4_10' || subTab === 'pos11_20') {
      const list = subTab === 'pos4_10' ? (d.opportunities?.pos4_10 || []) : (d.opportunities?.pos11_20 || []);
      subHtml = `
        <div class="callout ${subTab === 'pos4_10' ? 'pos' : 'brand'}" style="margin-bottom:12px">
          ${subTab === 'pos4_10'
            ? '<strong>排名 4–10 位突破机会：</strong>已在首页但未进 Top 3（首页前三名吃掉约 55%+ 自然点击）。优先通过加强品类页内链、优化 H1/Title 卖点与补齐 Review/FAQ 富摘要冲刺 Top 3。'
            : '<strong>排名 11–20 位潜力词（第二页门口）：</strong>离首页仅一步之遥！重点扩充对比表、参数规格、安装/选型 FAQ 与站内锚文本，最快 2–4 周推上首页。'}
        </div>
        <div class="table-wrap" style="max-height:420px;overflow-y:auto">
          <table class="dt compact">
            <thead>
              <tr><th>关键词</th><th>意图</th><th>当前承接页</th><th class="num">当前排名</th><th class="num">上期</th><th class="num">月搜索量</th><th class="num">KD</th><th class="num">CPC</th><th class="num">估值 ETV</th></tr>
            </thead>
            <tbody>
              ${list.map(r => `<tr>
                <td><strong>${A.esc(r.keyword)}</strong></td>
                <td><span class="pill pill-neutral">${A.esc(r.intent)}</span></td>
                <td class="url-cell" title="${A.esc(r.url)}"><a class="url-link" href="${A.fullUrl(r.url)}" target="_blank" rel="noopener">${A.esc(r.url)}</a></td>
                <td class="num">${A.rankChip(r.rank)}</td>
                <td class="num">${r.prev_rank ? A.rankChip(r.prev_rank) : '<span class="muted">—</span>'}</td>
                <td class="num"><b>${A.fmtNum(r.search_volume)}</b></td>
                <td class="num">${r.kd ?? '—'}</td>
                <td class="num">${r.cpc != null ? '$' + r.cpc.toFixed(2) : '—'}</td>
                <td class="num">${A.fmtNum(r.etv)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'movers') {
      subHtml = `
        <div class="grid-2">
          <div>
            <h3 style="margin:0 0 8px;font-size:13px;color:var(--pos)">新进入首页关键词（前一期 >10 → 本期 ≤10）</h3>
            <div class="table-wrap" style="max-height:380px;overflow-y:auto">
              <table class="dt compact">
                <thead><tr><th>关键词</th><th>来源</th><th class="num">上期→本期</th><th class="num">月搜/曝光</th></tr></thead>
                <tbody>
                  ${(d.weekly_movers?.newly_p1 || []).map(r => `<tr>
                    <td><strong>${A.esc(r.keyword)}</strong><div class="muted" style="font-size:10.5px">${A.esc(r.url)}</div></td>
                    <td><span class="pill pill-pos">${A.esc(r.source)}</span></td>
                    <td class="num">#${r.prev_rank} → ${A.rankChip(r.cur_rank)} <span class="delta up">↑${r.delta}</span></td>
                    <td class="num">${A.fmtNum(r.volume)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 style="margin:0 0 8px;font-size:13px;color:var(--neg)">跌出首页关键词（前一期 ≤10 → 本期 >10，需紧急防御）</h3>
            <div class="table-wrap" style="max-height:380px;overflow-y:auto">
              <table class="dt compact">
                <thead><tr><th>关键词</th><th>来源</th><th class="num">上期→本期</th><th class="num">月搜/曝光</th></tr></thead>
                <tbody>
                  ${(d.weekly_movers?.dropped_p1 || []).map(r => `<tr>
                    <td><strong>${A.esc(r.keyword)}</strong><div class="muted" style="font-size:10.5px">${A.esc(r.url)}</div></td>
                    <td><span class="pill pill-neg">${A.esc(r.source)}</span></td>
                    <td class="num">#${r.prev_rank} → ${A.rankChip(r.cur_rank)} <span class="delta down">↓${Math.abs(r.delta)}</span></td>
                    <td class="num">${A.fmtNum(r.volume)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div class="grid-2" style="margin-top:16px">
          <div>
            <h3 style="margin:0 0 8px;font-size:13px">本周 7d 点击增长最快词（12-21~27 vs 12-14~20）</h3>
            <div class="table-wrap" style="max-height:280px;overflow-y:auto">
              <table class="dt compact">
                <thead><tr><th>搜索词</th><th>属性</th><th class="num">本周点击</th><th class="num">环比</th><th class="num">均排</th></tr></thead>
                <tbody>
                  ${(d.weekly_movers?.rising || []).slice(0, 15).map(r => `<tr>
                    <td><strong>${A.esc(r.query)}</strong></td>
                    <td><span class="pill ${r.brand === '品牌' ? 'pill-cobalt' : 'pill-brand'}">${r.brand}</span></td>
                    <td class="num"><b>${r.clicks}</b></td>
                    <td class="num"><span class="delta up">+${r.click_diff}</span></td>
                    <td class="num">${A.rankChip(r.pos)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 style="margin:0 0 8px;font-size:13px">本周 7d 点击下滑最快词（排查排名或季节波动）</h3>
            <div class="table-wrap" style="max-height:280px;overflow-y:auto">
              <table class="dt compact">
                <thead><tr><th>搜索词</th><th>属性</th><th class="num">本周点击</th><th class="num">环比</th><th class="num">均排</th></tr></thead>
                <tbody>
                  ${(d.weekly_movers?.declining || []).slice(0, 15).map(r => `<tr>
                    <td><strong>${A.esc(r.query)}</strong></td>
                    <td><span class="pill ${r.brand === '品牌' ? 'pill-cobalt' : 'pill-brand'}">${r.brand}</span></td>
                    <td class="num">${r.clicks} (上周 ${r.prev_clicks})</td>
                    <td class="num"><span class="delta down">${r.click_diff}</span></td>
                    <td class="num">${A.rankChip(r.pos)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>`;
    } else if (subTab === 'low_ctr') {
      const list = d.opportunities?.high_imp_low_ctr || [];
      subHtml = `
        <div class="callout warn" style="margin-bottom:12px">
          <strong>高曝光低 CTR 机会池（近 30 天 GSC 实测）：</strong>这些词已经排在前 15 位并拿到可观曝光，但实际 CTR 显著低于同排名基准。无需苦等排名飙升，仅靠重写 Title 利益点（如 BTU/SEER2/静音分贝/免运费）+ 补齐星级/价格富摘要即可直接放大点击。
        </div>
        <div class="table-wrap" style="max-height:420px;overflow-y:auto">
          <table class="dt compact">
            <thead>
              <tr><th>搜索词</th><th>类型</th><th class="num">均排</th><th class="num">30天曝光</th><th class="num">30天点击</th><th class="num">实测 CTR</th><th class="num">基准 CTR</th><th class="num">预计月增点击</th><th>优化建议</th></tr>
            </thead>
            <tbody>
              ${list.map(r => `<tr>
                <td><strong>${A.esc(r.query)}</strong></td>
                <td><span class="pill ${r.brand_type === '品牌词' ? 'pill-cobalt' : 'pill-brand'}">${A.esc(r.brand_type)}</span></td>
                <td class="num">${A.rankChip(r.pos)}</td>
                <td class="num"><b>${A.fmtNum(r.impressions)}</b></td>
                <td class="num">${A.fmtNum(r.clicks)}</td>
                <td class="num neg"><b>${A.fmtPct(r.ctr_pct, 2)}</b></td>
                <td class="num muted">${A.fmtPct(r.expected_ctr_pct, 1)}</td>
                <td class="num pos"><b>+${A.fmtNum(r.est_click_upside)}</b></td>
                <td class="muted">${A.esc(r.advice)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'cannib') {
      subHtml = `
        <div class="callout warn" style="margin-bottom:12px">
          <strong>关键词内部竞争（Cannibalization）诊断：</strong>同一核心词根下若多个 DELLA URL（首页、分类页、专题页、博客、单品页）互相抢排名，会分散外链权重并导致排名反复震荡。
        </div>
        <div class="table-wrap">
          <table class="dt">
            <thead><tr><th>冲突主题词根</th><th class="num">竞争 URL 数</th><th>风险等级</th><th>推荐主承接页</th><th>站内分流/竞争页面</th><th>治理动作</th></tr></thead>
            <tbody>
              ${(d.cannibalization || []).map(c => `<tr>
                <td><strong>${A.esc(c.topic_stem)}</strong><div class="muted" style="font-size:11px">覆盖月搜 ${A.fmtCompact(c.total_vol)}</div></td>
                <td class="num"><b>${c.competing_url_count}</b></td>
                <td><span class="pill ${c.severity === '高' ? 'pill-neg' : 'pill-warn'}">${c.severity}风险</span></td>
                <td class="mono"><a class="url-link" href="${A.fullUrl(c.primary_url)}" target="_blank" rel="noopener">${A.esc(c.primary_url)}</a> ${A.rankChip(c.primary_rank)}</td>
                <td style="font-size:11.5px;color:var(--ink-2)">${c.competing_urls.map(u => `<div>${A.esc(u)}</div>`).join('')}</td>
                <td style="font-size:12px">${A.esc(c.recommendation)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'gaps') {
      const gapsFiltered = (d.competitor_gaps || []).filter(g => gapType === 'ALL' || g.gap_type === gapType);
      subHtml = `
        <div class="filter-bar">
          <div class="seg-tabs" id="m2GapFilter">
            <button class="seg-tab ${gapType === 'ALL' ? 'active' : ''}" data-g="ALL">全部缺词 (${(d.competitor_gaps || []).length})</button>
            <button class="seg-tab ${gapType === 'LAGGING' ? 'active' : ''}" data-g="LAGGING">LAGGING 落后竞品（最快反超）</button>
            <button class="seg-tab ${gapType === 'MISSING' ? 'active' : ''}" data-g="MISSING">MISSING 竞品有词我方空白</button>
          </div>
        </div>
        <div class="table-wrap" style="max-height:420px;overflow-y:auto">
          <table class="dt compact">
            <thead><tr><th>关键词</th><th>缺口类型</th><th>品类</th><th>领先竞品</th><th class="num">竞品排名</th><th class="num">我方排名</th><th class="num">月搜索量</th><th class="num">KD</th><th class="num">CPC</th><th class="num">机会分</th></tr></thead>
            <tbody>
              ${gapsFiltered.slice(0, 90).map(g => `<tr>
                <td><strong>${A.esc(g.keyword)}</strong></td>
                <td><span class="pill ${g.gap_type === 'LAGGING' ? 'pill-warn' : 'pill-neg'}">${g.gap_type}</span></td>
                <td class="muted">${A.esc(g.category)}</td>
                <td class="mono">${A.esc(g.competitor)}</td>
                <td class="num">${A.rankChip(g.comp_rank)}</td>
                <td class="num">${g.own_rank ? A.rankChip(g.own_rank) : '<span class="muted">未上榜</span>'}</td>
                <td class="num"><b>${A.fmtNum(g.volume)}</b></td>
                <td class="num">${g.kd ?? '—'}</td>
                <td class="num">$${Number(g.cpc || 0).toFixed(2)}</td>
                <td class="num pos"><b>${g.opp_score}</b></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    }

    root.innerHTML = `
      <div class="stack">
        ${decisionHtml}
        ${assetCards}

        <!-- Ranking Distribution & Competitor 12m ETV Trend -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">全站关键词排名段分布 &amp; 品类覆盖率</h2>
                <div class="panel-sub">看清排名金字塔结构与核心 HVAC 品类词覆盖短板</div>
              </div>
            </div>
            <div class="panel-body">
              <div id="m2RankDistChart" class="chart-box sm"></div>
              <div class="table-wrap" style="margin-top:12px">
                <table class="dt compact">
                  <thead><tr><th>核心品类词群</th><th class="num">已排名(样本)</th><th class="num">Top10</th><th class="num">竞品缺词</th><th class="num">落后竞品</th><th class="num">覆盖率</th></tr></thead>
                  <tbody>
                    ${(d.category_coverage || []).map(c => `<tr>
                      <td><strong>${A.esc(c.category)}</strong></td>
                      <td class="num">${c.ranked}</td>
                      <td class="num pos"><b>${c.top10}</b></td>
                      <td class="num neg">${c.missing}</td>
                      <td class="num warn">${c.lagging}</td>
                      <td class="num">
                        <div class="mini-bar-wrap">
                          <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${c.coverage_pct}%"></div></div>
                          <span style="min-width:38px">${c.coverage_pct}%</span>
                        </div>
                      </td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">DELLA vs HVAC 竞品 12 个月自然流量估值 (ETV) 走势</h2>
                <div class="panel-sub">DataForSEO 横向竞品对标（senville / mrcool / hvacdirect / acdirect）</div>
              </div>
            </div>
            <div class="panel-body">
              <div id="m2CompTrendChart" class="chart-box sm"></div>
              <div class="table-wrap" style="margin-top:12px">
                <table class="dt compact">
                  <thead><tr><th>域名</th><th class="num">自然词数</th><th class="num">自然 ETV</th><th class="num">付费 ETV</th><th class="num">Domain Rank</th><th class="num">引荐主域</th></tr></thead>
                  <tbody>
                    ${(d.competitor_benchmark || []).map(b => `<tr ${b.is_own ? 'style="background:var(--brand-soft);font-weight:700"' : ''}>
                      <td class="mono">${A.esc(b.domain)} ${b.is_own ? '<span class="pill pill-brand">自家</span>' : ''}</td>
                      <td class="num">${A.fmtNum(b.organic_kw)}</td>
                      <td class="num"><b>${A.fmtNum(b.organic_etv)}</b></td>
                      <td class="num muted">${A.fmtNum(b.paid_etv)}</td>
                      <td class="num">${b.domain_rank || '—'}</td>
                      <td class="num">${A.fmtNum(b.ref_domains)}</td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <!-- Core Keyword Library (Maintainable + Editable Actions!) -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">DELLA 核心关键词库（可在线维护优化动作）</h2>
              <div class="panel-sub">融合 GSC 30d 美国实测点击/排名 + DataForSEO 月搜索量/意图/承接页；点击右侧「优化动作」可编辑并保存在本地</div>
            </div>
            <span class="pill pill-brand">匹配 ${filteredLib.length} / ${(d.core_library || []).length} 词</span>
          </div>
          <div class="panel-body">
            <div class="filter-bar">
              <input id="m2SearchInput" class="input input-xs" style="min-width:210px" placeholder="搜索关键词 / URL / 品类..." value="${A.esc(ui.m2Search || '')}" />
              <select id="m2BrandSel" class="input input-xs">
                <option value="ALL" ${kwBrand === 'ALL' ? 'selected' : ''}>全部品牌/非品牌</option>
                <option value="非品牌词" ${kwBrand === '非品牌词' ? 'selected' : ''}>仅非品牌词</option>
                <option value="品牌词" ${kwBrand === '品牌词' ? 'selected' : ''}>仅品牌词</option>
              </select>
              <select id="m2IntentSel" class="input input-xs">
                <option value="ALL" ${kwIntent === 'ALL' ? 'selected' : ''}>全部搜索意图</option>
                ${['商业', '交易', '信息', '品牌导航'].map(i => `<option value="${i}" ${kwIntent === i ? 'selected' : ''}>${i}</option>`).join('')}
              </select>
              <select id="m2BandSel" class="input input-xs">
                <option value="ALL" ${kwBand === 'ALL' ? 'selected' : ''}>全部排名段</option>
                <option value="top3" ${kwBand === 'top3' ? 'selected' : ''}>Top 3 (1–3)</option>
                <option value="p4_10" ${kwBand === 'p4_10' ? 'selected' : ''}>4–10 突破位</option>
                <option value="p11_20" ${kwBand === 'p11_20' ? 'selected' : ''}>11–20 潜力位</option>
                <option value="p20p" ${kwBand === 'p20p' ? 'selected' : ''}>20 名以外</option>
              </select>
            </div>
            <div class="table-wrap" style="max-height:460px;overflow-y:auto">
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>关键词</th>
                    <th>搜索意图</th>
                    <th>目标页面</th>
                    <th class="num">当前排名</th>
                    <th class="num">上期排名</th>
                    <th class="num">变化</th>
                    <th class="num">点击量 / 月搜</th>
                    <th class="num">CTR / KD</th>
                    <th>优化动作（点击编辑）</th>
                  </tr>
                </thead>
                <tbody>${coreLibRowsHtml || '<tr><td colspan="9" class="muted" style="text-align:center;padding:24px">无匹配关键词</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 5-Tab Deep Diagnostic Workbench -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">周度关键词增长与优先投入诊断池</h2>
              <div class="panel-sub">围绕「突破机会 / 潜力冲首页 / 首页进出异动 / 低 CTR 提效 / 内部竞争 / 竞品缺词」六大动作队列排优</div>
            </div>
            <div class="seg-tabs" id="m2SubTabs">
              <button class="seg-tab ${subTab === 'pos4_10' ? 'active' : ''}" data-t="pos4_10">4–10 位突破 (${(d.opportunities?.pos4_10 || []).length})</button>
              <button class="seg-tab ${subTab === 'pos11_20' ? 'active' : ''}" data-t="pos11_20">11–20 位潜力 (${(d.opportunities?.pos11_20 || []).length})</button>
              <button class="seg-tab ${subTab === 'movers' ? 'active' : ''}" data-t="movers">新进/跌出首页 &amp; 周变动</button>
              <button class="seg-tab ${subTab === 'low_ctr' ? 'active' : ''}" data-t="low_ctr">高曝光低 CTR (${(d.opportunities?.high_imp_low_ctr || []).length})</button>
              <button class="seg-tab ${subTab === 'cannib' ? 'active' : ''}" data-t="cannib">内部竞争 (${(d.cannibalization || []).length})</button>
              <button class="seg-tab ${subTab === 'gaps' ? 'active' : ''}" data-t="gaps">竞品缺词池 (${(d.competitor_gaps || []).length})</button>
            </div>
          </div>
          <div class="panel-body">${subHtml}</div>
        </div>
      </div>
    `;

    // Bind events
    document.getElementById('m2SearchInput')?.addEventListener('input', e => { ui.m2Search = e.target.value; render(root); });
    document.getElementById('m2BrandSel')?.addEventListener('change', e => { ui.m2Brand = e.target.value; render(root); });
    document.getElementById('m2IntentSel')?.addEventListener('change', e => { ui.m2Intent = e.target.value; render(root); });
    document.getElementById('m2BandSel')?.addEventListener('change', e => { ui.m2Band = e.target.value; render(root); });
    root.querySelectorAll('#m2SubTabs .seg-tab').forEach(b => b.addEventListener('click', () => { ui.m2SubTab = b.dataset.t; render(root); }));
    root.querySelectorAll('#m2GapFilter .seg-tab').forEach(b => b.addEventListener('click', () => { ui.m2GapType = b.dataset.g; render(root); }));
    root.querySelectorAll('[data-edit-kw]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = filteredLib[Number(btn.dataset.editKw)];
        if (item) openActionEditor(item);
      });
    });

    // Charts
    const t = C.theme();
    C.renderHBar('m2RankDistChart', {
      categories: ['Pos #1 (霸屏)', 'Pos #2–3 (黄金位)', 'Pos #4–10 (突破位)', 'Pos #11–20 (潜力位)', 'Pos #21–30 (培育位)'],
      unit: '',
      series: [{
        name: '排名词数',
        color: t.brand,
        showLabel: true,
        data: [
          { value: s.pos1, itemStyle: { color: t.pos } },
          { value: s.pos2_3, itemStyle: { color: t.brand } },
          { value: s.pos4_10, itemStyle: { color: t.cobalt } },
          { value: s.pos11_20, itemStyle: { color: t.warn } },
          { value: s.pos21_30, itemStyle: { color: t.ink3 } },
        ],
      }],
    });

    const hist = d.domain_history || {};
    const ownSeries = hist['dellahome.com'] || [];
    const months = ownSeries.map(x => x.m);
    const compDomains = ['dellahome.com', 'senville.com', 'mrcool.com', 'hvacdirect.com', 'acdirect.com'].filter(dm => hist[dm]?.length);
    const palette = [t.brand, t.cobalt, t.warn, t.purple, t.ink3];
    if (months.length) {
      C.renderCombo('m2CompTrendChart', {
        labels: months,
        leftUnit: 'K', leftName: 'ETV',
        series: compDomains.map((dm, idx) => {
          const map = Object.fromEntries((hist[dm] || []).map(x => [x.m, x.etv]));
          return {
            name: dm === 'dellahome.com' ? 'dellahome.com (自家)' : dm,
            type: 'line',
            color: palette[idx % palette.length],
            width: dm === 'dellahome.com' ? 3 : 1.6,
            dashed: dm !== 'dellahome.com',
            data: months.map(m => map[m] ?? null),
          };
        }),
      });
    }
  }

  return { render };
})();
