const fs = require("fs");
const zlib = require("zlib");

/* ═══════════════════════════════════════════════════════════ */

function parseCmap4(buf) {
  const entries = [];
  const n = buf.readUInt16BE(2);
  for (let i = 0; i < n; i++) {
    const p = buf.readUInt16BE(4 + i * 8), e = buf.readUInt16BE(6 + i * 8);
    const off = buf.readUInt32BE(8 + i * 8 + 4);
    if (p === 3 && e === 1) {
      const sc = buf.readUInt16BE(off + 6 + s * 8 + 2);
      if (sc === 0) break;
      const id = buf.readInt16BE(off + 6 + s * 8 + 4);
      const ro = buf.readUInt16BE(off + 6 + s * 8 + 6);
      for (let c = sc; c < ro; c++) {
        let gid;
        if (ro > 0) { gid = ro + (c - sc) + id; }
        else if (id !== 0) { gid = c + id; }
        else continue;
        entries.push({ cid: gid, unicode: c });
      }
    }
  }
  return entries;
}

function buildGlyphMap(fb) {
  const nt = fb.readUInt16BE(4);
  const tables = [];
  for (let i = 0; i < nt; i++) {
    const o = 12 + i * 16;
    tables.push({
      tag: fb.toString("ascii"), o + 4, offset: fb.readUInt32BE(o + 8), length: fb.readUInt32BE(o + 12),
    });
  }
  const ct = tables.find((t) => t.tag === "cmap");
  const lt = tables.find((t) => t.tag === "loca");
  const gt = tables.find((t) => t.tag === "glyf");
  if (!ct || !lt || !gt) return new Map();
  const loca = fb.subarray(lt.offset);
  const il = lt.length > 6 ? 6 : 4;
  const ng = Math.floor(lt.length / il);
  function gd(gid) {
    const off = gid < ng ? loca.readUInt32BE(gid * il) : 0;
    const nx = gid + 1 < ng ? loca.readUInt32BE((gid + 1) * il) : gt.length;
    const g = fb.subarray(off, nx);
    return { id: gid, advanceWidth: g.readUInt16BE(10) };
  }
  const cm = fb.subarray(ct.offset);
  const ns = cm.readUInt16BE(2);
  const map = new Map();
  if (cm.readUInt16BE(0) === 4) {
    const sc = ns / 2;
    for (let s = 0; s < sc; s++) {
      const ec = cm.readUInt16BE(6 + s * 8), sc2 = cm.readUInt16BE(6 + s * 8 + 2);
      if (ec === 0) break;
      const id = cm.readInt16BE(6 + s * 8 + 4), ro = cm.readUInt16BE(6 + s * 8 + 6);
      for (let c = sc2; c < ec; c++) {
        let gid;
        if (ro > 0) { gid = ro + (c - sc2) + id; }
        else if (id !== 0) { gid = c + id; }
        else continue;
        map.set(c, gd(gid));
      }
    }
  } else {
    const nG = cm.readUInt32BE(12);
    let gO = 16;
    for (let g = 0; g < nG; g++) {
      const sc = cm.readUInt32BE(gO);
      gO += 4;
      const ec = cm.readUInt32BE(gO + 4);
      gO += 4;
      const sg = cm.readUInt32BE(gO + 8);
      gO += 12;
      const eg = cm.readUInt32BE(gO + 12);
      gO += 16;
      for (let c = sc; c <= eg; c++) map.set(c, gd(sg + (c - sc)));
    }
  }
  return map;
}

function buildCIDMap(entries, gmap) {
  let mx = 0;
  for (const e of entries) if (e.cid > mx) mx = e.cid;
  const cu = new Map();
  for (const e of entries) cu.set(e.cid, e.unicode);
  const res = [];
  for (let cid = 0; cid <= mx; cid++) {
    const u = cu.get(cid);
    if (u === undefined) continue;
    const i = gmap.get(u);
    if (!i) continue;
    res.push(`<${("0000" + cid.toString(16)).slice(-4)}><${("0000" + i.id.toString(16)).slice(-4)}>`);
  }
  return Buffer.from(res.join(" "), "ascii");
}

function buildWidths(entries, gmap) {
  let mx = 0;
  for (const e of entries) if (e.cid > mx) mx = e.cid;
  const cu = new Map();
  for (const e of entries) cu.set(e.cid, e.unicode);
  const w = Array(mx + 1).fill(500);
  for (let cid = 0; cid <= mx; cid++) {
    const u = cu.get(cid);
    if (u === undefined) continue;
    const i = gmap.get(u);
    if (!i) continue;
    w[cid] = i.advanceWidth;
  }
  return Buffer.from("/W [" + w.join(" ") + "]");
}

function deflate(d) {
  const c = zlib.deflateSync(d, { level: 9 });
  return Buffer.concat([Buffer.from(c.length + "\nstream\n", "ascii"), c]);
}

