/* 自动生成：由 tools/build-importer.js 打包，请勿手改。账单解析闭包来自小程序 1.4.0。 */
(function (g) {
  var modules = {};
  function localRequire(name) {
    var base = basename(name);
    if (modules[base]) return modules[base];
    var hit = Object.keys(modules).find(function (k) { return k.split("/").pop() === base; });
    return hit ? modules[hit] : undefined;
  }
  function basename(req) { return String(req).replace(/^\.\//, "").replace(/\.js$/, ""); }
  function define(name, wrapper) {
    var mod = { exports: {} };
    wrapper(mod.exports, localRequire, mod);
    modules[name] = mod.exports;
  }
  define("utils/utf8", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeUtf8 = decodeUtf8;
exports.utf8ByteLength = utf8ByteLength;
function decodeUtf8(bytes) {
    const chunks = [];
    let chunk = '';
    for (let i = 0; i < bytes.length; i += 1) {
        const b = bytes[i] ?? 0;
        if (b < 0x80) {
            chunk += String.fromCharCode(b);
        }
        else if (b >= 0xc2 && b <= 0xdf && i + 1 < bytes.length) {
            const b1 = bytes[i + 1] ?? 0;
            if ((b1 & 0xc0) === 0x80) {
                chunk += String.fromCharCode(((b & 0x1f) << 6) | (b1 & 0x3f));
                i += 1;
                continue;
            }
            chunk += '\uFFFD';
        }
        else if (b >= 0xe0 && b <= 0xef && i + 2 < bytes.length) {
            const b1 = bytes[i + 1] ?? 0;
            const b2 = bytes[i + 2] ?? 0;
            if ((b1 & 0xc0) === 0x80 && (b2 & 0xc0) === 0x80) {
                chunk += String.fromCharCode(((b & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
                i += 2;
                continue;
            }
            chunk += '\uFFFD';
        }
        else if (b >= 0xf0 && b <= 0xf4 && i + 3 < bytes.length) {
            const b1 = bytes[i + 1] ?? 0;
            const b2 = bytes[i + 2] ?? 0;
            const b3 = bytes[i + 3] ?? 0;
            if ((b1 & 0xc0) === 0x80 && (b2 & 0xc0) === 0x80 && (b3 & 0xc0) === 0x80) {
                const cp = ((b & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
                if (cp <= 0x10ffff) {
                    const hi = cp - 0x10000;
                    chunk += String.fromCharCode(0xd800 + Math.floor(hi / 0x400), 0xdc00 + (hi % 0x400));
                    i += 3;
                    continue;
                }
            }
            chunk += '\uFFFD';
        }
        else if (b >= 0x80 && b <= 0xbf) {
            chunk += '\uFFFD';
        }
        else {
            chunk += '\uFFFD';
        }
        if (chunk.length >= 8192) {
            chunks.push(chunk);
            chunk = '';
        }
    }
    if (chunk.length > 0)
        chunks.push(chunk);
    return chunks.join('');
}
function utf8ByteLength(text) {
    let bytes = 0;
    for (let i = 0; i < text.length; i += 1) {
        const code = text.charCodeAt(i);
        if (code < 0x80) {
            bytes += 1;
        }
        else if (code < 0x800) {
            bytes += 2;
        }
        else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
            const next = text.charCodeAt(i + 1);
            if (next >= 0xdc00 && next <= 0xdfff) {
                bytes += 4;
                i += 1;
            }
            else {
                bytes += 3;
            }
        }
        else {
            bytes += 3;
        }
    }
    return bytes;
}

  });
  define("utils/xml-lite", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeXmlEntities = decodeXmlEntities;
exports.stripXmlTags = stripXmlTags;
exports.collectXmlTexts = collectXmlTexts;
const NAMED_ENTITIES = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: '\u00A0',
};
function decodeXmlEntities(text) {
    if (!text.includes('&'))
        return text;
    return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (full, body) => {
        if (body.startsWith('#x') || body.startsWith('#X')) {
            const cp = Number.parseInt(body.slice(2), 16);
            return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
        }
        if (body.startsWith('#')) {
            const cp = Number.parseInt(body.slice(1), 10);
            return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
        }
        const named = NAMED_ENTITIES[body];
        return named === undefined ? full : named;
    });
}
function stripXmlTags(raw) {
    return decodeXmlEntities(raw.replace(/<[^>]*>/g, ''));
}
function collectXmlTexts(raw) {
    const parts = [];
    let cursor = 0;
    for (;;) {
        const start = raw.indexOf('<t', cursor);
        if (start < 0)
            break;
        const openEnd = raw.indexOf('>', start);
        if (openEnd < 0)
            break;
        const next = raw.charAt(start + 2);
        if (next !== '>' && next !== ' ' && next !== '\t' && next !== '\r' && next !== '\n') {
            cursor = start + 2;
            continue;
        }
        const close = raw.indexOf('</t>', openEnd + 1);
        if (close < 0)
            break;
        let content = raw.slice(openEnd + 1, close);
        if (content.startsWith('<![CDATA[') && content.endsWith(']]>')) {
            content = content.slice(9, -3);
        }
        else {
            content = decodeXmlEntities(content);
        }
        parts.push(content);
        cursor = close + 4;
    }
    return parts.join('');
}

  });
  define("utils/inflate", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inflateRaw = inflateRaw;
exports.inflateZlib = inflateZlib;
const MAX_BITS = 15;
const MAX_INFLATE_BYTES = 16 * 1024 * 1024;
class BitReader {
    constructor(data) {
        this.pos = 0;
        this.bitBuf = 0;
        this.bitCnt = 0;
        this.data = data;
    }
    readBit() {
        if (this.bitCnt === 0) {
            if (this.pos >= this.data.length)
                throw new Error('INFLATE_EOF');
            this.bitBuf = this.data[this.pos] ?? 0;
            this.pos += 1;
            this.bitCnt = 8;
        }
        const bit = this.bitBuf & 1;
        this.bitBuf >>>= 1;
        this.bitCnt -= 1;
        return bit;
    }
    readBits(count) {
        let value = 0;
        for (let i = 0; i < count; i += 1) {
            value |= this.readBit() << i;
        }
        return value;
    }
    alignToByte() {
        this.bitBuf = 0;
        this.bitCnt = 0;
    }
    readByte() {
        this.alignToByte();
        if (this.pos >= this.data.length)
            throw new Error('INFLATE_EOF');
        const value = this.data[this.pos] ?? 0;
        this.pos += 1;
        return value;
    }
    readUint16() {
        const lo = this.readByte();
        const hi = this.readByte();
        return lo | (hi << 8);
    }
    readBytes(length) {
        this.alignToByte();
        if (length < 0 || this.pos + length > this.data.length)
            throw new Error('INFLATE_EOF');
        const out = this.data.subarray(this.pos, this.pos + length);
        this.pos += length;
        return out;
    }
}
class OutputBuffer {
    constructor(initial, maxBytes) {
        this.len = 0;
        this.maxBytes = maxBytes;
        this.buf = new Uint8Array(Math.max(16, initial));
    }
    ensure(extra) {
        const need = this.len + extra;
        if (need > this.maxBytes)
            throw new Error('INFLATE_TOO_LARGE');
        if (need <= this.buf.length)
            return;
        let next = this.buf.length;
        while (next < need)
            next *= 2;
        if (next > this.maxBytes)
            next = this.maxBytes;
        const grown = new Uint8Array(next);
        grown.set(this.buf.subarray(0, this.len));
        this.buf = grown;
    }
    pushByte(value) {
        this.ensure(1);
        this.buf[this.len] = value & 0xff;
        this.len += 1;
    }
    pushBytes(bytes) {
        this.ensure(bytes.length);
        this.buf.set(bytes, this.len);
        this.len += bytes.length;
    }
    copyFrom(distance, length) {
        if (distance <= 0 || distance > this.len)
            throw new Error('INFLATE_BAD_DISTANCE');
        this.ensure(length);
        const start = this.len - distance;
        if (distance >= length) {
            this.buf.copyWithin(this.len, start, start + length);
            this.len += length;
            return;
        }
        for (let i = 0; i < length; i += 1) {
            this.buf[this.len] = this.buf[start + i] ?? 0;
            this.len += 1;
        }
    }
    finish() {
        return this.buf.slice(0, this.len);
    }
}
function buildTree(lengths) {
    const counts = new Uint16Array(MAX_BITS + 1);
    for (let i = 0; i < lengths.length; i += 1) {
        const len = lengths[i] ?? 0;
        if (len > MAX_BITS)
            throw new Error('INFLATE_BAD_CODE');
        counts[len] = (counts[len] ?? 0) + 1;
    }
    if ((counts[0] ?? 0) === lengths.length) {
        return { counts, symbols: new Uint16Array(0) };
    }
    let left = 1;
    for (let len = 1; len <= MAX_BITS; len += 1) {
        left <<= 1;
        left -= counts[len] ?? 0;
        if (left < 0)
            throw new Error('INFLATE_OVERSUBSCRIBED');
    }
    const offsets = new Uint16Array(MAX_BITS + 1);
    let total = 0;
    for (let len = 1; len <= MAX_BITS; len += 1) {
        offsets[len] = total;
        total += counts[len] ?? 0;
    }
    const symbols = new Uint16Array(total);
    const cursor = offsets.slice();
    for (let sym = 0; sym < lengths.length; sym += 1) {
        const len = lengths[sym] ?? 0;
        if (len === 0)
            continue;
        const idx = cursor[len] ?? 0;
        symbols[idx] = sym;
        cursor[len] = idx + 1;
    }
    return { counts, symbols };
}
function decodeSymbol(reader, tree) {
    if (tree.symbols.length === 0)
        throw new Error('INFLATE_EMPTY_TREE');
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len <= MAX_BITS; len += 1) {
        code |= reader.readBit();
        const count = tree.counts[len] ?? 0;
        if (code - first < count) {
            return tree.symbols[index + (code - first)] ?? 0;
        }
        index += count;
        first += count;
        first <<= 1;
        code <<= 1;
    }
    throw new Error('INFLATE_BAD_CODE');
}
const LENGTH_BASE = [
    3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
    163, 195, 227, 258,
];
const LENGTH_EXTRA = [
    0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE = [
    1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
    3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DIST_EXTRA = [
    0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];
const CODE_LENGTH_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
let fixedLitTree = null;
let fixedDistTree = null;
function getFixedTrees() {
    if (!fixedLitTree) {
        const litLengths = new Uint8Array(288);
        for (let i = 0; i <= 143; i += 1)
            litLengths[i] = 8;
        for (let i = 144; i <= 255; i += 1)
            litLengths[i] = 9;
        for (let i = 256; i <= 279; i += 1)
            litLengths[i] = 7;
        for (let i = 280; i <= 287; i += 1)
            litLengths[i] = 8;
        fixedLitTree = buildTree(litLengths);
    }
    if (!fixedDistTree) {
        const distLengths = new Uint8Array(32);
        distLengths.fill(5);
        fixedDistTree = buildTree(distLengths);
    }
    return { lit: fixedLitTree, dist: fixedDistTree };
}
function readDynamicTrees(reader) {
    const hlit = reader.readBits(5) + 257;
    const hdist = reader.readBits(5) + 1;
    const hclen = reader.readBits(4) + 4;
    if (hlit > 286 || hdist > 30)
        throw new Error('INFLATE_BAD_COUNTS');
    const codeLengths = new Uint8Array(19);
    for (let i = 0; i < hclen; i += 1) {
        codeLengths[CODE_LENGTH_ORDER[i] ?? 0] = reader.readBits(3);
    }
    const codeTree = buildTree(codeLengths);
    const lengths = new Uint8Array(hlit + hdist);
    let index = 0;
    while (index < lengths.length) {
        const sym = decodeSymbol(reader, codeTree);
        if (sym < 16) {
            lengths[index] = sym;
            index += 1;
        }
        else if (sym === 16) {
            if (index === 0)
                throw new Error('INFLATE_BAD_REPEAT');
            const repeat = reader.readBits(2) + 3;
            const prev = lengths[index - 1] ?? 0;
            if (index + repeat > lengths.length)
                throw new Error('INFLATE_BAD_REPEAT');
            for (let i = 0; i < repeat; i += 1)
                lengths[index + i] = prev;
            index += repeat;
        }
        else if (sym === 17) {
            const repeat = reader.readBits(3) + 3;
            if (index + repeat > lengths.length)
                throw new Error('INFLATE_BAD_REPEAT');
            index += repeat;
        }
        else if (sym === 18) {
            const repeat = reader.readBits(7) + 11;
            if (index + repeat > lengths.length)
                throw new Error('INFLATE_BAD_REPEAT');
            index += repeat;
        }
        else {
            throw new Error('INFLATE_BAD_CODE_LENGTH');
        }
    }
    return {
        lit: buildTree(lengths.subarray(0, hlit)),
        dist: buildTree(lengths.subarray(hlit)),
    };
}
function inflateBlock(reader, output, litTree, distTree) {
    for (;;) {
        const sym = decodeSymbol(reader, litTree);
        if (sym < 256) {
            output.pushByte(sym);
            continue;
        }
        if (sym === 256)
            return;
        const lenIndex = sym - 257;
        if (lenIndex < 0 || lenIndex >= LENGTH_BASE.length)
            throw new Error('INFLATE_BAD_LENGTH');
        const length = (LENGTH_BASE[lenIndex] ?? 0) + reader.readBits(LENGTH_EXTRA[lenIndex] ?? 0);
        const distSym = decodeSymbol(reader, distTree);
        if (distSym < 0 || distSym >= DIST_BASE.length)
            throw new Error('INFLATE_BAD_DISTANCE');
        const distance = (DIST_BASE[distSym] ?? 0) + reader.readBits(DIST_EXTRA[distSym] ?? 0);
        output.copyFrom(distance, length);
    }
}
function inflateRaw(data, maxBytes = MAX_INFLATE_BYTES) {
    if (data.length === 0)
        throw new Error('INFLATE_EOF');
    const reader = new BitReader(data);
    const output = new OutputBuffer(Math.min(Math.max(1024, data.length * 2), maxBytes), maxBytes);
    let final = 0;
    while (final === 0) {
        final = reader.readBit();
        const type = reader.readBits(2);
        if (type === 0) {
            const len = reader.readUint16();
            const nlen = reader.readUint16();
            if ((len ^ 0xffff) !== nlen)
                throw new Error('INFLATE_BAD_STORED');
            output.pushBytes(reader.readBytes(len));
        }
        else if (type === 1) {
            const fixed = getFixedTrees();
            inflateBlock(reader, output, fixed.lit, fixed.dist);
        }
        else if (type === 2) {
            const dynamic = readDynamicTrees(reader);
            inflateBlock(reader, output, dynamic.lit, dynamic.dist);
        }
        else {
            throw new Error('INFLATE_BAD_BLOCK');
        }
    }
    return output.finish();
}
function adler32(data) {
    let a = 1;
    let b = 0;
    const MOD = 65521;
    for (let i = 0; i < data.length; i += 1) {
        a = (a + (data[i] ?? 0)) % MOD;
        b = (b + a) % MOD;
    }
    return ((b << 16) | a) >>> 0;
}
function inflateZlib(data, maxBytes = MAX_INFLATE_BYTES) {
    if (data.length < 6)
        throw new Error('INFLATE_EOF');
    const cmf = data[0] ?? 0;
    const flg = data[1] ?? 0;
    if ((cmf & 0x0f) !== 8)
        throw new Error('INFLATE_BAD_METHOD');
    if (((cmf << 8) | flg) % 31 !== 0)
        throw new Error('INFLATE_BAD_HEADER');
    if ((flg & 0x20) !== 0)
        throw new Error('INFLATE_DICT_UNSUPPORTED');
    const body = data.subarray(2, data.length - 4);
    const out = inflateRaw(body, maxBytes);
    const expected = (((data[data.length - 4] ?? 0) << 24) |
        ((data[data.length - 3] ?? 0) << 16) |
        ((data[data.length - 2] ?? 0) << 8) |
        (data[data.length - 1] ?? 0)) >>>
        0;
    if (adler32(out) !== expected)
        throw new Error('INFLATE_BAD_CHECKSUM');
    return out;
}

  });
  define("utils/gbk-table", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GBK_TABLE_DEFLATE_BASE64 = void 0;
exports.GBK_TABLE_DEFLATE_BASE64 = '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';

  });
  define("utils/gbk", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeGbkBytes = decodeGbkBytes;
const inflate_1 = require("./inflate");
const gbk_table_1 = require("./gbk-table");
let tableCache = null;
function base64ToBytes(input) {
    const lookup = new Uint8Array(128);
    lookup.fill(255);
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    for (let i = 0; i < alphabet.length; i += 1)
        lookup[alphabet.charCodeAt(i)] = i;
    const out = new Uint8Array(Math.floor((input.length * 3) / 4));
    let pos = 0;
    let acc = 0;
    let bits = 0;
    for (let i = 0; i < input.length; i += 1) {
        const code = input.charCodeAt(i);
        if (code >= 128)
            continue;
        const value = lookup[code];
        if (value === undefined || value === 255)
            continue;
        acc = (acc << 6) | value;
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            out[pos] = (acc >> bits) & 0xff;
            pos += 1;
        }
    }
    return out.subarray(0, pos);
}
function loadGbkTable() {
    if (tableCache !== null)
        return tableCache;
    const raw = (0, inflate_1.inflateRaw)(base64ToBytes(gbk_table_1.GBK_TABLE_DEFLATE_BASE64), 64 * 1024);
    const chunks = [];
    let chunk = '';
    for (let i = 0; i + 1 < raw.length; i += 2) {
        chunk += String.fromCharCode((raw[i] ?? 0) | ((raw[i + 1] ?? 0) << 8));
        if (chunk.length >= 4096) {
            chunks.push(chunk);
            chunk = '';
        }
    }
    if (chunk.length > 0)
        chunks.push(chunk);
    tableCache = chunks.join('');
    return tableCache;
}
function decodeGbkBytes(bytes) {
    let table;
    try {
        table = loadGbkTable();
    }
    catch {
        return null;
    }
    const chunks = [];
    let chunk = '';
    for (let i = 0; i < bytes.length; i += 1) {
        const first = bytes[i] ?? 0;
        if (first < 0x80) {
            chunk += String.fromCharCode(first);
        }
        else if (first === 0x80) {
            chunk += '\u20AC';
        }
        else if (first >= 0x81 && first <= 0xfe) {
            if (i + 1 >= bytes.length)
                return null;
            const second = bytes[i + 1] ?? 0;
            if (second < 0x40 || second === 0x7f || second > 0xfe)
                return null;
            const index = (first - 0x81) * 190 + (second < 0x7f ? second - 0x40 : second - 0x41);
            const ch = table.charAt(index);
            if (!ch)
                return null;
            chunk += ch;
            i += 1;
        }
        else {
            return null;
        }
        if (chunk.length >= 8192) {
            chunks.push(chunk);
            chunk = '';
        }
    }
    if (chunk.length > 0)
        chunks.push(chunk);
    return chunks.join('');
}

  });
  define("utils/zip-reader", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unzip = unzip;
const inflate_1 = require("./inflate");
const utf8_1 = require("./utf8");
const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const MAX_ENTRIES = 512;
const MAX_TOTAL_UNCOMPRESSED = 24 * 1024 * 1024;
function readU16(data, offset) {
    return (data[offset] ?? 0) | ((data[offset + 1] ?? 0) << 8);
}
function readU32(data, offset) {
    return (((data[offset] ?? 0) |
        ((data[offset + 1] ?? 0) << 8) |
        ((data[offset + 2] ?? 0) << 16) |
        ((data[offset + 3] ?? 0) << 24)) >>>
        0);
}
function unzip(data) {
    if (data.length < 22)
        throw new Error('ZIP_TOO_SHORT');
    const minPos = Math.max(0, data.length - 22 - 65535);
    let eocd = -1;
    for (let pos = data.length - 22; pos >= minPos; pos -= 1) {
        if (readU32(data, pos) === EOCD_SIGNATURE) {
            eocd = pos;
            break;
        }
    }
    if (eocd < 0)
        throw new Error('ZIP_EOCD_MISSING');
    const totalEntries = readU16(data, eocd + 10);
    const centralSize = readU32(data, eocd + 12);
    const centralOffset = readU32(data, eocd + 16);
    if (totalEntries === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) {
        throw new Error('ZIP64_UNSUPPORTED');
    }
    if (totalEntries > MAX_ENTRIES)
        throw new Error('ZIP_TOO_MANY_ENTRIES');
    if (centralOffset + centralSize > data.length)
        throw new Error('ZIP_BAD_CENTRAL');
    const entries = [];
    let cursor = centralOffset;
    let totalOut = 0;
    for (let i = 0; i < totalEntries; i += 1) {
        if (cursor + 46 > data.length || readU32(data, cursor) !== CENTRAL_SIGNATURE) {
            throw new Error('ZIP_BAD_ENTRY');
        }
        const flags = readU16(data, cursor + 8);
        const method = readU16(data, cursor + 10);
        const compressedSize = readU32(data, cursor + 20);
        const uncompressedSize = readU32(data, cursor + 24);
        const nameLen = readU16(data, cursor + 28);
        const extraLen = readU16(data, cursor + 30);
        const commentLen = readU16(data, cursor + 32);
        const localOffset = readU32(data, cursor + 42);
        if ((flags & 0x1) !== 0)
            throw new Error('ZIP_ENCRYPTED');
        const nameBytes = data.subarray(cursor + 46, cursor + 46 + nameLen);
        const name = (0, utf8_1.decodeUtf8)(nameBytes);
        cursor += 46 + nameLen + extraLen + commentLen;
        if (name.endsWith('/'))
            continue;
        if (uncompressedSize > MAX_TOTAL_UNCOMPRESSED)
            throw new Error('ZIP_ENTRY_TOO_LARGE');
        if (localOffset + 30 > data.length || readU32(data, localOffset) !== LOCAL_SIGNATURE) {
            throw new Error('ZIP_BAD_LOCAL');
        }
        const localNameLen = readU16(data, localOffset + 26);
        const localExtraLen = readU16(data, localOffset + 28);
        const dataStart = localOffset + 30 + localNameLen + localExtraLen;
        if (dataStart + compressedSize > data.length)
            throw new Error('ZIP_TRUNCATED');
        const compressed = data.subarray(dataStart, dataStart + compressedSize);
        let output;
        if (method === 0) {
            output = compressed.slice();
        }
        else if (method === 8) {
            output = (0, inflate_1.inflateRaw)(compressed, uncompressedSize > 0 ? uncompressedSize : 16 * 1024 * 1024);
        }
        else {
            throw new Error('ZIP_UNSUPPORTED_METHOD');
        }
        totalOut += output.length;
        if (totalOut > MAX_TOTAL_UNCOMPRESSED)
            throw new Error('ZIP_TOO_LARGE');
        entries.push({ name, data: output });
    }
    return entries;
}

  });
  define("utils/pdf-text", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizePdfText = normalizePdfText;
exports.extractPdfPages = extractPdfPages;
const inflate_1 = require("./inflate");
class PdfError extends Error {
    constructor(code) {
        super(code);
        this.name = 'PdfError';
        this.code = code;
    }
}
function bytesToLatin1(bytes) {
    const chunks = [];
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
        const end = Math.min(bytes.length, i + step);
        let part = '';
        for (let j = i; j < end; j += 1)
            part += String.fromCharCode(bytes[j] ?? 0);
        chunks.push(part);
    }
    return chunks.join('');
}
function latin1ToBytes(text) {
    const out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i += 1)
        out[i] = text.charCodeAt(i) & 0xff;
    return out;
}
function hexToBytes(hex) {
    const clean = hex.replace(/[^0-9a-fA-F]/g, '');
    const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
    const out = new Uint8Array(padded.length / 2);
    for (let i = 0; i < out.length; i += 1) {
        out[i] = Number.parseInt(padded.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
}
function utf16beToString(bytes) {
    let text = '';
    for (let i = 0; i + 1 < bytes.length; i += 2) {
        text += String.fromCharCode(((bytes[i] ?? 0) << 8) | (bytes[i + 1] ?? 0));
    }
    return text;
}
function trimStreamEol(raw) {
    if (raw.endsWith('\r\n'))
        return raw.slice(0, -2);
    if (raw.endsWith('\n') || raw.endsWith('\r'))
        return raw.slice(0, -1);
    return raw;
}
function removeKeyPrefix(dict, key) {
    const re = new RegExp(`/${key}(?![A-Za-z0-9_])`, 'g');
    const match = re.exec(dict);
    return match ? match.index : -1;
}
function getRef(dict, key) {
    const pos = removeKeyPrefix(dict, key);
    if (pos < 0)
        return null;
    const tail = dict.slice(pos + key.length + 1);
    const match = /^\s+(\d+)\s+\d+\s+R\b/.exec(tail);
    return match ? Number(match[1]) : null;
}
function extractBalancedDict(text, start) {
    if (!text.startsWith('<<', start))
        return null;
    let depth = 0;
    let i = start;
    while (i < text.length - 1) {
        const ch = text[i];
        if (ch === '(') {
            i += 1;
            let parens = 1;
            while (i < text.length && parens > 0) {
                if (text[i] === '\\')
                    i += 2;
                else {
                    if (text[i] === '(')
                        parens += 1;
                    else if (text[i] === ')')
                        parens -= 1;
                    i += 1;
                }
            }
            continue;
        }
        if (ch === '<' && text[i + 1] === '<') {
            depth += 1;
            i += 2;
            continue;
        }
        if (ch === '>' && text[i + 1] === '>') {
            depth -= 1;
            if (depth === 0)
                return text.slice(start + 2, i);
            i += 2;
            continue;
        }
        i += 1;
    }
    return null;
}
function getInlineDict(dict, key) {
    const pos = removeKeyPrefix(dict, key);
    if (pos < 0)
        return null;
    let i = pos + key.length + 1;
    while (i < dict.length && /\s/.test(dict[i] ?? ''))
        i += 1;
    return extractBalancedDict(dict, i);
}
function getArrayContent(dict, key) {
    const pos = removeKeyPrefix(dict, key);
    if (pos < 0)
        return null;
    let i = pos + key.length + 1;
    while (i < dict.length && /\s/.test(dict[i] ?? ''))
        i += 1;
    if (dict[i] !== '[')
        return null;
    let depth = 1;
    i += 1;
    const start = i;
    while (i < dict.length && depth > 0) {
        const ch = dict[i];
        if (ch === '(') {
            i += 1;
            let parens = 1;
            while (i < dict.length && parens > 0) {
                if (dict[i] === '\\')
                    i += 2;
                else {
                    if (dict[i] === '(')
                        parens += 1;
                    else if (dict[i] === ')')
                        parens -= 1;
                    i += 1;
                }
            }
            continue;
        }
        if (ch === '[')
            depth += 1;
        else if (ch === ']') {
            depth -= 1;
            if (depth === 0)
                return dict.slice(start, i);
        }
        i += 1;
    }
    return null;
}
function getRefList(dict, key) {
    const pos = removeKeyPrefix(dict, key);
    if (pos < 0)
        return [];
    const arrayText = getArrayContent(dict, key);
    if (arrayText !== null) {
        const refs = [];
        const re = /(\d+)\s+\d+\s+R\b/g;
        let match;
        while ((match = re.exec(arrayText)) !== null)
            refs.push(Number(match[1]));
        return refs;
    }
    const single = getRef(dict, key);
    return single !== null ? [single] : [];
}
function parseToUnicode(cmapText) {
    const map = new Map();
    const bfcharRe = /beginbfchar([\s\S]*?)endbfchar/g;
    let block;
    while ((block = bfcharRe.exec(cmapText)) !== null) {
        const re = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
        let pair;
        while ((pair = re.exec(block[1] ?? '')) !== null) {
            map.set(Number.parseInt(pair[1] ?? '0', 16), utf16beToString(hexToBytes(pair[2] ?? '')));
        }
    }
    const bfrangeRe = /beginbfrange([\s\S]*?)endbfrange/g;
    while ((block = bfrangeRe.exec(cmapText)) !== null) {
        const re = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:\[([\s\S]*?)\]|<([0-9A-Fa-f]+)>)/g;
        let range;
        while ((range = re.exec(block[1] ?? '')) !== null) {
            const lo = Number.parseInt(range[1] ?? '0', 16);
            const hi = Number.parseInt(range[2] ?? '0', 16);
            if (hi < lo || hi - lo > 65536)
                continue;
            if (range[3] !== undefined) {
                const items = range[3].match(/<[0-9A-Fa-f]+>/g) ?? [];
                for (let i = 0; i < items.length && lo + i <= hi; i += 1) {
                    map.set(lo + i, utf16beToString(hexToBytes(items[i] ?? '')));
                }
            }
            else {
                const baseText = utf16beToString(hexToBytes(range[4] ?? ''));
                if (!baseText)
                    continue;
                const units = [];
                for (let i = 0; i < baseText.length; i += 1)
                    units.push(baseText.charCodeAt(i));
                for (let code = lo; code <= hi; code += 1) {
                    const offset = code - lo;
                    const copy = units.slice();
                    copy[copy.length - 1] = (copy[copy.length - 1] ?? 0) + offset;
                    map.set(code, String.fromCharCode(...copy));
                }
            }
        }
    }
    return map;
}
function parseTrueTypeCmap(data) {
    const result = new Map();
    if (data.length < 12)
        return result;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const numTables = view.getUint16(4, false);
    let cmapOffset = -1;
    for (let i = 0; i < numTables; i += 1) {
        const record = 12 + i * 16;
        if (record + 16 > data.length)
            break;
        const tag = String.fromCharCode(data[record] ?? 0, data[record + 1] ?? 0, data[record + 2] ?? 0, data[record + 3] ?? 0);
        if (tag === 'cmap') {
            cmapOffset = view.getUint32(record + 8, false);
            break;
        }
    }
    if (cmapOffset < 0 || cmapOffset + 4 > data.length)
        return result;
    const count = view.getUint16(cmapOffset + 2, false);
    let bestScore = 0;
    let bestOffset = -1;
    let bestFormat = 0;
    for (let i = 0; i < count; i += 1) {
        const rec = cmapOffset + 4 + i * 8;
        if (rec + 8 > data.length)
            break;
        const platform = view.getUint16(rec, false);
        const encoding = view.getUint16(rec + 2, false);
        const sub = cmapOffset + view.getUint32(rec + 4, false);
        if (sub + 2 > data.length)
            continue;
        const format = view.getUint16(sub, false);
        let score = 0;
        if (format === 12 && ((platform === 3 && encoding === 10) || platform === 0))
            score = 5;
        else if (format === 4 && platform === 3 && encoding === 1)
            score = 4;
        else if (format === 4 && platform === 0)
            score = 3;
        else if (format === 12)
            score = 2;
        if (score > bestScore) {
            bestScore = score;
            bestOffset = sub;
            bestFormat = format;
        }
    }
    if (bestOffset < 0)
        return result;
    if (bestFormat === 4 && bestOffset + 14 <= data.length) {
        const segCount = view.getUint16(bestOffset + 6, false) / 2;
        const endOffset = bestOffset + 14;
        const startOffset = bestOffset + 16 + segCount * 2;
        const deltaOffset = bestOffset + 16 + segCount * 4;
        const rangeOffset = bestOffset + 16 + segCount * 6;
        if (rangeOffset + segCount * 2 > data.length)
            return result;
        for (let i = 0; i < segCount; i += 1) {
            const endCode = view.getUint16(endOffset + i * 2, false);
            const startCode = view.getUint16(startOffset + i * 2, false);
            if (startCode === 0xffff || startCode > endCode)
                continue;
            const delta = view.getInt16(deltaOffset + i * 2, false);
            const ro = view.getUint16(rangeOffset + i * 2, false);
            for (let cp = startCode; cp <= endCode; cp += 1) {
                let gid = 0;
                if (ro === 0) {
                    gid = (cp + delta) & 0xffff;
                }
                else {
                    const addr = rangeOffset + i * 2 + ro + (cp - startCode) * 2;
                    if (addr + 2 > data.length)
                        break;
                    gid = view.getUint16(addr, false);
                    if (gid !== 0)
                        gid = (gid + delta) & 0xffff;
                }
                if (gid !== 0 && !result.has(gid))
                    result.set(gid, String.fromCharCode(cp));
            }
        }
    }
    else if (bestFormat === 12 && bestOffset + 16 <= data.length) {
        const groups = view.getUint32(bestOffset + 12, false);
        if (groups > 100000)
            return result;
        for (let i = 0; i < groups; i += 1) {
            const rec = bestOffset + 16 + i * 12;
            if (rec + 12 > data.length)
                break;
            const start = view.getUint32(rec, false);
            const end = view.getUint32(rec + 4, false);
            const startGlyph = view.getUint32(rec + 8, false);
            if (end < start || end - start > 65536)
                continue;
            for (let cp = start; cp <= end; cp += 1) {
                const gid = startGlyph + (cp - start);
                if (gid !== 0 && !result.has(gid))
                    result.set(gid, String.fromCodePoint(cp));
            }
        }
    }
    return result;
}
const RADICAL_MAP = {
    '⺠': '民',
    戶: '户',
    '⻓': '长',
    '⻔': '门',
    '⻢': '马',
    '⻅': '见',
    '⻋': '车',
    '⻉': '贝',
    '⻚': '页',
    '⻛': '风',
    '⻜': '飞',
    '⻥': '鱼',
    '⻦': '鸟',
    '⻧': '卤',
    '⻨': '麦',
    '⻩': '黄',
    '⻬': '齐',
    '⻮': '齿',
    '⻰': '龙',
    '⻳': '龟',
    '⻤': '鬼',
    '⻣': '骨',
    '⻄': '西',
};
function normalizePdfText(raw) {
    let text = raw;
    try {
        text = raw.normalize('NFKC');
    }
    catch {
        text = raw;
    }
    let out = '';
    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i] ?? '';
        out += RADICAL_MAP[ch] ?? ch;
    }
    return out;
}
function decodeFontBytes(bytes, font) {
    if (!font)
        return bytesToLatin1(bytes);
    if (font.type0) {
        let text = '';
        for (let i = 0; i + 1 < bytes.length; i += 2) {
            const code = ((bytes[i] ?? 0) << 8) | (bytes[i + 1] ?? 0);
            let mapped = font.toUnicode.get(code);
            if (mapped === undefined) {
                const gid = font.cidToGid ? (font.cidToGid[code] ?? 0) : code;
                mapped = font.glyphMap.get(gid) ?? '';
            }
            text += mapped;
        }
        return text;
    }
    let text = '';
    for (let i = 0; i < bytes.length; i += 1) {
        const code = bytes[i] ?? 0;
        const mapped = font.toUnicode.get(code);
        if (mapped !== undefined) {
            text += mapped;
        }
        else if (code >= 0x20 && code <= 0x7e) {
            text += String.fromCharCode(code);
        }
        else if (code >= 0xa0) {
            text += String.fromCharCode(code);
        }
    }
    return text;
}
function decodePdfStream(obj, maxBytes = 24 * 1024 * 1024) {
    if (!obj)
        return new Uint8Array(0);
    if (obj.raw === null)
        return new Uint8Array(0);
    const rawBytes = latin1ToBytes(obj.raw);
    const dict = obj.dict;
    if (!/FlateDecode/.test(dict)) {
        if (/\/Filter\b/.test(dict))
            throw new PdfError('PDF_PARSE_FAILED');
        return rawBytes;
    }
    const attempts = [rawBytes];
    if (rawBytes.length > 0 &&
        (rawBytes[rawBytes.length - 1] === 0x0a || rawBytes[rawBytes.length - 1] === 0x0d)) {
        attempts.push(rawBytes.subarray(0, rawBytes.length - 1));
        if (rawBytes.length > 1)
            attempts.push(rawBytes.subarray(0, rawBytes.length - 2));
    }
    for (const attempt of attempts) {
        try {
            return (0, inflate_1.inflateZlib)(attempt, maxBytes);
        }
        catch {
            continue;
        }
    }
    throw new PdfError('PDF_PARSE_FAILED');
}
function isPageDict(dict) {
    return /\/Type\s*\/Page(?![A-Za-z])/.test(dict);
}
function parsePdfObjects(data) {
    const text = bytesToLatin1(data);
    if (!text.startsWith('%PDF-'))
        throw new PdfError('PDF_PARSE_FAILED');
    const objects = new Map();
    const re = /(\d+)\s+(\d+)\s+obj\b/g;
    let match;
    while ((match = re.exec(text)) !== null) {
        const num = Number(match[1]);
        const start = match.index + match[0].length;
        const endObj = text.indexOf('endobj', start);
        const streamPos = text.indexOf('stream', start);
        if (streamPos >= 0 && (endObj < 0 || streamPos < endObj)) {
            const after = text.slice(streamPos + 6, streamPos + 8);
            const isStream = after.startsWith('\r\n') ||
                after.startsWith('\n') ||
                after.startsWith('\r') ||
                after.startsWith(' \n') ||
                after.startsWith(' \r');
            if (isStream) {
                const dict = text.slice(start, streamPos);
                const eolLen = after.startsWith('\r\n') ? 2 : 1;
                const dataStart = streamPos + 6 + eolLen;
                const lengthMatch = /\/Length\s+(\d+)\b(?!\s+\d+\s+R)/.exec(dict);
                let raw = null;
                let nextPos = -1;
                if (lengthMatch) {
                    const length = Number(lengthMatch[1]);
                    if (length >= 0 && dataStart + length <= text.length) {
                        const afterStream = text.slice(dataStart + length, dataStart + length + 32);
                        if (/^\s*endstream/.test(afterStream)) {
                            raw = text.slice(dataStart, dataStart + length);
                            const endStreamPos = text.indexOf('endstream', dataStart + length);
                            nextPos = text.indexOf('endobj', endStreamPos);
                        }
                    }
                }
                if (raw === null) {
                    const endStreamPos = text.indexOf('endstream', dataStart);
                    if (endStreamPos < 0) {
                        nextPos = text.length;
                        raw = '';
                    }
                    else {
                        raw = trimStreamEol(text.slice(dataStart, endStreamPos));
                        nextPos = text.indexOf('endobj', endStreamPos);
                    }
                }
                objects.set(num, { dict, raw });
                re.lastIndex = nextPos >= 0 ? nextPos + 6 : text.length;
                continue;
            }
        }
        const dict = text.slice(start, endObj >= 0 ? endObj : Math.min(text.length, start + 4096));
        objects.set(num, { dict, raw: null });
        re.lastIndex = endObj >= 0 ? endObj + 6 : text.length;
    }
    const snapshot = Array.from(objects.entries());
    for (const [, obj] of snapshot) {
        if (!/\/ObjStm\b/.test(obj.dict))
            continue;
        let decoded = '';
        try {
            decoded = bytesToLatin1(decodePdfStream(obj));
        }
        catch {
            continue;
        }
        const firstMatch = /\/First\s+(\d+)/.exec(obj.dict);
        const countMatch = /\/N\s+(\d+)/.exec(obj.dict);
        if (!firstMatch || !countMatch)
            continue;
        const first = Number(firstMatch[1]);
        const count = Number(countMatch[1]);
        const headerNums = (decoded.slice(0, first).match(/\d+/g) ?? []).map(Number);
        const pairs = [];
        for (let i = 0; i + 1 < headerNums.length && pairs.length < count; i += 2) {
            pairs.push({ num: headerNums[i] ?? 0, offset: headerNums[i + 1] ?? 0 });
        }
        for (let i = 0; i < pairs.length; i += 1) {
            const pair = pairs[i];
            if (!pair)
                continue;
            const bodyStart = first + pair.offset;
            const bodyEnd = i + 1 < pairs.length ? first + (pairs[i + 1]?.offset ?? decoded.length) : decoded.length;
            if (!objects.has(pair.num)) {
                objects.set(pair.num, { dict: decoded.slice(bodyStart, bodyEnd).trim(), raw: null });
            }
        }
    }
    return objects;
}
function hasEncryption(objects) {
    for (const obj of objects.values()) {
        if (/\/Encrypt\s*(?:\d+\s+\d+\s+R|<<)/.test(obj.dict))
            return true;
        if (/\/Filter\s*\/Standard\b/.test(obj.dict) &&
            /\/O\s*(?:\(|<)/.test(obj.dict) &&
            /\/U\s*(?:\(|<)/.test(obj.dict)) {
            return true;
        }
    }
    return false;
}
function resolveDictValue(objects, dict, key) {
    const ref = getRef(dict, key);
    if (ref !== null)
        return objects.get(ref)?.dict ?? null;
    return getInlineDict(dict, key);
}
function collectPages(objects) {
    const pages = [];
    const visited = new Set();
    const traverse = (ref, inheritedResources, depth) => {
        if (visited.has(ref) || depth > 64)
            return;
        visited.add(ref);
        const obj = objects.get(ref);
        if (!obj)
            return;
        const dict = obj.dict;
        const ownResources = resolveDictValue(objects, dict, 'Resources');
        const resources = ownResources ?? inheritedResources;
        if (isPageDict(dict)) {
            const contentRefs = getRefList(dict, 'Contents');
            pages.push({ pageIndex: pages.length, resources, contentRefs });
            return;
        }
        if (/\/Type\s*\/Pages\b/.test(dict)) {
            const kids = getRefList(dict, 'Kids');
            for (const kid of kids)
                traverse(kid, resources, depth + 1);
        }
    };
    let catalog = null;
    for (const obj of objects.values()) {
        if (/\/Type\s*\/Catalog\b/.test(obj.dict)) {
            catalog = obj;
            break;
        }
    }
    if (catalog) {
        const pagesRef = getRef(catalog.dict, 'Pages');
        if (pagesRef !== null)
            traverse(pagesRef, '', 0);
    }
    if (pages.length === 0) {
        for (const [num, obj] of objects) {
            if (isPageDict(obj.dict)) {
                const ownResources = resolveDictValue(objects, obj.dict, 'Resources') ?? '';
                pages.push({
                    pageIndex: pages.length,
                    resources: ownResources,
                    contentRefs: getRefList(obj.dict, 'Contents'),
                });
            }
            else if (num < 0) {
                break;
            }
        }
    }
    return pages;
}
function loadFont(objects, fontNum, cache) {
    const cached = cache.get(fontNum);
    if (cached)
        return cached;
    const dict = objects.get(fontNum)?.dict ?? '';
    const type0 = /\/Subtype\s*\/Type0\b/.test(dict);
    let toUnicode = new Map();
    const toUnicodeRef = getRef(dict, 'ToUnicode');
    if (toUnicodeRef !== null) {
        const cmapObj = objects.get(toUnicodeRef);
        if (cmapObj) {
            try {
                const decoded = bytesToLatin1(decodePdfStream(cmapObj));
                toUnicode = parseToUnicode(decoded);
            }
            catch {
                toUnicode = new Map();
            }
        }
    }
    let glyphMap = new Map();
    let cidToGid = null;
    if (type0) {
        const descendant = getArrayContent(dict, 'DescendantFonts');
        let cidFontDict = '';
        if (descendant) {
            const refMatch = /(\d+)\s+\d+\s+R/.exec(descendant);
            if (refMatch)
                cidFontDict = objects.get(Number(refMatch[1]))?.dict ?? '';
        }
        else {
            const directRef = /\/DescendantFonts\s+(\d+)\s+\d+\s+R/.exec(dict);
            if (directRef)
                cidFontDict = objects.get(Number(directRef[1]))?.dict ?? '';
        }
        if (cidFontDict) {
            const cidMapRef = getRef(cidFontDict, 'CIDToGIDMap');
            if (cidMapRef !== null) {
                const cidMapObj = objects.get(cidMapRef);
                if (cidMapObj) {
                    try {
                        const bytes = decodePdfStream(cidMapObj);
                        const map = new Uint16Array(Math.floor(bytes.length / 2));
                        for (let i = 0; i < map.length; i += 1) {
                            map[i] = ((bytes[i * 2] ?? 0) << 8) | (bytes[i * 2 + 1] ?? 0);
                        }
                        cidToGid = map;
                    }
                    catch {
                        cidToGid = null;
                    }
                }
            }
            const descriptorRef = getRef(cidFontDict, 'FontDescriptor');
            const descriptor = descriptorRef !== null ? (objects.get(descriptorRef)?.dict ?? '') : '';
            const fontFileRef = getRef(descriptor, 'FontFile2');
            if (fontFileRef !== null) {
                const fontFile = objects.get(fontFileRef);
                if (fontFile) {
                    try {
                        glyphMap = parseTrueTypeCmap(decodePdfStream(fontFile));
                    }
                    catch {
                        glyphMap = new Map();
                    }
                }
            }
        }
    }
    const font = { type0, toUnicode, glyphMap, cidToGid };
    cache.set(fontNum, font);
    return font;
}
function loadPageFonts(objects, resources, cache) {
    const result = new Map();
    if (!resources)
        return result;
    let fontDict = null;
    const fontRef = getRef(resources, 'Font');
    if (fontRef !== null) {
        fontDict = objects.get(fontRef)?.dict ?? null;
    }
    else {
        fontDict = getInlineDict(resources, 'Font');
    }
    if (!fontDict)
        return result;
    const re = /\/([^\s/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g;
    let match;
    while ((match = re.exec(fontDict)) !== null) {
        const name = match[1] ?? '';
        const num = Number(match[2]);
        result.set(name, loadFont(objects, num, cache));
    }
    return result;
}
function readLiteralString(content, start) {
    let i = start + 1;
    let depth = 1;
    const bytes = [];
    while (i < content.length && depth > 0) {
        const ch = content[i] ?? '';
        if (ch === '\\') {
            i += 1;
            if (i >= content.length)
                break;
            const esc = content[i] ?? '';
            const simple = {
                n: 10,
                r: 13,
                t: 9,
                b: 8,
                f: 12,
                '(': 40,
                ')': 41,
                '\\': 92,
            };
            if (simple[esc] !== undefined) {
                bytes.push(simple[esc] ?? 0);
                i += 1;
            }
            else if (esc >= '0' && esc <= '7') {
                let oct = esc;
                i += 1;
                for (let k = 0; k < 2 && i < content.length; k += 1) {
                    const next = content[i] ?? '';
                    if (next >= '0' && next <= '7') {
                        oct += next;
                        i += 1;
                    }
                    else {
                        break;
                    }
                }
                bytes.push(Number.parseInt(oct, 8) & 0xff);
            }
            else if (esc === '\r' || esc === '\n') {
                i += 1;
                if (esc === '\r' && content[i] === '\n')
                    i += 1;
            }
            else {
                bytes.push(esc.charCodeAt(0) & 0xff);
                i += 1;
            }
            continue;
        }
        if (ch === '(') {
            depth += 1;
            bytes.push(40);
            i += 1;
            continue;
        }
        if (ch === ')') {
            depth -= 1;
            if (depth > 0)
                bytes.push(41);
            i += 1;
            continue;
        }
        bytes.push(ch.charCodeAt(0) & 0xff);
        i += 1;
    }
    return { bytes: Uint8Array.from(bytes), next: i };
}
function readHexString(content, start) {
    const close = content.indexOf('>', start + 1);
    if (close < 0)
        return { bytes: new Uint8Array(0), next: content.length };
    return { bytes: hexToBytes(content.slice(start + 1, close)), next: close + 1 };
}
function parseContent(content, fonts, pageIndex, frags) {
    let i = 0;
    const length = content.length;
    const stack = [];
    const arrayStack = [];
    let font = null;
    let fontSize = 1;
    let tm = [1, 0, 0, 1, 0, 0];
    let tlm = [1, 0, 0, 1, 0, 0];
    let ctm = [1, 0, 0, 1, 0, 0];
    const ctmStack = [];
    let leading = 0;
    const pushFragment = (rawText) => {
        const normalized = normalizePdfText(rawText);
        if (!normalized.trim())
            return;
        const x0 = tm[4] ?? 0;
        const y0 = tm[5] ?? 0;
        if (!Number.isFinite(x0) || !Number.isFinite(y0))
            return;
        const x = (ctm[0] ?? 1) * x0 + (ctm[2] ?? 0) * y0 + (ctm[4] ?? 0);
        const y = (ctm[1] ?? 0) * x0 + (ctm[3] ?? 1) * y0 + (ctm[5] ?? 0);
        if (!Number.isFinite(x) || !Number.isFinite(y))
            return;
        if (frags.length > 50000)
            return;
        frags.push({ x, y, text: normalized, pageIndex });
    };
    const show = (bytes) => {
        const decoded = decodeFontBytes(bytes, font);
        if (!decoded)
            return;
        const scale = Math.abs(tm[3] ?? 0) || Math.abs(fontSize);
        pushFragment(decoded);
        void scale;
    };
    const applyTranslate = (tx, ty) => {
        tlm[4] = (tlm[4] ?? 0) + tx * (tlm[0] ?? 1) + ty * (tlm[2] ?? 0);
        tlm[5] = (tlm[5] ?? 0) + tx * (tlm[1] ?? 0) + ty * (tlm[3] ?? 1);
        tm = tlm.slice();
    };
    const applyCtm = (m) => {
        const a = m[0] ?? 1;
        const b = m[1] ?? 0;
        const c = m[2] ?? 0;
        const d = m[3] ?? 1;
        const e = m[4] ?? 0;
        const f = m[5] ?? 0;
        const oa = ctm[0] ?? 1;
        const ob = ctm[1] ?? 0;
        const oc = ctm[2] ?? 0;
        const od = ctm[3] ?? 1;
        const oe = ctm[4] ?? 0;
        const of = ctm[5] ?? 0;
        ctm = [
            oa * a + oc * b,
            ob * a + od * b,
            oa * c + oc * d,
            ob * c + od * d,
            oa * e + oc * f + oe,
            ob * e + od * f + of,
        ];
    };
    while (i < length) {
        const ch = content[i] ?? '';
        if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\0') {
            i += 1;
            continue;
        }
        if (ch === '%') {
            const end = content.indexOf('\n', i);
            i = end < 0 ? length : end + 1;
            continue;
        }
        if (ch === '(') {
            const parsed = readLiteralString(content, i);
            const token = { kind: 'string', value: parsed.bytes };
            if (arrayStack.length > 0)
                arrayStack[arrayStack.length - 1]?.push(token);
            else
                stack.push(token);
            i = parsed.next;
            continue;
        }
        if (ch === '<') {
            if (content[i + 1] === '<') {
                i += 2;
                continue;
            }
            const parsed = readHexString(content, i);
            const token = { kind: 'string', value: parsed.bytes };
            if (arrayStack.length > 0)
                arrayStack[arrayStack.length - 1]?.push(token);
            else
                stack.push(token);
            i = parsed.next;
            continue;
        }
        if (ch === '>') {
            i += content[i + 1] === '>' ? 2 : 1;
            continue;
        }
        if (ch === '[') {
            arrayStack.push([]);
            i += 1;
            continue;
        }
        if (ch === ']') {
            const items = arrayStack.pop() ?? [];
            const token = { kind: 'array', value: items };
            if (arrayStack.length > 0)
                arrayStack[arrayStack.length - 1]?.push(token);
            else
                stack.push(token);
            i += 1;
            continue;
        }
        if (ch === '/') {
            let j = i + 1;
            while (j < length && !/[\s<>[\]()/%]/.test(content[j] ?? ''))
                j += 1;
            const token = { kind: 'name', value: content.slice(i + 1, j) };
            if (arrayStack.length > 0)
                arrayStack[arrayStack.length - 1]?.push(token);
            else
                stack.push(token);
            i = j;
            continue;
        }
        let j = i;
        while (j < length && !/[\s<>[\]()/%]/.test(content[j] ?? ''))
            j += 1;
        const word = content.slice(i, j);
        i = j;
        if (word === '') {
            i += 1;
            continue;
        }
        const num = Number(word);
        if (word === 'T*' || word === "'" || word === '"' || Number.isNaN(num)) {
            if (word === 'BT') {
                tm = [1, 0, 0, 1, 0, 0];
                tlm = [1, 0, 0, 1, 0, 0];
            }
            else if (word === 'q') {
                if (ctmStack.length < 256)
                    ctmStack.push(ctm.slice());
            }
            else if (word === 'Q') {
                const previous = ctmStack.pop();
                if (previous)
                    ctm = previous;
            }
            else if (word === 'cm') {
                const nums = stack.slice(-6).map((op) => (op.kind === 'number' ? op.value : NaN));
                if (nums.length === 6 && nums.every((v) => Number.isFinite(v))) {
                    applyCtm(nums);
                }
            }
            else if (word === 'Tf') {
                const nameOp = stack[stack.length - 2];
                const sizeOp = stack[stack.length - 1];
                if (nameOp && nameOp.kind === 'name')
                    font = fonts.get(nameOp.value) ?? null;
                if (sizeOp && sizeOp.kind === 'number')
                    fontSize = sizeOp.value;
            }
            else if (word === 'Tm') {
                const nums = stack.slice(-6).map((op) => (op.kind === 'number' ? op.value : NaN));
                if (nums.length === 6 && nums.every((v) => Number.isFinite(v))) {
                    tm = nums.slice();
                    tlm = nums.slice();
                }
            }
            else if (word === 'Td' || word === 'TD') {
                const tx = stack[stack.length - 2];
                const ty = stack[stack.length - 1];
                if (tx && tx.kind === 'number' && ty && ty.kind === 'number') {
                    applyTranslate(tx.value, ty.value);
                    if (word === 'TD')
                        leading = -ty.value;
                }
            }
            else if (word === 'TL') {
                const last = stack[stack.length - 1];
                if (last && last.kind === 'number')
                    leading = last.value;
            }
            else if (word === 'T*') {
                applyTranslate(0, -leading);
            }
            else if (word === 'Tj') {
                const last = stack[stack.length - 1];
                if (last && last.kind === 'string')
                    show(last.value);
            }
            else if (word === 'TJ') {
                const last = stack[stack.length - 1];
                if (last && last.kind === 'array') {
                    let combined = '';
                    for (const item of last.value) {
                        if (item.kind === 'string') {
                            const part = decodeFontBytes(item.value, font);
                            combined += part;
                        }
                    }
                    if (combined)
                        pushFragment(combined);
                }
            }
            else if (word === "'") {
                applyTranslate(0, -leading);
                const last = stack[stack.length - 1];
                if (last && last.kind === 'string')
                    show(last.value);
            }
            else if (word === '"') {
                applyTranslate(0, -leading);
                const last = stack[stack.length - 1];
                if (last && last.kind === 'string')
                    show(last.value);
            }
            stack.length = 0;
        }
        else {
            const token = { kind: 'number', value: num };
            if (arrayStack.length > 0)
                arrayStack[arrayStack.length - 1]?.push(token);
            else
                stack.push(token);
        }
    }
}
function extractPdfPages(data) {
    if (data.length === 0)
        throw new PdfError('PDF_PARSE_FAILED');
    const rawText = bytesToLatin1(data);
    if (/\/Encrypt\s*(?:\d+\s+\d+\s+R|<<)/.test(rawText)) {
        throw new PdfError('PDF_ENCRYPTED');
    }
    const objects = parsePdfObjects(data);
    if (hasEncryption(objects))
        throw new PdfError('PDF_ENCRYPTED');
    let pages;
    try {
        pages = collectPages(objects);
    }
    catch {
        throw new PdfError('PDF_PARSE_FAILED');
    }
    if (pages.length === 0)
        throw new PdfError('PDF_PARSE_FAILED');
    const fontCache = new Map();
    const result = [];
    let decodedStreams = 0;
    let failedStreams = 0;
    for (const page of pages) {
        const fonts = loadPageFonts(objects, page.resources, fontCache);
        const fragments = [];
        for (const ref of page.contentRefs) {
            const contentObj = objects.get(ref);
            if (!contentObj)
                continue;
            let content = '';
            try {
                content = bytesToLatin1(decodePdfStream(contentObj));
                decodedStreams += 1;
            }
            catch {
                failedStreams += 1;
                continue;
            }
            try {
                parseContent(content, fonts, page.pageIndex, fragments);
            }
            catch {
                continue;
            }
        }
        result.push({ pageIndex: page.pageIndex, fragments });
    }
    if (decodedStreams === 0 && failedStreams > 0) {
        throw new PdfError('PDF_PARSE_FAILED');
    }
    return result;
}

  });
  define("utils/excel-format", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BUILTIN_DATE_FORMATS = void 0;
exports.isDateFormatCode = isDateFormatCode;
exports.isCurrencyFormatCode = isCurrencyFormatCode;
exports.pad2 = pad2;
exports.excelSerialToDate = excelSerialToDate;
exports.formatNumericValue = formatNumericValue;
exports.formatExcelNumberCell = formatExcelNumberCell;
exports.BUILTIN_DATE_FORMATS = new Set([
    14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51,
    52, 53, 54, 55, 56, 57, 58,
]);
function isDateFormatCode(code) {
    const cleaned = code
        .replace(/"[^"]*"/g, '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\\./g, '');
    return /[ymdhs]/i.test(cleaned);
}
function isCurrencyFormatCode(code) {
    return /[¥￥$]|元|RMB|CNY/i.test(code) || /\d\.00/.test(code);
}
function pad2(value) {
    return String(value).padStart(2, '0');
}
function excelSerialToDate(serial, date1904) {
    if (!Number.isFinite(serial) || serial <= 0)
        return null;
    let days = Math.floor(serial);
    const fraction = serial - days;
    let seconds = Math.round(fraction * 86400);
    if (seconds >= 86400) {
        seconds -= 86400;
        days += 1;
    }
    const epochMs = date1904
        ? Date.UTC(1904, 0, 1)
        : days < 60
            ? Date.UTC(1899, 11, 31)
            : Date.UTC(1899, 11, 30);
    const date = new Date(epochMs + days * 86400000);
    if (Number.isNaN(date.getTime()))
        return null;
    const year = date.getUTCFullYear();
    if (year < 1900 || year > 2200)
        return null;
    const hour = Math.floor(seconds / 3600);
    const minute = Math.floor((seconds % 3600) / 60);
    const second = seconds % 60;
    return `${year}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())} ${pad2(hour)}:${pad2(minute)}:${pad2(second)}`;
}
function formatNumericValue(raw, isCurrency) {
    const text = raw.trim();
    if (text === '')
        return '';
    const scientific = /^[+-]?\d+(?:\.\d+)?[eE]([+-]?\d+)$/.exec(text);
    if (scientific && Number(scientific[1]) >= 15) {
        return text.replace(/^\+/, '');
    }
    const decimals = text.includes('.') && !/e/i.test(text) ? (text.split('.')[1]?.length ?? 0) : 0;
    if (isCurrency || decimals > 2 || /e/i.test(text)) {
        const num = Number(text);
        if (!Number.isFinite(num))
            return text;
        const fixed = num.toFixed(2);
        return fixed === '-0.00' ? '0.00' : fixed;
    }
    return text.replace(/^\+/, '');
}
function formatExcelNumberCell(value, isDate, isCurrency, date1904) {
    if (isDate) {
        const formatted = excelSerialToDate(value, date1904);
        if (formatted)
            return formatted;
    }
    return formatNumericValue(String(value), isCurrency);
}

  });
  define("services/bill-table.types", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });

  });
  define("services/spreadsheet.types", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });

  });
  define("services/wechat-import.service", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAPPED_CATEGORY_IDS = exports.CATEGORY_RULES = exports.INCOME_FALLBACK_CATEGORY_ID = exports.FALLBACK_CATEGORY_ID = exports.DATE_RE = exports.DATE_TOKEN_RE = exports.DECLARED_NEUTRAL_RE = exports.DECLARED_EXPENSE_RE = exports.DECLARED_INCOME_RE = exports.DECLARED_TOTAL_RE = exports.KNOWN_STATUS_TOKENS = exports.REFUND_AMOUNT_RE = exports.REFUND_PARTIAL_TOKEN = exports.REFUND_FULL_TOKEN = exports.EXPENSE_TOKEN = exports.INCOME_TOKEN = exports.NEUTRAL_DIRECTION_TOKENS = exports.HEADER_REQUIRED_TOKENS = exports.HEADER_HIT_MIN = exports.WECHAT_HEADER_TOKENS = exports.FAILURE_COPY = exports.ErrorCode = void 0;
exports.classify = classify;
exports.splitCsvLine = splitCsvLine;
exports.normalizeHeader = normalizeHeader;
exports.normalizeMerchant = normalizeMerchant;
exports.isLossyNumericTxnId = isLossyNumericTxnId;
exports.locateHeader = locateHeader;
exports.parseAmountToCents = parseAmountToCents;
exports.bucketKey = bucketKey;
exports.dedupe = dedupe;
exports.buildWechatPreviewFromTable = buildWechatPreviewFromTable;
exports.buildWechatPreviewFromRows = buildWechatPreviewFromRows;
exports.locateFlexibleWechatHeader = locateFlexibleWechatHeader;
exports.buildFlexibleWechatPreviewFromRows = buildFlexibleWechatPreviewFromRows;
exports.buildPreview = buildPreview;
exports.applyWechatImport = applyWechatImport;
exports.ErrorCode = {
    NO_FILE: 'NO_FILE',
    UNSUPPORTED_ZIP: 'UNSUPPORTED_ZIP',
    UNSUPPORTED_FILE_TYPE: 'UNSUPPORTED_FILE_TYPE',
    ENCODING_UNSUPPORTED: 'ENCODING_UNSUPPORTED',
    HEADER_UNRECOGNIZED: 'HEADER_UNRECOGNIZED',
    CONTENT_INCOMPLETE: 'CONTENT_INCOMPLETE',
    NO_IMPORTABLE_ROW: 'NO_IMPORTABLE_ROW',
    NO_VALID_ROW: 'NO_VALID_ROW',
    NO_ACCOUNTABLE_ROW: 'NO_ACCOUNTABLE_ROW',
    PARSE_ABORTED: 'PARSE_ABORTED',
    WRITE_FAILED: 'WRITE_FAILED',
    ROLLBACK_FAILED: 'ROLLBACK_FAILED',
    PDF_ENCRYPTED: 'PDF_ENCRYPTED',
    PDF_SCANNED: 'PDF_SCANNED',
    PDF_HEADER_UNRECOGNIZED: 'PDF_HEADER_UNRECOGNIZED',
    PDF_PARSE_FAILED: 'PDF_PARSE_FAILED',
    PDF_NO_ROWS: 'PDF_NO_ROWS',
    EXCEL_PARSE_FAILED: 'EXCEL_PARSE_FAILED',
    FILE_TOO_LARGE: 'FILE_TOO_LARGE',
    STORAGE_LIMIT: 'STORAGE_LIMIT',
};
exports.FAILURE_COPY = {
    NO_FILE: '未选择文件',
    UNSUPPORTED_ZIP: '不支持压缩包，请先解压',
    UNSUPPORTED_FILE_TYPE: '不支持该文件类型',
    ENCODING_UNSUPPORTED: '文件编码不支持',
    HEADER_UNRECOGNIZED: '不像微信或支付宝账单，检查文件',
    CONTENT_INCOMPLETE: '内容不完整，请重新复制',
    NO_IMPORTABLE_ROW: '这批都已记过',
    NO_VALID_ROW: '有无法识别的交易行',
    NO_ACCOUNTABLE_ROW: '没有可入账的有效交易',
    PARSE_ABORTED: '解析中断，未写入任何数据',
    WRITE_FAILED: '写入失败，已回滚',
    ROLLBACK_FAILED: '回滚失败，请检查账本',
    PDF_ENCRYPTED: '加密 PDF 暂不支持',
    PDF_SCANNED: '扫描或图片 PDF 暂不支持',
    PDF_HEADER_UNRECOGNIZED: '仅支持微信交易明细证明',
    PDF_PARSE_FAILED: 'PDF 解析失败，请重试',
    PDF_NO_ROWS: '未找到可导入的交易',
    EXCEL_PARSE_FAILED: 'Excel 解析失败，请检查文件',
    FILE_TOO_LARGE: '文件过大，请分批导出',
    STORAGE_LIMIT: '本地账本空间不足，请先备份',
};
exports.WECHAT_HEADER_TOKENS = [
    '交易时间',
    '交易类型',
    '交易对方',
    '商品',
    '收/支',
    '金额(元)',
    '支付方式',
    '当前状态',
    '交易单号',
    '商户单号',
    '备注',
];
exports.HEADER_HIT_MIN = 3;
exports.HEADER_REQUIRED_TOKENS = [
    '交易时间',
    '金额(元)',
    '当前状态',
    '交易单号',
];
exports.NEUTRAL_DIRECTION_TOKENS = ['/', '-', '—', '', '不计收支'];
exports.INCOME_TOKEN = '收入';
exports.EXPENSE_TOKEN = '支出';
exports.REFUND_FULL_TOKEN = '已全额退款';
exports.REFUND_PARTIAL_TOKEN = '退款';
exports.REFUND_AMOUNT_RE = /[¥￥]\s*([\d,]+(?:\.\d{1,2})?)/;
exports.KNOWN_STATUS_TOKENS = [
    '支付成功',
    '充值完成',
    '已存入零钱',
    '已到账',
    '对方已收钱',
    '提现已到账',
    '已转账',
    '已收钱',
    '对方已退还',
];
exports.DECLARED_TOTAL_RE = /共\s*(\d+)\s*笔记录/;
exports.DECLARED_INCOME_RE = /收入[：:]\s*(\d+)\s*笔\s*([\d,]+(?:\.\d{1,2})?)?\s*元?/;
exports.DECLARED_EXPENSE_RE = /支出[：:]\s*(\d+)\s*笔\s*([\d,]+(?:\.\d{1,2})?)?\s*元?/;
exports.DECLARED_NEUTRAL_RE = /中性交易[：:]\s*(\d+)\s*笔\s*([\d,]+(?:\.\d{1,2})?)?\s*元?/;
exports.DATE_TOKEN_RE = /\d{4}-\d{2}-\d{2}/g;
exports.DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function stripZeroWidth(raw) {
    return raw
        .replace(/\u200B/g, '')
        .replace(/\u200C/g, '')
        .replace(/\u200D/g, '')
        .replace(/\uFEFF/g, '');
}
// 兜底必须是真实存在的预设分类（preset-2 购物）：未命中规则的交易多为一般商户消费，
// 语义上最接近；此前用的历史账号 ID 不在预设清单里，会归集成「未分类」。
exports.FALLBACK_CATEGORY_ID = 'preset-2';
exports.INCOME_FALLBACK_CATEGORY_ID = 'preset-6';
exports.CATEGORY_RULES = [
    {
        id: 'preset-0',
        exact: ['餐饮'],
        contains: [
            '餐饮美食',
            '餐饮',
            '美食',
            '食堂',
            '餐厅',
            '餐馆',
            '饭店',
            '菜馆',
            '酒楼',
            '小吃',
            '快餐',
            '盒饭',
            '盖饭',
            '炒饭',
            '早餐',
            '午餐',
            '晚餐',
            '夜宵',
            '外卖',
            '零食',
            '食品',
            '面馆',
            '拉面',
            '牛肉面',
            '拌面',
            '米粉',
            '粉店',
            '肠粉',
            '螺蛳粉',
            '酸辣粉',
            '米线',
            '火锅',
            '烧烤',
            '烤肉',
            '麻辣烫',
            '炸鸡',
            '汉堡',
            '披萨',
            '奶茶',
            '茶饮',
            '咖啡',
            '烘焙',
            '面包',
            '蛋糕',
            '甜品',
            '饮品',
            '饮料',
            '水果',
            '美团外卖',
            '饿了么',
            '麦当劳',
            '肯德基',
            'kfc',
            '必胜客',
            '华莱士',
            '德克士',
            '汉堡王',
            '塔斯汀',
            '沙县',
            '老乡鸡',
            '真功夫',
            '星巴克',
            '瑞幸',
            '库迪',
            '蜜雪冰城',
            '喜茶',
            '奈雪',
            '霸王茶姬',
            '茶百道',
            '古茗',
            '沪上阿姨',
            '茶颜悦色',
            '海底捞',
            '呷哺',
            '老地方盐田肠粉',
        ],
    },
    {
        id: 'preset-1',
        exact: ['交通'],
        contains: [
            '交通出行',
            '交通',
            '出行',
            '打车',
            '网约车',
            '出租车',
            '滴滴',
            '花小猪',
            '高德打车',
            '曹操出行',
            't3出行',
            '首汽',
            '享道',
            '公交',
            '地铁',
            '轨道交通',
            '轻轨',
            '铁路',
            '12306',
            '火车',
            '高铁',
            '动车',
            '车票',
            '机票',
            '航空',
            '航班',
            '携程',
            '去哪儿',
            '飞猪',
            '同程',
            '哈啰',
            '青桔',
            '美团单车',
            '共享单车',
            '单车',
            '加油',
            '中石化',
            '中国石化',
            '中石油',
            '中国石油',
            '壳牌',
            '停车',
            '停车场',
            '停车费',
            '高速',
            'etc',
            '过路费',
            '过桥费',
            '租车',
            '充电桩',
            '特来电',
        ],
    },
    {
        id: 'preset-2',
        exact: ['购物'],
        contains: [
            '购物',
            '网购',
            '电商',
            '日用百货',
            '日用',
            '百货',
            '服饰',
            '女装',
            '男装',
            '鞋店',
            '运动鞋',
            '女鞋',
            '男鞋',
            '箱包',
            '包包',
            '皮具',
            '数码',
            '家电',
            '家居',
            '家具',
            '超市',
            '便利店',
            '商场',
            '商城',
            '广场',
            '专卖店',
            '旗舰店',
            '淘宝',
            '天猫',
            '京东',
            '拼多多',
            '唯品会',
            '得物',
            '闲鱼',
            '小红书',
            '抖音商城',
            '苏宁',
            '盒马',
            '美团优选',
            '永辉',
            '沃尔玛',
            '山姆',
            'costco',
            '华润万家',
            '大润发',
            '家乐福',
            '屈臣氏',
            '名创优品',
            '优衣库',
            '无印良品',
            'muji',
            'apple store',
            '华为',
            '小米之家',
            '荣耀',
            'oppo',
            'vivo',
            '可米机',
            '自动售货',
            '无人售货',
            '快递',
            '菜鸟',
            '顺丰',
        ],
    },
    {
        id: 'preset-3',
        exact: ['居住'],
        contains: [
            '居住',
            '住房',
            '住房物业',
            '房租',
            '租金',
            '租房',
            '水电',
            '水费',
            '电费',
            '燃气',
            '煤气',
            '天然气',
            '物业',
            '物业费',
            '宽带',
            '宽带费',
            '网费',
            '通讯',
            '通讯物流',
            '话费',
            '流量',
            '手机充值',
            '中国移动',
            '中国联通',
            '中国电信',
            '供暖',
            '暖气',
            '垃圾处理',
            '房贷',
            '装修',
            '家政',
            '维修',
            '开锁',
            '洗衣',
            '干洗',
            '生活缴费',
            '国家电网',
            '南方电网',
        ],
    },
    {
        id: 'preset-4',
        exact: ['娱乐'],
        contains: [
            '娱乐',
            '文化休闲',
            '休闲',
            '电影',
            '影城',
            '影院',
            '电影票',
            '猫眼',
            '淘票票',
            '游戏',
            'steam',
            'playstation',
            'psn',
            'xbox',
            'nintendo',
            'switch',
            '腾讯游戏',
            '网易游戏',
            '王者荣耀',
            '和平精英',
            '原神',
            '米哈游',
            '崩坏',
            '游戏充值',
            '悦充',
            'ktv',
            '酒吧',
            '音乐',
            '演唱会',
            'livehouse',
            '视频',
            '会员',
            '爱奇艺',
            '腾讯视频',
            '优酷',
            '哔哩哔哩',
            'bilibili',
            '网易云音乐',
            'qq音乐',
            'spotify',
            'netflix',
            '网吧',
            '网咖',
            '电竞',
            '桌游',
            '密室',
            '剧本杀',
            '乐园',
            '游乐园',
            '景区',
            '景点',
            '门票',
            '旅游',
            '旅行',
            '酒店',
            '民宿',
            '健身',
            '健身房',
            '运动',
            '游泳',
            '球馆',
            'entertainment',
        ],
    },
    {
        id: 'preset-5',
        exact: ['医疗'],
        contains: [
            '医疗健康',
            '医疗',
            '健康',
            '医院',
            '药店',
            '药房',
            '大药房',
            '诊所',
            '门诊',
            '挂号',
            '体检',
            '口腔',
            '牙科',
            '眼科',
            '卫生院',
            '社区医院',
            '医药',
            '买药',
            '医保',
            '疫苗',
            '住院',
            '手术',
            '保健',
        ],
    },
    {
        id: 'preset-6',
        exact: ['工资'],
        contains: [
            '工资',
            '薪资',
            '薪酬',
            '奖金',
            '绩效',
            '补贴',
            '津贴',
            '报销',
            '劳务',
            '兼职',
            '稿费',
            '奖学金',
        ],
    },
    {
        id: 'preset-7',
        exact: ['理财'],
        contains: [
            '金融理财',
            '理财',
            '基金',
            '股票',
            '证券',
            '债券',
            '理财通',
            '零钱通',
            '余额宝',
            '收益',
            '利息',
            '分红',
            '定期',
            '存款',
            '黄金',
            '贵金属',
        ],
    },
];
exports.MAPPED_CATEGORY_IDS = Array.from(new Set([...exports.CATEGORY_RULES.map((r) => r.id), exports.FALLBACK_CATEGORY_ID, exports.INCOME_FALLBACK_CATEGORY_ID]));
function scoreRule(rule, type, product, merchant) {
    let score = 0;
    for (const raw of rule.contains) {
        const word = raw.toLowerCase();
        if (merchant.includes(word))
            score += 2;
        if (product.includes(word))
            score += 1;
        if (type.includes(word))
            score += 3;
    }
    return score;
}
function classify(transactionType, product, merchant, direction = 'expense') {
    const type = transactionType.trim().toLowerCase();
    for (const rule of exports.CATEGORY_RULES) {
        if (rule.exact.some((word) => type === word.toLowerCase()))
            return rule.id;
    }
    const productText = product.trim().toLowerCase();
    const merchantText = merchant.trim().toLowerCase();
    let bestId = null;
    let bestScore = 0;
    for (const rule of exports.CATEGORY_RULES) {
        const score = scoreRule(rule, type, productText, merchantText);
        if (score > bestScore) {
            bestScore = score;
            bestId = rule.id;
        }
    }
    if (bestId !== null)
        return bestId;
    return direction === 'income' ? exports.INCOME_FALLBACK_CATEGORY_ID : exports.FALLBACK_CATEGORY_ID;
}
function splitCsvLine(input) {
    const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
    const rows = [];
    let fields = [];
    let field = '';
    let state = 'start';
    let unclosed = false;
    const pushField = () => {
        fields.push(field);
        field = '';
        state = 'start';
    };
    const pushRow = () => {
        pushField();
        rows.push({
            fields,
            index: rows.length,
            ...(unclosed ? { error: 'UNCLOSED_QUOTE' } : {}),
        });
        fields = [];
        unclosed = false;
    };
    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (state === 'quoted') {
            if (ch === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i += 1;
                }
                else {
                    state = 'afterQuote';
                }
            }
            else {
                field += ch;
            }
            continue;
        }
        if (ch === ',') {
            pushField();
            continue;
        }
        if (ch === '\r' || ch === '\n') {
            if (ch === '\r' && text[i + 1] === '\n')
                i += 1;
            pushRow();
            continue;
        }
        if (ch === '"' && state === 'start') {
            state = 'quoted';
            continue;
        }
        if (ch === '"' && state === 'afterQuote') {
            field += '"';
            state = 'quoted';
            continue;
        }
        field += ch;
        state = 'plain';
    }
    if (state === 'quoted')
        unclosed = true;
    if (field.length > 0 || fields.length > 0 || state !== 'start' || unclosed)
        pushRow();
    return rows;
}
function normalizeHeader(raw) {
    return raw
        .replace(/[\s\u00A0\u3000]/g, '')
        .replace(/（/g, '(')
        .replace(/）/g, ')');
}
function normalizeMerchant(raw) {
    return stripZeroWidth(raw)
        .replace(/\u3000/g, ' ')
        .trim();
}
function isLossyNumericTxnId(raw) {
    return /^\d+(?:\.\d+)?e[+-]?\d+$/i.test(raw.trim());
}
function locateHeader(rows) {
    const tokens = new Set(exports.WECHAT_HEADER_TOKENS.map(normalizeHeader));
    for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        if (row.error)
            continue;
        const line = row.fields.join(',');
        if (line.includes(':') || line.includes('：'))
            continue;
        let hits = 0;
        for (const field of row.fields) {
            if (tokens.has(normalizeHeader(field)))
                hits += 1;
        }
        if (hits >= exports.HEADER_HIT_MIN)
            return i;
    }
    return -1;
}
function parseAmountToCents(raw) {
    const s = raw
        .replace(/[¥￥]/g, '')
        .replace(/,/g, '')
        .replace(/[\s\u00A0\u3000]/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(s))
        return null;
    const dot = s.indexOf('.');
    const intPart = dot < 0 ? s : s.slice(0, dot);
    const fracPart = dot < 0 ? '' : s.slice(dot + 1);
    const centsText = intPart + fracPart.padEnd(2, '0');
    const cents = Number(centsText);
    return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}
