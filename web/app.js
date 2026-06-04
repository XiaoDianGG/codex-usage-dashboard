"use strict";

const ids = [
  "appShell",
  "topGrid",
  "dualRing",
  "primaryPercent",
  "secondaryPercent",
  "primaryTime",
  "secondaryTime",
  "primaryRisk",
  "secondaryRisk",
  "primaryRingHit",
  "secondaryRingHit",
  "ringTooltip",
  "ringTooltipTitle",
  "ringTooltipUsage",
  "ringTooltipRemaining",
  "ringTooltipReset",
  "limitPanel",
  "quotaSource",
  "quotaUpdated",
  "planTypeValue",
  "planTypeMeta",
  "creditsValue",
  "creditsMeta",
  "spendControlValue",
  "spendControlMeta",
  "rateLimitStateValue",
  "rateLimitStateMeta",
  "accountContextValue",
  "accountContextMeta",
  "additionalLimitCard",
  "additionalLimitsValue",
  "additionalLimitsMeta",
  "additionalLimitsList",
  "tokenPanel",
  "tokenSource",
  "sampleCount",
  "todayTotal",
  "todayExact",
  "weekTotal",
  "weekExact",
  "monthTotal",
  "monthExact",
  "allTimeTotal",
  "allTimeExact",
  "monthlyLimitCard",
  "monthlyLimitTotal",
  "monthlyLimitExact",
  "monthlyLimitMeta",
  "tokenCoverageValue",
  "tokenCoverageExact",
  "tokenCoverageMeta",
  "dialogTotal",
  "cachedTotal",
  "breakdownExact",
  "distributionPanel",
  "monthMirror",
  "donutTotal",
  "donutChart",
  "categoryTable",
  "distributionSource",
  "cachePanel",
  "cacheSource",
  "cacheMirror",
  "cacheWeekRate",
  "cacheWeekMeta",
  "cacheMonthRate",
  "cacheMonthMeta",
  "cacheSavedTotal",
  "cacheSavedMeta",
  "cacheCompositionBar",
  "cacheFreshSegment",
  "cacheCachedSegment",
  "cacheOutputSegment",
  "cacheFreshValue",
  "cacheCachedValue",
  "cacheOutputValue",
  "cacheDeltaValue",
  "cacheDeltaMeta",
  "cacheModelRanks",
  "cacheProjectRanks",
  "modelPanel",
  "modelSource",
  "modelMirror",
  "modelTable",
  "projectPanel",
  "projectSource",
  "projectMirror",
  "projectTable",
  "toolPanel",
  "toolSource",
  "toolMirror",
  "toolTotalCalls",
  "toolTotalMeta",
  "toolSessionCount",
  "toolSessionMeta",
  "toolTopName",
  "toolTopMeta",
  "toolTable",
  "toolRecentValue",
  "toolRecentMeta",
  "toolPeakValue",
  "toolPeakMeta",
  "toolTrendRows",
  "reconciliationPanel",
  "reconciliationSource",
  "reconciliationMirror",
  "archivePanel",
  "archiveSource",
  "archiveMirror",
  "archiveCountValue",
  "archiveCountMeta",
  "archiveOldestValue",
  "archiveOldestMeta",
  "archiveSizeValue",
  "archiveSizeMeta",
  "archiveOfficialValue",
  "archiveOfficialMeta",
  "archiveHealthValue",
  "archiveHealthMeta",
  "archivePruneButton",
  "archiveVacuumButton",
  "archiveResetButton",
  "archivePruneMeta",
  "coveragePanel",
  "coverageSource",
  "coverageMirror",
  "coverageAverageValue",
  "coverageAverageMeta",
  "coverageBestValue",
  "coverageBestMeta",
  "coverageWorstValue",
  "coverageWorstMeta",
  "coverageAlerts",
  "coverageTable",
  "volatilityPanel",
  "volatilitySource",
  "volatilityMirror",
  "volatilityAverageValue",
  "volatilityAverageMeta",
  "volatilityPeakValue",
  "volatilityPeakMeta",
  "volatilityQuietValue",
  "volatilityQuietMeta",
  "volatilityAlerts",
  "sessionStatsPanel",
  "sessionStatsSource",
  "sessionStatsMirror",
  "sessionStatsCountValue",
  "sessionStatsCountMeta",
  "sessionStatsAverageValue",
  "sessionStatsAverageMeta",
  "sessionStatsMedianValue",
  "sessionStatsMedianMeta",
  "sessionStatsLongestValue",
  "sessionStatsLongestMeta",
  "sessionStatsAlerts",
  "activityPanel",
  "activitySource",
  "activityMirror",
  "activityPeakHourValue",
  "activityPeakHourMeta",
  "activityPeakWeekdayValue",
  "activityPeakWeekdayMeta",
  "activityNightShareValue",
  "activityNightShareMeta",
  "activityHourMeta",
  "activityWeekdayMeta",
  "activityHours",
  "activityWeekdays",
  "officialAllTimeValue",
  "officialAllTimeMeta",
  "localAllTimeValue",
  "localAllTimeMeta",
  "deltaAllTimeValue",
  "deltaAllTimeMeta",
  "coverageRatioValue",
  "coverageRatioMeta",
  "heatmapPanel",
  "heatmapSource",
  "heatmapMirror",
  "heatmapActiveDays",
  "heatmapActiveMeta",
  "heatmapPeakDay",
  "heatmapPeakMeta",
  "heatmapRange",
  "heatmapRangeMeta",
  "heatmapGrid",
  "trendPanel",
  "trendSource",
  "trendScopeLabel",
  "trendScopeReset",
  "trendChartWrap",
  "trendChart",
  "chartTooltip",
  "chartTooltipTitle",
  "chartTooltipTotal",
  "chartTooltipInput",
  "chartTooltipOutput",
  "chartTooltipCached",
  "trendGranularityDay",
  "trendGranularityWeek",
  "trendGranularityMonth",
  "trendGranularityYear",
  "sessionsPanel",
  "sessionList",
  "lastUpdated",
  "refreshCountdown",
  "quotaModeSwitch",
  "quotaModeGeneral",
  "quotaModeSpark",
  "exportButton",
  "exportMenu",
  "exportCurrentButton",
  "exportCurrentViewButton",
  "exportModelsButton",
  "exportProjectsButton",
  "exportHistoryButton",
  "exportHistoryRangeButton",
  "exportArchiveSummaryButton",
  "exportHistoryJsonButton",
  "exportHistoryRangeJsonButton",
  "refreshButton",
  "settingsButton",
  "settingsModal",
  "settingsCloseButton",
  "dismissSettingsButton",
  "refreshMinutesInput",
  "officialProfileEnabledInput",
  "snapshotRetentionDaysInput",
  "saveSettingsButton",
  "initializeButton",
  "settingsStatus",
  "initializeHint"
];

const el = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));
const animatedNodes = new WeakMap();
const scheduledTimers = [];
let pollTimer = null;
let countdownTimer = null;
let currentPollMinutes = 1;
let nextRefreshAt = 0;
let latestPayload = null;
let activeRefreshPromise = null;
let pendingRefreshRequested = false;
let pendingRefreshForceCollect = false;
let requiresInitialization = false;
let ringTooltipModel = null;
let ringTooltipBound = false;
let exportMenuOpen = false;
let toolScopeId = null;
let activitySelectedDateKey = null;
let quotaMode = "general";
let trendState = {
  granularity: "day",
  scopeType: "all",
  scopeId: null
};

function formatInteger(value) {
  return Math.round(Number(value) || 0).toLocaleString("en-US");
}

function trimNumber(value) {
  const num = Number(value) || 0;
  if (num >= 10) {
    return num.toFixed(1).replace(/\.0$/, "");
  }
  return num.toFixed(2).replace(/0$/, "").replace(/\.0$/, "");
}

function formatToken(value) {
  const num = Math.max(0, Number(value) || 0);
  if (num >= 100000000) {
    return `${trimNumber(num / 100000000)}亿`;
  }
  if (num >= 10000) {
    return `${trimNumber(num / 10000)}万`;
  }
  return formatInteger(num);
}

function formatBytes(value) {
  const num = Math.max(0, Number(value) || 0);
  if (num >= 1024 * 1024 * 1024) {
    return `${trimNumber(num / (1024 * 1024 * 1024))} GB`;
  }
  if (num >= 1024 * 1024) {
    return `${trimNumber(num / (1024 * 1024))} MB`;
  }
  if (num >= 1024) {
    return `${trimNumber(num / 1024)} KB`;
  }
  return `${formatInteger(num)} B`;
}

function formatAgeMs(value) {
  if (!Number.isFinite(Number(value))) {
    return "--";
  }
  const ms = Math.max(0, Number(value) || 0);
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) {
    return `${minutes} 分钟前`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} 小时前`;
  }
  const days = Math.floor(hours / 24);
  return `${days} 天前`;
}

function truncateLabel(value, limit = 24) {
  const text = String(value || "").trim();
  if (!text) {
    return "--";
  }
  return text.length > limit ? `${text.slice(0, Math.max(1, limit - 1))}…` : text;
}

function percent(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "--";
  }
  return `${Math.round(Number(value))}%`;
}

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days > 0) {
    return `${days}天${hours}小时`;
  }
  if (hours > 0) {
    return `${hours}小时${minutes}分钟`;
  }
  return `${minutes}分钟`;
}

function exactDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days > 0) {
    return `${days}天${hours}小时后重置`;
  }
  if (hours > 0) {
    return `${hours}小时${minutes}分钟后重置`;
  }
  return `${minutes}分钟后重置`;
}

function plainDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days > 0) {
    return `${days}天${hours}小时`;
  }
  if (hours > 0) {
    return `${hours}小时${minutes}分钟`;
  }
  return `${minutes}分钟`;
}

function sourceLabel(source) {
  switch (source) {
    case "official":
      return "官方";
    case "official_personal_settings":
      return "官方个人设置";
    case "official_vs_local":
      return "官方 / 本地";
    case "scope_share":
      return "本地范围";
    case "local_fallback":
      return "本地兜底";
    case "local_breakdown":
      return "本地拆分";
    case "archived_official":
      return "官方归档";
    case "unavailable":
      return "不可用";
    case "disabled":
      return "已关闭";
    default:
      return source || "--";
  }
}

function syncScopedRowState() {
  document.querySelectorAll(".model-row[data-scope-id]").forEach((node) => {
    const active = trendState.scopeType === "model" && trendState.scopeId === node.dataset.scopeId;
    node.classList.toggle("is-active", active);
    node.setAttribute("aria-pressed", active ? "true" : "false");
  });
  document.querySelectorAll(".project-row[data-scope-id]").forEach((node) => {
    const active = trendState.scopeType === "project" && trendState.scopeId === node.dataset.scopeId;
    node.classList.toggle("is-active", active);
    node.setAttribute("aria-pressed", active ? "true" : "false");
  });
  document.querySelectorAll(".tool-row[data-tool-id]").forEach((node) => {
    const active = toolScopeId && toolScopeId === node.dataset.toolId;
    node.classList.toggle("is-active", active);
    node.setAttribute("aria-pressed", active ? "true" : "false");
  });
  const hasScope = trendState.scopeType !== "all" && Boolean(trendState.scopeId);
  el.trendScopeReset.hidden = !hasScope;
}

function trendScopeEntry(data) {
  const merged = data && data.merged ? data.merged : {};
  const scopes = merged.trendScopes || {};
  if (trendState.scopeType === "model") {
    return scopes.models && trendState.scopeId ? scopes.models[trendState.scopeId] || null : null;
  }
  if (trendState.scopeType === "project") {
    return scopes.projects && trendState.scopeId ? scopes.projects[trendState.scopeId] || null : null;
  }
  return null;
}

function toolScopeEntry(data) {
  const merged = data && data.merged ? data.merged : {};
  const toolUsage = merged.toolUsage || {};
  const scopes = toolUsage.scopes || {};
  return toolScopeId ? scopes[toolScopeId] || null : null;
}

function currentTrendScopeLabel(data) {
  const entry = trendScopeEntry(data);
  if (!entry) {
    return "总览趋势 · 点击模型或项目查看";
  }
  return `${trendScopeTypeLabel(trendState.scopeType)} · ${entry.label || trendState.scopeId}`;
}

function monthlyUnavailableCopy(monthly, data) {
  const reason = monthly && monthly.reason ? String(monthly.reason) : "";
  const accounts = data && data.official && data.official.accounts ? data.official.accounts : null;
  const rows = accounts && Array.isArray(accounts.accounts) ? accounts.accounts : [];
  const defaultRow = rows.find((row) => row && row.isDefault) || rows[0] || null;
  const entitlement = defaultRow && defaultRow.entitlement ? defaultRow.entitlement : null;
  const renewsAt = entitlement && entitlement.renews_at ? new Date(entitlement.renews_at) : null;
  const defaultAccountMeta = defaultRow
    ? [
        defaultRow.structure || "--",
        defaultRow.planType || "--",
        defaultRow.accountUserRole || "--",
        entitlement && entitlement.billing_currency ? String(entitlement.billing_currency) : null,
        renewsAt && Number.isFinite(renewsAt.getTime()) ? `续费 ${String(renewsAt.getMonth() + 1).padStart(2, "0")}/${String(renewsAt.getDate()).padStart(2, "0")}` : null
      ].filter(Boolean).join(" · ")
    : null;
  switch (reason) {
    case "personal_monthly_limit_unset":
      return {
        exact: "个人月度设置已接通",
        meta: "当前未配置自动充值月度上限"
      };
    case "personal_monthly_settings_failed":
      return {
        exact: "个人月度设置读取失败",
        meta: monthly && monthly.message ? monthly.message : "官方个人月度设置接口暂时不可用"
      };
    case "workspace_account_unavailable":
      return {
        exact: "仅有个人账号",
        meta: defaultAccountMeta || "官方账户列表未返回可用的 workspace account"
      };
    case "workspace_account_challenge":
      return {
        exact: "工作区上下文受保护",
        meta: "官方月度接口返回浏览器验证，当前本地 token 无法直接访问"
      };
    case "workspace_context_required":
      return {
        exact: "需要工作区账号",
        meta: defaultAccountMeta || "当前登录态未暴露可用的 workspace account"
      };
    case "missing_account_id":
      return {
        exact: "缺少账号上下文",
        meta: "无法解析月度额度所需的账号信息"
      };
    case "disabled":
      return {
        exact: "来源 已关闭",
        meta: "已关闭官方月度额度"
      };
    default:
      return {
        exact: `来源 ${sourceLabel(monthly && monthly.source)}`,
        meta: monthly && monthly.message ? monthly.message : "暂无官方月度额度"
      };
  }
}

function trendGranularityLabel(granularity) {
  switch (granularity) {
    case "week":
      return "周";
    case "month":
      return "月";
    case "year":
      return "年";
    case "day":
    default:
      return "日";
  }
}

function trendWindowSize(granularity) {
  switch (granularity) {
    case "week":
      return 12;
    case "month":
      return 12;
    case "year":
      return 5;
    case "day":
    default:
      return 30;
  }
}

function trendWindowLabel(granularity) {
  switch (granularity) {
    case "week":
      return "最近12周";
    case "month":
      return "最近12个月";
    case "year":
      return "最近5年";
    case "day":
    default:
      return "最近30天";
  }
}

function trendScopeTypeLabel(scopeType) {
  switch (scopeType) {
    case "model":
      return "模型";
    case "project":
      return "项目";
    default:
      return "总览";
  }
}

function sliceTrendRows(rows, granularity) {
  return rows.slice(-trendWindowSize(granularity));
}

function setText(node, value) {
  if (node) {
    node.textContent = value;
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sessionDeepLink(sessionId) {
  const id = String(sessionId || "").trim();
  return id ? `codex://threads/${encodeURIComponent(id)}` : null;
}

function setLoading(loading) {
  el.appShell.dataset.loading = loading ? "true" : "false";
}

function clearScheduledAnimations() {
  while (scheduledTimers.length) {
    window.clearTimeout(scheduledTimers.pop());
  }
}

