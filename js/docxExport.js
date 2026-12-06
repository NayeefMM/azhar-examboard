(function (global) {
  'use strict';

  // =========================================================================
  // Minimal Spec-Compliant Pure-JS ZIP Builder (Store method + CRC32 + UTF-8)
  // =========================================================================
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function createZipBlob(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    entries.forEach((entry) => {
      const nameBytes = encoder.encode(entry.name);
      const dataBytes = typeof entry.content === 'string' ? encoder.encode(entry.content) : entry.content;
      const crc = crc32(dataBytes);

      const localHeader = new ArrayBuffer(30 + nameBytes.length);
      const lv = new DataView(localHeader);
      lv.setUint32(0, 0x04034b50, true); // Local file header signature
      lv.setUint16(4, 20, true);         // Version needed (2.0)
      lv.setUint16(6, 0x0800, true);     // UTF-8 filename flag
      lv.setUint16(8, 0, true);          // Compression: 0 = store
      lv.setUint16(10, 0, true);         // Mod time
      lv.setUint16(12, 0x5421, true);    // Mod date
      lv.setUint32(14, crc, true);       // CRC-32
      lv.setUint32(18, dataBytes.length, true); // Compressed size
      lv.setUint32(22, dataBytes.length, true); // Uncompressed size
      lv.setUint16(26, nameBytes.length, true); // Filename length
      lv.setUint16(28, 0, true);         // Extra field length
      new Uint8Array(localHeader, 30).set(nameBytes);

      localParts.push(new Uint8Array(localHeader), dataBytes);

      const centralHeader = new ArrayBuffer(46 + nameBytes.length);
      const cv = new DataView(centralHeader);
      cv.setUint32(0, 0x02014b50, true); // Central directory signature
      cv.setUint16(4, 20, true);         // Version made by
      cv.setUint16(6, 20, true);         // Version needed
      cv.setUint16(8, 0x0800, true);     // UTF-8 flag
      cv.setUint16(10, 0, true);         // Compression: store
      cv.setUint16(12, 0, true);         // Mod time
      cv.setUint16(14, 0x5421, true);    // Mod date
      cv.setUint32(16, crc, true);       // CRC-32
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);         // Extra length
      cv.setUint16(32, 0, true);         // Comment length
      cv.setUint16(34, 0, true);         // Disk number
      cv.setUint16(36, 0, true);         // Internal attrs
      cv.setUint32(38, 0, true);         // External attrs
      cv.setUint32(42, offset, true);    // Relative offset of local header
      new Uint8Array(centralHeader, 46).set(nameBytes);

      centralParts.push(new Uint8Array(centralHeader));
      offset += 30 + nameBytes.length + dataBytes.length;
    });

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  function escXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function fontForLang(lang) {
    if (lang === 'ar') return { ascii: 'Amiri', cs: 'Amiri', bidi: true };
    if (lang === 'ur') return { ascii: 'Noto Nastaliq Urdu', cs: 'Noto Nastaliq Urdu', bidi: true };
    if (lang === 'ml') return { ascii: 'Noto Sans Malayalam', cs: 'Noto Sans Malayalam', bidi: false };
    return { ascii: 'Times New Roman', cs: 'Amiri', bidi: false };
  }

  function formatNumber(num, style) {
    if (style === 'arabic') {
      const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
      return String(num).replace(/\d/g, (d) => arabicDigits[Number(d)]);
    }
    if (style === 'roman') {
      const vals = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
      let n = num;
      let out = '';
      for (const [v, s] of vals) {
        while (n >= v) { out += s; n -= v; }
      }
      return out;
    }
    return String(num);
  }

  function buildRunXml(text, fmt, lang) {
    if (!text) return '';
    const f = fontForLang(lang);
    const props = [
      `<w:rFonts w:ascii="${escXml(f.ascii)}" w:hAnsi="${escXml(f.ascii)}" w:cs="${escXml(f.cs)}"/>`
    ];
    if (fmt.bold) props.push('<w:b/><w:bCs/>');
    if (fmt.italic) props.push('<w:i/><w:iCs/>');
    if (fmt.underline) props.push('<w:u w:val="single"/>');
    if (fmt.sub) props.push('<w:vertAlign w:val="subscript"/>');
    if (fmt.sup) props.push('<w:vertAlign w:val="superscript"/>');
    if (fmt.rtl) props.push('<w:rtl/>');
    if (fmt.size) props.push(`<w:sz w:val="${fmt.size}"/><w:szCs w:val="${fmt.size}"/>`);
    if (fmt.color) props.push(`<w:color w:val="${fmt.color}"/>`);

    return `<w:r><w:rPr>${props.join('')}</w:rPr><w:t xml:space="preserve">${escXml(text)}</w:t></w:r>`;
  }

  function htmlToDocxRuns(html, defaultLang, defaultRtl) {
    const container = document.createElement('div');
    container.innerHTML = html || '';
    const paragraphs = [[]];

    function walk(node, fmt) {
      if (node.nodeType === Node.TEXT_NODE) {
        const txt = node.textContent;
        if (txt) {
          paragraphs[paragraphs.length - 1].push(buildRunXml(txt, fmt, fmt.lang || defaultLang));
        }
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;

      const tag = node.tagName.toUpperCase();
      if (tag === 'BR') {
        paragraphs[paragraphs.length - 1].push('<w:r><w:br/></w:r>');
        return;
      }

      const nextFmt = { ...fmt };
      if (tag === 'B' || tag === 'STRONG') nextFmt.bold = true;
      if (tag === 'I' || tag === 'EM') nextFmt.italic = true;
      if (tag === 'U') nextFmt.underline = true;
      if (tag === 'SUB') nextFmt.sub = true;
      if (tag === 'SUP') nextFmt.sup = true;
      if (node.getAttribute('dir') === 'rtl') nextFmt.rtl = true;
      if (node.getAttribute('dir') === 'ltr') nextFmt.rtl = false;
      if (node.getAttribute('lang')) nextFmt.lang = node.getAttribute('lang');

      if (tag === 'LI') {
        if (paragraphs[paragraphs.length - 1].length > 0) paragraphs.push([]);
        const isOrdered = node.parentElement && node.parentElement.tagName.toUpperCase() === 'OL';
        const index = node.parentElement ? Array.from(node.parentElement.children).indexOf(node) + 1 : 1;
        const bullet = isOrdered ? `${index}. ` : '• ';
        paragraphs[paragraphs.length - 1].push(buildRunXml(bullet, nextFmt, nextFmt.lang || defaultLang));
        Array.from(node.childNodes).forEach((c) => walk(c, nextFmt));
        paragraphs.push([]);
        return;
      }

      const isBlock = tag === 'P' || tag === 'DIV' || tag === 'UL' || tag === 'OL';
      if (isBlock && paragraphs[paragraphs.length - 1].length > 0) {
        paragraphs.push([]);
      }
      Array.from(node.childNodes).forEach((c) => walk(c, nextFmt));
      if (isBlock && paragraphs[paragraphs.length - 1].length > 0) {
        paragraphs.push([]);
      }
    }

    Array.from(container.childNodes).forEach((child) => {
      walk(child, { rtl: defaultRtl, lang: defaultLang, size: 22 });
    });

    return paragraphs.filter((runs) => runs.length > 0);
  }

  function buildParagraphXml(runsXml, options = {}) {
    const pPr = [];
    if (options.bidi) pPr.push('<w:bidi/>');
    if (options.align) pPr.push(`<w:jc w:val="${options.align}"/>`);
    if (options.spacingBefore || options.spacingAfter || options.line) {
      pPr.push(
        `<w:spacing w:before="${options.spacingBefore || 0}" w:after="${options.spacingAfter || 80}" w:line="${options.line || 280}" w:lineRule="auto"/>`
      );
    }
    if (options.indentLeft) {
      pPr.push(`<w:ind w:start="${options.indentLeft}"/>`);
    }
    if (options.bottomBorder) {
      pPr.push('<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="334155"/></w:pBdr>');
    }
    return `<w:p>${pPr.length ? `<w:pPr>${pPr.join('')}</w:pPr>` : ''}${runsXml}</w:p>`;
  }

  function generateDocxBlob(paper) {
    const store = global.AzharStore;
    const dept = store.getDepartmentById(paper.departmentId);
    const subj = store.getSubjectById(paper.subjectId);
    const totalMarks = store.calculatePaperMarks(paper);
    const paperDir = global.AzharI18n.getLangDir(paper.language);
    const paperRtl = paperDir === 'rtl';

    const bodyParts = [];

    // Board Header
    bodyParts.push(
      buildParagraphXml(
        buildRunXml('AZHAR EXAM BOARD', { bold: true, size: 32, color: '0F5132' }, 'en'),
        { align: 'center', spacingAfter: 40 }
      )
    );
    bodyParts.push(
      buildParagraphXml(
        buildRunXml('مجلس امتحانات الأزهر', { bold: true, size: 28, rtl: true, color: '0F5132' }, 'ar'),
        { align: 'center', bidi: true, spacingAfter: 60 }
      )
    );
    bodyParts.push(
      buildParagraphXml(
        buildRunXml(paper.examTitle || 'Examination', { bold: true, size: 26 }, paper.language),
        { align: 'center', bidi: paperRtl, bottomBorder: true, spacingAfter: 160 }
      )
    );

    // Metadata Table
    const metaRows = [
      ['Subject', subj ? `${subj.code} — ${subj.name}` : '-', 'Department', dept ? dept.name : '-'],
      ['Term / Session', paper.academicTerm || '-', 'Duration', paper.duration || '-'],
      ['Maximum Marks', String(totalMarks), 'Language', global.AzharI18n.getLangMeta(paper.language).name]
    ];

    const tableRowsXml = metaRows
      .map((row) => {
        const cells = row
          .map((val, idx) => {
            const isLabel = idx % 2 === 0;
            const shading = isLabel ? '<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>' : '';
            return `<w:tc><w:tcPr><w:tcW w:w="2300" w:type="dxa"/>${shading}</w:tcPr>${buildParagraphXml(
              buildRunXml(val, { bold: isLabel, size: 20, rtl: paperRtl && !isLabel }, isLabel ? 'en' : paper.language),
              { bidi: paperRtl && !isLabel, spacingAfter: 40 }
            )}</w:tc>`;
          })
          .join('');
        return `<w:tr>${cells}</w:tr>`;
      })
      .join('');

    bodyParts.push(
      `<w:tbl><w:tblPr><w:tblW w:w="9200" w:type="dxa"/><w:tblBorders>` +
      `<w:top w:val="single" w:sz="4" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:color="94A3B8"/>` +
      `<w:bottom w:val="single" w:sz="4" w:color="94A3B8"/><w:right w:val="single" w:sz="4" w:color="94A3B8"/>` +
      `<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/>` +
      `</w:tblBorders></w:tblPr>${tableRowsXml}</w:tbl>`
    );

    if (paper.generalInstructions && paper.generalInstructions.trim()) {
      bodyParts.push(
        buildParagraphXml(
          buildRunXml('General Instructions: ', { bold: true, size: 20 }, 'en') +
            buildRunXml(paper.generalInstructions, { italic: true, size: 20, rtl: paperRtl }, paper.language),
          { bidi: paperRtl, spacingBefore: 160, spacingAfter: 160 }
        )
      );
    }

    // Sections & Questions
    (paper.sections || []).forEach((sec) => {
      const secLang = sec.language || paper.language;
      const secRtl = global.AzharI18n.getLangDir(secLang) === 'rtl';
      const secMarks = store.calculateSectionMarks(sec);

      bodyParts.push(
        buildParagraphXml(
          buildRunXml(`${sec.title || 'Section'}   [${secMarks} Marks]`, { bold: true, size: 24, rtl: secRtl, color: '0F172A' }, secLang),
          { bidi: secRtl, bottomBorder: true, spacingBefore: 200, spacingAfter: 80 }
        )
      );

      if (sec.instructions && sec.instructions.trim()) {
        bodyParts.push(
          buildParagraphXml(
            buildRunXml(sec.instructions, { italic: true, size: 20, rtl: secRtl, color: '334155' }, secLang),
            { bidi: secRtl, spacingAfter: 100 }
          )
        );
      }

      (sec.questions || []).forEach((q, qIdx) => {
        const qLang = q.language || secLang;
        const qRtl = (q.dir || global.AzharI18n.getLangDir(qLang)) === 'rtl';
        const qNum = formatNumber(qIdx + 1, sec.numberingStyle);
        const qMarks = store.calculateQuestionMarks(q);
        const runParas = htmlToDocxRuns(q.html, qLang, qRtl);

        if (runParas.length === 0) runParas.push([]);
        const firstRuns =
          buildRunXml(`${qNum}. `, { bold: true, size: 22, rtl: qRtl }, qLang) +
          runParas[0].join('') +
          buildRunXml(`   (${qMarks} Marks)`, { bold: true, size: 20, color: '475569' }, 'en');

        bodyParts.push(
          buildParagraphXml(firstRuns, {
            bidi: qRtl,
            spacingBefore: 80,
            spacingAfter: 60,
            line: qLang === 'ur' ? 380 : qLang === 'ar' ? 320 : 280
          })
        );

        for (let i = 1; i < runParas.length; i++) {
          bodyParts.push(
            buildParagraphXml(runParas[i].join(''), {
              bidi: qRtl,
              indentLeft: 360,
              spacingAfter: 40,
              line: qLang === 'ur' ? 380 : 280
            })
          );
        }

        (q.subQuestions || []).forEach((sq, sqIdx) => {
          const sqLang = sq.language || qLang;
          const sqRtl = (sq.dir || global.AzharI18n.getLangDir(sqLang)) === 'rtl';
          const sqLabel = sq.label || String.fromCharCode(97 + sqIdx);
          const sqRuns = htmlToDocxRuns(sq.html, sqLang, sqRtl);
          const flatSq = sqRuns.map((r) => r.join('')).join(' ');
          bodyParts.push(
            buildParagraphXml(
              buildRunXml(`(${sqLabel}) `, { bold: true, size: 20, rtl: sqRtl }, sqLang) +
                flatSq +
                buildRunXml(`   [${Number(sq.marks) || 0}m]`, { bold: true, size: 18, color: '475569' }, 'en'),
              { bidi: sqRtl, indentLeft: 520, spacingAfter: 40 }
            )
          );
        });
      });
    });

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    return createZipBlob([
      { name: '[Content_Types].xml', content: contentTypesXml },
      { name: '_rels/.rels', content: relsXml },
      { name: 'word/document.xml', content: documentXml }
    ]);
  }

  function downloadDocx(paper) {
    const blob = generateDocxBlob(paper);
    const subj = global.AzharStore.getSubjectById(paper.subjectId);
    const code = (subj ? subj.code : 'PAPER').replace(/[^a-zA-Z0-9_-]/g, '_');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Azhar_${code}_${paper.language}.docx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function downloadDoc(paper) {
    const sheetHtml = global.AzharPaperPreview.renderSheetHtml(paper, { forExport: true });
    const subj = global.AzharStore.getSubjectById(paper.subjectId);
    const code = (subj ? subj.code : 'PAPER').replace(/[^a-zA-Z0-9_-]/g, '_');
    const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8"/>
<title>${escXml(paper.examTitle)}</title>
<style>
  body { font-family: 'Source Serif 4', Georgia, serif; color: #111827; margin: 20mm; }
  .script-ar { font-family: 'Amiri', 'Traditional Arabic', serif; font-size: 14pt; line-height: 1.9; direction: rtl; }
  .script-ur { font-family: 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif; font-size: 13pt; line-height: 2.3; direction: rtl; }
  .script-ml { font-family: 'Noto Sans Malayalam', 'Nirmala UI', sans-serif; font-size: 11.5pt; line-height: 1.8; direction: ltr; }
  .script-en { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; direction: ltr; }
  .exam-board-header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 10px; margin-bottom: 12px; }
  .exam-meta-grid { border: 1px solid #94a3b8; padding: 8px; margin-bottom: 12px; background: #f8fafc; }
  .exam-section-header { border-bottom: 1px solid #334155; font-weight: bold; margin-top: 14px; margin-bottom: 6px; }
  .exam-question-row { margin-bottom: 8px; }
</style>
</head>
<body>${sheetHtml}</body>
</html>`;
    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Azhar_${code}_${paper.language}.doc`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function exportPdf(paper) {
    let host = document.getElementById('azhar-print-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'azhar-print-host';
      document.body.appendChild(host);
    }
    const appEl = document.getElementById('app');
    const prevDisplay = appEl ? appEl.style.display : '';
    host.innerHTML = `<div class="paper-sheet-container" style="background:#fff;border:none;padding:0;">${global.AzharPaperPreview.renderSheetHtml(paper, { forExport: true })}</div>`;
    host.style.display = 'block';
    if (appEl) appEl.classList.add('no-print');

    const cleanup = () => {
      host.style.display = 'none';
      host.innerHTML = '';
      if (appEl) {
        appEl.classList.remove('no-print');
        appEl.style.display = prevDisplay;
      }
      window.removeEventListener('afterprint', cleanup);
    };

    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1500);
    }, 60);
  }

  global.AzharExport = {
    generateDocxBlob,
    downloadDocx,
    downloadDoc,
    exportPdf,
    formatNumber
  };
})(window);
