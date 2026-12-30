/* ==========================================================================
   Module 01: SEO 经营结果看板
   ========================================================================== */
window.SeoM1 = (() => {
  function render(root) {
    const A = window.SeoApp;
    const C = window.SeoCharts;
    const d = A.state.data.m1;
    const cfg = A.state.cfg;
    const per = A.state.period;
    const p = d.periods[per] || d.periods.mtd;
    const trendMode = A.state.ui.m1TrendMode || 'monthly';

    // Top-right module controls
    const ctrl = document.getElementById('pageControls');
    if (ctrl) {
      ctrl.innerHTML = `<span class="pill pill-brand">窗口：${A.esc(p.label)}（${A.esc(p.date_range)}）</span>`;
    }

    // 4-Question Executive Decision Strip
    const nbShare = p.non_brand_share_pct;
    const nbHealthy = nbShare != null && nbShare >= cfg.nonBrandShare * 0.9;
    const orgRevProgress = p.organic_revenue != null && per === 'mtd'
      ? Math.round(p.organic_revenue / Math.max(1, cfg.orgRevenue) * 100) : null;
    const assistedLift = (p.shopify_first_orders && p.shopify_last_orders)
      ? Math.round(((p.shopify_first_orders - p.shopify_last_orders) / p.shopify_last_orders) * 100) : null;

    const decisionHtml = A.renderDecisionStrip([
      {
        q: '非品牌获客能力是否健康？',
        tag: nbHealthy ? '独立获客强' : '需防品牌依赖',
        tagCls: nbHealthy ? 'pos' : 'warn',
        metric: `${A.fmtPct(nbShare, 1)} <span class="muted" style="font-size:12px;font-weight:500">非品牌占比</span>`,
        body: `非品牌点击 <b>${A.fmtNum(p.non_brand_clicks)}</b> vs 品牌点击 <b>${A.fmtNum(p.brand_clicks)}</b>；非品牌均排 ${A.fmtPos(p.non_brand_pos)}，独立拉新能力远高于品牌词自然搜索依赖。`,
      },
      {
        q: 'SEO 对全站营收贡献如何？',
        tag: p.organic_rev_share_pct >= cfg.orgRevShare ? '达成占比目标' : '仍有放量空间',
        tagCls: p.organic_rev_share_pct >= cfg.orgRevShare ? 'pos' : 'brand',
        metric: `${A.fmtUsd(p.organic_revenue)} <span class="muted" style="font-size:12px;font-weight:500">占比 ${A.fmtPct(p.organic_rev_share_pct, 1)}</span>`,
        body: p.organic_revenue != null
          ? `Attribuly 末次归因 <b>${A.fmtNum(p.organic_orders)} 单</b>（新客 ${A.fmtNum(p.organic_new_orders)} 单）${orgRevProgress != null ? `，已达月度营收目标 <b>${orgRevProgress}%</b>` : ''}。`
          : `当前窗口（${A.esc(p.label)}）仅展示 GSC 与 GA4 全年基线；查看营收归因请切换至「12月 MTD / Q4 / 11月」。`,
      },
      {
        q: 'SEO 辅助转化价值有多大？',
        tag: '低估警示',
        tagCls: 'brand',
        metric: p.shopify_first_orders != null
          ? `+${assistedLift != null ? assistedLift : '—'}% <span class="muted" style="font-size:12px;font-weight:500">首触 vs 末触</span>`
          : '切换月/季查看',
        body: p.shopify_first_orders != null
          ? `Shopify 首触 <b>${A.fmtNum(p.shopify_first_orders)} 单</b>（${A.fmtUsd(p.shopify_first_rev)}）vs 末触 <b>${A.fmtNum(p.shopify_last_orders)} 单</b>；Align v2 参与 <b>${A.fmtNum(p.align_full_orders)} 单（${A.fmtUsd(p.align_full_rev)}）</b>，纯辅助 <b>+${A.fmtNum(p.align_assisted_orders)} 单</b>。`
          : `请切换至 12月 MTD 或 2026 Q4 查看多触点归因与纯辅助订单拆解。`,
      },
      {
        q: '自然流量转化质量达标吗？',
        tag: (p.organic_cvr_pct || 0) >= 1.2 ? '转化稳健' : '漏斗待提效',
        tagCls: (p.organic_cvr_pct || 0) >= 1.2 ? 'pos' : 'warn',
        metric: p.organic_cvr_pct != null ? `${A.fmtPct(p.organic_cvr_pct, 2)} <span class="muted" style="font-size:12px;font-weight:500">自然 CVR</span>` : `${A.fmtPct(p.ga4_organic_eng_rate, 1)} <span class="muted" style="font-size:12px;font-weight:500">互动率</span>`,
        body: `GA4 自然会话 <b>${A.fmtNum(p.ga4_organic_sessions)}</b>（占全站 ${A.fmtPct(p.ga4_organic_session_share_pct, 1)}），互动率 <b>${A.fmtPct(p.ga4_organic_eng_rate, 1)}</b>，自然加购事件 <b>${A.fmtNum(p.ga4_organic_atc)}</b> 次。`,
      },
    ]);

    // 10 Core KPI Cards (exact 10 metrics + management meaning from user's table!)
    const kpi10 = [
      {
        label: 'Organic Clicks', val: A.fmtNum(p.gsc_clicks), meaning: '管理意义：自然搜索点击增长',
        sub: `CTR ${A.fmtPct(p.gsc_ctr_pct, 2)} ${p.prev_gsc_clicks ? A.fmtDelta(p.gsc_clicks, p.prev_gsc_clicks) : ''}`,
        prog: per === 'mtd' ? Math.min(100, (p.gsc_clicks / Math.max(1, cfg.orgClicks)) * 100) : null,
        progTxt: per === 'mtd' ? `目标 ${A.fmtNum(cfg.orgClicks)}` : null,
      },
      {
        label: 'Organic Impressions', val: A.fmtCompact(p.gsc_impressions), meaning: '管理意义：搜索曝光增长',
        sub: `精确 ${A.fmtNum(p.gsc_impressions)} ${p.prev_gsc_impressions ? A.fmtDelta(p.gsc_impressions, p.prev_gsc_impressions) : ''}`,
      },
      {
        label: 'Organic Sessions (GA4)', val: A.fmtNum(p.ga4_organic_sessions), meaning: '管理意义：实际进入网站的自然流量',
        sub: `全站占比 ${A.fmtPct(p.ga4_organic_session_share_pct, 1)} · 互动率 ${A.fmtPct(p.ga4_organic_eng_rate, 1)}`,
      },
      {
        label: 'Organic Revenue', val: A.fmtUsd(p.organic_revenue), meaning: '管理意义：自然搜索归因销售额', highlight: true,
        sub: p.attr_first_rev ? `First Click ${A.fmtUsd(p.attr_first_rev)}` : 'Attribuly 末次归因',
        prog: (per === 'mtd' && p.organic_revenue != null) ? Math.min(100, (p.organic_revenue / Math.max(1, cfg.orgRevenue)) * 100) : null,
        progTxt: per === 'mtd' ? `目标 ${A.fmtUsd(cfg.orgRevenue)}` : null,
      },
      {
        label: 'Organic Orders', val: p.organic_orders != null ? A.fmtNum(p.organic_orders) : '—', meaning: '管理意义：自然搜索归因订单',
        sub: p.organic_new_orders != null ? `新客 ${A.fmtNum(p.organic_new_orders)} 单 (${A.fmtPct(p.organic_new_orders / Math.max(1, p.organic_orders) * 100, 0)})` : 'Attribuly 归因订单',
      },
      {
        label: 'Organic CVR', val: A.fmtPct(p.organic_cvr_pct, 2), meaning: '管理意义：自然流量转化质量',
        sub: `自然加购 ${A.fmtNum(p.ga4_organic_atc)} 次 · GA4直购 ${A.fmtNum(p.ga4_organic_purchases)} 单`,
      },
      {
        label: '非品牌词点击量', val: A.fmtNum(p.non_brand_clicks), meaning: '管理意义：新需求获取能力', highlight: true,
        sub: `曝光 ${A.fmtCompact(p.non_brand_impr)} · CTR ${A.fmtPct(p.non_brand_ctr_pct, 2)} · 均排 ${A.fmtPos(p.non_brand_pos)}`,
      },
      {
        label: '非品牌词点击占比', val: A.fmtPct(p.non_brand_share_pct, 1), meaning: '管理意义：对品牌已有知名度的依赖程度',
        sub: `品牌词 ${A.fmtNum(p.brand_clicks)} (${A.fmtPct(p.brand_share_pct, 1)}) · 品牌均排 ${A.fmtPos(p.brand_pos)}`,
        prog: p.non_brand_share_pct != null ? Math.min(100, p.non_brand_share_pct) : null,
        progTxt: `目标 ≥${cfg.nonBrandShare}%`,
      },
      {
        label: '自然搜索销售额占比', val: A.fmtPct(p.organic_rev_share_pct, 1), meaning: '管理意义：SEO 在全站经营中的贡献',
        sub: p.total_attr_rev ? `全站归因总额 ${A.fmtUsd(p.total_attr_rev)}` : '切至月度/Q4 查看',
        prog: p.organic_rev_share_pct != null ? Math.min(100, (p.organic_rev_share_pct / Math.max(1, cfg.orgRevShare)) * 100) : null,
        progTxt: `目标 ${cfg.orgRevShare}%`,
      },
      {
        label: 'SEO 辅助转化', val: p.align_assisted_orders != null ? `+${A.fmtNum(p.align_assisted_orders)} 单` : (p.shopify_first_orders ? `${A.fmtNum(p.shopify_first_orders)} 首触` : '—'),
        meaning: '管理意义：SEO 在购买前期的参与情况', highlight: true,
        sub: p.align_assisted_rev != null ? `Align 辅助额 ${A.fmtUsd(p.align_assisted_rev)} · 首触 ${A.fmtNum(p.shopify_first_orders)} 单` : '仅末次归因会严重低估 SEO',
      },
    ];

    const kpiGridHtml = `<div class="grid-5">${kpi10.map(k => `
      <div class="kpi-card ${k.highlight ? 'highlight' : ''}">
        <div class="kpi-label"><span>${A.esc(k.label)}</span></div>
        <div class="kpi-val">${k.val}</div>
        ${k.prog != null ? `
          <div class="progress-track"><div class="progress-fill ${k.prog >= 85 ? 'pos' : k.prog >= 55 ? '' : 'warn'}" style="width:${k.prog.toFixed(0)}%"></div></div>
          <div class="kpi-sub"><span>${A.esc(k.progTxt || '')}</span><span>${k.prog.toFixed(0)}%</span></div>
        ` : `<div class="kpi-sub">${k.sub}</div>`}
        ${k.prog != null ? `<div class="kpi-sub" style="margin-top:3px">${k.sub}</div>` : ''}
        <div class="kpi-meaning">${A.esc(k.meaning)}</div>
      </div>
    `).join('')}</div>`;

    // Brand vs Non-Brand Examples Table (real DELLA queries)
    const brandExHtml = `
      <div class="table-wrap">
        <table class="dt compact">
          <thead>
            <tr>
              <th>词类分桶</th>
              <th>DELLA 实测搜索词 (USA 30d)</th>
              <th>GSC 原生标记</th>
              <th class="num">30天点击</th>
              <th class="num">30天曝光</th>
              <th class="num">CTR</th>
              <th class="num">均排</th>
            </tr>
          </thead>
          <tbody>
            ${(d.brand_examples || []).map(r => {
              const cls = r.bucket === '品牌词' ? 'pill-cobalt' : r.bucket === '非品牌商业/交易词' ? 'pill-brand' : 'pill-neutral';
              return `<tr>
                <td><span class="pill ${cls}">${A.esc(r.bucket)}</span></td>
                <td><strong>${A.esc(r.query)}</strong></td>
                <td><span class="mono muted" style="font-size:11px">${A.esc(r.gsc_native_cls)}</span></td>
                <td class="num"><b>${A.fmtNum(r.clicks)}</b></td>
                <td class="num">${A.fmtNum(r.impressions)}</td>
                <td class="num">${A.fmtPct(r.ctr_pct, 2)}</td>
                <td class="num">${A.rankChip(r.pos)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;

    // Multi-model attribution comparison table
    const pAttr = d.periods[per === 'ytd' || per === 'nov' ? 'mtd' : per] || d.periods.mtd;
    const attrCompareHtml = `
      <div class="table-wrap">
        <table class="dt">
          <thead>
            <tr>
              <th>归因体系与模型</th>
              <th>管理视角</th>
              <th class="num">自然搜索订单</th>
              <th class="num">归因销售额 (USD)</th>
              <th>解读要点</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Attribuly · Last Click</strong></td>
              <td><span class="pill pill-neutral">收口成交口径</span></td>
              <td class="num"><b>${A.fmtNum(pAttr.organic_orders)}</b></td>
              <td class="num"><b>${A.fmtUsd(pAttr.organic_revenue)}</b></td>
              <td class="muted">与 DTC 总看板对齐，反映自然流量直接收口贡献</td>
            </tr>
            <tr>
              <td><strong>Attribuly · Linear</strong></td>
              <td><span class="pill pill-info">全路径均分</span></td>
              <td class="num">${A.fmtNum(pAttr.attr_linear_orders, 1)}</td>
              <td class="num">${A.fmtUsd(pAttr.attr_linear_rev)}</td>
              <td class="muted">多触点平权分摊后的自然搜索商业价值</td>
            </tr>
            <tr>
              <td><strong>Attribuly · First Click</strong></td>
              <td><span class="pill pill-brand">首次获客发现</span></td>
              <td class="num">${A.fmtNum(pAttr.attr_first_orders)}</td>
              <td class="num"><b>${A.fmtUsd(pAttr.attr_first_rev)}</b></td>
              <td class="muted">首次引流金额显著高于末次，体现 SEO 获新拉新价值</td>
            </tr>
            <tr>
              <td><strong>Shopify · First Visit vs Last Visit</strong></td>
              <td><span class="pill pill-pos">站内原生旅程</span></td>
              <td class="num"><b>${A.fmtNum(pAttr.shopify_first_orders)}</b> / ${A.fmtNum(pAttr.shopify_last_orders)}</td>
              <td class="num"><b>${A.fmtUsd(pAttr.shopify_first_rev)}</b> / ${A.fmtUsd(pAttr.shopify_last_rev)}</td>
              <td class="muted">首访单数高出末访 +${pAttr.shopify_last_orders ? Math.round((pAttr.shopify_first_orders - pAttr.shopify_last_orders) / pAttr.shopify_last_orders * 100) : '—'}%；另含 Google 免费商品列表首访 ${A.fmtNum(pAttr.shopify_free_first)} 单</td>
            </tr>
            <tr>
              <td><strong>Align v2 · Full-Credit 参与度</strong></td>
              <td><span class="pill pill-purple">纯辅助广度(非加总)</span></td>
              <td class="num"><b>${A.fmtNum(pAttr.align_full_orders)}</b> (末次 ${A.fmtNum(pAttr.align_last_orders)})</td>
              <td class="num"><b>${A.fmtUsd(pAttr.align_full_rev)}</b></td>
              <td class="muted">纯辅助（非末次收口但路径含自然搜索）：<b>+${A.fmtNum(pAttr.align_assisted_orders)} 单 / ${A.fmtUsd(pAttr.align_assisted_rev)}</b></td>
            </tr>
          </tbody>
        </table>
      </div>`;

    // Assisted Journeys Evidence Table
    const journeysHtml = `
      <div class="table-wrap" style="max-height:330px;overflow-y:auto">
        <table class="dt compact">
          <thead>
            <tr>
              <th>脱敏订单号</th>
              <th>转化日期</th>
              <th class="num">订单金额</th>
              <th>首次触点（SEO 获客）</th>
              <th>最终收口渠道</th>
              <th class="num">触点数</th>
              <th>客群</th>
            </tr>
          </thead>
          <tbody>
            ${(d.assisted_journeys || []).slice(0, 18).map(j => `
              <tr>
                <td class="mono"><b>${A.esc(j.order_name)}</b></td>
                <td class="mono muted">${A.esc(j.day)}</td>
                <td class="num"><b class="pos">${A.fmtUsd(j.total_usd)}</b></td>
                <td><span class="pill pill-brand">${A.esc(j.first_source)}</span></td>
                <td><span class="pill pill-neutral">${A.esc(j.last_channel)} (${A.esc(j.last_source)})</span></td>
                <td class="num">${A.fmtNum(j.touch_count)}</td>
                <td>${j.is_new ? '<span class="pill pill-pos">新客</span>' : '<span class="pill pill-neutral">老客</span>'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>`;

    root.innerHTML = `
      <div class="stack">
        ${decisionHtml}
        ${kpiGridHtml}

        <!-- Brand vs Non-Brand Trend + Paid Brand Ads Comparison -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">品牌词 vs 非品牌词独立拆分趋势 &amp; 广告联动校验</h2>
              <div class="panel-sub">严格区分「非品牌新需求获取能力」与「品牌搜索增长（需对照同期品牌广告投入判断是否为广告外溢）」</div>
            </div>
            <div class="panel-tools">
              <div class="seg-tabs" id="m1TrendToggle">
                <button class="seg-tab ${trendMode === 'monthly' ? 'active' : ''}" data-mode="monthly">月度趋势 (13个月)</button>
                <button class="seg-tab ${trendMode === 'daily' ? 'active' : ''}" data-mode="daily">日度趋势 (近90天)</button>
              </div>
            </div>
          </div>
          <div class="panel-body">
            <div class="grid-2">
              <div>
                <div class="muted" style="font-size:12px;font-weight:600;margin-bottom:6px">① 品牌词点击 vs 非品牌词点击 &amp; 非品牌占比 (%)</div>
                <div id="m1BrandSplitChart" class="chart-box"></div>
              </div>
              <div>
                <div class="muted" style="font-size:12px;font-weight:600;margin-bottom:6px">② 自然归因营收、自然销售额占比与付费广告花费联动</div>
                <div id="m1RevAdsChart" class="chart-box"></div>
              </div>
            </div>
            <div class="callout brand" style="margin-top:12px">
              <strong>品牌 vs 非品牌拆解观察：</strong>DELLA 2026 年自然点击以 <b>非品牌词为主（81.7%–89.9%）</b>，说明 SEO 具备很强的独立拉新能力而非仅吃品牌红利。但需警惕：12 月淡季非品牌曝光与点击回落，同时 Google 品牌词/全盘付费广告变动会影响品牌词搜索量，周会复盘必须将「非品牌点击」作为 SEO 团队核心北极星指标。
            </div>
          </div>
        </div>

        <!-- DELLA Real Query Taxonomy & Multi-Model Assisted Attribution -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">DELLA 品牌词 / 非品牌商业词 / 非品牌信息词实测样本</h2>
                <div class="panel-sub">近 30 天美国 GSC 真实搜索词表现（含 Google 原生分类与字面品牌核对）</div>
              </div>
            </div>
            <div class="panel-body">${brandExHtml}</div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">全渠道归因口径对比 &amp; SEO 辅助转化证明（${A.esc(pAttr.label)}）</h2>
                <div class="panel-sub">打破「唯 Last-Click 论」：展示 SEO 在购买早期发现与中期促单中的真实参与度</div>
              </div>
            </div>
            <div class="panel-body">${attrCompareHtml}</div>
          </div>
        </div>

        <!-- Real Multi-Touch Assisted Orders -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">SEO 辅助转化真实订单旅程样本（Q4 脱敏明细）</h2>
              <div class="panel-sub">以下订单首次或购前通过 Google 自然搜索进入 dellahome.com，最终通过优惠券站 (SimplyCodes)、Direct、Affiliate 或付费广告完成收口——在末次归因下 SEO 记为 $0，但实际承担了核心获客角色</div>
            </div>
            <span class="pill pill-pos">共捕获 ${(d.assisted_journeys || []).length} 笔典型高客单辅助订单</span>
          </div>
          <div class="panel-body">${journeysHtml}</div>
        </div>
      </div>
    `;

    // Bind trend switcher
    root.querySelectorAll('#m1TrendToggle .seg-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        A.state.ui.m1TrendMode = btn.dataset.mode;
        render(root);
      });
    });

    // Render Charts
    const t = C.theme();
    if (trendMode === 'monthly') {
      const mt = d.monthly_trend || [];
      C.renderCombo('m1BrandSplitChart', {
        labels: mt.map(r => r.month),
        leftUnit: 'K', rightUnit: '%', leftName: 'Clicks', rightName: '非品牌%',
        series: [
          { name: '非品牌词点击', type: 'bar', stack: 'clk', color: t.brand, data: mt.map(r => r.non_brand_clicks ?? r.gsc_clicks) },
          { name: '品牌词点击', type: 'bar', stack: 'clk', color: t.cobalt, data: mt.map(r => r.brand_clicks ?? 0) },
          { name: '非品牌占比 %', type: 'line', yAxisIndex: 1, color: t.warn, data: mt.map(r => r.non_brand_share_pct) },
        ],
      });
      const mtRev = mt.filter(r => r.month >= '2026-07');
      C.renderCombo('m1RevAdsChart', {
        labels: mtRev.map(r => r.month),
        leftUnit: '$', rightUnit: '%', leftName: 'USD', rightName: '自然占比%',
        series: [
          { name: '自然归因销售额 (Attribuly)', type: 'bar', color: t.pos, data: mtRev.map(r => r.organic_revenue) },
          { name: '全站付费广告花费', type: 'bar', color: t.cobalt, opacity: 0.35, data: mtRev.map(r => r.total_ad_spend) },
          { name: '自然销售额占比 %', type: 'line', yAxisIndex: 1, color: t.warn, data: mtRev.map(r => r.organic_rev_share_pct) },
        ],
      });
    } else {
      const dt = d.daily_trend || [];
      C.renderCombo('m1BrandSplitChart', {
        labels: dt.map(r => r.d.slice(5)),
        leftUnit: '', rightUnit: '%', leftName: '日点击', rightName: '非品牌%',
        series: [
          { name: '非品牌词日点击', type: 'bar', stack: 'clk', color: t.brand, data: dt.map(r => r.non_brand_clicks) },
          { name: '品牌词日点击', type: 'bar', stack: 'clk', color: t.cobalt, data: dt.map(r => r.brand_clicks) },
          { name: '非品牌占比 %', type: 'line', yAxisIndex: 1, color: t.warn, symbolSize: 3, data: dt.map(r => r.nb_share) },
        ],
      });
      C.renderCombo('m1RevAdsChart', {
        labels: dt.map(r => r.d.slice(5)),
        leftUnit: '$', rightUnit: '', leftName: '广告花费($)', rightName: '品牌词日点击',
        series: [
          { name: 'Google 品牌相关广告日花费', type: 'bar', color: t.cobalt, opacity: 0.55, data: dt.map(r => r.google_brand_spend) },
          { name: '品牌词自然日点击', type: 'line', yAxisIndex: 1, color: t.brand, symbolSize: 4, data: dt.map(r => r.brand_clicks) },
          { name: '非品牌词自然日点击', type: 'line', yAxisIndex: 1, color: t.pos, dashed: true, symbolSize: 3, data: dt.map(r => r.non_brand_clicks) },
        ],
      });
    }
  }

  return { render };
})();
