(() => {
  'use strict';

  const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const MODE_PRESETS = {
    '5d': {
      title: '5 天工作日模式',
      desc: '前 5 槽平摊周限，周末权重 0.3，允许提前用完',
      weights: [1.0, 1.0, 1.0, 1.0, 1.0, 0.3, 0.3],
      targetDays: 5,
    },
    '6d': {
      title: '6 天平衡模式',
      desc: '工作日 1.0 / 周末 0.5，前 6 槽平滑、第 7 槽收尾',
      weights: [1.0, 1.0, 1.0, 1.0, 1.0, 0.5, 0.5],
      targetDays: 6,
    },
    '7d': {
      title: '7 天均衡模式',
      desc: '7 天等权均匀平摊，最大程度拉平每日曲线',
      weights: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
      targetDays: 7,
    },
    custom: {
      title: '自定义模式',
      desc: '自定义周一至周日每天权重（支持 0 表示休眠日）与目标天数',
      weights: null,
      targetDays: null,
    },
  };

  const STATUS_META = {
    paused_by_plugin: { label: '插件已暂停', cls: 'paused_by_plugin' },
    boosted: { label: '手动加额中', cls: 'boosted' },
    active: { label: '运行中', cls: 'active' },
    excluded: { label: '已剔除免控', cls: 'excluded' },
    disabled_by_admin: { label: '非插件停用', cls: 'disabled_by_admin' },
    no_weekly_quota: { label: '无周限快照', cls: 'no_weekly_quota' },
  };

  const uiState = {
    overview: null,
    draftConfig: null,
    loading: true,
    busy: false,
    error: null,
    search: '',
    statusFilter: 'all',
    configExpanded: true,
    pendingAccountId: null,
  };

  let toastTimer = null;

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  }

  function initTheme() {
    const host = window.codexProxyPlugin;
    applyTheme(host && host.theme ? host.theme : 'light');
    window.addEventListener('codex-proxy-themechange', (ev) => {
      const next = (ev && ev.detail && ev.detail.theme) || (window.codexProxyPlugin && window.codexProxyPlugin.theme);
      if (next) applyTheme(next);
    });
  }

  function showToast(message, isError) {
    const el = document.getElementById('sq-toast');
    if (!el) return;
    el.textContent = message;
    el.className = 'sq-toast show' + (isError ? ' error' : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.className = 'sq-toast';
    }, 3200);
  }

  async function apiRequest(method, path, body) {
    const host = window.codexProxyPlugin;
    if (!host || typeof host.request !== 'function') {
      throw new Error('未检测到 codex-proxy-rs 页面宿主桥（window.codexProxyPlugin）');
    }
    const payload = {
      method,
      path,
    };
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

  function cloneConfig(cfg) {
    return {
      enabled: Boolean(cfg.enabled),
      mode: cfg.mode || '6d',
      checkIntervalMinutes: Number(cfg.checkIntervalMinutes || 1),
      weeklyCapPercent: Number(cfg.weeklyCapPercent || 95),
      dailyHardCapPercent: Number(cfg.dailyHardCapPercent || 25),
      customTargetDays: Number(cfg.customTargetDays || 7),
      customWeights: Array.isArray(cfg.customWeights) && cfg.customWeights.length === 7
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
    if (!ms) return '—';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '—';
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
    if (!targetMs) return '—';
    const diff = targetMs - nowMs;
    if (diff <= 0) return '即将触发';
    const mins = Math.floor(diff / 60000);
    const days = Math.floor(mins / 1440);
    const hours = Math.floor((mins % 1440) / 60);
    const remMins = mins % 60;
    if (days > 0) return days + '天 ' + hours + '小时';
    if (hours > 0) return hours + '小时 ' + remMins + '分';
    return remMins + '分钟';
  }

  function formatPct(val) {
    if (val == null || Number.isNaN(Number(val))) return '—';
    return Number(val).toFixed(1) + '%';
  }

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
          ' 个'
      );
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), true);
    } finally {
      uiState.busy = false;
      render();
    }
  }

  async function handleSaveConfig(resetToDefault) {
    if (uiState.busy) return;
    uiState.busy = true;
    render();
    try {
      const body = resetToDefault
        ? { resetToDefault: true, reconcileNow: true }
        : { config: uiState.draftConfig, reconcileNow: true };
      await apiRequest('POST', 'api/config', body);
      showToast(resetToDefault ? '已恢复宿主默认设置并执行巡检' : '平滑策略已保存并立即巡检');
      await loadOverview(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), true);
    } finally {
      uiState.busy = false;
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
        res.stopThresholdPercent != null ? '，新阈值 ' + formatPct(res.stopThresholdPercent) : '';
      showToast('已强制开启并追加 +1 天平滑额度（累计 +' + res.manualGrants + ' 天' + thresholdText + '）');
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), true);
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
      showToast(excluded ? '已将该账号剔除插件管控（如已暂停则同步恢复）' : '已重新纳入插件管控');
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), true);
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
      showToast(excluded ? '已将该分组剔除插件管控' : '已恢复该分组纳入管控');
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), true);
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
      showToast('已手动刷新该账号上游额度快照');
      await loadOverview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), true);
    } finally {
      uiState.busy = false;
      uiState.pendingAccountId = null;
      render();
    }
  }

  async function handleRestoreAll() {
    if (uiState.busy) return;
    const confirmed = window.confirm(
      '将把所有由本插件暂停的账号恢复启用，并同时关闭“自动平滑管控”开关（避免下一分钟巡检再次自动暂停）。确认执行？'
    );
    if (!confirmed) return;
    uiState.busy = true;
    render();
    try {
      const res = await apiRequest('POST', 'api/accounts/restore-all', { disablePacing: true });
      showToast('已恢复 ' + (res.restoredCount || 0) + ' 个插件暂停账号，并关闭自动管控开关');
      await loadOverview(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), true);
    } finally {
      uiState.busy = false;
      render();
    }
  }

  function getDisplayedWeights(cfg) {
    const preset = MODE_PRESETS[cfg.mode];
    if (preset && preset.weights) return preset.weights;
    return cfg.customWeights;
  }

  function filterAccounts(accounts) {
    const keyword = uiState.search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (uiState.statusFilter !== 'all' && acc.status !== uiState.statusFilter) {
        return false;
      }
      if (!keyword) return true;
      return (
        (acc.name && acc.name.toLowerCase().includes(keyword)) ||
        (acc.email && acc.email.toLowerCase().includes(keyword)) ||
        acc.accountId.toLowerCase().includes(keyword)
      );
    });
  }

  function renderConfigCard(ov) {
    const cfg = uiState.draftConfig;
    const isCustom = cfg.mode === 'custom';
    const weights = getDisplayedWeights(cfg);

    const modeCardsHtml = Object.keys(MODE_PRESETS)
      .map((modeKey) => {
        const meta = MODE_PRESETS[modeKey];
        const activeCls = cfg.mode === modeKey ? ' active' : '';
        return (
          '<div class="sq-mode-card' +
          activeCls +
          '" data-action="select-mode" data-mode="' +
          modeKey +
          '">' +
          '<div class="sq-mode-name">' +
          escapeHtml(meta.title) +
          '</div>' +
          '<div class="sq-mode-desc">' +
          escapeHtml(meta.desc) +
          '</div>' +
          '</div>'
        );
      })
      .join('');

    const weightsHtml = WEEKDAYS.map((label, idx) => {
      const val = Number(weights[idx] || 0);
      return (
        '<div class="sq-weight-cell">' +
        '<span>' +
        label +
        '</span>' +
        '<input class="sq-input" type="number" step="0.1" min="0" max="10" data-weight-idx="' +
        idx +
        '" value="' +
        val +
        '"' +
        (isCustom ? '' : ' disabled') +
        ' />' +
        '</div>'
      );
    }).join('');

    const groupsHtml =
      ov.groups && ov.groups.length > 0
        ? ov.groups
            .map((g) => {
              const cls = g.excluded ? 'sq-chip excluded' : 'sq-chip';
              return (
                '<button type="button" class="' +
                cls +
                '" data-action="toggle-group" data-group-id="' +
                escapeHtml(g.id) +
                '" data-excluded="' +
                (g.excluded ? '1' : '0') +
                '">' +
                '<span>' +
                escapeHtml(g.name) +
                ' (' +
                g.accountCount +
                ')</span>' +
                '<strong>' +
                (g.excluded ? '已免控' : '管控中') +
                '</strong>' +
                '</button>'
              );
            })
            .join('')
        : '<span class="sq-acc-sub">当前暂无 OpenAI 账号分组</span>';

    return (
      '<section class="sq-card">' +
      '<div class="sq-card-header">' +
      '<h2 class="sq-card-title">平滑策略与免控设置' +
      (ov.hasPolicyOverride ? ' <span class="sq-tag">已自定义覆盖</span>' : '') +
      '</h2>' +
      '<div class="sq-btn-group">' +
      '<button type="button" class="sq-btn sq-btn-sm" data-action="toggle-config">' +
      (uiState.configExpanded ? '收起配置' : '展开配置') +
      '</button>' +
      '</div>' +
      '</div>' +
      (uiState.configExpanded
        ? '<div class="sq-card-body">' +
          '<div>' +
          '<label class="sq-switch">' +
          '<input id="sq-cfg-enabled" type="checkbox"' +
          (cfg.enabled ? ' checked' : '') +
          ' />' +
          '<span>启用自动平滑管控（关闭后不再自动暂停账号）</span>' +
          '</label>' +
          '</div>' +
          '<div class="sq-mode-grid">' +
          modeCardsHtml +
          '</div>' +
          '<div class="sq-form-grid">' +
          '<div class="sq-field">' +
          '<label for="sq-cfg-interval">巡检间隔（分钟，1-60）</label>' +
          '<input id="sq-cfg-interval" class="sq-input" type="number" min="1" max="60" step="1" value="' +
          cfg.checkIntervalMinutes +
          '" />' +
          '</div>' +
          '<div class="sq-field">' +
          '<label for="sq-cfg-weekly-cap">周目标上限（%，10-100）</label>' +
          '<input id="sq-cfg-weekly-cap" class="sq-input" type="number" min="10" max="100" step="1" value="' +
          cfg.weeklyCapPercent +
          '" />' +
          '</div>' +
          '<div class="sq-field">' +
          '<label for="sq-cfg-daily-cap">单日硬顶（%，1-100）</label>' +
          '<input id="sq-cfg-daily-cap" class="sq-input" type="number" min="1" max="100" step="1" value="' +
          cfg.dailyHardCapPercent +
          '" />' +
          '</div>' +
          '<div class="sq-field">' +
          '<label for="sq-cfg-target-days">目标消耗天数（1-7）</label>' +
          '<input id="sq-cfg-target-days" class="sq-input" type="number" min="1" max="7" step="1" value="' +
          (isCustom ? cfg.customTargetDays : MODE_PRESETS[cfg.mode].targetDays) +
          '"' +
          (isCustom ? '' : ' disabled') +
          ' />' +
          '</div>' +
          '</div>' +
          '<div>' +
          '<div class="sq-acc-sub" style="margin-bottom:6px">周一至周日权重（按本机系统时间匹配每个 24h 槽；仅自定义模式可编辑，0 表示当日休眠）</div>' +
          '<div class="sq-weights-grid">' +
          weightsHtml +
          '</div>' +
          '</div>' +
          '<div>' +
          '<div class="sq-acc-sub" style="margin-bottom:6px">按账号分组剔除管控（点击切换；剔除后该分组内已暂停账号将自动恢复）</div>' +
          '<div class="sq-chip-list">' +
          groupsHtml +
          '</div>' +
          '</div>' +
          '<div class="sq-btn-group">' +
          '<button type="button" class="sq-btn sq-btn-primary" data-action="save-config"' +
          (uiState.busy ? ' disabled' : '') +
          '>保存策略并立即巡检</button>' +
          (ov.hasPolicyOverride
            ? '<button type="button" class="sq-btn" data-action="reset-config"' +
              (uiState.busy ? ' disabled' : '') +
              '>恢复宿主默认设置</button>'
            : '') +
          '</div>' +
          '</div>'
        : '') +
      '</section>'
    );
  }

  function renderAccountRow(acc, nowMs) {
    const meta = STATUS_META[acc.status] || { label: acc.status, cls: 'excluded' };
    const badgeText =
      acc.status === 'boosted' && acc.slot && acc.slot.manualGrants > 0
        ? '手动加额 +' + acc.slot.manualGrants + '天'
        : meta.label;

    const busyRow = uiState.busy && uiState.pendingAccountId === acc.accountId;

    let weeklyCell = '<span class="sq-acc-sub">暂无 7 天周限缓存</span>';
    if (acc.weeklyWindow) {
      const w = acc.weeklyWindow;
      const fillCls = w.usedPercent >= 90 ? ' danger' : w.usedPercent >= 70 ? ' warn' : '';
      weeklyCell =
        '<div class="sq-progress-block">' +
        '<div class="sq-progress-meta">' +
        '<span><strong>' +
        formatPct(w.usedPercent) +
        '</strong> / 100%</span>' +
        '<span>' +
        (w.cycleExpired ? '周周期已重置' : '重置: ' + formatCountdown(w.resetAtMs, nowMs)) +
        '</span>' +
        '</div>' +
        '<div class="sq-bar">' +
        '<div class="sq-bar-fill' +
        fillCls +
        '" style="width:' +
        Math.min(100, Math.max(0, w.usedPercent)) +
        '%"></div>' +
        '</div>' +
        '<div class="sq-acc-sub">重置时刻: ' +
        formatTime(w.resetAtMs) +
        ' · 观测: ' +
        formatTime(w.observedAtMs) +
        '</div>' +
        '</div>';
    }

    let slotCell = '<span class="sq-acc-sub">—</span>';
    if (acc.slot && acc.weeklyWindow) {
      const s = acc.slot;
      const usedInCycle = acc.weeklyWindow.usedPercent;
      const ratio =
        s.stopThresholdPercent > 0
          ? Math.min(100, Math.max(0, (usedInCycle / s.stopThresholdPercent) * 100))
          : 100;
      const fillCls =
        usedInCycle >= s.stopThresholdPercent
          ? ' warn'
          : s.manualGrants > 0
          ? ''
          : ' success';
      slotCell =
        '<div class="sq-progress-block">' +
        '<div class="sq-progress-meta">' +
        '<span>第 ' +
        s.slotNumber +
        '/7 槽 · ' +
        WEEKDAYS[s.weekdayIndex] +
        ' (权重 ' +
        s.weekdayWeight +
        ')</span>' +
        '<span>阈值 <strong>' +
        formatPct(s.stopThresholdPercent) +
        '</strong></span>' +
        '</div>' +
        '<div class="sq-bar">' +
        '<div class="sq-bar-fill' +
        fillCls +
        '" style="width:' +
        ratio +
        '%"></div>' +
        '</div>' +
        '<div class="sq-acc-sub">基线 ' +
        formatPct(s.baselineUsedPercent) +
        ' · 基础 +' +
        formatPct(s.baseAllowancePercent) +
        (s.manualGrants > 0 ? ' · 已追加 +' + s.manualGrants + '天' : '') +
        ' · 槽余 ' +
        formatPct(s.remainingInSlotPercent) +
        '</div>' +
        '<div class="sq-acc-sub">下槽切换: ' +
        formatTime(acc.nextResumeAtMs || s.slotEndMs) +
        ' (' +
        formatCountdown(acc.nextResumeAtMs || s.slotEndMs, nowMs) +
        ')</div>' +
        '</div>';
    }

    const canForceEnable =
      !acc.excluded &&
      acc.status !== 'disabled_by_admin' &&
      (acc.status === 'paused_by_plugin' || acc.status === 'active' || acc.status === 'boosted');

    const groupTags = (acc.groupNames || [])
      .map((name) => '<span class="sq-tag">' + escapeHtml(name) + '</span>')
      .join('');

    return (
      '<tr>' +
      '<td>' +
      '<div class="sq-acc-name">' +
      escapeHtml(acc.name || acc.email || acc.accountId) +
      '</div>' +
      '<div class="sq-acc-sub">' +
      escapeHtml(acc.email || acc.accountId) +
      '</div>' +
      (groupTags ? '<div class="sq-tags">' + groupTags + '</div>' : '') +
      '</td>' +
      '<td>' +
      '<span class="sq-badge ' +
      meta.cls +
      '">' +
      escapeHtml(badgeText) +
      '</span>' +
      (acc.pauseReason ? '<div class="sq-reason">' + escapeHtml(acc.pauseReason) + '</div>' : '') +
      (acc.excludedByGroup && !acc.excludedByAccount
        ? '<div class="sq-reason">由所属分组免控</div>'
        : '') +
      '</td>' +
      '<td>' +
      weeklyCell +
      '</td>' +
      '<td>' +
      slotCell +
      '</td>' +
      '<td>' +
      '<div class="sq-actions">' +
      (canForceEnable
        ? '<button type="button" class="sq-btn sq-btn-sm ' +
          (acc.status === 'paused_by_plugin' ? 'sq-btn-primary' : 'sq-btn-warn') +
          '" data-action="force-enable" data-account-id="' +
          escapeHtml(acc.accountId) +
          '"' +
          (busyRow || uiState.busy ? ' disabled' : '') +
          '>' +
          (acc.status === 'paused_by_plugin' ? '强制开启 (+1天)' : '追加 +1天') +
          '</button>'
        : '') +
      '<button type="button" class="sq-btn sq-btn-sm" data-action="toggle-exclude-account" data-account-id="' +
      escapeHtml(acc.accountId) +
      '" data-excluded="' +
      (acc.excludedByAccount ? '1' : '0') +
      '"' +
      (busyRow || uiState.busy ? ' disabled' : '') +
      '>' +
      (acc.excludedByAccount ? '恢复纳管' : '剔除管控') +
      '</button>' +
      '<button type="button" class="sq-btn sq-btn-sm" data-action="refresh-quota" data-account-id="' +
      escapeHtml(acc.accountId) +
      '"' +
      (busyRow || uiState.busy ? ' disabled' : '') +
      '>刷新额度</button>' +
      '</div>' +
      '</td>' +
      '</tr>'
    );
  }

  function render() {
    const root = document.getElementById('app');
    if (!root) return;

    if (uiState.loading) {
      root.innerHTML = '<div class="sq-loading">正在加载平滑周限状态…</div>';
      return;
    }

    if (uiState.error) {
      root.innerHTML =
        '<div class="sq-error-box">' +
        '<div>' +
        escapeHtml(uiState.error) +
        '</div>' +
        '<div style="margin-top:10px"><button type="button" class="sq-btn" data-action="reload">重试加载</button></div>' +
        '</div>';
      return;
    }

    const ov = uiState.overview;
    if (!ov) return;

    const filtered = filterAccounts(ov.accounts || []);
    const c = ov.counts || {};
    const tabs = [
      { key: 'all', label: '全部 (' + (c.total || 0) + ')' },
      { key: 'paused_by_plugin', label: '插件已暂停 (' + (c.pausedByPlugin || 0) + ')' },
      { key: 'active', label: '运行中 (' + ((c.active || 0) - (c.boosted || 0)) + ')' },
      { key: 'boosted', label: '手动加额 (' + (c.boosted || 0) + ')' },
      { key: 'excluded', label: '已剔除 (' + (c.excluded || 0) + ')' },
      { key: 'no_weekly_quota', label: '无周限 (' + (c.noWeeklyQuota || 0) + ')' },
    ];

    const tabsHtml = tabs
      .map(
        (t) =>
          '<button type="button" class="sq-tab' +
          (uiState.statusFilter === t.key ? ' active' : '') +
          '" data-action="filter-status" data-status="' +
          t.key +
          '">' +
          escapeHtml(t.label) +
          '</button>'
      )
      .join('');

    const rowsHtml =
      filtered.length > 0
        ? filtered.map((acc) => renderAccountRow(acc, ov.nowMs)).join('')
        : '<tr><td colspan="5" class="sq-empty">没有匹配条件的 OpenAI 账号</td></tr>';

    root.innerHTML =
      '<section class="sq-kpi-row">' +
      '<div class="sq-kpi"><div class="sq-kpi-label">OpenAI 总账号</div><div class="sq-kpi-value">' +
      (c.total || 0) +
      '</div></div>' +
      '<div class="sq-kpi"><div class="sq-kpi-label">正常启用中</div><div class="sq-kpi-value success">' +
      (c.active || 0) +
      '</div></div>' +
      '<div class="sq-kpi"><div class="sq-kpi-label">插件已暂停</div><div class="sq-kpi-value warn">' +
      (c.pausedByPlugin || 0) +
      '</div></div>' +
      '<div class="sq-kpi"><div class="sq-kpi-label">手动加额 (+1天)</div><div class="sq-kpi-value purple">' +
      (c.boosted || 0) +
      '</div></div>' +
      '<div class="sq-kpi"><div class="sq-kpi-label">已剔除免控</div><div class="sq-kpi-value muted">' +
      (c.excluded || 0) +
      '</div></div>' +
      '</section>' +
      '<section class="sq-toolbar">' +
      '<div class="sq-toolbar-meta">' +
      '<span>当前模式：<strong>' +
      escapeHtml((MODE_PRESETS[ov.config.mode] && MODE_PRESETS[ov.config.mode].title) || ov.config.mode) +
      '</strong></span>' +
      '<span>自动管控：<strong>' +
      (ov.config.enabled ? '已开启' : '已关闭') +
      '</strong></span>' +
      '<span>上次巡检：' +
      formatTime(ov.lastReconcileAtMs) +
      '</span>' +
      '</div>' +
      '<div class="sq-btn-group">' +
      '<button type="button" class="sq-btn sq-btn-primary" data-action="reconcile"' +
      (uiState.busy ? ' disabled' : '') +
      '>立即巡检</button>' +
      '<button type="button" class="sq-btn" data-action="reload"' +
      (uiState.busy ? ' disabled' : '') +
      '>刷新视图</button>' +
      '<button type="button" class="sq-btn sq-btn-danger" data-action="restore-all"' +
      (uiState.busy || !(c.pausedByPlugin > 0) ? ' disabled' : '') +
      '>一键恢复全部暂停号 (' +
      (c.pausedByPlugin || 0) +
      ')</button>' +
      '</div>' +
      '</section>' +
      renderConfigCard(ov) +
      '<section class="sq-card">' +
      '<div class="sq-card-header">' +
      '<h2 class="sq-card-title">OpenAI 账号平滑进度</h2>' +
      '<div class="sq-filter-row">' +
      '<input id="sq-search-input" class="sq-input sq-search" type="search" placeholder="搜索账号名、邮箱或 ID…" value="' +
      escapeHtml(uiState.search) +
      '" />' +
      tabsHtml +
      '</div>' +
      '</div>' +
      '<div class="sq-table-wrap">' +
      '<table class="sq-table">' +
      '<thead><tr>' +
      '<th>账号</th>' +
      '<th>状态</th>' +
      '<th>7 天周限进度</th>' +
      '<th>当前 24h 槽配额</th>' +
      '<th>操作</th>' +
      '</tr></thead>' +
      '<tbody>' +
      rowsHtml +
      '</tbody>' +
      '</table>' +
      '</div>' +
      '</section>';
  }

  function bindEvents() {
    const root = document.getElementById('app');
    if (!root) return;

    root.addEventListener('click', (ev) => {
      const target = ev.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'reload') {
        loadOverview(true);
      } else if (action === 'reconcile') {
        handleReconcileNow();
      } else if (action === 'restore-all') {
        handleRestoreAll();
      } else if (action === 'toggle-config') {
        uiState.configExpanded = !uiState.configExpanded;
        render();
      } else if (action === 'select-mode') {
        const mode = target.dataset.mode;
        if (uiState.draftConfig && MODE_PRESETS[mode]) {
          uiState.draftConfig.mode = mode;
          render();
        }
      } else if (action === 'save-config') {
        handleSaveConfig(false);
      } else if (action === 'reset-config') {
        handleSaveConfig(true);
      } else if (action === 'filter-status') {
        uiState.statusFilter = target.dataset.status || 'all';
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
      } else if (el.id === 'sq-cfg-daily-cap') {
        uiState.draftConfig.dailyHardCapPercent = Number(el.value);
      } else if (el.id === 'sq-cfg-target-days') {
        uiState.draftConfig.customTargetDays = Number(el.value);
      } else if (el.dataset && el.dataset.weightIdx !== undefined) {
        const idx = Number(el.dataset.weightIdx);
        if (idx >= 0 && idx < 7) {
          uiState.draftConfig.customWeights[idx] = Number(el.value);
        }
      }
    });

    root.addEventListener('change', (ev) => {
      const el = ev.target;
      if (el.id === 'sq-cfg-enabled' && uiState.draftConfig) {
        uiState.draftConfig.enabled = el.checked;
      }
    });
  }

  initTheme();
  bindEvents();
  loadOverview(false);
})();
