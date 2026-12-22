/** shared/core.test.js —— 核心逻辑确定性单测（Node 直接跑，零依赖） */
const assert = require('assert')
const fs = require('fs')
const path = require('path')

const coreCode = fs.readFileSync(path.join(__dirname, '..', 'src', 'core.js'), 'utf8')
eval(coreCode)
const JJ = globalThis.JJ

let pass = 0, fail = 0
function t(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name) }
  catch (e) { fail++; console.log('  ✗ ' + name + ' → ' + e.message) }
}

function loadFixture() {
  const p = path.join(__dirname, 'fixtures', 'jin-sample-v3.json')
  return JSON.parse(fs.readFileSync(p, 'utf8'))
}

console.log('=== 金样本 v3 校验 ===')
const sample = loadFixture()
const v = JJ.validateBackupV3(sample)
t('校验通过，无错误', () => {
  assert.strictEqual(v.valid, true)
  assert.deepStrictEqual(v.errors, [])
})

const visible = JJ.filterRecords({ records: sample.records, includeDeleted: false })
const all = sample.records
t('可见记录 2 笔', () => assert.strictEqual(visible.length, 2))
t('含墓碑共 3 笔', () => assert.strictEqual(all.length, 3))
t('支出 28.00 元', () => assert.strictEqual(JJ.summarizeMonth(all, '2026-12').expenseInCents, 2800))
t('收入 5000.00 元', () => assert.strictEqual(JJ.summarizeMonth(all, '2026-12').incomeInCents, 500000))
t('结余 4972.00 元', () => assert.strictEqual(JJ.summarizeMonth(all, '2026-12').balanceInCents, 497200))

const coffee = sample.records.find(r => r._id === 'rec-test-coffee-1')
t('咖啡记录标签为 [咖啡, 工作日]', () => assert.deepStrictEqual(coffee.tags, ['咖啡', '工作日']))
const coffeeAcc = sample.accounts.find(a => a._id === 'acc-test-coffee')
t('咖啡挂在餐饮 preset-0 下', () => assert.strictEqual(coffeeAcc.parentId, 'preset-0'))

t('预算 2 条', () => assert.strictEqual(sample.budgets.length, 2))
t('周期规则 1 条', () => assert.strictEqual(sample.recurring.length, 1))
t('周期规则开始月 2027-01', () => assert.strictEqual(sample.recurring[0].startMonth, '2027-01'))
t('未到期规则不会生成记录', () => {
  const created = JJ.materializeDueRecurring(sample.records, sample.recurring, sample.accounts, '2026-12-22')
  assert.deepStrictEqual(created, [])
})

console.log('=== 导出再回读 ===')
const backup = JJ.buildBackupV3({
  accounts: sample.accounts, records: sample.records, budgets: sample.budgets,
  recurring: sample.recurring, settings: { mode: 'dark', accent: 'lilac' }, goals: []
})
const parsed = JJ.parseBackup(JSON.stringify(backup))
t('回读识别为 v3', () => {
  assert.strictEqual(parsed.ok, true)
  assert.strictEqual(parsed.kind, 'v3')
})
const recheck = JJ.validateBackupV3(parsed.data)
t('回读后校验通过且记录数一致', () => {
  assert.strictEqual(recheck.valid, true)
  assert.strictEqual(recheck.records.length, 3)
  assert.strictEqual(JJ.filterRecords({ records: recheck.records }).length, 2)
})

console.log('=== 旧 jianji.android v1 迁移 ===')
const oldV1 = {
  app: 'jianji-android', v: 1,
  entries: [
    { id: 'e1', type: 'expense', amount: 380, cat: 'food', note: '午餐', date: '2026-12-21', ts: 1797800000000 },
    { id: 'e2', type: 'income', amount: 180000, cat: 'salary', note: '工资', date: '2026-12-20', ts: 1797700000000 }
  ],
  settings: { mode: 'dark', accent: 'blue', budget: 600000, goal: { name: '存款', target: 200000 } }
}
const migrated = JJ.migrateV1ToV2(oldV1)
t('迁移后 schemaVersion 为 3', () => assert.strictEqual(migrated.schemaVersion, 3))
t('记录映射到预设分类', () => {
  assert.strictEqual(migrated.records[0].accountId, 'preset-0')
  assert.strictEqual(migrated.records[1].accountId, 'preset-8')
})
t('金额以分保留', () => assert.strictEqual(migrated.records[0].amountInCents, 380))
t('旧预算写成当月总预算行', () => {
  assert.strictEqual(migrated.budgets[0].accountId, null)
  assert.strictEqual(migrated.budgets[0].amountInCents, 600000)
})
t('目标写入 goals 扩展字段', () => {
  assert.strictEqual(migrated.goals[0].name, '存款')
  assert.strictEqual(migrated.goals[0].target, 200000)
})
t('主题色留在 settings', () => assert.strictEqual(migrated.settings.accent, 'blue'))