function renderRefreshCountdown() {
  if (!nextRefreshAt) {
    setText(el.refreshCountdown, "即将更新");
    return;
  }
  const remainingMs = Math.max(0, nextRefreshAt - Date.now());
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  setText(el.refreshCountdown, `${remainingSeconds}秒后更新`);
}

function scheduleNextRefreshCountdown(minutes = currentPollMinutes) {
  currentPollMinutes = Math.max(1, Number(minutes) || 1);
  nextRefreshAt = Date.now() + currentPollMinutes * 60 * 1000;
  renderRefreshCountdown();
}

function setPollInterval(minutes, resetCountdown = true) {
  const normalized = Math.max(1, Number(minutes) || 1);
  currentPollMinutes = normalized;
  if (pollTimer) {
    window.clearInterval(pollTimer);
  }
  if (countdownTimer) {
    window.clearInterval(countdownTimer);
  }
  pollTimer = window.setInterval(() => {
    refreshData(false);
  }, normalized * 60 * 1000);
  countdownTimer = window.setInterval(renderRefreshCountdown, 1000);
  if (resetCountdown) {
    scheduleNextRefreshCountdown(normalized);
  } else {
    renderRefreshCountdown();
  }
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function cancelNodeAnimation(node) {
  const active = animatedNodes.get(node);
  if (active) {
    cancelAnimationFrame(active);
    animatedNodes.delete(node);
  }
}

function pulseNode(node) {
  if (!node) {
    return;
  }
  node.classList.remove("is-animating");
  void node.offsetWidth;
  node.classList.add("is-animating");
  window.setTimeout(() => node.classList.remove("is-animating"), 520);
}

function animateNumber(node, target, formatter, options = {}) {
  if (!node) {
    return Promise.resolve();
  }
  cancelNodeAnimation(node);
  const duration = options.duration || 900;
  const from = Number.isFinite(options.from)
    ? options.from
    : Number(node.dataset.rawValue || 0);
  const startAt = performance.now();
  pulseNode(node);

  return new Promise((resolve) => {
    function frame(now) {
      const progress = Math.min(1, (now - startAt) / duration);
      const eased = easeOutCubic(progress);
      const current = from + (target - from) * eased;
      node.textContent = formatter(current);
      if (progress < 1) {
        const raf = requestAnimationFrame(frame);
        animatedNodes.set(node, raf);
      } else {
        node.textContent = formatter(target);
        node.dataset.rawValue = String(target);
        animatedNodes.delete(node);
        resolve();
      }
    }

    const raf = requestAnimationFrame(frame);
    animatedNodes.set(node, raf);
  });
}

function animateCountText(node, target, label) {
  return animateNumber(node, target, (value) => `${label} ${formatInteger(value)}`, {
    duration: 860
  });
}

function animateRingSequence(primaryTarget, secondaryTarget) {
  const outer = el.dualRing;
  const minStart = 1;

  function write(primaryValue, secondaryValue) {
    outer.style.setProperty("--primary", String(primaryValue));
    outer.style.setProperty("--secondary", String(secondaryValue));
    setText(el.primaryPercent, `${Math.round(primaryValue)}%`);
    setText(el.secondaryPercent, `${Math.round(secondaryValue)}%`);
  }

  const phases = [
    { fromPrimary: minStart, fromSecondary: minStart, toPrimary: 100, toSecondary: 100, duration: 820, easing: easeOutCubic },
    { fromPrimary: 100, fromSecondary: 100, toPrimary: primaryTarget, toSecondary: secondaryTarget, duration: 620, easing: easeInOutCubic }
  ];

  write(minStart, minStart);

  return new Promise((resolve) => {
    function runPhase(index) {
      if (index >= phases.length) {
        resolve();
        return;
      }
      const phase = phases[index];
      const started = performance.now();
      pulseNode(el.primaryPercent);
      pulseNode(el.secondaryPercent);

      function tick(now) {
        const progress = Math.min(1, (now - started) / phase.duration);
        const eased = phase.easing(progress);
        const currentPrimary = phase.fromPrimary + (phase.toPrimary - phase.fromPrimary) * eased;
        const currentSecondary = phase.fromSecondary + (phase.toSecondary - phase.fromSecondary) * eased;
        write(currentPrimary, currentSecondary);
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          write(phase.toPrimary, phase.toSecondary);
          runPhase(index + 1);
        }
      }

      requestAnimationFrame(tick);
    }

    runPhase(0);
  });
}

function runEntranceAnimation() {
  const plan = [
    { key: "topGrid", delay: 0, nodes: [...document.querySelectorAll("#topGrid > *")] },
    { key: "tokenPanel", delay: 140, nodes: [...document.querySelectorAll("#tokenPanel")] },
    { key: "distributionPanel", delay: 240, nodes: [...document.querySelectorAll("#distributionPanel")] },
    { key: "cachePanel", delay: 320, nodes: [...document.querySelectorAll("#cachePanel")] },
    { key: "modelPanel", delay: 400, nodes: [...document.querySelectorAll("#modelPanel")] },
    { key: "projectPanel", delay: 480, nodes: [...document.querySelectorAll("#projectPanel")] },
    { key: "toolPanel", delay: 560, nodes: [...document.querySelectorAll("#toolPanel")] },
    { key: "reconciliationPanel", delay: 640, nodes: [...document.querySelectorAll("#reconciliationPanel")] },
    { key: "archivePanel", delay: 720, nodes: [...document.querySelectorAll("#archivePanel")] },
    { key: "coveragePanel", delay: 800, nodes: [...document.querySelectorAll("#coveragePanel")] },
    { key: "volatilityPanel", delay: 880, nodes: [...document.querySelectorAll("#volatilityPanel")] },
    { key: "sessionStatsPanel", delay: 960, nodes: [...document.querySelectorAll("#sessionStatsPanel")] },
    { key: "activityPanel", delay: 1040, nodes: [...document.querySelectorAll("#activityPanel")] },
    { key: "heatmapPanel", delay: 1120, nodes: [...document.querySelectorAll("#heatmapPanel")] },
    { key: "trendPanel", delay: 1200, nodes: [...document.querySelectorAll("#trendPanel")] },
    { key: "sessionsPanel", delay: 1290, nodes: [...document.querySelectorAll("#sessionsPanel")] }
  ];

  plan.forEach((entry) => {
    entry.nodes.forEach((node) => {
      node.classList.remove("is-visible");
      node.classList.add("reveal-item");
      node.style.setProperty("--enter-delay", `${entry.delay}ms`);
    });
  });

  requestAnimationFrame(() => {
    plan.forEach((entry) => entry.nodes.forEach((node) => node.classList.add("is-visible")));
  });

  return Object.fromEntries(plan.map((entry) => [entry.key, entry.delay]));
}

function scheduleAnimation(delay, fn) {
  const timer = window.setTimeout(fn, delay);
  scheduledTimers.push(timer);
  return timer;
}

function quotaData(data) {
  return data && data.merged ? data.merged.quota || {} : {};
}

function hasQuotaWindow(windowData) {
  return Boolean(windowData && Number.isFinite(Number(windowData.remainingPercent)));
}

function sparkQuotaData(quota) {
  return quota && quota.spark && (hasQuotaWindow(quota.spark.primary) || hasQuotaWindow(quota.spark.secondary))
    ? quota.spark
    : null;
}

function quotaModeView(data) {
  const quota = quotaData(data);
  const sparkQuota = sparkQuotaData(quota);
  if (quotaMode === "spark" && sparkQuota) {
    return {
      mode: "spark",
      titlePrefix: "Spark ",
      quota: sparkQuota,
      usage: null
    };
  }
  return {
    mode: "general",
    titlePrefix: "",
    quota,
    usage: quota.windowUsage || null
  };
}

function localMonthTotal(data) {
  if (data && data.local && data.local.totals && data.local.totals.month) {
    return Number(data.local.totals.month.total_tokens) || 0;
  }
  if (data && data.merged && Array.isArray(data.merged.categories)) {
    return data.merged.categories.reduce((sum, row) => sum + (Number(row && row.tokens) || 0), 0);
  }
  return 0;
}

function statusFieldLabel(field) {
  if (!field) {
    return "--";
  }
  if (typeof field === "string") {
    return field;
  }
  if (typeof field === "object" && field.label) {
    return String(field.label);
  }
  return "--";
}

function formatPlanTypeLabel(planType) {
  const text = String(planType || "").trim();
  if (!text) {
    return "--";
  }
  if (/^prolite$/i.test(text)) {
    return "Pro Lite";
  }
  return text.replace(/[-_]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function additionalLimitsLabel(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    return "--";
  }
  if (rows.length === 1 && /gpt-5\.3-codex-spark/i.test(String(rows[0].name || rows[0].limitName || ""))) {
    return "5.3-Spark";
  }
  if (rows.length === 1) {
    return rows[0].name || "1 项";
  }
  return `${rows.length} 项附加额度`;
}

function syncQuotaModeToggle(data) {
  const quota = quotaData(data);
  const sparkQuota = sparkQuotaData(quota);
  const hasSpark = Boolean(sparkQuota);
  if (!hasSpark) {
    quotaMode = "general";
  }
  el.quotaModeSwitch.hidden = !hasSpark;
  el.quotaModeGeneral.setAttribute("aria-pressed", quotaMode !== "spark" ? "true" : "false");
  el.quotaModeSpark.setAttribute("aria-pressed", quotaMode === "spark" ? "true" : "false");
}

function todayInteractionSummary(data) {
  const row = data && data.merged && data.merged.todayInteraction ? data.merged.todayInteraction : {};
  return {
    conversationCount: Math.max(0, Number(row.conversationCount) || 0),
    modelReturnCount: Math.max(0, Number(row.modelReturnCount) || 0)
  };
}

function quotaRateUnit(windowMinutes) {
  const minutes = Math.max(0, Number(windowMinutes) || 0);
  if (minutes >= 10080) {
    return { label: "周", seconds: 7 * 24 * 60 * 60 };
  }
  if (minutes >= 1440) {
    return { label: "天", seconds: 24 * 60 * 60 };
  }
  return { label: "小时", seconds: 60 * 60 };
}

function quotaBurnStats(windowData, usage) {
  if (!windowData) {
    return null;
  }
  const windowMinutes = Math.max(0, Number(windowData.windowMinutes) || 0);
  const remainingSeconds = Math.max(0, Number(windowData.remainingSeconds) || 0);
  const usedPercent = Math.max(0, Number(windowData.usedPercent) || 0);
  const remainingPercent = Math.max(0, Number(windowData.remainingPercent) || 0);
  const windowSeconds = windowMinutes > 0 ? windowMinutes * 60 : 0;
  const elapsedSeconds = Math.max(0, windowSeconds - remainingSeconds);
  if (windowSeconds <= 0 || elapsedSeconds <= 0 || usedPercent <= 0) {
    return null;
  }
  const unit = quotaRateUnit(windowMinutes);
  const percentPerSecond = usedPercent / elapsedSeconds;
  const percentPerUnit = percentPerSecond * unit.seconds;
  const tokens = usage ? Math.max(0, Number(usage.total_tokens) || 0) : 0;
  const tokensPerUnit = tokens > 0 ? (tokens / elapsedSeconds) * unit.seconds : 0;
  const etaToCapSeconds = percentPerSecond > 0 ? remainingPercent / percentPerSecond : 0;
  return {
    unitLabel: unit.label,
    percentPerUnit,
    tokensPerUnit,
    etaToCapSeconds,
    fillsWithinWindow: etaToCapSeconds > 0 && etaToCapSeconds <= remainingSeconds
  };
}

function quotaBurnCompactLabel(windowLabel, windowData, usage) {
  const stats = quotaBurnStats(windowData, usage);
  if (!stats) {
    return null;
  }
  if (stats.tokensPerUnit > 0) {
    return `${windowLabel}约 ${formatToken(stats.tokensPerUnit)}/${stats.unitLabel}`;
  }
  return `${windowLabel}约 ${trimNumber(stats.percentPerUnit)}%/${stats.unitLabel}`;
}

function quotaBurnRiskLabel(windowLabel, windowData, usage) {
  const stats = quotaBurnStats(windowData, usage);
  if (!stats) {
    return null;
  }
  return stats.fillsWithinWindow ? `${windowLabel}本窗预计打满` : `${windowLabel}本窗大概率打不满`;
}

function quotaRiskDescriptor(windowLabel, windowData, usage) {
  const stats = quotaBurnStats(windowData, usage);
  if (!windowData) {
    return { label: `${windowLabel}数据不足`, tone: "neutral" };
  }
  if (!stats) {
    const remaining = Math.max(0, Number(windowData.remainingPercent) || 0);
    if (remaining <= 20) {
      return { label: `${windowLabel}关注剩余额度`, tone: "warn" };
    }
    return { label: `${windowLabel}数据不足`, tone: "neutral" };
  }
  if (stats.fillsWithinWindow) {
    return { label: `${windowLabel}预计打满`, tone: "danger" };
  }
  if (Math.max(0, Number(windowData.remainingPercent) || 0) <= 20) {
    return { label: `${windowLabel}关注剩余额度`, tone: "warn" };
  }
  return { label: `${windowLabel}大概率打不满`, tone: "safe" };
}

function quotaBurnTooltipLabel(windowData, usage) {
  const stats = quotaBurnStats(windowData, usage);
  if (!stats) {
    return null;
  }
  const speed = stats.tokensPerUnit > 0
    ? `约 ${formatToken(stats.tokensPerUnit)}/${stats.unitLabel}`
    : `约 ${trimNumber(stats.percentPerUnit)}%/${stats.unitLabel}`;
  if (stats.fillsWithinWindow) {
    return `${speed} · 本窗预计 ${plainDuration(stats.etaToCapSeconds)} 打满`;
  }
  return `${speed} · 本窗内大概率未打满`;
}

function accountContextSummary(data) {
  const accounts = data && data.official && data.official.accounts ? data.official.accounts : null;
  if (!accounts || !accounts.ok) {
    return {
      value: "--",
      meta: accounts && accounts.message ? accounts.message : "官方账户列表不可用"
    };
  }
  const rows = Array.isArray(accounts.accounts) ? accounts.accounts : [];
  if (!rows.length) {
    return {
      value: "--",
      meta: "官方账户列表为空"
    };
  }
  const defaultRow = rows.find((row) => row.isDefault) || rows[0];
  const structureLabel = defaultRow && defaultRow.structure === "personal" ? "个人账号" : "工作区账号";
  const entitlement = defaultRow && defaultRow.entitlement ? defaultRow.entitlement : null;
  const renewsAt = entitlement && entitlement.renews_at ? new Date(entitlement.renews_at) : null;
  const billingCurrency = entitlement && entitlement.billing_currency ? String(entitlement.billing_currency) : null;
  const accountMeta = [
    billingCurrency ? `结算货币 ${billingCurrency}` : null,
    renewsAt && Number.isFinite(renewsAt.getTime()) ? `续费 ${String(renewsAt.getMonth() + 1).padStart(2, "0")}/${String(renewsAt.getDate()).padStart(2, "0")}` : null
  ].filter(Boolean).join(" · ");
  return {
    value: structureLabel,
    meta: accountMeta || "--"
  };
}

function spendControlMetaLabel(spendControl) {
  const raw = spendControl && spendControl.raw ? spendControl.raw : null;
  if (!raw) {
    return "--";
  }
  if (!raw.individual_limit) {
    return "没有设置单独限额";
  }
  const limit = raw.individual_limit;
  const usedPercent = Number(limit.used_percent);
  const remainingPercent = Number(limit.remaining_percent);
  const parts = [];
  if (Number.isFinite(usedPercent)) {
    parts.push(`已用 ${Math.round(usedPercent)}%`);
  }
  if (Number.isFinite(remainingPercent)) {
    parts.push(`剩余 ${Math.round(remainingPercent)}%`);
  }
  if (limit.reset_at) {
    parts.push(`重置 ${String(limit.reset_at).slice(0, 10)}`);
  }
  return parts.length ? parts.join(" · ") : "存在个人限制";
}

function spendControlValueLabel(spendControl) {
  const raw = spendControl && spendControl.raw ? spendControl.raw : null;
  if (!raw || !raw.individual_limit) {
    return "未设置";
  }
  return raw.reached ? "已触发" : "已设置";
}

function rateLimitMetaLabel(quota) {
  const parts = [];
  const primaryLabel = quotaBurnCompactLabel("5小时", quota.primary, quota.windowUsage ? quota.windowUsage.primary : null);
  const secondaryLabel = quotaBurnCompactLabel("7天", quota.secondary, quota.windowUsage ? quota.windowUsage.secondary : null);
  if (primaryLabel) {
    parts.push(primaryLabel);
  }
  if (secondaryLabel) {
    parts.push(secondaryLabel);
  }
  if (parts.length) {
    return `按当前用量预估：${parts.join("，")}`;
  }
  if (quota.primary && Number.isFinite(Number(quota.primary.remainingPercent))) {
    parts.push(`5小时剩余 ${Math.round(Number(quota.primary.remainingPercent))}%`);
  }
  if (quota.secondary && Number.isFinite(Number(quota.secondary.remainingPercent))) {
    parts.push(`7天剩余 ${Math.round(Number(quota.secondary.remainingPercent))}%`);
  }
  return parts.length ? `按当前用量预估：${parts.join("，")}` : "--";
}

function sparkQuotaRiskLabel(windowLabel, windowData) {
  if (!windowData) {
    return `${windowLabel}数据不足`;
  }
  return `${windowLabel}剩余 ${percent(windowData.remainingPercent)}`;
}

function rateLimitRiskValue(quota) {
  if (quota && quota.rateLimitReachedType && quota.rateLimitReachedType !== "正常") {
    return quota.rateLimitReachedType;
  }
  const primaryRisk = quotaRiskDescriptor("5小时", quota && quota.primary, quota && quota.windowUsage ? quota.windowUsage.primary : null);
  const secondaryRisk = quotaRiskDescriptor("7天", quota && quota.secondary, quota && quota.windowUsage ? quota.windowUsage.secondary : null);
  const risks = [primaryRisk, secondaryRisk].filter((item) => item && item.label);
  if (!risks.length) {
    return "正常";
  }
  const predicted = risks.filter((item) => item.tone === "danger");
  if (predicted.length >= 2) {
    return "双窗预计打满";
  }
  if (predicted.length === 1) {
    return predicted[0].label;
  }
  const warned = risks.filter((item) => item.tone === "warn");
  if (warned.length) {
    return warned[0].label;
  }
  return "本窗大概率打不满";
}

function applyQuotaRisk(node, descriptor) {
  if (!node) {
    return;
  }
  setText(node, descriptor && descriptor.label ? descriptor.label : "--");
}

function quotaAccentColor(kind) {
  return kind === "primary" ? "var(--purple)" : "var(--cyan)";
}

function additionalLimitsMetaLabel(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    return "当前无附加模型额度";
  }
  if (rows.length === 1 && /gpt-5\.3-codex-spark/i.test(String(rows[0].name || rows[0].limitName || ""))) {
    const primary = rows[0].primary || null;
    const remainingSeconds = primary ? Number(primary.remainingSeconds) || 0 : Number(rows[0].remainingSeconds) || 0;
    return remainingSeconds > 0 ? `${plainDuration(remainingSeconds)}后重置` : "等待重置时间";
  }
  const active = rows.filter((row) => Number(row.usedPercent) > 0 || Number(row.remainingPercent) < 100).length;
  const expiringSoon = rows
    .filter((row) => Number.isFinite(Number(row.remainingSeconds)) && Number(row.remainingSeconds) > 0)
    .sort((a, b) => Number(a.remainingSeconds) - Number(b.remainingSeconds))[0];
  if (active > 0 && expiringSoon) {
    return `${active} 项附加额度已有消耗 · 最近 ${exactDuration(expiringSoon.remainingSeconds)}`;
  }
  if (active > 0) {
    return `${active} 项附加额度已有消耗`;
  }
  if (expiringSoon) {
    return `附加额度已就绪 · 最近 ${exactDuration(expiringSoon.remainingSeconds)}`;
  }
  return "附加额度已就绪";
}

