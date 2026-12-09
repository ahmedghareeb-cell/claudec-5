// Client-side document generation: DOCX and XLSX are built here as plain OOXML in a stored (uncompressed) ZIP.
// No libraries, no network, no AI. User text is XML-escaped; spreadsheet text is neutralised against formula injection.
(function () {
  'use strict';
  var PH = (window.PH = window.PH || {});
  var enc = new TextEncoder();

  // ---------- ZIP (store) ----------
  var CRC = (function () { var t = [], n, c, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  PH.zip = function (files) { // files: [{name, data(string)}]
    var chunks = [], central = [], offset = 0;
    function u16(n) { return [n & 255, (n >>> 8) & 255]; }
    function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
      var local = [0x50, 0x4b, 3, 4].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      chunks.push(new Uint8Array(local), name, data);
      central.push({ name: name, crc: crc, size: data.length, offset: offset });
      offset += local.length + name.length + data.length;
    });
    var cdStart = offset, cdSize = 0;
    central.forEach(function (c) {
      var h = [0x50, 0x4b, 1, 2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c.crc), u32(c.size), u32(c.size), u16(c.name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.offset));
      chunks.push(new Uint8Array(h), c.name); cdSize += h.length + c.name.length;
    });
    chunks.push(new Uint8Array([0x50, 0x4b, 5, 6].concat(u16(0), u16(0), u16(central.length), u16(central.length), u32(cdSize), u32(cdStart), u16(0))));
    return new Blob(chunks, { type: 'application/zip' });
  };

  function x(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var isAr = function (s) { return /[؀-ۿ]/.test(s); };

  // ---------- Text -> blocks ----------
  PH.parseBlocks = function (text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), out = [], i = 0;
    while (i < lines.length) {
      var l = lines[i];
      if (!l.trim()) { i++; continue; }
      var m;
      if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { out.push({ k: 'h', n: m[1].length, t: m[2] }); i++; }
      else if (/ \| /.test(l)) { var rows = []; while (i < lines.length && / \| /.test(lines[i])) { rows.push(lines[i].split(' | ')); i++; } out.push({ k: 't', rows: rows }); }
      else if (/^- /.test(l)) { var items = []; while (i < lines.length && /^- /.test(lines[i])) { items.push(lines[i].slice(2)); i++; } out.push({ k: 'b', items: items }); }
      else { var p = [l]; i++; while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|- )/.test(lines[i]) && !/ \| /.test(lines[i])) { p.push(lines[i]); i++; } out.push({ k: 'p', t: p.join(' ') }); }
    }
    return out;
  };

  // ---------- DOCX ----------
  function run(t, o) {
    o = o || {};
    var rpr = (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.color ? '<w:color w:val="' + o.color + '"/>' : '') + (o.sz ? '<w:sz w:val="' + o.sz + '"/>' : '') + (o.rtl ? '<w:rtl/>' : '');
    var fonts = '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>';
    return '<w:r><w:rPr>' + fonts + rpr + '</w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
  }
  function para(t, o) {
    o = o || {};
    var rtl = o.rtl != null ? o.rtl : isAr(t);
    var ppr = (o.style ? '<w:pStyle w:val="' + o.style + '"/>' : '') + (o.keepNext ? '<w:keepNext/>' : '') + (o.num ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : '') + (rtl ? '<w:bidi/>' : '') + (o.after != null ? '<w:spacing w:after="' + o.after + '"/>' : '') + (rtl && !o.style ? '<w:jc w:val="left"/>' : '');
    return '<w:p><w:pPr>' + ppr + '</w:pPr>' + run(t, { b: o.b, i: o.i, color: o.color, sz: o.sz, rtl: rtl }) + '</w:p>';
  }
  function table(rows, rtl) {
    var cols = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var w = Math.floor(9000 / cols);
    var grid = '<w:tblGrid>' + new Array(cols + 1).join('<w:gridCol w:w="' + w + '"/>') + '</w:tblGrid>';
    var b = '<w:top w:val="single" w:sz="4" w:color="BFBFBF"/><w:left w:val="single" w:sz="4" w:color="BFBFBF"/><w:bottom w:val="single" w:sz="4" w:color="BFBFBF"/><w:right w:val="single" w:sz="4" w:color="BFBFBF"/><w:insideH w:val="single" w:sz="4" w:color="BFBFBF"/><w:insideV w:val="single" w:sz="4" w:color="BFBFBF"/>';
    var body = rows.map(function (r, ri) {
      var cells = '';
      for (var c = 0; c < cols; c++) {
        var t = r[c] == null ? '' : r[c];
        cells += '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (ri === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="F3E3D6"/>' : '') + '</w:tcPr>' + para(t, { b: ri === 0, rtl: isAr(t) || rtl, after: 40 }) + '</w:tc>';
      }
      return '<w:tr>' + (ri === 0 ? '<w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>') + cells + '</w:tr>';
    }).join('');
    return '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>' + (rtl ? '<w:bidiVisual/>' : '') + '<w:tblBorders>' + b + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>' + grid + body + '</w:tbl>' + para('', { after: 80 });
  }
  // meta: {title, status, owner, version, reviewer, date, lang}
  PH.buildDocx = function (text, meta) {
    var ar = meta.lang === 'ar', blocks = PH.parseBlocks(text), body = '';
    var lab = ar ? { status: 'الحالة', owner: 'المالك', ver: 'الإصدار', date: 'التاريخ', rev: 'المراجع', draft: 'مسودة', ready: 'جاهز للمراجعة' } : { status: 'Status', owner: 'Owner', ver: 'Version', date: 'Date', rev: 'Reviewer', draft: 'DRAFT', ready: 'Ready for review' };
    var head = [[lab.status, meta.status === 'ready' ? lab.ready : lab.draft], [lab.owner, meta.owner || '—'], [lab.ver, meta.version || '0.1'], [lab.date, meta.date], [lab.rev, meta.reviewer || '—']];
    body += para(meta.title, { style: 'Title', rtl: ar });
    body += table(head, ar);
    blocks.forEach(function (b, i) {
      if (b.k === 'h') body += para(b.t, { style: 'Heading' + Math.min(b.n, 3), keepNext: true, rtl: ar });
      else if (b.k === 't') body += table(b.rows, ar);
      else if (b.k === 'b') b.items.forEach(function (it) { body += para(it, { num: true, after: 40, rtl: ar }); });
      else body += para(b.t, { after: 120, rtl: ar });
    });
    body += para(ar ? 'هذه مسودة تتطلب مراجعة الموارد البشرية والشؤون القانونية قبل الاستخدام.' : 'This draft needs HR and legal review before use.', { i: true, color: '7A7A7A', sz: 18, rtl: ar });
    var sect = '<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:right="1200" w:bottom="1200" w:left="1200" w:header="600" w:footer="600"/>' + (ar ? '<w:bidi/>' : '') + '</w:sectPr>';
    var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + '><w:body>' + body + sect + '</w:body></w:document>';
    function hs(id, name, sz, color) { return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/></w:pPr><w:rPr><w:b/><w:color w:val="' + color + '"/><w:sz w:val="' + sz + '"/></w:rPr></w:style>'; }
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-GB" w:bidi="ar-EG"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      hs('Title', 'Title', 40, 'C94500') + hs('Heading1', 'heading 1', 32, '222222') + hs('Heading2', 'heading 2', 26, 'C94500') + hs('Heading3', 'heading 3', 24, '222222') + '</w:styles>';
    var numbering = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ' + NS + '><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="500" w:hanging="260"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>';
    var footer = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '><w:p><w:pPr>' + (ar ? '<w:bidi/>' : '') + '<w:jc w:val="center"/></w:pPr>' + run((ar ? 'مسودة · ' : 'Draft · ') + meta.title + (ar ? ' · صفحة ' : ' · page '), { sz: 16, color: '7A7A7A', rtl: ar }) + '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>';
    var files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>' },
      { name: 'word/document.xml', data: doc }, { name: 'word/styles.xml', data: styles }, { name: 'word/numbering.xml', data: numbering }, { name: 'word/footer1.xml', data: footer }
    ];
    return PH.zip(files);
  };

  // ---------- XLSX ----------
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  PH.safeCell = function (s) { // formula-injection guard for user text
    s = String(s == null ? '' : s);
    return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  };
  var STYLE_IDX = { cell: 3, title: 1, head: 2, bold: 4, note: 5, date: 6 };
  function sheetXml(sh, rtl) {
    var rows = sh.rows.map(function (row, ri) {
      var cells = row.map(function (c, ci) {
        if (!c || (c.v === undefined && !c.f)) return '';
        var ref = colName(ci) + (ri + 1), s = STYLE_IDX[c.s] || 0, sa = s ? ' s="' + s + '"' : '';
        if (c.f) {
          var isStr = typeof c.v === 'string' || c.t === 'str';
          return '<c r="' + ref + '"' + sa + (isStr ? ' t="str"' : '') + '><f>' + x(c.f) + '</f>' + (c.v !== '' && c.v != null ? '<v>' + x(c.v) + '</v>' : '') + '</c>';
        }
        if (typeof c.v === 'number' && isFinite(c.v)) return '<c r="' + ref + '"' + sa + '><v>' + c.v + '</v></c>';
        if (c.v === '' || c.v == null) return '<c r="' + ref + '"' + sa + '/>';
        var txt = PH.safeCell(c.v);
        return '<c r="' + ref + '"' + sa + ' t="inlineStr"><is><t xml:space="preserve">' + x(txt) + '</t></is></c>';
      }).join('');
      return '<row r="' + (ri + 1) + '">' + cells + '</row>';
    }).join('');
    var cols = (sh.widths || []).map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('');
    var lastCol = colName(Math.max(0, Math.max.apply(null, sh.rows.map(function (r) { return r.length; }).concat([1])) - 1));
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"' + (rtl ? ' rightToLeft="1"' : '') + '/></sheetViews>' + (cols ? '<cols>' + cols + '</cols>' : '') + '<sheetData>' + rows + '</sheetData><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
  }
  PH.buildXlsx = function (sheets, lang) {
    var rtl = lang === 'ar';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FFC94500"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3E3D6"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="14" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    var wbSheets = sheets.map(function (s, i) { return '<sheet name="' + x(s.name.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('');
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + wbSheets + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
    var rels = sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    var ct = sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('');
    var files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ct + '</Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: wb },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels + '</Relationships>' },
      { name: 'xl/styles.xml', data: styles }
    ];
    sheets.forEach(function (s, i) { files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXml(s, rtl) }); });
    return PH.zip(files);
  };

  // Generic sheet from document text: tables become grids, other lines become notes.
  PH.sheetsFromText = function (text, meta) {
    var blocks = PH.parseBlocks(text), R = [], widths = [];
    R.push([{ v: meta.title, s: 'title' }]);
    R.push([{ v: (meta.lang === 'ar' ? 'الحالة: ' : 'Status: ') + (meta.status === 'ready' ? (meta.lang === 'ar' ? 'جاهز للمراجعة' : 'Ready for review') : (meta.lang === 'ar' ? 'مسودة' : 'Draft')) + ' · v' + (meta.version || '0.1') + ' · ' + meta.date, s: 'note' }]);
    R.push([]);
    blocks.forEach(function (b) {
      if (b.k === 'h') { R.push([]); R.push([{ v: b.t, s: 'bold' }]); }
      else if (b.k === 't') { b.rows.forEach(function (r, ri) { R.push(r.map(function (c, ci) { widths[ci] = Math.max(widths[ci] || 14, Math.min(48, c.length + 4)); return { v: c, s: ri === 0 ? 'head' : 'cell' }; })); }); }
      else if (b.k === 'b') b.items.forEach(function (it) { R.push([{ v: '• ' + it, s: 'note' }]); });
      else R.push([{ v: b.t, s: 'note' }]);
    });
    return [{ name: meta.lang === 'ar' ? 'المستند' : 'Document', rows: R, widths: widths.length ? widths : [60] }];
  };

  PH.download = function (blob, name) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
  };
})();
