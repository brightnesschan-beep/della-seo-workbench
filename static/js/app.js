/* ==========================================================================
   DELLA SEO & GEO Workbench — Core App Shell, AES-256-GCM Decryptor & Router
   ========================================================================== */
window.SeoApp = (() => {
  const CFG_KEY = 'della_seo_wb_cfg_v1';
  const KW_ACT_KEY = 'della_seo_wb_kw_actions_v1';
  const TECH_KEY = 'della_seo_wb_tech_issues_v1';
  const GEO_PANEL_KEY = 'della_seo_wb_geo_panel_v1';
  const SESSION_K = 'della_seo_wb_k';
  const THEME_KEY = 'della_seo_wb_theme';

  const MODULES = [
    {
      id: 'm1', idx: '01', group: '经营与资产', name: 'SEO 经营结果',
      title: 'SEO 经营结果看板',
      subtitle: '自然搜索点击/曝光/会话/归因营收、品牌 vs 非品牌严格拆分、品牌广告联动与 SEO 辅助转化',
    },
    {
      id: 'm2', idx: '02', group: '经营与资产', name: '关键词资产',
      title: '关键词资产看板',
      subtitle: '核心关键词库、排名段分布、新进/跌出首页、4–10 突破 & 11–20 潜力词、高曝光低 CTR、内部竞争与品类缺口',
    },
    {
      id: 'm3', idx: '03', group: '页面与内容', name: 'SEO 页面价值',
      title: 'SEO 页面价值看板',
      subtitle: '页面类型价值矩阵（商品页 / 分类页 / 博客 / 专题页）、博客商业承接 6 问诊断与 SEO × 运营协同',
    },
    {
      id: 'm4', idx: '04', group: '页面与内容', name: '内容生产与效果',
      title: 'SEO 内容生产与效果看板',
      subtitle: '文章发布生命周期（收录 / 30·60·90 天点击 / 商品承接）、存量内容翻新效果、僵尸页清理与主题商业贡献',
    },
    {
      id: 'm5', idx: '05', group: '技术与前沿', name: '技术 SEO 健康',
      title: 'Technical SEO 技术健康看板',
      subtitle: '索引与 Sitemap、404/失效外链、重复与孤立页、Core Web Vitals、缺货下架 SEO 风险与整改台账',
    },
    {
      id: 'm6', idx: '06', group: '技术与前沿', name: 'GEO / AI 搜索',
      title: 'GEO / AI 搜索表现看板',
      subtitle: 'AI 引荐流量与订单、Google AI Overview & ChatGPT 品牌/竞品提及趋势、引用信源与固定问题集监测台账',
    },
  ];

  const DEFAULT_CFG = {
    orgClicks: 18000,
    nonBrandShare: 85,
    orgRevenue: 160000,
    orgRevShare: 15,
    top10Kw: 3800,
    monthlyPosts: 12,
  };

  const state = {
    data: null,
    keyText: '',
    mod: 'm1',
    period: 'mtd',
    cfg: { ...DEFAULT_CFG },
    kwActions: {},
    techEdits: {},
    geoEdits: {},
    ui: {},
  };

  /* ---------- Utilities ---------- */
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fmtUsd(v, digits = 0) {
    if (v == null || isNaN(v)) return '—';
    const n = Number(v);
    const sign = n < 0 ? '-' : '';
    return sign + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function fmtNum(v, digits = 0) {
    if (v == null || isNaN(v)) return '—';
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function fmtCompact(v) {
    if (v == null || isNaN(v)) return '—';
    const n = Number(v);
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1) + 'K';
    return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }
  function fmtPct(v, digits = 2) {
    if (v == null || isNaN(v)) return '—';
    return Number(v).toFixed(digits) + '%';
  }
  function fmtPos(v) {
    if (v == null || isNaN(v)) return '—';
    return '#' + Number(v).toFixed(1);
  }
  function rankChip(pos) {
    if (pos == null || isNaN(pos)) return '<span class="rank-chip low">—</span>';
    const n = Number(pos);
    const cls = n <= 3.5 ? 'top3' : n <= 10.5 ? 'top10' : n <= 20.5 ? 'top20' : 'low';
    return `<span class="rank-chip ${cls}">${n < 10 && Math.abs(n - Math.round(n)) > 0.05 ? n.toFixed(1) : Math.round(n)}</span>`;
  }
  function fmtDelta(cur, prev, { invert = false, mode = 'pct', digits = 1 } = {}) {
    if (cur == null || prev == null || isNaN(cur) || isNaN(prev)) return '';
    let diff = 0;
    let suffix = '%';
    if (mode === 'pp') {
      diff = Number(cur) - Number(prev);
      suffix = 'pp';
    } else if (mode === 'rank') {
      // prev - cur > 0 means rank improved (e.g., 12 -> 8 = +4)
      diff = Number(prev) - Number(cur);
      const cls = Math.abs(diff) < 0.3 ? 'flat' : diff > 0 ? 'up' : 'down';
      const arrow = diff > 0.3 ? '↑' : diff < -0.3 ? '↓' : '→';
      return `<span class="delta ${cls}">${arrow}${Math.abs(diff).toFixed(Math.abs(diff) >= 5 ? 0 : 1)}</span>`;
    } else {
      if (Math.abs(prev) < 1e-6) return '';
      diff = ((Number(cur) - Number(prev)) / Math.abs(Number(prev))) * 100;
    }
    const isGood = invert ? diff <= 0 : diff >= 0;
    const cls = Math.abs(diff) < 0.5 ? 'flat' : isGood ? 'up' : 'down';
    const sign = diff > 0 ? '+' : '';
    return `<span class="delta ${cls}">${sign}${diff.toFixed(digits)}${suffix}</span>`;
  }
  function shortUrl(u) {
    if (!u) return '—';
    return String(u).replace(/^https?:\/\/(www\.)?dellahome\.com/i, '') || '/';
  }
  function fullUrl(u) {
    if (!u) return '#';
    if (/^https?:\/\//i.test(u)) return u;
    return 'https://dellahome.com' + (String(u).startsWith('/') ? u : '/' + u);
  }
  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  /* ---------- Local Persistence Helpers ---------- */
  function loadLocal() {
    try {
      const c = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      state.cfg = { ...DEFAULT_CFG, ...(state.data?.sys?.default_targets || {}), ...c };
    } catch { state.cfg = { ...DEFAULT_CFG }; }
    try { state.kwActions = JSON.parse(localStorage.getItem(KW_ACT_KEY) || '{}'); } catch { state.kwActions = {}; }
    try { state.techEdits = JSON.parse(localStorage.getItem(TECH_KEY) || '{}'); } catch { state.techEdits = {}; }
    try { state.geoEdits = JSON.parse(localStorage.getItem(GEO_PANEL_KEY) || '{}'); } catch { state.geoEdits = {}; }
  }
  function saveCfg(next) {
    state.cfg = { ...state.cfg, ...next };
    try { localStorage.setItem(CFG_KEY, JSON.stringify(state.cfg)); } catch {}
  }
  function saveKwAction(kwKey, patch) {
    state.kwActions[kwKey] = { ...(state.kwActions[kwKey] || {}), ...patch, updatedAt: new Date().toISOString().slice(0, 10) };
    try { localStorage.setItem(KW_ACT_KEY, JSON.stringify(state.kwActions)); } catch {}
  }
  function saveTechEdit(issueId, patch) {
    state.techEdits[issueId] = { ...(state.techEdits[issueId] || {}), ...patch, updatedAt: new Date().toISOString().slice(0, 10) };
    try { localStorage.setItem(TECH_KEY, JSON.stringify(state.techEdits)); } catch {}
  }
  function saveGeoPanel(next) {
    state.geoEdits = next;
    try { localStorage.setItem(GEO_PANEL_KEY, JSON.stringify(state.geoEdits)); } catch {}
  }

  /* ---------- Shared Components ---------- */
  function renderDecisionStrip(cards) {
    return `<div class="decision-strip">${cards.map(c => `
      <div class="decision-card">
        <div class="decision-head">
          <div class="decision-q">${esc(c.q)}</div>
          <span class="decision-tag ${esc(c.tagCls || 'brand')}">${esc(c.tag)}</span>
        </div>
        <div class="decision-metric">${c.metric}</div>
        <div class="decision-body">${c.body}</div>
      </div>
    `).join('')}</div>`;
  }

  function openModal(title, subtitle, html) {
    $('modalTitle').textContent = title || '详情';
    $('modalSubtitle').textContent = subtitle || '';
    $('modalBody').innerHTML = html || '';
    $('detailModal').classList.remove('hidden');
  }
  function closeModal() {
    $('detailModal').classList.add('hidden');
  }

  function openSettings() {
    const c = state.cfg;
    $('cfgOrgClicks').value = c.orgClicks;
    $('cfgNonBrandShare').value = c.nonBrandShare;
    $('cfgOrgRevenue').value = c.orgRevenue;
    $('cfgOrgRevShare').value = c.orgRevShare;
    $('cfgTop10Kw').value = c.top10Kw;
    $('cfgMonthlyPosts').value = c.monthlyPosts;

    const wm = state.data?.sys?.watermarks || [];
    $('watermarkSummary').innerHTML = wm.map(w => `
      <div class="wm-row">
        <span><strong>${esc(w.source)}</strong><div class="muted" style="font-size:11px">${esc(w.scope || '')}</div></span>
        <span class="mono" style="text-align:right">${esc(w.watermark)}</span>
      </div>
    `).join('');

    const notes = state.data?.sys?.methodology_notes || [];
    $('methodologyList').innerHTML = notes.map(n => `<div class="m-note"><strong>${esc(n.title)}：</strong>${esc(n.body)}</div>`).join('');
    $('settingsDrawer').classList.remove('hidden');
  }
  function closeSettings() {
    $('settingsDrawer').classList.add('hidden');
  }

  /* ---------- Sidebar & Header ---------- */
  function getModuleBadges() {
    const d = state.data;
    if (!d) return {};
    const m1 = d.m1?.periods?.mtd || {};
    const m2 = d.m2?.summary || {};
    const m3 = d.m3?.blog_diag || {};
    const m4 = d.m4?.summary || {};
    const m5 = d.m5?.summary || {};
    const m6 = d.m6?.summary || {};
    return {
      m1: { text: m1.non_brand_share_pct != null ? `非品牌 ${m1.non_brand_share_pct.toFixed(0)}%` : '经营', cls: 'ok' },
      m2: { text: m2.top10_count ? `Top10 ${fmtNum(m2.top10_count)}` : '词库', cls: '' },
      m3: { text: m3.blog_sessions_q4 ? `Blog ${fmtCompact(m3.blog_sessions_q4)}` : '页面', cls: '' },
      m4: { text: m4.tracked_articles ? `${m4.tracked_articles} 篇` : '内容', cls: '' },
      m5: { text: m5.p0_count ? `${m5.p0_count} P0` : `${m5.onpage_score || '—'}分`, cls: m5.p0_count ? 'alert' : 'warn' },
      m6: { text: m6.ai_orders_2026 ? `${m6.ai_orders_2026} AI单` : 'GEO', cls: 'geo' },
    };
  }

  function renderSidebar() {
    const badges = getModuleBadges();
    const groups = [];
    for (const m of MODULES) {
      if (!groups.length || groups[groups.length - 1].name !== m.group) {
        groups.push({ name: m.group, items: [] });
      }
      groups[groups.length - 1].items.push(m);
    }
    $('sidebarNav').innerHTML = groups.map(g => `
      <div class="nav-group-label">${esc(g.name)}</div>
      ${g.items.map(m => {
        const b = badges[m.id];
        return `<button class="side-item ${state.mod === m.id ? 'active' : ''}" data-mod="${m.id}">
          <span class="side-item-left">
            <span class="side-idx">${m.idx}</span>
            <span class="trunc">${esc(m.name)}</span>
          </span>
          ${b ? `<span class="side-badge ${b.cls}">${esc(b.text)}</span>` : ''}
        </button>`;
      }).join('')}
    `).join('');

    $('sidebarNav').querySelectorAll('.side-item').forEach(btn => {
      btn.addEventListener('click', () => {
        nav(btn.dataset.mod);
        closeMobileSidebar();
      });
    });

    // Sidebar Quick Health Summary
    const d = state.data;
    if (d) {
      const m1 = d.m1?.periods?.mtd || {};
      const m2 = d.m2?.summary || {};
      const m5 = d.m5?.summary || {};
      const m6 = d.m6?.summary || {};
      $('sidebarSummary').innerHTML = `
        <div class="pulse-row"><span class="muted">12月自然点击</span><strong>${fmtNum(m1.gsc_clicks)}</strong></div>
        <div class="pulse-row"><span class="muted">非品牌点击占比</span><strong class="pos">${fmtPct(m1.non_brand_share_pct, 1)}</strong></div>
        <div class="pulse-row"><span class="muted">12月自然归因额</span><strong>${fmtUsd(m1.organic_revenue)}</strong></div>
        <div class="pulse-row"><span class="muted">首页 Top10 词数</span><strong>${fmtNum(m2.top10_count)}</strong></div>
        <div class="pulse-row"><span class="muted">移动端 LCP 均值</span><strong class="neg">${m5.avg_mobile_lcp_s != null ? m5.avg_mobile_lcp_s.toFixed(1) + 's' : '—'}</strong></div>
        <div class="pulse-row"><span class="muted">AI 引流订单(全年)</span><strong style="color:var(--purple)">${fmtNum(m6.ai_orders_2026)} 单</strong></div>
      `;
    }
  }

  function render() {
    if (!state.data) return;
    window.SeoCharts.disposeAll();
    const meta = MODULES.find(m => m.id === state.mod) || MODULES[0];

    $('metaWatermark').textContent = state.data.sys?.watermark_label || '闭日数据已同步';
    $('pageKicker').textContent = `MODULE ${meta.idx} · ${meta.group}`;
    $('pageTitle').textContent = meta.title;
    $('pageSubtitle').textContent = meta.subtitle;
    $('pageControls').innerHTML = '';

    document.querySelectorAll('#periodSwitcher .period-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.period === state.period);
    });

    renderSidebar();

    const root = $('viewRoot');
    root.innerHTML = '';
    try {
      if (state.mod === 'm1' && window.SeoM1) window.SeoM1.render(root);
      else if (state.mod === 'm2' && window.SeoM2) window.SeoM2.render(root);
      else if (state.mod === 'm3' && window.SeoM3) window.SeoM3.render(root);
      else if (state.mod === 'm4' && window.SeoM4) window.SeoM4.render(root);
      else if (state.mod === 'm5' && window.SeoM5) window.SeoM5.render(root);
      else if (state.mod === 'm6' && window.SeoM6) window.SeoM6.render(root);
    } catch (err) {
      console.error('Module render error:', err);
      root.innerHTML = `<div class="callout neg"><strong>模块渲染异常：</strong>${esc(err?.message || String(err))}</div>`;
    }
  }

  function nav(modId) {
    if (!MODULES.some(m => m.id === modId)) modId = 'm1';
    state.mod = modId;
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ---------- Export Weekly Executive SEO Brief (Markdown) ---------- */
  function exportBrief() {
    const d = state.data;
    if (!d) return;
    const m1 = d.m1?.periods?.[state.period] || d.m1?.periods?.mtd || {};
    const m2 = d.m2?.summary || {};
    const m3 = d.m3?.blog_diag || {};
    const m4 = d.m4?.summary || {};
    const m5 = d.m5?.summary || {};
    const m6 = d.m6?.summary || {};
    const topRising = (d.m2?.weekly_movers?.rising || []).slice(0, 5);
    const topPriority = (d.m2?.opportunities?.pos4_10 || []).slice(0, 5);
    const p0Issues = (d.m5?.issues || []).filter(i => (state.techEdits[i.id]?.priority || i.priority) === 'P0');

    const md = [
      `# DELLA 独立站（dellahome.com）SEO & GEO 周度经营简报`,
      `- 生成时间：${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
      `- 数据水位：${d.sys?.watermark_label || ''}`,
      `- 当前分析窗口：${m1.label || state.period}`,
      ``,
      `## 1. SEO 经营结果（品牌词与非品牌词严格拆分）`,
      `- 自然搜索点击 (Organic Clicks)：**${fmtNum(m1.gsc_clicks)}** | 曝光 (Impressions)：**${fmtNum(m1.gsc_impressions)}** | CTR：**${fmtPct(m1.gsc_ctr_pct, 2)}**`,
      `- 非品牌词点击：**${fmtNum(m1.non_brand_clicks)}**（占比 **${fmtPct(m1.non_brand_share_pct, 1)}**） | 品牌词点击：**${fmtNum(m1.brand_clicks)}**（占比 **${fmtPct(m1.brand_share_pct, 1)}**）`,
      `- GA4 自然会话 (Organic Sessions)：**${fmtNum(m1.ga4_organic_sessions)}** | 自然搜索归因销售额：**${fmtUsd(m1.organic_revenue)}**（${fmtNum(m1.organic_orders)} 单，占全站归因额 **${fmtPct(m1.organic_rev_share_pct, 1)}**）`,
      `- SEO 辅助转化：Shopify First Visit **${fmtNum(m1.shopify_first_orders)} 单** vs Last Visit **${fmtNum(m1.shopify_last_orders)} 单**；Align v2 Full-Credit 参与 **${fmtNum(m1.align_full_orders)} 单（${fmtUsd(m1.align_full_rev)}）**`,
      ``,
      `## 2. 关键词资产与本周优先投入`,
      `- DataForSEO 排名总词数：**${fmtNum(m2.total_kw)}** | Top 3：**${fmtNum(m2.top3_count)}** | Top 10：**${fmtNum(m2.top10_count)}** | Top 20：**${fmtNum(m2.top20_count)}**`,
      `- 竞品缺词池：MISSING **${fmtNum(m2.missing_gaps)}** 词 / LAGGING **${fmtNum(m2.lagging_gaps)}** 词`,
      `- 本周上升最快词：${topRising.map(r => `${r.query}（#${Number(r.prev_pos || 0).toFixed(1)}→#${Number(r.pos || 0).toFixed(1)}, ${r.clicks}点击）`).join('；') || '—'}`,
      `- 排名 4–10 位优先突破词：${topPriority.map(r => `${r.keyword}（#${r.rank}, 月搜${fmtNum(r.search_volume)}）`).join('；') || '—'}`,
      ``,
      `## 3. SEO 页面价值与博客商业承接`,
      `- Q4 博客自然会话：**${fmtNum(m3.blog_sessions_q4)}** | 博客直接加购事件：**${fmtNum(m3.blog_atc_q4)}** | 博客直接成交：**${fmtNum(m3.blog_purchases_q4)}**`,
      `- 核心诊断：${m3.headline_diagnosis || '博客带来高流量但商品承接转化偏弱，需补齐内链与商品推荐卡片。'}`,
      ``,
      `## 4. 内容生产与生命周期`,
      `- 追踪文章总数：**${fmtNum(m4.tracked_articles)}** 篇 | 有效有点击率：**${fmtPct(m4.effective_rate_pct, 1)}** | 篇均季度点击：**${fmtNum(m4.avg_clicks_per_article, 1)}** | 低/零流量僵尸页：**${fmtNum(m4.zombie_count)}** 篇`,
      ``,
      `## 5. Technical SEO 健康与 P0 优先事项`,
      `- On-Page 综合评分：**${m5.onpage_score || '—'} / 100** | 移动端 Lighthouse 性能均分：**${m5.avg_mobile_perf || '—'}**（平均 LCP **${m5.avg_mobile_lcp_s || '—'}s**）`,
      `- 孤立页：**${fmtNum(m5.orphan_pages)}** | 失效反链：**${fmtNum(m5.broken_backlinks)}** | 缺货/归档但仍有自然流量的商品页：**${fmtNum(m5.oos_seo_risk_count)}**`,
      `- P0 紧急修复项：${p0Issues.map(i => `${i.title}（影响 ${i.affected_pages} 页）`).join('；') || '无'}`,
      ``,
      `## 6. GEO / AI 搜索表现`,
      `- Google AI Overview 提及：**${fmtNum(m6.aio_domain_mentions)}**（AI 搜索量 ${fmtCompact(m6.aio_domain_vol)}） | ChatGPT 域名提及：**${fmtNum(m6.chatgpt_domain_mentions)}**`,
      `- 2026 全年可识别 AI 引流/辅助订单：**${fmtNum(m6.ai_orders_2026)} 单**，累计交易额 **${fmtUsd(m6.ai_revenue_2026)}**（其中 12 月 Attribuly Last Click ${fmtNum(m6.ai_orders_dec_last)} 单 / First Click ${fmtNum(m6.ai_orders_dec_first)} 单）`,
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `DELLA_SEO_GEO_Brief_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('已导出 DELLA SEO & GEO 周度复盘简报 (.md)');
  }

  /* ---------- AES-256-GCM + Gzip Local Decryptor ---------- */
  function b64ToBytes(b64) {
    const std = b64.replace(/-/g, '+').replace(/_/g, '/');
    const pad = std.length % 4 ? '='.repeat(4 - (std.length % 4)) : '';
    const bin = atob(std + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function gunzipToJson(bytes) {
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const text = await new Response(ds.readable).text();
      return JSON.parse(text);
    }
    throw new Error('当前浏览器不支持 DecompressionStream (gzip)，请使用新版 Chrome / Safari / Edge。');
  }

  function parseHashParams(raw) {
    const frag = String(raw || '').replace(/^#/, '');
    const out = {};
    if (/^[A-Za-z0-9_-]{43}$/.test(frag)) {
      out.k = frag;
      return out;
    }
    for (const part of frag.split('&')) {
      const idx = part.indexOf('=');
      if (idx > 0) {
        out[decodeURIComponent(part.slice(0, idx))] = decodeURIComponent(part.slice(idx + 1));
      }
    }
    return out;
  }

  async function unlockWithInput(rawVal, optMod) {
    let text = String(rawVal || '').trim();
    if (text.includes('#')) text = text.split('#').at(-1);
    const params = parseHashParams(text);
    const keyText = (params.k || text).trim();
    const errEl = $('unlockError');
    const btn = $('unlockBtn');
    errEl.classList.add('hidden');
    errEl.textContent = '';

    if (!window.crypto?.subtle) {
      errEl.textContent = '当前浏览器不支持 Web Crypto API，请通过 HTTPS 或 localhost 打开。';
      errEl.classList.remove('hidden');
      return;
    }
    if (!/^[A-Za-z0-9_-]{43}$/.test(keyText)) {
      errEl.textContent = '访问码格式不正确，请粘贴包含 #k=... 的完整专属链接或 43 位访问码。';
      errEl.classList.remove('hidden');
      return;
    }

    btn.disabled = true;
    btn.textContent = '正在本地解密数据…';

    try {
      const resp = await fetch('./data/della_seo_payload.enc.json?v=' + Date.now(), { cache: 'no-store' });
      if (!resp.ok) throw new Error('加密数据读取失败（HTTP ' + resp.status + '）');
      const enc = await resp.json();
      const key = await crypto.subtle.importKey('raw', b64ToBytes(keyText), 'AES-GCM', false, ['decrypt']);
      const clearBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64ToBytes(enc.iv), tagLength: 128 },
        key,
        b64ToBytes(enc.ct)
      );
      const data = await gunzipToJson(new Uint8Array(clearBuf));

      state.data = data;
      state.keyText = keyText;
      try { sessionStorage.setItem(SESSION_K, keyText); } catch {}
      loadLocal();

      const targetMod = optMod || params.m || 'm1';
      $('authGate').classList.add('hidden');
      $('appShell').classList.remove('hidden');
      nav(targetMod);
    } catch (err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = '本地解密并进入 SEO 工作台';
      errEl.textContent = '访问码校验失败或数据解密异常，请核对专属链接后重试。';
      errEl.classList.remove('hidden');
    }
  }

  /* ---------- Theme & Mobile Sidebar ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    $('btnThemeToggle').textContent = theme === 'dark' ? '浅色' : '深色';
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }
  function closeMobileSidebar() {
    $('sidebar')?.classList.remove('open');
    $('sidebarBackdrop')?.classList.add('hidden');
  }

  /* ---------- Bootstrap ---------- */
  function init() {
    applyTheme(localStorage.getItem(THEME_KEY) || 'light');

    $('unlockForm').addEventListener('submit', e => {
      e.preventDefault();
      unlockWithInput($('accessCode').value);
    });

    document.querySelectorAll('#periodSwitcher .period-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.period = b.dataset.period;
        render();
      });
    });

    $('btnThemeToggle').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      if (state.data) render();
    });

    $('btnOpenSettings').addEventListener('click', openSettings);
    $('btnCloseSettings').addEventListener('click', closeSettings);
    $('settingsDrawer').addEventListener('click', e => { if (e.target === $('settingsDrawer')) closeSettings(); });
    $('settingsForm').addEventListener('submit', e => {
      e.preventDefault();
      saveCfg({
        orgClicks: Number($('cfgOrgClicks').value) || DEFAULT_CFG.orgClicks,
        nonBrandShare: Number($('cfgNonBrandShare').value) || DEFAULT_CFG.nonBrandShare,
        orgRevenue: Number($('cfgOrgRevenue').value) || DEFAULT_CFG.orgRevenue,
        orgRevShare: Number($('cfgOrgRevShare').value) || DEFAULT_CFG.orgRevShare,
        top10Kw: Number($('cfgTop10Kw').value) || DEFAULT_CFG.top10Kw,
        monthlyPosts: Number($('cfgMonthlyPosts').value) || DEFAULT_CFG.monthlyPosts,
      });
      closeSettings();
      toast('SEO 月度目标已保存并即时重算');
      render();
    });
    $('btnResetSettings').addEventListener('click', () => {
      try { localStorage.removeItem(CFG_KEY); } catch {}
      loadLocal();
      openSettings();
      render();
      toast('已恢复默认 SEO 目标');
    });

    $('btnCloseModal').addEventListener('click', closeModal);
    $('detailModal').addEventListener('click', e => { if (e.target === $('detailModal')) closeModal(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeModal(); closeSettings(); closeMobileSidebar(); }
    });

    $('btnExportBrief').addEventListener('click', exportBrief);
    $('btnMobileMenu').addEventListener('click', () => {
      $('sidebar').classList.toggle('open');
      $('sidebarBackdrop').classList.toggle('hidden');
    });
    $('sidebarBackdrop').addEventListener('click', closeMobileSidebar);

    document.querySelectorAll('[data-copy-mod]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mod = btn.dataset.copyMod;
        const base = location.origin + location.pathname;
        const url = `${base}#k=${state.keyText}&m=${mod}`;
        const label = MODULES.find(x => x.id === mod)?.title || mod;
        navigator.clipboard?.writeText(url).then(() => {
          toast(`已复制「${label}」直达加密链接`);
        }).catch(() => toast(url));
      });
    });

    window.addEventListener('hashchange', () => {
      const h = parseHashParams(location.hash);
      if (state.data) {
        if (h.m && MODULES.some(x => x.id === h.m) && h.m !== state.mod) {
          nav(h.m);
        }
      } else if (h.k && /^[A-Za-z0-9_-]{43}$/.test(h.k)) {
        unlockWithInput(location.hash, h.m);
      }
    });

    const hp = parseHashParams(location.hash);
    if (hp.k && /^[A-Za-z0-9_-]{43}$/.test(hp.k)) {
      unlockWithInput(location.hash, hp.m);
    } else {
      try {
        const cached = sessionStorage.getItem(SESSION_K) || '';
        if (/^[A-Za-z0-9_-]{43}$/.test(cached)) {
          unlockWithInput(cached, hp.m);
        }
      } catch {}
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    state, MODULES, esc, fmtUsd, fmtNum, fmtCompact, fmtPct, fmtPos, fmtDelta, rankChip,
    shortUrl, fullUrl, toast, nav, render, renderDecisionStrip, openModal, closeModal,
    saveKwAction, saveTechEdit, saveGeoPanel,
  };
})();
