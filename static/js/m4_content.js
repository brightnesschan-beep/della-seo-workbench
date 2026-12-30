/* ==========================================================================
   Module 04: SEO 内容生产与效果看板
   ========================================================================== */
window.SeoM4 = (() => {
  function render(root) {
    const A = window.SeoApp;
    const C = window.SeoCharts;
    const d = A.state.data.m4;
    const s = d.summary || {};
    const ui = A.state.ui;
    const subTab = ui.m4Tab || 'lifecycle';
    const topicFilter = ui.m4Topic || 'ALL';
    const cohortFilter = ui.m4Cohort || 'ALL';
    const search = (ui.m4Search || '').toLowerCase();

    const ctrl = document.getElementById('pageControls');
    if (ctrl) {
      ctrl.innerHTML = `<span class="pill pill-brand">数据源：GSC 2026 逐月博客页 + Shopify 2,153 条文章发布/更新日志 + GA4 Q4</span>`;
    }

    const topics = d.topic_clusters || [];
    const topTopic = topics[0] || {};
    const bestAtcTopic = [...topics].sort((a, b) => (b.atc_q4 || 0) - (a.atc_q4 || 0))[0] || {};
    const refreshList = d.refresh_impact || [];
    const refreshPos = refreshList.filter(x => x.refresh.delta > 0).length;

    const decisionHtml = A.renderDecisionStrip([
      {
        q: '内容生命周期起量效率如何？',
        tag: `90天有效率 ${s.effective_90d_rate}%`,
        tagCls: s.effective_90d_rate >= 35 ? 'pos' : 'warn',
        metric: `${s.effective_30d_rate}% → ${s.effective_60d_rate}% → ${s.effective_90d_rate}%`,
        body: `2026 追踪文章 <b>${s.tracked_articles} 篇</b>（累计 <b>${A.fmtNum(s.total_blog_clicks_2026)}</b> 点击，篇均 <b>${s.avg_clicks_per_article}</b>）；30/60/90 天达标率约 30–31%，说明选词与内容命中率有较大提升空间。`,
      },
      {
        q: '应该继续生产哪一类内容主题？',
        tag: '高商业贡献',
        tagCls: 'pos',
        metric: `${A.esc(bestAtcTopic.topic || '—')}`,
        body: `「<b>${A.esc(bestAtcTopic.topic)}</b>」带来 <b>${bestAtcTopic.atc_q4} 次加购</b>与 <b>${A.fmtNum(bestAtcTopic.sessions_q4)}</b> 自然会话；而「${A.esc(topTopic.topic)}」虽流量最高（${A.fmtNum(topTopic.clicks_2026)} 点击），但主要属售后支持需求。`,
      },
      {
        q: '存量内容翻新更新有效吗？',
        tag: `${refreshPos}/${refreshList.length} 篇见涨`,
        tagCls: refreshPos >= refreshList.length / 2 ? 'pos' : 'warn',
        metric: `${A.fmtNum(s.unique_articles_edited_since_aug)} 篇近5月更新`,
        body: `8–12 月 Shopify 捕获 <b>${A.fmtNum(s.shopify_article_events)} 次</b>文章变更（覆盖 ${s.unique_articles_edited_since_aug} 篇），在可对比前后月点击的 ${refreshList.length} 篇翻新文中，<b>${refreshPos} 篇</b>次月自然点击实现增长。`,
      },
      {
        q: '有多少长期低/零流量僵尸页？',
        tag: `占比 ${Math.round(s.zombie_count / Math.max(1, s.tracked_articles) * 100)}%`,
        tagCls: 'neg',
        metric: `${A.fmtNum(s.zombie_count)} 篇僵尸页`,
        body: `Q4 点击 <10 且自然会话 <15 的低效文章共 <b>${s.zombie_count} 篇</b>，拉低整站抓取预算与内容质量分，建议按主题合并 301 重定向或重写。`,
      },
    ]);

    const kpiStrip = `
      <div class="grid-6">
        <div class="kpi-card highlight">
          <div class="kpi-label"><span>追踪博客文章总数</span></div>
          <div class="kpi-val">${A.fmtNum(s.tracked_articles)}</div>
          <div class="kpi-sub">近 5 月 Shopify 编辑 ${s.unique_articles_edited_since_aug} 篇</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>GSC 有曝光收录率</span></div>
          <div class="kpi-val pos">${A.fmtPct(s.indexed_rate_pct, 1)}</div>
          <div class="kpi-sub">Sitemap 文章 271 篇 + 多语言/历史</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>30 / 60 / 90 天有效率</span></div>
          <div class="kpi-val" style="font-size:18px">${s.effective_30d_rate}% / ${s.effective_60d_rate}% / ${s.effective_90d_rate}%</div>
          <div class="kpi-sub">达标线：10 / 25 / 50 点击</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>单篇平均获取点击</span></div>
          <div class="kpi-val">${A.fmtNum(s.avg_clicks_per_article, 1)}</div>
          <div class="kpi-sub">Q4 篇均 ${A.fmtNum(s.avg_q4_clicks_per_article, 1)} 点击</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Q4 有效活跃内容率</span></div>
          <div class="kpi-val">${A.fmtPct(s.effective_rate_pct, 1)}</div>
          <div class="kpi-sub">Q4 点击 ≥15 篇占比</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>长期低/无流量僵尸页</span></div>
          <div class="kpi-val neg">${A.fmtNum(s.zombie_count)}</div>
          <div class="kpi-sub">Q4 点击 <10 &amp; 会话 <15</div>
        </div>
      </div>`;

    // Sub-tab Content
    let subHtml = '';
    if (subTab === 'lifecycle') {
      const list = (d.articles || []).filter(a => {
        if (topicFilter !== 'ALL' && a.topic !== topicFilter) return false;
        if (cohortFilter === 'new2026' && !a.is_new_2026) return false;
        if (cohortFilter === 'updated' && !a.last_updated) return false;
        if (cohortFilter === 'atc' && !(a.atc_q4 > 0)) return false;
        if (search && !a.title.toLowerCase().includes(search) && !a.path.toLowerCase().includes(search)) return false;
        return true;
      });
      subHtml = `
        <div class="filter-bar">
          <input id="m4SearchInput" class="input input-xs" style="min-width:220px" placeholder="搜索文章标题或 URL..." value="${A.esc(ui.m4Search || '')}" />
          <select id="m4TopicSel" class="input input-xs">
            <option value="ALL" ${topicFilter === 'ALL' ? 'selected' : ''}>全部内容主题</option>
            ${topics.map(t => `<option value="${A.esc(t.topic)}" ${topicFilter === t.topic ? 'selected' : ''}>${A.esc(t.topic)} (${t.articles})</option>`).join('')}
          </select>
          <select id="m4CohortSel" class="input input-xs">
            <option value="ALL" ${cohortFilter === 'ALL' ? 'selected' : ''}>全部文章 (${(d.articles || []).length})</option>
            <option value="new2026" ${cohortFilter === 'new2026' ? 'selected' : ''}>2026 新发/首见</option>
            <option value="updated" ${cohortFilter === 'updated' ? 'selected' : ''}>Shopify 近期翻新更新</option>
            <option value="atc" ${cohortFilter === 'atc' ? 'selected' : ''}>已产生加购 (ATC &gt; 0)</option>
          </select>
          <span class="pill pill-neutral">显示 ${list.length} 篇</span>
        </div>
        <div class="table-wrap" style="max-height:480px;overflow-y:auto">
          <table class="dt compact">
            <thead>
              <tr>
                <th>文章标题 &amp; URL</th>
                <th>主题簇</th>
                <th>发布/首见日期</th>
                <th>是否收录</th>
                <th class="num">30天点击</th>
                <th class="num">60天点击</th>
                <th class="num">90天点击</th>
                <th class="num">2026 累计</th>
                <th class="num">Q4 加购(商品承接)</th>
                <th class="num">关联直购订单</th>
              </tr>
            </thead>
            <tbody>
              ${list.slice(0, 100).map(a => `<tr>
                <td>
                  <div style="font-weight:600;max-width:300px" class="trunc" title="${A.esc(a.title)}">${A.esc(a.title)}</div>
                  <div class="url-cell" style="max-width:300px"><a class="url-link" href="${A.fullUrl(a.path)}" target="_blank" rel="noopener">${A.esc(a.path)}</a> ${a.last_updated ? `<span class="pill pill-info" style="font-size:10px">更新 ${a.last_updated}</span>` : ''}</div>
                </td>
                <td><span class="pill pill-neutral">${A.esc(a.topic)}</span></td>
                <td class="mono muted" style="font-size:11px">${A.esc(a.pub_date)}</td>
                <td>${a.indexed ? '<span class="pill pill-pos">已收录</span>' : '<span class="pill pill-neg">未收录</span>'}</td>
                <td class="num">${a.c30 != null ? A.fmtNum(a.c30) : '<span class="muted">—</span>'}</td>
                <td class="num">${a.c60 != null ? A.fmtNum(a.c60) : '<span class="muted">—</span>'}</td>
                <td class="num"><b>${a.c90 != null ? A.fmtNum(a.c90) : '—'}</b></td>
                <td class="num"><b>${A.fmtNum(a.clicks_2026)}</b><div class="muted" style="font-size:10px">Q4: ${a.clicks_q4}</div></td>
                <td class="num ${a.atc_q4 > 0 ? 'pos' : 'muted'}"><b>${a.atc_q4}</b></td>
                <td class="num ${a.purchases_q4 > 0 ? 'pos' : 'muted'}"><b>${a.purchases_q4}</b>${a.rev_q4 > 0 ? `<div style="font-size:10px">${A.fmtUsd(a.rev_q4)}</div>` : ''}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'refresh') {
      subHtml = `
        <div class="callout brand" style="margin-bottom:12px">
          <strong>存量内容更新（Content Refresh）实测前后对比：</strong>基于 Shopify 站内文章修改日志匹配 GSC 更新前 1 个月 vs 更新后 1 个月真实自然点击，帮助判断哪类存量翻新投入产出比最高。
        </div>
        <div class="table-wrap" style="max-height:440px;overflow-y:auto">
          <table class="dt compact">
            <thead>
              <tr><th>翻新文章</th><th>主题</th><th>Shopify 更新日期</th><th class="num">更新次数</th><th class="num">更新前月点击</th><th class="num">更新后月点击</th><th class="num">净增量</th><th>效果评估</th></tr>
            </thead>
            <tbody>
              ${refreshList.map(a => {
                const rf = a.refresh;
                const cls = rf.delta > 0 ? 'pill-pos' : rf.delta < 0 ? 'pill-neg' : 'pill-neutral';
                const lbl = rf.delta > 5 ? '显著见涨' : rf.delta > 0 ? '小幅增长' : rf.delta === 0 ? '持平' : '季节/排名回落';
                return `<tr>
                  <td><strong>${A.esc(a.title)}</strong><div class="url-cell">${A.esc(a.path)}</div></td>
                  <td><span class="pill pill-neutral">${A.esc(a.topic)}</span></td>
                  <td class="mono">${A.esc(rf.update_date)}</td>
                  <td class="num">${a.update_count}</td>
                  <td class="num">${A.fmtNum(rf.pre_clicks)}</td>
                  <td class="num"><b>${A.fmtNum(rf.post_clicks)}</b></td>
                  <td class="num"><span class="delta ${rf.delta > 0 ? 'up' : rf.delta < 0 ? 'down' : 'flat'}">${rf.delta > 0 ? '+' : ''}${rf.delta}</span></td>
                  <td><span class="pill ${cls}">${lbl}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'zombies') {
      subHtml = `
        <div class="callout warn" style="margin-bottom:12px">
          <strong>长期低/无流量僵尸内容清单（Q4 点击 &lt;10 且 GA4 会话 &lt;15）：</strong>大量低价值或重复主题文章会稀释整站主题权威度。建议每季度做一次 Content Pruning：有曝光但排名 15–40 的合并重写；完全无需求且无外链的 301 重定向至核心指南页。
        </div>
        <div class="table-wrap" style="max-height:440px;overflow-y:auto">
          <table class="dt compact">
            <thead><tr><th>文章标题 &amp; 路径</th><th>主题</th><th>首次观测</th><th class="num">2026 曝光</th><th class="num">Q4 点击</th><th class="num">Q4 会话</th><th>建议处置</th></tr></thead>
            <tbody>
              ${(d.zombie_pages || []).map(a => {
                const rec = a.impr_2026 >= 1000 ? '有曝光无点击：重写标题与正文切中商业词' : a.topic.includes('故障') ? '保留作售后知识库（移出主推内链）' : '建议合并同类主题并配置 301 重定向';
                return `<tr>
                  <td><strong>${A.esc(a.title)}</strong><div class="url-cell">${A.esc(a.path)}</div></td>
                  <td><span class="pill pill-neutral">${A.esc(a.topic)}</span></td>
                  <td class="mono muted">${A.esc(a.pub_date)}</td>
                  <td class="num">${A.fmtNum(a.impr_2026)}</td>
                  <td class="num neg">${a.clicks_q4}</td>
                  <td class="num muted">${a.ga4_sessions_q4}</td>
                  <td style="font-size:12px">${rec}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    } else {
      subHtml = `
        <div class="table-wrap">
          <table class="dt">
            <thead>
              <tr><th>内容主题簇</th><th class="num">文章数</th><th class="num">2026 总点击</th><th class="num">篇均点击</th><th class="num">Q4 有效率</th><th class="num">Q4 自然会话</th><th class="num">Q4 加购</th><th class="num">Q4 直购营收</th><th>内容策略建议</th></tr>
            </thead>
            <tbody>
              ${topics.map(t => {
                const strat = t.topic.includes('选型') || t.topic.includes('选购') || t.topic.includes('电费') || t.topic.includes('采暖')
                  ? { cls: 'pill-pos', txt: '核心扩产 + 强植入商品卡' }
                  : t.topic.includes('安装') ? { cls: 'pill-brand', txt: '购前信任：配视频与配件包' }
                  : t.topic.includes('故障') ? { cls: 'pill-warn', txt: '控量维护：引导配件/延保' }
                  : { cls: 'pill-neutral', txt: '控制泛科普产出，聚焦高意图' };
                return `<tr>
                  <td><strong>${A.esc(t.topic)}</strong></td>
                  <td class="num">${t.articles}</td>
                  <td class="num"><b>${A.fmtNum(t.clicks_2026)}</b></td>
                  <td class="num">${A.fmtNum(t.avg_clicks, 1)}</td>
                  <td class="num">${A.fmtPct(t.effective_rate, 1)}</td>
                  <td class="num">${A.fmtNum(t.sessions_q4)}</td>
                  <td class="num pos"><b>${t.atc_q4}</b></td>
                  <td class="num"><b>${A.fmtUsd(t.rev_q4)}</b></td>
                  <td><span class="pill ${strat.cls}">${strat.txt}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    }

    root.innerHTML = `
      <div class="stack">
        ${decisionHtml}
        ${kpiStrip}

        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">各内容主题簇：2026 自然点击 vs Q4 加购商业贡献</h2>
                <div class="panel-sub">回答管理层核心问题：接下来该继续写什么主题、砍掉什么主题？</div>
              </div>
            </div>
            <div class="panel-body"><div id="m4TopicChart" class="chart-box sm"></div></div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">Shopify 内容发布与存量更新月度节奏</h2>
                <div class="panel-sub">来自 Shopify 站内文章变更日志（2026-08 起可观测窗口，展示新增发布与存量更新频次）</div>
              </div>
            </div>
            <div class="panel-body"><div id="m4OpsChart" class="chart-box sm"></div></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">文章生命周期追踪、翻新复盘与主题决策表</h2>
              <div class="panel-sub">完整追踪每篇内容发布后的收录、30/60/90 天爬坡、商品加购与存量翻新回报</div>
            </div>
            <div class="seg-tabs" id="m4Tabs">
              <button class="seg-tab ${subTab === 'lifecycle' ? 'active' : ''}" data-t="lifecycle">文章生命周期 (${(d.articles || []).length})</button>
              <button class="seg-tab ${subTab === 'refresh' ? 'active' : ''}" data-t="refresh">存量翻新效果 (${refreshList.length})</button>
              <button class="seg-tab ${subTab === 'zombies' ? 'active' : ''}" data-t="zombies">僵尸页清理 (${(d.zombie_pages || []).length})</button>
              <button class="seg-tab ${subTab === 'topics' ? 'active' : ''}" data-t="topics">主题商业贡献 (${topics.length})</button>
            </div>
          </div>
          <div class="panel-body">${subHtml}</div>
        </div>
      </div>
    `;

    root.querySelectorAll('#m4Tabs .seg-tab').forEach(b => b.addEventListener('click', () => { ui.m4Tab = b.dataset.t; render(root); }));
    document.getElementById('m4SearchInput')?.addEventListener('input', e => { ui.m4Search = e.target.value; render(root); });
    document.getElementById('m4TopicSel')?.addEventListener('change', e => { ui.m4Topic = e.target.value; render(root); });
    document.getElementById('m4CohortSel')?.addEventListener('change', e => { ui.m4Cohort = e.target.value; render(root); });

    // Charts
    const t = C.theme();
    const shortTopic = s => {
      if (s.includes('故障')) return '故障/遥控';
      if (s.includes('BTU')) return 'BTU 选型';
      if (s.includes('选购')) return '选购对比';
      if (s.includes('安装')) return '安装/DIY';
      if (s.includes('电费')) return '电费/ROI';
      if (s.includes('采暖')) return '采暖热泵';
      return '通用科普';
    };
    C.renderCombo('m4TopicChart', {
      labels: topics.map(x => shortTopic(x.topic)),
      leftUnit: 'K', rightUnit: '', leftName: '2026 点击', rightName: 'Q4 加购数',
      series: [
        { name: '2026 全年自然点击', type: 'bar', color: t.brand, data: topics.map(x => x.clicks_2026) },
        { name: 'Q4 加购事件 (ATC)', type: 'line', yAxisIndex: 1, color: t.warn, width: 2.6, data: topics.map(x => x.atc_q4) },
      ],
    });

    const ops = s.monthly_ops || [];
    C.renderCombo('m4OpsChart', {
      labels: ops.map(x => x.month),
      leftUnit: '', rightUnit: '', leftName: '变更次数', rightName: '涉及独立文章',
      series: [
        { name: '新建/发布操作', type: 'bar', stack: 'ops', color: t.pos, data: ops.map(x => x.created) },
        { name: '存量更新操作', type: 'bar', stack: 'ops', color: t.cobalt, opacity: 0.75, data: ops.map(x => x.updated) },
        { name: '触达独立文章数', type: 'line', yAxisIndex: 1, color: t.warn, width: 2.4, data: ops.map(x => x.unique_articles) },
      ],
    });
  }

  return { render };
})();
