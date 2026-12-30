/* ==========================================================================
   Module 06: GEO / AI 搜索表现看板
   ========================================================================== */
window.SeoM6 = (() => {
  function getPromptPanel() {
    const A = window.SeoApp;
    const base = A.state.data.m6?.default_fixed_prompts || [];
    const saved = A.state.geoEdits || {};
    const customList = Array.isArray(saved.custom) ? saved.custom : [];
    const overrides = saved.overrides || {};
    return [...base, ...customList].map(p => ({ ...p, ...(overrides[p.id] || {}) }));
  }

  function openPromptCheckModal(promptItem, isNew = false) {
    const A = window.SeoApp;
    const p = promptItem || {
      id: 'gp_custom_' + Date.now(),
      category: '核心选购', prompt: '', platform: 'ChatGPT + AIO', region: 'US', cadence: '每周',
      brand_appeared: '出现', product_rec: '推荐', own_cited: '未引用', top_competitors: '',
      last_checked: new Date().toISOString().slice(0, 10), note: '',
    };
    const today = new Date().toISOString().slice(0, 10);

    A.openModal(
      isNew ? '新增 GEO 固定监测问题' : '登记 GEO 固定问题抽检结果',
      isNew ? '固定问题集、平台、地区与采样频率，持续观察 AI 推荐波动' : `${p.category} · ${p.platform} · ${p.region} · ${p.cadence}`,
      `<form id="geoPromptForm" class="stack">
        <div>
          <label class="field-label">固定测试问题 (Prompt)</label>
          <input id="gpPrompt" class="input" value="${A.esc(p.prompt)}" ${isNew ? 'required' : ''} placeholder="例如：Best 12000 BTU mini split for 500 sq ft garage" />
        </div>
        <div class="form-grid">
          <div>
            <label class="field-label">场景分类</label>
            <input id="gpCat" class="input" value="${A.esc(p.category)}" />
          </div>
          <div>
            <label class="field-label">监测平台</label>
            <input id="gpPlat" class="input" value="${A.esc(p.platform)}" />
          </div>
          <div>
            <label class="field-label">采样地区 / 频率</label>
            <input id="gpRegCad" class="input" value="${A.esc(p.region + ' / ' + p.cadence)}" />
          </div>
          <div>
            <label class="field-label">本次抽检日期</label>
            <input id="gpDate" type="date" class="input" value="${p.last_checked && p.last_checked.startsWith('202') ? A.esc(p.last_checked) : today}" />
          </div>
          <div>
            <label class="field-label">DELLA 品牌是否出现？</label>
            <select id="gpBrand" class="input">
              ${['待抽检', '出现', '未出现'].map(o => `<option value="${o}" ${p.brand_appeared === o ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">DELLA 产品是否被推荐？</label>
            <select id="gpProd" class="input">
              ${['待抽检', '强推荐(Top3)', '提及备选', '未推荐'].map(o => `<option value="${o}" ${p.product_rec === o ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">自有官网 (dellahome.com) 是否被引用？</label>
            <select id="gpCite" class="input">
              ${['待抽检', '直接引用官网', '仅引用第三方(YouTube/Reddit/AMZ)', '未引用'].map(o => `<option value="${o}" ${p.own_cited === o ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">同题被推荐竞品</label>
            <input id="gpComp" class="input" value="${A.esc(p.top_competitors || '')}" placeholder="MRCOOL, Senville, Pioneer..." />
          </div>
        </div>
        <div>
          <label class="field-label">AI 回答摘要与优化观察</label>
          <textarea id="gpNote" rows="3" class="input" placeholder="记录 AI 回答的优缺点评价、引用页面与下次 GEO 内容补强方向...">${A.esc(p.note || '')}</textarea>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn" onclick="window.SeoApp.closeModal()">取消</button>
          <button type="submit" class="btn btn-primary">保存抽检记录</button>
        </div>
      </form>`
    );

    document.getElementById('geoPromptForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const rc = document.getElementById('gpRegCad').value.split('/');
      const updated = {
        ...p,
        prompt: document.getElementById('gpPrompt').value.trim(),
        category: document.getElementById('gpCat').value.trim() || '核心选购',
        platform: document.getElementById('gpPlat').value.trim() || 'ChatGPT + AIO',
        region: (rc[0] || 'US').trim(),
        cadence: (rc[1] || '每周').trim(),
        last_checked: document.getElementById('gpDate').value,
        brand_appeared: document.getElementById('gpBrand').value,
        product_rec: document.getElementById('gpProd').value,
        own_cited: document.getElementById('gpCite').value,
        top_competitors: document.getElementById('gpComp').value.trim(),
        note: document.getElementById('gpNote').value.trim(),
      };
      const cur = A.state.geoEdits || {};
      const next = {
        custom: Array.isArray(cur.custom) ? [...cur.custom] : [],
        overrides: { ...(cur.overrides || {}) },
      };
      if (isNew) next.custom.push(updated);
      else next.overrides[p.id] = updated;
      A.saveGeoPanel(next);
      A.closeModal();
      A.toast(isNew ? '已新增 GEO 固定监测问题' : '已保存本次 GEO 抽检结果');
      A.render();
    });
  }

  function render(root) {
    const A = window.SeoApp;
    const C = window.SeoCharts;
    const d = A.state.data.m6;
    const s = d.summary || {};
    const ui = A.state.ui;
    const subTab = ui.m6Tab || 'prompts';
    const llmPlat = ui.m6Plat || 'google';

    const ctrl = document.getElementById('pageControls');
    if (ctrl) {
      ctrl.innerHTML = `<span class="pill pill-purple">GA4 AI 引荐 + Attribuly 166 笔 AI 订单 + DataForSEO AIO/ChatGPT 趋势</span>`;
    }

    // Compute live fixed prompt sampling metrics
    const panel = getPromptPanel();
    const checked = panel.filter(p => p.brand_appeared !== '待抽检');
    const brandRate = checked.length ? Math.round(checked.filter(p => p.brand_appeared === '出现').length / checked.length * 100) : null;
    const prodRate = checked.length ? Math.round(checked.filter(p => p.product_rec.includes('推荐') && p.product_rec !== '未推荐').length / checked.length * 100) : null;
    const ownCiteRate = checked.length ? Math.round(checked.filter(p => p.own_cited === '直接引用官网').length / checked.length * 100) : null;

    const decisionHtml = A.renderDecisionStrip([
      {
        q: 'AI 搜索已经带来真实营收了吗？',
        tag: '已变现增长极',
        tagCls: 'geo',
        metric: `${A.fmtUsd(s.ai_revenue_2026)} <span class="muted" style="font-size:12px;font-weight:500">${s.ai_orders_2026} 单</span>`,
        body: `2026 全年可识别 AI 引流/辅助订单 <b>${s.ai_orders_2026} 单（新客率 ${s.ai_new_cust_rate_pct}%）</b>！12 月单月 First Click 已达 <b>${A.fmtUsd(s.ai_rev_dec_first)}（${s.ai_orders_dec_first} 单）</b>，是 Last Click（${A.fmtUsd(s.ai_rev_dec_last)}）的 2.2 倍。`,
      },
      {
        q: 'AI 平台引荐流量增长态势如何？',
        tag: `12月 ${s.ai_sessions_dec} 会话`,
        tagCls: 'pos',
        metric: `${A.fmtNum(s.ai_sessions_ytd)} <span class="muted" style="font-size:12px;font-weight:500">全年 AI 会话</span>`,
        body: `GA4 可识别 AI 引荐流量 Q4 达 <b>${A.fmtNum(s.ai_sessions_q4)} 会话</b>，互动率高达 <b>${A.fmtPct(s.ai_eng_rate_q4, 1)}</b>（高于全站普通自然搜索 59.2%），高意图购前调研特征明显。`,
      },
      {
        q: 'DELLA 在 AI Overview 与 ChatGPT 声量如何？',
        tag: 'AIO 强势 · GPT 待追赶',
        tagCls: 'brand',
        metric: `${A.fmtNum(s.aio_domain_mentions)} <span class="muted" style="font-size:12px;font-weight:500">AIO</span> · ${A.fmtNum(s.chatgpt_domain_mentions)} <span class="muted" style="font-size:12px;font-weight:500">GPT</span>`,
        body: `Google AI Overview 中 <code>dellahome.com</code> 提及 <b>${A.fmtNum(s.aio_domain_mentions)} 次</b>（覆盖 AI 搜索量 ${A.fmtCompact(s.aio_domain_vol)}）；ChatGPT 提及 <b>${s.chatgpt_domain_mentions} 次</b>，与 MRCOOL/Senville 仍有追赶空间。`,
      },
      {
        q: 'AI 答案最爱引用哪类信源？',
        tag: 'GEO 核心抓手',
        tagCls: 'warn',
        metric: `YouTube + Reddit 为首`,
        body: `实测 AI 答案引用最多的信源依次是 <b>视频 (YouTube)</b>、<b>社区口碑 (Reddit/FB)</b>、<b>电商平台 (Amazon/HD)</b> 与品牌官网——做好 GEO 必须官网结构化内容 + 站外视频/Reddit 同步建设。`,
      },
    ]);

    const kpiStrip = `
      <div class="grid-6">
        <div class="kpi-card highlight">
          <div class="kpi-label"><span>可识别 AI 引荐流量</span></div>
          <div class="kpi-val">${A.fmtNum(s.ai_sessions_ytd)}</div>
          <div class="kpi-sub">Q4: ${A.fmtNum(s.ai_sessions_q4)} · 12月: ${A.fmtNum(s.ai_sessions_dec)}</div>
        </div>
        <div class="kpi-card highlight">
          <div class="kpi-label"><span>AI 引荐/辅助营收 (2026)</span></div>
          <div class="kpi-val" style="color:var(--purple)">${A.fmtUsd(s.ai_revenue_2026)}</div>
          <div class="kpi-sub">${s.ai_orders_2026} 单 · 新客占比 ${s.ai_new_cust_rate_pct}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Google AI Overview 提及</span></div>
          <div class="kpi-val">${A.fmtNum(s.aio_domain_mentions)}</div>
          <div class="kpi-sub">AI 搜索量 ${A.fmtCompact(s.aio_domain_vol)} · 品牌词 ${s.aio_brand_mentions}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>ChatGPT 域名/品牌提及</span></div>
          <div class="kpi-val">${A.fmtNum(s.chatgpt_domain_mentions)}</div>
          <div class="kpi-sub">品牌词 ${s.chatgpt_brand_mentions} · AI 搜索量 ${A.fmtNum(s.chatgpt_domain_vol)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>固定问题集品牌出现率</span></div>
          <div class="kpi-val">${brandRate != null ? brandRate + '%' : '待抽检'}</div>
          <div class="kpi-sub">已抽检 ${checked.length} / ${panel.length} 题 · 推荐率 ${prodRate != null ? prodRate + '%' : '—'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>自有官网直接引用率</span></div>
          <div class="kpi-val">${ownCiteRate != null ? ownCiteRate + '%' : '待抽检'}</div>
          <div class="kpi-sub">固定集实时汇总（点击下表登记）</div>
        </div>
      </div>`;

    // Sub-tab Content
    let subHtml = '';
    if (subTab === 'prompts') {
      subHtml = `
        <div class="callout geo" style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <div>
            <strong>GEO 固定问题集监测规范：</strong>AI 推荐存在随机波动，必须锁定 <b>固定问题集 + 固定平台 + 固定地区 (US) + 固定采样频率</b> 做趋势观察。下方已预置 DELLA 12 道核心购买/对比/选型问句，点击右侧「登记抽检」即可在线更新并自动重算品牌出现率、产品推荐率与官网引用率。
          </div>
          <button id="btnAddGeoPrompt" class="btn btn-primary btn-sm">+ 新增固定监测问题</button>
        </div>
        <div class="table-wrap">
          <table class="dt compact">
            <thead>
              <tr>
                <th>场景</th>
                <th>固定监测问题 (Prompt)</th>
                <th>平台 / 地区 / 频率</th>
                <th>品牌出现</th>
                <th>产品推荐</th>
                <th>官网引用</th>
                <th>竞品推荐情况</th>
                <th>最近抽检</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${panel.map(p => {
                const bCls = p.brand_appeared === '出现' ? 'pill-pos' : p.brand_appeared === '未出现' ? 'pill-neg' : 'pill-neutral';
                const cCls = p.own_cited === '直接引用官网' ? 'pill-pos' : p.own_cited.includes('第三方') ? 'pill-warn' : 'pill-neutral';
                return `<tr>
                  <td><span class="pill pill-purple">${A.esc(p.category)}</span></td>
                  <td>
                    <div style="font-weight:600;max-width:310px">${A.esc(p.prompt)}</div>
                    ${p.note ? `<div class="muted" style="font-size:11px">${A.esc(p.note)}</div>` : ''}
                  </td>
                  <td style="font-size:11.5px">${A.esc(p.platform)}<div class="muted">${A.esc(p.region)} · ${A.esc(p.cadence)}</div></td>
                  <td><span class="pill ${bCls}">${A.esc(p.brand_appeared)}</span></td>
                  <td><span class="pill ${p.product_rec.includes('强推荐') ? 'pill-pos' : 'pill-neutral'}">${A.esc(p.product_rec)}</span></td>
                  <td><span class="pill ${cCls}">${A.esc(p.own_cited)}</span></td>
                  <td class="muted" style="font-size:11.5px">${A.esc(p.top_competitors)}</td>
                  <td class="mono muted">${A.esc(p.last_checked)}</td>
                  <td><button class="btn btn-xs" data-check-gp="${A.esc(p.id)}">登记抽检</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'ai_orders') {
      subHtml = `
        <div class="grid-2" style="margin-bottom:14px">
          <div>
            <h3 style="margin:0 0 8px;font-size:13px">各 AI 平台引荐会话明细（GA4 实测）</h3>
            <div class="table-wrap">
              <table class="dt compact">
                <thead><tr><th>AI 平台</th><th class="num">2026 全年会话</th><th class="num">Q4 会话</th><th class="num">12月会话</th><th class="num">Q4 互动率</th><th class="num">Q4 加购</th></tr></thead>
                <tbody>
                  ${(d.ai_platforms_q4 || []).map(r => `<tr>
                    <td><strong>${A.esc(r.platform)}</strong></td>
                    <td class="num"><b>${A.fmtNum(r.sessions_ytd)}</b></td>
                    <td class="num">${A.fmtNum(r.sessions_q4)}</td>
                    <td class="num">${A.fmtNum(r.sessions_dec)}</td>
                    <td class="num pos">${A.fmtPct(r.eng_rate, 1)}</td>
                    <td class="num">${r.atc}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 style="margin:0 0 8px;font-size:13px">AI 渠道订单归因拆分（Attribuly 2026 全年 166 单）</h3>
            <div class="table-wrap">
              <table class="dt compact">
                <thead><tr><th>AI 引流来源</th><th class="num">总订单</th><th class="num">AI 直接成交</th><th class="num">AI 辅助成交</th><th class="num">累计交易额</th></tr></thead>
                <tbody>
                  ${(d.ai_orders_by_source || []).map(r => `<tr>
                    <td><strong>${A.esc(r.source)}</strong></td>
                    <td class="num"><b>${r.orders}</b></td>
                    <td class="num pos">${r.direct}</td>
                    <td class="num">${r.assisted}</td>
                    <td class="num"><b>${A.fmtUsd(r.rev)}</b></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <h3 style="margin:0 0 8px;font-size:13px">近期 AI 引流 / 辅助转化真实订单样本（脱敏）</h3>
        <div class="table-wrap" style="max-height:360px;overflow-y:auto">
          <table class="dt compact">
            <thead><tr><th>订单号</th><th>转化日期</th><th class="num">订单金额</th><th>角色</th><th>AI 来源</th><th>首次触点 → 最终收口</th><th>客群</th></tr></thead>
            <tbody>
              ${(d.ai_orders_recent || []).map(o => `<tr>
                <td class="mono"><b>${A.esc(o.order_name)}</b></td>
                <td class="mono muted">${A.esc(o.day)}</td>
                <td class="num"><b class="pos">${A.fmtUsd(o.total_usd)}</b></td>
                <td><span class="pill ${o.role === 'AI 直接成交' ? 'pill-purple' : 'pill-brand'}">${A.esc(o.role)}</span></td>
                <td><strong>${A.esc(o.ai_source)}</strong></td>
                <td class="muted" style="font-size:11.5px">${A.esc(o.first_touch)} → ${A.esc(o.last_touch)}</td>
                <td>${o.is_new ? '<span class="pill pill-pos">新客</span>' : '<span class="pill pill-neutral">老客</span>'}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'competitors') {
      subHtml = `
        <div class="table-wrap">
          <table class="dt">
            <thead><tr><th>监测目标（域名 / 品牌词）</th><th>实体类型</th><th class="num">Google AI Overview 提及</th><th class="num">AIO AI 搜索量</th><th class="num">ChatGPT 提及</th><th class="num">ChatGPT AI 搜索量</th></tr></thead>
            <tbody>
              ${(d.competitor_ai_bench || []).map(c => `<tr ${c.is_own ? 'style="background:var(--purple-soft);font-weight:700"' : ''}>
                <td class="mono">${A.esc(c.target)} ${c.is_own ? '<span class="pill pill-purple">DELLA 自家</span>' : ''}</td>
                <td><span class="pill pill-neutral">${c.entity_type === 'own_domain' || c.entity_type === 'competitor_domain' ? '独立站域名' : '品牌关键词'}</span></td>
                <td class="num"><b>${A.fmtNum(c.aio_mentions)}</b></td>
                <td class="num">${A.fmtCompact(c.aio_vol)}</td>
                <td class="num"><b>${A.fmtNum(c.chatgpt_mentions)}</b></td>
                <td class="num">${A.fmtNum(c.chatgpt_vol)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else {
      subHtml = `
        <div class="grid-2">
          <div>
            <h3 style="margin:0 0 8px;font-size:13px">AI 回答高频引用的内容类型结构</h3>
            <div class="table-wrap">
              <table class="dt compact">
                <thead><tr><th>引用内容类型</th><th class="num">引用提及合计</th><th class="num">覆盖 AI 搜索量</th><th class="num">代表域数</th><th>典型信源域名</th></tr></thead>
                <tbody>
                  ${(d.cited_content_types || []).map(ct => `<tr>
                    <td><strong>${A.esc(ct.type)}</strong></td>
                    <td class="num"><b>${A.fmtNum(ct.mentions)}</b></td>
                    <td class="num">${A.fmtCompact(ct.ai_vol)}</td>
                    <td class="num">${ct.domain_count}</td>
                    <td class="mono muted" style="font-size:11px">${A.esc(ct.examples)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 style="margin:0 0 8px;font-size:13px">核心被引用域名明细 Top 20</h3>
            <div class="table-wrap" style="max-height:360px;overflow-y:auto">
              <table class="dt compact">
                <thead><tr><th>AI 平台</th><th>引用域名</th><th>内容类型</th><th class="num">提及次数</th><th class="num">AI 搜索量</th></tr></thead>
                <tbody>
                  ${(d.cited_sources || []).slice(0, 20).map(s => `<tr>
                    <td><span class="pill ${s.platform.includes('ChatGPT') ? 'pill-purple' : 'pill-cobalt'}">${A.esc(s.platform)}</span></td>
                    <td class="mono"><strong>${A.esc(s.domain)}</strong></td>
                    <td class="muted">${A.esc(s.source_type)}</td>
                    <td class="num"><b>${A.fmtNum(s.mentions)}</b></td>
                    <td class="num">${A.fmtCompact(s.ai_vol)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>`;
    }

    root.innerHTML = `
      <div class="stack">
        ${decisionHtml}
        ${kpiStrip}

        <!-- Dual Charts: AI Referral Traffic & Revenue Trend + 12m LLM Visibility vs Competitors -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">AI 引荐流量 (GA4) 与 AI 订单/销售额月度趋势</h2>
                <div class="panel-sub">ChatGPT / Perplexity 等平台带来的可识别自然访问与真实成交增长轨迹</div>
              </div>
            </div>
            <div class="panel-body"><div id="m6AiOrdersChart" class="chart-box sm"></div></div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">DELLA vs 竞品 12 个月 AI 提及量走势（DataForSEO LLM History）</h2>
                <div class="panel-sub">追踪品牌域名在 AI 搜索答案中的长期可见度爬坡</div>
              </div>
              <div class="seg-tabs" id="m6PlatToggle">
                <button class="seg-tab ${llmPlat === 'google' ? 'active' : ''}" data-p="google">Google AI Overview</button>
                <button class="seg-tab ${llmPlat === 'chat_gpt' ? 'active' : ''}" data-p="chat_gpt">ChatGPT</button>
              </div>
            </div>
            <div class="panel-body"><div id="m6LlmTrendChart" class="chart-box sm"></div></div>
          </div>
        </div>

        <!-- 4-Tab GEO Workbench -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">GEO 监测台账：固定问题集、AI 订单明细、竞品对标与引用信源</h2>
              <div class="panel-sub">将「趋势观察指标」转化为「可复现、可记录、可协同的 GEO 周度工作流」</div>
            </div>
            <div class="seg-tabs" id="m6Tabs">
              <button class="seg-tab ${subTab === 'prompts' ? 'active' : ''}" data-t="prompts">固定问题集台账 (${panel.length})</button>
              <button class="seg-tab ${subTab === 'ai_orders' ? 'active' : ''}" data-t="ai_orders">AI 引荐流量与订单 (${s.ai_orders_2026})</button>
              <button class="seg-tab ${subTab === 'competitors' ? 'active' : ''}" data-t="competitors">竞品 AI 推荐对比 (${(d.competitor_ai_bench || []).length})</button>
              <button class="seg-tab ${subTab === 'sources' ? 'active' : ''}" data-t="sources">被引用内容类型与信源</button>
            </div>
          </div>
          <div class="panel-body">${subHtml}</div>
        </div>
      </div>
    `;

    root.querySelectorAll('#m6Tabs .seg-tab').forEach(b => b.addEventListener('click', () => { ui.m6Tab = b.dataset.t; render(root); }));
    root.querySelectorAll('#m6PlatToggle .seg-tab').forEach(b => b.addEventListener('click', () => { ui.m6Plat = b.dataset.p; render(root); }));
    document.getElementById('btnAddGeoPrompt')?.addEventListener('click', () => openPromptCheckModal(null, true));
    root.querySelectorAll('[data-check-gp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const it = panel.find(x => x.id === btn.dataset.checkGp);
        if (it) openPromptCheckModal(it, false);
      });
    });

    // Charts
    const t = C.theme();
    const ordM = d.ai_orders_monthly || [];
    const sessMap = Object.fromEntries((d.ai_ga4_monthly || []).map(x => [x.month, x.sessions]));
    const months6 = Array.from(new Set([...ordM.map(x => x.month), ...(d.ai_ga4_monthly || []).map(x => x.month)])).sort();
    const ordMap = Object.fromEntries(ordM.map(x => [x.month, x]));

    C.renderCombo('m6AiOrdersChart', {
      labels: months6,
      leftUnit: '$', rightUnit: '', leftName: 'AI 订单额($)', rightName: 'AI 会话/订单数',
      series: [
        { name: 'AI 订单交易额 (USD)', type: 'bar', color: t.purple, data: months6.map(m => ordMap[m]?.rev || 0) },
        { name: 'GA4 AI 引荐会话', type: 'line', yAxisIndex: 1, color: t.brand, width: 2.4, data: months6.map(m => sessMap[m] ?? null) },
        { name: 'AI 订单数', type: 'line', yAxisIndex: 1, color: t.warn, dashed: true, data: months6.map(m => ordMap[m]?.orders || 0) },
      ],
    });

    const llmMonths = d.llm_months || [];
    const platMap = (d.llm_trend || {})[llmPlat] || {};
    const targets = ['dellahome.com', 'senville.com', 'mrcool.com', 'hvacdirect.com', 'acdirect.com'].filter(k => platMap[k]);
    const pal = [t.purple, t.cobalt, t.warn, t.brand, t.ink3];
    if (llmMonths.length && targets.length) {
      C.renderCombo('m6LlmTrendChart', {
        labels: llmMonths,
        leftUnit: '', leftName: 'AI 提及数',
        series: targets.map((tg, idx) => ({
          name: tg === 'dellahome.com' ? 'dellahome.com (DELLA)' : tg,
          type: 'line',
          color: pal[idx % pal.length],
          width: tg === 'dellahome.com' ? 3 : 1.6,
          dashed: tg !== 'dellahome.com',
          data: llmMonths.map(m => platMap[tg]?.[m]?.mentions ?? null),
        })),
      });
    }
  }

  return { render };
})();
