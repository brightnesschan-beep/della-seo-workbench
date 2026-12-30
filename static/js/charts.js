/* ==========================================================================
   DELLA SEO & GEO Workbench — Theme-Aware ECharts Library
   ========================================================================== */
window.SeoCharts = (() => {
  const instances = new Map();

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function theme() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      dark,
      ink1: cssVar('--ink-1', dark ? '#f8fafc' : '#0f172a'),
      ink2: cssVar('--ink-2', dark ? '#cbd5e1' : '#334155'),
      ink3: cssVar('--ink-3', dark ? '#94a3b8' : '#64748b'),
      border: cssVar('--border', dark ? '#1f2937' : '#e2e8f0'),
      surface: cssVar('--bg-surface', dark ? '#111827' : '#ffffff'),
      brand: cssVar('--brand', '#0f766e'),
      cobalt: cssVar('--cobalt', '#1d4ed8'),
      purple: cssVar('--purple', '#6d28d9'),
      pos: cssVar('--pos', '#047857'),
      warn: cssVar('--warn', '#b45309'),
      neg: cssVar('--neg', '#b91c1c'),
      info: cssVar('--info', '#0369a1'),
    };
  }

  function disposeAll() {
    for (const [, c] of instances) {
      try { c.dispose(); } catch (_) {}
    }
    instances.clear();
  }

  function mount(elOrId, option) {
    const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el || typeof echarts === 'undefined') return null;
    if (instances.has(el)) {
      try { instances.get(el).dispose(); } catch (_) {}
      instances.delete(el);
    }
    const chart = echarts.init(el);
    chart.setOption({ animationDuration: 260, ...option }, true);
    instances.set(el, chart);
    return chart;
  }

  window.addEventListener('resize', () => {
    for (const [, c] of instances) {
      try { c.resize(); } catch (_) {}
    }
  });

  function fmtAxis(v, unit) {
    if (v == null || isNaN(v)) return '—';
    const n = Number(v);
    if (unit === '$') {
      if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
      if (Math.abs(n) >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'k';
      return '$' + n.toFixed(0);
    }
    if (unit === '%') return n.toFixed(1) + '%';
    if (unit === 'K') {
      if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + 'M';
      if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + 'k';
      return n.toFixed(0);
    }
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(0) + 'k';
    return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
  }

  /* 1. Multi-series Dual-Axis Combo (Bars / Stacked Bars / Lines / Areas) */
  function renderCombo(elId, { labels, series = [], leftUnit = '', rightUnit = '%', leftName = '', rightName = '', inverseRight = false }) {
    const t = theme();
    const hasRight = series.some(s => (s.yAxisIndex || 0) === 1);
    const eSeries = series.map(s => {
      const base = {
        name: s.name,
        type: s.type || 'line',
        yAxisIndex: s.yAxisIndex || 0,
        data: s.data,
      };
      if (base.type === 'bar') {
        base.stack = s.stack || undefined;
        base.barMaxWidth = s.barMaxWidth || 24;
        base.itemStyle = { color: s.color, borderRadius: s.stack ? [0, 0, 0, 0] : [3, 3, 0, 0], opacity: s.opacity ?? 0.9 };
      } else {
        base.smooth = s.smooth ?? 0.25;
        base.symbol = 'circle';
        base.symbolSize = s.symbolSize ?? 5;
        base.lineStyle = { width: s.width ?? 2.2, color: s.color, type: s.dashed ? 'dashed' : 'solid' };
        base.itemStyle = { color: s.color };
        if (s.area) base.areaStyle = { color: s.area, opacity: s.areaOpacity ?? 0.16 };
        if (s.stack) base.stack = s.stack;
      }
      return base;
    });

    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        axisPointer: { type: 'cross', lineStyle: { color: t.ink3 } },
      },
      legend: { top: 0, left: 0, type: 'scroll', itemWidth: 12, itemHeight: 8, textStyle: { color: t.ink2, fontSize: 11.5 } },
      grid: { top: 54, left: 58, right: hasRight ? 58 : 20, bottom: 28 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: t.border } },
        axisLabel: { color: t.ink3, fontSize: 11, interval: labels.length <= 10 ? 0 : 'auto' },
      },
      yAxis: [
        {
          type: 'value',
          name: leftName,
          nameGap: 12,
          nameTextStyle: { color: t.ink3, fontSize: 11, align: 'left' },
          axisLabel: { color: t.ink3, fontSize: 11, formatter: v => fmtAxis(v, leftUnit) },
          splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
        },
        {
          type: 'value',
          show: hasRight,
          inverse: inverseRight,
          name: rightName,
          nameGap: 12,
          nameTextStyle: { color: t.ink3, fontSize: 11, align: 'right' },
          axisLabel: { color: t.ink3, fontSize: 11, formatter: v => fmtAxis(v, rightUnit) },
          splitLine: { show: false },
        },
      ],
      series: eSeries,
    });
  }

  /* 2. Horizontal Bar Chart */
  function renderHBar(elId, { categories, series, unit = '', stacked = false }) {
    const t = theme();
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
      },
      legend: series.length > 1 ? { top: 0, left: 0, textStyle: { color: t.ink2, fontSize: 11.5 } } : undefined,
      grid: { top: series.length > 1 ? 34 : 12, left: 130, right: 32, bottom: 26 },
      xAxis: {
        type: 'value',
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => fmtAxis(v, unit) },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: categories,
        inverse: true,
        axisLine: { lineStyle: { color: t.border } },
        axisLabel: { color: t.ink2, fontSize: 11.5, width: 122, overflow: 'truncate' },
      },
      series: series.map(s => ({
        name: s.name,
        type: 'bar',
        stack: stacked ? 'total' : undefined,
        barMaxWidth: 20,
        data: s.data,
        itemStyle: { color: s.color, borderRadius: stacked ? [0, 0, 0, 0] : [0, 4, 4, 0] },
        label: s.showLabel ? {
          show: true, position: 'right', color: t.ink2, fontSize: 11,
          formatter: p => fmtAxis(p.value, unit),
        } : undefined,
      })),
    });
  }

  /* 3. Donut / Ring Chart */
  function renderDonut(elId, { items, centerTitle = '', centerVal = '' }) {
    const t = theme();
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: '{b}: <b>{c}</b> ({d}%)',
      },
      legend: { bottom: 0, textStyle: { color: t.ink2, fontSize: 11.5 }, itemWidth: 10, itemHeight: 10 },
      title: centerTitle ? {
        text: centerVal,
        subtext: centerTitle,
        left: 'center',
        top: '36%',
        textStyle: { fontSize: 18, fontWeight: 700, color: t.ink1 },
        subtextStyle: { fontSize: 11, color: t.ink3 },
      } : undefined,
      series: [{
        type: 'pie',
        radius: ['52%', '74%'],
        center: ['50%', '43%'],
        itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
        label: { show: false },
        data: items,
      }],
    });
  }

  /* 4. Scatter / Bubble Opportunity Matrix (e.g. CTR vs Impressions, Rank vs Volume) */
  function renderScatter(elId, { series, xName, yName, xFmt = '', yFmt = '%', xLog = false, yInverse = false, tooltipFmt }) {
    const t = theme();
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: tooltipFmt,
      },
      legend: { top: 0, left: 0, textStyle: { color: t.ink2, fontSize: 11.5 } },
      grid: { top: 40, left: 60, right: 24, bottom: 44 },
      xAxis: {
        type: xLog ? 'log' : 'value',
        name: xName,
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: { color: t.ink3, fontSize: 11.5 },
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => fmtAxis(v, xFmt) },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      yAxis: {
        type: 'value',
        inverse: yInverse,
        name: yName,
        nameTextStyle: { color: t.ink3, fontSize: 11.5 },
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => fmtAxis(v, yFmt) },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      series: series.map(s => ({
        name: s.name,
        type: 'scatter',
        symbolSize: d => d[2] || 12,
        itemStyle: { color: s.color, opacity: 0.82, borderColor: t.surface, borderWidth: 1.2 },
        emphasis: { scale: 1.2, itemStyle: { opacity: 1 } },
        data: s.data,
        markLine: s.markLine,
      })),
    });
  }

  return { theme, disposeAll, mount, renderCombo, renderHBar, renderDonut, renderScatter };
})();