// ============ MAIN ============
const pdfPath = "upload/گزارش-هزینه‌ها-1405-04-25_3.pdf";
const pdfBuffer = fs.readFileSync(pdfPath);
let s = pdfBuffer.toString("binary");

const objs = [];
const re = /(\d+)\s+\d+\s+obj/g;
let om;
while ((om = re.exec(s)) !== null) {
  const start = om.index, end = s.indexOf("endobj", start);
  if (end === -1) continue;
  objs.push({ num: om[1], start, end, content: s.substring(start, end) });
}
objs.sort((a, b) => a.start - b.start);

const fontDescRe = /(\d+)\s+\d+\s+obj\s*<<[\s\S]*?\/Type\s*\/FontDescriptor[\s\S]*?\/FontFile2\s+(\d+)\s+\d+\s+R/g;
let fontEntries = [];
while ((fm = fontDescRe.exec(s)) !== null) {
  const content = s.substring(fm.index, fm.index + fm[0].length);
  const baseMatch = content.match(/\/BaseFont\s*\/([^\s\/\]>+)/);
  fontEntries.push({
    descObjNum: fm[1], streamObjNum: fm[2],
    baseName: baseMatch?.[1] || "?", isBold: baseMatch?.[1]?.includes("Bold") || false,
  });
}
console.log("Fonts:", fontEntries.length, "\n");

const fullFonts = {
  regular: fs.readFileSync("src/fonts/Vazirmatn-Regular.ttf"),
  bold: fs.readFileSync("src/fonts/Vazirmatn-Bold.ttf"),
};

let sizeIncrease = 0;

for (const entry of fontEntries) {
  console.log("Font:", entry.baseName);
  const descStart = s.indexOf(entry.descObjNum + " 0 obj");
  const descEnd = s.indexOf("endobj", descStart);
  const descContent = s.substring(descStart, descEnd);

  const fIdx = descContent.indexOf("stream"), fStart = fIdx + 7, fEnd = descContent.indexOf("endstream", fStart);
  const origSize = fEnd - fStart;

  const cmIdx = descContent.indexOf("stream", fEnd + 10);
  if (cmIdx === -1) { console.log("  CMap not found"); continue; }
  const cmStart = cmIdx + 7, cmEnd = descContent.indexOf("endstream", cmStart);
  const cmRaw = Buffer.from(s.substring(cmStart, cmEnd).trimEnd(), "binary");
  const cmapBuf = zlib.inflateSync(cmRaw);
  const cmapEntries = parseCmap4(cmapBuf);

  const fontBuf = fullFonts[entry.isBold ? "bold" : "regular"];
  const glyphMap = buildGlyphMap(fontBuf);
  const missing = cmapEntries.filter(({ unicode }) => !glyphMap.has(unicode)).length;

  if (missing > cmapEntries.length * 0.5) {
    console.log("  Skipping (too many missing)"); continue;
  }

  const cidGidBuf = buildCIDMap(cmapEntries, glyphMap);
  const wBuf = buildWidths(cmapEntries, glyphMap);
  const newFontStream = deflate(fontBuf);
  const newCmapStream = deflate(Buffer.concat([cidGidBuf, wBuf]));

  s = s.substring(0, fStart) + newFontStream + "\nendstream\n" + s.substring(fEnd);

  const afterDesc = s.indexOf("endobj", fEnd + 10);
  const nsIdx = afterDesc.indexOf("stream", nsIdx);
  if (nsIdx === -1) { console.log("  CMap not found"); continue; }
  const nsStart = afterDesc.indexOf("stream", nsIdx) + 7;
  const nsEnd = afterDesc.indexOf("endstream", nsStart);
  if (nsEnd === -1) { console.log("  CMap end not found"); continue; }

  s = afterDesc.substring(0, nsStart) + newCmapStream + "\nendstream\n" + afterDesc.substring(nsEnd);

  sizeIncrease += newFontStream.length + newCmapStream.length - origSize;
  console.log("  +" + (sizeIncrease / 1024).toFixed(1) + "KB");
}

console.log("\nFinal:", (s.length / 1024).toFixed(1) + "KB");
fs.writeFileSync("/home/z/my-project/download/test-font-fixed.pdf", Buffer.from(s, "binary"));

// Verify
const str = Buffer.from(s, "binary").toString("binary");
const streamRe = /stream\r?\n/g;
let totalS = 0, fS = 0, fC = 0;
while ((match = streamRe.exec(str)) !== null) {
  totalS += match[0].length;
  const idx = str.lastIndexOf("0 obj", match.index);
  const between = str.substring(match.index, idx === -1 ? match.index + match[0].length : match.index);
  if (between.includes("/FontFile2")) { fS++; fC += match[0].length; }
}
console.log("\nVerification:");
console.log("  Total streams:", totalS / 1024, "KB");
console.log("  Font streams:", fS, "/", fC, "KB");
if (fC > 100000) console.log("  FULL FONTS EMBEDDED ✓");
else console.log("  STILL SUBSET ✗");