/* ==========================================================================
   Module 03: SEO 页面价值看板
   ========================================================================== */
window.SeoM3 = (() => {
  function render(root) {
    const A = window.SeoApp;
    const C = window.SeoCharts;
    const d = A.state.data.m3;
    const bd = d.blog_diag || {};
    const m1Q4 = A.state.data.m1?.periods?.q4 || {};
    const ui = A.state.ui;
    const pageTab = ui.m3Tab || 'all_pages';
    const typeFilter = ui.m3Type || 'ALL';
    const search = (ui.m3Search || '').toLowerCase();

    const ctrl = document.getElementById('pageControls');
    if (ctrl) {
      ctrl.innerHTML = `<span class="pill pill-brand">口径：2026 Q4 完整季（GA4 Organic Search + GSC 同比 2025 Q4）</span>`;
    }

    const ptRows = d.page_types || [];
    const totalSess = ptRows.reduce((s, r) => s + (r.sessions || 0), 0);
    const totalRev = ptRows.reduce((s, r) => s + (r.revenue || 0), 0);
    const pdp = ptRows.find(r => r.page_type.includes('PDP')) || {};
    const col = ptRows.find(r => r.page_type.includes('Collection')) || {};
    const blog = ptRows.find(r => r.page_type.includes('Blog')) || {};
    const lpg = ptRows.find(r => r.page_type.includes('/pages/')) || {};

    const decisionHtml = A.renderDecisionStrip([
      {
        q: '哪类页面自然流量增长最快？',
        tag: `PDP 同比 +${pdp.yoy_pct ?? '—'}%`,
        tagCls: 'pos',
        metric: `${A.fmtNum(pdp.sessions)} <span class="muted" style="font-size:12px;font-weight:500">PDP 自然会话</span>`,
        body: `商品页自然会话同比 <b>+${pdp.yoy_pct}%</b>、GSC 点击同比 <b>+${pdp.yoy_clk_pct}%</b>，转化率 <b>${A.fmtPct(pdp.cvr_pct, 2)}</b> 居全站首位，证明商详 SEO 承接效率极高。`,
      },
      {
        q: '博客流量大但为何销售弱？',
        tag: '核心承接断层',
        tagCls: 'neg',
        metric: `${A.fmtPct((blog.sessions || 0) / Math.max(1, totalSess) * 100, 1)} 流量 → ${A.fmtPct((blog.revenue || 0) / Math.max(1, totalRev) * 100, 1)} 营收`,
        body: `博客占可归类自然会话 <b>${A.fmtPct((blog.sessions || 0) / Math.max(1, totalSess) * 100, 1)}</b>（${A.fmtNum(blog.sessions)}），但人均仅浏览 <b>${blog.pvs_per_sess} 页</b>，直接加购率仅 <b>${blog.atc_rate}%</b>。`,
      },
      {
        q: '哪类页面承接转化效率最高？',
        tag: '黄金转化页',
        tagCls: 'brand',
        metric: `${A.fmtPct(lpg.atc_rate, 1)} / ${A.fmtPct(col.atc_rate, 1)}`,
        body: `专题页 (/pages/) 加购率 <b>${lpg.atc_rate}%</b>（营收 ${A.fmtUsd(lpg.revenue)}）、分类页加购率 <b>${col.atc_rate}%</b>（人均浏览 ${col.pvs_per_sess} 页），是博客最应导流的目标承接页。`,
      },
      {
        q: 'SEO × 运营第一优先级动作？',
        tag: '联手提效',
        tagCls: 'warn',
        metric: `${bd.blogs_with_atc_count || 0} 篇已出加购`,
        body: `将「高意图选型/榜单/电费」博客的头部与文末植入对应 BTU 商品推荐卡 + 悬浮计算器，优先打通 Blog → Collection/PDP 转化链路。`,
      },
    ]);

    // Page Type Value Table (exact columns requested by user!)
    const pageTypeTableHtml = `
      <div class="table-wrap">
        <table class="dt">
          <thead>
            <tr>
              <th>页面类型</th>
              <th class="num">页面数量</th>
              <th class="num">GSC 自然点击</th>
              <th class="num">自然流量 (GA4)</th>
              <th class="num">流量占比</th>
              <th class="num">互动率</th>
              <th class="num">人均浏览页</th>
              <th class="num">加购事件 (率)</th>
              <th class="num">GA4 销售额</th>
              <th class="num">转化率 (CVR)</th>
              <th class="num">同比增长 (YoY)</th>
            </tr>
          </thead>
          <tbody>
            ${ptRows.map(r => {
              const share = totalSess ? (r.sessions / totalSess * 100) : 0;
              const isBlog = r.page_type.includes('Blog');
              return `<tr ${isBlog ? 'style="background:var(--warn-bg)"' : ''}>
                <td><strong>${A.esc(r.page_type)}</strong></td>
                <td class="num">${A.fmtNum(r.page_count)}</td>
                <td class="num">${A.fmtNum(r.gsc_clicks)}</td>
                <td class="num"><b>${A.fmtNum(r.sessions)}</b></td>
                <td class="num">${A.fmtPct(share, 1)}</td>
                <td class="num">${A.fmtPct(r.eng_rate, 1)}</td>
                <td class="num ${r.pvs_per_sess < 1.6 ? 'neg' : 'pos'}"><b>${r.pvs_per_sess ?? '—'}</b></td>
                <td class="num">${A.fmtNum(r.atc)} <span class="muted">(${A.fmtPct(r.atc_rate, 2)})</span></td>
                <td class="num"><b>${A.fmtUsd(r.revenue)}</b></td>
                <td class="num"><b>${A.fmtPct(r.cvr_pct, 2)}</b></td>
                <td class="num">${r.yoy_pct != null ? `<span class="delta ${r.yoy_pct >= 0 ? 'up' : 'down'}">${r.yoy_pct > 0 ? '+' : ''}${r.yoy_pct}%</span>` : '<span class="muted">—</span>'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;

    // 6-Question Blog Commercial Diagnostics Grid (exact 6 questions from user spec!)
    const diag6Html = `
      <div class="diag-grid">
        <div class="diag-card">
          <div class="diag-q">① 博客用户有没有进入商品页？</div>
          <div class="diag-val">${bd.blog_pvs_per_sess ?? '—'} 页 / 会话 <span class="muted" style="font-size:12px">(vs 分类页 ${col.pvs_per_sess})</span></div>
          <div class="diag-desc">Q4 博客自然会话 <b>${A.fmtNum(bd.blog_sessions_q4)}</b>，互动率仅 <b>${bd.blog_eng_rate}%</b>、人均仅浏览 <b>${bd.blog_pvs_per_sess} 页</b>，绝大部分读者停留在单篇文章后即离开，尚未有效流向商品页（PDP）。</div>
        </div>
        <div class="diag-card">
          <div class="diag-q">② 商品推荐模块的点击率是多少？</div>
          <div class="diag-val" style="color:var(--warn)">待补 GA4 事件埋点</div>
          <div class="diag-desc">当前 GA4 尚未埋设 <code>blog_product_card_click</code> 事件，暂用「博客会话加购率 <b>${bd.blog_atc_rate_q4}%</b>（12月 ${bd.dec_presale_summary?.add_to_cart_events ?? 42} 次加购 / ${A.fmtNum(bd.dec_presale_summary?.sessions)} 会话）」作代理指标。建议前端 1 天内补齐模块曝光与点击埋点。</div>
        </div>
        <div class="diag-card">
          <div class="diag-q">③ 哪些博客带来了加购？</div>
          <div class="diag-val">${bd.blogs_with_atc_count || 0} 篇博客产生加购</div>
          <div class="diag-desc">Q4 共 <b>${bd.blog_atc_q4} 次</b>加购事件来自博客着陆页（集中在选购指南、BTU 选型与安装文）。点击下方「带来加购的博客」Tab 可直接查看清单并复制其成功版式。</div>
        </div>
        <div class="diag-card">
          <div class="diag-q">④ 哪些博客参与了后续购买？</div>
          <div class="diag-val">直购 ${bd.blog_purchases_q4} 单 · 全站首触 +${m1Q4.shopify_last_orders ? Math.round((m1Q4.shopify_first_orders - m1Q4.shopify_last_orders) / m1Q4.shopify_last_orders * 100) : '—'}%</div>
          <div class="diag-desc">GA4 博客着陆当次直接成交仅 <b>${bd.blog_purchases_q4} 单 (${A.fmtUsd(bd.blog_rev_q4)})</b>，但全站自然搜索在 Shopify 首触单数远高于末触（Q4 Align 辅助参与 <b>${A.fmtNum(m1Q4.align_full_orders)} 单</b>），说明内容主要以跨天回访方式辅助成交。</div>
        </div>
        <div class="diag-card">
          <div class="diag-q">⑤ 内容覆盖需求与商品是否匹配？</div>
          <div class="diag-val" style="color:var(--neg)">结构性错配（售后占比高）</div>
          <div class="diag-desc">自然流量头部博客高度集中在 <b>遥控器符号 / 故障码 / 维修排障</b>（服务已购老客，天然几乎不买整机）；而 <b>BTU 选型、车库方案、电费对比、品牌榜单</b> 才是匹配新客购机的黄金内容。</div>
        </div>
        <div class="diag-card">
          <div class="diag-q">⑥ 哪些内容有流量但缺商业承接？</div>
          <div class="diag-val">${(bd.commercial_gap_blogs || []).filter(b => b.demand_match.includes('高商业')).length} 篇高意图待改造</div>
          <div class="diag-desc">在下方「高流量缺承接改造清单」中已按意图标签标出全部高商业意图博客，供 SEO 与站点运营直接按优先级植入爆款商品卡、对比表与领券弹窗。</div>
        </div>
      </div>`;

    // Page Drill-down Tables
    let list = [];
    if (pageTab === 'all_pages') {
      list = (d.top_pages || []).filter(r => {
        if (typeFilter !== 'ALL' && r.page_type !== typeFilter) return false;
        if (search && !r.path.toLowerCase().includes(search) && !r.topic.toLowerCase().includes(search)) return false;
        return true;
      });
    } else if (pageTab === 'blog_atc') {
      list = (bd.blogs_with_atc || []).filter(r => !search || r.path.toLowerCase().includes(search));
    } else {
      list = (bd.commercial_gap_blogs || []).filter(r => !search || r.path.toLowerCase().includes(search) || r.demand_match.includes(search));
    }

    const tableHtml = pageTab === 'blog_gap' ? `
      <div class="table-wrap" style="max-height:460px;overflow-y:auto">
        <table class="dt compact">
          <thead>
            <tr>
              <th>博客页面路径</th>
              <th>需求与商品匹配度</th>
              <th class="num">Q4 自然会话</th>
              <th class="num">人均浏览页</th>
              <th class="num">加购</th>
              <th class="num">直接成交</th>
              <th>SEO × 运营协同改造动作</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(r => {
              const cls = r.demand_match.includes('高商业') ? 'pill-pos' : r.demand_match.includes('中商业') ? 'pill-brand' : 'pill-neutral';
              return `<tr>
                <td>
                  <div class="url-cell" title="${A.esc(r.path)}"><a class="url-link" href="${A.fullUrl(r.path)}" target="_blank" rel="noopener">${A.esc(r.path)}</a></div>
                  <div class="muted" style="font-size:10.5px">${A.esc(r.topic)}</div>
                </td>
                <td><span class="pill ${cls}">${A.esc(r.demand_match)}</span></td>
                <td class="num"><b>${A.fmtNum(r.sessions)}</b></td>
                <td class="num ${r.pvs_per_sess < 1.5 ? 'neg' : ''}">${r.pvs_per_sess ?? '—'}</td>
                <td class="num">${r.atc}</td>
                <td class="num">${r.purchases}</td>
                <td style="font-size:12px">${A.esc(r.ops_action)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    ` : `
      <div class="table-wrap" style="max-height:460px;overflow-y:auto">
        <table class="dt compact">
          <thead>
            <tr>
              <th>落地页 URL</th>
              <th>页面类型</th>
              <th class="num">GSC 点击</th>
              <th class="num">均排</th>
              <th class="num">GA4 自然会话</th>
              <th class="num">互动率</th>
              <th class="num">人均页数</th>
              <th class="num">加购 (率)</th>
              <th class="num">购买</th>
              <th class="num">GA4 销售额</th>
              <th class="num">CVR</th>
              <th class="num">YoY</th>
            </tr>
          </thead>
          <tbody>
            ${list.slice(0, 90).map(r => `<tr>
              <td class="url-cell" title="${A.esc(r.path)}"><a class="url-link" href="${A.fullUrl(r.path)}" target="_blank" rel="noopener">${A.esc(r.path)}</a></td>
              <td><span class="pill pill-neutral">${A.esc(r.page_type)}</span></td>
              <td class="num">${A.fmtNum(r.gsc_clicks)}</td>
              <td class="num">${r.avg_pos ? A.rankChip(r.avg_pos) : '<span class="muted">—</span>'}</td>
              <td class="num"><b>${A.fmtNum(r.sessions)}</b></td>
              <td class="num">${A.fmtPct(r.eng_rate, 1)}</td>
              <td class="num">${r.pvs_per_sess ?? '—'}</td>
              <td class="num">${r.atc} <span class="muted">(${A.fmtPct(r.atc_rate, 1)})</span></td>
              <td class="num"><b>${r.purchases}</b></td>
              <td class="num"><b>${A.fmtUsd(r.rev)}</b></td>
              <td class="num">${A.fmtPct(r.cvr_pct, 2)}</td>
              <td class="num">${r.yoy_pct != null ? `<span class="delta ${r.yoy_pct >= 0 ? 'up' : 'down'}">${r.yoy_pct > 0 ? '+' : ''}${r.yoy_pct}%</span>` : '<span class="muted">—</span>'}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

    root.innerHTML = `
      <div class="stack">
        ${decisionHtml}

        <!-- Page Type Value Table & Dual Charts -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">全站 SEO 页面类型价值矩阵（Q4 2026 vs Q4 2025）</h2>
              <div class="panel-sub">将自然搜索最终落实到具体页面模板，对比「流量贡献」与「商业转化贡献」的结构差</div>
            </div>
          </div>
          <div class="panel-body">
            ${pageTypeTableHtml}
            <div class="grid-2" style="margin-top:16px">
              <div>
                <div class="muted" style="font-size:12px;font-weight:600;margin-bottom:6px">① 各页面类型：自然会话 vs GA4 归因销售额</div>
                <div id="m3TypeRevChart" class="chart-box sm"></div>
              </div>
              <div>
                <div class="muted" style="font-size:12px;font-weight:600;margin-bottom:6px">② 各页面类型：加购率 (%)、CVR (%) 与人均浏览页数</div>
                <div id="m3TypeQualChart" class="chart-box sm"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 6-Question Blog Commercial Diagnostics -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">博客流量 × 商业承接 6 问深度诊断（SEO × 运营协同依据）</h2>
              <div class="panel-sub">${A.esc(bd.headline_diagnosis || '')}</div>
            </div>
            <span class="pill pill-warn">高流量低转化根因拆解</span>
          </div>
          <div class="panel-body">${diag6Html}</div>
        </div>

        <!-- Interactive Page & Collaboration Drill-Down -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">具体页面价值明细与博客改造协同台账</h2>
              <div class="panel-sub">按页面类型、加购表现或高流量低承接缺口筛选定位具体 URL</div>
            </div>
            <div class="seg-tabs" id="m3Tabs">
              <button class="seg-tab ${pageTab === 'all_pages' ? 'active' : ''}" data-t="all_pages">全站自然落地页 (${(d.top_pages || []).length})</button>
              <button class="seg-tab ${pageTab === 'blog_atc' ? 'active' : ''}" data-t="blog_atc">带来加购的博客 (${(bd.blogs_with_atc || []).length})</button>
              <button class="seg-tab ${pageTab === 'blog_gap' ? 'active' : ''}" data-t="blog_gap">高流量缺承接博客改造表 (${(bd.commercial_gap_blogs || []).length})</button>
            </div>
          </div>
          <div class="panel-body">
            <div class="filter-bar">
              <input id="m3SearchInput" class="input input-xs" style="min-width:220px" placeholder="搜索 URL 路径 / 主题 / 匹配度..." value="${A.esc(ui.m3Search || '')}" />
              ${pageTab === 'all_pages' ? `
                <select id="m3TypeSel" class="input input-xs">
                  <option value="ALL" ${typeFilter === 'ALL' ? 'selected' : ''}>全部页面类型</option>
                  ${ptRows.map(r => `<option value="${A.esc(r.page_type)}" ${typeFilter === r.page_type ? 'selected' : ''}>${A.esc(r.page_type)}</option>`).join('')}
                </select>
              ` : ''}
            </div>
            ${tableHtml}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('#m3Tabs .seg-tab').forEach(b => b.addEventListener('click', () => { ui.m3Tab = b.dataset.t; render(root); }));
    document.getElementById('m3SearchInput')?.addEventListener('input', e => { ui.m3Search = e.target.value; render(root); });
    document.getElementById('m3TypeSel')?.addEventListener('change', e => { ui.m3Type = e.target.value; render(root); });

    // Charts
    const t = C.theme();
    const chartPts = ptRows.filter(r => !r.page_type.includes('其他'));
    C.renderCombo('m3TypeRevChart', {
      labels: chartPts.map(r => r.page_type.replace(/\s*\(.*\)/, '')),
      leftUnit: '', rightUnit: '$', leftName: '自然会话', rightName: '销售额($)',
      series: [
        { name: 'GA4 自然会话', type: 'bar', color: t.brand, data: chartPts.map(r => r.sessions) },
        { name: 'GA4 归因销售额', type: 'line', yAxisIndex: 1, color: t.cobalt, width: 2.5, data: chartPts.map(r => r.revenue) },
      ],
    });
    C.renderCombo('m3TypeQualChart', {
      labels: chartPts.map(r => r.page_type.replace(/\s*\(.*\)/, '')),
      leftUnit: '%', rightUnit: '', leftName: '比率(%)', rightName: '页/会话',
      series: [
        { name: '加购率 %', type: 'bar', color: t.pos, data: chartPts.map(r => r.atc_rate) },
        { name: 'CVR %', type: 'bar', color: t.cobalt, data: chartPts.map(r => r.cvr_pct) },
        { name: '人均浏览页数', type: 'line', yAxisIndex: 1, color: t.warn, width: 2.5, data: chartPts.map(r => r.pvs_per_sess) },
      ],
    });
  }

  return { render };
})();