function renderAdditionalLimitList(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    el.additionalLimitsList.innerHTML = "";
    return;
  }
  el.additionalLimitsList.innerHTML = rows.map((row) => {
    const isSpark = /gpt-5\.3-codex-spark/i.test(String(row.name || row.limitName || ""));
    if (isSpark) {
      const primary = row.primary || null;
      const secondary = row.secondary || null;
      return `<div class="limit-detail-item"><small><span style="color:var(--purple);font-weight:900">5小时 ${percent(primary && primary.remainingPercent)}</span> · <span style="color:var(--cyan);font-weight:900">7天 ${percent(secondary && secondary.remainingPercent)}</span></small></div>`;
    }
    const detailWindow = row.primary || row;
    const name = escapeHtml(row.name || "附加额度");
    const remaining = percent(detailWindow.remainingPercent);
    const used = percent(detailWindow.usedPercent);
    const reset = detailWindow.resetsAt ? String(detailWindow.resetsAt).slice(5, 10).replace("-", "/") : "--";
    const windowLabel = Number(detailWindow.windowMinutes) > 0 ? formatWindowMinutes(detailWindow.windowMinutes) : "--";
    return `<div class="limit-detail-item"><span>${name}</span><strong>${remaining}</strong><small>${escapeHtml(windowLabel)} · 已用 ${used} · ${escapeHtml(reset)} 重置</small></div>`;
  }).join("");
}

function formatWindowMinutes(value) {
  const minutes = Math.max(0, Math.round(Number(value) || 0));
  if (minutes <= 0) {
    return "--";
  }
  if (minutes % 10080 === 0) {
    return `${minutes / 10080}周窗口`;
  }
  if (minutes % 1440 === 0) {
    return `${minutes / 1440}天窗口`;
  }
  if (minutes % 60 === 0) {
    return `${minutes / 60}小时窗口`;
  }
  return `${minutes}分钟窗口`;
}

function buildRingTooltipModel(data) {
  const view = quotaModeView(data);
  const quota = view.quota || {};
  const primaryUsage = view.usage ? view.usage.primary : null;
  const secondaryUsage = view.usage ? view.usage.secondary : null;
  const primaryBurn = view.mode === "general" ? quotaBurnTooltipLabel(quota.primary, primaryUsage) : null;
  const secondaryBurn = view.mode === "general" ? quotaBurnTooltipLabel(quota.secondary, secondaryUsage) : null;
  const primaryUsageLabel = view.mode === "spark"
    ? `已用 ${percent(quota.primary && quota.primary.usedPercent)} · 剩余 ${percent(quota.primary && quota.primary.remainingPercent)}`
    : `已消耗 ${primaryUsage ? formatToken(primaryUsage.total_tokens) : "--"}${primaryBurn ? ` · ${primaryBurn}` : ""}`;
  const secondaryUsageLabel = view.mode === "spark"
    ? `已用 ${percent(quota.secondary && quota.secondary.usedPercent)} · 剩余 ${percent(quota.secondary && quota.secondary.remainingPercent)}`
    : `已消耗 ${secondaryUsage ? formatToken(secondaryUsage.total_tokens) : "--"}${secondaryBurn ? ` · ${secondaryBurn}` : ""}`;

  return {
    primary: {
      title: `${view.titlePrefix}5小时窗口`,
      usage: primaryUsageLabel,
      remaining: `剩余 ${percent(quota.primary && quota.primary.remainingPercent)} · 已用 ${percent(quota.primary && quota.primary.usedPercent)}`,
      reset: quota.primary ? exactDuration(quota.primary.remainingSeconds) : "--"
    },
    secondary: {
      title: `${view.titlePrefix}${view.mode === "spark" ? "每周" : "7天"}窗口`,
      usage: secondaryUsageLabel,
      remaining: `剩余 ${percent(quota.secondary && quota.secondary.remainingPercent)} · 已用 ${percent(quota.secondary && quota.secondary.usedPercent)}`,
      reset: quota.secondary ? exactDuration(quota.secondary.remainingSeconds) : "--"
    }
  };
}

function bindRingTooltip(model) {
  ringTooltipModel = model;
  if (ringTooltipBound) {
    return;
  }
  ringTooltipBound = true;

  function show(which, pin = false) {
    const current = ringTooltipModel && ringTooltipModel[which];
    if (!current) {
      return;
    }
    setText(el.ringTooltipTitle, current.title);
    setText(el.ringTooltipUsage, current.usage);
    setText(el.ringTooltipRemaining, current.remaining);
    setText(el.ringTooltipReset, current.reset);
    el.ringTooltip.hidden = false;
    el.ringTooltip.dataset.mode = which;
    if (pin) {
      el.ringTooltip.dataset.pinned = "true";
    } else {
      delete el.ringTooltip.dataset.pinned;
    }
  }

  function hide(force = false) {
    if (!force && el.ringTooltip.dataset.pinned === "true") {
      return;
    }
    el.ringTooltip.hidden = true;
    delete el.ringTooltip.dataset.mode;
    delete el.ringTooltip.dataset.pinned;
  }

  function toggle(which) {
    if (!el.ringTooltip.hidden && el.ringTooltip.dataset.mode === which && el.ringTooltip.dataset.pinned === "true") {
      hide(true);
      return;
    }
    show(which, true);
  }

  el.primaryRingHit.addEventListener("mouseenter", () => show("primary"));
  el.primaryRingHit.addEventListener("mouseleave", () => hide());
  el.primaryRingHit.addEventListener("focus", () => show("primary"));
  el.primaryRingHit.addEventListener("blur", () => hide());
  el.primaryRingHit.addEventListener("click", () => toggle("primary"));

  el.secondaryRingHit.addEventListener("mouseenter", () => show("secondary"));
  el.secondaryRingHit.addEventListener("mouseleave", () => hide());
  el.secondaryRingHit.addEventListener("focus", () => show("secondary"));
  el.secondaryRingHit.addEventListener("blur", () => hide());
  el.secondaryRingHit.addEventListener("click", () => toggle("secondary"));

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (el.dualRing.contains(target) || el.ringTooltip.contains(target)) {
      return;
    }
    hide(true);
  });
}

function renderQuota(data) {
  syncQuotaModeToggle(data);
  const view = quotaModeView(data);
  const quota = view.quota || {};
  const usage = view.usage || null;
  const primaryRisk = view.mode === "spark"
    ? { label: sparkQuotaRiskLabel("Spark 5小时", quota.primary) }
    : quotaRiskDescriptor("5小时", quota.primary, usage ? usage.primary : null);
  const secondaryRisk = view.mode === "spark"
    ? { label: sparkQuotaRiskLabel("Spark 每周", quota.secondary) }
    : quotaRiskDescriptor("7天", quota.secondary, usage ? usage.secondary : null);
  setText(el.primaryTime, quota.primary ? formatDuration(quota.primary.remainingSeconds) : "--");
  setText(el.secondaryTime, quota.secondary ? formatDuration(quota.secondary.remainingSeconds) : "--");
  applyQuotaRisk(el.primaryRisk, primaryRisk);
  applyQuotaRisk(el.secondaryRisk, secondaryRisk);
  if (el.dualRing) {
    el.dualRing.style.setProperty("--ring-primary-color", quotaAccentColor("primary"));
    el.dualRing.style.setProperty("--ring-secondary-color", quotaAccentColor("secondary"));
  }
  bindRingTooltip(buildRingTooltipModel(data));
}

function animateQuota(data) {
  const view = quotaModeView(data);
  const quota = view.quota || {};
  animateRingSequence(
    quota.primary ? quota.primary.remainingPercent : 0,
    quota.secondary ? quota.secondary.remainingPercent : 0
  );
}

function renderLimitPanel(data) {
  const quota = quotaData(data);
  const source = data && data.merged && data.merged.sources ? data.merged.sources.quota : "unavailable";
  const accountContext = accountContextSummary(data);
  const todayInteraction = todayInteractionSummary(data);
  const additionalRows = Array.isArray(quota.additionalRateLimits) ? quota.additionalRateLimits : [];
  setText(el.quotaSource, `额度来源 ${sourceLabel(source)}`);
  setText(el.quotaUpdated, quota.lastSeenAt ? `更新 ${new Date(quota.lastSeenAt).toLocaleString()}` : "--");
  setText(el.planTypeValue, formatPlanTypeLabel(quota.planType));
  setText(el.planTypeMeta, "当前启用套餐");
  setText(el.creditsValue, `${formatInteger(todayInteraction.conversationCount)} 次`);
  setText(
    el.creditsMeta,
    todayInteraction.conversationCount === 0 && todayInteraction.modelReturnCount === 0
      ? "今天暂无对话"
      : `模型返回 ${formatInteger(todayInteraction.modelReturnCount)} 次`
  );
  setText(el.spendControlValue, spendControlValueLabel(quota.spendControl));
  setText(el.spendControlMeta, spendControlMetaLabel(quota.spendControl));
  setText(el.rateLimitStateValue, rateLimitRiskValue(quota));
  setText(el.rateLimitStateMeta, rateLimitMetaLabel(quota));
  setText(el.accountContextValue, accountContext.value);
  setText(el.accountContextMeta, accountContext.meta);
  setText(el.additionalLimitsValue, additionalLimitsLabel(additionalRows));
  setText(el.additionalLimitsMeta, additionalLimitsMetaLabel(additionalRows));
  renderAdditionalLimitList(additionalRows);
}

function tokenTotals(data) {
  const merged = data && data.merged ? data.merged : {};
  return {
    today: merged.todayToken ? Number(merged.todayToken.total_tokens) || 0 : 0,
    week: merged.totals && merged.totals.last7Days ? Number(merged.totals.last7Days.total_tokens) || 0 : 0,
    month: merged.totals && merged.totals.month ? Number(merged.totals.month.total_tokens) || 0 : 0,
    allTime: merged.totals && merged.totals.allTime ? Number(merged.totals.allTime.total_tokens) || 0 : 0
  };
}

