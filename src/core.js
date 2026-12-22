/* 简记 Android · 共享核心（纯函数，无 DOM 依赖）
 * 口径与小程序 1.4.0 / 桌面端一致：金额整数「分」，日期 YYYY-MM-DD，删除用 isDeleted 墓碑。
 * 本文件同时可在 Node 下直接加载（globalThis），供 shared/core.test.js 零依赖测试。
 */
(function (g) {
  'use strict';

  var SCHEMA_VERSION = 3;
  var STORAGE_KEY_V2 = 'jianji.android.v2';
  var STORAGE_KEY_V1 = 'jianji.android.v1';

  /* ---------- 预设分类（与小程序 PRESET_ACCOUNTS 对齐，id 对齐金样本） ---------- */
  var PRESET_ACCOUNTS = [
    { _id: 'preset-0', name: '餐饮', type: 'expense', icon: '🍜', color: '#E8836A', sortOrder: 0 },
    { _id: 'preset-1', name: '交通', type: 'expense', icon: '🚌', color: '#5B9FE0', sortOrder: 1 },
    { _id: 'preset-2', name: '购物', type: 'expense', icon: '🛍', color: '#8E7CD1', sortOrder: 2 },
    { _id: 'preset-3', name: '居住', type: 'expense', icon: '🏠', color: '#6D5BD0', sortOrder: 3 },
    { _id: 'preset-4', name: '娱乐', type: 'expense', icon: '🎮', color: '#A96FC4', sortOrder: 4 },
    { _id: 'preset-5', name: '医疗', type: 'expense', icon: '💊', color: '#3FB0C4', sortOrder: 5 },
    { _id: 'preset-7', name: '理财', type: 'income', icon: '📈', color: '#4CBFA3', sortOrder: 7 },
    { _id: 'preset-8', name: '工资', type: 'income', icon: '💰', color: '#4CBFA3', sortOrder: 8 }
  ];

  /* 旧 v1 分类键（仅迁移与旧关键词归类用） */
  var LEGACY_EXPENSE = [
    { key: 'food', name: '餐饮', color: '#E8836A' },
    { key: 'grocery', name: '买菜', color: '#6FAE5F' },
    { key: 'kid', name: '孩子', color: '#E9A23B' },
    { key: 'daily', name: '日用', color: '#4FB3A5' },
    { key: 'clothing', name: '服饰', color: '#E5759B' },
    { key: 'home', name: '家庭', color: '#8E7CD1' },
    { key: 'social', name: '人情', color: '#D9736E' },
    { key: 'transport', name: '交通', color: '#5B9FE0' },
    { key: 'medical', name: '医疗', color: '#3FB0C4' },
    { key: 'fun', name: '娱乐', color: '#A96FC4' },
    { key: 'study', name: '学习', color: '#6C7CC9' },
    { key: 'other', name: '其他', color: '#A79DA2' }
  ];
  var LEGACY_INCOME = [
    { key: 'salary', name: '工资', color: '#4CBFA3' },
    { key: 'bonus', name: '奖金', color: '#E9A23B' },
    { key: 'redpack', name: '红包', color: '#D9736E' },
    { key: 'invest', name: '利息', color: '#5B9FE0' },
    { key: 'other_in', name: '其他', color: '#A79DA2' }
  ];

  var LEGACY_MAP = {};
  LEGACY_EXPENSE.concat(LEGACY_INCOME).forEach(function (c) { LEGACY_MAP[c.key] = c; });

  /* 旧 v1 分类键 → 预设分类 id（按名称对齐；未命中的迁移时另建自定义分类） */
  var LEGACY_TO_PRESET = {
    food: 'preset-0',
    transport: 'preset-1',
    grocery: 'preset-2',
    clothing: 'preset-2',
    home: 'preset-3',
    fun: 'preset-4',
    medical: 'preset-5',
    salary: 'preset-8',
    invest: 'preset-7'
  };

  var ACCENTS = {
    blue:   { name: '系统蓝', light: '#0078D4', dark: '#4CC2FF', solidLight: '#0078D4', solidDark: '#0067BC' },
    lilac:  { name: '紫罗兰', light: '#8b7be8', dark: '#8b7be8', solidLight: '#8b7be8', solidDark: '#5e4fb5' },
    teal:   { name: '青蓝',   light: '#00809D', dark: '#4CC9E5', solidLight: '#00809D', solidDark: '#0B6377' },
    green:  { name: '森绿',   light: '#0E7C3A', dark: '#6CCB8F', solidLight: '#0E7C3A', solidDark: '#0A6B31' }
  };

  /* ---------- 日期 ---------- */
  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function isValidDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    var p = date.split('-');
    var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
    if (m < 1 || m > 12) return false;
    return d >= 1 && d <= daysInMonth(y, m);
  }

  function isValidMonth(month) {
    if (!/^\d{4}-\d{2}$/.test(month)) return false;
    var m = Number(month.slice(5, 7));
    return m >= 1 && m <= 12;
  }

  function daysInMonth(y, m) {
    if (m < 1 || m > 12) throw new Error('非法月份: ' + m);
    if (m === 2) return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 29 : 28;
    return [4, 6, 9, 11].indexOf(m) >= 0 ? 30 : 31;
  }

  function todayISO8(nowMs) {
    var d = new Date(nowMs || Date.now());
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function nowISOWithMs(nowMs) {
    var ms = nowMs || Date.now();
    return { iso: new Date(ms).toISOString(), ms: ms };
  }

  function shiftMonth(ym, delta) {
    var p = ym.split('-');
    var total = Number(p[0]) * 12 + (Number(p[1]) - 1) + delta;
    var ny = Math.floor(total / 12);
    var nm = ((total % 12) + 12) % 12;
    return ny + '-' + pad(nm + 1);
  }

  function monthOfDate(date) { return String(date || '').slice(0, 7); }

  function monthOf(iso) { return monthOfDate(iso); }

  function isoOf(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fmtDateCN(iso, withWeek) {
    var p = iso.split('-');
    var s = Number(p[1]) + '月' + Number(p[2]) + '日';
    if (!withWeek) return s;
    var WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return s + ' ' + WEEK[new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay()];
  }

  function ymLabel(ym) {
    var p = ym.split('-');
    return p[0] + '年' + Number(p[1]) + '月';
  }

  /* ---------- 金额 ---------- */
  function fmtCents(cents, opts) {
    opts = opts || {};
    var neg = cents < 0;
    var v = Math.abs(Math.round(cents));
    var s = (v / 100).toFixed(2);
    var parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var out = parts.join('.');
    if (opts.compact && out.slice(-3) === '.00') out = out.slice(0, -3);
    if (opts.sign && !neg) out = '+' + out;
    return (neg ? '-' : '') + out;
  }

  function parseAmount(str) {
    var s = String(str || '').replace(/[^\d.]/g, '');
    var i = s.indexOf('.');
    if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '');
    var f = parseFloat(s);
    if (!isFinite(f)) return 0;
    return Math.round(f * 100);
  }

  function formatYuan(cents) {
    if (!Number.isSafeInteger(cents)) return '0.00';
    var sign = cents < 0 ? '-' : '';
    var abs = Math.abs(cents);
    return sign + Math.floor(abs / 100) + '.' + (abs % 100 < 10 ? '0' : '') + (abs % 100);
  }

  function sumCents(values) {
    return values.reduce(function (a, v) { return a + v; }, 0);
  }

  function ratioOf(part, total) { return total <= 0 ? 0 : part / total; }

  /* ---------- id ---------- */
  var lastMs = 0, seq = 0;
  function createId(prefix) {
    var now = Date.now();
    if (now === lastMs) seq += 1; else { lastMs = now; seq = 0; }
    var rand = Math.floor(Math.random() * 0x10000).toString(36).padStart(4, '0');
    return (prefix || 'r') + '-' + now.toString(36) + '-' + seq.toString(36) + '-' + rand;
  }
  function uid() { return createId('rec'); }

  /* ---------- 标签 ---------- */
  var MAX_TAGS = 5;
  var MAX_TAG_LENGTH = 8;

  function normalizeTags(input) {
    var source = Array.isArray(input)
      ? input
      : typeof input === 'string' ? input.split(/[,，\s]+/) : [];
    var result = [];
    for (var i = 0; i < source.length; i++) {
      var item = source[i];
      if (typeof item !== 'string') continue;
      var tag = item.trim().slice(0, MAX_TAG_LENGTH);
      if (!tag || result.indexOf(tag) >= 0) continue;
      result.push(tag);
      if (result.length >= MAX_TAGS) break;
    }
    return result;
  }

  function collectHistoryTags(records, limit) {
    var counts = {};
    (records || []).forEach(function (r) {
      if (r.isDeleted) return;
      normalizeTags(r.tags).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    return Object.keys(counts)
      .sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); })
      .slice(0, Math.max(0, limit || 20));
  }

  /* ---------- 规范化（补齐墓碑、时间戳、默认字段） ---------- */
  function normalizeAccount(input, now) {
    input = input || {};
    var nowIso = now || new Date().toISOString();
    return {
      _id: typeof input._id === 'string' ? input._id : '',
      name: typeof input.name === 'string' ? input.name : '未分类',
      type: input.type === 'income' ? 'income' : 'expense',
      icon: typeof input.icon === 'string' ? input.icon : 'circle',
      color: typeof input.color === 'string' ? input.color : '#8B7BE8',
      sortOrder: typeof input.sortOrder === 'number' ? input.sortOrder : 0,
      builtIn: input.builtIn === true,
      isDeleted: input.isDeleted === true,
      createdAt: input.createdAt || nowIso,
      updatedAt: input.updatedAt || nowIso,
      parentId: typeof input.parentId === 'string' && input.parentId ? input.parentId : null
    };
  }

  function normalizeRecord(input) {
    input = input || {};
    var now = Date.now();
    var updatedMs = typeof input.updatedAtMs === 'number' ? input.updatedAtMs
      : input.updatedAt ? Date.parse(input.updatedAt) || now : now;
    var createdMs = typeof input.createdAtMs === 'number' ? input.createdAtMs
      : input.createdAt ? Date.parse(input.createdAt) || now : now;
    return {
      _id: typeof input._id === 'string' ? input._id : '',
      accountId: typeof input.accountId === 'string' ? input.accountId : '',
      type: input.type === 'income' ? 'income' : 'expense',
      amountInCents: Number.isSafeInteger(input.amountInCents) ? input.amountInCents : 0,
      note: typeof input.note === 'string' ? input.note : '',
      date: typeof input.date === 'string' ? input.date : '',
      images: Array.isArray(input.images) ? input.images.filter(function (x) { return typeof x === 'string'; }) : [],
      tags: normalizeTags(input.tags),
      isDeleted: input.isDeleted === true,
      createdAt: input.createdAt || new Date(createdMs).toISOString(),
      updatedAt: input.updatedAt || new Date(updatedMs).toISOString(),
      createdAtMs: createdMs,
      updatedAtMs: updatedMs
    };
  }

  function normalizeBudget(input) {
    input = input || {};
    var now = Date.now();
    var updatedMs = typeof input.updatedAtMs === 'number' ? input.updatedAtMs
      : input.updatedAt ? Date.parse(input.updatedAt) || now : now;
    var createdMs = typeof input.createdAtMs === 'number' ? input.createdAtMs
      : input.createdAt ? Date.parse(input.createdAt) || now : now;
    return {
      _id: typeof input._id === 'string' ? input._id : '',
      month: typeof input.month === 'string' ? input.month : '',
      accountId: typeof input.accountId === 'string' ? input.accountId : null,
      amountInCents: Number.isSafeInteger(input.amountInCents) ? input.amountInCents : 0,
      isDeleted: input.isDeleted === true,
      createdAt: input.createdAt || new Date(createdMs).toISOString(),
      updatedAt: input.updatedAt || new Date(updatedMs).toISOString(),
      createdAtMs: createdMs,
      updatedAtMs: updatedMs
    };
  }

  function normalizeRecurring(input) {
    input = input || {};
    var stamps = normalizeBudget(input);
    var rawDay = Number(input.dayOfMonth);
    var day = Number.isFinite(rawDay) ? Math.min(31, Math.max(1, Math.round(rawDay))) : 1;
    return {
      _id: typeof input._id === 'string' ? input._id : '',
      type: input.type === 'income' ? 'income' : 'expense',
      accountId: typeof input.accountId === 'string' ? input.accountId : '',
      amountInCents: Number.isSafeInteger(input.amountInCents) ? input.amountInCents : 0,
      note: typeof input.note === 'string' ? input.note : '',
      dayOfMonth: day,
      startMonth: typeof input.startMonth === 'string' ? input.startMonth : '',
      endMonth: typeof input.endMonth === 'string' && /^\d{4}-\d{2}$/.test(input.endMonth) ? input.endMonth : null,
      enabled: input.enabled !== false,
      isDeleted: input.isDeleted === true,
      createdAt: stamps.createdAt,
      updatedAt: stamps.updatedAt,
      createdAtMs: stamps.createdAtMs,
      updatedAtMs: stamps.updatedAtMs
    };
  }

  /* ---------- 备份校验（v3） ---------- */
  function isRecordObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  function validateBackupV3(input) {
    var errors = [];
    var empty = { valid: false, errors: errors, accounts: [], records: [], budgets: [], recurring: [] };
    if (!isRecordObject(input)) { errors.push('根节点必须是对象'); return empty; }

    var accounts = Array.isArray(input.accounts) ? input.accounts : [];
    var records = Array.isArray(input.records) ? input.records : [];
    var budgets = Array.isArray(input.budgets) ? input.budgets : [];
    var recurring = Array.isArray(input.recurring) ? input.recurring : [];
    if (!Array.isArray(input.accounts)) errors.push('accounts 必须是数组');
    if (!Array.isArray(input.records)) errors.push('records 必须是数组');
    if (!Array.isArray(input.budgets)) errors.push('budgets 必须是数组');
    if (input.recurring !== undefined && !Array.isArray(input.recurring)) errors.push('recurring 必须是数组');

    var seenAcc = {};
    accounts.forEach(function (a, i) {
      if (!a || typeof a._id !== 'string' || !a._id) errors.push('accounts[' + i + '] 缺少 _id');
      if (a && typeof a.name !== 'string') errors.push('accounts[' + i + '].name 非法');
      if (a && a.type !== 'income' && a.type !== 'expense') errors.push('accounts[' + i + '].type 非法');
      if (a) {
        if (seenAcc[a._id]) errors.push('accounts[' + i + '] 存在重复 _id');
        seenAcc[a._id] = true;
      }
    });

    var seenRec = {};
    records.forEach(function (r, i) {
      if (!r || typeof r._id !== 'string' || !r._id) errors.push('records[' + i + '] 缺少 _id');
      if (r && r.type !== 'income' && r.type !== 'expense') errors.push('records[' + i + '].type 非法');
      if (r && !Number.isSafeInteger(r.amountInCents)) errors.push('records[' + i + '].amountInCents 非法');
      if (r && typeof r.date !== 'string') errors.push('records[' + i + '].date 非法');
      else if (r && !isValidDate(r.date)) errors.push('records[' + i + '].date 不是合法日期');
      if (r && !Array.isArray(r.images)) errors.push('records[' + i + '].images 非法');
      if (r && r.tags !== undefined && !Array.isArray(r.tags)) errors.push('records[' + i + '].tags 非法');
      if (r) {
        if (seenRec[r._id]) errors.push('records[' + i + '] 存在重复 _id');
        seenRec[r._id] = true;
      }
    });

    budgets.forEach(function (b, i) {
      if (!b || typeof b.month !== 'string' || !/^\d{4}-\d{2}$/.test(b.month)) errors.push('budgets[' + i + '].month 非法');
      if (b && !Number.isSafeInteger(b.amountInCents)) errors.push('budgets[' + i + '].amountInCents 非法');
    });

    var seenRule = {};
    recurring.forEach(function (rule, i) {
      if (!rule || typeof rule._id !== 'string' || !rule._id) errors.push('recurring[' + i + '] 缺少 _id');
      if (rule && rule.type !== 'income' && rule.type !== 'expense') errors.push('recurring[' + i + '].type 非法');
      if (rule && !Number.isSafeInteger(rule.amountInCents)) errors.push('recurring[' + i + '].amountInCents 非法');
      if (rule && (!Number.isInteger(rule.dayOfMonth) || rule.dayOfMonth < 1 || rule.dayOfMonth > 31)) errors.push('recurring[' + i + '].dayOfMonth 非法');
      if (rule && typeof rule.startMonth !== 'string') errors.push('recurring[' + i + '].startMonth 非法');
      if (rule) {
        if (seenRule[rule._id]) errors.push('recurring[' + i + '] 存在重复 _id');
        seenRule[rule._id] = true;
      }
    });

    return { valid: errors.length === 0, errors: errors, accounts: accounts, records: records, budgets: budgets, recurring: recurring };
  }

  /* ---------- 备份解析：v3 / 旧 android v1，其余拒绝 ---------- */
  function parseBackup(raw) {
    var d;
    if (typeof raw === 'string') {
      try { d = JSON.parse(raw); } catch (e) { return { ok: false, reason: 'JSON 格式不正确' }; }
    } else {
      d = raw;
    }
    if (!isRecordObject(d)) return { ok: false, reason: '备份内容不是对象' };
    if (d.schemaVersion === 3) return { ok: true, kind: 'v3', data: d };
    if (d.app === 'jianji-android' && d.v === 1) return { ok: true, kind: 'android-v1', data: d };
    if (d.schemaVersion !== undefined) return { ok: false, reason: '不支持的备份版本（schemaVersion=' + d.schemaVersion + '）' };
    return { ok: false, reason: '无法识别的备份格式' };
  }

  /* ---------- 旧 v1 → v3 迁移 ---------- */
  function migrateV1ToV2(old) {
    old = old || {};
    var now = Date.now();
    var nowIso = new Date(now).toISOString();
    var entries = Array.isArray(old.entries) ? old.entries : [];
    var nowYM = todayISO8().slice(0, 7);

    var accounts = PRESET_ACCOUNTS.map(function (p) {
      return normalizeAccount({
        _id: p._id, name: p.name, type: p.type, icon: p.icon, color: p.color,
        sortOrder: p.sortOrder, builtIn: true, parentId: null
      }, nowIso);
    });
    var accountIndex = {};
    accounts.forEach(function (a) { accountIndex[a._id] = a; });

    function ensureAccount(oldKey, type) {
      var presetId = LEGACY_TO_PRESET[oldKey];
      if (presetId) return presetId;
      var accKey = 'acc-' + oldKey;
      if (!accountIndex[accKey]) {
        var legacy = LEGACY_MAP[oldKey] || { name: '其他', color: '#A79DA2' };
        accountIndex[accKey] = normalizeAccount({
          _id: accKey, name: legacy.name, type: type, icon: 'circle',
          color: legacy.color, sortOrder: 100, builtIn: false, parentId: null
        }, nowIso);
        accounts.push(accountIndex[accKey]);
      }
      return accKey;
    }

    var records = entries.map(function (e) {
      var type = e.type === 'income' ? 'income' : 'expense';
      var amount = Math.round(Number(e.amount));
      var ts = Number(e.ts) || now;
      var date = String(e.date || '');
      var accountId = ensureAccount(e.cat || 'other', type);
      return normalizeRecord({
        _id: e.id || createId('rec'),
        accountId: accountId,
        type: type,
        amountInCents: Number.isSafeInteger(amount) ? Math.max(0, amount) : 0,
        note: String(e.note || '').slice(0, 100),
        date: isValidDate(date) ? date : todayISO8(),
        images: [],
        tags: [],
        isDeleted: false,
        createdAt: new Date(ts).toISOString(),
        updatedAt: new Date(ts).toISOString(),
        createdAtMs: ts,
        updatedAtMs: ts
      });
    });

    var budgets = [];
    var settings = old.settings || {};
    var settingsOut = {
      mode: settings.mode === 'dark' ? 'dark' : 'dark',
      accent: ACCENTS[settings.accent] ? settings.accent : 'lilac'
    };
    var goals = [];
    if (typeof settings.budget === 'number' && settings.budget >= 0) {
      budgets.push({
        _id: createId('bud'), month: nowYM, accountId: null,
        amountInCents: Math.round(settings.budget), isDeleted: false,
        createdAt: nowIso, updatedAt: nowIso, createdAtMs: now, updatedAtMs: now
      });
    }
    if (settings.goal && (settings.goal.name || settings.goal.target)) {
      goals.push({
        name: String(settings.goal.name || '存钱目标').slice(0, 16),
        target: Math.max(0, Math.round(Number(settings.goal.target) || 0))
      });
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowIso,
      accounts: accounts,
      records: records,
      budgets: budgets,
      recurring: [],
      settings: settingsOut,
      goals: goals
    };
  }

  /* ---------- 导出 v3 ---------- */
  function buildBackupV3(state) {
    return {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      accounts: state.accounts,
      records: state.records,
      budgets: state.budgets,
      recurring: state.recurring,
      settings: state.settings,
      goals: state.goals
    };
  }

  /* ---------- 分类视图 ---------- */
  function listAccounts(all, type) {
    var filtered = all.filter(function (a) {
      return !a.isDeleted && (!type || a.type === type);
    });
    var top = filtered.filter(function (a) { return !a.parentId; })
      .sort(function (a, b) { return a.sortOrder - b.sortOrder || a._id.localeCompare(b._id); });
    var topIds = {};
    top.forEach(function (a) { topIds[a._id] = true; });
    var result = [];
    top.forEach(function (parent) {
      result.push(parent);
      filtered.filter(function (a) { return a.parentId === parent._id; })
        .sort(function (a, b) { return a.sortOrder - b.sortOrder || a._id.localeCompare(b._id); })
        .forEach(function (c) { result.push(c); });
    });
    filtered.filter(function (a) { return a.parentId && !topIds[a.parentId]; })
      .sort(function (a, b) { return a.sortOrder - b.sortOrder || a._id.localeCompare(b._id); })
      .forEach(function (o) { result.push(o); });
    return result;
  }

  function hasActiveChildren(accounts, parentId) {
    return accounts.some(function (a) { return !a.isDeleted && a.parentId === parentId; });
  }

  function accountName(accounts, accountId) {
    var acc = accounts.find(function (a) { return a._id === accountId; });
    return acc ? acc.name : '未分类';
  }

  /* ---------- 记录查询 ---------- */
  function activeRecords(records) { return records.filter(function (r) { return !r.isDeleted; }); }

  function filterRecords(options) {
    options = options || {};
    var list = options.includeDeleted ? (options.records || []).slice() : activeRecords(options.records || []);
    if (options.month) list = list.filter(function (r) { return monthOfDate(r.date) === options.month; });
    if (options.type) list = list.filter(function (r) { return r.type === options.type; });
    if (options.accountId) list = list.filter(function (r) { return r.accountId === options.accountId; });
    if (options.startDate) list = list.filter(function (r) { return r.date >= options.startDate; });
    if (options.endDate) list = list.filter(function (r) { return r.date <= options.endDate; });
    if (typeof options.minCents === 'number' && isFinite(options.minCents)) {
      list = list.filter(function (r) { return r.amountInCents >= options.minCents; });
    }
    if (typeof options.maxCents === 'number' && isFinite(options.maxCents)) {
      list = list.filter(function (r) { return r.amountInCents <= options.maxCents; });
    }
    if (options.tag) {
      var tag = normalizeTags([options.tag])[0];
      if (tag) list = list.filter(function (r) { return (r.tags || []).indexOf(tag) >= 0; });
    }
    if (options.keyword && options.keyword.trim()) {
      var kw = options.keyword.trim().toLowerCase();
      var accountIds = {};
      (options.keywordAccountIds || []).forEach(function (id) { accountIds[id] = true; });
      list = list.filter(function (r) {
        return (r.note || '').toLowerCase().indexOf(kw) >= 0 ||
          accountIds[r.accountId] ||
          (r.tags || []).some(function (t) { return t.toLowerCase().indexOf(kw) >= 0; });
      });
    }
    var sortBy = options.sortBy || 'date_desc';
    list.sort(function (a, b) {
      if (sortBy === 'amount_desc' || sortBy === 'amount_asc') {
        if (a.amountInCents !== b.amountInCents) {
          return sortBy === 'amount_desc' ? b.amountInCents - a.amountInCents : a.amountInCents - b.amountInCents;
        }
      }
      if (a.date !== b.date) return a.date > b.date ? -1 : 1;
      return b.createdAtMs - a.createdAtMs;
    });
    return list;
  }

  function queryRecords(options) {
    options = options || {};
    var list = filterRecords(options);
    var page = options.page || 0;
    var size = options.pageSize || 20;
    return list.slice(page * size, (page + 1) * size);
  }

  /* ---------- 统计 ---------- */
  function recordsOfMonth(records, month) {
    return activeRecords(records).filter(function (r) { return monthOfDate(r.date) === month; });
  }

  function summarizeMonth(records, month) {
    var list = recordsOfMonth(records, month);
    var income = sumCents(list.filter(function (r) { return r.type === 'income'; }).map(function (r) { return r.amountInCents; }));
    var expense = sumCents(list.filter(function (r) { return r.type === 'expense'; }).map(function (r) { return r.amountInCents; }));
    return { month: month, incomeInCents: income, expenseInCents: expense, balanceInCents: income - expense };
  }

  function categoryRatios(records, accounts, month, type) {
    type = type || 'expense';
    var list = recordsOfMonth(records, month).filter(function (r) { return r.type === type; });
    var total = sumCents(list.map(function (r) { return r.amountInCents; }));
    var accountMap = {};
    accounts.filter(function (a) { return !a.isDeleted; }).forEach(function (a) { accountMap[a._id] = a; });
    var byAccount = {};
    list.forEach(function (r) {
      var acc = accountMap[r.accountId];
      var targetId = r.accountId;
      if (acc && acc.parentId) {
        var parent = accountMap[acc.parentId];
        if (parent) targetId = parent._id;
      }
      byAccount[targetId] = (byAccount[targetId] || 0) + r.amountInCents;
    });
    return Object.keys(byAccount).map(function (id) {
      var acc = accountMap[id];
      return {
        accountId: id,
        name: acc ? acc.name : '未分类',
        color: acc ? acc.color : '#8B7BE8',
        amountInCents: byAccount[id],
        ratio: ratioOf(byAccount[id], total)
      };
    }).sort(function (a, b) { return b.amountInCents - a.amountInCents; });
  }

  function comparePreviousMonth(records, month) {
    var prev = shiftMonth(month, -1);
    var cur = summarizeMonth(records, month).expenseInCents;
    var before = summarizeMonth(records, prev).expenseInCents;
    var delta = cur - before;
    return {
      month: month, previousMonth: prev,
      currentExpenseInCents: cur, previousExpenseInCents: before,
      deltaInCents: delta,
      percent: before > 0 ? delta / before : null
    };
  }

  function dailyAverageExpense(records, month, todayISO) {
    var p = month.split('-');
    var todayMonth = todayISO.slice(0, 7);
    var divisor = 0;
    if (month === todayMonth) divisor = Number(todayISO.slice(8, 10));
    else if (month < todayMonth) divisor = daysInMonth(Number(p[0]), Number(p[1]));
    var total = summarizeMonth(records, month).expenseInCents;
    if (divisor <= 0 || total <= 0) return 0;
    return Math.round(total / divisor);
  }

  function topExpenseRecords(records, month, limit) {
    return recordsOfMonth(records, month)
      .filter(function (r) { return r.type === 'expense'; })
      .sort(function (a, b) {
        if (a.amountInCents !== b.amountInCents) return b.amountInCents - a.amountInCents;
        if (a.date !== b.date) return a.date > b.date ? -1 : 1;
        return b.createdAtMs - a.createdAtMs;
      })
      .slice(0, Math.max(0, limit || 5));
  }

  function monthDailyTotals(records, month) {
    var p = month.split('-');
    var totalDays = daysInMonth(Number(p[0]), Number(p[1]));
    var totals = [];
    for (var day = 1; day <= totalDays; day++) {
      totals.push({ date: month + '-' + pad(day), day: day, expenseInCents: 0, incomeInCents: 0, count: 0 });
    }
    var index = {};
    totals.forEach(function (t) { index[t.date] = t; });
    recordsOfMonth(records, month).forEach(function (r) {
      var bucket = index[r.date];
      if (!bucket) return;
      bucket.count += 1;
      if (r.type === 'expense') bucket.expenseInCents += r.amountInCents;
      else bucket.incomeInCents += r.amountInCents;
    });
    return totals;
  }

  /* 热力日历：周一为首列，补齐 7 列；按当月最大支出分 0–4 级 */
  function buildCalendarCells(month, totals) {
    var p = month.split('-');
    var totalDays = daysInMonth(Number(p[0]), Number(p[1]));
    var firstWeekday = new Date(Number(p[0]), Number(p[1]) - 1, 1).getDay();
    var offset = (firstWeekday + 6) % 7;
    var totalMap = {};
    totals.forEach(function (t) { totalMap[t.date] = t; });
    var maxExpense = totals.reduce(function (m, t) { return Math.max(m, t.expenseInCents); }, 0);
    var cells = [];
    var i;
    for (i = 0; i < offset; i++) cells.push({ date: '', day: 0, expenseInCents: 0, level: 0 });
    for (var day = 1; day <= totalDays; day++) {
      var date = month + '-' + pad(day);
      var amount = totalMap[date] ? totalMap[date].expenseInCents : 0;
      var level = 0;
      if (amount > 0 && maxExpense > 0) level = Math.min(4, Math.max(1, Math.ceil((amount / maxExpense) * 4)));
      cells.push({ date: date, day: day, expenseInCents: amount, level: level });
    }
    while (cells.length % 7 !== 0) cells.push({ date: '', day: 0, expenseInCents: 0, level: 0 });
    return cells;
  }

  /* ---------- 预算 ---------- */
  function findBudgetSpot(budgets, month, accountId) {
    for (var i = 0; i < budgets.length; i++) {
      if (budgets[i].month === month && budgets[i].accountId === accountId) return i;
    }
    return -1;
  }

  function upsertBudget(budgets, month, accountId, amountInCents) {
    if (!isValidMonth(month)) throw new Error('月份格式非法');
    if (!Number.isSafeInteger(amountInCents) || amountInCents < 0) throw new Error('预算金额必须为非负整数分');
    var idx = findBudgetSpot(budgets, month, accountId);
    var nowMs = Date.now();
    var nowIso = new Date(nowMs).toISOString();
    if (idx >= 0) {
      budgets[idx] = Object.assign({}, budgets[idx], {
        amountInCents: amountInCents, isDeleted: false, updatedAt: nowIso, updatedAtMs: nowMs
      });
      return budgets[idx];
    }
    var budget = {
      _id: createId('bud'), month: month, accountId: accountId, amountInCents: amountInCents,
      isDeleted: false, createdAt: nowIso, updatedAt: nowIso, createdAtMs: nowMs, updatedAtMs: nowMs
    };
    budgets.push(budget);
    return budget;
  }

  function copyBudgetsFromPreviousMonth(budgets, accounts, targetMonth) {
    if (!isValidMonth(targetMonth)) throw new Error('月份格式非法');
    var prev = shiftMonth(targetMonth, -1);
    var activeAccountIds = {};
    accounts.filter(function (a) { return a.type === 'expense' && !a.parentId && !a.isDeleted; })
      .forEach(function (a) { activeAccountIds[a._id] = true; });
    var occupied = {};
    budgets.forEach(function (b) {
      if (b.month === targetMonth && !b.isDeleted) occupied[b.accountId || '__total__'] = true;
    });
    var copied = 0, skipped = 0;
    budgets.forEach(function (b) {
      if (b.month !== prev || b.isDeleted) return;
      var key = b.accountId || '__total__';
      var accountOk = b.accountId === null || activeAccountIds[b.accountId];
      if (!accountOk || occupied[key]) { skipped += 1; return; }
      upsertBudget(budgets, targetMonth, b.accountId, b.amountInCents);
      occupied[key] = true;
      copied += 1;
    });
    return { copied: copied, skipped: skipped };
  }

  function dailyAllowance(remainInCents, month, todayISO) {
    if (!Number.isFinite(remainInCents) || remainInCents <= 0) return 0;
    var p = month.split('-');
    var todayMonth = todayISO.slice(0, 7);
    if (month < todayMonth) return 0;
    var totalDays = daysInMonth(Number(p[0]), Number(p[1]));
    var remainDays = month === todayMonth ? totalDays - Number(todayISO.slice(8, 10)) + 1 : totalDays;
    if (remainDays <= 0) return 0;
    return Math.floor(remainInCents / remainDays);
  }

  function computeProgress(month, records, accounts, budgets) {
    var monthBudgets = budgets.filter(function (b) { return b.month === month && !b.isDeleted; });
    var spent = records.filter(function (r) { return !r.isDeleted && r.type === 'expense' && monthOfDate(r.date) === month; });
    var accountMap = {};
    accounts.filter(function (a) { return !a.isDeleted; }).forEach(function (a) { accountMap[a._id] = a; });
    var childIdsByParent = {};
    accounts.filter(function (a) { return !a.isDeleted && a.parentId; }).forEach(function (a) {
      var bucket = childIdsByParent[a.parentId] || {};
      bucket[a._id] = true;
      childIdsByParent[a.parentId] = bucket;
    });
    var totalSpent = spent.reduce(function (s, r) { return s + r.amountInCents; }, 0);

    return monthBudgets.map(function (b) {
      var isTotal = b.accountId === null;
      var childIds = b.accountId ? childIdsByParent[b.accountId] : undefined;
      var spentInCents = isTotal ? totalSpent : spent
        .filter(function (r) { return r.accountId === b.accountId || (childIds && childIds[r.accountId]); })
        .reduce(function (s, r) { return s + r.amountInCents; }, 0);
      var ratio = b.amountInCents > 0 ? spentInCents / b.amountInCents : 0;
      var acc = b.accountId ? accountMap[b.accountId] : undefined;
      return {
        accountId: b.accountId,
        name: isTotal ? '本月总预算' : (acc ? acc.name : '已删除分类'),
        color: isTotal ? '' : (acc ? acc.color : ''),
        budgetInCents: b.amountInCents,
        spentInCents: spentInCents,
        remainInCents: b.amountInCents - spentInCents,
        ratio: ratio,
        warning: ratio >= 0.8 && ratio < 1,
        over: ratio >= 1
      };
    });
  }

  /* ---------- 周期记账 ---------- */
  function buildRecurringRecordId(ruleId, month) { return 'rec-rc-' + ruleId + '-' + month; }

  /* 到期生成记录：确定性 id，查全量含墓碑防复活；小月取月末 */
  function materializeDueRecurring(records, rules, accounts, todayISO) {
    todayISO = todayISO || todayISO8();
    if (!isValidDate(todayISO)) return [];
    var todayMonth = todayISO.slice(0, 7);
    var activeAccounts = {};
    accounts.forEach(function (a) { activeAccounts[a._id] = true; });
    var allRecords = records || [];
    var existingIds = {};
    allRecords.forEach(function (r) { existingIds[r._id] = true; });
    var created = [];

    rules.forEach(function (rule) {
      if (!rule.enabled || rule.isDeleted || !activeAccounts[rule.accountId]) return;
      if (!isValidMonth(rule.startMonth) || rule.startMonth > todayMonth) return;
      if (rule.endMonth !== null && rule.endMonth < rule.startMonth) return;
      var month = rule.startMonth;
      while (month <= todayMonth) {
        if (rule.endMonth !== null && month > rule.endMonth) break;
        var recordId = buildRecurringRecordId(rule._id, month);
        if (existingIds[recordId]) { month = shiftMonth(month, 1); continue; }
        var p = month.split('-');
        var day = Math.min(rule.dayOfMonth, daysInMonth(Number(p[0]), Number(p[1])));
        var date = month + '-' + pad(day);
        if (date > todayISO) break;
        var now = nowISOWithMs();
        var record = {
          _id: recordId,
          accountId: rule.accountId,
          type: rule.type,
          amountInCents: rule.amountInCents,
          note: rule.note,
          date: date,
          images: [],
          tags: [],
          isDeleted: false,
          createdAt: now.iso,
          updatedAt: now.iso,
          createdAtMs: now.ms,
          updatedAtMs: now.ms
        };
        existingIds[recordId] = true;
        created.push(record);
        month = shiftMonth(month, 1);
      }
    });
    return created;
  }

  /* ---------- 年度报告 ---------- */
  function recordsOfYear(records, year) {
    var prefix = String(year).padStart(4, '0') + '-';
    return activeRecords(records).filter(function (r) { return r.date.indexOf(prefix) === 0; });
  }

  function buildAnnualReport(records, accounts, year, todayISO) {
    var list = recordsOfYear(records, year);
    var expenseList = list.filter(function (r) { return r.type === 'expense'; });
    var incomeList = list.filter(function (r) { return r.type === 'income'; });
    var expenseInCents = sumCents(expenseList.map(function (r) { return r.amountInCents; }));
    var incomeInCents = sumCents(incomeList.map(function (r) { return r.amountInCents; }));

    var monthly = [];
    for (var month = 1; month <= 12; month++) {
      var monthKey = String(year).padStart(4, '0') + '-' + pad(month);
      var monthRecords = list.filter(function (r) { return r.date.indexOf(monthKey) === 0; });
      monthly.push({
        month: month, label: month + '月',
        expenseInCents: sumCents(monthRecords.filter(function (r) { return r.type === 'expense'; }).map(function (r) { return r.amountInCents; })),
        incomeInCents: sumCents(monthRecords.filter(function (r) { return r.type === 'income'; }).map(function (r) { return r.amountInCents; }))
      });
    }
    var activeMonths = monthly.filter(function (m) { return m.expenseInCents > 0 || m.incomeInCents > 0; }).length;

    var todayYear = todayISO ? Number(todayISO.slice(0, 4)) : null;
    var todayMonth = todayISO ? Number(todayISO.slice(5, 7)) : 12;
    var divisor = todayYear === year && todayMonth > 0 ? todayMonth : 12;
    var monthlyAverage = activeMonths > 0 && divisor > 0 ? Math.round(expenseInCents / divisor) : 0;

    var dayMap = {};
    expenseList.forEach(function (r) {
      var item = dayMap[r.date] || { date: r.date, expenseInCents: 0, count: 0 };
      item.expenseInCents += r.amountInCents;
      item.count += 1;
      dayMap[r.date] = item;
    });
    var days = Object.keys(dayMap).map(function (k) { return dayMap[k]; }).sort(function (a, b) {
      if (b.expenseInCents !== a.expenseInCents) return b.expenseInCents - a.expenseInCents;
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    });
    var maxExpenseDay = days.length > 0 ? days[0] : null;

    var accountMap = {};
    accounts.filter(function (a) { return !a.isDeleted; }).forEach(function (a) { accountMap[a._id] = a; });
    var categoryMap = {};
    expenseList.forEach(function (r) {
      var acc = accountMap[r.accountId];
      var targetId = r.accountId, targetAcc = acc;
      if (acc && acc.parentId) {
        var parent = accountMap[acc.parentId];
        if (parent) { targetId = parent._id; targetAcc = parent; }
      }
      var existing = categoryMap[targetId];
      if (existing) { existing.amountInCents += r.amountInCents; existing.count += 1; return; }
      categoryMap[targetId] = {
        accountId: targetId,
        name: targetAcc ? targetAcc.name : '未分类',
        color: targetAcc ? targetAcc.color : '#8B7BE8',
        amountInCents: r.amountInCents, ratio: 0, count: 1
      };
    });
    var topCategories = Object.keys(categoryMap).map(function (id) {
      var item = categoryMap[id];
      return Object.assign({}, item, { ratio: ratioOf(item.amountInCents, expenseInCents) });
    }).sort(function (a, b) {
      if (b.amountInCents !== a.amountInCents) return b.amountInCents - a.amountInCents;
      return a.accountId < b.accountId ? -1 : a.accountId > b.accountId ? 1 : 0;
    });
    var topCategory = topCategories.length > 0 ? topCategories[0] : null;

    var topRecords = expenseList.slice().sort(function (a, b) {
      if (b.amountInCents !== a.amountInCents) return b.amountInCents - a.amountInCents;
      if (a.date !== b.date) return a.date > b.date ? -1 : 1;
      return b.createdAtMs - a.createdAtMs;
    }).slice(0, 5);

    return {
      year: year,
      hasData: list.length > 0,
      recordCount: list.length,
      expenseInCents: expenseInCents,
      incomeInCents: incomeInCents,
      balanceInCents: incomeInCents - expenseInCents,
      activeMonths: activeMonths,
      activeDays: new Set(list.map(function (r) { return r.date; })).size,
      monthlyAverageExpenseInCents: monthlyAverage,
      maxExpenseDay: maxExpenseDay,
      topCategory: topCategory,
      topCategories: topCategories,
      monthly: monthly,
      topRecords: topRecords
    };
  }

  /* ---------- 关键词自动归类（沿用旧口径） ---------- */
  var KEYWORDS = {
    kid: ['奶粉', '尿不湿', '纸尿裤', '玩具', '童装', '童鞋', '绘本', '幼儿园', '学费', '疫苗', '宝宝', '积木', '辅导班', '兴趣班', '儿童', '补习', '奶瓶', '辅食'],
    grocery: ['菜市场', '超市', '生鲜', '蔬菜', '水果', '排骨', '鸡蛋', '粮油', '大米', '海鲜', '猪肉', '牛肉', '鸡肉', '速冻'],
    food: ['早餐', '午餐', '晚餐', '外卖', '吃饭', '餐厅', '饭店', '快餐', '食堂', '奶茶', '咖啡', '烧烤', '火锅', '麦当劳', '肯德基', '星巴克', '汉堡', '小吃', '夜宵', '聚餐'],
    home: ['房租', '水费', '电费', '燃气', '物业', '宽带', '话费', '家电', '家具', '维修', '装修', '取暖'],
    social: ['红包', '礼金', '随礼', '份子', '送礼', '结婚', '生日礼', '人情', '压岁钱', '礼盒'],
    transport: ['打车', '公交', '地铁', '加油', '油费', '停车', '高铁', '火车', '机票', '滴滴', '出租车', '共享单车', '过路费', '洗车', '违章', '网约车', '充电桩'],
    medical: ['医院', '挂号', '药店', '体检', '看病', '门诊', '住院', '药费', '牙科', '口腔', '疫苗', '买药'],
    daily: ['纸巾', '洗衣液', '牙膏', '洗发', '沐浴', '清洁', '日用品', '垃圾袋', '拖鞋', '雨伞', '电池', '湿巾'],
    clothing: ['衣服', '裤子', '外套', '鞋', '包包', '化妆品', '护肤', '面膜', '口红', '内衣', '袜子', '羽绒服'],
    fun: ['电影', '旅游', '门票', '健身', '美容', '按摩', '游戏', '露营', '摄影', '演出', '宠物'],
    study: ['课程', '培训', '网课', '资料', '考试', '报名费', '教材', '会员', '书籍', '书店', '学习'],
    invest: ['利息', '存款', '国债', '理财', '基金', '股票', '分红', '赎回'],
    salary: ['工资', '薪水', '月薪', '发薪'],
    bonus: ['奖金', '年终奖', '绩效'],
    redpack: ['红包', '压岁钱'],
    other_in: ['退款', '报销']
  };

  function guess(text) {
    var s = String(text || '').trim();
    if (!s) return null;
    var best = null;
    Object.keys(KEYWORDS).forEach(function (cat) {
      KEYWORDS[cat].forEach(function (kw) {
        if (s.indexOf(kw) >= 0 && (!best || kw.length > best.len)) best = { cat: cat, len: kw.length };
      });
    });
    return best ? best.cat : null;
  }

  var api = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    STORAGE_KEY_V2: STORAGE_KEY_V2,
    STORAGE_KEY_V1: STORAGE_KEY_V1,
    PRESET_ACCOUNTS: PRESET_ACCOUNTS,
    LEGACY_EXPENSE: LEGACY_EXPENSE,
    LEGACY_INCOME: LEGACY_INCOME,
    ACCENTS: ACCENTS,
    MAX_TAGS: MAX_TAGS,
    MAX_TAG_LENGTH: MAX_TAG_LENGTH,

    isValidDate: isValidDate,
    isValidMonth: isValidMonth,
    daysInMonth: daysInMonth,
    todayISO8: todayISO8,
    nowISOWithMs: nowISOWithMs,
    shiftMonth: shiftMonth,
    monthOfDate: monthOfDate,
    monthOf: monthOf,
    isoOf: isoOf,
    fmtDateCN: fmtDateCN,
    ymLabel: ymLabel,

    fmtCents: fmtCents,
    parseAmount: parseAmount,
    formatYuan: formatYuan,
    sumCents: sumCents,
    ratioOf: ratioOf,
    createId: createId,
    uid: uid,

    normalizeTags: normalizeTags,
    collectHistoryTags: collectHistoryTags,

    normalizeAccount: normalizeAccount,
    normalizeRecord: normalizeRecord,
    normalizeBudget: normalizeBudget,
    normalizeRecurring: normalizeRecurring,

    validateBackupV3: validateBackupV3,
    parseBackup: parseBackup,
    migrateV1ToV2: migrateV1ToV2,
    buildBackupV3: buildBackupV3,

    listAccounts: listAccounts,
    hasActiveChildren: hasActiveChildren,
    accountName: accountName,

    activeRecords: activeRecords,
    filterRecords: filterRecords,
    queryRecords: queryRecords,

    recordsOfMonth: recordsOfMonth,
    summarizeMonth: summarizeMonth,
    categoryRatios: categoryRatios,
    comparePreviousMonth: comparePreviousMonth,
    dailyAverageExpense: dailyAverageExpense,
    topExpenseRecords: topExpenseRecords,
    monthDailyTotals: monthDailyTotals,
    buildCalendarCells: buildCalendarCells,

    upsertBudget: upsertBudget,
    copyBudgetsFromPreviousMonth: copyBudgetsFromPreviousMonth,
    dailyAllowance: dailyAllowance,
    computeProgress: computeProgress,

    buildRecurringRecordId: buildRecurringRecordId,
    materializeDueRecurring: materializeDueRecurring,

    recordsOfYear: recordsOfYear,
    buildAnnualReport: buildAnnualReport,

    guess: guess
  };

  g.JJ = api;
})(typeof window !== 'undefined' ? window : globalThis);
