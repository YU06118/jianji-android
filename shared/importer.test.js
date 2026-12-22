/** shared/importer.test.js —— 账单解析闭包冒烟测试（Node 直接跑，零依赖） */
const assert = require('assert')
const fs = require('fs')
const path = require('path')

const repo = path.join(__dirname, '..')
eval(fs.readFileSync(path.join(repo, 'src', 'core.js'), 'utf8'))
eval(fs.readFileSync(path.join(repo, 'src', 'importer.js'), 'utf8'))
const JJ = globalThis.JJ
const imp = globalThis.JJImporter

const CSV = [
  '交易时间,交易类型,交易对方,商品,收/支,金额(元),支付方式,当前状态,交易单号,商户单号,备注',
  '2026-12-21 12:30:00,餐饮美食,瑞幸咖啡,咖啡,支出,¥12.00,微信支付,支付成功,4200001234202612210001,001,午餐',
  '2026-12-20 09:10:00,转账,科技公司,工资,收入,¥5000.00,微信支付,已存入零钱,4200001234202612200002,002,'
].join('\n')

let pass = 0, fail = 0
function t(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name) }
  catch (e) { fail++; console.log('  ✗ ' + name + ' → ' + e.message) }
}

console.log('=== 账单导入解析 ===')
const ctx = { existingTxnIds: new Set(), existingBuckets: new Map() }
const out = imp.previewCsvText(CSV, ctx, false)
t('识别为可入账账单', () => assert.strictEqual(out.ok, true))

const p = out.preview
t('解析出 2 笔', () => assert.strictEqual(p.rows.length, 2))
t('支出 12.00 / 收入 5000.00', () => {
  const expense = p.rows.filter(r => r.direction === 'expense').reduce((s, r) => s + r.amountInCents, 0)
  const income = p.rows.filter(r => r.direction === 'income').reduce((s, r) => s + r.amountInCents, 0)
  assert.strictEqual(expense, 1200)
  assert.strictEqual(income, 500000)
})
t('餐饮归类 preset-0', () => {
  const expense = p.rows.find(r => r.direction === 'expense')
  assert.strictEqual(expense.categoryId, 'preset-0')
})
t('交易单号带入用于去重', () => {
  assert.strictEqual(p.rows[0].txnId, '4200001234202612210001')
})

t('已存在交易单号去重', () => {
  const ctx2 = { existingTxnIds: new Set(['4200001234202612210001']), existingBuckets: new Map() }
  const out2 = imp.previewCsvText(CSV, ctx2, false)
  assert.strictEqual(out2.preview.rows.length, 1)
  assert.strictEqual(out2.preview.skippedByTxnId, 1)
})

t('无法识别的表头拒绝', () => {
  const out3 = imp.previewCsvText('姓名,金额,备注\n张三,100,测试', { existingTxnIds: new Set(), existingBuckets: new Map() }, false)
  assert.strictEqual(out3.ok, false)
})

console.log('\n==============================================')
console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项')
console.log('==============================================')
process.exit(fail > 0 ? 1 : 0)
