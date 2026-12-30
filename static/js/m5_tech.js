/* ==========================================================================
   Module 05: Technical SEO 技术健康看板
   ========================================================================== */
window.SeoM5 = (() => {
  function getMergedIssues() {
    const A = window.SeoApp;
    const base = A.state.data.m5?.issues || [];
    return base.map(it => {
      const ed = A.state.techEdits[it.id] || {};
      return {
        ...it,
        priority: ed.priority || it.priority,
        owner: ed.owner ?? it.owner,
        target_date: ed.target_date ?? it.target_date,
        status: ed.status || it.status,
        note: ed.note || '',
      };
    });
  }

  function openIssueEditor(it) {
    const A = window.SeoApp;
    A.openModal(
      `编辑技术 SEO 整改项：${it.category}`,
      `${it.title}（影响 ${A.fmtNum(it.affected_pages)} 页）`,
      `<form id="techIssueForm" class="stack">
        <div class="callout">${A.esc(it.impact)}</div>
        <div class="form-grid">
          <div>
            <label class="field-label">业务优先级</label>
            <select id="tiPri" class="input">
              ${['P0', 'P1', 'P2'].map(p => `<option value="${p}" ${it.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">当前状态</label>
            <select id="tiStatus" class="input">
              ${['待处理', '待排期', '待核查', '进行中', '监控中', '已解决'].map(s => `<option value="${s}" ${it.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">责任人</label>
            <input id="tiOwner" class="input" value="${A.esc(it.owner)}" />
          </div>
          <div>
            <label class="field-label">计划 / 解决日期</label>
            <input id="tiDate" type="date" class="input" value="${A.esc(it.target_date)}" />
          </div>
        </div>
        <div>
          <label class="field-label">推进记录与验收备注</label>
          <textarea id="tiNote" rows="3" class="input" placeholder="填写 PR 链接、301 导入批次或复测结果...">${A.esc(it.note || '')}</textarea>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn" onclick="window.SeoApp.closeModal()">取消</button>
          <button type="submit" class="btn btn-primary">保存整改台账</button>
        </div>
      </form>`
    );

    document.getElementById('techIssueForm')?.addEventListener('submit', e => {
      e.preventDefault();
      A.saveTechEdit(it.id, {
        priority: document.getElementById('tiPri').value,
        status: document.getElementById('tiStatus').value,
        owner: document.getElementById('tiOwner').value.trim(),
        target_date: document.getElementById('tiDate').value,
        note: document.getElementById('tiNote').value.trim(),
      });
      A.closeModal();
      A.toast(`已更新「${it.category}」整改责任与状态`);
      A.render();
    });
  }

  function render(root) {
    const A = window.SeoApp;
    const C = window.SeoCharts;
    const d = A.state.data.m5;
    const s = d.summary || {};
    const ui = A.state.ui;
    const subTab = ui.m5Tab || 'register';
    const priFilter = ui.m5Pri || 'ALL';

    const ctrl = document.getElementById('pageControls');
    if (ctrl) {
      ctrl.innerHTML = `<span class="pill pill-neutral">OnPage/Lighthouse 2026-12-09 · Sitemaps 12-30 · Sage 库存 12-30</span>`;
    }

    const issues = getMergedIssues();
    const openP0 = issues.filter(i => i.priority === 'P0' && i.status !== '已解决').length;
    const openP1 = issues.filter(i => i.priority === 'P1' && i.status !== '已解决').length;

    // Extract clean child web sitemap total
    const childSitemaps = (d.sitemaps || []).filter(sm => !sm.is_sitemaps_index);
    const webSubmitted = childSitemaps.reduce((acc, sm) => {
      const w = (sm.contents || []).find(c => c.type === 'web');
      return acc + (w ? Number(w.submitted || 0) : 0);
    }, 0);
    const smErrors = (d.sitemaps || []).reduce((acc, sm) => acc + Number(sm.errors || 0) + Number(sm.warnings || 0), 0);

    const decisionHtml = A.renderDecisionStrip([
      {
        q: '移动端 Core Web Vitals 达标吗？',
        tag: 'P0 红色预警',
        tagCls: 'neg',
        metric: `Perf ${s.avg_mobile_perf} · LCP ${s.avg_mobile_lcp_s}s`,
        body: `核心分类页移动端平均 LCP <b>${s.avg_mobile_lcp_s}s</b>（Google 合格线 ≤2.5s）、TBT <b>${A.fmtNum(s.avg_mobile_tbt_ms)}ms</b>（合格 ≤200ms）；虽 CLS 为 0.00、SEO 基础分 ${s.avg_seo_score}，但加载阻塞严重。`,
      },
      {
        q: '站内抓取与内链健康度如何？',
        tag: `孤立页 ${s.orphan_pages}`,
        tagCls: 'neg',
        metric: `${s.onpage_score} / 100 <span class="muted" style="font-size:12px;font-weight:500">OnPage 评分</span>`,
        body: `229 个已爬页中 <b>${s.orphan_pages} 页为孤立页（59.4%）</b>，且存在 <b>${s.non_indexable}</b> 个不可索引 URL 与 <b>${s.duplicate_title}</b> 个重复 Title；无 4xx/5xx 死链与 Canonical 链错误。`,
      },
      {
        q: '最快能回收多少失效外链权重？',
        tag: `${s.broken_backlinks} 条 404 外链`,
        tagCls: 'warn',
        metric: `DR ${s.domain_rank} · ${A.fmtNum(s.referring_domains)} 主域`,
        body: `全站有 <b>${s.broken_backlinks} 条</b>外部反链指向已失效/404 页面（含高权威域），只需在 Shopify 批量配置 301 重定向即可立即回收外链权重。`,
      },
      {
        q: '缺货/下架商品是否造成 SEO 流失？',
        tag: s.oos_seo_risk_count > 0 ? `${s.oos_seo_risk_count} 页需处置` : '暂无高风险',
        tagCls: s.oos_seo_risk_count > 0 ? 'warn' : 'pos',
        metric: `${A.fmtNum(webSubmitted)} <span class="muted" style="font-size:12px;font-weight:500">Sitemap 网页 URL</span>`,
        body: `已交叉核查 1,000 个在售 SKU 的 Sage 实时可用库存与归档/草稿商品，定位 <b>${s.oos_seo_risk_count} 个</b>仍在承接 GSC 自然流量的缺货/下架商详页；Sitemap 报错 <b>${smErrors}</b>。`,
      },
    ]);

    // Lighthouse Core Web Vitals Cards
    const lhCards = `
      <div class="grid-auto">
        ${(d.lighthouse || []).map(l => {
          const perf = Math.round(Number(l.performance_score || 0));
          const lcpS = (Number(l.lcp_ms || 0) / 1000).toFixed(2);
          const tbtMs = Math.round(Number(l.tbt_ms || 0));
          const cls = Number(l.cls || 0).toFixed(3);
          const ringCls = perf >= 80 ? '' : perf >= 50 ? 'warn' : 'neg';
          return `<div class="cwv-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
              <div style="min-width:0">
                <div class="mono trunc" style="font-weight:700;font-size:12px" title="${A.esc(l.url)}">${A.esc(A.shortUrl(l.url))}</div>
                <div class="muted" style="font-size:11px">${A.esc(l.device)} · SEO ${Math.round(l.seo_score || 0)} · A11y ${Math.round(l.accessibility_score || 0)}</div>
              </div>
              <div class="score-ring ${ringCls}" title="Lighthouse Performance Score">${perf}</div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:11.5px;background:var(--bg-surface);padding:7px 8px;border-radius:6px;border:1px solid var(--border)">
              <div><div class="muted" style="font-size:10px">LCP</div><b class="${lcpS > 4 ? 'neg' : lcpS > 2.5 ? 'warn' : 'pos'}">${lcpS}s</b></div>
              <div><div class="muted" style="font-size:10px">TBT</div><b class="${tbtMs > 600 ? 'neg' : tbtMs > 200 ? 'warn' : 'pos'}">${A.fmtNum(tbtMs)}ms</b></div>
              <div><div class="muted" style="font-size:10px">CLS</div><b class="${cls > 0.1 ? 'warn' : 'pos'}">${cls}</b></div>
            </div>
          </div>`;
        }).join('')}
      </div>`;

    // Sub-tab Content
    let subHtml = '';
    if (subTab === 'register') {
      const filteredIssues = issues.filter(i => priFilter === 'ALL' || i.priority === priFilter);
      subHtml = `
        <div class="filter-bar">
          <div class="seg-tabs" id="m5PriFilter">
            <button class="seg-tab ${priFilter === 'ALL' ? 'active' : ''}" data-p="ALL">全部整改项 (${issues.length})</button>
            <button class="seg-tab ${priFilter === 'P0' ? 'active' : ''}" data-p="P0">P0 紧急 (${openP0})</button>
            <button class="seg-tab ${priFilter === 'P1' ? 'active' : ''}" data-p="P1">P1 高优 (${openP1})</button>
            <button class="seg-tab ${priFilter === 'P2' ? 'active' : ''}" data-p="P2">P2 巡检</button>
          </div>
          <span class="muted" style="font-size:12px">提示：点击任意行「编辑」可修改优先级、责任人、计划解决日期与进度（本地持久化）</span>
        </div>
        <div class="table-wrap">
          <table class="dt">
            <thead>
              <tr>
                <th>优先级</th>
                <th>技术维度</th>
                <th>问题描述 &amp; 整改建议</th>
                <th class="num">影响页面数</th>
                <th>责任人</th>
                <th>目标/解决日期</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${filteredIssues.map(it => {
                const pCls = it.priority === 'P0' ? 'pill-neg' : it.priority === 'P1' ? 'pill-warn' : 'pill-neutral';
                const sCls = it.status === '已解决' ? 'pill-pos' : it.status === '进行中' ? 'pill-brand' : 'pill-neutral';
                return `<tr>
                  <td><span class="pill ${pCls}">${A.esc(it.priority)}</span></td>
                  <td><strong>${A.esc(it.category)}</strong></td>
                  <td>
                    <div style="font-weight:600">${A.esc(it.title)}</div>
                    <div class="muted" style="font-size:11.5px;margin-top:2px">动作：${A.esc(it.action)}</div>
                    ${it.note ? `<div style="font-size:11px;color:var(--brand);margin-top:2px">备注：${A.esc(it.note)}</div>` : ''}
                  </td>
                  <td class="num"><b>${A.fmtNum(it.affected_pages)}</b></td>
                  <td>${A.esc(it.owner)}</td>
                  <td class="mono muted">${A.esc(it.target_date)}</td>
                  <td><span class="pill ${sCls}">${A.esc(it.status)}</span></td>
                  <td><button class="btn btn-xs" data-edit-tech="${A.esc(it.id)}">编辑</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'broken_bl') {
      subHtml = `
        <div class="callout warn" style="margin-bottom:12px">
          <strong>41 条失效反链 301 权重回收清单：</strong>按引荐域名权威分 (DR) 降序排列。将左侧外部链接指向的失效目标 URL 在 Shopify Redirects 逐一 301 至最新同类产品/分类页，是 Technical SEO 最快见效的 Quick Win。
        </div>
        <div class="table-wrap" style="max-height:440px;overflow-y:auto">
          <table class="dt compact">
            <thead><tr><th>来源域名</th><th class="num">来源 DR</th><th>失效目标 URL (dellahome.com)</th><th>锚文本</th><th class="num">HTTP</th><th>来源页链接</th></tr></thead>
            <tbody>
              ${(d.broken_backlinks || []).map(b => `<tr>
                <td class="mono"><strong>${A.esc(b.domain_from)}</strong></td>
                <td class="num"><b>${b.dr}</b></td>
                <td class="url-cell" title="${A.esc(b.url_to)}">${A.esc(b.url_to)}</td>
                <td class="muted">${A.esc(b.anchor)}</td>
                <td class="num"><span class="pill pill-neg">${b.code}</span></td>
                <td class="url-cell" style="max-width:220px"><a class="url-link" href="${A.esc(b.url_from)}" target="_blank" rel="noopener">${A.esc(b.url_from)}</a></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (subTab === 'oos_seo') {
      const oos = d.oos_seo_products || [];
      subHtml = `
        <div class="callout brand" style="margin-bottom:12px">
          <strong>商品缺货 / 下架 SEO 风险监控：</strong>自动交叉比对 Shopify 商品状态（ACTIVE / ARCHIVED / DRAFT）+ Sage 251 共用实时可用库存 + GSC Q4 自然流量商品页。
        </div>
        ${oos.length ? `
          <div class="table-wrap">
            <table class="dt">
              <thead><tr><th>商品页 URL &amp; 标题</th><th>状态 / Sage 可用库存</th><th>代表 SKU</th><th class="num">Q4 GSC 点击</th><th class="num">Q4 GSC 曝光</th><th class="num">Q4 会话</th><th>SEO 处置规范</th></tr></thead>
              <tbody>
                ${oos.map(r => `<tr>
                  <td>
                    <div style="font-weight:600">${A.esc(r.title)}</div>
                    <div class="url-cell"><a class="url-link" href="${A.fullUrl(r.path)}" target="_blank" rel="noopener">${A.esc(r.path)}</a></div>
                  </td>
                  <td><span class="pill ${r.status === 'ACTIVE' ? 'pill-warn' : 'pill-neg'}">${A.esc(r.risk_type)}</span></td>
                  <td class="mono">${A.esc(r.sku_sample)}</td>
                  <td class="num"><b>${A.fmtNum(r.gsc_clicks_q4)}</b></td>
                  <td class="num">${A.fmtNum(r.gsc_impr_q4)}</td>
                  <td class="num">${A.fmtNum(r.ga4_sessions_q4)}</td>
                  <td style="font-size:12px">${A.esc(r.action)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        ` : '<div class="callout pos">当前 Q4 头部自然流量商品页中未检测到缺货或归档高风险页面，请保持每周巡检。</div>'}
        <div style="margin-top:16px">
          <h3 style="margin:0 0 8px;font-size:13px">Shopify 站内无结果搜索词 Top 15（缺品/缺内容信号）</h3>
          <div class="table-wrap">
            <table class="dt compact">
              <thead><tr><th>站内搜索无结果词</th><th class="num">Q4 搜索次数</th><th>SEO &amp; 运营行动建议</th></tr></thead>
              <tbody>
                ${(d.site_search_no_results || []).slice(0, 15).map(r => `<tr>
                  <td><strong>${A.esc(r.query)}</strong></td>
                  <td class="num"><b>${A.fmtNum(r.searches)}</b></td>
                  <td class="muted">核查是否为配件/型号缩写/同义词，补充搜索同义词映射或专题落地页</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
    } else if (subTab === 'sitemaps') {
      subHtml = `
        <div class="callout" style="margin-bottom:12px">
          <strong>Sitemap 健康巡检：</strong>全部 5 个 Sitemap 均处于 <b>0 Errors / 0 Warnings</b> 状态且 Googlebot 已于 2026-12-29/30 完成抓取（子 Sitemap 共提交 <b>${A.fmtNum(webSubmitted)}</b> 个网页 URL）。注：Google Search Console Sitemaps API 已停返 <code>indexed</code> 字段数值，实际收录请结合 GSC 索引覆盖与有曝光页面核对。
        </div>
        <div class="table-wrap">
          <table class="dt">
            <thead><tr><th>Sitemap 路径</th><th>类型</th><th class="num">网页 URL 提交数</th><th class="num">图片 URL 数</th><th class="num">错误 / 警告</th><th>最近抓取时间 (UTC)</th></tr></thead>
            <tbody>
              ${(d.sitemaps || []).map(sm => {
                const web = (sm.contents || []).find(c => c.type === 'web');
                const img = (sm.contents || []).find(c => c.type === 'image');
                return `<tr>
                  <td class="mono"><a class="url-link" href="${A.esc(sm.sitemap_path)}" target="_blank" rel="noopener">${A.esc(A.shortUrl(sm.sitemap_path))}</a></td>
                  <td><span class="pill ${sm.is_sitemaps_index ? 'pill-brand' : 'pill-neutral'}">${sm.is_sitemaps_index ? '主索引 Index' : '子地图'}</span></td>
                  <td class="num"><b>${web ? A.fmtNum(web.submitted) : '—'}</b></td>
                  <td class="num">${img ? A.fmtNum(img.submitted) : '—'}</td>
                  <td class="num"><span class="pill ${(sm.errors || sm.warnings) ? 'pill-neg' : 'pill-pos'}">${sm.errors || 0} / ${sm.warnings || 0}</span></td>
                  <td class="mono muted">${A.esc(String(sm.last_downloaded || '').slice(0, 16).replace('T', ' '))}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    } else {
      subHtml = `
        <div class="table-wrap" style="max-height:440px;overflow-y:auto">
          <table class="dt compact">
            <thead><tr><th>异常页面 URL</th><th class="num">状态码</th><th class="num">OnPage 分</th><th>页面标题</th><th>检测出的技术异常</th></tr></thead>
            <tbody>
              ${(d.onpage_issue_pages || []).map(p => `<tr>
                <td class="url-cell" title="${A.esc(p.path)}"><a class="url-link" href="${A.fullUrl(p.path)}" target="_blank" rel="noopener">${A.esc(p.path)}</a></td>
                <td class="num"><span class="pill ${p.status_code >= 400 ? 'pill-neg' : 'pill-pos'}">${p.status_code}</span></td>
                <td class="num ${p.score < 85 ? 'warn' : ''}"><b>${p.score}</b></td>
                <td class="trunc" style="max-width:240px" title="${A.esc(p.title)}">${A.esc(p.title)}</td>
                <td>${(p.issues || []).map(tag => `<span class="pill ${tag.includes('孤立') || tag.includes('重复') ? 'pill-warn' : 'pill-neutral'}" style="margin-right:4px">${A.esc(tag)}</span>`).join('')}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    }

    root.innerHTML = `
      <div class="stack">
        ${decisionHtml}

        <!-- Core Web Vitals & Technical Health Overview -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">站内技术健康各项异常统计（DataForSEO OnPage 229 页样本）</h2>
                <div class="panel-sub">一眼定位阻塞渲染、孤立页、重复内容、标题异常与缺失 Alt 规模</div>
              </div>
              <span class="pill pill-brand">综合分 ${s.onpage_score} / 100</span>
            </div>
            <div class="panel-body"><div id="m5TechBarChart" class="chart-box sm"></div></div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">核心模板移动端 Core Web Vitals (Lighthouse 实测)</h2>
                <div class="panel-sub">合格阈值：LCP ≤ 2.5s · TBT ≤ 200ms · CLS ≤ 0.10（当前全部核心分类页 LCP 超标 2.7–3.1 倍）</div>
              </div>
              <span class="pill pill-neg">移动端性能均值 ${s.avg_mobile_perf}</span>
            </div>
            <div class="panel-body">${lhCards}</div>
          </div>
        </div>

        <!-- Technical Issue Action Register & Deep Audits -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Technical SEO 问题整改台账与专项诊断</h2>
              <div class="panel-sub">每项问题均明确影响页面数、业务优先级、责任人与计划解决日期，可直接用于研发排期与周会追责</div>
            </div>
            <div class="seg-tabs" id="m5Tabs">
              <button class="seg-tab ${subTab === 'register' ? 'active' : ''}" data-t="register">整改台账 (${issues.length})</button>
              <button class="seg-tab ${subTab === 'broken_bl' ? 'active' : ''}" data-t="broken_bl">失效外链 301 (${s.broken_backlinks})</button>
              <button class="seg-tab ${subTab === 'oos_seo' ? 'active' : ''}" data-t="oos_seo">缺货/下架 SEO &amp; 无结果搜索</button>
              <button class="seg-tab ${subTab === 'sitemaps' ? 'active' : ''}" data-t="sitemaps">Sitemap 巡检 (${s.sitemap_count})</button>
              <button class="seg-tab ${subTab === 'onpage' ? 'active' : ''}" data-t="onpage">异常爬取页明细 (${(d.onpage_issue_pages || []).length})</button>
            </div>
          </div>
          <div class="panel-body">${subHtml}</div>
        </div>
      </div>
    `;

    root.querySelectorAll('#m5Tabs .seg-tab').forEach(b => b.addEventListener('click', () => { ui.m5Tab = b.dataset.t; render(root); }));
    root.querySelectorAll('#m5PriFilter .seg-tab').forEach(b => b.addEventListener('click', () => { ui.m5Pri = b.dataset.p; render(root); }));
    root.querySelectorAll('[data-edit-tech]').forEach(btn => {
      btn.addEventListener('click', () => {
        const it = issues.find(x => x.id === btn.dataset.editTech);
        if (it) openIssueEditor(it);
      });
    });

    const t = C.theme();
    C.renderHBar('m5TechBarChart', {
      categories: ['不可索引 URL', '阻塞渲染资源', '缺失图片 Alt', '重复内容页', '孤立页面(无内链)', 'Title 过长', '失效外链(404)', '重复 Title/Desc'],
      series: [{
        name: '影响页/条数',
        showLabel: true,
        data: [
          { value: s.non_indexable, itemStyle: { color: t.warn } },
          { value: s.render_blocking, itemStyle: { color: t.neg } },
          { value: s.no_image_alt, itemStyle: { color: t.cobalt } },
          { value: s.duplicate_content, itemStyle: { color: t.warn } },
          { value: s.orphan_pages, itemStyle: { color: t.neg } },
          { value: s.title_too_long, itemStyle: { color: t.info } },
          { value: s.broken_backlinks, itemStyle: { color: t.neg } },
          { value: (s.duplicate_title || 0) + (s.duplicate_desc || 0), itemStyle: { color: t.warn } },
        ],
      }],
    });
  }

  return { render };
})();
