/**
 * 账单导入模块打包脚本（零运行时第三方依赖）
 * 从小程序 1.4.0 源码目录转译账单解析闭包（微信/支付宝/csv/xlsx/xls/pdf），
 * 编译为 CommonJS 后拼装成单个 IIFE：src/importer.js，供 WebView 直接加载。
 *
 * 用法：node tools/build-importer.js
 * 产物：src/importer.js（window.JJImporter）
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REPO = path.join(__dirname, '..');
const MP_SRC = 'D:\\文档\\小程序文件\\miniprogram';
const TSC_JS = 'D:\\文档\\小程序文件\\node_modules\\typescript\\bin\\tsc';
const STAGE = path.join(REPO, '.tmp-importer');
const OUT_DIR = path.join(STAGE, 'out');
const TARGET = path.join(REPO, 'src', 'importer.js');

const SERVICES = [
  'bill-import.service.ts',
  'wechat-import.service.ts',
  'alipay-import.service.ts',
  'xlsx-parser.ts',
  'xls-parser.ts',
  'pdf-import.service.ts',
  'bill-table.types.ts',
  'spreadsheet.types.ts'
];
const UTILS = [
  'inflate.ts', 'zip-reader.ts', 'xml-lite.ts', 'pdf-text.ts',
  'gbk.ts', 'gbk-table.ts', 'utf8.ts', 'excel-format.ts'
];

function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }
function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); }

function stageFile(rel) {
  const src = path.join(MP_SRC, rel);
  const dst = path.join(STAGE, rel);
  ensureDir(path.dirname(dst));
  let code = fs.readFileSync(src, 'utf8');
  if (rel === path.join('services', 'bill-import.service.ts')) {
    code = code.replace(
      /import\s*\{\s*MAX_RECORDS_BYTES\s*\}\s*from\s*'\.\.\/utils\/storage';/,
      'const MAX_RECORDS_BYTES = 5 * 1024 * 1024;'
    );
  }
  fs.writeFileSync(dst, code);
  return dst;
}

function main() {
  rmrf(STAGE);
  ensureDir(OUT_DIR);

  const staged = [];
  SERVICES.forEach((f) => staged.push(stageFile(path.join('services', f))));
  UTILS.forEach((f) => staged.push(stageFile(path.join('utils', f))));

  // 调用 tsc 编译为 CommonJS（不加载小程序类型声明，不做严格检查）
  const tscArgs = [
    TSC_JS, '--module', 'commonjs', '--target', 'ES2020',
    '--outDir', OUT_DIR, '--moduleResolution', 'node',
    '--lib', 'ES2020', '--skipLibCheck',
    '--strict', 'false', '--noImplicitAny', 'false',
    '--noUnusedLocals', 'false', '--noUnusedParameters', 'false',
    '--noEmitOnError', 'false'
  ].concat(staged);
  try {
    execFileSync(process.execPath, tscArgs, { cwd: 'D:\\文档\\小程序文件', stdio: 'inherit' });
  } catch (e) {
    /* tsc 类型错误不阻断转译；下面按产物是否存在校验 */
  }

  // 模块装载顺序：叶子依赖在前
  const order = [
    'utils/utf8.js', 'utils/xml-lite.js', 'utils/inflate.js', 'utils/gbk-table.js',
    'utils/gbk.js', 'utils/zip-reader.js', 'utils/pdf-text.js', 'utils/excel-format.js',
    'services/bill-table.types.js', 'services/spreadsheet.types.js',
    'services/wechat-import.service.js', 'services/alipay-import.service.js',
    'services/xlsx-parser.js', 'services/xls-parser.js', 'services/pdf-import.service.js',
    'services/bill-import.service.js'
  ];

  function basename(req) {
    return req.replace(/^\.\//, '').replace(/\.js$/, '');
  }

  const modules = {};
  order.forEach(function (rel) {
    const file = path.join(OUT_DIR, rel);
    if (!fs.existsSync(file)) throw new Error('编译产物缺失：' + rel);
    let code = fs.readFileSync(file, 'utf8');
    const name = rel.replace(/\.js$/, '');
    modules[name] = code;
  });

  const lines = [];
  lines.push('/* 自动生成：由 tools/build-importer.js 打包，请勿手改。账单解析闭包来自小程序 1.4.0。 */');
  lines.push('(function (g) {');
  lines.push('  var modules = {};');
  lines.push('  function localRequire(name) {');
  lines.push('    var base = basename(name);');
  lines.push('    if (modules[base]) return modules[base];');
  lines.push('    var hit = Object.keys(modules).find(function (k) { return k.split("/").pop() === base; });');
  lines.push('    return hit ? modules[hit] : undefined;');
  lines.push('  }');
  lines.push('  function basename(req) { return String(req).replace(/^\\.\\//, "").replace(/\\.js$/, ""); }');
  lines.push('  function define(name, wrapper) {');
  lines.push('    var mod = { exports: {} };');
  lines.push('    wrapper(mod.exports, localRequire, mod);');
  lines.push('    modules[name] = mod.exports;');
  lines.push('  }');
  order.forEach(function (rel) {
    const name = rel.replace(/\.js$/, '');
    lines.push('  define(' + JSON.stringify(name) + ', function (exports, require, module) {');
    lines.push(modules[name]);
    lines.push('  });');
  });

  lines.push('  var bill = modules["services/bill-import.service"];');
  lines.push('  var wechat = modules["services/wechat-import.service"];');
  lines.push('  g.JJImporter = {');
  lines.push('    previewBillBytes: bill.previewBillBytes,');
  lines.push('    previewCsvText: bill.previewCsvText,');
  lines.push('    decodeCsvBytes: bill.decodeCsvBytes,');
  lines.push('    bucketKey: wechat.bucketKey,');
  lines.push('    classify: wechat.classify,');
  lines.push('    ErrorCode: wechat.ErrorCode,');
  lines.push('    FAILURE_COPY: wechat.FAILURE_COPY');
  lines.push('  };');
  lines.push('})(typeof window !== "undefined" ? window : globalThis);');

  fs.writeFileSync(TARGET, lines.join('\n') + '\n');
  rmrf(STAGE);
  console.log('importer.js 已生成：' + path.relative(REPO, TARGET));
}

main();