function renderTokenPanel(data) {
  const merged = data && data.merged ? data.merged : {};
  const totals = tokenTotals(data);
  const totalSources = merged.sources && merged.sources.totals ? merged.sources.totals : {};
  const coverageTrend = merged.coverageTrend || {};
  const matchedDays = Math.max(0, Number(coverageTrend.matchedDays) || 0);
  const coverageRows = Array.isArray(coverageTrend.rows) ? coverageTrend.rows : [];
  const averageCoverage = Number(coverageTrend.averageCoverageRatio);
  const averageAlignment = Number(coverageTrend.averageAlignmentRatio);
  const worstDay = coverageTrend.worstDay || null;
  const tokenSource = [
    `今日 ${sourceLabel(merged.sources && merged.sources.todayToken)}`,
    `近7天 ${sourceLabel(totalSources.last7Days)}`,
    `本月 ${sourceLabel(totalSources.month)}`,
    `累计 ${sourceLabel(totalSources.allTime)}`,
    `覆盖率 ${sourceLabel(merged.sources && merged.sources.coverageTrend)}`
  ].join(" · ");
  setText(el.tokenSource, tokenSource);

  animateCountText(el.sampleCount, merged.samples ? merged.samples.tokenEvents : 0, "样本");
  animateNumber(el.todayTotal, totals.today, formatToken, { duration: 900 });
  animateNumber(el.weekTotal, totals.week, formatToken, { duration: 920 });
  animateNumber(el.monthTotal, totals.month, formatToken, { duration: 920 });
  animateNumber(el.allTimeTotal, totals.allTime, formatToken, { duration: 980 });
  animateNumber(el.dialogTotal, merged.breakdown ? Number(merged.breakdown.dialog) || 0 : 0, formatToken, { duration: 900 });
  animateNumber(el.cachedTotal, merged.breakdown ? Number(merged.breakdown.cached) || 0 : 0, formatToken, { duration: 900 });

  setText(el.todayExact, `${formatInteger(totals.today)} · 北京时间`);
  setText(el.weekExact, formatInteger(totals.week));
  setText(el.monthExact, formatInteger(totals.month));
  setText(el.allTimeExact, formatInteger(totals.allTime));
  setText(el.breakdownExact, "");

  if (coverageRows.length && Number.isFinite(averageAlignment)) {
    setText(el.tokenCoverageValue, formatRate(averageAlignment * 100));
    setText(el.tokenCoverageExact, `匹配 ${formatInteger(matchedDays)} / ${formatInteger(coverageRows.length)} 天`);
    setText(
      el.tokenCoverageMeta,
      [
        Number.isFinite(averageCoverage) ? `平均覆盖率 ${formatRate(averageCoverage * 100)}` : null,
        worstDay && worstDay.label ? `偏差最大 ${worstDay.label}` : null
      ].filter(Boolean).join(" · ")
    );
  } else {
    setText(el.tokenCoverageValue, "--");
    setText(el.tokenCoverageExact, "暂无最近 7 天对照");
    setText(el.tokenCoverageMeta, "缺少官方 / 本地覆盖率样本");
  }

  const monthly = merged.monthly || {};
  const hasMonthlyUsage = monthly.currentUsage != null && Number.isFinite(Number(monthly.currentUsage));
  const hasMonthlyLimit = monthly.effectiveLimit != null && Number.isFinite(Number(monthly.effectiveLimit));
  if (hasMonthlyUsage && hasMonthlyLimit) {
    setText(el.monthlyLimitTotal, `${formatToken(monthly.currentUsage)} / ${formatToken(monthly.effectiveLimit)}`);
    setText(el.monthlyLimitExact, `已用 ${percent(monthly.usedPercent)} · 剩余 ${percent(monthly.remainingPercent)}`);
    setText(
      el.monthlyLimitMeta,
      [sourceLabel(monthly.source), monthly.requestState ? `申请 ${monthly.requestState}` : null].filter(Boolean).join(" · ")
    );
  } else if (monthly.accountScope === "personal_auto_top_up" && monthly.limitConfigured === false) {
    setText(el.monthlyLimitTotal, "--");
    setText(el.monthlyLimitExact, "个人月度设置已接通");
    setText(
      el.monthlyLimitMeta,
      [
        sourceLabel(monthly.source),
        monthly.requestState || null,
        "未配置自动充值月度上限"
      ].filter(Boolean).join(" · ")
    );
  } else if (hasMonthlyLimit) {
    setText(el.monthlyLimitTotal, formatInteger(monthly.effectiveLimit));
    setText(el.monthlyLimitExact, "个人月度上限");
    setText(
      el.monthlyLimitMeta,
      [sourceLabel(monthly.source), monthly.requestState || null].filter(Boolean).join(" · ") || "个人自动充值月度设置"
    );
  } else {
    const monthlyFallback = monthlyUnavailableCopy(monthly, data);
    setText(el.monthlyLimitTotal, "--");
    setText(el.monthlyLimitExact, monthlyFallback.exact);
    setText(el.monthlyLimitMeta, monthlyFallback.meta);
  }
}

function renderCategories(data) {
  const merged = data && data.merged ? data.merged : {};
  const rows = Array.isArray(merged.categories) ? merged.categories : [];
  const monthTotal = localMonthTotal(data);
  setText(el.distributionSource, `来源 ${sourceLabel(merged.sources && merged.sources.categories)}`);
  setText(el.monthMirror, `本月 ${formatToken(monthTotal)}`);
  setText(el.donutTotal, formatToken(monthTotal));

  if (!rows.length) {
    el.donutChart.style.background = "conic-gradient(#65d8f3 0 100%)";
    el.categoryTable.innerHTML = `<div class="category-row"><div class="category-name"><span class="category-dot" style="background:#65d8f3"></span><span>暂无分类数据</span></div><div></div><div></div></div>`;
    return;
  }

  let cursor = 0;
  const stops = rows.map((row) => {
    const start = cursor;
    const end = cursor + Math.max(0, Number(row.percent) || 0);
    cursor = end;
    return `${row.color || "#A9BAC7"} ${start}% ${end}%`;
  });
  if (cursor < 100) {
    stops.push(`rgba(255,255,255,0.12) ${cursor}% 100%`);
  }
  el.donutChart.style.background = `conic-gradient(${stops.join(", ")})`;
  el.categoryTable.innerHTML = rows.map((row) => `
    <div class="category-row">
      <div class="category-name">
        <span class="category-dot" style="background:${row.color || "#A9BAC7"}"></span>
        <span>${escapeHtml(row.label || row.id)}</span>
      </div>
      <div class="category-tokens" style="color:${row.color || "#A9BAC7"}">${formatToken(row.tokens)}</div>
      <div class="category-percent">${percent(row.percent)}</div>
    </div>
  `).join("");
}

function formatRate(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "--";
  }
  return `${trimNumber(Number(value))}%`;
}

function renderCacheEfficiency(data) {
  const merged = data && data.merged ? data.merged : {};
  const scopedEntry = trendScopeEntry(data);
  const cache = scopedEntry && scopedEntry.cacheEfficiency ? scopedEntry.cacheEfficiency : (merged.cacheEfficiency || {});
  const week = cache.last7Days || {};
  const month = cache.month || {};
  const allTime = cache.allTime || {};
  const deltaHitRate = Number(cache.deltaHitRate);
  const topModels = Array.isArray(cache.topModels) ? cache.topModels : [];
  const topProjects = Array.isArray(cache.topProjects) ? cache.topProjects : [];
  const monthInputTotal = Math.max(0, Number(month.inputTokens) || 0);
  const freshRatio = monthInputTotal > 0 ? Math.max(0, Math.min(1, Number(month.freshInputTokens || 0) / monthInputTotal)) : 0;
  const cachedRatio = monthInputTotal > 0 ? Math.max(0, Math.min(1, Number(month.cachedTokens || 0) / monthInputTotal)) : 0;
  const outputBase = Math.max(1, Number(month.totalTokens) || 0);
  const outputRatio = Math.max(0, Math.min(1, Number(month.outputTokens || 0) / outputBase));
  const hasScopedBreakdown = monthInputTotal > 0 || Number(month.cachedTokens || 0) > 0 || Number(month.outputTokens || 0) > 0;

  setText(el.cacheSource, `来源 ${sourceLabel(scopedEntry ? scopedEntry.source : (merged.sources && merged.sources.cacheEfficiency))}`);
  setText(
    el.cacheMirror,
    scopedEntry
      ? `${trendScopeTypeLabel(trendState.scopeType)} ${scopedEntry.label || trendState.scopeId} · 本月 ${formatToken(month.cachedTokens || 0)}`
      : `本月 ${formatToken(month.cachedTokens || 0)}`
  );
  setText(el.cacheWeekRate, formatRate(week.hitRate));
  setText(
    el.cacheWeekMeta,
    scopedEntry && !hasScopedBreakdown && Number(week.totalTokens || 0) > 0
      ? "当前范围只有总量样本，缺少缓存拆分"
      : `缓存 ${formatToken(week.cachedTokens || 0)} · 输入 ${formatToken(week.inputTokens || 0)}`
  );
  setText(el.cacheMonthRate, formatRate(month.hitRate));
  setText(
    el.cacheMonthMeta,
    scopedEntry && !hasScopedBreakdown && Number(month.totalTokens || 0) > 0
      ? "当前范围只有总量样本，缺少输入 / 缓存拆分"
      : `缓存 ${formatToken(month.cachedTokens || 0)} · 输入 ${formatToken(month.inputTokens || 0)}`
  );
  setText(el.cacheSavedTotal, formatToken(allTime.cachedTokens || 0));
  setText(el.cacheSavedMeta, `累计命中率 ${formatRate(allTime.hitRate)}`);
  setText(el.cacheFreshValue, `${formatToken(month.freshInputTokens || 0)} · ${formatRate(freshRatio * 100)}`);
  setText(el.cacheCachedValue, `${formatToken(month.cachedTokens || 0)} · ${formatRate(cachedRatio * 100)}`);
  setText(el.cacheOutputValue, `${formatToken(month.outputTokens || 0)} · ${formatRate(outputRatio * 100)}`);
  setText(
    el.cacheDeltaValue,
    Number.isFinite(deltaHitRate) ? `${deltaHitRate >= 0 ? "+" : ""}${trimNumber(deltaHitRate)}pp` : "--"
  );
  setText(
    el.cacheDeltaMeta,
    Number.isFinite(deltaHitRate)
      ? `近 7 天相较本月 ${deltaHitRate >= 0 ? "提升" : "回落"}`
      : "暂无变化样本"
  );

  el.cacheFreshSegment.style.setProperty("--segment-ratio", String(freshRatio));
  el.cacheCachedSegment.style.setProperty("--segment-ratio", String(cachedRatio));
  el.cacheOutputSegment.style.setProperty("--segment-ratio", String(outputRatio));
  el.cacheFreshSegment.hidden = freshRatio <= 0;
  el.cacheCachedSegment.hidden = cachedRatio <= 0;
  el.cacheOutputSegment.hidden = outputRatio <= 0;

  const renderCacheRankRows = (rows, emptyText) => {
    if (!rows.length) {
      return `<div class="coverage-empty">${emptyText}</div>`;
    }
    return rows.map((row) => `
      <div class="cache-rank-row">
        <strong>${escapeHtml(row.label || row.id || "未识别")}</strong>
        <small>${formatRate(row.hitRate)} · ${formatToken(row.cachedTokens || 0)}</small>
      </div>
    `).join("");
  };

  if (scopedEntry && trendState.scopeType === "model") {
    el.cacheModelRanks.innerHTML = renderCacheRankRows([{
      label: scopedEntry.label || trendState.scopeId,
      hitRate: month.hitRate,
      cachedTokens: month.cachedTokens || 0
    }], Number(month.totalTokens || 0) > 0 ? "当前模型缺少缓存拆分样本" : "暂无模型缓存样本");
    el.cacheProjectRanks.innerHTML = `<div class="coverage-empty">切回总览查看项目排行</div>`;
  } else if (scopedEntry && trendState.scopeType === "project") {
    el.cacheModelRanks.innerHTML = `<div class="coverage-empty">切回总览查看模型排行</div>`;
    el.cacheProjectRanks.innerHTML = renderCacheRankRows([{
      label: scopedEntry.label || trendState.scopeId,
      hitRate: month.hitRate,
      cachedTokens: month.cachedTokens || 0
    }], Number(month.totalTokens || 0) > 0 ? "当前项目缺少缓存拆分样本" : "暂无项目缓存样本");
  } else {
    el.cacheModelRanks.innerHTML = renderCacheRankRows(topModels, "暂无模型缓存样本");
    el.cacheProjectRanks.innerHTML = renderCacheRankRows(topProjects, "暂无项目缓存样本");
  }
}

function renderModels(data) {
  const merged = data && data.merged ? data.merged : {};
  const models = merged.models || {};
  const rows = Array.isArray(models.rows) ? models.rows : [];
  const scopedEntry = trendState.scopeType === "model" ? trendScopeEntry(data) : null;
  setText(el.modelSource, `来源 ${sourceLabel(merged.sources && merged.sources.models)}`);
  setText(
    el.modelMirror,
    scopedEntry
      ? `已选 ${scopedEntry.label || trendState.scopeId}`
      : `本月 ${formatToken(models.totalTokens || 0)} · 点击查看趋势`
  );

  if (!rows.length) {
    el.modelTable.innerHTML = `<div class="model-row"><div class="model-main"><strong>暂无模型数据</strong><small>等待本地 token 日志生成可识别模型样本</small></div><div class="model-metrics"><strong>--</strong></div></div>`;
    syncScopedRowState();
    return;
  }

  el.modelTable.innerHTML = rows.map((row) => `
    <button class="model-row" type="button" data-scope-id="${escapeHtml(row.id || "unknown")}" title="查看 ${escapeHtml(row.label || row.id || "未识别")} 趋势">
      <div class="model-main">
        <div class="model-title-line">
          <span class="model-dot" style="background:${row.color || "#73e6f7"}"></span>
          <strong>${escapeHtml(row.label || row.id || "未识别")}</strong>
        </div>
        <small>
          <span>会话 ${formatInteger(row.sessionCount || 0)}</span>
          <span>输入 <b style="color:${row.color || "#73e6f7"}">${formatToken(row.inputTokens || 0)}</b></span>
          <span>输出 <b class="model-output-text">${formatToken(row.outputTokens || 0)}</b></span>
          <span>缓存 <b class="model-cached-text">${formatToken(row.cachedTokens || 0)}</b></span>
        </small>
      </div>
      <div class="model-metrics">
        <strong style="color:${row.color || "#73e6f7"}">${formatToken(row.tokens || 0)}</strong>
        <small>${percent(row.percent)}</small>
      </div>
    </button>
  `).join("");
  syncScopedRowState();
}

function renderProjects(data) {
  const merged = data && data.merged ? data.merged : {};
  const projects = merged.projects || {};
  const rows = Array.isArray(projects.rows) ? projects.rows : [];
  const scopedEntry = trendState.scopeType === "project" ? trendScopeEntry(data) : null;
  setText(el.projectSource, `来源 ${sourceLabel(merged.sources && merged.sources.projects)}`);
  setText(
    el.projectMirror,
    scopedEntry
      ? `已选 ${scopedEntry.label || trendState.scopeId}`
      : `本月 ${formatToken(projects.totalTokens || 0)} · 点击查看趋势`
  );

  if (!rows.length) {
    el.projectTable.innerHTML = `<div class="project-row"><div class="project-main"><strong>暂无项目数据</strong><small>等待本地会话路径样本生成项目分布</small></div><div class="project-metrics"><strong>--</strong></div></div>`;
    syncScopedRowState();
    return;
  }

  el.projectTable.innerHTML = rows.map((row) => `
    <button class="project-row" type="button" data-scope-id="${escapeHtml(row.id || "unknown")}" title="查看 ${escapeHtml(row.label || row.id || "未归档")} 趋势">
      <div class="project-main">
        <div class="project-title-line">
          <span class="project-dot" style="background:${row.color || "#73e6f7"}"></span>
          <strong>${escapeHtml(row.label || row.id || "未归档")}</strong>
        </div>
        <small>
          <span>会话 ${formatInteger(row.sessionCount || 0)}</span>
          <span>输入 <b style="color:${row.color || "#73e6f7"}">${formatToken(row.inputTokens || 0)}</b></span>
          <span>输出 <b class="project-output-text">${formatToken(row.outputTokens || 0)}</b></span>
          <span>缓存 <b class="project-cached-text">${formatToken(row.cachedTokens || 0)}</b></span>
        </small>
      </div>
      <div class="project-metrics">
        <strong style="color:${row.color || "#73e6f7"}">${formatToken(row.tokens || 0)}</strong>
        <small>${percent(row.percent)}</small>
      </div>
    </button>
  `).join("");
  syncScopedRowState();
}

