(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Lucide Icon Library (24x24, stroke 1.75, zero emojis)
     ------------------------------------------------------------------------ */
  const LUCIDE_PATHS = {
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    'alert-triangle': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    'check-circle': '<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-up': '<path d="m18 15-6-6-6 6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    'layout-grid': '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    'shield-off': '<path d="m2 2 20 20"/><path d="M5 5a1 1 0 0 0-1 1v7c0 5 3.5 7.5 7.67 8.94a1 1 0 0 0 .67.01c2.35-.82 4.48-1.97 5.9-3.71"/><path d="M9.309 3.652A12.252 12.252 0 0 0 11.24 2.28a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1v7a9.784 9.784 0 0 1-.08 1.264"/>',
    sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'x-circle': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  };

  function icon(name, extraClass) {
    const body = LUCIDE_PATHS[name] || LUCIDE_PATHS.info;
    const cls = extraClass ? 'sq-ico ' + extraClass : 'sq-ico';
    return (
      '<svg class="' +
      cls +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     Domain Presets & State
     ------------------------------------------------------------------------ */
  const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const WEEKDAYS_SHORT = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

  const MODE_PRESETS = {
    '5d': {
      code: '5D',
      title: '工作日密集',
      desc: '前 5 槽平摊周限，周末权重 0.3，允许提前用尽',
      weights: [1.0, 1.0, 1.0, 1.0, 1.0, 0.3, 0.3],
      targetDays: 5,
    },
    '6d': {
      code: '6D',
      title: '平衡曲线',
      desc: '工作日 1.0 / 周末 0.5，前 6 槽平滑、第 7 槽收尾',
      weights: [1.0, 1.0, 1.0, 1.0, 1.0, 0.5, 0.5],
      targetDays: 6,
    },
    '7d': {
      code: '7D',
      title: '全域均衡',
      desc: '7 天等权均匀平摊，极低波动与风控暴露',
      weights: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
      targetDays: 7,
    },
    custom: {
      code: 'CUSTOM',
      title: '自定义权重',
      desc: '可直接在上方曲线上拖拽塑形周一至周日每日权重',
      weights: null,
      targetDays: null,
    },
  };

  const STATUS_META = {
    paused_by_plugin: { label: '插件已暂停', cls: 'paused_by_plugin', ico: 'pause' },
    boosted: { label: '手动加额中', cls: 'boosted', ico: 'zap' },
    active: { label: '运行中', cls: 'active', ico: 'activity' },
    excluded: { label: '已剔除免控', cls: 'excluded', ico: 'shield-off' },
    disabled_by_admin: { label: '非插件停用', cls: 'disabled_by_admin', ico: 'ban' },
    no_weekly_quota: { label: '无周限快照', cls: 'no_weekly_quota', ico: 'clock' },
  };

  const uiState = {
    overview: null,
    draftConfig: null,
    loading: true,
    busy: false,
    busyAction: null,
    error: null,
    search: '',
    statusFilter: 'all',
    viewMode: 'list',
    configExpanded: false,
    pendingAccountId: null,
    modal: null,
  };

  /* ------------------------------------------------------------------------
     Interactive Canvas Telemetry Curve Engine
     ------------------------------------------------------------------------ */
  const curveEngine = {
    canvas: null,
    rafId: null,
    resizeObserver: null,
    currentWeights: [1, 1, 1, 1, 1, 0.5, 0.5],
    targetWeights: [1, 1, 1, 1, 1, 0.5, 0.5],
    hoverIndex: -1,
    dragIndex: -1,
    phase: 0,
    points: [],
  };

  function getTodayWeekdayIndex() {
    const day = new Date().getDay();
    return day === 0 ? 6 : day - 1;
  }

  function getActiveWeights(cfg) {
    if (!cfg) return [1, 1, 1, 1, 1, 0.5, 0.5];
    const preset = MODE_PRESETS[cfg.mode];
    if (preset && preset.weights) return preset.weights.slice();
    return cfg.customWeights.slice();
  }

  function syncCurveTargets() {
    if (!uiState.draftConfig) return;
    curveEngine.targetWeights = getActiveWeights(uiState.draftConfig);
  }

  function readCssVar(name, fallback) {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name);
    return val ? val.trim() : fallback;
  }

  function drawCurveFrame() {
    const canvas = curveEngine.canvas;
    if (!canvas || !canvas.isConnected) {
      curveEngine.rafId = null;
      return;
    }

    // Smooth spring interpolation toward targetWeights
    for (let i = 0; i < 7; i++) {
      const diff = curveEngine.targetWeights[i] - curveEngine.currentWeights[i];
      if (Math.abs(diff) < 0.002) {
        curveEngine.currentWeights[i] = curveEngine.targetWeights[i];
      } else {
        curveEngine.currentWeights[i] += diff * 0.16;
      }
    }
    curveEngine.phase = (curveEngine.phase + 0.0045) % 1;

    const rect = canvas.getBoundingClientRect();
    const width = Math.max(200, rect.width);
    const height = Math.max(120, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const isDark = document.documentElement.dataset.theme === 'dark';
    const accent = readCssVar('--sq-accent', isDark ? '#38bdf8' : '#0284c7');
    const accentBright = readCssVar('--sq-accent-bright', isDark ? '#7dd3fc' : '#0ea5e9');
    const violet = readCssVar('--sq-violet', isDark ? '#a78bfa' : '#6d28d9');
    const muted = readCssVar('--sq-text-muted', isDark ? '#8b9bb4' : '#64748b');
    const textMain = readCssVar('--sq-text', isDark ? '#f8fafc' : '#090d16');
    const surfaceSolid = readCssVar('--sq-surface-solid', isDark ? '#0d1320' : '#ffffff');

    const padLeft = 24;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 30;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxWeight = Math.max(
      2.0,
      ...curveEngine.currentWeights,
      ...curveEngine.targetWeights
    );
    const totalW = curveEngine.currentWeights.reduce((acc, v) => acc + Math.max(0, v), 0);
    const weeklyCap = uiState.draftConfig ? uiState.draftConfig.weeklyCapPercent : 95;
    const todayIdx = getTodayWeekdayIndex();
    const isCustom = uiState.draftConfig && uiState.draftConfig.mode === 'custom';

    // Subtle horizontal reference grid
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.06)';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 3; g++) {
      const y = Math.round(padTop + (plotH * g) / 3) + 0.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
    }

    // Compute 7 weekday coordinates
    const pts = [];
    for (let i = 0; i < 7; i++) {
      const x = padLeft + (plotW * i) / 6;
      const norm = Math.max(0, curveEngine.currentWeights[i]) / maxWeight;
      const y = padTop + plotH * (1 - norm);
      pts.push({ x, y, weight: curveEngine.currentWeights[i], index: i });
    }
    curveEngine.points = pts;

    // Highlight today's column
    const todayPt = pts[todayIdx];
    const colW = plotW / 6;
    const colGrad = ctx.createLinearGradient(0, padTop - 8, 0, padTop + plotH);
    colGrad.addColorStop(0, isDark ? 'rgba(56,189,248,0.13)' : 'rgba(2,132,199,0.09)');
    colGrad.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = colGrad;
    ctx.fillRect(
      Math.max(padLeft - 10, todayPt.x - colW * 0.34),
      padTop - 8,
      colW * 0.68,
      plotH + 10
    );

    // Helper: smooth Catmull-Rom spline path
    function traceSpline(context) {
      context.beginPath();
      context.moveTo(pts[0].x, pts[0].y);
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = Math.min(padTop + plotH, Math.max(padTop, p1.y + (p2.y - p0.y) / 6));
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = Math.min(padTop + plotH, Math.max(padTop, p2.y - (p3.y - p1.y) / 6));
        context.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
      }
    }

    // Area fill under spline
    traceSpline(ctx);
    ctx.lineTo(pts[6].x, padTop + plotH);
    ctx.lineTo(pts[0].x, padTop + plotH);
    ctx.closePath();
    const areaGrad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
    if (isCustom) {
      areaGrad.addColorStop(0, isDark ? 'rgba(167,139,250,0.28)' : 'rgba(109,40,217,0.18)');
      areaGrad.addColorStop(1, 'rgba(109,40,217,0)');
    } else {
      areaGrad.addColorStop(0, isDark ? 'rgba(56,189,248,0.28)' : 'rgba(2,132,199,0.18)');
      areaGrad.addColorStop(1, 'rgba(2,132,199,0)');
    }
    ctx.fillStyle = areaGrad;
    ctx.fill();

    // Main spline stroke with glow
    ctx.save();
    traceSpline(ctx);
    const strokeGrad = ctx.createLinearGradient(padLeft, 0, width - padRight, 0);
    strokeGrad.addColorStop(0, isCustom ? violet : accent);
    strokeGrad.addColorStop(0.5, accentBright);
    strokeGrad.addColorStop(1, isCustom ? violet : accent);
    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = isCustom ? violet : accent;
    ctx.shadowBlur = isDark ? 12 : 6;
    ctx.stroke();
    ctx.restore();

    // Traveling telemetry pulse along the spline
    const segFloat = curveEngine.phase * 6;
    const segIdx = Math.min(5, Math.floor(segFloat));
    const t = segFloat - segIdx;
    const pA = pts[segIdx];
    const pB = pts[segIdx + 1];
    const pulseX = pA.x + (pB.x - pA.x) * t;
    const pulseY = pA.y + (pB.y - pA.y) * t;
    const pulseGrad = ctx.createRadialGradient(pulseX, pulseY, 0, pulseX, pulseY, 12);
    pulseGrad.addColorStop(0, isDark ? 'rgba(125,211,252,0.85)' : 'rgba(2,132,199,0.55)');
    pulseGrad.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = pulseGrad;
    ctx.beginPath();
    ctx.arc(pulseX, pulseY, 12, 0, Math.PI * 2);
    ctx.fill();

    // Draw nodes & weekday labels
    ctx.textAlign = 'center';
    for (let i = 0; i < 7; i++) {
      const pt = pts[i];
      const isHover = curveEngine.hoverIndex === i || curveEngine.dragIndex === i;
      const isToday = i === todayIdx;

      // Vertical stem on hover or today
      if (isHover || isToday) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = isHover
          ? (isCustom ? violet : accent)
          : (isDark ? 'rgba(148,163,184,0.35)' : 'rgba(15,23,42,0.2)');
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y + 6);
        ctx.lineTo(pt.x, padTop + plotH);
        ctx.stroke();
        ctx.restore();
      }

      // Outer halo on active node
      if (isHover || isToday) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isHover ? 9 : 7, 0, Math.PI * 2);
        ctx.fillStyle = isCustom
          ? (isDark ? 'rgba(167,139,250,0.22)' : 'rgba(109,40,217,0.16)')
          : (isDark ? 'rgba(56,189,248,0.22)' : 'rgba(2,132,199,0.16)');
        ctx.fill();
      }

      // Node dot
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isHover ? 4.8 : isToday ? 4.2 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = surfaceSolid;
      ctx.fill();
      ctx.lineWidth = isHover ? 2.4 : 2;
      ctx.strokeStyle = isCustom ? violet : accent;
      ctx.stroke();

      // Weekday X-axis labels
      ctx.font = (isToday ? '700 ' : '500 ') + '10.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = isToday ? (isCustom ? violet : accent) : muted;
      ctx.fillText(WEEKDAYS[i], pt.x, height - 10);

      // Value badge above hovered/dragged node (or today when idle)
      if (isHover || (curveEngine.hoverIndex === -1 && curveEngine.dragIndex === -1 && isToday)) {
        const sharePct = totalW > 0 ? (Math.max(0, pt.weight) / totalW) * weeklyCap : 0;
        const label =
          WEEKDAYS_SHORT[i] +
          '  w=' +
          pt.weight.toFixed(1) +
          '  ~' +
          sharePct.toFixed(1) +
          '%';
        ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        const tw = ctx.measureText(label).width;
        const bx = Math.min(width - tw - 18, Math.max(8, pt.x - tw / 2 - 7));
        const by = Math.max(3, pt.y - 24);
        ctx.fillStyle = isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.95)';
        ctx.strokeStyle = isCustom ? violet : accent;
        ctx.lineWidth = 1;
        roundRect(ctx, bx, by, tw + 14, 18, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = textMain;
        ctx.fillText(label, bx + (tw + 14) / 2, by + 12.5);
      }
    }

    ctx.restore();
    curveEngine.rafId = window.requestAnimationFrame(drawCurveFrame);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function mountCurveCanvas() {
    const canvas = document.getElementById('sq-curve-canvas');
    if (!canvas) return;
    curveEngine.canvas = canvas;
    syncCurveTargets();

    const getHitIndex = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      let nearest = -1;
      let bestDist = 28;
      for (let i = 0; i < curveEngine.points.length; i++) {
        const d = Math.abs(curveEngine.points[i].x - x);
        if (d < bestDist) {
          bestDist = d;
          nearest = i;
        }
      }
      return nearest;
    };

    const updateWeightFromPointer = (ev, idx) => {
      if (!uiState.draftConfig || uiState.draftConfig.mode !== 'custom') return;
      const rect = canvas.getBoundingClientRect();
      const padTop = 26;
      const padBottom = 30;
      const plotH = Math.max(60, rect.height - padTop - padBottom);
      const y = ev.clientY - rect.top;
      const ratio = Math.min(1, Math.max(0, 1 - (y - padTop) / plotH));
      const maxScale = Math.max(2.0, ...uiState.draftConfig.customWeights);
      const nextWeight = Math.round(ratio * maxScale * 10) / 10;
      uiState.draftConfig.customWeights[idx] = nextWeight;
      curveEngine.targetWeights[idx] = nextWeight;
      curveEngine.currentWeights[idx] = nextWeight;

      // Sync numeric tile input in-place without re-rendering whole page during drag
      const tileInput = document.querySelector('[data-weight-idx="' + idx + '"]');
      if (tileInput) tileInput.value = String(nextWeight);
      updateWeightShareLabels();
    };

    canvas.addEventListener('pointermove', (ev) => {
      if (curveEngine.dragIndex >= 0) {
        updateWeightFromPointer(ev, curveEngine.dragIndex);
        return;
      }
      curveEngine.hoverIndex = getHitIndex(ev);
    });

    canvas.addEventListener('pointerleave', () => {
      if (curveEngine.dragIndex < 0) {
        curveEngine.hoverIndex = -1;
      }
    });

    canvas.addEventListener('pointerdown', (ev) => {
      const idx = getHitIndex(ev);
      if (idx < 0) return;
      if (!uiState.draftConfig || uiState.draftConfig.mode !== 'custom') {
        showToast('切换至「自定义权重」模式后可直接拖拽曲线调节每日权重', 'info');
        return;
      }
      curveEngine.dragIndex = idx;
      canvas.setPointerCapture(ev.pointerId);
      updateWeightFromPointer(ev, idx);
    });

    canvas.addEventListener('pointerup', (ev) => {
      if (curveEngine.dragIndex >= 0) {
        curveEngine.dragIndex = -1;
        try {
          canvas.releasePointerCapture(ev.pointerId);
        } catch {
          // ignore
        }
      }
    });

    if (curveEngine.rafId) window.cancelAnimationFrame(curveEngine.rafId);
    curveEngine.rafId = window.requestAnimationFrame(drawCurveFrame);
  }

  function updateWeightShareLabels() {
    if (!uiState.draftConfig) return;
    const weights = getActiveWeights(uiState.draftConfig);
    const total = weights.reduce((a, b) => a + Math.max(0, Number(b || 0)), 0);
    const cap = Number(uiState.draftConfig.weeklyCapPercent || 95);
    for (let i = 0; i < 7; i++) {
      const el = document.querySelector('[data-weight-share="' + i + '"]');
      if (!el) continue;
      const share = total > 0 ? (Math.max(0, weights[i]) / total) * cap : 0;
      el.textContent = share.toFixed(1) + '%';
    }
  }

  /* ------------------------------------------------------------------------
     Host Bridge & Theme
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  }

  function initTheme() {
    const host = window.codexProxyPlugin;
    applyTheme(host && host.theme ? host.theme : 'light');
    window.addEventListener('codex-proxy-themechange', (ev) => {
      const next =
        (ev && ev.detail && ev.detail.theme) ||
        (window.codexProxyPlugin && window.codexProxyPlugin.theme);
      if (next) applyTheme(next);
    });
  }

  function showToast(message, variant) {
    const stack = document.getElementById('sq-toast-stack');
    if (!stack) return;
    const kind = variant || 'success';
    const icoName =
      kind === 'error' ? 'x-circle' : kind === 'info' ? 'info' : 'check-circle';
    const item = document.createElement('div');
    item.className = 'sq-toast-item ' + kind;
    item.innerHTML = icon(icoName) + '<span>' + escapeHtml(message) + '</span>';
    stack.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(6px)';
      item.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => item.remove(), 220);
    }, 3200);
  }

  async function apiRequest(method, path, body) {
    const host = window.codexProxyPlugin;
    if (!host || typeof host.request !== 'function') {
      throw new Error('未检测到 codex-proxy-rs 页面宿主桥（window.codexProxyPlugin）');
    }
    const payload = { method, path };
    if (body !== undefined) {
      payload.contentType = 'application/json';
      payload.body = JSON.stringify(body);
    }
    const reply = await host.request(payload);
    const decoded = new TextDecoder().decode(reply.body);
    let data = null;
    try {
      data = decoded ? JSON.parse(decoded) : null;
    } catch {
      throw new Error('插件返回了无效 JSON');
    }
    if (reply.status < 200 || reply.status >= 300) {
      const msg =
        data && data.error && typeof data.error.message === 'string'
          ? data.error.message
          : '请求失败（HTTP ' + reply.status + '）';
      throw new Error(msg);
    }
    return data;
  }

  /* ------------------------------------------------------------------------
     Formatting Helpers
     ------------------------------------------------------------------------ */
  function cloneConfig(cfg) {
    return {
      enabled: Boolean(cfg.enabled),
      mode: cfg.mode || '6d',
      checkIntervalMinutes: Number(cfg.checkIntervalMinutes || 1),
      weeklyCapPercent: Number(cfg.weeklyCapPercent || 95),
      dailyHardCapPercent: Number(cfg.dailyHardCapPercent || 25),
      customTargetDays: Number(cfg.customTargetDays || 7),
      customWeights:
        Array.isArray(cfg.customWeights) && cfg.customWeights.length === 7
          ? cfg.customWeights.map((w) => Number(w))
          : [1, 1, 1, 1, 1, 0.5, 0.5],
    };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(ms) {
    if (!ms) return '--';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '--';
    const pad = (n) => String(n).padStart(2, '0');
    return (
      pad(d.getMonth() + 1) +
      '-' +
      pad(d.getDate()) +
      ' ' +
      pad(d.getHours()) +
      ':' +
      pad(d.getMinutes())
    );
  }

  function formatCountdown(targetMs, nowMs) {
    if (!targetMs) return '--';
    const diff = targetMs - nowMs;
    if (diff <= 0) return '即将触发';
    const mins = Math.floor(diff / 60000);
    const days = Math.floor(mins / 1440);
    const hours = Math.floor((mins % 1440) / 60);
    const remMins = mins % 60;
    if (days > 0) return days + 'd ' + hours + 'h';
    if (hours > 0) return hours + 'h ' + remMins + 'm';
    return remMins + 'm';
  }

  function formatPct(val) {
    if (val == null || Number.isNaN(Number(val))) return '--';
    return Number(val).toFixed(1) + '%';
  }

  /* ------------------------------------------------------------------------
     API Actions
     ------------------------------------------------------------------------ */
  async function loadOverview(keepDraft) {
    uiState.loading = !uiState.overview;
    uiState.error = null;
    render();
    try {
      const data = await apiRequest('GET', 'api/overview');
      uiState.overview = data;
      if (!keepDraft || !uiState.draftConfig) {
        uiState.draftConfig = cloneConfig(data.config);
      }
      syncCurveTargets();
    } catch (err) {
      uiState.error = err instanceof Error ? err.message : String(err);
    } finally {
      uiState.loading = false;
      render();
    }
  }

  async function handleReconcileNow() {
    if (uiState.busy) return;
    uiState.busy = true;
    uiState.busyAction = 'reconcile';
    render();
    try {
      const res = await apiRequest('POST', 'api/reconcile', {});
      const s = res.summary || {};
      showToast(
        '巡检完成：检查 ' +
          (s.checkedAccounts || 0) +
          ' 个，暂停 ' +
          (s.pausedCount || 0) +
          ' 个，恢复 ' +
          (s.resumedCount || 0) +
          ' 个',
        'success'
      );
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      uiState.busy = false;
      uiState.busyAction = null;
      render();
    }
  }

  async function handleSaveConfig(resetToDefault) {
    if (uiState.busy) return;
    uiState.busy = true;
    uiState.busyAction = 'save-config';
    render();
    try {
      const body = resetToDefault
        ? { resetToDefault: true, reconcileNow: true }
        : { config: uiState.draftConfig, reconcileNow: true };
      await apiRequest('POST', 'api/config', body);
      showToast(
        resetToDefault ? '已恢复宿主默认策略并执行巡检' : '平滑策略已保存并同步巡检',
        'success'
      );
      await loadOverview(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      uiState.busy = false;
      uiState.busyAction = null;
      render();
    }
  }

  async function handleForceEnable(accountId) {
    if (uiState.busy) return;
    uiState.busy = true;
    uiState.pendingAccountId = accountId;
    render();
    try {
      const res = await apiRequest('POST', 'api/accounts/force-enable', { accountId });
      const thresholdText =
        res.stopThresholdPercent != null
          ? '，新阈值 ' + formatPct(res.stopThresholdPercent)
          : '';
      showToast(
        '已强制开启并追加 +1 天平滑额度（累计 +' + res.manualGrants + ' 天' + thresholdText + '）',
        'success'
      );
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      uiState.busy = false;
      uiState.pendingAccountId = null;
      render();
    }
  }

  async function handleToggleExcludeAccount(accountId, excluded) {
    if (uiState.busy) return;
    uiState.busy = true;
    uiState.pendingAccountId = accountId;
    render();
    try {
      await apiRequest('POST', 'api/accounts/exclude', { accountId, excluded });
      showToast(
        excluded ? '已剔除该账号（若原为插件暂停已同步恢复）' : '已重新纳入平滑管控',
        'success'
      );
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      uiState.busy = false;
      uiState.pendingAccountId = null;
      render();
    }
  }

  async function handleToggleExcludeGroup(groupId, excluded) {
    if (uiState.busy) return;
    uiState.busy = true;
    render();
    try {
      await apiRequest('POST', 'api/accounts/exclude', { groupId, excluded });
      showToast(excluded ? '已剔除该分组管控' : '已恢复该分组纳入管控', 'success');
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      uiState.busy = false;
      render();
    }
  }

  async function handleRefreshQuota(accountId) {
    if (uiState.busy) return;
    uiState.busy = true;
    uiState.pendingAccountId = accountId;
    render();
    try {
      await apiRequest('POST', 'api/accounts/refresh-quota', { accountId });
      showToast('已按需刷新上游 7 天额度快照', 'success');
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      uiState.busy = false;
      uiState.pendingAccountId = null;
      render();
    }
  }

  async function executeRestoreAll(disablePacing) {
    if (uiState.busy) return;
    uiState.modal = null;
    uiState.busy = true;
    uiState.busyAction = 'restore-all';
    renderModal();
    render();
    try {
      const res = await apiRequest('POST', 'api/accounts/restore-all', { disablePacing });
      showToast(
        '已恢复 ' +
          (res.restoredCount || 0) +
          ' 个插件暂停账号' +
          (disablePacing ? '，并关闭自动管控开关' : ''),
        'success'
      );
      await loadOverview(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      uiState.busy = false;
      uiState.busyAction = null;
      render();
    }
  }

  /* ------------------------------------------------------------------------
     SVG Micro-Visualizations
     ------------------------------------------------------------------------ */
  function renderMiniRing(ratio, strokeColor) {
    const r = 15;
    const c = 2 * Math.PI * r;
    const clamped = Math.min(1, Math.max(0, ratio || 0));
    const dash = clamped * c;
    return (
      '<svg class="sq-kpi-ring" viewBox="0 0 40 40" aria-hidden="true">' +
      '<circle cx="20" cy="20" r="' +
      r +
      '" fill="none" stroke="var(--sq-border-strong)" stroke-width="3.2" opacity="0.55"/>' +
      '<circle cx="20" cy="20" r="' +
      r +
      '" fill="none" stroke="' +
      strokeColor +
      '" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="' +
      dash.toFixed(1) +
      ' ' +
      c.toFixed(1) +
      '" transform="rotate(-90 20 20)"/>' +
      '</svg>'
    );
  }

  function renderDualGauge(weeklyPct, slotRatio, status) {
    const outerR = 26;
    const innerR = 18.5;
    const outerC = 2 * Math.PI * outerR;
    const innerC = 2 * Math.PI * innerR;
    const wNorm = weeklyPct == null ? 0 : Math.min(1, Math.max(0, weeklyPct / 100));
    const sNorm = slotRatio == null ? 0 : Math.min(1, Math.max(0, slotRatio));

    const outerColor =
      weeklyPct == null
        ? 'var(--sq-border-strong)'
        : weeklyPct >= 90
        ? 'var(--sq-rose)'
        : weeklyPct >= 75
        ? 'var(--sq-amber)'
        : 'var(--sq-accent)';

    const innerColor =
      status === 'paused_by_plugin'
        ? 'var(--sq-amber)'
        : status === 'boosted'
        ? 'var(--sq-violet)'
        : 'var(--sq-emerald)';

    const centerText = weeklyPct == null ? '--' : Math.round(weeklyPct) + '%';

    return (
      '<div class="sq-dual-gauge" title="外环：7天总周限 / 内环：当前24h槽进度">' +
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="' +
      outerR +
      '" fill="none" stroke="var(--sq-border)" stroke-width="4.2"/>' +
      '<circle cx="32" cy="32" r="' +
      outerR +
      '" fill="none" stroke="' +
      outerColor +
      '" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="' +
      (wNorm * outerC).toFixed(1) +
      ' ' +
      outerC.toFixed(1) +
      '"/>' +
      '<circle cx="32" cy="32" r="' +
      innerR +
      '" fill="none" stroke="var(--sq-border)" stroke-width="3.4" opacity="0.65"/>' +
      '<circle cx="32" cy="32" r="' +
      innerR +
      '" fill="none" stroke="' +
      innerColor +
      '" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="' +
      (sNorm * innerC).toFixed(1) +
      ' ' +
      innerC.toFixed(1) +
      '"/>' +
      '</svg>' +
      '<div class="sq-gauge-center">' +
      '<span class="sq-gauge-val">' +
      centerText +
      '</span>' +
      '<span class="sq-gauge-sub">7D</span>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     View Sections
     ------------------------------------------------------------------------ */
  function renderHero(ov) {
    const cfg = uiState.draftConfig || ov.config;
    const activePreset = MODE_PRESETS[cfg.mode] || MODE_PRESETS['6d'];
    const isCustom = cfg.mode === 'custom';
    const pausedCount = (ov.counts && ov.counts.pausedByPlugin) || 0;

    return (
      '<section class="sq-panel sq-hero">' +
      '<div class="sq-hero-inner">' +
      '<div class="sq-hero-left">' +
      '<div>' +
      '<div class="sq-status-pill">' +
      '<span class="sq-live-dot' +
      (ov.config.enabled ? '' : ' off') +
      '"></span>' +
      '<span>' +
      (ov.config.enabled ? '自动平滑运行中' : '自动暂停已关闭') +
      ' · ' +
      escapeHtml(activePreset.code) +
      '</span>' +
      '</div>' +
      '<h2 class="sq-hero-headline">' +
      escapeHtml(activePreset.title) +
      ' · ' +
      ov.config.weeklyCapPercent +
      '% 周限护栏</h2>' +
      '<p class="sq-hero-sub">基于各账号独立周重置时刻切分 7 个 24h 槽，分钟级被动读取本地额度快照，避免机械齐步与额外上游探测。</p>' +
      '</div>' +
      '<div>' +
      '<div class="sq-telemetry-meta">' +
      '<span class="sq-meta-item">' +
      icon('clock', 'sq-ico-sm') +
      '<span>巡检周期 <strong>' +
      ov.config.checkIntervalMinutes +
      'm</strong></span></span>' +
      '<span class="sq-meta-item">' +
      icon('gauge', 'sq-ico-sm') +
      '<span>单日硬顶 <strong>' +
      ov.config.dailyHardCapPercent +
      '%</strong></span></span>' +
      '<span class="sq-meta-item">' +
      icon('calendar', 'sq-ico-sm') +
      '<span>上次巡检 <strong>' +
      formatTime(ov.lastReconcileAtMs) +
      '</strong></span></span>' +
      '</div>' +
      '<div class="sq-hero-actions" style="margin-top:12px">' +
      '<button type="button" class="sq-btn sq-btn-primary" data-action="reconcile"' +
      (uiState.busy ? ' disabled' : '') +
      '>' +
      icon('refresh-cw', uiState.busyAction === 'reconcile' ? 'sq-spin' : '') +
      '<span>立即巡检</span></button>' +
      '<button type="button" class="sq-btn" data-action="toggle-config">' +
      icon('sliders') +
      '<span>' +
      (uiState.configExpanded ? '收起策略台' : '调参 / 切模式') +
      '</span></button>' +
      '<button type="button" class="sq-btn" data-action="reload"' +
      (uiState.busy ? ' disabled' : '') +
      '>' +
      icon('activity') +
      '<span>同步视图</span></button>' +
      '<button type="button" class="sq-btn sq-btn-danger" data-action="open-restore-modal"' +
      (uiState.busy || pausedCount === 0 ? ' disabled' : '') +
      '>' +
      icon('rotate-ccw') +
      '<span>一键恢复暂停号 (' +
      pausedCount +
      ')</span></button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="sq-curve-stage">' +
      '<div class="sq-curve-header">' +
      '<span class="sq-curve-title">' +
      icon('sparkles', 'sq-ico-sm') +
      '<span>7 天平滑配额潮汐曲线</span></span>' +
      '<span class="sq-curve-hint">' +
      (isCustom
        ? icon('sliders', 'sq-ico-sm') + '<span>上下拖拽节点实时塑形每日权重</span>'
        : icon('calendar', 'sq-ico-sm') + '<span>本机今日：' + WEEKDAYS[getTodayWeekdayIndex()] + '</span>') +
      '</span>' +
      '</div>' +
      '<div class="sq-curve-canvas-wrap">' +
      '<canvas id="sq-curve-canvas" class="sq-curve-canvas' +
      (isCustom ? ' draggable' : '') +
      '"></canvas>' +
      '</div>' +
      '<div class="sq-curve-footer">' +
      '<div class="sq-legend">' +
      '<span class="sq-legend-item"><span class="sq-legend-swatch" style="background:' +
      (isCustom ? 'var(--sq-violet)' : 'var(--sq-accent)') +
      '"></span><span>平滑权重分布</span></span>' +
      '<span class="sq-legend-item"><span class="sq-legend-swatch" style="background:var(--sq-emerald)"></span><span>本机今日高亮</span></span>' +
      '</div>' +
      '<span>目标消耗周期：' +
      (isCustom ? cfg.customTargetDays : activePreset.targetDays) +
      ' / 7 天</span>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>'
    );
  }

  function renderKpiStrip(ov) {
    const c = ov.counts || {};
    const total = Math.max(1, c.total || 0);
    const cards = [
      {
        key: 'all',
        label: 'OpenAI 账号池',
        value: c.total || 0,
        ratio: 1,
        tone: 'sq-tone-accent',
        color: 'var(--sq-accent)',
        ico: 'users',
      },
      {
        key: 'active',
        label: '正常启用中',
        value: c.active || 0,
        ratio: (c.active || 0) / total,
        tone: 'sq-tone-emerald',
        color: 'var(--sq-emerald)',
        ico: 'activity',
      },
      {
        key: 'paused_by_plugin',
        label: '插件已暂停',
        value: c.pausedByPlugin || 0,
        ratio: (c.pausedByPlugin || 0) / total,
        tone: 'sq-tone-amber',
        color: 'var(--sq-amber)',
        ico: 'pause',
      },
      {
        key: 'boosted',
        label: '手动加额 (+1天)',
        value: c.boosted || 0,
        ratio: (c.boosted || 0) / total,
        tone: 'sq-tone-violet',
        color: 'var(--sq-violet)',
        ico: 'zap',
      },
      {
        key: 'excluded',
        label: '已剔除免控',
        value: c.excluded || 0,
        ratio: (c.excluded || 0) / total,
        tone: 'sq-tone-muted',
        color: 'var(--sq-text-muted)',
        ico: 'shield-off',
      },
    ];

    return (
      '<section class="sq-kpi-strip">' +
      cards
        .map(
          (card) =>
            '<div class="sq-kpi-card' +
            (uiState.statusFilter === card.key ? ' active-filter' : '') +
            '" data-action="filter-status" data-status="' +
            card.key +
            '">' +
            '<div>' +
            '<div class="sq-kpi-label">' +
            icon(card.ico, 'sq-ico-sm') +
            '<span>' +
            card.label +
            '</span></div>' +
            '<div class="sq-kpi-num ' +
            card.tone +
            '">' +
            card.value +
            '</div>' +
            '</div>' +
            renderMiniRing(card.ratio, card.color) +
            '</div>'
        )
        .join('') +
      '</section>'
    );
  }

  function renderStrategyPanel(ov) {
    const cfg = uiState.draftConfig;
    const isCustom = cfg.mode === 'custom';
    const weights = getActiveWeights(cfg);
    const totalW = weights.reduce((a, b) => a + Math.max(0, Number(b || 0)), 0);
    const todayIdx = getTodayWeekdayIndex();

    const modeCards = Object.keys(MODE_PRESETS)
      .map((modeKey) => {
        const meta = MODE_PRESETS[modeKey];
        const active = cfg.mode === modeKey;
        return (
          '<button type="button" class="sq-mode-card' +
          (active ? ' active' : '') +
          '" data-action="select-mode" data-mode="' +
          modeKey +
          '">' +
          '<div class="sq-mode-top">' +
          '<span class="sq-mode-code">' +
          meta.code +
          '</span>' +
          (active ? icon('check-circle', 'sq-ico-sm sq-tone-accent') : '') +
          '</div>' +
          '<div class="sq-mode-title">' +
          escapeHtml(meta.title) +
          '</div>' +
          '<div class="sq-mode-desc">' +
          escapeHtml(meta.desc) +
          '</div>' +
          '</button>'
        );
      })
      .join('');

    const weightTiles = WEEKDAYS.map((label, idx) => {
      const val = Number(weights[idx] || 0);
      const share = totalW > 0 ? (Math.max(0, val) / totalW) * cfg.weeklyCapPercent : 0;
      return (
        '<div class="sq-weight-tile' +
        (idx === todayIdx ? ' today' : '') +
        '">' +
        '<span class="sq-weight-day">' +
        label +
        '</span>' +
        '<input class="sq-input" type="number" step="0.1" min="0" max="10" data-weight-idx="' +
        idx +
        '" value="' +
        val +
        '"' +
        (isCustom ? '' : ' disabled') +
        ' />' +
        '<span class="sq-weight-share" data-weight-share="' +
        idx +
        '">' +
        share.toFixed(1) +
        '%</span>' +
        '</div>'
      );
    }).join('');

    const groupChips =
      ov.groups && ov.groups.length > 0
        ? ov.groups
            .map(
              (g) =>
                '<button type="button" class="sq-group-chip' +
                (g.excluded ? ' excluded' : '') +
                '" data-action="toggle-group" data-group-id="' +
                escapeHtml(g.id) +
                '" data-excluded="' +
                (g.excluded ? '1' : '0') +
                '">' +
                icon(g.excluded ? 'shield-off' : 'shield-check', 'sq-ico-sm') +
                '<span>' +
                escapeHtml(g.name) +
                '</span>' +
                '<span class="sq-chip-count">' +
                g.accountCount +
                '</span>' +
                '</button>'
            )
            .join('')
        : '<span class="sq-section-desc">当前暂无 OpenAI 账号分组</span>';

    return (
      '<section class="sq-panel">' +
      '<div class="sq-section-head">' +
      '<div class="sq-section-title-group">' +
      '<div class="sq-section-icon">' +
      icon('sliders') +
      '</div>' +
      '<div>' +
      '<h3 class="sq-section-title">策略控制台' +
      (ov.hasPolicyOverride ? ' · 已启用自定义配置' : '') +
      '</h3>' +
      '<div class="sq-section-desc">平滑模式、分钟级巡检周期、周目标护栏与分组免控规则</div>' +
      '</div>' +
      '</div>' +
      '<button type="button" class="sq-btn sq-btn-ghost sq-btn-sm" data-action="toggle-config">' +
      icon(uiState.configExpanded ? 'chevron-up' : 'chevron-down') +
      '<span>' +
      (uiState.configExpanded ? '收起' : '展开配置') +
      '</span></button>' +
      '</div>' +
      (uiState.configExpanded
        ? '<div class="sq-section-body">' +
          '<div class="sq-toggle-row">' +
          '<div class="sq-toggle-meta">' +
          icon('power', cfg.enabled ? 'sq-tone-emerald' : 'sq-tone-muted') +
          '<div>' +
          '<div class="sq-toggle-title">自动平滑管控总开关</div>' +
          '<div class="sq-toggle-sub">关闭后不再自动暂停账号；已暂停账号可随时通过顶部一键恢复</div>' +
          '</div>' +
          '</div>' +
          '<label class="sq-switch">' +
          '<input id="sq-cfg-enabled" type="checkbox"' +
          (cfg.enabled ? ' checked' : '') +
          ' />' +
          '<span class="sq-switch-track"></span>' +
          '</label>' +
          '</div>' +
          '<div class="sq-mode-grid">' +
          modeCards +
          '</div>' +
          '<div class="sq-params-grid">' +
          '<div class="sq-field">' +
          '<label class="sq-field-label" for="sq-cfg-interval"><span>巡检间隔</span><span class="sq-field-unit">1-60 MIN</span></label>' +
          '<input id="sq-cfg-interval" class="sq-input" type="number" min="1" max="60" step="1" value="' +
          cfg.checkIntervalMinutes +
          '" />' +
          '</div>' +
          '<div class="sq-field">' +
          '<label class="sq-field-label" for="sq-cfg-weekly-cap"><span>周目标上限</span><span class="sq-field-unit">10-100 %</span></label>' +
          '<input id="sq-cfg-weekly-cap" class="sq-input" type="number" min="10" max="100" step="1" value="' +
          cfg.weeklyCapPercent +
          '" />' +
          '</div>' +
          '<div class="sq-field">' +
          '<label class="sq-field-label" for="sq-cfg-daily-cap"><span>单日硬顶</span><span class="sq-field-unit">1-100 %</span></label>' +
          '<input id="sq-cfg-daily-cap" class="sq-input" type="number" min="1" max="100" step="1" value="' +
          cfg.dailyHardCapPercent +
          '" />' +
          '</div>' +
          '<div class="sq-field">' +
          '<label class="sq-field-label" for="sq-cfg-target-days"><span>目标消耗天数</span><span class="sq-field-unit">1-7 DAYS</span></label>' +
          '<input id="sq-cfg-target-days" class="sq-input" type="number" min="1" max="7" step="1" value="' +
          (isCustom ? cfg.customTargetDays : MODE_PRESETS[cfg.mode].targetDays) +
          '"' +
          (isCustom ? '' : ' disabled') +
          ' />' +
          '</div>' +
          '</div>' +
          '<div class="sq-weights-wrap">' +
          '<div class="sq-field-label"><span>周一至周日权重矩阵（本机系统时间，0 表示休眠日）</span><span class="sq-field-unit">' +
          (isCustom ? '支持上方曲线拖拽或直接输入' : '当前为预设模式只读预览') +
          '</span></div>' +
          '<div class="sq-weights-grid">' +
          weightTiles +
          '</div>' +
          '</div>' +
          '<div class="sq-weights-wrap">' +
          '<div class="sq-field-label"><span>按账号分组剔除管控</span><span class="sq-field-unit">点击切换免控状态</span></div>' +
          '<div class="sq-group-bar">' +
          groupChips +
          '</div>' +
          '</div>' +
          '<div class="sq-config-footer">' +
          '<span class="sq-section-desc">保存后立即触发一次全量对账，不重启插件进程。</span>' +
          '<div class="sq-hero-actions">' +
          (ov.hasPolicyOverride
            ? '<button type="button" class="sq-btn" data-action="reset-config"' +
              (uiState.busy ? ' disabled' : '') +
              '>' +
              icon('rotate-ccw') +
              '<span>恢复宿主默认</span></button>'
            : '') +
          '<button type="button" class="sq-btn sq-btn-primary" data-action="save-config"' +
          (uiState.busy ? ' disabled' : '') +
          '>' +
          icon('check-circle') +
          '<span>保存策略并巡检</span></button>' +
          '</div>' +
          '</div>' +
          '</div>'
        : '') +
      '</section>'
    );
  }

  function renderAccountCard(acc, nowMs, animIndex) {
    const meta = STATUS_META[acc.status] || { label: acc.status, cls: 'excluded', ico: 'info' };
    const badgeLabel =
      acc.status === 'boosted' && acc.slot && acc.slot.manualGrants > 0
        ? '手动加额 +' + acc.slot.manualGrants + '天'
        : meta.label;

    const busyRow = uiState.busy && uiState.pendingAccountId === acc.accountId;
    const weeklyPct = acc.weeklyWindow ? acc.weeklyWindow.usedPercent : null;

    let slotRatio = null;
    if (acc.slot && acc.weeklyWindow) {
      const denom = Math.max(0.1, acc.slot.stopThresholdPercent - acc.slot.baselineUsedPercent);
      const consumed = Math.max(0, acc.weeklyWindow.usedPercent - acc.slot.baselineUsedPercent);
      slotRatio =
        acc.slot.stopThresholdPercent <= acc.slot.baselineUsedPercent
          ? 1
          : Math.min(1, consumed / denom);
    }

    // 7-slot timeline strip
    let slotStripHtml = '';
    if (acc.slot) {
      const cur = acc.slot.slotNumber;
      const segs = [];
      for (let i = 1; i <= 7; i++) {
        let cls = 'sq-slot-seg';
        if (i < cur) cls += ' past';
        else if (i === cur) {
          cls += ' current';
          if (acc.status === 'paused_by_plugin') cls += ' paused';
          else if (acc.status === 'boosted') cls += ' boosted';
        }
        segs.push('<div class="' + cls + '" title="第 ' + i + ' / 7 个 24h 槽"></div>');
      }
      slotStripHtml = '<div class="sq-slot-strip">' + segs.join('') + '</div>';
    }

    // Telemetry block
    let telemetryHtml = '<div class="sq-acc-telemetry"><span class="sq-section-desc">暂无宿主 7 天周限快照缓存（可点击右侧按需刷新）</span></div>';
    if (acc.weeklyWindow) {
      const w = acc.weeklyWindow;
      const s = acc.slot;
      const fillPct = Math.min(100, Math.max(0, w.usedPercent));
      const pinPct = s ? Math.min(100, Math.max(0, s.stopThresholdPercent)) : null;
      const fillCls =
        acc.status === 'paused_by_plugin' || (s && w.usedPercent >= s.stopThresholdPercent)
          ? ' warn'
          : acc.status === 'boosted'
          ? ' boosted'
          : '';

      telemetryHtml =
        '<div class="sq-acc-telemetry">' +
        slotStripHtml +
        '<div class="sq-meter-row">' +
        '<span>' +
        (s
          ? '第 <strong>' +
            s.slotNumber +
            '/7</strong> 槽 · ' +
            WEEKDAYS[s.weekdayIndex] +
            ' (权重 ' +
            s.weekdayWeight +
            ')'
          : w.cycleExpired
          ? '周周期已重置，等待新快照'
          : '7 天周限进度') +
        '</span>' +
        '<span>当前 <strong>' +
        formatPct(w.usedPercent) +
        '</strong>' +
        (s ? ' / 阈值 <strong>' + formatPct(s.stopThresholdPercent) + '</strong>' : '') +
        '</span>' +
        '</div>' +
        '<div class="sq-linear-track">' +
        '<div class="sq-linear-fill' +
        fillCls +
        '" style="width:' +
        fillPct +
        '%"></div>' +
        (pinPct != null
          ? '<div class="sq-threshold-pin" style="left:' +
            pinPct +
            '%" title="当前 24h 槽暂停阈值 ' +
            formatPct(pinPct) +
            '"></div>'
          : '') +
        '</div>' +
        '<div class="sq-telemetry-foot">' +
        (s
          ? '<span>' +
            icon('gauge', 'sq-ico-sm') +
            '基线 ' +
            formatPct(s.baselineUsedPercent) +
            ' · 槽余 ' +
            formatPct(s.remainingInSlotPercent) +
            '</span>'
          : '') +
        '<span>' +
        icon('clock', 'sq-ico-sm') +
        (acc.status === 'paused_by_plugin'
          ? '预计开启 ' + formatCountdown(acc.nextResumeAtMs || (s && s.slotEndMs), nowMs)
          : '下槽 ' + formatCountdown(s ? s.slotEndMs : w.resetAtMs, nowMs)) +
        '</span>' +
        '<span>' +
        icon('calendar', 'sq-ico-sm') +
        '周重置 ' +
        formatTime(w.resetAtMs) +
        '</span>' +
        '</div>' +
        '</div>';
    }

    const canForceEnable =
      !acc.excluded &&
      acc.status !== 'disabled_by_admin' &&
      (acc.status === 'paused_by_plugin' || acc.status === 'active' || acc.status === 'boosted');

    const groupTags = (acc.groupNames || [])
      .map((name) => '<span class="sq-tag">' + escapeHtml(name) + '</span>')
      .join('');

    const delayMs = Math.min(240, animIndex * 28);

    return (
      '<article class="sq-acc-card status-' +
      acc.status +
      '" style="animation-delay:' +
      delayMs +
      'ms">' +
      renderDualGauge(weeklyPct, slotRatio, acc.status) +
      '<div class="sq-acc-identity">' +
      '<div class="sq-acc-head">' +
      '<span class="sq-acc-name" title="' +
      escapeHtml(acc.name || acc.accountId) +
      '">' +
      escapeHtml(acc.name || acc.email || acc.accountId) +
      '</span>' +
      '<span class="sq-badge ' +
      meta.cls +
      '">' +
      icon(meta.ico, 'sq-ico-sm') +
      '<span>' +
      escapeHtml(badgeLabel) +
      '</span></span>' +
      '</div>' +
      '<div class="sq-acc-email">' +
      escapeHtml(acc.email || acc.accountId) +
      '</div>' +
      (groupTags ? '<div class="sq-group-tags">' + groupTags + '</div>' : '') +
      (acc.pauseReason
        ? '<div class="sq-pause-note">' +
          icon('info', 'sq-ico-sm') +
          '<span>' +
          escapeHtml(acc.pauseReason) +
          '</span></div>'
        : '') +
      (acc.excludedByGroup && !acc.excludedByAccount
        ? '<div class="sq-pause-note" style="color:var(--sq-text-muted)">' +
          icon('layers', 'sq-ico-sm') +
          '<span>由所属分组免控</span></div>'
        : '') +
      '</div>' +
      telemetryHtml +
      '<div class="sq-acc-actions">' +
      (canForceEnable
        ? '<button type="button" class="sq-btn sq-btn-sm ' +
          (acc.status === 'paused_by_plugin' ? 'sq-btn-primary' : 'sq-btn-boost') +
          '" data-action="force-enable" data-account-id="' +
          escapeHtml(acc.accountId) +
          '"' +
          (busyRow || uiState.busy ? ' disabled' : '') +
          '>' +
          icon(acc.status === 'paused_by_plugin' ? 'play' : 'plus', 'sq-ico-sm') +
          '<span>' +
          (acc.status === 'paused_by_plugin' ? '强制开启 +1天' : '追加 +1天') +
          '</span></button>'
        : '') +
      '<button type="button" class="sq-btn sq-btn-sm" data-action="toggle-exclude-account" data-account-id="' +
      escapeHtml(acc.accountId) +
      '" data-excluded="' +
      (acc.excludedByAccount ? '1' : '0') +
      '"' +
      (busyRow || uiState.busy ? ' disabled' : '') +
      '>' +
      icon(acc.excludedByAccount ? 'shield-check' : 'shield-off', 'sq-ico-sm') +
      '<span>' +
      (acc.excludedByAccount ? '恢复纳管' : '剔除管控') +
      '</span></button>' +
      '<button type="button" class="sq-btn sq-btn-sm sq-btn-icon" title="手动刷新该账号上游额度快照" data-action="refresh-quota" data-account-id="' +
      escapeHtml(acc.accountId) +
      '"' +
      (busyRow || uiState.busy ? ' disabled' : '') +
      '>' +
      icon('refresh-cw', busyRow ? 'sq-ico-sm sq-spin' : 'sq-ico-sm') +
      '</button>' +
      '</div>' +
      '</article>'
    );
  }

  function filterAccounts(accounts) {
    const keyword = uiState.search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (uiState.statusFilter !== 'all') {
        if (uiState.statusFilter === 'active') {
          if (acc.status !== 'active' && acc.status !== 'boosted') return false;
        } else if (acc.status !== uiState.statusFilter) {
          return false;
        }
      }
      if (!keyword) return true;
      return (
        (acc.name && acc.name.toLowerCase().includes(keyword)) ||
        (acc.email && acc.email.toLowerCase().includes(keyword)) ||
        acc.accountId.toLowerCase().includes(keyword)
      );
    });
  }

  function renderFleetPanel(ov) {
    const filtered = filterAccounts(ov.accounts || []);
    const c = ov.counts || {};
    const pills = [
      { key: 'all', label: '全部', count: c.total || 0 },
      { key: 'paused_by_plugin', label: '插件已暂停', count: c.pausedByPlugin || 0 },
      { key: 'active', label: '启用中', count: c.active || 0 },
      { key: 'boosted', label: '手动加额', count: c.boosted || 0 },
      { key: 'excluded', label: '已剔除', count: c.excluded || 0 },
      { key: 'no_weekly_quota', label: '无周限', count: c.noWeeklyQuota || 0 },
    ];

    const pillsHtml = pills
      .map(
        (p) =>
          '<button type="button" class="sq-pill' +
          (uiState.statusFilter === p.key ? ' active' : '') +
          '" data-action="filter-status" data-status="' +
          p.key +
          '">' +
          p.label +
          ' ' +
          p.count +
          '</button>'
      )
      .join('');

    const cardsHtml =
      filtered.length > 0
        ? filtered
            .map((acc, idx) => renderAccountCard(acc, ov.nowMs, idx))
            .join('')
        : '<div class="sq-empty-state">' +
          '<div class="sq-empty-icon">' +
          icon('search', 'sq-ico-lg') +
          '</div>' +
          '<div>没有匹配当前筛选条件的 OpenAI 账号</div>' +
          '</div>';

    return (
      '<section class="sq-panel">' +
      '<div class="sq-fleet-toolbar">' +
      '<div class="sq-search-box">' +
      icon('search') +
      '<input id="sq-search-input" class="sq-search-input" type="search" placeholder="搜索账号名称、邮箱或 ID…" value="' +
      escapeHtml(uiState.search) +
      '" />' +
      '</div>' +
      '<div class="sq-filter-pills">' +
      pillsHtml +
      '<div class="sq-view-toggle">' +
      '<button type="button" class="sq-view-btn' +
      (uiState.viewMode === 'list' ? ' active' : '') +
      '" data-action="set-view" data-view="list" title="遥测列表视图">' +
      icon('list', 'sq-ico-sm') +
      '</button>' +
      '<button type="button" class="sq-view-btn' +
      (uiState.viewMode === 'grid' ? ' active' : '') +
      '" data-action="set-view" data-view="grid" title="沉浸卡片视图">' +
      icon('layout-grid', 'sq-ico-sm') +
      '</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="sq-fleet-list' +
      (uiState.viewMode === 'grid' ? ' grid-mode' : '') +
      '">' +
      cardsHtml +
      '</div>' +
      '</section>'
    );
  }

  function renderModal() {
    const root = document.getElementById('sq-modal-root');
    if (!root) return;
    if (!uiState.modal) {
      root.innerHTML = '';
      return;
    }
    const pausedCount =
      (uiState.overview && uiState.overview.counts && uiState.overview.counts.pausedByPlugin) || 0;
    root.innerHTML =
      '<div class="sq-modal-backdrop" data-action="close-modal">' +
      '<div class="sq-modal" role="dialog" aria-modal="true" data-stop-propagation="1">' +
      '<div class="sq-modal-head">' +
      '<div class="sq-modal-icon">' +
      icon('alert-triangle', 'sq-ico-lg') +
      '</div>' +
      '<h3 class="sq-modal-title">一键恢复全部插件暂停账号</h3>' +
      '</div>' +
      '<p class="sq-modal-desc">即将恢复 <strong>' +
      pausedCount +
      '</strong> 个由本插件暂停的 OpenAI 账号（绝不影响管理员手动禁用的账号）。停用或卸载本插件前建议先执行此操作。</p>' +
      '<label class="sq-modal-check">' +
      '<input id="sq-modal-disable-pacing" type="checkbox" checked />' +
      '<span>同时关闭“自动平滑管控”开关（防止下一分钟巡检再次自动暂停）</span>' +
      '</label>' +
      '<div class="sq-modal-actions">' +
      '<button type="button" class="sq-btn" data-action="close-modal">取消</button>' +
      '<button type="button" class="sq-btn sq-btn-danger" data-action="confirm-restore-all">' +
      icon('rotate-ccw') +
      '<span>确认全部恢复</span></button>' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  function render() {
    const root = document.getElementById('app');
    if (!root) return;

    if (uiState.loading) {
      root.innerHTML =
        '<div class="sq-skeleton-stage">' +
        '<div class="sq-skeleton-shimmer sq-sk-hero"></div>' +
        '<div class="sq-skeleton-grid">' +
        '<div class="sq-skeleton-shimmer sq-sk-card"></div>' +
        '<div class="sq-skeleton-shimmer sq-sk-card"></div>' +
        '<div class="sq-skeleton-shimmer sq-sk-card"></div>' +
        '</div>' +
        '</div>';
      return;
    }

    if (uiState.error) {
      root.innerHTML =
        '<div class="sq-error-panel">' +
        '<div class="sq-error-icon">' +
        icon('alert-triangle', 'sq-ico-lg') +
        '</div>' +
        '<div><strong>数据加载失败</strong></div>' +
        '<div class="sq-section-desc">' +
        escapeHtml(uiState.error) +
        '</div>' +
        '<button type="button" class="sq-btn sq-btn-primary" data-action="reload">' +
        icon('refresh-cw') +
        '<span>重新加载</span></button>' +
        '</div>';
      return;
    }

    const ov = uiState.overview;
    if (!ov) return;

    root.innerHTML =
      renderHero(ov) +
      renderKpiStrip(ov) +
      renderStrategyPanel(ov) +
      renderFleetPanel(ov);

    mountCurveCanvas();
  }

  /* ------------------------------------------------------------------------
     Event Delegation & Spotlight Pointer Physics
     ------------------------------------------------------------------------ */
  function bindEvents() {
    const root = document.getElementById('app');
    const modalRoot = document.getElementById('sq-modal-root');
    if (!root) return;

    // Cursor spotlight tracking across .sq-panel surfaces
    root.addEventListener('pointermove', (ev) => {
      const panel = ev.target.closest('.sq-panel');
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', ev.clientX - rect.left + 'px');
      panel.style.setProperty('--my', ev.clientY - rect.top + 'px');
    });

    root.addEventListener('click', (ev) => {
      const target = ev.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'reload') {
        loadOverview(true);
      } else if (action === 'reconcile') {
        handleReconcileNow();
      } else if (action === 'open-restore-modal') {
        uiState.modal = 'restore-all';
        renderModal();
      } else if (action === 'toggle-config') {
        uiState.configExpanded = !uiState.configExpanded;
        render();
      } else if (action === 'select-mode') {
        const mode = target.dataset.mode;
        if (uiState.draftConfig && MODE_PRESETS[mode]) {
          uiState.draftConfig.mode = mode;
          syncCurveTargets();
          render();
        }
      } else if (action === 'save-config') {
        handleSaveConfig(false);
      } else if (action === 'reset-config') {
        handleSaveConfig(true);
      } else if (action === 'filter-status') {
        uiState.statusFilter = target.dataset.status || 'all';
        render();
      } else if (action === 'set-view') {
        uiState.viewMode = target.dataset.view === 'grid' ? 'grid' : 'list';
        render();
      } else if (action === 'force-enable') {
        handleForceEnable(target.dataset.accountId);
      } else if (action === 'toggle-exclude-account') {
        const currentlyExcluded = target.dataset.excluded === '1';
        handleToggleExcludeAccount(target.dataset.accountId, !currentlyExcluded);
      } else if (action === 'toggle-group') {
        const currentlyExcluded = target.dataset.excluded === '1';
        handleToggleExcludeGroup(target.dataset.groupId, !currentlyExcluded);
      } else if (action === 'refresh-quota') {
        handleRefreshQuota(target.dataset.accountId);
      }
    });

    root.addEventListener('input', (ev) => {
      const el = ev.target;
      if (el.id === 'sq-search-input') {
        uiState.search = el.value;
        render();
        const nextInput = document.getElementById('sq-search-input');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
        }
        return;
      }
      if (!uiState.draftConfig) return;
      if (el.id === 'sq-cfg-interval') {
        uiState.draftConfig.checkIntervalMinutes = Number(el.value);
      } else if (el.id === 'sq-cfg-weekly-cap') {
        uiState.draftConfig.weeklyCapPercent = Number(el.value);
        updateWeightShareLabels();
      } else if (el.id === 'sq-cfg-daily-cap') {
        uiState.draftConfig.dailyHardCapPercent = Number(el.value);
      } else if (el.id === 'sq-cfg-target-days') {
        uiState.draftConfig.customTargetDays = Number(el.value);
      } else if (el.dataset && el.dataset.weightIdx !== undefined) {
        const idx = Number(el.dataset.weightIdx);
        if (idx >= 0 && idx < 7) {
          const val = Math.min(10, Math.max(0, Number(el.value || 0)));
          uiState.draftConfig.customWeights[idx] = val;
          syncCurveTargets();
          updateWeightShareLabels();
        }
      }
    });

    root.addEventListener('change', (ev) => {
      const el = ev.target;
      if (el.id === 'sq-cfg-enabled' && uiState.draftConfig) {
        uiState.draftConfig.enabled = el.checked;
      }
    });

    if (modalRoot) {
      modalRoot.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-stop-propagation]') && !ev.target.closest('[data-action]')) {
          return;
        }
        const actionEl = ev.target.closest('[data-action]');
        if (!actionEl) return;
        const action = actionEl.dataset.action;
        if (action === 'close-modal') {
          uiState.modal = null;
          renderModal();
        } else if (action === 'confirm-restore-all') {
          const check = document.getElementById('sq-modal-disable-pacing');
          executeRestoreAll(check ? Boolean(check.checked) : true);
        }
      });
    }

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && uiState.modal) {
        uiState.modal = null;
        renderModal();
      }
    });
  }

  initTheme();
  bindEvents();
  loadOverview(false);
})();
