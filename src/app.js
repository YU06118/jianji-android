/* 简记 Android · 应用层
 * 单页多视图：首页 / 明细 / 统计 / 我的 + 搜索 / 回收站 / 预算 / 周期记账 / 分类 / 年度报告
 * 数据契约 v3（localStorage jianji.android.v2）：accounts/records/budgets/recurring/settings/goals
 * 金额整数「分」，日期 YYYY-MM-DD，删除用 isDeleted 墓碑；零运行时第三方依赖。
 */
(function () {
  'use strict';

  var JJ = window.JJ;
  var VERSION = '1.1.0';
  var HOT_KEY = 'jianji.hot.pkg.v1';
  var HOT_MANIFEST = [
    'https://raw.githubusercontent.com/YU06118/jianji-android/hot/latest.json',
    'https://cdn.jsdelivr.net/gh/YU06118/jianji-android@hot/latest.json'
  ];
  var HOT_FILES = { body: 'body.html', css: 'styles.css', core: 'core.js', app: 'app.js', importer: 'importer.js' };

  /* ---------------- 工具 ---------------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(cents) { return '¥' + JJ.fmtCents(cents); }
  function hexA(hex, a) {
    var h = String(hex || '#8B7BE8').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function isoOffset(n) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return JJ.isoOf(d);
  }
  function emptyBlock(title, sub) {
    return '<div class="empty">' +
      '<span class="e-ico"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></span>' +
      '<b>' + esc(title) + '</b><small>' + esc(sub) + '</small>' +
      '</div>';
  }

  /* ---------------- 状态 ---------------- */
  var state = loadState();
  var ui = {
    tab: 'home',
    sub: null,
    backTo: 'home',
    detailYm: JJ.monthOfDate(JJ.todayISO8()),
    detailFilter: 'all',
    statsYm: JJ.monthOfDate(JJ.todayISO8()),
    statsType: 'expense',
    budgetYm: JJ.monthOfDate(JJ.todayISO8()),
    catType: 'expense',
    annualYear: new Date().getFullYear(),
    confirmCb: null,
    toastTimer: null
  };

  function defaultSettings() { return { mode: 'dark', accent: 'lilac' }; }

  function seedAccounts() {
    return JJ.PRESET_ACCOUNTS.map(function (p) { return JJ.normalizeAccount(p); });
  }

  function loadState() {
    var fallback = {
      schemaVersion: 3,
      accounts: [], records: [], budgets: [], recurring: [],
      settings: defaultSettings(), goals: []
    };
    try {
      var rawV2 = localStorage.getItem(JJ.STORAGE_KEY_V2);
      if (rawV2) {
        var d = JSON.parse(rawV2);
        if (d && d.schemaVersion === 3) {
          return normalizeState(d);
        }
      }
      var rawV1 = localStorage.getItem(JJ.STORAGE_KEY_V1);
      if (rawV1) {
        var old = JSON.parse(rawV1);
        var migrated = JJ.migrateV1ToV2(old);
        return normalizeState(migrated);
      }
    } catch (e) {
      /* 解析失败保留旧键，不覆盖 */
    }
    fallback.accounts = seedAccounts();
    return fallback;
  }

  function normalizeState(d) {
    var settings = d.settings || {};
    var out = {
      schemaVersion: 3,
      accounts: (Array.isArray(d.accounts) ? d.accounts : []).map(function (a) { return JJ.normalizeAccount(a); }),
      records: (Array.isArray(d.records) ? d.records : []).map(function (r) { return JJ.normalizeRecord(r); }),
      budgets: (Array.isArray(d.budgets) ? d.budgets : []).map(function (b) { return JJ.normalizeBudget(b); }),
      recurring: (Array.isArray(d.recurring) ? d.recurring : []).map(function (r) { return JJ.normalizeRecurring(r); }),
      settings: {
        mode: settings.mode === 'light' ? 'light' : 'dark',
        accent: JJ.ACCENTS[settings.accent] ? settings.accent : 'lilac'
      },
      goals: Array.isArray(d.goals) ? d.goals.filter(function (g) { return g && (g.name || g.target); }) : []
    };
    var preset = seedAccounts();
    preset.forEach(function (p) {
      if (!out.accounts.some(function (a) { return a._id === p._id; })) out.accounts.push(p);
    });
    return out;
  }

  function saveState() {
    var payload = JJ.buildBackupV3(state);
    var check = JJ.validateBackupV3(payload);
    if (!check.valid) {
      throw new Error('本地数据校验未通过：' + check.errors.join('；'));
    }
    localStorage.setItem(JJ.STORAGE_KEY_V2, JSON.stringify(payload));
  }

  function accountMap() {
    var m = {};
    state.accounts.forEach(function (a) { m[a._id] = a; });
    return m;
  }

  function touch() {
    applyTheme();
    renderAll();
  }

  /* ---------------- 主题 ---------------- */
  function applyTheme() {
    var s = state.settings;
    document.body.classList.toggle('theme-light', s.mode === 'light');
    var a = JJ.ACCENTS[s.accent] || JJ.ACCENTS.lilac;
    var root = document.documentElement.style;
    root.setProperty('--accent', s.mode === 'light' ? a.light : a.dark);
    root.setProperty('--accent-solid', s.mode === 'light' ? a.solidLight : a.solidDark);
    root.setProperty('--grad-a', a.solidLight);
    root.setProperty('--grad-b', a.solidDark);
    root.setProperty('--hero-a', a.solidLight);
    root.setProperty('--hero-b', a.solidDark);
  }

  /* ---------------- Toast / 确认 ---------------- */
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('on');
    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(function () { el.classList.remove('on'); }, 1800);
  }

  function openConfirm(title, text, yesLabel, cb) {
    ui.confirmCb = cb;
    $('confirm-title').textContent = title;
    $('confirm-text').textContent = text;
    $('confirm-yes').textContent = yesLabel || '确认';
    showSheet('sheet-confirm');
  }

  /* ---------------- 弹层 ---------------- */
  var SHEETS = {
    'sheet-editor': 'editor-scrim', 'sheet-detail': 'detail-scrim', 'sheet-theme': 'theme-scrim',
    'sheet-data': 'data-scrim', 'sheet-guide': 'guide-scrim', 'sheet-about': 'about-scrim',
    'sheet-rule': 'rule-scrim', 'sheet-cat': 'cat-scrim', 'sheet-confirm': 'confirm-scrim'
  };
  function showSheet(name) {
    var scrim = $(SHEETS[name]);
    var sheet = $(name);
    if (scrim) scrim.classList.add('on');
    if (sheet) sheet.classList.add('open');
  }
  function closeSheet(name) {
    Object.keys(SHEETS).forEach(function (n) {
      var scrim = $(SHEETS[n]), sheet = $(n);
      if (scrim) scrim.classList.remove('on');
      if (sheet) sheet.classList.remove('open');
    });
    if (name) { var s = $(name); if (s) s.classList.remove('open'); }
  }

  /* ---------------- 视图切换 ---------------- */
  function switchTab(tab) {
    ui.tab = tab;
    ui.sub = null;
    var main = ['home', 'detail', 'stats', 'me'];
    main.forEach(function (t) { $('view-' + t).classList.toggle('hidden', t !== tab); });
    ['search', 'trash', 'budgets', 'recurring', 'categories', 'annual'].forEach(function (s) {
      $('view-' + s).classList.add('hidden');
    });
    document.querySelectorAll('.tab').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-tab') === tab);
    });
    if (tab === 'home') renderHome();
    else if (tab === 'detail') renderDetail();
    else if (tab === 'stats') renderStats();
    else if (tab === 'me') renderMe();
  }

  function openSub(name, backTo) {
    ui.sub = name;
    ui.backTo = backTo || ui.tab;
    var all = ['home', 'detail', 'stats', 'me', 'search', 'trash', 'budgets', 'recurring', 'categories', 'annual'];
    all.forEach(function (v) { $('view-' + v).classList.add('hidden'); });
    $('view-' + name).classList.remove('hidden');
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.remove('on'); });
    if (name === 'search') renderSearch();
    else if (name === 'trash') renderTrash();
    else if (name === 'budgets') renderBudgets();
    else if (name === 'recurring') renderRecurring();
    else if (name === 'categories') renderCategories();
    else if (name === 'annual') renderAnnual();
  }

  function backSub() { switchTab(ui.backTo); }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    var month = JJ.monthOfDate(JJ.todayISO8());
    var summary = JJ.summarizeMonth(state.records, month);
    var totalBudget = state.budgets.find(function (b) { return b.month === month && b.accountId === null && !b.isDeleted; });
    var budgetText = totalBudget ? money(totalBudget.amountInCents) : '未设总预算';
    var hero = '<div class="hero">' +
      '<div class="hero-label"><span>本月结余</span><span class="pill">' + esc(JJ.ymLabel(month)) + '</span></div>' +
      '<div class="hero-amount"><span class="cur">¥</span><span class="v num">' + JJ.fmtCents(Math.abs(summary.balanceInCents)) + '</span></div>' +
      '<div class="hero-foot"><span>收入 <b class="num">' + money(summary.incomeInCents) + '</b></span>' +
      '<span>支出 <b class="num">' + money(summary.expenseInCents) + '</b></span></div>' +
      '<div class="hero-hint">总预算 ' + budgetText + '</div></div>';
    $('home-hero').innerHTML = hero;

    $('home-quick').innerHTML =
      '<button data-act="open-search"><span class="q-ico"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></span><b>搜索</b></button>' +
      '<button data-act="open-budgets"><span class="q-ico"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg></span><b>预算</b></button>' +
      '<button data-act="open-recurring"><span class="q-ico"><svg viewBox="0 0 24 24"><path d="M12 8v4l3 2M21 12a9 9 0 1 1-9-9"/></svg></span><b>周期记账</b></button>';

    var ratios = JJ.categoryRatios(state.records, state.accounts, month, 'expense').slice(0, 5);
    $('home-rank-month').textContent = JJ.ymLabel(month);
    if (ratios.length === 0) {
      $('home-rank').innerHTML = emptyBlock('本月暂无支出', '记一笔后这里会显示分类排行');
    } else {
      var max = ratios[0].amountInCents;
      $('home-rank').innerHTML = '<div class="rank">' + ratios.map(function (r) {
        return '<div class="rank-row">' + catIcon(r.accountId) +
          '<div class="rank-main"><div class="rank-top"><span class="name">' + esc(r.name) + '</span>' +
          '<span class="amt num">' + money(r.amountInCents) + '</span></div>' +
          '<div class="bar"><i style="width:' + Math.round(r.amountInCents / max * 100) + '%;background:' + esc(r.color) + '"></i></div></div></div>';
      }).join('') + '</div>';
    }

    var recent = JJ.filterRecords({ records: state.records, month: month }).slice(0, 6);
    $('home-list').innerHTML = recent.length ? recordListHtml(recent) : emptyBlock('本月还没有账单', '点底部加号记一笔');
  }

  function catIcon(accountId) {
    var acc = accountMap()[accountId];
    var emoji = acc ? acc.icon : '◉';
    if (/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]$/u.test(emoji)) {
      return '<span class="cat-ico" style="background:' + hexA(acc ? acc.color : '#8B7BE8', .18) + '"><span class="emoji">' + esc(emoji) + '</span></span>';
    }
    return '<span class="cat-ico" style="background:' + hexA(acc ? acc.color : '#8B7BE8', .18) + '"><span class="emoji">' + esc(emoji) + '</span></span>';
  }

  function recordListHtml(records) {
    var map = accountMap();
    var groups = {};
    records.forEach(function (r) { (groups[r.date] = groups[r.date] || []).push(r); });
    var dates = Object.keys(groups).sort(function (a, b) { return a < b ? 1 : -1; });
    return dates.map(function (date) {
      var list = groups[date].sort(function (a, b) { return b.createdAtMs - a.createdAtMs; });
      var daySum = list.reduce(function (s, r) { return s + (r.type === 'income' ? r.amountInCents : -r.amountInCents); }, 0);
      var head = '<div class="day-head"><span>' + esc(JJ.fmtDateCN(date, true)) + '</span><b class="num">' + (daySum >= 0 ? '+' : '') + JJ.fmtCents(daySum) + '</b></div>';
      var rows = list.map(function (r) {
        var acc = map[r.accountId];
        var name = acc ? acc.name : '未分类';
        var tags = (r.tags || []).map(function (t) { return '<span class="tag"><span class="hash">#</span>' + esc(t) + '</span>'; }).join('');
        return '<button class="entry" data-entry="' + esc(r._id) + '">' + catIcon(r.accountId) +
          '<div class="meta"><b>' + esc(r.note || name) + '</b>' +
          '<small>' + esc(name) + (tags ? ' · ' + tags : '') + '</small></div>' +
          '<span class="amt num ' + (r.type === 'income' ? 'up' : 'down') + '">' + (r.type === 'income' ? '+' : '-') + JJ.fmtCents(r.amountInCents) + '</span></button>';
      }).join('');
      return head + '<div class="list-card">' + rows + '</div>';
    }).join('');
  }

  /* ---------------- 明细 ---------------- */
  function renderDetail() {
    $('detail-month').textContent = JJ.ymLabel(ui.detailYm);
    var filters = [['all', '全部'], ['expense', '支出'], ['income', '收入']];
    $('detail-filter').innerHTML = filters.map(function (f) {
      return '<button class="chip' + (ui.detailFilter === f[0] ? ' on' : '') + '" data-filter="' + f[0] + '">' + f[1] + '</button>';
    }).join('');
    var list = JJ.filterRecords({ records: state.records, month: ui.detailYm, type: ui.detailFilter === 'all' ? undefined : ui.detailFilter });
    $('detail-list').innerHTML = list.length ? recordListHtml(list) : emptyBlock('这一月没有账单', '换个月份看看');
  }

  /* ---------------- 统计 ---------------- */
  function renderStats() {
    $('stats-month').textContent = JJ.ymLabel(ui.statsYm);
    $('stats-type').innerHTML = [['expense', '支出'], ['income', '收入']].map(function (f) {
      return '<button class="seg-btn' + (ui.statsType === f[0] ? ' on' : '') + '" data-stats-type="' + f[0] + '">' + f[1] + '</button>';
    }).join('');

    var summary = JJ.summarizeMonth(state.records, ui.statsYm);
    var total = ui.statsType === 'income' ? summary.incomeInCents : summary.expenseInCents;
    var list = JJ.recordsOfMonth(state.records, ui.statsYm).filter(function (r) { return r.type === ui.statsType; });
    var count = list.length;
    var avg = count ? Math.round(total / count) : 0;
    var topOne = list.slice().sort(function (a, b) { return b.amountInCents - a.amountInCents; })[0];
    var ratios = JJ.categoryRatios(state.records, state.accounts, ui.statsYm, ui.statsType);
    var cmp = JJ.comparePreviousMonth(state.records, ui.statsYm);
    var daily = JJ.dailyAverageExpense(state.records, ui.statsYm, JJ.todayISO8());

    var donut = '<div class="donut-wrap"><svg class="donut" viewBox="0 0 210 210">';
    var R = 88, C = 2 * Math.PI * R;
    var acc = 0;
    ratios.forEach(function (r) {
      var frac = total > 0 ? r.amountInCents / total : 0;
      donut += '<circle cx="105" cy="105" r="' + R + '" stroke="' + esc(r.color) + '" stroke-width="20" ' +
        'stroke-dasharray="' + (frac * C).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-acc * C).toFixed(1) + '"/>';
      acc += frac;
    });
    donut += '</svg><div class="donut-center"><div class="k">' + (ui.statsType === 'income' ? '收入' : '支出') + '</div>' +
      '<div class="v num">' + JJ.fmtCents(total) + '</div></div></div>';

    var legend = '<div class="legend">' + ratios.slice(0, 6).map(function (r) {
      return '<div class="legend-row"><span class="dot" style="background:' + esc(r.color) + '"></span>' +
        '<span class="name">' + esc(r.name) + '</span>' +
        '<span class="track"><i style="width:' + Math.round(r.ratio * 100) + '%;background:' + esc(r.color) + '"></i></span>' +
        '<span class="pct num">' + Math.round(r.ratio * 100) + '%</span>' +
        '<span class="amt num">' + money(r.amountInCents) + '</span></div>';
    }).join('') + '</div>';

    var facts = '<div class="stat-facts">' +
      '<div class="cell"><div class="k">笔数</div><div class="v num">' + count + '</div></div>' +
      '<div class="cell"><div class="k">日均' + (ui.statsType === 'income' ? '收入' : '支出') + '</div><div class="v num">' + money(ui.statsType === 'income' ? avg : daily) + '</div></div>' +
      '<div class="cell"><div class="k">单笔最高</div><div class="v num">' + (topOne ? money(topOne.amountInCents) : '—') + '</div></div></div>';

    var cmpText = cmp.percent === null ? '上月无支出，环比暂不可比'
      : (cmp.deltaInCents === 0 ? '与上月持平' : '环比' + (cmp.deltaInCents > 0 ? '上升' : '下降') + ' ' + Math.abs(Math.round(cmp.percent * 100)) + '%');
    var cmpClass = cmp.percent === null ? 'muted' : (cmp.deltaInCents > 0 ? 'down' : 'up');
    var top5 = JJ.topExpenseRecords(state.records, ui.statsYm, 5);
    var top5Html = '<div class="section-title"><h3>大额 TOP5</h3></div><div class="rank">' + top5.map(function (r, i) {
      var acc = accountMap()[r.accountId];
      return '<div class="rank-row"><span class="cat-ico" style="background:' + hexA(acc ? acc.color : '#8B7BE8', .18) + '"><span class="emoji">' + (acc ? acc.icon : '◉') + '</span></span>' +
        '<div class="rank-main"><div class="rank-top"><span class="name">' + esc(r.note || (acc ? acc.name : '未分类')) + '</span>' +
        '<span class="amt num">' + money(r.amountInCents) + '</span></div>' +
        '<div class="bar"><i style="width:' + Math.round((r.amountInCents / (top5[0] ? top5[0].amountInCents : 1)) * 100) + '%;background:var(--accent)"></i></div></div></div>';
    }).join('') + '</div>';

    var totals = JJ.monthDailyTotals(state.records, ui.statsYm);
    var cells = JJ.buildCalendarCells(ui.statsYm, totals);
    var weekHead = ['一', '二', '三', '四', '五', '六', '日'].map(function (w) { return '<div class="week">' + w + '</div>'; }).join('');
    var cellHtml = cells.map(function (c) {
      if (!c.date) return '<div class="heat-cell empty"></div>';
      return '<button class="heat-cell lv' + c.level + '" data-heat="' + esc(c.date) + '">' + c.day + '</button>';
    }).join('');
    var heat = '<div class="section-title"><h3>消费日历</h3><span>当月支出热力</span></div>' +
      '<div class="heat-grid">' + weekHead + cellHtml + '</div>';

    $('stats-body').innerHTML = donut + legend + facts +
      '<div class="stat-sub ' + cmpClass + '">' + esc(cmpText) + '</div>' + top5Html + heat;
  }

  /* ---------------- 我的 ---------------- */
  function renderMe() {
    var count = JJ.activeRecords(state.records).length;
    $('me-sub').textContent = '本机 ' + count + ' 笔账单 · 数据仅存本地';

    function row(icon, title, sub, act) {
      return '<button class="row" data-act="' + act + '"><span class="r-ico">' + icon + '</span>' +
        '<span class="r-main"><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
        '<svg class="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>';
    }
    var ico = {
      budget: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
      goal: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/></svg>',
      recurring: '<svg viewBox="0 0 24 24"><path d="M12 8v4l3 2M21 12a9 9 0 1 1-9-9"/></svg>',
      cats: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
      trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
      report: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
      data: '<svg viewBox="0 0 24 24"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v4h16v-4"/></svg>',
      guide: '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>',
      about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>'
    };

    $('me-group-finance').innerHTML =
      row(ico.budget, '预算管理', '月度预算与进度', 'open-budgets') +
      row(ico.goal, '存钱目标', state.goals[0] ? esc(state.goals[0].name) : '未设置', 'open-goal') +
      row(ico.recurring, '周期记账', '每月自动生成账单', 'open-recurring');

    $('me-group-manage').innerHTML =
      row(ico.cats, '分类管理', '二级分类与自定义分类', 'open-cats') +
      row(ico.trash, '回收站', '已删除的账单', 'open-trash') +
      row(ico.report, '年度报告', '全年收支与长图', 'open-annual');

    $('me-group-data').innerHTML =
      row(ico.data, '数据备份与恢复', 'v3 备份 / 账单导入', 'open-data') +
      row(ico.guide, '使用说明', '记账与功能一览', 'open-guide');

    $('me-group-about').innerHTML =
      row(ico.about, '关于与更新', '版本、热更新', 'open-about');
  }

  /* ---------------- 搜索 ---------------- */
  var sq = { keyword: '', type: '', start: '', end: '', min: '', max: '', sort: 'date_desc', tag: '', page: 0, results: [], total: 0, hasMore: false };

  function runSearch(reset) {
    if (reset) sq.page = 0;
    var accounts = state.accounts.filter(function (a) { return !a.isDeleted; });
    var keywordAccountIds = [];
    if (sq.keyword.trim()) {
      var lower = sq.keyword.trim().toLowerCase();
      var ids = {};
      accounts.forEach(function (a) {
        if (a.name.toLowerCase().indexOf(lower) >= 0) {
          ids[a._id] = true;
          accounts.filter(function (c) { return c.parentId === a._id; }).forEach(function (c) { ids[c._id] = true; });
        }
      });
      Object.keys(ids).forEach(function (id) { keywordAccountIds.push(id); });
    }
    var minCents = sq.min.trim() ? JJ.parseAmount(sq.min) : undefined;
    var maxCents = sq.max.trim() ? JJ.parseAmount(sq.max) : undefined;
    var filtered = JJ.filterRecords({
      records: state.records,
      keyword: sq.keyword, keywordAccountIds: keywordAccountIds,
      type: sq.type || undefined, startDate: sq.start || undefined, endDate: sq.end || undefined,
      minCents: minCents, maxCents: maxCents, sortBy: sq.sort, tag: sq.tag || undefined
    });
    var expense = filtered.filter(function (r) { return r.type === 'expense'; }).reduce(function (s, r) { return s + r.amountInCents; }, 0);
    var income = filtered.filter(function (r) { return r.type === 'income'; }).reduce(function (s, r) { return s + r.amountInCents; }, 0);
    var size = 20;
    var slice = filtered.slice(sq.page * size, (sq.page + 1) * size);
    sq.results = reset ? slice : sq.results.concat(slice);
    sq.total = filtered.length;
    sq.hasMore = (sq.page + 1) * size < filtered.length;
    $('search-summary').textContent = '命中 ' + sq.total + ' 笔 · 支出 ' + money(expense) + ' · 收入 ' + money(income);
    $('search-list').innerHTML = sq.results.length ? recordListHtml(sq.results) : emptyBlock('没有匹配的账单', '调整关键字或筛选条件');
  }

  function renderSearch() {
    $('search-type').innerHTML = [['', '全部'], ['expense', '支出'], ['income', '收入']].map(function (f) {
      return '<button class="chip' + (sq.type === f[0] ? ' on' : '') + '" data-sq-type="' + f[0] + '">' + f[1] + '</button>';
    }).join('');
    $('search-sort').innerHTML = [['date_desc', '最新'], ['amount_desc', '金额↓'], ['amount_asc', '金额↑']].map(function (f) {
      return '<button class="chip' + (sq.sort === f[0] ? ' on' : '') + '" data-sq-sort="' + f[0] + '">' + f[1] + '</button>';
    }).join('');
    var tags = JJ.collectHistoryTags(state.records, 12);
    $('search-tags').innerHTML = tags.map(function (t) {
      return '<button class="chip' + (sq.tag === t ? ' on' : '') + '" data-sq-tag="' + esc(t) + '">#' + esc(t) + '</button>';
    }).join('');
    $('search-keyword').value = sq.keyword;
    $('search-start').value = sq.start;
    $('search-end').value = sq.end;
    $('search-min').value = sq.min;
    $('search-max').value = sq.max;
    runSearch(true);
  }

  /* ---------------- 回收站 ---------------- */
  function renderTrash() {
    var list = state.records.filter(function (r) { return r.isDeleted; })
      .sort(function (a, b) { return b.updatedAtMs - a.updatedAtMs; }).slice(0, 100);
    $('trash-hint').textContent = list.length ? '共 ' + list.length + ' 笔，恢复后保留原时间；彻底删除不可恢复。' : '回收站是空的';
    if (!list.length) { $('trash-list').innerHTML = emptyBlock('回收站是空的', '删除的账单会先放在这里'); return; }
    var map = accountMap();
    $('trash-list').innerHTML = '<div class="list-card">' + list.map(function (r) {
      var acc = map[r.accountId];
      return '<div class="entry">' + catIcon(r.accountId) +
        '<div class="meta"><b>' + esc(r.note || (acc ? acc.name : '未分类')) + '</b><small>' + esc(r.date) + ' · ' + esc(acc ? acc.name : '未分类') + '</small></div>' +
        '<button class="row-act" data-trash-restore="' + esc(r._id) + '">恢复</button>' +
        '<button class="row-act danger" data-trash-purge="' + esc(r._id) + '">彻底删除</button></div>';
    }).join('') + '</div>';
  }

  /* ---------------- 预算 ---------------- */
  function renderBudgets() {
    $('budgets-month').textContent = JJ.ymLabel(ui.budgetYm);
    var rows = JJ.computeProgress(ui.budgetYm, state.records, state.accounts, state.budgets);
    if (!rows.length) {
      $('budgets-body').innerHTML = emptyBlock('本月还没有预算', '可点「沿用上月」或新增总预算');
      return;
    }
    $('budgets-body').innerHTML = rows.map(function (r) {
      var cls = r.warning ? 'warn' : (r.over ? 'over' : '');
      var sub = r.accountId === null ? '总预算' : '分类预算';
      var hint = r.over ? '已超支 ' + money(-r.remainInCents)
        : r.warning ? '已用 ' + Math.round(r.ratio * 100) + '%，注意控制支出'
        : '剩余 ' + money(r.remainInCents) + ' · 已用 ' + Math.round(r.ratio * 100) + '%';
      return '<div class="card budget-row ' + cls + '" data-budget-row="' + (r.accountId || '__total__') + '">' +
        '<div class="b-top"><span>' + esc(r.name) + '</span><span class="num">' + money(r.spentInCents) + ' / ' + money(r.budgetInCents) + '</span></div>' +
        '<div class="b-track"><i style="width:' + Math.min(100, Math.round(r.ratio * 100)) + '%"></i></div>' +
        '<div class="b-sub">' + esc(hint) + '</div></div>';
    }).join('');
  }

  /* ---------------- 周期记账 ---------------- */
  function renderRecurring() {
    var map = accountMap();
    var list = state.recurring.filter(function (r) { return !r.isDeleted; })
      .sort(function (a, b) { return b.updatedAtMs - a.updatedAtMs; });
    if (!list.length) { $('recurring-list').innerHTML = emptyBlock('还没有周期规则', '房租、工资等固定收支可以在这里自动生成'); return; }
    $('recurring-list').innerHTML = '<div class="group">' + list.map(function (rule) {
      var acc = map[rule.accountId];
      var range = rule.endMonth ? rule.startMonth + ' 至 ' + rule.endMonth : rule.startMonth + ' 起';
      return '<div class="row">' +
        '<span class="r-ico" style="background:' + hexA(acc ? acc.color : '#8B7BE8', .18) + '"><span class="emoji">' + (acc ? acc.icon : '◉') + '</span></span>' +
        '<span class="r-main"><b>' + esc(rule.note || (acc ? acc.name : '未分类')) + '</b>' +
        '<small>每月 ' + rule.dayOfMonth + ' 日 · ' + esc(range) + ' · ' + (rule.enabled ? '启用中' : '已停用') + '</small></span>' +
        '<span class="r-value num">' + (rule.type === 'income' ? '+' : '-') + money(rule.amountInCents) + '</span>' +
        '<button class="row-act" data-rule-edit="' + esc(rule._id) + '">编辑</button>' +
        '<button class="row-act" data-rule-toggle="' + esc(rule._id) + '">' + (rule.enabled ? '停用' : '启用') + '</button>' +
        '<button class="row-act danger" data-rule-delete="' + esc(rule._id) + '">删除</button></div>';
    }).join('') + '</div>';
  }

  /* ---------------- 分类管理 ---------------- */
  function renderCategories() {
    $('cats-type').innerHTML = [['expense', '支出'], ['income', '收入']].map(function (f) {
      return '<button class="seg-btn' + (ui.catType === f[0] ? ' on' : '') + '" data-cat-type="' + f[0] + '">' + f[1] + '</button>';
    }).join('');
    var list = JJ.listAccounts(state.accounts, ui.catType);
    if (!list.length) { $('cats-list').innerHTML = emptyBlock('暂无分类', ''); return; }
    var recordCount = {};
    state.records.forEach(function (r) { if (!r.isDeleted) recordCount[r.accountId] = (recordCount[r.accountId] || 0) + 1; });
    $('cats-list').innerHTML = '<div class="group">' + list.map(function (acc) {
      var child = acc.parentId ? ' cat-child' : '';
      var prefix = acc.parentId ? '└ ' : '';
      var childAct = acc.parentId ? '' : '<button class="row-act" data-cat-child="' + esc(acc._id) + '">子分类</button>';
      return '<div class="row' + child + '">' +
        '<span class="r-ico"><span class="emoji">' + esc(acc.icon) + '</span></span>' +
        '<span class="r-main"><b>' + prefix + esc(acc.name) + '</b><small>' + (recordCount[acc._id] || 0) + ' 笔' + (acc.builtIn ? ' · 内置' : '') + '</small></span>' +
        childAct +
        '<button class="row-act" data-cat-edit="' + esc(acc._id) + '">编辑</button>' +
        '<button class="row-act danger" data-cat-delete="' + esc(acc._id) + '">删除</button></div>';
    }).join('') + '</div>';
  }

  /* ---------------- 年度报告 ---------------- */
  function renderAnnual() {
    var year = ui.annualYear;
    var report = JJ.buildAnnualReport(state.records, state.accounts, year, JJ.todayISO8());
    $('annual-title').textContent = year + ' 年度报告';
    if (!report.hasData) {
      $('annual-body').innerHTML = emptyBlock(year + ' 年暂无账单', '有记录后这里会生成年度报告');
      $('annual-export').hidden = true;
      return;
    }
    var maxMonth = Math.max.apply(null, report.monthly.map(function (m) { return m.expenseInCents; }));
    var bars = report.monthly.map(function (m) {
      var h = maxMonth > 0 ? Math.round(m.expenseInCents / maxMonth * 100) : 0;
      return '<div class="slot"><div class="bar" style="height:' + h + '%"></div><small>' + m.month + '月</small></div>';
    }).join('');
    var topCats = report.topCategories.slice(0, 5).map(function (c) {
      return '<div class="report-list-row">' + catIcon(c.accountId) +
        '<div class="meta"><b>' + esc(c.name) + '</b><small>' + Math.round(c.ratio * 100) + '% · ' + (c.count || 0) + ' 笔</small></div>' +
        '<span class="r-value num">' + money(c.amountInCents) + '</span></div>';
    }).join('');
    var topRec = report.topRecords.map(function (r) {
      var acc = accountMap()[r.accountId];
      return '<div class="report-list-row">' + catIcon(r.accountId) +
        '<div class="meta"><b>' + esc(r.note || (acc ? acc.name : '未分类')) + '</b><small>' + esc(r.date) + '</small></div>' +
        '<span class="r-value num">' + money(r.amountInCents) + '</span></div>';
    }).join('');

    $('annual-body').innerHTML =
      '<div class="report-cards">' +
      '<div class="cell"><div class="k">总支出</div><div class="v num">' + money(report.expenseInCents) + '</div></div>' +
      '<div class="cell"><div class="k">总收入</div><div class="v num">' + money(report.incomeInCents) + '</div></div>' +
      '<div class="cell"><div class="k">结余</div><div class="v num">' + money(report.balanceInCents) + '</div></div>' +
      '</div>' +
      '<div class="overview"><div class="cell"><div class="k">活跃月数</div><div class="v">' + report.activeMonths + '</div></div>' +
      '<div class="cell"><div class="k">活跃天数</div><div class="v">' + report.activeDays + '</div></div>' +
      '<div class="cell"><div class="k">月均支出</div><div class="v num">' + money(report.monthlyAverageExpenseInCents) + '</div></div></div>' +
      '<div class="section-title"><h3>月度支出</h3></div><div class="report-chart">' + bars + '</div>' +
      '<div class="section-title"><h3>分类 TOP</h3></div>' + topCats +
      '<div class="section-title"><h3>大额 TOP5</h3></div>' + topRec;

    drawAnnualPoster(report);
    $('annual-export').hidden = !report.hasData;
  }

  function exportAnnualPoster() {
    var canvas = $('annual-canvas');
    var url = canvas.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url;
    a.download = 'jianji-annual-' + ui.annualYear + '.png';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 300);
    toast('已导出长图 PNG');
  }

  function drawAnnualPoster(report) {
    var canvas = $('annual-canvas');
    var ctx = canvas.getContext('2d');
    var W = 750, H = 1320;
    ctx.clearRect(0, 0, W, H);
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#2a2145'); grad.addColorStop(1, '#17122e');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f2f0fa';
    ctx.textAlign = 'center';
    ctx.font = '600 40px system-ui, sans-serif';
    ctx.fillText(report.year + ' 年度报告', W / 2, 120);
    ctx.font = '24px system-ui, sans-serif'; ctx.fillStyle = '#a9a3c4';
    ctx.fillText('简记 · 数据仅存本机', W / 2, 160);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2f0fa'; ctx.font = '30px system-ui, sans-serif';
    ctx.fillText('总支出 ' + money(report.expenseInCents), 60, 260);
    ctx.fillStyle = '#39d0a5'; ctx.fillText('总收入 ' + money(report.incomeInCents), 400, 260);
    ctx.fillStyle = '#a9a3c4'; ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('结余 ' + money(report.balanceInCents) + ' · 共 ' + report.recordCount + ' 笔', 60, 310);

    var maxMonth = Math.max.apply(null, report.monthly.map(function (m) { return m.expenseInCents; }));
    var baseY = 760, chartH = 320, slotW = (W - 120) / 12;
    report.monthly.forEach(function (m, i) {
      var h = maxMonth > 0 ? Math.round(m.expenseInCents / maxMonth * chartH) : 0;
      var x = 60 + i * slotW + slotW * 0.2;
      var bw = slotW * 0.6;
      ctx.fillStyle = '#8b7be8';
      ctx.fillRect(x, baseY - h, bw, h);
      ctx.fillStyle = '#a9a3c4'; ctx.font = '18px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(m.month + '月', x + bw / 2, baseY + 30);
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2f0fa'; ctx.font = '26px system-ui, sans-serif';
    ctx.fillText('分类 TOP', 60, 880);
    report.topCategories.slice(0, 5).forEach(function (c, i) {
      ctx.fillStyle = '#f2f0fa'; ctx.font = '22px system-ui, sans-serif';
      ctx.fillText((i + 1) + '. ' + c.name, 60, 930 + i * 44);
      ctx.fillStyle = '#a9a3c4'; ctx.textAlign = 'right';
      ctx.fillText(money(c.amountInCents), W - 60, 930 + i * 44); ctx.textAlign = 'left';
    });
    ctx.fillStyle = '#a9a3c4'; ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('生成于 ' + JJ.todayISO8(), 60, H - 60);
  }

  /* ================= 记账弹层 ================= */
  var ed = {
    mode: 'new', editId: '', type: 'expense', accountId: '',
    amountText: '', date: JJ.todayISO8(), note: '', tags: [], tagInput: ''
  };

  function openEditor(opts) {
    opts = opts || {};
    if (opts.editId) {
      var r = state.records.find(function (x) { return x._id === opts.editId; });
      if (!r) return;
      ed.mode = 'edit'; ed.editId = r._id;
      ed.type = r.type; ed.accountId = r.accountId;
      ed.amountText = JJ.formatYuan(r.amountInCents);
      ed.date = r.date; ed.note = r.note; ed.tags = (r.tags || []).slice(); ed.tagInput = '';
    } else {
      ed.mode = 'new'; ed.editId = '';
      ed.type = opts.type || 'expense';
      ed.accountId = opts.accountId || '';
      ed.amountText = ''; ed.date = JJ.todayISO8(); ed.note = ''; ed.tags = []; ed.tagInput = '';
      if (opts.copyFrom) {
        ed.type = opts.copyFrom.type; ed.accountId = opts.copyFrom.accountId;
        ed.amountText = JJ.formatYuan(opts.copyFrom.amountInCents);
        ed.date = opts.copyFrom.date; ed.note = opts.copyFrom.note;
        ed.tags = (opts.copyFrom.tags || []).slice();
      }
    }
    renderEditor();
    showSheet('sheet-editor');
  }

  function renderEditor() {
    $('editor-title').textContent = ed.mode === 'edit' ? '编辑账单' : (ed.note ? '复制为一笔' : '记一笔');
    $('editor-type').innerHTML = [['expense', '支出'], ['income', '收入']].map(function (f) {
      return '<button class="seg-btn' + (ed.type === f[0] ? ' on' : '') + '" data-add-type="' + f[0] + '">' + f[1] + '</button>';
    }).join('');

    var list = JJ.listAccounts(state.accounts, ed.type);
    if (!ed.accountId || !list.some(function (a) { return a._id === ed.accountId; })) {
      ed.accountId = list[0] ? list[0]._id : '';
    }
    $('editor-cats').innerHTML = list.map(function (a) {
      var prefix = a.parentId ? '└ ' : '';
      return '<button class="cat-cell' + (ed.accountId === a._id ? ' on' : '') + '" data-cat="' + esc(a._id) + '">' +
        '<span class="emoji">' + esc(a.icon) + '</span><span>' + prefix + esc(a.name) + '</span></button>';
    }).join('');

    var days = [['0', '今天'], ['-1', '昨天'], ['-2', '前天']];
    $('editor-dates').innerHTML = days.map(function (d) {
      return '<button class="date-chip' + (ed.date === isoOffset(Number(d[0])) ? ' on' : '') + '" data-day="' + d[0] + '">' + d[1] + '</button>';
    }).join('') + '<input class="note-input" type="date" id="editor-date-pick" value="' + esc(ed.date) + '" style="height:34px;flex:1;min-width:120px" />';

    $('editor-note').value = ed.note;
    renderEditorTags();
    renderAmountView();
    renderKeypad();
    $('editor-save').textContent = ed.mode === 'edit' ? '保存修改' : '保存';
    $('editor-again').hidden = ed.mode !== 'new';
    $('editor-copy').hidden = true;
  }

  function renderEditorTags() {
    var chips = ed.tags.map(function (t, i) {
      return '<span class="tag-edit">#' + esc(t) + '<button data-tag-del="' + i + '" aria-label="移除">×</button></span>';
    }).join('');
    $('editor-tags').innerHTML = chips +
      '<input class="tag-input" id="editor-tag-input" placeholder="加标签，回车确认" value="' + esc(ed.tagInput) + '" maxlength="8" />';
    var history = JJ.collectHistoryTags(state.records, 10).filter(function (t) { return ed.tags.indexOf(t) < 0; });
    $('editor-tag-suggest').innerHTML = history.map(function (t) {
      return '<button class="chip" data-tag-add="' + esc(t) + '">#' + esc(t) + '</button>';
    }).join('');
  }

  function renderKeypad() {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];
    $('editor-keypad').innerHTML = keys.map(function (k) {
      if (k === 'back') return '<button class="fn" data-key="back" aria-label="删除"><svg viewBox="0 0 24 24"><path d="M9 6h11v12H9l-5-6z"/><path d="M12 10l4 4m0-4l-4 4"/></svg></button>';
      return '<button data-key="' + k + '">' + k + '</button>';
    }).join('');
  }

  function renderAmountView() {
    var cents = JJ.parseAmount(ed.amountText);
    var view = cents === 0 && !ed.amountText ? '<span class="empty">0.00</span>' : JJ.fmtCents(cents);
    $('amount-view').innerHTML = view;
    $('amount-view').classList.toggle('empty', cents === 0 && !ed.amountText);
  }

  function pressKey(key) {
    if (key === 'back') {
      ed.amountText = ed.amountText.slice(0, -1);
    } else if (key === '.') {
      if (ed.amountText.indexOf('.') < 0) ed.amountText += ed.amountText ? '.' : '0.';
    } else {
      var parts = ed.amountText.split('.');
      if (parts.length === 2 && parts[1].length >= 2) return;
      if (ed.amountText.replace(/\./g, '').length >= 7) return;
      ed.amountText += key;
    }
    renderAmountView();
  }

  function saveEntry(again) {
    var cents = JJ.parseAmount(ed.amountText);
    if (cents <= 0) { toast('请输入有效金额'); return; }
    if (!ed.accountId) { toast('请选择分类'); return; }
    if (!JJ.isValidDate(ed.date)) { toast('日期不合法'); return; }
    var now = Date.now();
    var tags = JJ.normalizeTags(ed.tags.concat(ed.tagInput ? [ed.tagInput] : []));
    if (ed.mode === 'edit') {
      var r = state.records.find(function (x) { return x._id === ed.editId; });
      if (!r) return;
      r.type = ed.type; r.accountId = ed.accountId; r.amountInCents = cents;
      r.note = ed.note.trim().slice(0, 100); r.date = ed.date; r.tags = tags;
      r.updatedAt = new Date(now).toISOString(); r.updatedAtMs = now;
      saveState();
      toast('已保存');
      closeSheet(); renderAll(); return;
    }
    var record = {
      _id: JJ.createId('rec'), accountId: ed.accountId, type: ed.type,
      amountInCents: cents, note: ed.note.trim().slice(0, 100), date: ed.date,
      images: [], tags: tags, isDeleted: false,
      createdAt: new Date(now).toISOString(), updatedAt: new Date(now).toISOString(),
      createdAtMs: now, updatedAtMs: now
    };
    state.records.push(record);
    saveState();
    toast('已记账');
    if (again) {
      var keepType = ed.type, keepAccount = ed.accountId, keepDate = ed.date;
      ed = { mode: 'new', editId: '', type: keepType, accountId: keepAccount, amountText: '', date: keepDate, note: '', tags: [], tagInput: '' };
      renderEditor();
    } else {
      closeSheet(); renderAll();
    }
  }

  /* ---------------- 详情弹层 ---------------- */
  function openDetail(id) {
    var r = state.records.find(function (x) { return x._id === id; });
    if (!r) return;
    var map = accountMap();
    var acc = map[r.accountId];
    var tags = (r.tags || []).map(function (t) { return '<span class="tag"><span class="hash">#</span>' + esc(t) + '</span>'; }).join('');
    $('detail-body').innerHTML =
      '<div class="hero" style="margin-bottom:14px"><div class="hero-label"><span>' + esc(acc ? acc.name : '未分类') + '</span>' +
      '<span class="pill">' + esc(r.date) + '</span></div>' +
      '<div class="hero-amount"><span class="cur">¥</span><span class="v num">' + JJ.fmtCents(r.amountInCents) + '</span></div></div>' +
      '<div class="card"><div class="row" style="border-top:0"><span class="r-main"><b>备注</b><small>' + esc(r.note || '无') + '</small></span></div>' +
      '<div class="row"><span class="r-main"><b>标签</b><small>' + (tags || '无') + '</small></span></div>' +
      '<div class="row"><span class="r-main"><b>记账时间</b><small>' + esc(r.createdAt) + '</small></span></div></div>';
    $('detail-body').dataset.entryId = r._id;
    showSheet('sheet-detail');
  }

  function deleteEntry() {
    var id = $('detail-body').dataset.entryId;
    openConfirm('删除这笔账单', '将移入回收站，可在回收站恢复。', '删除', function () {
      var r = state.records.find(function (x) { return x._id === id; });
      if (!r) return;
      r.isDeleted = true; r.updatedAtMs = Date.now(); r.updatedAt = new Date(r.updatedAtMs).toISOString();
      saveState(); closeSheet(); renderAll(); toast('已移入回收站');
    });
  }

  /* ---------------- 周期规则表单 ---------------- */
  var ruleForm = { editId: '', type: 'expense', accountId: '', amountText: '', note: '', day: 1, startMonth: JJ.monthOfDate(JJ.todayISO8()) };

  function openRuleForm(editId) {
    if (editId) {
      var rule = state.recurring.find(function (x) { return x._id === editId; });
      if (!rule) return;
      ruleForm = { editId: editId, type: rule.type, accountId: rule.accountId,
        amountText: JJ.formatYuan(rule.amountInCents), note: rule.note, day: rule.dayOfMonth, startMonth: rule.startMonth };
    } else {
      ruleForm = { editId: '', type: 'expense', accountId: '', amountText: '', note: '', day: 1, startMonth: JJ.monthOfDate(JJ.todayISO8()) };
    }
    renderRuleForm();
    showSheet('sheet-rule');
  }

  function renderRuleForm() {
    $('rule-title').textContent = ruleForm.editId ? '编辑周期记账' : '新增周期记账';
    var list = JJ.listAccounts(state.accounts, ruleForm.type);
    if (!ruleForm.accountId || !list.some(function (a) { return a._id === ruleForm.accountId; })) {
      ruleForm.accountId = list[0] ? list[0]._id : '';
    }
    var days = [];
    for (var d = 1; d <= 31; d++) days.push(d);
    $('rule-body').innerHTML =
      '<div class="seg add-type" id="rule-type">' + [['expense', '支出'], ['income', '收入']].map(function (f) {
        return '<button class="seg-btn' + (ruleForm.type === f[0] ? ' on' : '') + '" data-rule-type="' + f[0] + '">' + f[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="add-fields">' +
      '<select class="text-input" id="rule-account">' + list.map(function (a) {
        return '<option value="' + esc(a._id) + '"' + (ruleForm.accountId === a._id ? ' selected' : '') + '>' + esc(a.name) + '</option>';
      }).join('') + '</select>' +
      '<input class="text-input" id="rule-amount" inputmode="decimal" placeholder="金额（元）" value="' + esc(ruleForm.amountText) + '" />' +
      '<input class="text-input" id="rule-note" placeholder="备注" maxlength="100" value="' + esc(ruleForm.note) + '" />' +
      '<div class="chips"><select class="text-input" id="rule-day" style="height:34px">' + days.map(function (d) {
        return '<option value="' + d + '"' + (ruleForm.day === d ? ' selected' : '') + '>每月 ' + d + ' 日</option>';
      }).join('') + '</select>' +
      '<input class="text-input" type="month" id="rule-start" value="' + esc(ruleForm.startMonth) + '" style="height:34px;flex:1" /></div>' +
      '</div>';
  }

  function saveRule() {
    var cents = JJ.parseAmount(ruleForm.amountText);
    if (cents <= 0) { toast('请输入有效金额'); return; }
    if (!ruleForm.accountId) { toast('请选择分类'); return; }
    if (!JJ.isValidMonth(ruleForm.startMonth)) { toast('开始月份不合法'); return; }
    var input = {
      type: ruleForm.type, accountId: ruleForm.accountId, amountInCents: cents,
      note: ruleForm.note.trim().slice(0, 100), dayOfMonth: ruleForm.day, startMonth: ruleForm.startMonth
    };
    if (ruleForm.editId) {
      var rule = state.recurring.find(function (x) { return x._id === ruleForm.editId; });
      if (!rule) return;
      Object.assign(rule, input, { updatedAt: new Date().toISOString(), updatedAtMs: Date.now() });
    } else {
      state.recurring.push({
        _id: JJ.createId('rule'), enabled: true, isDeleted: false, endMonth: null,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        createdAtMs: Date.now(), updatedAtMs: Date.now(),
        type: input.type, accountId: input.accountId, amountInCents: input.amountInCents,
        note: input.note, dayOfMonth: input.dayOfMonth, startMonth: input.startMonth
      });
    }
    var created = JJ.materializeDueRecurring(state.records, state.recurring, state.accounts, JJ.todayISO8());
    state.records = state.records.concat(created);
    saveState();
    closeSheet(); renderAll();
    toast(created.length ? '已保存，并生成 ' + created.length + ' 笔' : '已保存');
  }

  /* ---------------- 分类表单 ---------------- */
  var catForm = { editId: '', parentId: '', name: '', type: 'expense', color: '#8B7BE8' };

  function openCatForm(editId, parentId) {
    if (editId) {
      var acc = state.accounts.find(function (x) { return x._id === editId; });
      if (!acc) return;
      catForm = { editId: editId, parentId: acc.parentId, name: acc.name, type: acc.type, color: acc.color };
    } else {
      catForm = { editId: '', parentId: parentId || '', name: '', type: ui.catType, color: '#8B7BE8' };
    }
    renderCatForm();
    showSheet('sheet-cat');
  }

  function renderCatForm() {
    $('cat-title').textContent = catForm.editId ? '编辑分类' : '新增分类';
    $('cat-body').innerHTML =
      '<div class="add-fields">' +
      '<input class="text-input" id="cat-name" placeholder="分类名称" maxlength="8" value="' + esc(catForm.name) + '" />' +
      '<div class="chips"><label class="chip">父分类</label><span class="r-value">' + esc(catForm.parentId ? (accountMap()[catForm.parentId] ? accountMap()[catForm.parentId].name : '未分类') : '顶级分类') + '</span></div>' +
      '</div>';
  }

  function saveCat() {
    var name = catForm.name.trim();
    if (!name) { toast('请输入分类名称'); return; }
    if (catForm.editId) {
      var acc = state.accounts.find(function (x) { return x._id === catForm.editId; });
      if (!acc) return;
      acc.name = name; acc.updatedAt = new Date().toISOString();
    } else {
      state.accounts.push({
        _id: JJ.createId('acc'), name: name, type: catForm.type, icon: '◉', color: catForm.color,
        sortOrder: 100, builtIn: false, isDeleted: false, parentId: catForm.parentId || null,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      });
    }
    saveState(); closeSheet(); renderAll(); toast('已保存');
  }

  function deleteCat(id) {
    var acc = state.accounts.find(function (x) { return x._id === id; });
    if (!acc) return;
    if (JJ.hasActiveChildren(state.accounts, id)) { toast('含活跃子分类，不可删除'); return; }
    var used = state.records.some(function (r) { return !r.isDeleted && r.accountId === id; });
    openConfirm('删除分类「' + acc.name + '」', used ? '该分类下已有账单，删除后账单会保留为未分类。' : '删除后不可恢复。', '删除', function () {
      acc.isDeleted = true; acc.updatedAt = new Date().toISOString();
      saveState(); closeSheet(); renderAll(); toast('已删除');
    });
  }

  /* ---------------- 数据：导出 / 导入 / 账单 ---------------- */
  function exportData() {
    var payload = JJ.buildBackupV3(state);
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'jianji-backup-' + JJ.todayISO8() + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 300);
    toast('已导出备份');
  }

  function importDataFromText(text) {
    var parsed = JJ.parseBackup(text);
    if (!parsed.ok) { toast(parsed.reason || '无法识别的备份'); return; }
    var incoming;
    if (parsed.kind === 'v3') {
      var check = JJ.validateBackupV3(parsed.data);
      if (!check.valid) { toast('备份校验失败：' + check.errors.slice(0, 2).join('；')); return; }
      incoming = JJ.normalizeState(parsed.data);
    } else {
      incoming = JJ.normalizeState(JJ.migrateV1ToV2(parsed.data));
    }
    /* 原子替换：先校验整包，成功后一次性写入 */
    state = incoming;
    saveState();
    applyTheme(); renderAll();
    toast('导入成功');
  }

  function existingDedupeCtx() {
    var existingTxnIds = new Set();
    var existingBuckets = new Map();
    state.records.forEach(function (r) {
      if (r.importTxnId) existingTxnIds.add(r.importTxnId);
      var bucket = JJImporter ? JJImporter.bucketKey({
        date: r.date, amountCentsOriginal: r.amountInCents, merchant: r.note || '', categoryId: r.accountId
      }) : r._id;
      existingBuckets.set(bucket, (existingBuckets.get(bucket) || 0) + 1);
    });
    return { existingTxnIds: existingTxnIds, existingBuckets: existingBuckets };
  }

  var billPending = null;

  function onBillFile(file) {
    if (!file) return;
    if (!window.JJImporter) { toast('账单解析模块未加载'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var bytes = new Uint8Array(reader.result);
      var ctx = existingDedupeCtx();
      var outcome = JJImporter.previewBillBytes(file.name, bytes, ctx);
      if (!outcome.ok) {
        toast(window.JJImporter.FAILURE_COPY[outcome.code] || '无法识别该账单');
        return;
      }
      billPending = { preview: outcome.preview, source: outcome.sourceLabel };
      renderBillPreview();
    };
    reader.readAsArrayBuffer(file);
  }

  function renderBillPreview() {
    if (!billPending) { $('bill-preview').innerHTML = ''; $('bill-apply').hidden = true; $('bill-clear').hidden = true; return; }
    var p = billPending.preview;
    var rows = p.rows || [];
    var map = accountMap();
    $('bill-preview').innerHTML =
      '<div class="import-hint">识别为' + esc(billPending.source) + '，可入账 ' + p.added + ' 笔，已跳过重复 ' + (p.skippedByTxnId + p.skippedByCount) + ' 笔。</div>' +
      rows.slice(0, 30).map(function (c) {
        var acc = map[c.categoryId];
        return '<div class="preview-row">' + catIcon(c.categoryId) +
          '<div class="meta"><b>' + esc(c.merchant) + '</b><small>' + esc(c.date) + ' · ' + esc(acc ? acc.name : '未分类') + '</small></div>' +
          '<span class="r-value num">' + (c.direction === 'income' ? '+' : '-') + money(c.amountInCents) + '</span></div>';
      }).join('') + (rows.length > 30 ? '<div class="import-hint">其余 ' + (rows.length - 30) + ' 笔略去预览</div>' : '');
    $('bill-apply').hidden = rows.length === 0;
    $('bill-clear').hidden = rows.length === 0;
  }

  function applyBill() {
    if (!billPending) return;
    var rows = billPending.preview.rows || [];
    var backup = state.records.map(function (r) { return Object.assign({}, r); });
    var now = Date.now();
    var accMap = accountMap();
    var made = rows.map(function (c) {
      var catId = c.categoryId;
      if (!accMap[catId]) catId = c.direction === 'income' ? 'preset-8' : 'preset-2';
      return {
        _id: JJ.createId('rec'), accountId: catId, type: c.direction,
        amountInCents: c.amountInCents, note: c.merchant, date: c.date,
        images: [], tags: [], isDeleted: false,
        importTxnId: c.txnId || undefined,
        createdAt: new Date(now).toISOString(), updatedAt: new Date(now).toISOString(),
        createdAtMs: now, updatedAtMs: now
      };
    });
    try {
      state.records = backup.concat(made);
      saveState();
      var after = state.records.length;
      if (after !== backup.length + made.length) throw new Error('写入笔数不一致');
      toast('已导入 ' + made.length + ' 笔');
      billPending = null; renderBillPreview(); closeSheet(); renderAll();
    } catch (e) {
      state.records = backup;
      try { saveState(); } catch (e2) { /* 回滚失败 */ }
      toast('写入失败，已回滚');
    }
  }

  /* ---------------- 主题 / 关于 / 说明 ---------------- */
  function renderThemeSheet() {
    var modes = [['dark', '深色'], ['light', '浅色']];
    $('theme-body').innerHTML =
      '<div class="theme-modes">' + modes.map(function (m) {
        return '<button class="theme-mode' + (state.settings.mode === m[0] ? ' on' : '') + '" data-mode="' + m[0] + '">' + m[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="section-title"><h3>强调色</h3></div>' +
      '<div class="accent-row">' + Object.keys(JJ.ACCENTS).map(function (k) {
        var a = JJ.ACCENTS[k];
        return '<button class="swatch' + (state.settings.accent === k ? ' on' : '') + '" data-accent="' + k + '">' +
          '<i style="background:' + a.solidLight + '"></i><span>' + a.name + '</span></button>';
      }).join('') + '</div>';
  }

  function renderAbout() {
    var pkg = hotPkg();
    var ver = activeVersion();
    $('about-body').innerHTML =
      '<div class="update-box"><div class="update-head"><b>简记 Android</b><span class="update-tag' + (pkg ? ' hot' : '') + '" id="updateTag">' + (pkg ? '热更新' : '内置') + '</span></div>' +
      '<div class="update-status" id="updateStatus"></div>' +
      '<div class="update-actions"><button class="btn-ghost" id="btnCheckUpdate">检查更新</button>' +
      '<button class="btn-ghost" id="btnRestoreBuiltin" hidden>恢复内置版本</button></div></div>' +
      '<div class="guide-note" id="footVersion">简记 Android · v' + ver + ' · 数据仅存本机</div>';
    setUpdateStatus(pkg ? '当前为热更新版本（v' + pkg.version + '）。检查更新需联网，不会上传记录。'
      : '检查更新需联网，仅在你点击时发起请求，不会上传任何记录。');
    if ($('btnRestoreBuiltin')) $('btnRestoreBuiltin').hidden = !pkg;
  }

  function renderGuide() {
    $('guide-body').innerHTML = '<div class="guide">' +
      '<div class="guide-item"><span class="guide-num">1</span><div><b>记一笔</b><p>底部加号进入记账，选择收支与分类，金额、备注、日期、标签可一次填好。</p></div></div>' +
      '<div class="guide-item"><span class="guide-num">2</span><div><b>复制与再记</b><p>详情页可「复制为一笔」；新建页可「保存并再记一笔」，自动保留分类与日期。</p></div></div>' +
      '<div class="guide-item"><span class="guide-num">3</span><div><b>搜索与筛选</b><p>按关键字、分类、日期、金额区间、标签、排序组合查找；每页 20 条。</p></div></div>' +
      '<div class="guide-item"><span class="guide-num">4</span><div><b>备份互通</b><p>导出 v3 JSON 可与小程序、桌面端互通；导入先校验后原子写入，失败不改现有数据。</p></div></div>' +
      '<div class="guide-note">删除的账单先进回收站，恢复后保留原时间；彻底删除不可恢复。</div></div>';
  }

  /* ================= 热更新（沿用内置实现） ================= */
  var updateBusy = false;

  function activeVersion() { return window.JJ_ACTIVE_VERSION || VERSION; }

  function hotPkg() {
    try {
      var raw = localStorage.getItem(HOT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function compareVersion(a, b) {
    var pa = String(a).split('.'), pb = String(b).split('.');
    for (var i = 0; i < 3; i++) {
      var x = Number(pa[i]) || 0, y = Number(pb[i]) || 0;
      if (x !== y) return x > y ? 1 : -1;
    }
    return 0;
  }

  function fetchText(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) { try { ctrl.abort(); } catch (e) { /* 忽略 */ } }
        reject(new Error('网络超时'));
      }, ms || 8000);
      fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      }).then(function (text) {
        if (done) return;
        done = true; clearTimeout(timer); resolve(text);
      }, function (err) {
        if (done) return;
        done = true; clearTimeout(timer); reject(err);
      });
    });
  }

  function sha256(text) {
    if (!(window.crypto && window.crypto.subtle)) return Promise.reject(new Error('设备不支持完整性校验'));
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest('SHA-256', data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ('0' + b.toString(16)).slice(-2);
      }).join('');
    });
  }

  function validManifest(m) {
    if (!m || !/^\d+\.\d+\.\d+$/.test(String(m.version || ''))) return false;
    if (typeof m.base !== 'string' || !/^[\w.\-\/]+$/.test(m.base)) return false;
    if (!m.sha256) return false;
    return ['body', 'css', 'core', 'app', 'importer'].every(function (k) {
      return typeof m.sha256[k] === 'string' && /^[a-f0-9]{64}$/.test(m.sha256[k]);
    });
  }

  function fetchManifest() {
    return new Promise(function (resolve, reject) {
      var pending = HOT_MANIFEST.length;
      var firstErr = null;
      HOT_MANIFEST.forEach(function (url) {
        fetchText(url, 8000).then(function (text) {
          var m = JSON.parse(text);
          if (!validManifest(m)) throw new Error('更新清单格式不正确');
          m.origin = url.slice(0, url.lastIndexOf('/') + 1);
          resolve(m);
        }).catch(function (e) {
          if (!firstErr) firstErr = e;
          pending -= 1;
          if (pending === 0) reject(firstErr || new Error('无法获取更新清单'));
        });
      });
    });
  }

  function downloadPkg(m) {
    var pkg = { version: m.version, notes: String(m.notes || ''), installedAt: Date.now() };
    return ['body', 'css', 'core', 'app', 'importer'].reduce(function (chain, key) {
      return chain.then(function () {
        return fetchText(m.origin + m.base + HOT_FILES[key], 20000).then(function (text) {
          return sha256(text).then(function (hash) {
            if (hash !== m.sha256[key]) throw new Error(HOT_FILES[key] + ' 校验失败');
            pkg[key] = text;
          });
        });
      });
    }, Promise.resolve()).then(function () { return pkg; });
  }

  function setUpdateStatus(text, kind) {
    var el = $('updateStatus');
    if (!el) return;
    el.textContent = text;
    el.className = 'update-status' + (kind ? ' ' + kind : '');
  }

  function setUpdateBusy(busy) {
    updateBusy = busy;
    ['btnCheckUpdate', 'btnRestoreBuiltin'].forEach(function (id) {
      var b = $(id); if (b) b.disabled = busy;
    });
  }

  function checkUpdate() {
    if (updateBusy) return;
    setUpdateBusy(true); setUpdateStatus('正在检查更新…');
    fetchManifest().then(function (m) {
      if (compareVersion(m.version, activeVersion()) <= 0) {
        setUpdateBusy(false); setUpdateStatus('已是最新版本（v' + activeVersion() + '）。');
        return null;
      }
      setUpdateStatus('发现 v' + m.version + '，正在下载并校验…');
      return downloadPkg(m).then(function (pkg) {
        try { localStorage.setItem(HOT_KEY, JSON.stringify(pkg)); }
        catch (e) { throw new Error('本机存储空间不足'); }
        setUpdateStatus('v' + pkg.version + ' 已下载并校验通过，正在重启…', 'ok');
        setTimeout(function () { window.location.reload(); }, 800);
      });
    }).catch(function (e) {
      setUpdateBusy(false);
      setUpdateStatus('检查失败：' + (e && e.message ? e.message : '网络不可用') + '。可稍后重试。', 'bad');
    });
  }

  function restoreBuiltin() {
    openConfirm('恢复内置版本', '将清除已下载的热更新包并重启。记录与设置不受影响。', '恢复并重启', function () {
      try { localStorage.removeItem(HOT_KEY); } catch (e) { /* 忽略 */ }
      window.location.reload();
    });
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target;

      var tabBtn = t.closest('[data-tab]');
      if (tabBtn) {
        var tab = tabBtn.getAttribute('data-tab');
        if (tab === 'editor') openEditor(); else switchTab(tab);
        return;
      }

      var act = t.closest('[data-act]');
      if (act) {
        var a = act.getAttribute('data-act');
        if (a === 'open-search') openSub('search', 'detail');
        else if (a === 'open-budgets') openSub('budgets', 'me');
        else if (a === 'open-recurring') openSub('recurring', 'me');
        else if (a === 'open-cats') openSub('categories', 'me');
        else if (a === 'open-trash') openSub('trash', 'me');
        else if (a === 'open-annual') openSub('annual', 'stats');
        else if (a === 'annual-export') exportAnnualPoster();
        else if (a === 'open-data') { renderDataSheet(); showSheet('sheet-data'); }
        else if (a === 'open-guide') { renderGuide(); showSheet('sheet-guide'); }
        else if (a === 'open-about') { renderAbout(); showSheet('sheet-about'); }
        else if (a === 'open-goal') openGoal();
        return;
      }

      if (t.closest('#editor-close') || t.closest('#editor-scrim')) { closeSheet(); return; }
      if (t.closest('#detail-close') || t.closest('#detail-scrim')) { closeSheet(); return; }
      if (t.closest('#theme-close') || t.closest('#theme-scrim')) { closeSheet(); return; }
      if (t.closest('#data-close') || t.closest('#data-scrim')) { closeSheet(); return; }
      if (t.closest('#guide-close') || t.closest('#guide-scrim')) { closeSheet(); return; }
      if (t.closest('#about-close') || t.closest('#about-scrim')) { closeSheet(); return; }
      if (t.closest('#rule-close') || t.closest('#rule-scrim')) { closeSheet(); return; }
      if (t.closest('#cat-close') || t.closest('#cat-scrim')) { closeSheet(); return; }
      if (t.closest('#confirm-no')) { ui.confirmCb = null; closeSheet(); return; }
      if (t.closest('#confirm-yes')) {
        var cb = ui.confirmCb; ui.confirmCb = null; closeSheet();
        if (cb) setTimeout(cb, 60); return;
      }

      /* 详情 / 条目 */
      var entryBtn = t.closest('[data-entry]');
      if (entryBtn) { openDetail(entryBtn.getAttribute('data-entry')); return; }

      /* 编辑器内部 */
      var addType = t.closest('[data-add-type]');
      if (addType) { ed.type = addType.getAttribute('data-add-type'); renderEditor(); return; }
      var catCell = t.closest('[data-cat]');
      if (catCell) { ed.accountId = catCell.getAttribute('data-cat'); renderEditor(); return; }
      var dayBtn = t.closest('[data-day]');
      if (dayBtn) { ed.date = isoOffset(Number(dayBtn.getAttribute('data-day'))); renderEditor(); return; }
      var keyBtn = t.closest('[data-key]');
      if (keyBtn) { pressKey(keyBtn.getAttribute('data-key')); return; }
      var tagDel = t.closest('[data-tag-del]');
      if (tagDel) { ed.tags.splice(Number(tagDel.getAttribute('data-tag-del')), 1); renderEditorTags(); return; }
      var tagAdd = t.closest('[data-tag-add]');
      if (tagAdd) {
        var tg = tagAdd.getAttribute('data-tag-add');
        if (ed.tags.indexOf(tg) < 0 && ed.tags.length < JJ.MAX_TAGS) ed.tags.push(tg);
        renderEditorTags(); return;
      }
      if (t.closest('#editor-save')) { saveEntry(false); return; }
      if (t.closest('#editor-again')) { saveEntry(true); return; }

      /* 详情操作 */
      if (t.closest('#detail-edit')) {
        var id = $('detail-body').dataset.entryId; closeSheet(); openEditor({ editId: id }); return;
      }
      if (t.closest('#detail-copy')) {
        var rec = state.records.find(function (x) { return x._id === $('detail-body').dataset.entryId; });
        closeSheet(); if (rec) openEditor({ copyFrom: rec }); return;
      }
      if (t.closest('#detail-delete')) { deleteEntry(); return; }

      /* 明细 / 统计导航 */
      var monthBtn = t.closest('[data-month]');
      if (monthBtn) { ui.detailYm = JJ.shiftMonth(ui.detailYm, Number(monthBtn.getAttribute('data-month'))); renderDetail(); return; }
      var statsBtn = t.closest('[data-stats-month]');
      if (statsBtn) { ui.statsYm = JJ.shiftMonth(ui.statsYm, Number(statsBtn.getAttribute('data-stats-month'))); renderStats(); return; }
      var statsType = t.closest('[data-stats-type]');
      if (statsType) { ui.statsType = statsType.getAttribute('data-stats-type'); renderStats(); return; }
      var filterChip = t.closest('[data-filter]');
      if (filterChip) { ui.detailFilter = filterChip.getAttribute('data-filter'); renderDetail(); return; }

      /* 搜索 */
      var sqType = t.closest('[data-sq-type]');
      if (sqType) { sq.type = sqType.getAttribute('data-sq-type'); renderSearch(); return; }
      var sqSort = t.closest('[data-sq-sort]');
      if (sqSort) { sq.sort = sqSort.getAttribute('data-sq-sort'); renderSearch(); return; }
      var sqTag = t.closest('[data-sq-tag]');
      if (sqTag) { var tag = sqTag.getAttribute('data-tag-add') || sqTag.getAttribute('data-sq-tag'); sq.tag = sq.tag === tag ? '' : tag; renderSearch(); return; }

      /* 回收站 */
      var restore = t.closest('[data-trash-restore]');
      if (restore) {
        var r1 = state.records.find(function (x) { return x._id === restore.getAttribute('data-trash-restore'); });
        if (r1) { r1.isDeleted = false; r1.updatedAtMs = Date.now(); r1.updatedAt = new Date(r1.updatedAtMs).toISOString(); saveState(); renderTrash(); renderAll(); toast('已恢复'); }
        return;
      }
      var purge = t.closest('[data-trash-purge]');
      if (purge) {
        var pid = purge.getAttribute('data-trash-purge');
        openConfirm('彻底删除这笔账单', '删除后不可恢复。', '彻底删除', function () {
          state.records = state.records.filter(function (x) { return x._id !== pid; });
          saveState(); renderTrash(); renderAll(); toast('已彻底删除');
        });
        return;
      }

      /* 预算 */
      if (t.closest('#budgets-copy')) {
        var res = JJ.copyBudgetsFromPreviousMonth(state.budgets, state.accounts, ui.budgetYm);
        saveState(); renderBudgets(); toast('已沿用上月 ' + res.copied + ' 条预算'); return;
      }
      var budgetRow = t.closest('[data-budget-row]');
      if (budgetRow) {
        var key = budgetRow.getAttribute('data-budget-row');
        openBudgetEditor(key === '__total__' ? null : key); return;
      }

      /* 周期 */
      if (t.closest('#recurring-add')) { openRuleForm(''); return; }
      var ruleEdit = t.closest('[data-rule-edit]');
      if (ruleEdit) { openRuleForm(ruleEdit.getAttribute('data-rule-edit')); return; }
      var ruleToggle = t.closest('[data-rule-toggle]');
      if (ruleToggle) {
        var rule = state.recurring.find(function (x) { return x._id === ruleToggle.getAttribute('data-rule-toggle'); });
        if (rule) {
          rule.enabled = !rule.enabled;
          var created = rule.enabled ? JJ.materializeDueRecurring(state.records, state.recurring, state.accounts, JJ.todayISO8()) : [];
          state.records = state.records.concat(created);
          saveState(); renderRecurring(); renderAll(); toast(created.length ? '已启用，并生成 ' + created.length + ' 笔' : '已更新');
        }
        return;
      }
      var ruleDel = t.closest('[data-rule-delete]');
      if (ruleDel) {
        var rid = ruleDel.getAttribute('data-rule-delete');
        openConfirm('删除这条周期记账？', '删除后不再自动生成新账单，已生成的记录会保留。', '删除', function () {
          state.recurring = state.recurring.filter(function (x) { return x._id !== rid; });
          saveState(); renderRecurring(); renderAll(); toast('已删除');
        });
        return;
      }

      /* 分类 */
      var catType = t.closest('[data-cat-type]');
      if (catType) { ui.catType = catType.getAttribute('data-cat-type'); renderCategories(); return; }
      var catEdit = t.closest('[data-cat-edit]');
      if (catEdit) { openCatForm(catEdit.getAttribute('data-cat-edit')); return; }
      var catDel = t.closest('[data-cat-delete]');
      if (catDel) { deleteCat(catDel.getAttribute('data-cat-delete')); return; }

      /* 年度 */
      var annualNav = t.closest('[data-annual-nav]');
      if (annualNav) { ui.annualYear += Number(annualNav.getAttribute('data-annual-nav')); renderAnnual(); return; }
      var heatCell = t.closest('[data-heat]');
      if (heatCell) {
        var dayRecords = state.records.filter(function (r) { return r.date === heatCell.getAttribute('data-heat') && !r.isDeleted; });
        if (dayRecords.length === 1) openDetail(dayRecords[0]._id);
        else if (dayRecords.length) { sq = { keyword: '', type: '', start: heatCell.getAttribute('data-heat'), end: heatCell.getAttribute('data-heat'), min: '', max: '', sort: 'date_desc', tag: '', page: 0, results: [], total: 0, hasMore: false }; openSub('search', 'stats'); }
        return;
      }

      /* 数据弹层 */
      if (t.closest('#data-export')) { exportData(); return; }
      if (t.closest('#data-import')) {
        var ta = $('data-import-text');
        ta.hidden = !ta.hidden;
        $('data-paste-actions').hidden = ta.hidden;
        if (!ta.hidden) ta.focus();
        return;
      }
      if (t.closest('#bill-pick')) { $('bill-file').click(); return; }
      if (t.closest('#bill-apply')) { applyBill(); return; }
      if (t.closest('#bill-clear')) { billPending = null; renderBillPreview(); return; }
      if (t.closest('#data-apply-paste')) {
        var text = $('data-import-text').value.trim();
        if (!text) { toast('请先粘贴备份 JSON'); return; }
        importDataFromText(text); return;
      }
      var ruleType = t.closest('[data-rule-type]');
      if (ruleType) { ruleForm.type = ruleType.getAttribute('data-rule-type'); renderRuleForm(); return; }
      if (t.closest('#rule-save')) { saveRule(); return; }
      if (t.closest('#cat-save')) { saveCat(); return; }
      var catAdd = t.closest('[data-cat-add]');
      if (catAdd) { openCatForm('', ''); return; }
      var catChild = t.closest('[data-cat-child]');
      if (catChild) { openCatForm('', catChild.getAttribute('data-cat-child')); return; }
      if (t.closest('#cats-add')) { openCatForm('', ''); return; }

      /* 主题 / 关于 */
      var modeBtn = t.closest('[data-mode]');
      if (modeBtn) { state.settings.mode = modeBtn.getAttribute('data-mode'); saveState(); applyTheme(); renderThemeSheet(); return; }
      var accentBtn = t.closest('[data-accent]');
      if (accentBtn) { state.settings.accent = accentBtn.getAttribute('data-accent'); saveState(); applyTheme(); renderThemeSheet(); return; }
      if (t.closest('#btnCheckUpdate')) { checkUpdate(); return; }
      if (t.closest('#btnRestoreBuiltin')) { restoreBuiltin(); return; }

      /* 导航返回 */
      if (t.closest('#search-back') || t.closest('#trash-back') || t.closest('#budgets-back') ||
        t.closest('#recurring-back') || t.closest('#cats-back') || t.closest('#annual-back')) { backSub(); return; }
      if (t.closest('#detail-prev')) { ui.detailYm = JJ.shiftMonth(ui.detailYm, -1); renderDetail(); return; }
      if (t.closest('#detail-next')) { ui.detailYm = JJ.shiftMonth(ui.detailYm, 1); renderDetail(); return; }
      if (t.closest('#stats-prev')) { ui.statsYm = JJ.shiftMonth(ui.statsYm, -1); renderStats(); return; }
      if (t.closest('#stats-next')) { ui.statsYm = JJ.shiftMonth(ui.statsYm, 1); renderStats(); return; }
      if (t.closest('#budgets-prev')) { ui.budgetYm = JJ.shiftMonth(ui.budgetYm, -1); renderBudgets(); return; }
      if (t.closest('#budgets-next')) { ui.budgetYm = JJ.shiftMonth(ui.budgetYm, 1); renderBudgets(); return; }
      if (t.closest('#annual-prev')) { ui.annualYear -= 1; renderAnnual(); return; }
      if (t.closest('#annual-next')) { ui.annualYear += 1; renderAnnual(); return; }
      if (t.closest('#detail-search')) { openSub('search', 'detail'); return; }
      if (t.closest('#stats-report')) { openSub('annual', 'stats'); return; }
      if (t.closest('#btn-theme')) { renderThemeSheet(); showSheet('sheet-theme'); return; }
    });

    /* 输入框事件 */
    document.addEventListener('input', function (e) {
      var el = e.target;
      if (el.id === 'editor-note') {
        ed.note = el.value;
        if (!ed.accountId || !ed.touchedCat) {
          var g = JJ.guess(el.value);
          if (g && JJ.LEGACY_TO_PRESET[g]) { ed.accountId = JJ.LEGACY_TO_PRESET[g]; renderEditor(); }
        }
      }
      if (el.id === 'editor-tag-input') {
        ed.tagInput = el.value;
      }
      if (el.id === 'search-keyword') { sq.keyword = el.value; runSearch(true); }
      if (el.id === 'search-start') { sq.start = el.value; runSearch(true); }
      if (el.id === 'search-end') { sq.end = el.value; runSearch(true); }
      if (el.id === 'search-min') { sq.min = el.value; runSearch(true); }
      if (el.id === 'search-max') { sq.max = el.value; runSearch(true); }
    });

    document.addEventListener('change', function (e) {
      var el = e.target;
      if (el.id === 'editor-date-pick' && el.value) { ed.date = el.value; renderEditor(); }
      if (el.id === 'rule-account') { ruleForm.accountId = el.value; }
      if (el.id === 'rule-amount') { ruleForm.amountText = el.value; }
      if (el.id === 'rule-note') { ruleForm.note = el.value; }
      if (el.id === 'rule-day') { ruleForm.day = Number(el.value); }
      if (el.id === 'rule-start') { ruleForm.startMonth = el.value; }
      if (el.id === 'cat-name') { catForm.name = el.value; }
      if (el.id === 'bill-file') { onBillFile(el.files && el.files[0]); el.value = ''; }
      if (el.id === 'data-import-text') { /* 导入由按钮触发 */ }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.id === 'editor-tag-input') {
        if (ed.tagInput.trim() && ed.tags.length < JJ.MAX_TAGS) ed.tags.push(JJ.normalizeTags([ed.tagInput])[0]);
        ed.tagInput = ''; renderEditorTags(); e.preventDefault();
      }
      if (e.key === 'Escape' && ui.sheet) closeSheet();
    });

    /* 回到前台 / 首页显示时补生成周期账单 */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        var created = JJ.materializeDueRecurring(state.records, state.recurring, state.accounts, JJ.todayISO8());
        if (created.length) { state.records = state.records.concat(created); saveState(); renderAll(); }
      }
    });
    window.addEventListener('focus', function () {
      var created = JJ.materializeDueRecurring(state.records, state.recurring, state.accounts, JJ.todayISO8());
      if (created.length) { state.records = state.records.concat(created); saveState(); renderAll(); }
    });
  }

  function renderDataSheet() {
    /* 占位：弹层内容在首次打开时已由结构承载，这里保留钩子 */
  }

  function openGoal() {
    var g = state.goals[0] || { name: '', target: 0 };
    openConfirm('存钱目标', '目标「' + (g.name || '未设置') + '」，当前目标金额 ' + money(g.target) + '。版本 1.1.0 目标金额跟随首笔预算，可在后续版本细化。', '知道了', function () {});
  }

  function openBudgetEditor(accountId) {
    var month = ui.budgetYm;
    var existing = state.budgets.find(function (b) { return b.month === month && b.accountId === accountId && !b.isDeleted; });
    var current = existing ? existing.amountInCents : 0;
    var text = prompt('输入预算金额（元）' + (accountId ? '' : '（总预算）'), current ? JJ.formatYuan(current) : '');
    if (text === null) return;
    var cents = JJ.parseAmount(text);
    if (cents < 0) { toast('金额不合法'); return; }
    JJ.upsertBudget(state.budgets, month, accountId, cents);
    saveState(); renderBudgets(); toast('预算已保存');
  }

  function renderAll() {
    $('version').textContent = 'v' + VERSION;
    if (ui.tab === 'home') renderHome();
    else if (ui.tab === 'detail') renderDetail();
    else if (ui.tab === 'stats') renderStats();
    else if (ui.tab === 'me') renderMe();
    if (ui.sub === 'search') renderSearch();
    else if (ui.sub === 'trash') renderTrash();
    else if (ui.sub === 'budgets') renderBudgets();
    else if (ui.sub === 'recurring') renderRecurring();
    else if (ui.sub === 'categories') renderCategories();
    else if (ui.sub === 'annual') renderAnnual();
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('platform-android');
    var created = JJ.materializeDueRecurring(state.records, state.recurring, state.accounts, JJ.todayISO8());
    if (created.length) { state.records = state.records.concat(created); saveState(); }
    applyTheme();
    bind();
    renderAll();
    renderThemeSheet();
    renderAbout();
    switchTab('home');
  }

  boot();
})();