function renderToolUsage(data) {
  const merged = data && data.merged ? data.merged : {};
  const usage = merged.toolUsage || {};
  const rows = Array.isArray(usage.rows) ? usage.rows : [];
  const scopedEntry = toolScopeEntry(data);
  const activeUsage = scopedEntry || usage;
  const topTool = scopedEntry
    ? (Array.isArray(scopedEntry.topTools) ? scopedEntry.topTools[0] || null : null)
    : usage.topTool || null;
  const recentDays = Array.isArray(activeUsage.recentDays) ? activeUsage.recentDays : [];
  const peakDay = activeUsage.peakDay || null;
  const hasRecentCalls = recentDays.some((row) => Math.max(0, Number(row.calls) || 0) > 0);

  setText(el.toolSource, `来源 ${sourceLabel(merged.sources && merged.sources.toolUsage)}`);
  setText(
    el.toolMirror,
    scopedEntry
      ? `已选 ${scopedEntry.label || toolScopeId}`
      : `本月调用 ${formatInteger(usage.totalCalls || 0)}`
  );
  setText(el.toolTotalCalls, formatInteger(scopedEntry ? scopedEntry.calls || 0 : usage.totalCalls || 0));
  setText(
    el.toolTotalMeta,
    scopedEntry
      ? `近 7 天 ${formatInteger(scopedEntry.recent7TotalCalls || 0)} 次`
      : `识别 ${formatInteger(usage.uniqueTools || 0)} 个工具`
  );
  setText(el.toolSessionCount, formatInteger(scopedEntry ? scopedEntry.sessionCount || 0 : usage.activeSessions || 0));
  setText(el.toolSessionMeta, scopedEntry ? "本月命中会话" : "含工具调用的活跃会话");
  setText(el.toolTopName, topTool ? truncateLabel(topTool.label, 18) : "--");
  setText(el.toolTopMeta, topTool ? `${formatInteger(topTool.calls || 0)} 次` : "暂无工具调用");
  setText(el.toolRecentValue, formatInteger(activeUsage.recent7TotalCalls || 0));
  setText(el.toolRecentMeta, `活跃会话 ${formatInteger(activeUsage.recent7ActiveSessions || 0)}`);
  setText(el.toolPeakValue, hasRecentCalls && peakDay ? `${peakDay.label}` : "--");
  setText(
    el.toolPeakMeta,
    hasRecentCalls && peakDay
      ? `${formatInteger(peakDay.calls || 0)} 次 · ${peakDay.topBucket ? peakDay.topBucket.label : "暂无分类"}`
      : "暂无近 7 天调用"
  );

  if (!rows.length) {
    el.toolTable.innerHTML = `<div class="project-row"><div class="project-main"><strong>暂无工具调用数据</strong><small>等待本地会话记录工具调用样本</small></div><div class="project-metrics"><strong>--</strong></div></div>`;
    el.toolTrendRows.innerHTML = `<div class="coverage-empty">近 7 天暂无工具调用趋势</div>`;
    return;
  }

  el.toolTable.innerHTML = rows.map((row) => `
    <button class="project-row tool-row" type="button" data-tool-id="${escapeHtml(row.id || "other")}" title="查看 ${escapeHtml(row.label || row.id || "其他工具")} 联动">
      <div class="project-main">
        <div class="project-title-line">
          <span class="project-dot" style="background:${row.color || "#73e6f7"}"></span>
          <strong>${escapeHtml(row.label || row.id || "其他工具")}</strong>
        </div>
        <small>
          <span>会话 ${formatInteger(row.sessionCount || 0)}</span>
          <span>工具 ${escapeHtml((row.topTools || []).map((tool) => tool.label).join(" / ") || "暂无")}</span>
        </small>
      </div>
      <div class="project-metrics">
        <strong style="color:${row.color || "#73e6f7"}">${formatInteger(row.calls || 0)} 次</strong>
        <small>${percent(row.percent)}</small>
      </div>
    </button>
  `).join("");

  if (!hasRecentCalls) {
    el.toolTrendRows.innerHTML = `<div class="coverage-empty">近 7 天暂无工具调用趋势</div>`;
    syncScopedRowState();
    return;
  }

  const maxCalls = recentDays.reduce((max, row) => Math.max(max, Math.max(0, Number(row.calls) || 0)), 0) || 1;
  el.toolTrendRows.innerHTML = recentDays.map((row) => {
    const ratio = Math.max(0, Math.min(100, ((Number(row.calls) || 0) / maxCalls) * 100));
    const bucketColor = row.topBucket && row.topBucket.color ? row.topBucket.color : "#a9bac7";
    const bucketLabel = row.topBucket ? row.topBucket.label : "暂无分类";
    return `
      <div class="activity-row tool-trend-row">
        <strong>${escapeHtml(row.label || "--")}</strong>
        <div class="activity-bar"><span style="--activity-ratio:${ratio}%; --activity-color:${bucketColor}"></span></div>
        <small>${escapeHtml(`${formatInteger(row.calls || 0)} 次 · ${bucketLabel}`)}</small>
      </div>
    `;
  }).join("");
  syncScopedRowState();
}

function renderReconciliation(data) {
  const merged = data && data.merged ? data.merged : {};
  const reconciliation = merged.reconciliation || {};
  const officialTotal = Number(reconciliation.officialAllTimeTokens);
  const localTotal = Number(reconciliation.localAllTimeTokens);
  const delta = Number(reconciliation.deltaTokens);
  const coverage = Number(reconciliation.coverageRatio);
  const hasOfficial = Number.isFinite(officialTotal) && officialTotal >= 0;
  const hasLocal = Number.isFinite(localTotal) && localTotal >= 0;
  const hasDelta = Number.isFinite(delta);
  const hasCoverage = Number.isFinite(coverage);

  setText(el.reconciliationSource, `来源 ${sourceLabel(merged.sources && merged.sources.reconciliation)}`);
  setText(el.reconciliationMirror, `累计 ${hasOfficial ? formatToken(officialTotal) : "--"}`);
  setText(el.officialAllTimeValue, hasOfficial ? formatToken(officialTotal) : "--");
  setText(el.officialAllTimeMeta, hasOfficial ? formatInteger(officialTotal) : "暂无官方累计");
  setText(el.localAllTimeValue, hasLocal ? formatToken(localTotal) : "--");
  setText(el.localAllTimeMeta, hasLocal ? formatInteger(localTotal) : "暂无本地累计");
  setText(el.deltaAllTimeValue, hasDelta ? `${delta >= 0 ? "+" : "-"}${formatToken(Math.abs(delta))}` : "--");
  setText(
    el.deltaAllTimeMeta,
    hasDelta
      ? (delta >= 0 ? "本地低于官方" : "本地高于官方")
      : "无法计算差值"
  );
  setText(el.coverageRatioValue, hasCoverage ? formatRate(coverage * 100) : "--");
  setText(el.coverageRatioMeta, hasCoverage ? "本地 / 官方累计" : "暂无覆盖率");
}

function renderArchiveStatus(data) {
  const archive = data && data.archive ? data.archive : {};
  const summary = archive.summary || {};
  const snapshotCount = Math.max(0, Number(summary.snapshotCount) || 0);
  const officialSnapshotCount = Math.max(0, Number(summary.officialSnapshotCount) || 0);
  const retentionDays = Math.max(0, Number(archive.snapshotRetentionDays) || 0);
  const earliest = summary.earliestGeneratedAt ? new Date(summary.earliestGeneratedAt) : null;
  const latest = summary.latestGeneratedAt ? new Date(summary.latestGeneratedAt) : null;
  const integrityOk = summary.integrityOk !== false && Boolean(summary.exists);
  const freePageCount = Math.max(0, Number(summary.freePageCount) || 0);
  const pageCount = Math.max(0, Number(summary.pageCount) || 0);
  const fragmentationRatio = Math.max(0, Number(summary.fragmentationRatio) || 0);
  setText(el.archiveSource, "来源 本地归档");
  setText(el.archiveMirror, `快照 ${formatInteger(snapshotCount)}`);
  setText(el.archiveCountValue, formatInteger(snapshotCount));
  setText(el.archiveCountMeta, latest ? `最近 ${latest.toLocaleString()}` : "暂无归档快照");
  setText(el.archiveOldestValue, earliest ? `${String(earliest.getMonth() + 1).padStart(2, "0")}/${String(earliest.getDate()).padStart(2, "0")}` : "--");
  setText(el.archiveOldestMeta, earliest ? earliest.toLocaleString() : "暂无最早快照");
  setText(el.archiveSizeValue, formatBytes(summary.sizeBytes || 0));
  setText(
    el.archiveSizeMeta,
    summary.exists
      ? `${formatInteger(pageCount)} 页 · 空闲 ${formatInteger(freePageCount)} 页`
      : "归档库尚未生成"
  );
  setText(el.archiveOfficialValue, formatInteger(officialSnapshotCount));
  setText(
    el.archiveOfficialMeta,
    snapshotCount
      ? `占比 ${formatRate((officialSnapshotCount / Math.max(1, snapshotCount)) * 100)}`
      : "暂无官方快照"
  );
  setText(el.archiveHealthValue, summary.exists ? (integrityOk ? "正常" : "异常") : "--");
  setText(
    el.archiveHealthMeta,
    summary.exists
      ? [
          summary.lastSnapshotAgeMs != null ? `最近快照 ${formatAgeMs(summary.lastSnapshotAgeMs)}` : null,
          `碎片 ${formatRate(fragmentationRatio * 100)}`,
          integrityOk ? "结构检查通过" : (summary.integrityMessage || "结构检查失败")
        ].filter(Boolean).join(" · ")
      : "归档库尚未生成"
  );
  if (retentionDays > 0) {
    setText(el.archivePruneMeta, `当前保留 ${retentionDays} 天，可清理、压缩或清空归档`);
    el.archivePruneButton.disabled = snapshotCount === 0;
    el.archiveVacuumButton.disabled = snapshotCount === 0;
    el.archiveResetButton.disabled = snapshotCount === 0;
  } else {
    setText(el.archivePruneMeta, summary.exists ? "当前为永久保留，可压缩或清空归档" : "归档库尚未生成");
    el.archivePruneButton.disabled = true;
    el.archiveVacuumButton.disabled = snapshotCount === 0;
    el.archiveResetButton.disabled = snapshotCount === 0;
  }
}

function coverageTone(status) {
  switch (status) {
    case "matched":
      return "safe";
    case "below":
      return "warn";
    case "above":
      return "danger";
    default:
      return "neutral";
  }
}

function coverageLabel(row) {
  if (!row || !Number.isFinite(row.coverageRatio)) {
    return "--";
  }
  if (row.localTail) {
    return "本地补齐";
  }
  return formatRate(row.coverageRatio * 100);
}

function coverageMeta(row) {
  if (!row) {
    return "暂无数据";
  }
  if (row.localTail) {
    return `当天本地补齐 · 本地 ${formatToken(row.localTokens || 0)} · 等待官方日桶`;
  }
  if (!Number.isFinite(row.coverageRatio)) {
    return `官方 ${formatToken(row.officialTokens || 0)} · 本地 ${formatToken(row.localTokens || 0)}`;
  }
  return `官方 ${formatToken(row.officialTokens || 0)} · 本地 ${formatToken(row.localTokens || 0)} · 差值 ${row.deltaTokens >= 0 ? "+" : "-"}${formatToken(Math.abs(row.deltaTokens || 0))}`;
}

function scopedCoverageMeta(row, scopeLabel) {
  if (!row) {
    return "暂无数据";
  }
  return `总览 ${formatToken(row.officialTokens || 0)} · ${scopeLabel} ${formatToken(row.localTokens || 0)} · 剩余 ${formatToken(Math.abs(row.deltaTokens || 0))}`;
}

function alertDaySessions(data, dayKey) {
  const merged = data && data.merged ? data.merged : {};
  const highlights = merged.daySessionHighlights || {};
  const rows = Array.isArray(highlights[dayKey]) ? highlights[dayKey] : [];
  if (trendState.scopeType === "model" && trendState.scopeId) {
    return rows.filter((row) => row.modelId === trendState.scopeId);
  }
  if (trendState.scopeType === "project" && trendState.scopeId) {
    return rows.filter((row) => row.projectId === trendState.scopeId);
  }
  return rows;
}

function alertDayTools(data, dayKey) {
  const merged = data && data.merged ? data.merged : {};
  const highlights = merged.dayToolHighlights || {};
  const rows = Array.isArray(highlights[dayKey]) ? highlights[dayKey] : [];
  const byToolScope = toolScopeId
    ? rows.filter((row) => row.id === toolScopeId)
    : rows;
  if (trendState.scopeType === "model" && trendState.scopeId) {
    return byToolScope.filter((row) => Array.isArray(row.modelIds) && row.modelIds.includes(trendState.scopeId));
  }
  if (trendState.scopeType === "project" && trendState.scopeId) {
    return byToolScope.filter((row) => Array.isArray(row.projectIds) && row.projectIds.includes(trendState.scopeId));
  }
  return byToolScope;
}