console.log('=== 备份格式识别与拒绝 ===')
t('未知版本拒绝', () => assert.strictEqual(JJ.parseBackup({ schemaVersion: 2 }).ok, false))
t('无法识别格式拒绝', () => assert.strictEqual(JJ.parseBackup({ foo: 1 }).ok, false))
t('旧 android v1 识别成功', () => assert.strictEqual(JJ.parseBackup({ app: 'jianji-android', v: 1 }).kind, 'android-v1'))

console.log('=== 标签 ===')
t('trim / 去空 / 去重 / 截断 8 字 / 最多 5 个', () => {
  assert.deepStrictEqual(JJ.normalizeTags([' 咖啡 ', '咖啡', '工作日', '', '工作日', '一二三四五六七八九十']),
    ['咖啡', '工作日', '一二三四五六七八'])
})
t('字符串按逗号空白拆分', () => assert.deepStrictEqual(JJ.normalizeTags('a, b  c'), ['a', 'b', 'c']))

console.log('=== 统计 / 日历 ===')
const decTotals = JJ.monthDailyTotals(sample.records, '2026-12')
const cells = JJ.buildCalendarCells('2026-12', decTotals)
t('日历按 7 列补齐', () => assert.strictEqual(cells.length % 7, 0))
t('周一为首列：12 月 1 日为周二 → 首列留白 1 格', () => {
  assert.strictEqual(cells[0].date, '')
  assert.strictEqual(cells[1].date, '2026-12-01')
})
const cmp = JJ.comparePreviousMonth(sample.records, '2026-12')
t('环比：上月为 0 时 percent 为 null', () => assert.strictEqual(cmp.percent, null))
t('日均支出按已过天数折算', () => {
  const d = JJ.dailyAverageExpense(sample.records, '2026-12', '2026-12-22')
  assert.strictEqual(d, Math.round(2800 / 22))
})

console.log('=== 周期记账生成 ===')
const rule = {
  _id: 'rule-x', type: 'expense', accountId: 'preset-0', amountInCents: 150000,
  note: '房租', dayOfMonth: 1, startMonth: '2026-11', endMonth: null, enabled: true, isDeleted: false
}
const created = JJ.materializeDueRecurring(sample.records, [rule], sample.accounts, '2026-12-22')
t('生成 11 月与 12 月两笔', () => assert.strictEqual(created.length, 2))
t('确定性 id 规则 rec-rc-<ruleId>-<YYYY-MM>', () => {
  assert.strictEqual(created[0]._id, 'rec-rc-rule-x-2026-11')
  assert.strictEqual(created[1]._id, 'rec-rc-rule-x-2026-12')
})
t('已存在（含墓碑）的 id 不复活', () => {
  const withTombstone = sample.records.concat([{ _id: 'rec-rc-rule-x-2026-11', isDeleted: true }])
  const again = JJ.materializeDueRecurring(withTombstone, [rule], sample.accounts, '2026-12-22')
  assert.strictEqual(again.length, 1)
  assert.strictEqual(again[0]._id, 'rec-rc-rule-x-2026-12')
})
t('小月取月末：day 31 落在 11 月', () => {
  const rule2 = Object.assign({}, rule, { dayOfMonth: 31, startMonth: '2026-11', _id: 'rule-y' })
  const list = JJ.materializeDueRecurring(sample.records, [rule2], sample.accounts, '2026-12-22')
  assert.strictEqual(list[0].date, '2026-11-30')
})

console.log('=== 年度报告 ===')
const report = JJ.buildAnnualReport(sample.records, sample.accounts, 2026, '2026-12-22')
t('年度报告笔数 / 支出 / 收入', () => {
  assert.strictEqual(report.recordCount, 2)
  assert.strictEqual(report.expenseInCents, 2800)
  assert.strictEqual(report.incomeInCents, 500000)
})
t('12 个月序列齐全', () => assert.strictEqual(report.monthly.length, 12))

console.log('\n==============================================')
console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项')
console.log('==============================================')
process.exit(fail > 0 ? 1 : 0)
