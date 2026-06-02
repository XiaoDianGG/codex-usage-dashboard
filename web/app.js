"use strict";

const ids = [
  "dualRing",
  "appShell",
  "primaryPercent",
  "secondaryPercent",
  "primaryTime",
  "secondaryTime",
  "primaryRemaining",
  "secondaryRemaining",
  "primaryUsed",
  "secondaryUsed",
  "todayToken",
  "monthInline",
  "sampleCount",
  "tokenSource",
  "todayTotal",
  "todayExact",
  "weekTotal",
  "weekExact",
  "monthTotal",
  "monthExact",
  "allTimeTotal",
  "allTimeExact",
  "previousMonthTotal",
  "previousMonthExact",
  "dialogTotal",
  "cachedTotal",
  "breakdownExact",
  "monthMirror",
  "donutTotal",
  "donutChart",
  "categoryTable",
  "distributionSource",
  "trendPanel",
  "trendSource",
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
  "sessionList",
  "lastUpdated",
  "refreshCountdown",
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
let ringTooltipModel = null;
let ringTooltipBound = false;
let requiresInitialization = false;
let trendState = {
  granularity: "day"
};

function formatInteger(value) {
  return Math.round(Number(value) || 0).toLocaleString("en-US");
}

function formatToken(value) {
  const num = Number(value) || 0;
  if (num >= 100000000) {
    const yi = num / 100000000;
    return `${trimNumber(yi)}亿`;
  }
  if (num >= 10000) {
    const wan = num / 10000;
    return `${trimNumber(wan)}万`;
  }
  return formatInteger(num);
}

function trimNumber(value) {
  if (value >= 10) {
    return value.toFixed(1).replace(/\.0$/, "");
  }
  return value.toFixed(2).replace(/0$/, "").replace(/\.0$/, "");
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

function percent(value) {
  return `${Math.round(Number(value) || 0)}%`;
}

function sourceLabel(source) {
  switch (source) {
    case "official":
      return "官方";
    case "local_fallback":
      return "本地兜底";
    case "local_breakdown":
      return "本地拆分";
    case "archived_official":
      return "官方归档";
    case "local_rate_limits":
      return "本地额度";
    case "available":
      return "可用";
    case "disabled":
      return "已关闭";
    case "unavailable":
      return "不可用";
    default:
      return source || "--";
  }
}

function trendSourceLabel(source) {
  switch (source) {
    case "official":
      return "官方";
    case "local_fallback":
      return "本地兜底";
    case "local_breakdown":
      return "本地";
    default:
      return sourceLabel(source);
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

function sliceTrendRows(rows, granularity) {
  return rows.slice(-trendWindowSize(granularity));
}

function trendStackValues(row) {
  const total = Math.max(0, Number(row && row.totalTokens) || 0);
  const cached = Math.max(0, Number(row && row.cachedTokens) || 0);
  const input = Math.max(0, (Number(row && row.inputTokens) || 0) - cached);
  const output = Math.max(0, Number(row && row.outputTokens) || 0);
  const stackSum = input + cached + output;
  if (!stackSum) {
    return {
      total,
      input: 0,
      cached: 0,
      output: 0,
      inputRatio: 0,
      cachedRatio: 0,
      outputRatio: 0
    };
  }
  return {
    total,
    input,
    cached,
    output,
    inputRatio: input / stackSum,
    cachedRatio: cached / stackSum,
    outputRatio: output / stackSum
  };
}

function trendDisplayRatios(stack) {
  const parts = [
    { key: "input", value: stack.input },
    { key: "cached", value: stack.cached },
    { key: "output", value: stack.output }
  ].filter((part) => part.value > 0);

  if (!parts.length) {
    return { hasBreakdown: false, input: 0, cached: 0, output: 0, total: 1 };
  }

  const weighted = parts.map((part) => ({
    key: part.key,
    weight: Math.pow(part.value, 0.42)
  }));
  const weightSum = weighted.reduce((sum, part) => sum + part.weight, 0) || 1;
  const minVisibleRatio = parts.length === 1 ? 1 : 0.12;
  const preliminary = weighted.map((part) => ({
    key: part.key,
    ratio: Math.max(minVisibleRatio, part.weight / weightSum)
  }));
  const ratioSum = preliminary.reduce((sum, part) => sum + part.ratio, 0) || 1;
  const normalized = Object.fromEntries(
    preliminary.map((part) => [part.key, part.ratio / ratioSum])
  );

  return {
    hasBreakdown: true,
    input: normalized.input || 0,
    cached: normalized.cached || 0,
    output: normalized.output || 0,
    total: 0
  };
}

function trendSourceSummary(data, granularity) {
  const sourceRow = data.timeline && data.timeline.sources ? data.timeline.sources[granularity] : null;
  const totalSource = sourceRow && sourceRow.total ? trendSourceLabel(sourceRow.total) : "--";
  const breakdownSources = ["input", "output", "cached"]
    .map((key) => sourceRow && sourceRow[key] ? sourceRow[key] : null)
    .filter(Boolean);
  const breakdownSource = breakdownSources.length ? trendSourceLabel(breakdownSources[0]) : "--";
  return `${trendGranularityLabel(granularity)} · ${trendWindowLabel(granularity)} · 总量${totalSource} / 拆分${breakdownSource}`;
}

function getLocalMonthTotal(data) {
  if (data && data.localTotals && data.localTotals.month) {
    return Number(data.localTotals.month.total_tokens) || 0;
  }
  if (Array.isArray(data && data.categories)) {
    return data.categories.reduce((sum, row) => sum + (Number(row && row.tokens) || 0), 0);
  }
  return 0;
}

function setText(node, value) {
  if (node) {
    node.textContent = value;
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
    duration: 880
  });
}

function animateRingSequence(primaryTarget, secondaryTarget) {
  const minStart = 1;
  const outer = el.dualRing;

  function write(primaryValue, secondaryValue) {
    outer.style.setProperty("--primary", String(primaryValue));
    outer.style.setProperty("--secondary", String(secondaryValue));
    setText(el.primaryPercent, percent(primaryValue));
    setText(el.secondaryPercent, percent(secondaryValue));
    setText(el.primaryRemaining, percent(primaryValue));
    setText(el.secondaryRemaining, percent(secondaryValue));
    setText(el.primaryUsed, `已用 ${percent(100 - primaryValue)}`);
    setText(el.secondaryUsed, `已用 ${percent(100 - secondaryValue)}`);
  }

  const targets = [
    { primary: minStart, secondary: minStart },
    { primary: 100, secondary: 100 },
    { primary: primaryTarget, secondary: secondaryTarget }
  ];

  let phase = 0;

  return new Promise((resolve) => {
    function runPhase(fromPrimary, fromSecondary, toPrimary, toSecondary, duration, easing, done) {
      const started = performance.now();
      pulseNode(el.primaryPercent);
      pulseNode(el.secondaryPercent);

      function tick(now) {
        const progress = Math.min(1, (now - started) / duration);
        const eased = easing(progress);
        const currentPrimary = fromPrimary + (toPrimary - fromPrimary) * eased;
        const currentSecondary = fromSecondary + (toSecondary - fromSecondary) * eased;
        write(currentPrimary, currentSecondary);
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          write(toPrimary, toSecondary);
          done();
        }
      }

      requestAnimationFrame(tick);
    }

    function next() {
      phase += 1;
      if (phase === 1) {
        runPhase(targets[0].primary, targets[0].secondary, targets[1].primary, targets[1].secondary, 820, easeOutCubic, next);
      } else if (phase === 2) {
        runPhase(targets[1].primary, targets[1].secondary, targets[2].primary, targets[2].secondary, 620, easeInOutCubic, resolve);
      }
    }

    write(minStart, minStart);
    next();
  });
}

function runEntranceAnimation() {
  const plan = [
    { key: "hero", delay: 0, nodes: [...document.querySelectorAll(".hero-panel")] },
    { key: "summaryPrimary", delay: 90, nodes: [...document.querySelectorAll(".summary-grid .metric-card:nth-child(1)")] },
    { key: "summarySecondary", delay: 150, nodes: [...document.querySelectorAll(".summary-grid .metric-card:nth-child(2)")] },
    { key: "summaryToday", delay: 210, nodes: [...document.querySelectorAll(".summary-grid .metric-card:nth-child(3)")] },
    { key: "tokenPanel", delay: 310, nodes: [...document.querySelectorAll("#tokenPanel")] },
    { key: "distributionPanel", delay: 400, nodes: [...document.querySelectorAll("#distributionPanel")] },
    { key: "trendPanel", delay: 480, nodes: [...document.querySelectorAll("#trendPanel")] },
    { key: "sessionsPanel", delay: 570, nodes: [...document.querySelectorAll("#sessionsPanel")] }
  ];

  plan.forEach((entry) => {
    entry.nodes.forEach((node) => {
      node.classList.remove("is-visible");
      node.classList.add("reveal-item");
      node.style.setProperty("--enter-delay", `${entry.delay}ms`);
    });
  });

  requestAnimationFrame(() => {
    plan.forEach((entry) => {
      entry.nodes.forEach((node) => node.classList.add("is-visible"));
    });
  });

  return Object.fromEntries(plan.map((entry) => [entry.key, entry.delay]));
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

function setLoading(loading) {
  el.appShell.dataset.loading = loading ? "true" : "false";
}

function clearScheduledAnimations() {
  while (scheduledTimers.length) {
    window.clearTimeout(scheduledTimers.pop());
  }
}

function renderRefreshCountdown() {
  if (!el.refreshCountdown) {
    return;
  }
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
  countdownTimer = window.setInterval(() => {
    renderRefreshCountdown();
  }, 1000);
  if (resetCountdown) {
    scheduleNextRefreshCountdown(normalized);
  } else {
    renderRefreshCountdown();
  }
}

function scheduleAnimation(delay, fn) {
  const timer = window.setTimeout(fn, delay);
  scheduledTimers.push(timer);
  return timer;
}

function buildRingTooltipModel(data) {
  const primaryQuota = data.quota && data.quota.primary;
  const secondaryQuota = data.quota && data.quota.secondary;
  const primaryUsage = data.quota && data.quota.windowUsage ? data.quota.windowUsage.primary : null;
  const secondaryUsage = data.quota && data.quota.windowUsage ? data.quota.windowUsage.secondary : null;

  return {
    primary: {
      title: "5小时窗口",
      usage: `已消耗 ${formatToken(primaryUsage ? primaryUsage.total_tokens : 0)}`,
      remaining: `剩余 ${percent(primaryQuota ? primaryQuota.remainingPercent : 0)} · 已用 ${percent(primaryQuota ? primaryQuota.usedPercent : 0)}`,
      reset: primaryQuota ? exactDuration(primaryQuota.remainingSeconds) : "--"
    },
    secondary: {
      title: "7天窗口",
      usage: `已消耗 ${formatToken(secondaryUsage ? secondaryUsage.total_tokens : 0)}`,
      remaining: `剩余 ${percent(secondaryQuota ? secondaryQuota.remainingPercent : 0)} · 已用 ${percent(secondaryQuota ? secondaryQuota.usedPercent : 0)}`,
      reset: secondaryQuota ? exactDuration(secondaryQuota.remainingSeconds) : "--"
    }
  };
}

function bindRingTooltip(model) {
  ringTooltipModel = model;

  if (ringTooltipBound) {
    return;
  }

  ringTooltipBound = true;

  const tooltip = document.getElementById("ringTooltip");
  const title = document.getElementById("ringTooltipTitle");
  const usage = document.getElementById("ringTooltipUsage");
  const remaining = document.getElementById("ringTooltipRemaining");
  const reset = document.getElementById("ringTooltipReset");
  const primaryHit = document.getElementById("primaryRingHit");
  const secondaryHit = document.getElementById("secondaryRingHit");
  const ringRoot = document.getElementById("dualRing");

  function show(which, pin = false) {
    const current = ringTooltipModel && ringTooltipModel[which];
    if (!current) {
      return;
    }
    setText(title, current.title);
    setText(usage, current.usage);
    setText(remaining, current.remaining);
    setText(reset, current.reset);
    tooltip.hidden = false;
    tooltip.dataset.mode = which;
    if (pin) {
      tooltip.dataset.pinned = "true";
    } else {
      delete tooltip.dataset.pinned;
    }
  }

  function hide(force = false) {
    if (!force && tooltip.dataset.pinned === "true") {
      return;
    }
    tooltip.hidden = true;
    delete tooltip.dataset.mode;
    delete tooltip.dataset.pinned;
  }

  function toggle(which) {
    if (!tooltip.hidden && tooltip.dataset.mode === which && tooltip.dataset.pinned === "true") {
      hide(true);
      return;
    }
    show(which, true);
  }

  primaryHit.addEventListener("mouseenter", () => show("primary"));
  primaryHit.addEventListener("focus", () => show("primary"));
  primaryHit.addEventListener("click", () => toggle("primary"));
  primaryHit.addEventListener("mouseleave", () => hide());
  primaryHit.addEventListener("blur", () => hide());

  secondaryHit.addEventListener("mouseenter", () => show("secondary"));
  secondaryHit.addEventListener("focus", () => show("secondary"));
  secondaryHit.addEventListener("click", () => toggle("secondary"));
  secondaryHit.addEventListener("mouseleave", () => hide());
  secondaryHit.addEventListener("blur", () => hide());

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (ringRoot && ringRoot.contains(target)) {
      return;
    }
    if (tooltip.contains(target)) {
      return;
    }
    hide(true);
  });
}

function renderQuota(data) {
  const primary = data.quota && data.quota.primary;
  const secondary = data.quota && data.quota.secondary;
  setText(el.primaryTime, primary ? formatDuration(primary.remainingSeconds) : "--");
  setText(el.secondaryTime, secondary ? formatDuration(secondary.remainingSeconds) : "--");
  bindRingTooltip(buildRingTooltipModel(data));
}

function animateQuota(data) {
  const primary = data.quota && data.quota.primary;
  const secondary = data.quota && data.quota.secondary;
  const primaryRemaining = primary ? primary.remainingPercent : 0;
  const secondaryRemaining = secondary ? secondary.remainingPercent : 0;
  animateRingSequence(primaryRemaining, secondaryRemaining);
}

function renderTotals(data) {
  const month = data.totals && data.totals.month ? data.totals.month.total_tokens : 0;
  setText(el.monthInline, `本月 ${formatToken(month)}`);
}

function animateSummaryToday(data) {
  const today = data.localTotals && data.localTotals.today ? data.localTotals.today.total_tokens : 0;
  animateNumber(el.todayToken, today, formatToken, { duration: 960 });
}

function animateTokenTotals(data) {
  const today = data.totals && data.totals.today ? data.totals.today.total_tokens : 0;
  const week = data.totals && data.totals.last7Days ? data.totals.last7Days.total_tokens : 0;
  const month = data.totals && data.totals.month ? data.totals.month.total_tokens : 0;
  const allTime = data.totals && data.totals.allTime ? data.totals.allTime.total_tokens : 0;
  const previousMonth = data.totals && data.totals.previousMonth ? data.totals.previousMonth.total_tokens : 0;
  const dialog = data.breakdown ? data.breakdown.dialog : 0;
  const cached = data.breakdown ? data.breakdown.cached : 0;

  animateCountText(el.sampleCount, data.samples ? data.samples.tokenEvents : 0, "样本");
  animateNumber(el.todayTotal, today, formatToken, { duration: 920 });
  animateNumber(el.todayExact, today, formatInteger, { duration: 860 });
  animateNumber(el.weekTotal, week, formatToken, { duration: 920 });
  animateNumber(el.weekExact, week, formatInteger, { duration: 860 });
  animateNumber(el.monthTotal, month, formatToken, { duration: 920 });
  animateNumber(el.monthExact, month, formatInteger, { duration: 860 });
  animateNumber(el.allTimeTotal, allTime, formatToken, { duration: 980 });
  animateNumber(el.allTimeExact, allTime, formatInteger, { duration: 900 });
  animateNumber(el.previousMonthTotal, previousMonth, formatToken, { duration: 920 });
  animateNumber(el.previousMonthExact, previousMonth, formatInteger, { duration: 860 });
  animateNumber(el.dialogTotal, dialog, formatToken, { duration: 900 });
  animateNumber(el.cachedTotal, cached, formatToken, { duration: 980 });
  setText(el.breakdownExact, "");
}

function animateDistributionTotals(data) {
  const month = getLocalMonthTotal(data);
  setText(el.monthMirror, `本月 ${formatToken(month)}`);
  animateNumber(el.donutTotal, month, formatToken, { duration: 880 });
}

function renderSourceStatus(data) {
  const totals = data.sourceStatus && data.sourceStatus.totals ? data.sourceStatus.totals : {};
  const totalParts = [
    `累计 ${sourceLabel(totals.allTime)}`,
    `近7天 ${sourceLabel(totals.last7Days)}`,
    `本月 ${sourceLabel(totals.month)}`
  ];
  if (totals.today) {
    totalParts.unshift(`今日 ${sourceLabel(totals.today)}`);
  }
  setText(el.tokenSource, totalParts.join(" · "));
  setText(el.trendSource, trendSourceSummary(data, trendState.granularity));
}

function renderCategories(data) {
  const rows = Array.isArray(data.categories) ? data.categories : [];
  const localMonthTotal = getLocalMonthTotal(data);
  setText(el.distributionSource, "用途分类、本月总量和输入/输出/缓存拆分来自本地日志");
  setText(el.monthMirror, `本月 ${formatToken(localMonthTotal)}`);
  setText(el.donutTotal, formatToken(localMonthTotal));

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

function hasTrendBreakdown(stack) {
  return stack.input > 0 || stack.output > 0 || stack.cached > 0;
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
  const hasBreakdown = hasTrendBreakdown(stack);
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
  const rows = data.timeline
    && data.timeline.metrics
    && data.timeline.metrics.total
    && Array.isArray(data.timeline.metrics.total[trendState.granularity])
    ? sliceTrendRows(data.timeline.metrics.total[trendState.granularity], trendState.granularity)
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
  const chartWrap = el.trendChartWrap;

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
      const centerX = rect.left + rect.width / 2;
      const distance = Math.abs(clientX - centerX);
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

  chartWrap.onpointerenter = (event) => {
    handlePointer(event.clientX);
  };
  chartWrap.onpointermove = (event) => {
    handlePointer(event.clientX);
  };
  chartWrap.onclick = (event) => {
    handlePointer(event.clientX);
  };
  chartWrap.onpointerleave = () => {
    clearActiveState();
  };

  bars.forEach((bar, index) => {
    bar.onpointerenter = (event) => activateIndex(index, event.clientX);
    bar.onclick = (event) => activateIndex(index, event.clientX);
    bar.onfocus = () => activateIndex(index, bar.getBoundingClientRect().left + bar.getBoundingClientRect().width / 2);
    bar.onblur = clearActiveState;
  });
}

function renderSessions(data) {
  const rows = Array.isArray(data.topSessions) ? data.topSessions : [];
  if (!rows.length) {
    el.sessionList.innerHTML = `<div class="session-row"><div class="session-title"><strong>暂无会话数据</strong><small>等待采集器生成样本</small></div><strong>--</strong></div>`;
    return;
  }
  el.sessionList.innerHTML = rows.slice(0, 8).map((row) => `
    <div class="session-row">
      <div class="session-title">
        <strong>${escapeHtml(row.title || "Untitled session")}</strong>
        <small>
          <span>${escapeHtml(row.category || "其他")} · ${escapeHtml(row.cwdDisplay || row.cwd || "")}</span>
          ${row.classificationReason ? `<span class="session-reason-chip" data-tooltip="${escapeHtml(row.classificationReason)}">分类依据</span>` : ""}
        </small>
      </div>
      <strong>${formatToken(row.totalTokens)}</strong>
    </div>
  `).join("");
}

function scheduleSectionAnimations(data, delays) {
  clearScheduledAnimations();
  scheduleAnimation((delays.hero || 0) + 160, () => animateQuota(data));
  scheduleAnimation((delays.summaryToday || 0) + 170, () => animateSummaryToday(data));
  scheduleAnimation((delays.tokenPanel || 0) + 180, () => animateTokenTotals(data));
  scheduleAnimation((delays.distributionPanel || 0) + 180, () => animateDistributionTotals(data));
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

function setSettingsStatus(text, tone) {
  setText(el.settingsStatus, text);
  el.settingsStatus.dataset.tone = tone || "muted";
}

function applyInitializationMode(settings) {
  requiresInitialization = Boolean(settings && settings.initialized === false);
  document.body.classList.toggle("requires-initialization", requiresInitialization);
  el.settingsCloseButton.hidden = requiresInitialization;
  el.dismissSettingsButton.hidden = requiresInitialization;
  el.refreshButton.disabled = requiresInitialization;
  if (requiresInitialization) {
    setText(el.initializeHint, "首次使用必须先执行初始化，生成首批缓存和看板数据。");
  } else {
    setText(el.initializeHint, "新安装后可先执行一次完整采集，生成本地缓存和首屏数据。");
  }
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
  const officialText = settings.officialProfileEnabled === false ? "官方校对已关闭" : "官方校对已开启";
  const retentionText = settings.snapshotRetentionDays > 0 ? `快照保留 ${settings.snapshotRetentionDays} 天` : "快照永久保留";
  setSettingsStatus(`${initText} · ${generatedText} · ${officialText} · ${retentionText}`, settings.initialized ? "ok" : "muted");
  return settings;
}

function toggleSettingsModal(open) {
  if (!open && requiresInitialization) {
    return;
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
          renderTotals(data);
          renderSourceStatus(data);
          renderCategories(data);
          renderTrend(data);
          renderSessions(data);
          const generated = data.generatedAt ? new Date(data.generatedAt).toLocaleString() : "--";
          setText(el.lastUpdated, `更新 ${generated}`);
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
      el.refreshButton.disabled = false;
      setLoading(false);
    }
  })();

  return activeRefreshPromise;
}

el.refreshButton.addEventListener("click", () => refreshData(true));
el.settingsButton.addEventListener("click", () => toggleSettingsModal(true));
el.settingsCloseButton.addEventListener("click", closeSettingsModal);
el.dismissSettingsButton.addEventListener("click", closeSettingsModal);
el.settingsModal.addEventListener("click", (event) => {
  if (event.target === el.settingsModal && !requiresInitialization) {
    closeSettingsModal();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !el.settingsModal.hidden && !requiresInitialization) {
    closeSettingsModal();
  }
});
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
    const officialText = result.officialProfileEnabled === false ? "官方校对已关闭" : "官方校对已开启";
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
    await refreshData(false);
    await syncSettingsPanel();
    closeSettingsModal();
  } catch (error) {
    setSettingsStatus(`初始化失败：${error.message}`, "error");
  } finally {
    el.initializeButton.disabled = false;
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
      renderSourceStatus(latestPayload);
      renderTrend(latestPayload);
    }
  });
});

async function bootstrap() {
  closeSettingsModal();
  let settings = null;
  try {
    settings = await syncSettingsPanel();
  } catch {
    // Ignore settings bootstrap failures and still render cached dashboard data.
  }
  if (settings && settings.initialized === false) {
    setText(el.lastUpdated, "等待初始化");
    toggleSettingsModal(true);
    return;
  }
  await refreshData(false);
}

bootstrap();