function renderAlertSessionLinks(data, dayKey) {
  const rows = alertDaySessions(data, dayKey).slice(0, 2);
  if (!rows.length) {
    return "";
  }
  return `
    <div class="alert-session-list">
      ${rows.map((row) => `
        <div class="alert-session-row">
          <div class="alert-session-main">
            <strong>${sessionDeepLink(row.id) ? `<a class="session-link" href="${escapeHtml(sessionDeepLink(row.id))}">${escapeHtml(truncateLabel(row.title || "Untitled session", 34))}</a>` : escapeHtml(truncateLabel(row.title || "Untitled session", 34))}</strong>
            <small>${escapeHtml(`${row.project || "--"} · ${row.model || "未识别"}${row.spanMs ? ` · ${formatDuration(Math.round(Number(row.spanMs) / 1000))}` : ""}`)}</small>
          </div>
          <span>${escapeHtml(formatToken(row.totalTokens || 0))}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderAlertToolLinks(data, dayKey) {
  const rows = alertDayTools(data, dayKey).slice(0, 2);
  if (!rows.length) {
    return "";
  }
  return `
    <div class="alert-tool-list">
      ${rows.map((row) => `
        <div class="alert-tool-row">
          <div class="alert-tool-main">
            <strong><span class="alert-tool-dot" style="background:${row.color || "#73e6f7"}"></span>${escapeHtml(row.label || "其他工具")}</strong>
            <small>${escapeHtml((row.topTools || []).map((tool) => `${tool.label} ${formatInteger(tool.calls || 0)}次`).join(" / ") || "暂无工具样本")}</small>
          </div>
          <span>${escapeHtml(`${formatInteger(row.calls || 0)} 次`)}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderCoverageTrend(data) {
  const merged = data && data.merged ? data.merged : {};
  const scopedEntry = trendScopeEntry(data);
  const usingScope = Boolean(scopedEntry && scopedEntry.coverageTrend);
  const trend = usingScope ? scopedEntry.coverageTrend || {} : merged.coverageTrend || {};
  const rows = Array.isArray(trend.rows) ? trend.rows : [];
  const alerts = Array.isArray(trend.alerts) ? trend.alerts : [];
  const averageCoverage = Number(trend.averageCoverageRatio);
  const averageAlignment = Number(trend.averageAlignmentRatio);
  const bestDay = trend.bestDay || null;
  const worstDay = trend.worstDay || null;
  const matchedDays = Math.max(0, Number(trend.matchedDays) || 0);
  const mode = trend.mode || "official_vs_local";
  const scopeLabel = scopedEntry ? `${trendScopeTypeLabel(trendState.scopeType)} ${scopedEntry.label || trendState.scopeId}` : "当前范围";

  setText(el.coverageSource, `来源 ${sourceLabel(usingScope ? "scope_share" : (merged.sources && merged.sources.coverageTrend))}`);
  setText(
    el.coverageMirror,
    rows.length
      ? (usingScope ? `${scopeLabel} · 最近 7 天` : `匹配 ${formatInteger(matchedDays)} / ${formatInteger(rows.length)} 天`)
      : "覆盖率 --"
  );
  setText(el.coverageAverageValue, Number.isFinite((usingScope ? averageCoverage : averageAlignment)) ? formatRate((usingScope ? averageCoverage : averageAlignment) * 100) : "--");
  setText(
    el.coverageAverageMeta,
    rows.length
      ? (
        usingScope
          ? `平均占总览本地总量 ${Number.isFinite(averageCoverage) ? formatRate(averageCoverage * 100) : "--"}`
          : `平均覆盖率 ${Number.isFinite(averageCoverage) ? formatRate(averageCoverage * 100) : "--"}`
      )
      : (usingScope ? "暂无当前范围日占比样本" : "暂无官方日桶")
  );
  setText(el.coverageBestValue, bestDay ? `${bestDay.label} · ${usingScope ? formatRate((bestDay.coverageRatio || 0) * 100) : coverageLabel(bestDay)}` : "--");
  setText(el.coverageBestMeta, usingScope ? scopedCoverageMeta(bestDay, scopeLabel) : coverageMeta(bestDay));
  setText(el.coverageWorstValue, worstDay ? `${worstDay.label} · ${usingScope ? formatRate((worstDay.coverageRatio || 0) * 100) : coverageLabel(worstDay)}` : "--");
  setText(el.coverageWorstMeta, usingScope ? scopedCoverageMeta(worstDay, scopeLabel) : coverageMeta(worstDay));

  if (!rows.length) {
    el.coverageAlerts.innerHTML = "";
    el.coverageTable.innerHTML = `<div class="coverage-empty">${usingScope ? `当前${trendScopeTypeLabel(trendState.scopeType)}暂无最近 7 天占比数据` : "暂无最近 7 天官方 / 本地对照数据"}</div>`;
    return;
  }

  el.coverageAlerts.innerHTML = alerts.map((row) => {
    const tone = coverageTone(row.status);
    const statusText = usingScope
      ? (row.status === "below" ? "占比偏低" : row.status === "above" ? "占比偏高" : "需要关注")
      : (row.status === "below" ? "本地偏低" : row.status === "above" ? "本地偏高" : "需要关注");
    return `
      <div class="coverage-alert" data-tone="${tone}">
        <strong>${escapeHtml(row.label || row.key)} ${escapeHtml(statusText)}</strong>
        <small>${usingScope ? `${scopeLabel} ${formatRate((row.coverageRatio || 0) * 100)} · 剩余 ${formatToken(Math.abs(row.deltaTokens || 0))}` : `差值 ${row.deltaTokens >= 0 ? "+" : "-"}${formatToken(Math.abs(row.deltaTokens || 0))} · 覆盖率 ${coverageLabel(row)}`}</small>
        ${renderAlertSessionLinks(data, row.key)}
        ${renderAlertToolLinks(data, row.key)}
      </div>
    `;
  }).join("");

  el.coverageTable.innerHTML = rows.map((row) => {
    const tone = row.localTail ? "safe" : coverageTone(row.status);
    const deltaText = usingScope
      ? `剩余 ${formatToken(Math.abs(row.deltaTokens || 0))}`
      : (row.localTail ? "等待官方日桶" : `${row.deltaTokens >= 0 ? "+" : "-"}${formatToken(Math.abs(row.deltaTokens || 0))}`);
    const coverageText = row.localTail
      ? "本地补齐"
      : (Number.isFinite(row.coverageRatio) ? formatRate(row.coverageRatio * 100) : "--");
    const statusText = usingScope
      ? (row.status === "matched"
        ? "占比稳定"
        : row.status === "below"
          ? "占比偏低"
          : row.status === "above"
            ? "占比偏高"
            : "缺少样本")
      : (row.status === "matched"
        ? "基本对齐"
        : row.status === "below"
          ? "本地偏低"
          : row.status === "above"
            ? "本地偏高"
            : "缺少对照");
    return `
      <div class="coverage-row" data-tone="${tone}">
        <div class="coverage-main">
          <strong>${escapeHtml(row.label || row.key)}</strong>
          <small>${escapeHtml(row.localTail ? "当天本地补齐" : statusText)} · ${usingScope ? `总览 ${formatToken(row.officialTokens || 0)} · ${scopeLabel} ${formatToken(row.localTokens || 0)}` : (row.localTail ? `本地 ${formatToken(row.localTokens || 0)} · 等待官方日桶` : `官方 ${formatToken(row.officialTokens || 0)} · 本地 ${formatToken(row.localTokens || 0)}`)}</small>
        </div>
        <div class="coverage-metrics">
          <strong>${coverageText}</strong>
          <small>${deltaText}</small>
        </div>
      </div>
    `;
  }).join("");
}

function renderVolatilityTrend(data) {
  const merged = data && data.merged ? data.merged : {};
  const scopedEntry = trendScopeEntry(data);
  const usingScope = Boolean(scopedEntry && scopedEntry.volatility);
  const trend = usingScope ? scopedEntry.volatility || {} : merged.volatilityTrend || {};
  const scopedCoverage = usingScope && scopedEntry && scopedEntry.coverageTrend ? scopedEntry.coverageTrend : null;
  const rows = Array.isArray(trend.rows) ? trend.rows : [];
  const alerts = Array.isArray(trend.alerts) ? trend.alerts : [];
  const averageTokens = Number(trend.averageTokens);
  const peakDay = trend.peakDay || null;
  const quietDay = trend.quietDay || null;

  setText(el.volatilitySource, `来源 ${sourceLabel(usingScope ? scopedEntry.source : merged.sources && merged.sources.volatilityTrend)}`);
  setText(
    el.volatilityMirror,
    usingScope
      ? `${trendScopeTypeLabel(trendState.scopeType)} ${scopedEntry.label || trendState.scopeId} · ${Number.isFinite(averageTokens) ? `均值 ${formatToken(averageTokens)}` : "均值 --"}`
      : (Number.isFinite(averageTokens) ? `均值 ${formatToken(averageTokens)}` : "均值 --")
  );
  setText(
    el.volatilityAverageValue,
    usingScope && scopedCoverage && Number.isFinite(Number(scopedCoverage.averageCoverageRatio))
      ? formatRate(Number(scopedCoverage.averageCoverageRatio) * 100)
      : (Number.isFinite(averageTokens) ? formatToken(averageTokens) : "--")
  );
  setText(
    el.volatilityAverageMeta,
    rows.length
      ? (
        usingScope && scopedCoverage && Number.isFinite(Number(scopedCoverage.averageCoverageRatio))
          ? `最近 7 天平均占比 · 样本 ${formatInteger(rows.length)} 天`
          : `样本 ${formatInteger(rows.length)} 天`
      )
      : "暂无日趋势"
  );
  setText(el.volatilityPeakValue, peakDay ? `${peakDay.label} · ${formatToken(peakDay.totalTokens)}` : "--");
  setText(el.volatilityPeakMeta, peakDay ? `较均值 ${peakDay.deltaTokens >= 0 ? "+" : "-"}${formatToken(Math.abs(peakDay.deltaTokens || 0))}` : "暂无峰值");
  setText(el.volatilityQuietValue, quietDay ? `${quietDay.label} · ${formatToken(quietDay.totalTokens)}` : "--");
  setText(el.volatilityQuietMeta, quietDay ? `较均值 ${quietDay.deltaTokens >= 0 ? "+" : "-"}${formatToken(Math.abs(quietDay.deltaTokens || 0))}` : "暂无低谷");

  if (!rows.length) {
    el.volatilityAlerts.innerHTML = `<div class="coverage-empty">${usingScope ? `当前${trendScopeTypeLabel(trendState.scopeType)}暂无最近 7 天波动数据` : "暂无最近 7 天波动数据"}</div>`;
    return;
  }

  if (!alerts.length) {
    el.volatilityAlerts.innerHTML = `<div class="coverage-empty">最近 7 天未发现明显异常波动</div>`;
    return;
  }

  el.volatilityAlerts.innerHTML = alerts.map((row) => {
    const tone = row.direction === "high" ? "danger" : "warn";
    const directionText = row.direction === "high" ? "高于近 7 天均值" : "低于近 7 天均值";
    return `
      <div class="coverage-alert" data-tone="${tone}">
        <strong>${escapeHtml(row.label || row.key)} ${escapeHtml(directionText)}</strong>
        <small>总量 ${formatToken(row.totalTokens || 0)} · 偏离 ${formatRate(row.deviationRatio * 100)} · 差值 ${row.deltaTokens >= 0 ? "+" : "-"}${formatToken(Math.abs(row.deltaTokens || 0))}</small>
        ${renderAlertSessionLinks(data, row.key)}
        ${renderAlertToolLinks(data, row.key)}
      </div>
    `;
  }).join("");
}

function renderSessionStats(data) {
  const merged = data && data.merged ? data.merged : {};
  const stats = merged.sessionStats || {};
  const sessionCount = Math.max(0, Number(stats.sessionCount) || 0);
  const averageTokens = Number(stats.averageTokens);
  const medianTokens = Number(stats.medianTokens);
  const averageSpanMs = Number(stats.averageSpanMs);
  const longestSession = stats.longestSession || null;
  const peakSession = stats.peakSession || null;
  const alerts = Array.isArray(stats.alerts) ? stats.alerts : [];

  setText(el.sessionStatsSource, `来源 ${sourceLabel(merged.sources && merged.sources.sessionStats)}`);
  setText(el.sessionStatsMirror, sessionCount ? `会话 ${formatInteger(sessionCount)}` : "会话 --");
  setText(el.sessionStatsCountValue, sessionCount ? formatInteger(sessionCount) : "--");
  setText(
    el.sessionStatsCountMeta,
    Number.isFinite(averageSpanMs) && averageSpanMs > 0
      ? `平均跨度 ${formatDuration(Math.round(averageSpanMs / 1000))}`
      : sessionCount ? "暂无跨度均值" : "暂无会话样本"
  );
  setText(el.sessionStatsAverageValue, Number.isFinite(averageTokens) ? formatToken(averageTokens) : "--");
  setText(el.sessionStatsAverageMeta, peakSession ? `峰值 ${formatToken(peakSession.totalTokens || 0)}` : "暂无峰值会话");
  setText(el.sessionStatsMedianValue, Number.isFinite(medianTokens) ? formatToken(medianTokens) : "--");
  setText(el.sessionStatsMedianMeta, "更适合看典型会话强度");
  setText(
    el.sessionStatsLongestValue,
    longestSession && Number.isFinite(longestSession.spanMs)
      ? formatDuration(Math.round(longestSession.spanMs / 1000))
      : "--"
  );
  setText(
    el.sessionStatsLongestMeta,
    longestSession ? truncateLabel(longestSession.title, 26) : "暂无会话跨度"
  );

  if (!sessionCount) {
    el.sessionStatsAlerts.innerHTML = `<div class="coverage-empty">本月暂无活跃会话统计</div>`;
    return;
  }

  if (!alerts.length) {
    el.sessionStatsAlerts.innerHTML = `<div class="coverage-empty">本月会话分布稳定，暂无重点提示</div>`;
    return;
  }

  el.sessionStatsAlerts.innerHTML = alerts.map((row) => {
    const isPeak = row.type === "peak";
    const tone = isPeak ? "danger" : "safe";
    const headline = isPeak ? "峰值会话" : "最长会话";
    const parts = [];
    if (row.totalTokens != null) {
      parts.push(`总量 ${formatToken(row.totalTokens)}`);
    }
    if (Number.isFinite(Number(row.spanMs)) && Number(row.spanMs) > 0) {
      parts.push(`跨度 ${formatDuration(Math.round(Number(row.spanMs) / 1000))}`);
    }
    return `
      <div class="coverage-alert" data-tone="${tone}">
        <strong>${escapeHtml(headline)} · ${escapeHtml(truncateLabel(row.title || "Untitled session", 34))}</strong>
        <small>${escapeHtml(parts.join(" · ") || "暂无更多信息")}</small>
      </div>
    `;
  }).join("");
}

function renderActivityRows(rows) {
  const maxTokens = rows.reduce((max, row) => Math.max(max, Math.max(0, Number(row.totalTokens) || 0)), 0) || 1;
  return rows.map((row) => {
    const ratio = Math.max(0, Math.min(100, ((Number(row.totalTokens) || 0) / maxTokens) * 100));
    return `
      <div class="activity-row">
        <strong>${escapeHtml(row.label || "--")}</strong>
        <div class="activity-bar"><span style="--activity-ratio:${ratio}%"></span></div>
        <small>${escapeHtml(formatToken(row.totalTokens || 0))}</small>
      </div>
    `;
  }).join("");
}

function renderActivityDayRows(rows, selectedDateKey) {
  const maxTokens = rows.reduce((max, row) => Math.max(max, Math.max(0, Number(row.totalTokens) || 0)), 0) || 1;
  return rows.map((row) => {
    const ratio = Math.max(0, Math.min(100, ((Number(row.totalTokens) || 0) / maxTokens) * 100));
    const active = row.dateKey === selectedDateKey;
    return `
      <button class="activity-row activity-day-row${active ? " is-active" : ""}" data-date-key="${escapeHtml(row.dateKey || "")}" aria-pressed="${active ? "true" : "false"}" type="button" title="查看 ${escapeHtml(row.fullLabel || row.label || "--")} 的小时用量">
        <span class="activity-day-label">
          <strong>${escapeHtml(row.label || "--")}</strong>
          <em>${escapeHtml(row.dateLabel || "--")}</em>
        </span>
        <div class="activity-bar"><span style="--activity-ratio:${ratio}%"></span></div>
        <small>${escapeHtml(formatToken(row.totalTokens || 0))}</small>
      </button>
    `;
  }).join("");
}

function renderActivityPattern(data) {
  const merged = data && data.merged ? data.merged : {};
  const pattern = merged.activityPattern || {};
  const monthlyHours = Array.isArray(pattern.hours) ? pattern.hours : [];
  const recentDays = Array.isArray(pattern.recentDays) ? pattern.recentDays : [];
  const dayHours = pattern.dayHours && typeof pattern.dayHours === "object" ? pattern.dayHours : {};
  const latestDateKey = recentDays.length ? recentDays[recentDays.length - 1].dateKey : pattern.latestDateKey || null;
  if (!activitySelectedDateKey || !recentDays.some((row) => row.dateKey === activitySelectedDateKey)) {
    activitySelectedDateKey = latestDateKey;
  }
  const selectedDay = recentDays.find((row) => row.dateKey === activitySelectedDateKey) || pattern.latestDay || null;
  const hours = selectedDay && Array.isArray(dayHours[selectedDay.dateKey]) ? dayHours[selectedDay.dateKey] : [];
  const peakHour = hours.length
    ? hours.slice().sort((a, b) => (Number(b.totalTokens) || 0) - (Number(a.totalTokens) || 0))[0] || null
    : null;
  const peakWeekday = selectedDay || null;
  const totalTokens = Math.max(0, Number(pattern.totalTokens) || 0);
  const nightShare = Number(pattern.nightShare);
  const selectedDayTokens = Math.max(0, Number(selectedDay && selectedDay.totalTokens) || 0);
  const selectedDateText = selectedDay ? `${selectedDay.weekdayLabel} ${selectedDay.dateLabel}` : "--";
  const usingLatestDate = Boolean(selectedDay && latestDateKey && selectedDay.dateKey === latestDateKey);

  setText(el.activitySource, `来源 ${sourceLabel(merged.sources && merged.sources.activityPattern)}`);
  setText(el.activityMirror, totalTokens ? `${usingLatestDate ? "最新" : "已选"} ${selectedDateText} · 本月北京时间 ${formatToken(totalTokens)}` : "最新日期");
  setText(el.activityPeakHourValue, peakHour ? `${peakHour.label}` : "--");
  setText(el.activityPeakHourMeta, peakHour ? `${formatToken(peakHour.totalTokens || 0)} · ${selectedDateText} 最活跃小时` : "暂无小时分布");
  setText(el.activityPeakWeekdayValue, peakWeekday ? selectedDateText : "--");
  setText(el.activityPeakWeekdayMeta, peakWeekday ? `${formatToken(selectedDayTokens)} · ${usingLatestDate ? "默认最新日期" : "当前选中日期"}` : "暂无日期分布");
  setText(el.activityNightShareValue, Number.isFinite(nightShare) ? formatRate(nightShare * 100) : "--");
  setText(el.activityNightShareMeta, "北京时间 22:00-05:59");
  setText(el.activityHourMeta, peakHour ? `${selectedDateText} · 峰值 ${peakHour.label}` : "暂无数据");
  setText(el.activityWeekdayMeta, selectedDay ? `${usingLatestDate ? "默认最新日期" : `已选 ${selectedDateText}`} · 点击切换` : "暂无数据");

  if (!totalTokens || !monthlyHours.length || !recentDays.length || !hours.length) {
    el.activityHours.innerHTML = `<div class="coverage-empty">本月暂无活跃时段数据</div>`;
    el.activityWeekdays.innerHTML = `<div class="coverage-empty">本月暂无最近日期分布数据</div>`;
    return;
  }

  el.activityHours.innerHTML = renderActivityRows(hours);
  el.activityWeekdays.innerHTML = renderActivityDayRows(recentDays, activitySelectedDateKey);
}

function formatHeatmapRange(startDate, endDate) {
  if (!startDate || !endDate) {
    return "--";
  }
  return `${startDate.replace(/-/g, "/")} - ${endDate.replace(/-/g, "/")}`;
}

function heatmapLevel(intensity, tokens) {
  if (!tokens || intensity <= 0) {
    return 0;
  }
  if (intensity >= 0.8) {
    return 4;
  }
  if (intensity >= 0.55) {
    return 3;
  }
  if (intensity >= 0.3) {
    return 2;
  }
  return 1;
}

function renderHeatmap(data) {
  const merged = data && data.merged ? data.merged : {};
  const heatmap = merged.heatmap || {};
  const days = Array.isArray(heatmap.days) ? heatmap.days : [];
  setText(el.heatmapSource, `来源 ${sourceLabel(merged.sources && merged.sources.heatmap)}`);
  setText(el.heatmapMirror, `活跃 ${formatInteger(heatmap.activeDays || 0)} / ${formatInteger(heatmap.totalDays || 0)} 天`);
  setText(el.heatmapActiveDays, formatInteger(heatmap.activeDays || 0));
  setText(el.heatmapActiveMeta, `总量 ${formatToken(heatmap.totalTokens || 0)}`);
  setText(el.heatmapPeakDay, formatToken(heatmap.maxDayTokens || 0));
  setText(el.heatmapPeakMeta, heatmap.endDate ? `最近 ${heatmap.endDate}` : "暂无官方日桶");
  setText(el.heatmapRange, heatmap.startDate && heatmap.endDate ? `${heatmap.startDate.slice(5).replace("-", "/")} - ${heatmap.endDate.slice(5).replace("-", "/")}` : "--");
  setText(el.heatmapRangeMeta, heatmap.startDate && heatmap.endDate ? formatHeatmapRange(heatmap.startDate, heatmap.endDate) : "等待官方日桶");

  if (!days.length) {
    el.heatmapGrid.innerHTML = `<div class="heatmap-empty">暂无官方日桶数据</div>`;
    return;
  }

  const firstWeekday = Math.max(0, Math.min(6, Number(days[0].weekday) || 0));
  const blanks = Array.from({ length: firstWeekday }, (_, index) => `<span class="heatmap-cell heatmap-cell-empty" aria-hidden="true" data-index="${index}"></span>`);
  const cells = days.map((day) => {
    const level = heatmapLevel(Number(day.intensity) || 0, Number(day.tokens) || 0);
    return `<span class="heatmap-cell heatmap-level-${level}" title="${escapeHtml(day.date)} · ${escapeHtml(formatToken(day.tokens || 0))}" data-date="${escapeHtml(day.date)}" data-tokens="${Number(day.tokens) || 0}"></span>`;
  });
  el.heatmapGrid.innerHTML = `${blanks.join("")}${cells.join("")}`;
}

function syncTrendControls() {
  [
    el.trendGranularityDay,
    el.trendGranularityWeek,
    el.trendGranularityMonth,
    el.trendGranularityYear
  ].forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.granularity === trendState.granularity ? "true" : "false");
  });
}

