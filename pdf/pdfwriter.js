// Minimal dependency-free PDF writer: JPEG image pages and word-wrapped Helvetica text pages.
class PdfWriter {
  constructor() {
    this.objects = []; // index i -> object number i+1; each entry is array of string|Uint8Array parts
    this.pageIds = [];
    this.catalogId = this._reserve();
    this.pagesId = this._reserve();
    this.fontId = this._add(['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']);
    this.fontBoldId = this._add(['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']);
  }
  get pageCount() { return this.pageIds.length; }
  _reserve() { this.objects.push(null); return this.objects.length; }
  _add(parts) { this.objects.push(parts); return this.objects.length; }
  _stream(dict, data) {
    const bytes = typeof data === 'string' ? PdfWriter.latin1(data) : data;
    return this._add([`<< ${dict} /Length ${bytes.length} >>\nstream\n`, bytes, '\nendstream']);
  }
  _page(w, h, contentId, xobjects) {
    const xo = xobjects ? ` /XObject << ${xobjects} >>` : '';
    const id = this._add([`<< /Type /Page /Parent ${this.pagesId} 0 R /MediaBox [0 0 ${f(w)} ${f(h)}] ` +
      `/Resources << /Font << /F1 ${this.fontId} 0 R /F2 ${this.fontBoldId} 0 R >>${xo} >> /Contents ${contentId} 0 R >>`]);
    this.pageIds.push(id);
  }
  // x,y measured from top-left (like the screen); converted to PDF bottom-left coords.
  addImagePage(pw, ph, jpegBytes, iw, ih, x, y, dw, dh) {
    const imgId = this._stream(`/Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, jpegBytes);
    const content = this._stream('', `q ${f(dw)} 0 0 ${f(dh)} ${f(x)} ${f(ph - y - dh)} cm /Im1 Do Q`);
    this._page(pw, ph, content, `/Im1 ${imgId} 0 R`);
  }
  addTextPages(pw, ph, margin, title, body) {
    const size = 12, lead = 16, tSize = 20, maxW = pw - margin * 2;
    const lines = [];
    if (title) { for (const l of wrap(title, tSize * 1.08, maxW)) lines.push({ t: l, bold: true, size: tSize, lead: 26 }); lines.push({ t: '', size, lead: 8 }); }
    for (const para of String(body || '').split(/\r?\n/)) {
      const w = wrap(para, size, maxW);
      if (!w.length) lines.push({ t: '', size, lead });
      for (const l of w) lines.push({ t: l, size, lead });
    }
    let i = 0;
    do {
      let y = ph - margin, ops = ['BT'], first = true;
      while (i < lines.length) {
        const L = lines[i];
        const ny = y - (first ? L.size : L.lead);
        if (ny < margin && !first) break;
        y = ny; first = false;
        ops.push(`/${L.bold ? 'F2' : 'F1'} ${L.size} Tf 1 0 0 1 ${f(margin)} ${f(y)} Tm (${pdfStr(L.t)}) Tj`);
        i++;
      }
      ops.push('ET');
      this._page(pw, ph, this._stream('', ops.join('\n')), null);
    } while (i < lines.length);
  }
  toBlob() {
    this.objects[this.catalogId - 1] = [`<< /Type /Catalog /Pages ${this.pagesId} 0 R >>`];
    this.objects[this.pagesId - 1] = [`<< /Type /Pages /Kids [${this.pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${this.pageIds.length} >>`];
    const chunks = [], offsets = [];
    let pos = 0;
    const push = (p) => { const b = typeof p === 'string' ? PdfWriter.latin1(p) : p; chunks.push(b); pos += b.length; };
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    this.objects.forEach((parts, i) => {
      offsets.push(pos);
      push(`${i + 1} 0 obj\n`);
      parts.forEach(push);
      push('\nendobj\n');
    });
    const xref = pos;
    let x = `xref\n0 ${this.objects.length + 1}\n0000000000 65535 f \n`;
    for (const o of offsets) x += String(o).padStart(10, '0') + ' 00000 n \n';
    push(x + `trailer\n<< /Size ${this.objects.length + 1} /Root ${this.catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(chunks, { type: 'application/pdf' });
  }
  static latin1(s) {
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
    return b;
  }
}
function f(n) { return (Math.round(n * 100) / 100).toString(); }
// Map common Unicode punctuation to WinAnsi, drop anything else Helvetica can't show.
const WIN = { '‘': '\x91', '’': '\x92', '“': '\x93', '”': '\x94', '•': '\x95', '–': '\x96', '—': '\x97', '…': '\x85', '€': '\x80', '™': '\x99' };
function toWin(s) { return [...s].map((c) => WIN[c] || (c.charCodeAt(0) < 256 ? c : '?')).join(''); }
function pdfStr(s) { return toWin(s).replace(/[\\()]/g, (c) => '\\' + c); }
// Approximate Helvetica widths (per 1000 em) for wrapping.
function textWidth(s, size) {
  let w = 0;
  for (const c of s) {
    if ('il.,:;|!\'`'.includes(c)) w += 260;
    else if ('fjtrI()[] '.includes(c)) w += 300;
    else if ('mwMW@'.includes(c)) w += 850;
    else if (c >= 'A' && c <= 'Z') w += 680;
    else w += 540;
  }
  return (w * size) / 1000;
}
function wrap(text, size, maxW) {
  const words = text.split(/\s+/).filter(Boolean), out = [];
  let line = '';
  for (let wd of words) {
    while (textWidth(wd, size) > maxW) { // hard-break very long words
      let k = wd.length; while (k > 1 && textWidth(wd.slice(0, k), size) > maxW) k--;
      if (line) { out.push(line); line = ''; }
      out.push(wd.slice(0, k)); wd = wd.slice(k);
    }
    const t = line ? line + ' ' + wd : wd;
    if (textWidth(t, size) > maxW && line) { out.push(line); line = wd; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