function bucketKey(item) {
    return `${item.date}|${item.amountCentsOriginal}|${normalizeMerchant(item.merchant)}|${item.categoryId}`;
}
function dedupe(input) {
    const accepted = [];
    const batchTxnIds = new Set();
    const seenInBatch = new Map();
    let skippedByTxnId = 0;
    let skippedByCount = 0;
    for (const candidate of input.candidates) {
        if (candidate.txnId) {
            if (input.existingTxnIds.has(candidate.txnId) || batchTxnIds.has(candidate.txnId)) {
                skippedByTxnId += 1;
                continue;
            }
            batchTxnIds.add(candidate.txnId);
            accepted.push(candidate);
            continue;
        }
        const key = bucketKey(candidate);
        const n = (seenInBatch.get(key) ?? 0) + 1;
        if (n <= (input.existingBuckets.get(key) ?? 0)) {
            skippedByCount += 1;
        }
        else {
            accepted.push(candidate);
        }
        seenInBatch.set(key, n);
    }
    return { accepted, skippedByTxnId, skippedByCount };
}
function readDeclaredFromLines(lines) {
    const declared = {};
    for (const line of lines) {
        const total = exports.DECLARED_TOTAL_RE.exec(line);
        if (total)
            declared.total = Number(total[1]);
        const income = exports.DECLARED_INCOME_RE.exec(line);
        if (income) {
            declared.income = Number(income[1]);
            if (income[2])
                declared.incomeAmount = parseAmountToCents(income[2]) ?? undefined;
        }
        const expense = exports.DECLARED_EXPENSE_RE.exec(line);
        if (expense) {
            declared.expense = Number(expense[1]);
            if (expense[2])
                declared.expenseAmount = parseAmountToCents(expense[2]) ?? undefined;
        }
        const neutral = exports.DECLARED_NEUTRAL_RE.exec(line);
        if (neutral) {
            declared.neutral = Number(neutral[1]);
            if (neutral[2])
                declared.neutralAmount = parseAmountToCents(neutral[2]) ?? undefined;
        }
    }
    return declared;
}
function readMonthRangeFromLines(lines) {
    for (const line of lines) {
        const matches = line.match(exports.DATE_TOKEN_RE);
        if (matches && matches.length >= 2)
            return `${matches[0]} → ${matches[1]}`;
    }
    return undefined;
}
const EMPTY_PREVIEW = (code, fromPaste) => ({
    ok: false,
    code,
    rows: [],
    added: 0,
    skippedByTxnId: 0,
    skippedByCount: 0,
    neutral: 0,
    refundFull: 0,
    errorRows: 0,
    declared: {},
    selfChecked: false,
    differences: [],
    fromPaste,
});
function tableFromRows(rows, headerIndex, source) {
    const headerRow = rows[headerIndex];
    const headerFields = headerRow ? headerRow.fields.slice() : [];
    const dataRows = rows.slice(headerIndex + 1).map((row) => ({
        fields: row.fields.slice(),
        index: row.index,
        ...(row.error ? { error: row.error } : {}),
    }));
    return {
        headers: headerFields,
        rows: dataRows,
        prelude: rows.slice(0, headerIndex).map((row) => row.fields.join(' ')),
        source,
    };
}
function buildWechatPreviewInternal(table, input, strictStandard) {
    const fromPaste = input.fromPaste === true;
    try {
        const header = table.headers.map(normalizeHeader);
        const indexOf = (token) => header.indexOf(normalizeHeader(token));
        const iTime = indexOf('交易时间');
        const iType = indexOf('交易类型');
        const iParty = indexOf('交易对方');
        const iProduct = indexOf('商品');
        const iDirection = indexOf('收/支');
        const iAmount = indexOf('金额(元)');
        const iStatus = indexOf('当前状态');
        const iTxn = indexOf('交易单号');
        if (strictStandard) {
            if ([iTime, iType, iParty, iProduct, iAmount, iStatus, iTxn].some((i) => i < 0)) {
                return EMPTY_PREVIEW(exports.ErrorCode.HEADER_UNRECOGNIZED, fromPaste);
            }
        }
        else if ([iTime, iParty, iDirection, iAmount].some((i) => i < 0)) {
            return EMPTY_PREVIEW(exports.ErrorCode.HEADER_UNRECOGNIZED, fromPaste);
        }
        const declared = fromPaste ? {} : readDeclaredFromLines(table.prelude);
        const monthRange = fromPaste ? undefined : readMonthRangeFromLines(table.prelude);
        const candidates = [];
        let neutral = 0;
        let refundFull = 0;
        let errorRows = 0;
        const parsedCount = { income: 0, expense: 0, neutral: 0 };
        const parsedAmount = { income: 0, expense: 0, neutral: 0, refund: 0 };
        for (const row of table.rows) {
            if (row.error || row.fields.length !== header.length) {
                errorRows += 1;
                continue;
            }
            const fields = row.fields;
            if (fields.every((field) => field.trim() === ''))
                continue;
            const fieldAt = (index) => (index >= 0 ? (fields[index] ?? '') : '');
            const date = fieldAt(iTime).trim().slice(0, 10);
            if (!exports.DATE_RE.test(date)) {
                errorRows += 1;
                continue;
            }
            const original = parseAmountToCents(fieldAt(iAmount));
            if (original === null) {
                errorRows += 1;
                continue;
            }
            const directionRaw = iDirection < 0 ? '' : fieldAt(iDirection).trim();
            const statusRaw = iStatus < 0 ? '' : fieldAt(iStatus).trim();
            const direction = directionRaw === exports.INCOME_TOKEN
                ? 'income'
                : directionRaw === exports.EXPENSE_TOKEN
                    ? 'expense'
                    : 'neutral';
            let writeAmount = original;
            if (statusRaw.includes(exports.REFUND_FULL_TOKEN)) {
                refundFull += 1;
                parsedCount[direction] += 1;
                parsedAmount[direction] += original;
                parsedAmount.refund += original;
                continue;
            }
            if (statusRaw.includes(exports.REFUND_PARTIAL_TOKEN)) {
                const match = exports.REFUND_AMOUNT_RE.exec(statusRaw);
                if (!match) {
                    errorRows += 1;
                    continue;
                }
                const refundCents = parseAmountToCents(match[1]);
                if (refundCents === null) {
                    errorRows += 1;
                    continue;
                }
                writeAmount = original - refundCents;
                if (writeAmount <= 0) {
                    refundFull += 1;
                    parsedCount[direction] += 1;
                    parsedAmount[direction] += original;
                    parsedAmount.refund += original;
                    continue;
                }
            }
            else if (iStatus >= 0 &&
                !exports.KNOWN_STATUS_TOKENS.includes(statusRaw) &&
                direction !== 'neutral') {
                errorRows += 1;
                continue;
            }
            if (direction === 'neutral') {
                neutral += 1;
                parsedCount.neutral += 1;
                parsedAmount.neutral += original;
                continue;
            }
            parsedCount[direction] += 1;
            parsedAmount[direction] += original;
            const rawTxnId = iTxn >= 0 ? fieldAt(iTxn).trim() : '';
            const txnId = rawTxnId && rawTxnId !== '/' && rawTxnId.trim().length > 0 && !isLossyNumericTxnId(rawTxnId)
                ? rawTxnId
                : undefined;
            const rawMerchant = fieldAt(iParty);
            const product = fieldAt(iProduct);
            const merchant = normalizeMerchant(rawMerchant && rawMerchant !== '/' ? rawMerchant : product);
            candidates.push({
                ...(txnId ? { txnId } : {}),
                date,
                amountCentsOriginal: original,
                amountInCents: writeAmount,
                merchant,
                categoryId: classify(fieldAt(iType), product, merchant, direction),
                direction,
                rawIndex: row.index,
            });
        }
        const deduped = dedupe({
            candidates,
            existingTxnIds: input.existingTxnIds,
            existingBuckets: input.existingBuckets,
        });
        const added = deduped.accepted.length;
        const differences = [];
        let selfChecked = true;
        if (!fromPaste && declared.total !== undefined) {
            const checks = [
                { key: 'income', label: 'income' },
                { key: 'expense', label: 'expense' },
                { key: 'neutral', label: 'neutral' },
            ];
            for (const check of checks) {
                const declaredCount = declared[check.key];
                const parsedN = parsedCount[check.key];
                const declaredAmount = declared[`${check.key}Amount`];
                const parsedM = parsedAmount[check.key];
                const mismatch = (declaredCount !== undefined && declaredCount !== parsedN) ||
                    (declaredAmount !== undefined && declaredAmount !== parsedM);
                if (mismatch) {
                    selfChecked = false;
                    differences.push({
                        category: check.label,
                        ...(declaredCount !== undefined ? { declaredCount } : {}),
                        parsedCount: parsedN,
                        ...(declaredAmount !== undefined ? { declaredAmount } : {}),
                        parsedAmount: parsedM,
                    });
                }
            }
            const declaredTotal = declared.income && declared.expense && declared.neutral
                ? declared.income + declared.expense + declared.neutral
                : undefined;
            if (declaredTotal !== undefined && declaredTotal !== declared.total) {
                selfChecked = false;
                differences.push({
                    category: 'total',
                    declaredCount: declared.total,
                    parsedCount: declaredTotal,
                });
            }
            if (refundFull > 0) {
                differences.push({
                    category: 'refund',
                    parsedCount: refundFull,
                    parsedAmount: parsedAmount.refund,
                });
            }
        }
        return {
            ok: true,
            rows: deduped.accepted,
            added,
            skippedByTxnId: deduped.skippedByTxnId,
            skippedByCount: deduped.skippedByCount,
            neutral,
            refundFull,
            errorRows,
            declared,
            ...(monthRange ? { monthRange } : {}),
            selfChecked,
            differences,
            fromPaste,
        };
    }
    catch {
        return EMPTY_PREVIEW(exports.ErrorCode.PARSE_ABORTED, fromPaste);
    }
}
function buildWechatPreviewFromTable(table, input) {
    return buildWechatPreviewInternal(table, input, false);
}
function buildWechatPreviewFromRows(rows, input, source = 'csv') {
    const fromPaste = input.fromPaste === true;
    try {
        const headerIndex = locateHeader(rows);
        if (headerIndex < 0)
            return EMPTY_PREVIEW(exports.ErrorCode.HEADER_UNRECOGNIZED, fromPaste);
        return buildWechatPreviewInternal(tableFromRows(rows, headerIndex, source), input, true);
    }
    catch {
        return EMPTY_PREVIEW(exports.ErrorCode.PARSE_ABORTED, fromPaste);
    }
}
const FLEXIBLE_HEADER_EXCLUSIONS = [
    '交易号',
    '交易分类',
    '商品说明',
    '商品名称',
    '交易订单号',
    '商家订单号',
];
function locateFlexibleWechatHeader(rows) {
    for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        if (!row || row.error)
            continue;
        const line = row.fields.join(',');
        if (line.includes(':') || line.includes('：'))
            continue;
        const normalized = row.fields.map(normalizeHeader);
        if (normalized.some((field) => FLEXIBLE_HEADER_EXCLUSIONS.includes(field)))
            continue;
        const has = (token) => normalized.includes(normalizeHeader(token));
        if (!has('交易时间') || !has('交易对方') || !has('收/支') || !has('金额(元)'))
            continue;
        if (has('交易单号') || has('交易类型') || has('当前状态') || has('商品'))
            return i;
    }
    return -1;
}
function buildFlexibleWechatPreviewFromRows(rows, input, source = 'xlsx') {
    const fromPaste = input.fromPaste === true;
    try {
        const headerIndex = locateFlexibleWechatHeader(rows);
        if (headerIndex < 0)
            return EMPTY_PREVIEW(exports.ErrorCode.HEADER_UNRECOGNIZED, fromPaste);
        return buildWechatPreviewInternal(tableFromRows(rows, headerIndex, source), input, false);
    }
    catch {
        return EMPTY_PREVIEW(exports.ErrorCode.PARSE_ABORTED, fromPaste);
    }
}
function buildPreview(input) {
    const fromPaste = input.fromPaste === true;
    try {
        const rows = splitCsvLine(input.text);
        const preview = buildWechatPreviewFromRows(rows, input, fromPaste ? 'paste' : 'csv');
        if (preview.ok || preview.code !== exports.ErrorCode.HEADER_UNRECOGNIZED)
            return preview;
        const headerIndex = locateFlexibleWechatHeader(rows);
        if (headerIndex < 0)
            return preview;
        return buildWechatPreviewInternal(tableFromRows(rows, headerIndex, fromPaste ? 'paste' : 'csv'), input, false);
    }
    catch {
        return EMPTY_PREVIEW(exports.ErrorCode.PARSE_ABORTED, fromPaste);
    }
}
function applyWechatImport(input) {
    const backup = input.currentRecords.map((r) => ({ ...r }));
    const rowsToAdd = input.rows.map(input.makeRecord);
    if (input.guardRecords && !input.guardRecords([...backup, ...rowsToAdd])) {
        return { ok: false, code: exports.ErrorCode.STORAGE_LIMIT, actualAdded: 0 };
    }
    try {
        input.saveRecords([...backup, ...rowsToAdd]);
        const after = input.readRecords();
        const actualAdded = after.length - backup.length;
        if (actualAdded !== input.expectedAdded)
            throw new Error('added mismatch');
        return { ok: true, actualAdded };
    }
    catch {
        try {
            input.saveRecords(backup);
        }
        catch {
            return { ok: false, code: exports.ErrorCode.ROLLBACK_FAILED, actualAdded: 0 };
        }
        return { ok: false, code: exports.ErrorCode.WRITE_FAILED, actualAdded: 0 };
    }
}

  });
  define("services/alipay-import.service", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALIPAY_PROFILES = void 0;
exports.locateAlipayHeader = locateAlipayHeader;
exports.normalizeAlipayDate = normalizeAlipayDate;
exports.buildAlipayPreviewFromRows = buildAlipayPreviewFromRows;
exports.buildAlipayPreview = buildAlipayPreview;
const wechat_import_service_1 = require("./wechat-import.service");
exports.ALIPAY_PROFILES = [
    {
        id: 'alipay-classic',
        label: '支付宝账单（标准版）',
        headerHints: ['交易号', '交易创建时间', '交易对方', '金额(元)', '收/支', '交易状态'],
        fields: {
            time: ['交易创建时间', '付款时间', '交易时间'],
            type: ['类型', '交易分类'],
            party: ['交易对方'],
            product: ['商品名称', '商品说明'],
            direction: ['收/支'],
            amount: ['金额(元)', '金额'],
            status: ['交易状态', '当前状态'],
            txnId: ['交易号', '交易订单号', '交易单号'],
            refund: ['成功退款(元)', '成功退款'],
        },
    },
    {
        id: 'alipay-compact',
        label: '支付宝账单（精简版）',
        headerHints: ['交易时间', '交易分类', '交易对方', '商品说明', '金额', '交易订单号'],
        fields: {
            time: ['交易时间', '交易创建时间'],
            type: ['交易分类', '类型'],
            party: ['交易对方'],
            product: ['商品说明', '商品名称'],
            direction: ['收/支'],
            amount: ['金额(元)', '金额'],
            status: ['交易状态', '当前状态'],
            txnId: ['交易订单号', '交易号', '交易单号'],
            refund: ['成功退款(元)', '成功退款'],
        },
    },
];
const HEADER_MATCH_MIN = 3;
function normalizeToken(raw) {
    return (0, wechat_import_service_1.normalizeHeader)(raw).replace(/[(（]元[)）]/g, '');
}
function indexOfAny(header, candidates) {
    const normalized = header.map(normalizeToken);
    for (const candidate of candidates) {
        const idx = normalized.indexOf(normalizeToken(candidate));
        if (idx >= 0)
            return idx;
    }
    return -1;
}
function matchProfile(header) {
    const tokens = new Set(header.map(normalizeToken));
    let best = null;
    for (const profile of exports.ALIPAY_PROFILES) {
        const hits = profile.headerHints.filter((hint) => tokens.has(normalizeToken(hint))).length;
        if (hits >= HEADER_MATCH_MIN && (!best || hits > best.hits)) {
            best = { profile, hits };
        }
    }
    return best ? best.profile : null;
}
function locateAlipayHeader(rows) {
    for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        if (row.error)
            continue;
        const line = row.fields.join(',');
        if (line.includes(':') || line.includes('：'))
            continue;
        const profile = matchProfile(row.fields);
        if (profile)
            return { index: i, profile };
    }
    return null;
}
function normalizeAlipayDate(raw) {
    const text = raw.trim();
    const match = /^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})/.exec(text);
    if (!match)
        return null;
    const year = match[1];
    const month = match[2].padStart(2, '0');
    const day = match[3].padStart(2, '0');
    const dayNum = Number(day);
    const monthNum = Number(month);
    if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31)
        return null;
    return `${year}-${month}-${day}`;
}
function emptyPreview(code, fromPaste) {
    return {
        ok: false,
        code,
        rows: [],
        added: 0,
        skippedByTxnId: 0,
        skippedByCount: 0,
        neutral: 0,
        refundFull: 0,
        errorRows: 0,
        declared: {},
        selfChecked: false,
        differences: [],
        fromPaste,
    };
}
function isClosedStatus(status) {
    return /关闭|取消|等待付款|未付款|失败/.test(status);
}
function isSuccessStatus(status) {
    return /成功|已收款|已到账|已完成|已存入/.test(status);
}
function buildAlipayPreviewFromRows(rows, input) {
    const fromPaste = input.fromPaste === true;
    try {
        const located = locateAlipayHeader(rows);
        if (!located)
            return emptyPreview(wechat_import_service_1.ErrorCode.HEADER_UNRECOGNIZED, fromPaste);
        const header = rows[located.index].fields;
        const fields = located.profile.fields;
        const indexes = {
            time: indexOfAny(header, fields.time),
            type: indexOfAny(header, fields.type),
            party: indexOfAny(header, fields.party),
            product: indexOfAny(header, fields.product),
            direction: indexOfAny(header, fields.direction),
            amount: indexOfAny(header, fields.amount),
            status: indexOfAny(header, fields.status),
            txnId: indexOfAny(header, fields.txnId),
            refund: indexOfAny(header, fields.refund),
        };
        if (indexes.time < 0 || indexes.amount < 0 || indexes.status < 0) {
            return emptyPreview(wechat_import_service_1.ErrorCode.HEADER_UNRECOGNIZED, fromPaste);
        }
        const candidates = [];
        const dates = [];
        let neutral = 0;
        let refundFull = 0;
        let errorRows = 0;
        for (let i = located.index + 1; i < rows.length; i += 1) {
            const row = rows[i];
            if (row.error) {
                errorRows += 1;
                continue;
            }
            if (row.fields.every((field) => field.trim() === ''))
                continue;
            if (row.fields.length !== header.length) {
                errorRows += 1;
                continue;
            }
            const get = (index) => (index >= 0 ? (row.fields[index] ?? '').trim() : '');
            const date = normalizeAlipayDate(get(indexes.time));
            if (!date) {
                errorRows += 1;
                continue;
            }
            const original = (0, wechat_import_service_1.parseAmountToCents)(get(indexes.amount));
            if (original === null) {
                errorRows += 1;
                continue;
            }
            const directionRaw = get(indexes.direction);
            const direction = directionRaw === '收入' ? 'income' : directionRaw === '支出' ? 'expense' : 'neutral';
            const status = get(indexes.status);
            if (isClosedStatus(status)) {
                neutral += 1;
                continue;
            }
            if (status.includes('退款成功')) {
                refundFull += 1;
                continue;
            }
            if (direction === 'neutral') {
                neutral += 1;
                continue;
            }
            if (!isSuccessStatus(status)) {
                errorRows += 1;
                continue;
            }
            let writeAmount = original;
            const refundRaw = get(indexes.refund);
            if (refundRaw && refundRaw !== '0' && refundRaw !== '0.00') {
                const refundCents = (0, wechat_import_service_1.parseAmountToCents)(refundRaw);
                if (refundCents !== null && refundCents > 0) {
                    writeAmount = original - refundCents;
                    if (writeAmount <= 0) {
                        refundFull += 1;
                        continue;
                    }
                }
            }
            const rawTxnId = get(indexes.txnId);
            const txnId = rawTxnId && rawTxnId !== '/' && !(0, wechat_import_service_1.isLossyNumericTxnId)(rawTxnId) ? rawTxnId : undefined;
            const party = get(indexes.party);
            const product = get(indexes.product);
            const merchant = (0, wechat_import_service_1.normalizeMerchant)(party && party !== '/' ? party : product);
            dates.push(date);
            candidates.push({
                ...(txnId ? { txnId } : {}),
                date,
                amountCentsOriginal: original,
                amountInCents: writeAmount,
                merchant,
                categoryId: (0, wechat_import_service_1.classify)(get(indexes.type), product, merchant, direction),
                direction,
                rawIndex: row.index,
            });
        }
        const deduped = (0, wechat_import_service_1.dedupe)({
            candidates,
            existingTxnIds: input.existingTxnIds,
            existingBuckets: input.existingBuckets,
        });
        const range = dates.length > 0 ? `${dates[0]} → ${dates[dates.length - 1]}` : undefined;
        return {
            ok: true,
            rows: deduped.accepted,
            added: deduped.accepted.length,
            skippedByTxnId: deduped.skippedByTxnId,
            skippedByCount: deduped.skippedByCount,
            neutral,
            refundFull,
            errorRows,
            declared: {},
            ...(range ? { monthRange: range } : {}),
            selfChecked: true,
            differences: [],
            fromPaste,
        };
    }
    catch {
        return emptyPreview(wechat_import_service_1.ErrorCode.PARSE_ABORTED, fromPaste);
    }
}
function buildAlipayPreview(input) {
    return buildAlipayPreviewFromRows((0, wechat_import_service_1.splitCsvLine)(input.text), input);
}

  });
  define("services/xlsx-parser", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseXlsxSheets = parseXlsxSheets;
exports.parseXlsx = parseXlsx;
const utf8_1 = require("../utils/utf8");
const xml_lite_1 = require("../utils/xml-lite");
const zip_reader_1 = require("../utils/zip-reader");
const excel_format_1 = require("../utils/excel-format");
function attr(tag, name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*"([^"]*)"`).exec(tag);
    if (match)
        return (0, xml_lite_1.decodeXmlEntities)(match[1] ?? '');
    const single = new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*'([^']*)'`).exec(tag);
    return single ? (0, xml_lite_1.decodeXmlEntities)(single[1] ?? '') : null;
}
function findEntry(entries, name) {
    for (const entry of entries) {
        if (entry.name === name)
            return entry;
    }
    return null;
}
function entryText(entries, name) {
    const entry = findEntry(entries, name);
    return entry ? (0, utf8_1.decodeUtf8)(entry.data) : null;
}
function parseSharedStrings(xml) {
    if (!xml)
        return [];
    const strings = [];
    const re = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
    let match;
    while ((match = re.exec(xml)) !== null) {
        const body = (match[1] ?? '').replace(/<rPh\b[^>]*>[\s\S]*?<\/rPh>/g, '');
        strings.push((0, xml_lite_1.collectXmlTexts)(body));
    }
    return strings;
}
function parseStyles(xml) {
    if (!xml)
        return [{ numFmtId: 0, isDate: false, isCurrency: false }];
    const customFormats = new Map();
    const numFmtRe = /<numFmt\b[^>]*>/g;
    let match;
    while ((match = numFmtRe.exec(xml)) !== null) {
        const tag = match[0];
        const idText = attr(tag, 'numFmtId');
        const code = attr(tag, 'formatCode');
        if (idText !== null && code !== null)
            customFormats.set(Number(idText), code);
    }
    const styles = [];
    const blockMatch = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml);
    if (!blockMatch)
        return [{ numFmtId: 0, isDate: false, isCurrency: false }];
    const xfRe = /<xf\b[^>]*>/g;
    const block = blockMatch[1] ?? '';
    while ((match = xfRe.exec(block)) !== null) {
        const idText = attr(match[0], 'numFmtId');
        const numFmtId = idText === null ? 0 : Number(idText);
        const code = customFormats.get(numFmtId) ?? '';
        styles.push({
            numFmtId,
            isDate: excel_format_1.BUILTIN_DATE_FORMATS.has(numFmtId) || (code !== '' && (0, excel_format_1.isDateFormatCode)(code)),
            isCurrency: (0, excel_format_1.isCurrencyFormatCode)(code),
        });
    }
    return styles.length > 0 ? styles : [{ numFmtId: 0, isDate: false, isCurrency: false }];
}
function columnIndexFromRef(ref) {
    let value = 0;
    let letters = 0;
    for (let i = 0; i < ref.length; i += 1) {
        const code = ref.charCodeAt(i);
        if (code >= 65 && code <= 90) {
            value = value * 26 + (code - 64);
            letters += 1;
        }
        else if (code >= 97 && code <= 122) {
            value = value * 26 + (code - 96);
            letters += 1;
        }
        else {
            break;
        }
    }
    return letters > 0 ? value - 1 : -1;
}
const MAX_ROWS = 20000;
const MAX_COLUMNS = 256;
function parseWorksheet(xml, sharedStrings, styles, date1904) {
    const rows = [];
    let maxCol = 0;
    const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    let rowMatch;
    while ((rowMatch = rowRe.exec(xml)) !== null) {
        if (rows.length >= MAX_ROWS)
            throw new Error('XLSX_TOO_LARGE');
        const rowBody = rowMatch[1] ?? '';
        const cells = [];
        let fallbackCol = 0;
        const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
        let cellMatch;
        while ((cellMatch = cellRe.exec(rowBody)) !== null) {
            const tag = `<c${cellMatch[1] ?? ''}>`;
            const body = cellMatch[2] ?? '';
            const ref = attr(tag, 'r');
            let col = ref ? columnIndexFromRef(ref) : -1;
            if (col < 0) {
                col = fallbackCol;
            }
            if (col >= MAX_COLUMNS)
                throw new Error('XLSX_TOO_LARGE');
            fallbackCol = col + 1;
            const type = attr(tag, 't') ?? '';
            const styleIndex = Number(attr(tag, 's') ?? '0');
            const style = styles[styleIndex] ?? { numFmtId: 0, isDate: false, isCurrency: false };
            let value = '';
            if (type === 's') {
                const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body);
                const idx = vMatch ? Number((0, xml_lite_1.decodeXmlEntities)((vMatch[1] ?? '').trim())) : -1;
                value = idx >= 0 ? (sharedStrings[idx] ?? '') : '';
            }
            else if (type === 'inlineStr') {
                const isMatch = /<is\b[^>]*>([\s\S]*?)<\/is>/.exec(body);
                value = isMatch
                    ? (0, xml_lite_1.collectXmlTexts)((isMatch[1] ?? '').replace(/<rPh\b[^>]*>[\s\S]*?<\/rPh>/g, ''))
                    : '';
            }
            else if (type === 'str') {
                const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body);
                value = vMatch ? (0, xml_lite_1.decodeXmlEntities)(vMatch[1] ?? '') : '';
            }
            else if (type === 'b') {
                const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body);
                value = vMatch ? ((vMatch[1] ?? '').trim() === '1' ? 'TRUE' : 'FALSE') : '';
            }
            else if (type === 'e') {
                value = '';
            }
            else {
                const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body);
                if (vMatch) {
                    const raw = (0, xml_lite_1.decodeXmlEntities)(vMatch[1] ?? '');
                    if (style.isDate) {
                        const serial = Number(raw.trim());
                        value =
                            (0, excel_format_1.excelSerialToDate)(serial, date1904) ?? (0, excel_format_1.formatNumericValue)(raw, style.isCurrency);
                    }
                    else {
                        value = (0, excel_format_1.formatNumericValue)(raw, style.isCurrency);
                    }
                }
            }
            cells[col] = value;
            if (col + 1 > maxCol)
                maxCol = col + 1;
        }
        rows.push(cells);
    }
    const width = Math.max(maxCol, 1);
    return rows.map((cells) => {
        const out = new Array(width).fill('');
        for (let i = 0; i < cells.length; i += 1) {
            out[i] = cells[i] ?? '';
        }
        return out;
    });
}
function parseXlsxSheets(bytes) {
    const entries = (0, zip_reader_1.unzip)(bytes);
    const workbookXml = entryText(entries, 'xl/workbook.xml');
    if (!workbookXml)
        throw new Error('XLSX_NO_WORKBOOK');
    const relsXml = entryText(entries, 'xl/_rels/workbook.xml.rels') ?? '';
    const relMap = new Map();
    const relRe = /<Relationship\b[^>]*>/g;
    let relMatch;
    while ((relMatch = relRe.exec(relsXml)) !== null) {
        const id = attr(relMatch[0], 'Id');
        const target = attr(relMatch[0], 'Target');
        if (id && target)
            relMap.set(id, target);
    }
    const sheets = [];
    const sheetRe = /<sheet\b[^>]*>/g;
    let sheetMatch;
    while ((sheetMatch = sheetRe.exec(workbookXml)) !== null) {
        const tag = sheetMatch[0];
        const name = attr(tag, 'name') ?? 'Sheet';
        const rid = attr(tag, 'r:id') ?? attr(tag, 'id') ?? '';
        const state = attr(tag, 'state') ?? '';
        let target = relMap.get(rid) ?? '';
        if (target.startsWith('/')) {
            target = target.replace(/^\/+/, '');
        }
        else if (target && !target.startsWith('xl/')) {
            target = `xl/${target.replace(/^\.\//, '')}`;
        }
        sheets.push({ name, target, visible: state !== 'hidden' && state !== 'veryHidden' });
    }
    const visibleSheets = sheets.filter((sheet) => sheet.visible && sheet.target);
    const candidates = visibleSheets.length > 0 ? visibleSheets : sheets.filter((sheet) => sheet.target).slice(0, 1);
    const selectedSheets = candidates.length > 0
        ? candidates
        : [{ name: 'Sheet1', target: 'xl/worksheets/sheet1.xml', visible: true }];
    const sharedStrings = parseSharedStrings(entryText(entries, 'xl/sharedStrings.xml'));
    const styles = parseStyles(entryText(entries, 'xl/styles.xml'));
    const date1904 = /<workbookPr\b[^>]*date1904\s*=\s*"1"/.test(workbookXml);
    const workbooks = [];
    for (const selected of selectedSheets) {
        const sheetXml = entryText(entries, selected.target);
        if (!sheetXml)
            continue;
        const rows = parseWorksheet(sheetXml, sharedStrings, styles, date1904);
        workbooks.push({ sheetName: selected.name, rows });
    }
    if (workbooks.length === 0)
        throw new Error('XLSX_NO_SHEET');
    return workbooks;
}
function parseXlsx(bytes) {
    return parseXlsxSheets(bytes)[0];
}

  });
  define("services/xls-parser", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseXls = parseXls;
const excel_format_1 = require("../utils/excel-format");
const utf8_1 = require("../utils/utf8");
const xml_lite_1 = require("../utils/xml-lite");
const OLE_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const OLE_END = 0xfffffffe;
function u16(data, offset) {
    return (data[offset] ?? 0) | ((data[offset + 1] ?? 0) << 8);
}
function u32(data, offset) {
    return (((data[offset] ?? 0) |
        ((data[offset + 1] ?? 0) << 8) |
        ((data[offset + 2] ?? 0) << 16) |
        ((data[offset + 3] ?? 0) << 24)) >>>
        0);
}
function concatChunks(chunks) {
    let total = 0;
    for (const chunk of chunks)
        total += chunk.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        out.set(chunk, offset);
        offset += chunk.length;
    }
    return out;
}
function readOleWorkbookStream(bytes) {
    if (bytes.length < 512)
        throw new Error('XLS_TOO_SHORT');
    for (let i = 0; i < OLE_SIGNATURE.length; i += 1) {
        if (bytes[i] !== OLE_SIGNATURE[i])
            throw new Error('XLS_NOT_OLE');
    }
    const sectorSize = 1 << u16(bytes, 30);
    const miniSectorSize = 1 << u16(bytes, 32);
    if (sectorSize < 512 || sectorSize > 65536 || miniSectorSize < 16 || miniSectorSize > 4096) {
        throw new Error('XLS_BAD_SECTOR');
    }
    const numFatSectors = u32(bytes, 44);
    const firstDirSector = u32(bytes, 48);
    const miniCutoff = u32(bytes, 56) || 4096;
    const firstMiniFatSector = u32(bytes, 60);
    const numMiniFatSectors = u32(bytes, 64);
    const firstDifatSector = u32(bytes, 68);
    const numDifatSectors = u32(bytes, 72);
    if (numFatSectors > 2048 || numDifatSectors > 1024)
        throw new Error('XLS_BAD_FAT');
    const fatSectorIds = [];
    for (let i = 0; i < 109 && fatSectorIds.length < numFatSectors; i += 1) {
        fatSectorIds.push(u32(bytes, 76 + i * 4));
    }
    let difatSector = firstDifatSector;
    let difatGuard = 0;
    while (difatSector < 0xfffffffa && fatSectorIds.length < numFatSectors) {
        if (difatGuard > 1024)
            throw new Error('XLS_DIFAT_LOOP');
        difatGuard += 1;
        const offset = (difatSector + 1) * sectorSize;
        if (offset + sectorSize > bytes.length)
            throw new Error('XLS_BAD_DIFAT');
        const entriesPerSector = sectorSize / 4 - 1;
        for (let i = 0; i < entriesPerSector && fatSectorIds.length < numFatSectors; i += 1) {
            fatSectorIds.push(u32(bytes, offset + i * 4));
        }
        difatSector = u32(bytes, offset + entriesPerSector * 4);
    }
    if (fatSectorIds.length < numFatSectors)
        throw new Error('XLS_BAD_FAT');
    const fat = [];
    for (let i = 0; i < numFatSectors; i += 1) {
        const sectorId = fatSectorIds[i] ?? 0;
        const offset = (sectorId + 1) * sectorSize;
        if (offset + sectorSize > bytes.length)
            throw new Error('XLS_BAD_FAT');
        for (let j = 0; j < sectorSize / 4; j += 1) {
            fat.push(u32(bytes, offset + j * 4));
        }
    }
    const readFatChain = (start, maxBytes) => {
        const chunks = [];
        let sector = start;
        let total = 0;
        const seen = new Set();
        while (sector < 0xfffffffa) {
            if (seen.has(sector))
                throw new Error('XLS_FAT_LOOP');
            seen.add(sector);
            const offset = (sector + 1) * sectorSize;
            if (sector < 0 || offset + sectorSize > bytes.length)
                throw new Error('XLS_BAD_SECTOR');
            chunks.push(bytes.subarray(offset, offset + sectorSize));
            total += sectorSize;
            if (maxBytes !== undefined && total >= maxBytes)
                break;
            sector = fat[sector] ?? OLE_END;
        }
        const joined = concatChunks(chunks);
        return maxBytes !== undefined ? joined.subarray(0, Math.min(maxBytes, joined.length)) : joined;
    };
    const dirStream = readFatChain(firstDirSector);
    const entries = [];
    for (let offset = 0; offset + 128 <= dirStream.length; offset += 128) {
        const nameLen = u16(dirStream, offset + 64);
        const type = dirStream[offset + 66] ?? 0;
        const startSector = u32(dirStream, offset + 116);
        const size = u32(dirStream, offset + 120);
        let name = '';
        const chars = Math.min(32, Math.floor(nameLen / 2));
        for (let i = 0; i < chars; i += 1) {
            const code = u16(dirStream, offset + i * 2);
            if (code === 0)
                break;
            name += String.fromCharCode(code);
        }
        entries.push({ name, type, startSector, size });
        if (type === 0)
            break;
    }
    const workbookEntry = entries.find((entry) => entry.type === 2 && entry.name.toLowerCase() === 'workbook') ??
        entries.find((entry) => entry.type === 2 && entry.name.toLowerCase() === 'book');
    if (!workbookEntry)
        throw new Error('XLS_NO_WORKBOOK');
    if (workbookEntry.size >= miniCutoff) {
        return readFatChain(workbookEntry.startSector, workbookEntry.size).slice();
    }
    const root = entries.find((entry) => entry.type === 5);
    if (!root)
        throw new Error('XLS_NO_ROOT');
    const miniStream = readFatChain(root.startSector, root.size);
    const miniFatChunks = [];
    for (let i = 0; i < numMiniFatSectors; i += 1) {
        const sectorId = firstMiniFatSector + i;
        const offset = (sectorId + 1) * sectorSize;
        if (offset + sectorSize > bytes.length)
            throw new Error('XLS_BAD_MINIFAT');
        miniFatChunks.push(bytes.subarray(offset, offset + sectorSize));
    }
    const miniFatBytes = concatChunks(miniFatChunks);
    const miniFat = [];
    for (let offset = 0; offset + 4 <= miniFatBytes.length; offset += 4) {
        miniFat.push(u32(miniFatBytes, offset));
    }
    const outChunks = [];
    let miniSector = workbookEntry.startSector;
    let total = 0;
    const seen = new Set();
    while (miniSector < 0xfffffffa && total < workbookEntry.size) {
        if (seen.has(miniSector))
            throw new Error('XLS_MINIFAT_LOOP');
        seen.add(miniSector);
        const offset = miniSector * miniSectorSize;
        if (offset + miniSectorSize > miniStream.length)
            throw new Error('XLS_BAD_MINISECTOR');
        outChunks.push(miniStream.subarray(offset, offset + miniSectorSize));
        total += miniSectorSize;
        miniSector = miniFat[miniSector] ?? OLE_END;
    }
    return concatChunks(outChunks).subarray(0, workbookEntry.size);
}
function readBiffRecords(stream, start) {
    const records = [];
    let pos = start;
    while (pos + 4 <= stream.length) {
        const id = u16(stream, pos);
        const len = u16(stream, pos + 2);
        const dataStart = pos + 4;
        const dataEnd = dataStart + len;
        if (dataEnd > stream.length)
            throw new Error('XLS_TRUNCATED_RECORD');
        records.push({ id, data: stream.subarray(dataStart, dataEnd) });
        pos = dataEnd;
        if (id === 0x000a)
            break;
    }
    return records;
}
function decodeBiffUnicodeString(data, offset) {
    if (offset + 3 > data.length)
        return { text: '', next: data.length };
    const cch = u16(data, offset);
    const flags = data[offset + 2] ?? 0;
    let pos = offset + 3;
    const highByte = (flags & 0x01) !== 0;
    const hasExt = (flags & 0x04) !== 0;
    const hasRich = (flags & 0x08) !== 0;
    let runCount = 0;
    if (hasRich) {
        runCount = u16(data, pos);
        pos += 2;
    }
    let extSize = 0;
    if (hasExt) {
        extSize = u32(data, pos);
        pos += 4;
    }
    let text = '';
    for (let i = 0; i < cch; i += 1) {
        if (highByte) {
            if (pos + 1 >= data.length)
                break;
            text += String.fromCharCode(u16(data, pos));
            pos += 2;
        }
        else {
            if (pos >= data.length)
                break;
            text += String.fromCharCode(data[pos] ?? 0);
            pos += 1;
        }
    }
    pos += runCount * 4 + extSize;
    return { text, next: Math.min(pos, data.length) };
}
class SstReader {
    constructor(chunks) {
        this.chunkIndex = 0;
        this.pos = 0;
        this.chunks = chunks;
    }
    ensureChunk() {
        while (this.chunkIndex < this.chunks.length) {
            const chunk = this.chunks[this.chunkIndex];
            if (chunk && this.pos < chunk.length)
                return true;
            this.chunkIndex += 1;
            this.pos = 0;
        }
        return false;
    }
    readRawByte() {
        if (!this.ensureChunk())
            throw new Error('XLS_SST_EOF');
        const chunk = this.chunks[this.chunkIndex];
        const value = chunk[this.pos] ?? 0;
        this.pos += 1;
        return value;
    }
    readRawU16() {
        return this.readRawByte() | (this.readRawByte() << 8);
    }
    readRawU32() {
        return ((this.readRawByte() |
            (this.readRawByte() << 8) |
            (this.readRawByte() << 16) |
            (this.readRawByte() << 24)) >>>
            0);
    }
    skipRaw(count) {
        let remaining = Math.max(0, count);
        while (remaining > 0) {
            if (!this.ensureChunk())
                return;
            const chunk = this.chunks[this.chunkIndex];
            const step = Math.min(remaining, chunk.length - this.pos);
            this.pos += step;
            remaining -= step;
        }
    }
    readString() {
        const cch = this.readRawU16();
        const flags = this.readRawByte();
        let highByte = (flags & 0x01) !== 0;
        const hasExt = (flags & 0x04) !== 0;
        const hasRich = (flags & 0x08) !== 0;
        let runCount = 0;
        if (hasRich)
            runCount = this.readRawU16();
        let extSize = 0;
        if (hasExt)
            extSize = this.readRawU32();
        let text = '';
        let remaining = cch;
        while (remaining > 0) {
            if (!this.ensureChunk())
                break;
            const chunk = this.chunks[this.chunkIndex];
            const bytesPerChar = highByte ? 2 : 1;
            if (this.pos >= chunk.length)
                continue;
            if (this.pos + bytesPerChar > chunk.length) {
                this.chunkIndex += 1;
                this.pos = 0;
                if (this.chunkIndex >= this.chunks.length)
                    break;
                const option = this.readRawByte();
                highByte = (option & 0x01) !== 0;
                continue;
            }
            if (highByte) {
                const code = (chunk[this.pos] ?? 0) | ((chunk[this.pos + 1] ?? 0) << 8);
                text += String.fromCharCode(code);
                this.pos += 2;
            }
            else {
                text += String.fromCharCode(chunk[this.pos] ?? 0);
                this.pos += 1;
            }
            remaining -= 1;
            if (remaining > 0 && this.pos >= chunk.length) {
                this.chunkIndex += 1;
                this.pos = 0;
                if (this.chunkIndex < this.chunks.length) {
                    const option = this.readRawByte();
                    highByte = (option & 0x01) !== 0;
                }
            }
        }
        this.skipRaw(runCount * 4);
        this.skipRaw(extSize);
        return text;
    }
}
function parseSst(chunks) {
    if (chunks.length === 0)
        return [];
    const first = chunks[0];
    if (first.length < 8)
        return [];
    const uniqueCount = u32(first, 4);
    if (uniqueCount > 200000)
        throw new Error('XLS_SST_TOO_LARGE');
    const reader = new SstReader(chunks.map((chunk, index) => (index === 0 ? chunk.subarray(8) : chunk)));
    const strings = [];
    for (let i = 0; i < uniqueCount; i += 1) {
        strings.push(reader.readString());
    }
    return strings;
}
function decodeRk(rk) {
    let value;
    if ((rk & 0x02) !== 0) {
        value = rk >>> 2;
        if ((value & 0x20000000) !== 0)
            value -= 0x40000000;
    }
    else {
        const bytes = new Uint8Array(8);
        const high = rk & 0xfffffffc;
        bytes[0] = (high >>> 24) & 0xff;
        bytes[1] = (high >>> 16) & 0xff;
        bytes[2] = (high >>> 8) & 0xff;
        bytes[3] = high & 0xff;
        value = new DataView(bytes.buffer).getFloat64(0, false);
    }
    return (rk & 0x01) !== 0 ? value / 100 : value;
}
const MAX_ROWS = 20000;
const MAX_COLUMNS = 256;
function parseSpreadsheetMl(xml) {
    const sheetMatch = /<Worksheet\b[^>]*>([\s\S]*?)<\/Worksheet>/.exec(xml);
    const target = sheetMatch ? (sheetMatch[1] ?? '') : xml;
    const rows = [];
    let maxCol = 0;
    const rowRe = /<Row\b[^>]*>([\s\S]*?)<\/Row>/g;
    let rowMatch;
    while ((rowMatch = rowRe.exec(target)) !== null) {
        if (rows.length >= MAX_ROWS)
            throw new Error('XLS_TOO_LARGE');
        const rowBody = rowMatch[1] ?? '';
        const cells = [];
        let nextCol = 0;
        const cellRe = /<Cell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/Cell>)/g;
        let cellMatch;
        while ((cellMatch = cellRe.exec(rowBody)) !== null) {
            const attrs = `<Cell${cellMatch[1] ?? ''}>`;
            const indexAttr = /ss:Index\s*=\s*"(\d+)"/.exec(attrs);
            if (indexAttr)
                nextCol = Math.max(0, Number(indexAttr[1]) - 1);
            if (nextCol >= MAX_COLUMNS)
                throw new Error('XLS_TOO_LARGE');
            const body = cellMatch[2] ?? '';
            const dataMatch = /<Data\b([^>]*)>([\s\S]*?)<\/Data>/.exec(body);
            let value = '';
            if (dataMatch) {
                const typeAttr = /ss:Type\s*=\s*"([^"]*)"/.exec(dataMatch[1] ?? '');
                const type = typeAttr ? typeAttr[1] : '';
                const raw = (0, xml_lite_1.decodeXmlEntities)((dataMatch[2] ?? '').replace(/<[^>]*>/g, ''));
                if (type === 'DateTime') {
                    value = raw.replace('T', ' ').replace(/\.\d+/, '').replace(/Z$/, '');
                }
                else if (type === 'Number') {
                    value = (0, excel_format_1.formatNumericValue)(raw, false);
                }
                else if (type === 'Boolean') {
                    value = raw === '1' ? 'TRUE' : 'FALSE';
                }
                else {
                    value = raw;
                }
            }
            cells[nextCol] = value;
            if (nextCol + 1 > maxCol)
                maxCol = nextCol + 1;
            nextCol += 1;
        }
        rows.push(cells);
    }
    const width = Math.max(maxCol, 1);
    return {
        sheetName: 'Sheet1',
        rows: rows.map((cells) => {
            const out = new Array(width).fill('');
            for (let i = 0; i < cells.length; i += 1)
                out[i] = cells[i] ?? '';
            return out;
        }),
    };
}
function parseBiff8(stream) {
    const globalRecords = readBiffRecords(stream, 0);
    if (globalRecords.length === 0 || globalRecords[0]?.id !== 0x0809) {
        throw new Error('XLS_NO_BOF');
    }
    const sheets = [];
    const formats = new Map();
    const xfFormats = [];
    let date1904 = false;
    let sst = [];
    for (let i = 0; i < globalRecords.length; i += 1) {
        const rec = globalRecords[i];
        if (rec.id === 0x0085 && rec.data.length >= 8) {
            const offset = u32(rec.data, 0);
            const visibility = (rec.data[4] ?? 0) & 0x03;
            const type = rec.data[5] ?? 0;
            const nameLen = rec.data[6] ?? 0;
            const flags = rec.data[7] ?? 0;
            let name = '';
            let pos = 8;
            const high = (flags & 0x01) !== 0;
            for (let c = 0; c < nameLen; c += 1) {
                if (high) {
                    name += String.fromCharCode(u16(rec.data, pos));
                    pos += 2;
                }
                else {
                    name += String.fromCharCode(rec.data[pos] ?? 0);
                    pos += 1;
                }
            }
            sheets.push({ name, offset, visible: visibility === 0, type });
        }
        else if (rec.id === 0x041e && rec.data.length >= 5) {
            const id = u16(rec.data, 0);
            const parsed = decodeBiffUnicodeString(rec.data, 2);
            formats.set(id, parsed.text);
        }
        else if (rec.id === 0x00e0 && rec.data.length >= 4) {
            xfFormats.push(u16(rec.data, 2));
        }
        else if (rec.id === 0x0022 && rec.data.length >= 2) {
            date1904 = u16(rec.data, 0) === 1;
        }
        else if (rec.id === 0x00fc) {
            const chunks = [rec.data];
            while (i + 1 < globalRecords.length && globalRecords[i + 1]?.id === 0x003c) {
                i += 1;
                const next = globalRecords[i];
                chunks.push(next.data);
            }
            sst = parseSst(chunks);
        }
    }
    const selected = sheets.find((sheet) => sheet.type === 0 && sheet.visible) ??
        sheets.find((sheet) => sheet.type === 0);
    if (!selected || selected.offset <= 0 || selected.offset >= stream.length) {
        throw new Error('XLS_NO_SHEET');
    }
    const isDateStyle = (xf) => {
        const fmtId = xfFormats[xf] ?? 0;
        const code = formats.get(fmtId) ?? '';
        return {
            isDate: excel_format_1.BUILTIN_DATE_FORMATS.has(fmtId) || (code !== '' && (0, excel_format_1.isDateFormatCode)(code)),
            isCurrency: code !== '' && (0, excel_format_1.isCurrencyFormatCode)(code),
        };
    };
    const cells = [];
    const setNumeric = (row, col, xf, value) => {
        const style = isDateStyle(xf);
        let text;
        if (style.isDate) {
            text =
                (0, excel_format_1.excelSerialToDate)(value, date1904) ?? (0, excel_format_1.formatNumericValue)(String(value), style.isCurrency);
        }
        else {
            text = (0, excel_format_1.formatExcelNumberCell)(value, false, style.isCurrency, date1904);
        }
        cells.push({ row, col, value: text });
    };
    const sheetRecords = readBiffRecords(stream, selected.offset);
    let pendingFormula = null;
    for (const rec of sheetRecords) {
        const data = rec.data;
        switch (rec.id) {
            case 0x00fd: {
                if (data.length < 10)
                    break;
                const row = u16(data, 0);
                const col = u16(data, 2);
                const index = u32(data, 6);
                cells.push({ row, col, value: sst[index] ?? '' });
                break;
            }
            case 0x0204: {
                if (data.length < 8)
                    break;
                const row = u16(data, 0);
                const col = u16(data, 2);
                const parsed = decodeBiffUnicodeString(data, 6);
                cells.push({ row, col, value: parsed.text });
                break;
            }
            case 0x0203: {
                if (data.length < 14)
                    break;
                const row = u16(data, 0);
                const col = u16(data, 2);
                const xf = u16(data, 4);
                const value = new DataView(data.buffer, data.byteOffset + 6, 8).getFloat64(0, true);
                setNumeric(row, col, xf, value);
                break;
            }
            case 0x027e: {
                if (data.length < 10)
                    break;
                const row = u16(data, 0);
                const col = u16(data, 2);
                const xf = u16(data, 4);
                setNumeric(row, col, xf, decodeRk(u32(data, 6)));
                break;
            }
            case 0x00bd: {
                if (data.length < 12)
                    break;
                const row = u16(data, 0);
                const firstCol = u16(data, 2);
                const lastCol = u16(data, data.length - 2);
                let pos = 4;
                for (let col = firstCol; col <= lastCol && pos + 6 <= data.length - 2; col += 1) {
                    const xf = u16(data, pos);
                    const rk = u32(data, pos + 2);
                    setNumeric(row, col, xf, decodeRk(rk));
                    pos += 6;
                }
                break;
            }
            case 0x0006: {
                if (data.length < 14)
                    break;
                const row = u16(data, 0);
                const col = u16(data, 2);
                const xf = u16(data, 4);
                if (data[12] === 0xff && data[13] === 0xff) {
                    const type = data[6] ?? 0;
                    if (type === 0) {
                        pendingFormula = { row, col };
                    }
                    else if (type === 1) {
                        cells.push({ row, col, value: (data[8] ?? 0) !== 0 ? 'TRUE' : 'FALSE' });
                    }
                    else if (type === 3) {
                        cells.push({ row, col, value: '' });
                    }
                }
                else {
                    const value = new DataView(data.buffer, data.byteOffset + 6, 8).getFloat64(0, true);
                    setNumeric(row, col, xf, value);
                }
                break;
            }
            case 0x0207: {
                if (pendingFormula) {
                    const parsed = decodeBiffUnicodeString(data, 0);
                    cells.push({ row: pendingFormula.row, col: pendingFormula.col, value: parsed.text });
                    pendingFormula = null;
                }
                break;
            }
            case 0x0205: {
                if (data.length < 8)
                    break;
                const row = u16(data, 0);
                const col = u16(data, 2);
                const value = data[6] ?? 0;
                const isError = data[7] ?? 0;
                cells.push({ row, col, value: isError ? '' : value !== 0 ? 'TRUE' : 'FALSE' });
                break;
            }
            default:
                break;
        }
    }
    if (cells.length === 0)
        return { sheetName: selected.name, rows: [] };
    let maxRow = 0;
    let maxCol = 0;
    for (const cell of cells) {
        if (cell.row > MAX_ROWS - 1 || cell.col > MAX_COLUMNS - 1) {
            throw new Error('XLS_TOO_LARGE');
        }
        if (cell.row > maxRow)
            maxRow = cell.row;
        if (cell.col > maxCol)
            maxCol = cell.col;
    }
    const rows = [];
    for (let r = 0; r <= maxRow; r += 1) {
        rows.push(new Array(maxCol + 1).fill(''));
    }
    for (const cell of cells) {
        const row = rows[cell.row];
        if (row)
            row[cell.col] = cell.value;
    }
    return { sheetName: selected.name, rows };
}
function parseXls(bytes) {
    if (bytes.length === 0)
        throw new Error('XLS_EMPTY');
    let firstNonSpace = 0;
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf)
        firstNonSpace = 3;
    while (firstNonSpace < bytes.length &&
        (bytes[firstNonSpace] === 0x20 ||
            bytes[firstNonSpace] === 0x0a ||
            bytes[firstNonSpace] === 0x0d ||
            bytes[firstNonSpace] === 0x09)) {
        firstNonSpace += 1;
    }
    if (bytes[firstNonSpace] === 0x3c) {
        const xml = (0, utf8_1.decodeUtf8)(bytes.subarray(firstNonSpace));
        if (/<Workbook\b/i.test(xml) && /<Worksheet\b/i.test(xml)) {
            return parseSpreadsheetMl(xml);
        }
        throw new Error('XLS_UNSUPPORTED_XML');
    }
    const workbook = readOleWorkbookStream(bytes);
    return parseBiff8(workbook);
}

  });
  define("services/pdf-import.service", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseWechatPdf = parseWechatPdf;
const pdf_text_1 = require("../utils/pdf-text");
const wechat_import_service_1 = require("./wechat-import.service");
const KNOWN_HEADER_TOKENS = [
    '交易单号',
    '交易时间',
    '交易类型',
    '收/支',
    '交易方式',
    '金额(元)',
    '交易对方',
    '商户单号',
];
const REQUIRED_HEADER_TOKENS = [
    '交易单号',
    '交易时间',
    '交易类型',
    '收/支',
    '金额(元)',
    '交易对方',
];
const PDF_TITLE = '微信支付交易明细证明';
function groupLines(fragments) {
    const sorted = fragments
        .slice()
        .sort((a, b) => b.y - a.y || a.x - b.x || a.pageIndex - b.pageIndex);
    const lines = [];
    for (const fragment of sorted) {
        const last = lines[lines.length - 1];
        if (last && Math.abs(last.y - fragment.y) <= 3) {
            last.fragments.push(fragment);
        }
        else {
            lines.push({ y: fragment.y, fragments: [fragment] });
        }
    }
    for (const line of lines) {
        line.fragments.sort((a, b) => a.x - b.x);
    }
    return lines;
}
function normalizePdfHeaderToken(raw) {
    const normalized = (0, wechat_import_service_1.normalizeHeader)((0, pdf_text_1.normalizePdfText)(raw)).replace(/[／]/g, '/');
    if (normalized === '收/支/其他' || normalized === '收/支/其它' || normalized === '收/支') {
        return '收/支';
    }
    return KNOWN_HEADER_TOKENS.includes(normalized) ? normalized : null;
}
function buildLayout(line) {
    const columns = [];
    for (const fragment of line.fragments) {
        const raw = (0, pdf_text_1.normalizePdfText)(fragment.text).trim();
        if (!raw)
            continue;
        const token = normalizePdfHeaderToken(fragment.text);
        if (!token)
            return null;
        if (!columns.some((column) => column.token === token)) {
            columns.push({ token, x: fragment.x });
        }
    }
    if (columns.length < REQUIRED_HEADER_TOKENS.length)
        return null;
    if (REQUIRED_HEADER_TOKENS.some((required) => !columns.some((c) => c.token === required))) {
        return null;
    }
    columns.sort((a, b) => a.x - b.x);
    const tokens = columns.map((column) => column.token);
    const boundaries = [];
    for (let i = 0; i + 1 < columns.length; i += 1) {
        const left = columns[i];
        const right = columns[i + 1];
        if (!left || !right)
            continue;
        boundaries.push((left.x + right.x) / 2);
    }
    return { tokens, boundaries };
}
function isHeaderLine(line) {
    return buildLayout(line) !== null;
}
function isMalformedHeaderLine(line) {
    let known = 0;
    let unknown = 0;
    for (const fragment of line.fragments) {
        const raw = (0, pdf_text_1.normalizePdfText)(fragment.text).trim();
        if (!raw)
            continue;
        if (normalizePdfHeaderToken(fragment.text))
            known += 1;
        else
            unknown += 1;
    }
    return known >= 2 && unknown > 0;
}
function columnForX(x, boundaries) {
    for (let i = 0; i < boundaries.length; i += 1) {
        const boundary = boundaries[i];
        if (boundary !== undefined && x < boundary)
            return i;
    }
    return boundaries.length;
}
function joinTimeParts(parts) {
    let output = '';
    for (const rawPart of parts) {
        const part = rawPart.trim();
        if (!part)
            continue;
        if (!output) {
            output = part;
        }
        else if (/^\d{4}-\d{2}-\d{2}$/.test(output) && /^\d{1,2}:/.test(part)) {
            output = `${output} ${part}`;
        }
        else {
            output += part;
        }
    }
    return output.trim();
}
function lineText(line) {
    return line.fragments.map((fragment) => fragment.text).join('');
}
function isTableEndLine(text) {
    const trimmed = text.replace(/\s+/g, ' ').trim();
    if (!trimmed)
        return false;
    if (/\d{4}-\d{2}-\d{2}/.test(trimmed))
        return false;
    if (/[¥￥]?\d[\d,]*\.\d{2}/.test(trimmed))
        return false;
    if (/^说明/.test(trimmed) || /^注[:：]/.test(trimmed))
        return true;
    if (/^财付通支付科技有限公司$/.test(trimmed) || /^盖章$/.test(trimmed))
        return true;
    if (/^第\s*\d+\s*页/.test(trimmed))
        return true;
    return false;
}
function isNoiseLine(text) {
    const trimmed = text.trim();
    if (!trimmed)
        return true;
    return (trimmed.includes(PDF_TITLE) ||
        trimmed === '具体交易明细' ||
        trimmed.includes('币种:') ||
        trimmed.includes('币种：') ||
        trimmed.includes('交易明细对应时间段') ||
        trimmed.startsWith('编号:') ||
        trimmed.startsWith('编号：') ||
        trimmed.startsWith('兹证明') ||
        /^第\s*\d+\s*页/.test(trimmed));
}
function parseWechatPdf(bytes) {
    let pages;
    try {
        pages = (0, pdf_text_1.extractPdfPages)(bytes);
    }
    catch (error) {
        const code = error?.code;
        if (code === 'PDF_ENCRYPTED')
            return { ok: false, code: wechat_import_service_1.ErrorCode.PDF_ENCRYPTED };
        return { ok: false, code: wechat_import_service_1.ErrorCode.PDF_PARSE_FAILED };
    }
    const totalFragments = pages.reduce((sum, page) => sum + page.fragments.length, 0);
    if (totalFragments === 0)
        return { ok: false, code: wechat_import_service_1.ErrorCode.PDF_SCANNED };
    const fullText = pages
        .map((page) => page.fragments.map((fragment) => fragment.text).join(''))
        .join('');
    if (!fullText.includes(PDF_TITLE)) {
        return { ok: false, code: wechat_import_service_1.ErrorCode.PDF_HEADER_UNRECOGNIZED };
    }
    const prelude = [];
    let preludeRangeCaptured = false;
    const rows = [];
    let previousLayout = null;
    let active = null;
    const finalizeBlock = (block, layout) => {
        const timeIndex = layout.tokens.indexOf('交易时间');
        const values = block.columns.map((parts, index) => {
            if (index === timeIndex)
                return joinTimeParts(parts);
            return parts.join('').trim();
        });
        if (values.every((value) => value === ''))
            return;
        rows.push({ fields: values, index: rows.length });
    };
    for (const page of pages) {
        const lines = groupLines(page.fragments);
        let headerLineIndex = -1;
        let layout = null;
        for (let i = 0; i < lines.length; i += 1) {
            const line = lines[i];
            if (!line)
                continue;
            const candidate = buildLayout(line);
            if (candidate) {
                headerLineIndex = i;
                layout = candidate;
                break;
            }
            if (!previousLayout && isMalformedHeaderLine(line)) {
                return { ok: false, code: wechat_import_service_1.ErrorCode.PDF_HEADER_UNRECOGNIZED };
            }
        }
        if (!layout) {
            layout = previousLayout;
        }
        if (!layout)
            continue;
        previousLayout = layout;
        let ended = false;
        const startIndex = headerLineIndex >= 0 ? headerLineIndex + 1 : 0;
        if (page.pageIndex === 0 && !preludeRangeCaptured) {
            for (let i = 0; i < startIndex; i += 1) {
                const line = lines[i];
                if (!line)
                    continue;
                const matches = lineText(line).match(/\d{4}-\d{2}-\d{2}/g);
                if (matches && matches.length >= 2) {
                    prelude.push(`交易时间段：${matches[0]} 至 ${matches[1]}`);
                    preludeRangeCaptured = true;
                    break;
                }
            }
        }
        const timeIndex = layout.tokens.indexOf('交易时间');
        for (let i = startIndex; i < lines.length; i += 1) {
            const line = lines[i];
            if (!line)
                continue;
            const text = lineText(line);
            if (isHeaderLine(line))
                continue;
            if (isTableEndLine(text)) {
                ended = true;
                continue;
            }
            if (ended || isNoiseLine(text))
                continue;
            const cellParts = layout.tokens.map(() => []);
            for (const fragment of line.fragments) {
                const column = columnForX(fragment.x, layout.boundaries);
                const bucket = cellParts[column];
                if (bucket)
                    bucket.push(fragment.text);
            }
            const cells = cellParts.map((parts) => parts.join('').trim());
            const timeCell = cells[timeIndex] ?? '';
            if (/^\d{4}-\d{2}-\d{2}/.test(timeCell)) {
                if (active)
                    finalizeBlock(active, layout);
                active = { columns: layout.tokens.map(() => []) };
                for (let col = 0; col < cells.length; col += 1) {
                    const value = cells[col];
                    if (value)
                        active.columns[col]?.push(value);
                }
            }
            else if (active && cells.some((cell) => cell !== '')) {
                for (let col = 0; col < cells.length; col += 1) {
                    const value = cells[col];
                    if (value)
                        active.columns[col]?.push(value);
                }
            }
        }
    }
    if (active && previousLayout)
        finalizeBlock(active, previousLayout);
    if (rows.length === 0)
        return { ok: false, code: wechat_import_service_1.ErrorCode.PDF_NO_ROWS };
    const headers = previousLayout ? previousLayout.tokens.slice() : [];
    const table = {
        headers,
        rows,
        prelude,
        source: 'pdf',
    };
    return { ok: true, table };
}

  });
  define("services/bill-import.service", function (exports, require, module) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_STORAGE_BYTES = exports.MAX_BILL_FILE_BYTES = void 0;
exports.getBillFileExtension = getBillFileExtension;
exports.classifyBillExtension = classifyBillExtension;
exports.isBillFileTooLarge = isBillFileTooLarge;
exports.wouldExceedStorage = wouldExceedStorage;
exports.decodeGbk = decodeGbk;
exports.decodeCsvBytes = decodeCsvBytes;
exports.resolveEmptyPreviewMessage = resolveEmptyPreviewMessage;
exports.previewCsvText = previewCsvText;
exports.previewBillBytes = previewBillBytes;
const wechat_import_service_1 = require("./wechat-import.service");
const wechat_import_service_2 = require("./wechat-import.service");
const alipay_import_service_1 = require("./alipay-import.service");
const pdf_import_service_1 = require("./pdf-import.service");
const xls_parser_1 = require("./xls-parser");
const xlsx_parser_1 = require("./xlsx-parser");
const MAX_RECORDS_BYTES = 5 * 1024 * 1024;
const gbk_1 = require("../utils/gbk");
const utf8_1 = require("../utils/utf8");
exports.MAX_BILL_FILE_BYTES = 8 * 1024 * 1024;
exports.MAX_STORAGE_BYTES = MAX_RECORDS_BYTES;
function getBillFileExtension(fileName) {
    const parts = fileName.toLowerCase().split('.');
    return parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';
}
function classifyBillExtension(fileName) {
    const ext = getBillFileExtension(fileName);
    if (ext === 'csv' || ext === 'xlsx' || ext === 'xls' || ext === 'pdf')
        return null;
    if (ext === 'zip')
        return wechat_import_service_1.ErrorCode.UNSUPPORTED_ZIP;
    return wechat_import_service_1.ErrorCode.UNSUPPORTED_FILE_TYPE;
}
function isBillFileTooLarge(size) {
    return size > exports.MAX_BILL_FILE_BYTES;
}
function wouldExceedStorage(records) {
    return (0, utf8_1.utf8ByteLength)(JSON.stringify(records)) >= exports.MAX_STORAGE_BYTES;
}
function decodeGbk(bytes) {
    if (typeof globalThis !== 'undefined') {
        const globalScope = globalThis;
        const Decoder = globalScope.TextDecoder;
        if (Decoder) {
            for (const label of ['gbk', 'gb18030']) {
                try {
                    const text = new Decoder(label).decode(bytes);
                    if (text && !text.includes('\uFFFD'))
                        return text;
                }
                catch {
                    continue;
                }
            }
        }
    }
    return (0, gbk_1.decodeGbkBytes)(bytes);
}
function decodeCsvBytes(bytes) {
    const offset = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0;
    const body = bytes.subarray(offset);
    const utf8 = (0, utf8_1.decodeUtf8)(body);
    if (!utf8.includes('\uFFFD'))
        return utf8;
    const gbk = decodeGbk(body);
    if (gbk !== null)
        return gbk;
    throw new Error(wechat_import_service_1.FAILURE_COPY[wechat_import_service_1.ErrorCode.ENCODING_UNSUPPORTED]);
}
function resolveEmptyPreviewMessage(preview) {
    if (preview.skippedByTxnId + preview.skippedByCount > 0) {
        return wechat_import_service_1.FAILURE_COPY[wechat_import_service_1.ErrorCode.NO_IMPORTABLE_ROW];
    }
    if (preview.errorRows > 0)
        return wechat_import_service_1.FAILURE_COPY[wechat_import_service_1.ErrorCode.NO_VALID_ROW];
    return wechat_import_service_1.FAILURE_COPY[wechat_import_service_1.ErrorCode.NO_ACCOUNTABLE_ROW];
}
function fail(code, sourceLabel) {
    return { ok: false, code, sourceLabel };
}
function previewCsvText(text, ctx, fromPaste) {
    const input = {
        text,
        existingTxnIds: ctx.existingTxnIds,
        existingBuckets: ctx.existingBuckets,
        fromPaste,
    };
    const wechat = (0, wechat_import_service_2.buildPreview)(input);
    if (wechat.ok) {
        return { ok: true, preview: wechat, sourceLabel: fromPaste ? '粘贴文本' : '微信账单' };
    }
    if (wechat.code !== wechat_import_service_1.ErrorCode.HEADER_UNRECOGNIZED) {
        return fail(wechat.code ?? wechat_import_service_1.ErrorCode.PARSE_ABORTED, fromPaste ? '粘贴文本' : '账单');
    }
    const alipay = (0, alipay_import_service_1.buildAlipayPreview)(input);
    if (alipay.ok) {
        return { ok: true, preview: alipay, sourceLabel: fromPaste ? '粘贴文本' : '支付宝账单' };
    }
    return fail(alipay.code ?? wechat_import_service_1.ErrorCode.HEADER_UNRECOGNIZED, fromPaste ? '粘贴文本' : '账单');
}
function previewSpreadsheetRows(rawRows, ctx, extension) {
    const rows = rawRows.map((fields, index) => ({ fields, index }));
    const input = {
        text: '',
        existingTxnIds: ctx.existingTxnIds,
        existingBuckets: ctx.existingBuckets,
    };
    const source = extension === 'xls' ? 'xls' : 'xlsx';
    const wechat = (0, wechat_import_service_2.buildWechatPreviewFromRows)(rows, input, source);
    if (wechat.ok)
        return { ok: true, preview: wechat, sourceLabel: '微信账单' };
    if (wechat.code !== wechat_import_service_1.ErrorCode.HEADER_UNRECOGNIZED) {
        return fail(wechat.code ?? wechat_import_service_1.ErrorCode.PARSE_ABORTED, '账单');
    }
    const flexible = (0, wechat_import_service_2.buildFlexibleWechatPreviewFromRows)(rows, input, source);
    if (flexible.ok)
        return { ok: true, preview: flexible, sourceLabel: '微信账单' };
    if (flexible.code !== wechat_import_service_1.ErrorCode.HEADER_UNRECOGNIZED) {
        return fail(flexible.code ?? wechat_import_service_1.ErrorCode.PARSE_ABORTED, '账单');
    }
    const alipay = (0, alipay_import_service_1.buildAlipayPreviewFromRows)(rows, input);
    if (alipay.ok)
        return { ok: true, preview: alipay, sourceLabel: '支付宝账单' };
    return fail(alipay.code ?? wechat_import_service_1.ErrorCode.HEADER_UNRECOGNIZED, '账单');
}
function previewSpreadsheetWorkbooks(workbooks, ctx, extension) {
    let firstFail = null;
    let firstEmpty = null;
    for (const workbook of workbooks) {
        const outcome = previewSpreadsheetRows(workbook.rows, ctx, extension);
        if (outcome.ok) {
            if ((outcome.preview?.added ?? 0) > 0 || workbooks.length === 1)
                return outcome;
            if (!firstEmpty)
                firstEmpty = outcome;
            continue;
        }
        if (!firstFail)
            firstFail = outcome;
    }
    return firstEmpty ?? firstFail ?? fail(wechat_import_service_1.ErrorCode.HEADER_UNRECOGNIZED, '账单');
}
function previewBillBytes(fileName, bytes, ctx) {
    const ext = getBillFileExtension(fileName);
    if (bytes.length === 0)
        return fail(wechat_import_service_1.ErrorCode.NO_FILE, '账单');
    if (bytes.length > exports.MAX_BILL_FILE_BYTES)
        return fail(wechat_import_service_1.ErrorCode.FILE_TOO_LARGE, '账单');
    if (ext === 'xlsx' || ext === 'xls') {
        let workbooks;
        try {
            workbooks = ext === 'xlsx' ? (0, xlsx_parser_1.parseXlsxSheets)(bytes) : [(0, xls_parser_1.parseXls)(bytes)];
        }
        catch {
            return fail(wechat_import_service_1.ErrorCode.EXCEL_PARSE_FAILED, '账单');
        }
        if (workbooks.length === 0)
            return fail(wechat_import_service_1.ErrorCode.EXCEL_PARSE_FAILED, '账单');
        return previewSpreadsheetWorkbooks(workbooks, ctx, ext);
    }
    if (ext === 'pdf') {
        try {
            const parsed = (0, pdf_import_service_1.parseWechatPdf)(bytes);
            if (!parsed.ok)
                return fail(parsed.code, '微信交易明细证明');
            const preview = (0, wechat_import_service_2.buildWechatPreviewFromTable)(parsed.table, {
                text: '',
                existingTxnIds: ctx.existingTxnIds,
                existingBuckets: ctx.existingBuckets,
            });
            if (!preview.ok) {
                return fail(preview.code ?? wechat_import_service_1.ErrorCode.PDF_HEADER_UNRECOGNIZED, '微信交易明细证明');
            }
            return { ok: true, preview, sourceLabel: '微信交易明细证明' };
        }
        catch {
            return fail(wechat_import_service_1.ErrorCode.PDF_PARSE_FAILED, '微信交易明细证明');
        }
    }
    if (ext === 'zip')
        return fail(wechat_import_service_1.ErrorCode.UNSUPPORTED_ZIP, '账单');
    return fail(wechat_import_service_1.ErrorCode.UNSUPPORTED_FILE_TYPE, '账单');
}

  });
  var bill = modules["services/bill-import.service"];
  var wechat = modules["services/wechat-import.service"];
  g.JJImporter = {
    previewBillBytes: bill.previewBillBytes,
    previewCsvText: bill.previewCsvText,
    decodeCsvBytes: bill.decodeCsvBytes,
    bucketKey: wechat.bucketKey,
    classify: wechat.classify,
    ErrorCode: wechat.ErrorCode,
    FAILURE_COPY: wechat.FAILURE_COPY
  };
})(typeof window !== "undefined" ? window : globalThis);