function hideChartTooltip() {
  el.chartTooltip.hidden = true;
}

function trendStackValues(row) {
  const total = Math.max(0, Number(row && row.totalTokens) || 0);
  const cached = Math.max(0, Number(row && row.cachedTokens) || 0);
  const input = Math.max(0, (Number(row && row.inputTokens) || 0) - cached);
  const output = Math.max(0, Number(row && row.outputTokens) || 0);
  const stackSum = input + cached + output;
  if (!stackSum) {
    return { total, input: 0, cached: 0, output: 0 };
  }
  return { total, input, cached, output };
}

function trendDisplayRatios(stack) {
  const parts = [
    { key: "input", value: stack.input },
    { key: "cached", value: stack.cached },
    { key: "output", value: stack.output }
  ].filter((part) => part.value > 0);
  if (!parts.length) {
    return { hasBreakdown: false, input: 0, cached: 0, output: 0 };
  }
  const weighted = parts.map((part) => ({ key: part.key, weight: Math.pow(part.value, 0.42) }));
  const weightSum = weighted.reduce((sum, part) => sum + part.weight, 0) || 1;
  const minVisibleRatio = parts.length === 1 ? 1 : 0.12;
  const preliminary = weighted.map((part) => ({
    key: part.key,
    ratio: Math.max(minVisibleRatio, part.weight / weightSum)
  }));
  const ratioSum = preliminary.reduce((sum, part) => sum + part.ratio, 0) || 1;
  const normalized = Object.fromEntries(preliminary.map((part) => [part.key, part.ratio / ratioSum]));
  return {
    hasBreakdown: true,
    input: normalized.input || 0,
    cached: normalized.cached || 0,
    output: normalized.output || 0
  };
}

function renderTrendSegments(stack) {
  const display = trendDisplayRatios(stack);
  if (!display.hasBreakdown) {
    return `<span class="trend-segment trend-segment-total" style="--segment-ratio:1"></span>`;
  }
  const segments = [];
  if (display.output > 0) {
    segments.push(`<span class="trend-segment trend-segment-output" style="--segment-ratio:${display.output}"></span>`);
  }
  if (display.input > 0) {
    segments.push(`<span class="trend-segment trend-segment-input" style="--segment-ratio:${display.input}"></span>`);
  }
  if (display.cached > 0) {
    segments.push(`<span class="trend-segment trend-segment-cached" style="--segment-ratio:${display.cached}"></span>`);
  }
  return segments.join("");
}

function trendSourceSummary(data, granularity) {
  const scope = trendScopeEntry(data);
  if (scope) {
    return `${trendGranularityLabel(granularity)} · ${trendWindowLabel(granularity)} · ${trendScopeTypeLabel(trendState.scopeType)} ${scope.label || trendState.scopeId} · 来源 ${sourceLabel(scope.source)}`;
  }
  const trend = data && data.merged ? data.merged.trend : null;
  const sourceRow = trend && trend.sources ? trend.sources[granularity] : null;
  const totalSource = sourceRow && sourceRow.total ? sourceLabel(sourceRow.total) : "--";
  const breakdownSource = sourceRow && sourceRow.input ? sourceLabel(sourceRow.input) : "--";
  return `${trendGranularityLabel(granularity)} · ${trendWindowLabel(granularity)} · 总量${totalSource} / 拆分${breakdownSource}`;
}

function positionChartTooltip(clientX, targetRect) {
  const wrapRect = el.trendChartWrap.getBoundingClientRect();
  const tooltipRect = el.chartTooltip.getBoundingClientRect();
  const centerX = targetRect
    ? targetRect.left - wrapRect.left + targetRect.width / 2
    : clientX - wrapRect.left;
  const left = Math.max(8, Math.min(wrapRect.width - tooltipRect.width - 8, centerX - tooltipRect.width / 2));
  const topBase = targetRect ? targetRect.top - wrapRect.top : wrapRect.height - 110;
  const top = Math.max(8, topBase - tooltipRect.height - 10);
  el.chartTooltip.style.left = `${left}px`;
  el.chartTooltip.style.top = `${top}px`;
}

function showChartTooltip(row, clientX, targetRect) {
  const stack = trendStackValues(row);
  const hasBreakdown = stack.input > 0 || stack.cached > 0 || stack.output > 0;
  setText(el.chartTooltipTitle, row.fullLabel || row.label || "--");
  setText(el.chartTooltipTotal, `总量 ${formatToken(stack.total)}`);
  setText(el.chartTooltipInput, `输入 ${hasBreakdown ? formatToken(stack.input) : "--"}`);
  setText(el.chartTooltipOutput, `输出 ${hasBreakdown ? formatToken(stack.output) : "--"}`);
  setText(el.chartTooltipCached, `缓存 ${hasBreakdown ? formatToken(stack.cached) : "--"}`);
  el.chartTooltip.hidden = false;
  positionChartTooltip(clientX, targetRect);
}

function renderTrend(data) {
  syncTrendControls();
  const scope = trendScopeEntry(data);
  if (trendState.scopeType !== "all" && !scope) {
    trendState.scopeType = "all";
    trendState.scopeId = null;
  }
  setText(el.trendScopeLabel, currentTrendScopeLabel(data));
  syncScopedRowState();
  const trend = data && data.merged ? data.merged.trend : null;
  const selectedScope = trendScopeEntry(data);
  const scopedRows = selectedScope
    && selectedScope.metrics
    && selectedScope.metrics.total
    && Array.isArray(selectedScope.metrics.total[trendState.granularity])
    ? selectedScope.metrics.total[trendState.granularity]
    : null;
  const rows = scopedRows
    ? sliceTrendRows(scopedRows, trendState.granularity)
    : trend
      && trend.metrics
      && trend.metrics.total
      && Array.isArray(trend.metrics.total[trendState.granularity])
      ? sliceTrendRows(trend.metrics.total[trendState.granularity], trendState.granularity)
      : [];
  setText(el.trendSource, trendSourceSummary(data, trendState.granularity));

  if (!rows.length) {
    el.trendChart.innerHTML = `<div class="trend-bar-empty">暂无趋势数据</div>`;
    hideChartTooltip();
    return;
  }

  const maxValue = Math.max(...rows.map((row) => Math.max(0, Number(row.totalTokens) || 0)), 1);
  el.trendChart.innerHTML = rows.map((row) => {
    const ratio = Math.max(0, (Number(row.totalTokens) || 0) / maxValue);
    const stack = trendStackValues(row);
    return `
      <div class="trend-bar" data-key="${escapeHtml(row.key || row.label || "")}" style="--bar-ratio:${ratio}">
        <div class="trend-bar-stack">
          ${renderTrendSegments(stack)}
        </div>
        <span class="trend-bar-label">${escapeHtml(row.label || "--")}</span>
      </div>
    `;
  }).join("");

  const bars = [...el.trendChart.querySelectorAll(".trend-bar")];
  let activeIndex = -1;

  function activateIndex(index, clientX) {
    if (!bars.length || index < 0 || index >= bars.length) {
      return;
    }
    if (activeIndex !== index) {
      bars.forEach((bar, barIndex) => {
        bar.classList.toggle("is-active", barIndex === index);
      });
      activeIndex = index;
    }
    showChartTooltip(rows[index], clientX, bars[index].getBoundingClientRect());
  }

  function nearestIndex(clientX) {
    let foundIndex = 0;
    let minDistance = Number.POSITIVE_INFINITY;
    bars.forEach((bar, index) => {
      const rect = bar.getBoundingClientRect();
      const distance = Math.abs(clientX - (rect.left + rect.width / 2));
      if (distance < minDistance) {
        minDistance = distance;
        foundIndex = index;
      }
    });
    return foundIndex;
  }

  function clearActiveState() {
    bars.forEach((bar) => bar.classList.remove("is-active"));
    activeIndex = -1;
    hideChartTooltip();
  }

  function handlePointer(clientX) {
    activateIndex(nearestIndex(clientX), clientX);
  }

  el.trendChartWrap.onpointerenter = (event) => handlePointer(event.clientX);
  el.trendChartWrap.onpointermove = (event) => handlePointer(event.clientX);
  el.trendChartWrap.onclick = (event) => handlePointer(event.clientX);
  el.trendChartWrap.onpointerleave = clearActiveState;

  bars.forEach((bar, index) => {
    bar.onpointerenter = (event) => activateIndex(index, event.clientX);
    bar.onclick = (event) => activateIndex(index, event.clientX);
    bar.onfocus = () => {
      const rect = bar.getBoundingClientRect();
      activateIndex(index, rect.left + rect.width / 2);
    };
    bar.onblur = clearActiveState;
  });
}

function renderSessions(data) {
  const rows = data && data.merged && Array.isArray(data.merged.topSessions) ? data.merged.topSessions : [];
  if (!rows.length) {
    el.sessionList.innerHTML = `<div class="session-row"><div class="session-title"><strong>暂无会话数据</strong><small>等待采集器生成样本</small></div><strong>--</strong></div>`;
    return;
  }
  el.sessionList.innerHTML = rows.slice(0, 8).map((row) => `
    <div class="session-row">
      <div class="session-title">
        <strong>${sessionDeepLink(row.id) ? `<a class="session-link" href="${escapeHtml(sessionDeepLink(row.id))}">${escapeHtml(row.title || "Untitled session")}</a>` : escapeHtml(row.title || "Untitled session")}</strong>
        <small>
          <span>${escapeHtml(row.category || "其他")} · ${escapeHtml(row.project || row.cwdDisplay || row.cwd || "")} · ${escapeHtml(row.model || "未识别")}${row.spanMs ? ` · ${escapeHtml(formatDuration(Math.round(Number(row.spanMs) / 1000)))}` : ""}</span>
          ${row.classificationReason ? `<span class="session-reason-chip" data-tooltip="${escapeHtml(row.classificationReason)}">分类依据</span>` : ""}
        </small>
        ${row.hasBreakdown ? `
          <small class="session-breakdown">
            <span>输入 ${escapeHtml(formatToken(row.freshInputTokens || 0))}</span>
            <span>输出 ${escapeHtml(formatToken(row.outputTokens || 0))}</span>
            <span>缓存 ${escapeHtml(formatToken(row.cachedTokens || 0))}</span>
          </small>
        ` : `
          <small class="session-breakdown session-note">
            <span>仅有总量，缺少输入 / 输出 / 缓存拆分样本</span>
          </small>
        `}
        ${row.toolCalls ? `
          <small class="session-breakdown">
            <span>${escapeHtml(row.toolBucket || "工具调用")} ${escapeHtml(formatInteger(row.toolCalls || 0))} 次</span>
            ${(Array.isArray(row.topTools) ? row.topTools : []).slice(0, 2).map((tool) => `<span>${escapeHtml(tool.label || "未识别")} ${escapeHtml(formatInteger(tool.calls || 0))}</span>`).join("")}
          </small>
        ` : ""}
      </div>
      <strong>${formatToken(row.totalTokens)}</strong>
    </div>
  `).join("");
}

function scheduleSectionAnimations(data, delays) {
  clearScheduledAnimations();
  scheduleAnimation((delays.topGrid || 0) + 180, () => animateQuota(data));
}

async function loadSettings() {
  const response = await fetch(`/api/settings?ts=${Date.now()}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

async function saveSettings(settingsPatch) {
  const response = await fetch(`/api/settings?ts=${Date.now()}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(settingsPatch)
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error || `HTTP ${response.status}`);
  }
  return payload;
}

async function initializeData() {
  const response = await fetch(`/api/initialize?ts=${Date.now()}`, {
    method: "POST"
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error || `HTTP ${response.status}`);
  }
  return payload;
}

async function pruneArchive() {
  const response = await fetch(`/api/archive/prune?ts=${Date.now()}`, {
    method: "POST"
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error || `HTTP ${response.status}`);
  }
  return payload;
}

async function vacuumArchive() {
  const response = await fetch(`/api/archive/vacuum?ts=${Date.now()}`, {
    method: "POST"
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error || `HTTP ${response.status}`);
  }
  return payload;
}

async function resetArchive() {
  const response = await fetch(`/api/archive/reset?ts=${Date.now()}`, {
    method: "POST"
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error || `HTTP ${response.status}`);
  }
  return payload;
}

function setSettingsStatus(text, tone) {
  setText(el.settingsStatus, text);
  el.settingsStatus.dataset.tone = tone || "muted";
}

function toggleExportMenu(open) {
  exportMenuOpen = Boolean(open) && !requiresInitialization;
  el.exportMenu.hidden = !exportMenuOpen;
  el.exportButton.setAttribute("aria-expanded", exportMenuOpen ? "true" : "false");
  document.body.classList.toggle("export-menu-open", exportMenuOpen);
}

function closeExportMenu() {
  toggleExportMenu(false);
}

function triggerDownload(url) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "";
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function currentDateOnly(daysOffset = 0) {
  const now = new Date();
  const shifted = new Date(now.getTime() + daysOffset * 24 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function promptDateRange() {
  const from = window.prompt("开始日期（YYYY-MM-DD）", currentDateOnly(-30));
  if (from == null) {
    return null;
  }
  const to = window.prompt("结束日期（YYYY-MM-DD）", currentDateOnly(0));
  if (to == null) {
    return null;
  }
  const pattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!pattern.test(from.trim()) || !pattern.test(to.trim())) {
    window.alert("日期格式不正确，请使用 YYYY-MM-DD");
    return null;
  }
  return {
    from: from.trim(),
    to: to.trim()
  };
}

function buildCurrentViewQuery() {
  const params = new URLSearchParams();
  params.set("force", "1");
  params.set("ts", String(Date.now()));
  params.set("granularity", trendState.granularity || "day");
  params.set("trendScopeType", trendState.scopeType || "all");
  if (trendState.scopeId) {
    params.set("trendScopeId", trendState.scopeId);
  }
  if (toolScopeId) {
    params.set("toolScopeId", toolScopeId);
  }
  return params.toString();
}

function buildScopedExportQuery(type) {
  const params = new URLSearchParams();
  params.set("ts", String(Date.now()));
  if (trendState.scopeType === type && trendState.scopeId) {
    params.set("id", trendState.scopeId);
  }
  return params.toString();
}

function applyInitializationMode(settings) {
  requiresInitialization = Boolean(settings && settings.initialized === false);
  document.body.classList.toggle("requires-initialization", requiresInitialization);
  el.settingsCloseButton.hidden = requiresInitialization;
  el.dismissSettingsButton.hidden = requiresInitialization;
  el.refreshButton.disabled = requiresInitialization;
  el.exportButton.disabled = requiresInitialization;
  if (requiresInitialization) {
    closeExportMenu();
  }
  setText(
    el.initializeHint,
    requiresInitialization
      ? "首次使用必须先执行初始化，生成首批缓存和看板数据。"
      : "新安装后可先执行一次完整采集，生成本地缓存和首屏数据。"
  );
}

async function syncSettingsPanel() {
  const settings = await loadSettings();
  applyInitializationMode(settings);
  el.refreshMinutesInput.value = String(settings.refreshMinutes || 1);
  el.officialProfileEnabledInput.checked = settings.officialProfileEnabled !== false;
  el.snapshotRetentionDaysInput.value = String(Math.max(0, Number(settings.snapshotRetentionDays) || 0));
  setPollInterval(settings.refreshMinutes || 1);
  const initText = settings.initialized ? "已初始化" : "未初始化";
  const generatedText = settings.generatedAt
    ? `最近更新 ${new Date(settings.generatedAt).toLocaleString()}`
    : "尚未生成缓存";
  const officialText = settings.officialProfileEnabled === false ? "官方数据已关闭" : "官方数据已开启";
  const retentionText = settings.snapshotRetentionDays > 0 ? `快照保留 ${settings.snapshotRetentionDays} 天` : "快照永久保留";
  setSettingsStatus(`${initText} · ${generatedText} · ${officialText} · ${retentionText}`, settings.initialized ? "ok" : "muted");
  return settings;
}

function toggleSettingsModal(open) {
  if (!open && requiresInitialization) {
    return;
  }
  if (open) {
    closeExportMenu();
  }
  el.settingsModal.hidden = !open;
  el.settingsModal.setAttribute("aria-hidden", open ? "false" : "true");
  document.body.classList.toggle("modal-open", open);
  if (open) {
    syncSettingsPanel().catch((error) => {
      setSettingsStatus(`读取设置失败：${error.message}`, "error");
    });
  }
}

function closeSettingsModal() {
  toggleSettingsModal(false);
}

async function loadData(forceCollect = false) {
  const response = await fetch(`/api/data?ts=${Date.now()}${forceCollect ? "&force=1" : ""}`);
  if (response.status === 409) {
    const payload = await response.json();
    const error = new Error(payload.error || "Dashboard not initialized");
    error.code = payload.code || "NOT_INITIALIZED";
    throw error;
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

async function refreshData(forceCollect = false) {
  pendingRefreshRequested = true;
  pendingRefreshForceCollect = pendingRefreshForceCollect || forceCollect;

  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    const minLoadingDuration = 620;
    setLoading(true);
    el.refreshButton.disabled = true;

    try {
      while (pendingRefreshRequested) {
        const currentForceCollect = pendingRefreshForceCollect;
        pendingRefreshRequested = false;
        pendingRefreshForceCollect = false;
        const loadingStartedAt = performance.now();
        let data;
        clearScheduledAnimations();

        try {
          data = await loadData(currentForceCollect);
          latestPayload = data;
          renderQuota(data);
          renderLimitPanel(data);
          renderTokenPanel(data);
          renderCategories(data);
          renderCacheEfficiency(data);
          renderModels(data);
          renderProjects(data);
          renderToolUsage(data);
          renderReconciliation(data);
          renderArchiveStatus(data);
          renderCoverageTrend(data);
          renderVolatilityTrend(data);
          renderSessionStats(data);
          renderActivityPattern(data);
          renderHeatmap(data);
          renderTrend(data);
          renderSessions(data);
          setText(el.lastUpdated, data.generatedAt ? `更新 ${new Date(data.generatedAt).toLocaleString()}` : "--");
        } catch (error) {
          if (error && error.code === "NOT_INITIALIZED") {
            setText(el.lastUpdated, "等待初始化");
            setSettingsStatus("首次使用请先执行初始化。", "muted");
            toggleSettingsModal(true);
          } else {
            setText(el.lastUpdated, `读取失败：${error.message}`);
          }
        }

        const elapsed = performance.now() - loadingStartedAt;
        if (elapsed < minLoadingDuration) {
          await new Promise((resolve) => window.setTimeout(resolve, minLoadingDuration - elapsed));
        }

        scheduleNextRefreshCountdown();
        const delays = runEntranceAnimation();
        if (typeof data !== "undefined") {
          scheduleSectionAnimations(data, delays);
        }
      }
    } finally {
      activeRefreshPromise = null;
      el.refreshButton.disabled = requiresInitialization;
      setLoading(false);
    }
  })();

  return activeRefreshPromise;
}

el.refreshButton.addEventListener("click", () => refreshData(true));
el.exportButton.addEventListener("click", () => {
  toggleExportMenu(!exportMenuOpen);
});
el.exportCurrentButton.addEventListener("click", () => {
  closeExportMenu();
  triggerDownload(`/api/export/current.json?force=1&ts=${Date.now()}`);
});
el.exportCurrentViewButton.addEventListener("click", () => {
  closeExportMenu();
  triggerDownload(`/api/export/view.json?${buildCurrentViewQuery()}`);
});
el.exportModelsButton.addEventListener("click", () => {
  closeExportMenu();
  triggerDownload(`/api/export/models.json?${buildScopedExportQuery("model")}`);
});
el.exportProjectsButton.addEventListener("click", () => {
  closeExportMenu();
  triggerDownload(`/api/export/projects.json?${buildScopedExportQuery("project")}`);
});
el.exportHistoryButton.addEventListener("click", () => {
  closeExportMenu();
  triggerDownload(`/api/export/history.csv?limit=1000&ts=${Date.now()}`);
});
el.exportHistoryRangeButton.addEventListener("click", () => {
  closeExportMenu();
  const range = promptDateRange();
  if (!range) {
    return;
  }
  triggerDownload(`/api/export/history.csv?limit=5000&from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}&ts=${Date.now()}`);
});
el.exportArchiveSummaryButton.addEventListener("click", () => {
  closeExportMenu();
  triggerDownload(`/api/export/archive-summary.json?ts=${Date.now()}`);
});
el.exportHistoryJsonButton.addEventListener("click", () => {
  closeExportMenu();
  triggerDownload(`/api/export/history.json?limit=1000&ts=${Date.now()}`);
});
el.exportHistoryRangeJsonButton.addEventListener("click", () => {
  closeExportMenu();
  const range = promptDateRange();
  if (!range) {
    return;
  }
  triggerDownload(`/api/export/history.json?limit=5000&from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}&ts=${Date.now()}`);
});
el.settingsButton.addEventListener("click", () => toggleSettingsModal(true));
el.trendScopeReset.addEventListener("click", () => {
  trendState.scopeType = "all";
  trendState.scopeId = null;
  if (latestPayload) {
    renderTrend(latestPayload);
  }
});
el.settingsCloseButton.addEventListener("click", closeSettingsModal);
el.dismissSettingsButton.addEventListener("click", closeSettingsModal);
el.settingsModal.addEventListener("click", (event) => {
  if (event.target === el.settingsModal && !requiresInitialization) {
    closeSettingsModal();
  }
});
document.addEventListener("click", (event) => {
  if (!exportMenuOpen) {
    return;
  }
  if (event.target === el.exportButton || el.exportButton.contains(event.target)) {
    return;
  }
  if (event.target === el.exportMenu || el.exportMenu.contains(event.target)) {
    return;
  }
  closeExportMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && exportMenuOpen) {
    closeExportMenu();
    return;
  }
  if (event.key === "Escape" && !el.settingsModal.hidden && !requiresInitialization) {
    closeSettingsModal();
  }
});

el.modelTable.addEventListener("click", (event) => {
  const button = event.target.closest(".model-row[data-scope-id]");
  if (!button) {
    return;
  }
  toggleTrendScope("model", button.dataset.scopeId);
});

el.projectTable.addEventListener("click", (event) => {
  const button = event.target.closest(".project-row[data-scope-id]");
  if (!button) {
    return;
  }
  toggleTrendScope("project", button.dataset.scopeId);
});

el.toolTable.addEventListener("click", (event) => {
  const button = event.target.closest(".tool-row[data-tool-id]");
  if (!button) {
    return;
  }
  toolScopeId = toolScopeId === button.dataset.toolId ? null : button.dataset.toolId;
  if (latestPayload) {
    renderToolUsage(latestPayload);
    renderCoverageTrend(latestPayload);
    renderVolatilityTrend(latestPayload);
  }
});

el.activityWeekdays.addEventListener("click", (event) => {
  const button = event.target.closest(".activity-day-row[data-date-key]");
  if (!button) {
    return;
  }
  activitySelectedDateKey = button.dataset.dateKey || null;
  if (latestPayload) {
    renderActivityPattern(latestPayload);
  }
});

function toggleTrendScope(scopeType, scopeId) {
  if (!scopeType || !scopeId) {
    return;
  }
  if (trendState.scopeType === scopeType && trendState.scopeId === scopeId) {
    trendState.scopeType = "all";
    trendState.scopeId = null;
  } else {
    trendState.scopeType = scopeType;
    trendState.scopeId = scopeId;
  }
  if (latestPayload) {
    renderTrend(latestPayload);
  }
}

el.saveSettingsButton.addEventListener("click", async () => {
  const minutes = Math.max(1, Number(el.refreshMinutesInput.value) || 1);
  const officialProfileEnabled = Boolean(el.officialProfileEnabledInput.checked);
  const snapshotRetentionDays = Math.max(0, Number(el.snapshotRetentionDaysInput.value) || 0);
  el.saveSettingsButton.disabled = true;
  setSettingsStatus("正在保存设置...", "muted");
  try {
    const result = await saveSettings({
      refreshMinutes: minutes,
      officialProfileEnabled,
      snapshotRetentionDays
    });
    setPollInterval(result.refreshMinutes || minutes);
    const officialText = result.officialProfileEnabled === false ? "官方数据已关闭" : "官方数据已开启";
    const retentionText = result.snapshotRetentionDays > 0 ? `快照保留 ${result.snapshotRetentionDays} 天` : "快照永久保留";
    setSettingsStatus(`已保存，每 ${result.refreshMinutes || minutes} 分钟更新一次 · ${officialText} · ${retentionText}`, "ok");
    await refreshData(true);
    closeSettingsModal();
  } catch (error) {
    setSettingsStatus(`保存失败：${error.message}`, "error");
  } finally {
    el.saveSettingsButton.disabled = false;
  }
});

el.initializeButton.addEventListener("click", async () => {
  el.initializeButton.disabled = true;
  setSettingsStatus("正在执行初始化采集...", "muted");
  try {
    await initializeData();
    setSettingsStatus("初始化完成，已生成首批缓存数据", "ok");
    requiresInitialization = false;
    document.body.classList.remove("requires-initialization");
    await refreshData(true);
    await syncSettingsPanel();
    closeSettingsModal();
  } catch (error) {
    setSettingsStatus(`初始化失败：${error.message}`, "error");
  } finally {
    el.initializeButton.disabled = false;
  }
});

el.archivePruneButton.addEventListener("click", async () => {
  el.archivePruneButton.disabled = true;
  el.archiveVacuumButton.disabled = true;
  el.archiveResetButton.disabled = true;
  setText(el.archivePruneMeta, "正在清理超期快照...");
  try {
    const result = await pruneArchive();
    setText(
      el.archivePruneMeta,
      result.retentionDays > 0
        ? `已清理 ${formatInteger(result.pruned || 0)} 条，当前保留 ${result.retentionDays} 天`
        : "当前为永久保留，未执行清理"
    );
    await refreshData(true);
  } catch (error) {
    setText(el.archivePruneMeta, `清理失败：${error.message}`);
  } finally {
    if (latestPayload) {
      renderArchiveStatus(latestPayload);
    }
  }
});

el.archiveVacuumButton.addEventListener("click", async () => {
  el.archivePruneButton.disabled = true;
  el.archiveVacuumButton.disabled = true;
  el.archiveResetButton.disabled = true;
  setText(el.archivePruneMeta, "正在压缩归档库...");
  try {
    const result = await vacuumArchive();
    setText(
      el.archivePruneMeta,
      `已压缩归档，释放 ${formatBytes(result.reclaimedBytes || 0)}`
    );
    await refreshData(true);
  } catch (error) {
    setText(el.archivePruneMeta, `压缩失败：${error.message}`);
  } finally {
    if (latestPayload) {
      renderArchiveStatus(latestPayload);
    }
  }
});

el.archiveResetButton.addEventListener("click", async () => {
  const confirmed = window.confirm("将清空本地历史归档快照。当前看板会在下一次采集后重新生成新的归档记录。是否继续？");
  if (!confirmed) {
    return;
  }
  el.archivePruneButton.disabled = true;
  el.archiveVacuumButton.disabled = true;
  el.archiveResetButton.disabled = true;
  setText(el.archivePruneMeta, "正在清空归档库...");
  try {
    const result = await resetArchive();
    setText(el.archivePruneMeta, `已清空 ${formatInteger(result.deleted || 0)} 条归档快照`);
    await refreshData(true);
  } catch (error) {
    setText(el.archivePruneMeta, `清空失败：${error.message}`);
  } finally {
    if (latestPayload) {
      renderArchiveStatus(latestPayload);
    }
  }
});

[
  el.trendGranularityDay,
  el.trendGranularityWeek,
  el.trendGranularityMonth,
  el.trendGranularityYear
].forEach((button) => {
  button.addEventListener("click", () => {
    trendState.granularity = button.dataset.granularity;
    if (latestPayload) {
      renderTrend(latestPayload);
    }
  });
});

[
  [el.quotaModeGeneral, "general"],
  [el.quotaModeSpark, "spark"]
].forEach(([button, mode]) => {
  button.addEventListener("click", () => {
    if (quotaMode === mode) {
      return;
    }
    quotaMode = mode;
    if (latestPayload) {
      renderQuota(latestPayload);
      animateQuota(latestPayload);
    }
  });
});

async function bootstrap() {
  closeSettingsModal();
  let settings = null;
  try {
    settings = await syncSettingsPanel();
  } catch {
    // Ignore settings bootstrap failures and still try to load dashboard data.
  }
  if (settings && settings.initialized === false) {
    setText(el.lastUpdated, "等待初始化");
    toggleSettingsModal(true);
    return;
  }
  await refreshData(false);
}

bootstrap();
