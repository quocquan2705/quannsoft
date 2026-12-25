// Zero-dependency offline ZIP + OOXML (.docx, .xlsx, .pptx) encoder & decoder
(function (global) {
  'use strict';

  const enc = new TextEncoder();
  const dec = new TextDecoder('utf-8');

  // --- CRC32 ---
  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TABLE[i] = c >>> 0;
  }
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  // --- ZIP Writer (Store method 0, UTF-8 names, 100% OOXML compatible) ---
  function makeZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = enc.encode(entry.name);
      const dataBytes = typeof entry.data === 'string' ? enc.encode(entry.data) : entry.data;
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true); // version needed
      lv.setUint16(6, 0x0800, true); // UTF-8
      lv.setUint16(8, 0, true); // store
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x5421, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, dataBytes);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + size;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + centralSize + 22;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const p of localParts) { out.set(p, pos); pos += p.length; }
    for (const p of centralParts) { out.set(p, pos); pos += p.length; }
    out.set(eocd, pos);
    return out;
  }

  // --- ZIP Reader (supports method 0 store & method 8 deflate-raw) ---
  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Trình duyệt không hỗ trợ DecompressionStream để đọc file nén.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const res = new Response(ds.readable);
    return new Uint8Array(await res.arrayBuffer());
  }

  async function readZip(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    let eocdOffset = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocdOffset = i; break; }
    }
    if (eocdOffset === -1) throw new Error('File không đúng định dạng ZIP/Office.');

    const entryCount = view.getUint16(eocdOffset + 10, true);
    let ptr = view.getUint32(eocdOffset + 16, true);
    const map = new Map();

    for (let i = 0; i < entryCount; i++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localOffset = view.getUint32(ptr + 42, true);
      const name = dec.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const compData = bytes.subarray(dataStart, dataStart + compSize);

      if (method === 0) {
        map.set(name, compData);
      } else if (method === 8) {
        map.set(name, await inflateRaw(compData));
      }
    }
    return map;
  }

  function escXml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function corePropsXml(title, author) {
    const now = new Date().toISOString();
    const a = escXml(author || 'Cá nhân');
    const t = escXml(title || 'Tài liệu');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:dcterms="http://purl.org/dc/terms/"
  xmlns:dcmitype="http://purl.org/dc/dcmitype/"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${t}</dc:title>
  <dc:creator>${a}</dc:creator>
  <cp:lastModifiedBy>${a}</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
</cp:coreProperties>`;
  }

  function appPropsXml(author) {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>${escXml((author || 'Cá nhân') + ' Office')}</Application>
</Properties>`;
  }

  function dataUrlToBytes(dataUrl) {
    const m = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
    if (!m) return null;
    const ext = m[1].toLowerCase() === 'jpg' ? 'jpeg' : m[1].toLowerCase();
    const bin = atob(m[2]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { ext, bytes };
  }

  // ==================== WORD (.docx) ====================
  function htmlToDocxBody(html, mediaCollector) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${html || ''}</div>`, 'text/html');
    const root = doc.body.firstChild;
    const blocks = [];

    function makeImgRun(src) {
      const parsed = dataUrlToBytes(src);
      if (!parsed) return '';
      const idx = mediaCollector.length + 1;
      const rId = `rIdImg${idx}`;
      const name = `word/media/image${idx}.${parsed.ext}`;
      mediaCollector.push({ rId, target: `media/image${idx}.${parsed.ext}`, name, ext: parsed.ext, bytes: parsed.bytes });
      const cx = 4200000, cy = 2800000;
      return `<w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${idx}" name="Picture ${idx}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${idx}" name="img${idx}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    }

    function extractRuns(node, style) {
      let xml = '';
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          const text = child.nodeValue;
          if (!text) continue;
          const rPr = [];
          if (style.font) rPr.push(`<w:rFonts w:ascii="${escXml(style.font)}" w:hAnsi="${escXml(style.font)}"/>`);
          if (style.b) rPr.push('<w:b/>');
          if (style.i) rPr.push('<w:i/>');
          if (style.u) rPr.push('<w:u w:val="single"/>');
          if (style.s) rPr.push('<w:strike/>');
          if (style.vert) rPr.push(`<w:vertAlign w:val="${style.vert}"/>`);
          if (style.color) rPr.push(`<w:color w:val="${style.color}"/>`);
          if (style.bg) rPr.push(`<w:shd w:val="clear" w:fill="${style.bg}"/>`);
          if (style.size) rPr.push(`<w:sz w:val="${style.size * 2}"/>`);
          const rPrXml = rPr.length ? `<w:rPr>${rPr.join('')}</w:rPr>` : '';
          xml += `<w:r>${rPrXml}<w:t xml:space="preserve">${escXml(text)}</w:t></w:r>`;
        } else if (child.nodeType === 1) {
          const tag = child.tagName.toLowerCase();
          if (tag === 'br') { xml += '<w:r><w:br/></w:r>'; continue; }
          if (tag === 'img') { xml += makeImgRun(child.getAttribute('src')); continue; }
          const next = { ...style };
          if (tag === 'b' || tag === 'strong') next.b = true;
          if (tag === 'i' || tag === 'em') next.i = true;
          if (tag === 'u') next.u = true;
          if (tag === 's' || tag === 'strike' || tag === 'del') next.s = true;
          if (tag === 'sup') next.vert = 'superscript';
          if (tag === 'sub') next.vert = 'subscript';
          if (tag === 'a') { next.u = true; next.color = '2563EB'; }
          if (tag === 'font') {
            if (child.getAttribute('face')) next.font = child.getAttribute('face');
            if (child.getAttribute('color')) next.color = cssColorToHex(child.getAttribute('color')) || next.color;
            const szMap = { '2': 10, '3': 12, '4': 14, '5': 18, '6': 24, '7': 32 };
            if (szMap[child.getAttribute('size')]) next.size = szMap[child.getAttribute('size')];
          }
          if (child.style) {
            if (child.style.color) next.color = cssColorToHex(child.style.color) || next.color;
            if (child.style.backgroundColor) next.bg = cssColorToHex(child.style.backgroundColor) || next.bg;
            if (child.style.fontFamily) next.font = child.style.fontFamily.replace(/['"]/g, '').split(',')[0];
          }
          xml += extractRuns(child, next);
        }
      }
      return xml;
    }

    function makeParagraph(el, opts = {}) {
      const pPr = [];
      if (opts.styleId) pPr.push(`<w:pStyle w:val="${opts.styleId}"/>`);
      if (opts.borderLeft) pPr.push('<w:pBdr><w:left w:val="single" w:sz="12" w:space="8" w:color="2563EB"/></w:pBdr>');
      if (opts.hr) pPr.push('<w:pBdr><w:bottom w:val="single" w:sz="6" w:color="CBD5E1"/></w:pBdr>');
      const align = el && el.style ? el.style.textAlign : '';
      if (align === 'center') pPr.push('<w:jc w:val="center"/>');
      else if (align === 'right') pPr.push('<w:jc w:val="right"/>');
      else if (align === 'justify') pPr.push('<w:jc w:val="both"/>');

      const baseStyle = {};
      if (opts.size) baseStyle.size = opts.size;
      if (opts.bold) baseStyle.b = true;
      const prefix = opts.prefix ? `<w:r><w:t xml:space="preserve">${escXml(opts.prefix)}</w:t></w:r>` : '';
      const runs = el ? extractRuns(el, baseStyle) : '';
      const pPrXml = pPr.length ? `<w:pPr>${pPr.join('')}</w:pPr>` : '';
      return `<w:p>${pPrXml}${prefix}${runs}</w:p>`;
    }

    function walk(container) {
      for (const node of container.childNodes) {
        if (node.nodeType === 3) {
          const t = node.nodeValue.trim();
          if (t) blocks.push(`<w:p><w:r><w:t xml:space="preserve">${escXml(t)}</w:t></w:r></w:p>`);
        } else if (node.nodeType === 1) {
          const tag = node.tagName.toLowerCase();
          if (tag === 'h1') blocks.push(makeParagraph(node, { styleId: 'Heading1', size: 20, bold: true }));
          else if (tag === 'h2') blocks.push(makeParagraph(node, { styleId: 'Heading2', size: 16, bold: true }));
          else if (tag === 'h3') blocks.push(makeParagraph(node, { styleId: 'Heading3', size: 13, bold: true }));
          else if (tag === 'blockquote') blocks.push(makeParagraph(node, { borderLeft: true }));
          else if (tag === 'hr') blocks.push(makeParagraph(null, { hr: true }));
          else if (tag === 'img') blocks.push(`<w:p>${makeImgRun(node.getAttribute('src'))}</w:p>`);
          else if (tag === 'ul' || tag === 'ol') {
            let idx = 1;
            for (const li of node.children) {
              if (li.tagName.toLowerCase() === 'li') {
                blocks.push(makeParagraph(li, { prefix: tag === 'ol' ? `${idx++}. ` : '• ' }));
              }
            }
          } else if (tag === 'table') {
            const rowsXml = [];
            for (const tr of node.querySelectorAll('tr')) {
              const cellsXml = [];
              for (const cell of tr.children) {
                cellsXml.push(`<w:tc><w:p><w:r><w:t xml:space="preserve">${escXml(cell.textContent || '')}</w:t></w:r></w:p></w:tc>`);
              }
              rowsXml.push(`<w:tr>${cellsXml.join('')}</w:tr>`);
            }
            blocks.push(`<w:tbl><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:color="999999"/><w:left w:val="single" w:sz="4" w:color="999999"/><w:right w:val="single" w:sz="4" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:color="CCCCCC"/><w:insideV w:val="single" w:sz="4" w:color="CCCCCC"/></w:tblBorders></w:tblPr>${rowsXml.join('')}</w:tbl>`);
          } else {
            blocks.push(makeParagraph(node));
          }
        }
      }
    }

    walk(root);
    if (!blocks.length) blocks.push('<w:p/>');
    return blocks.join('');
  }

  function cssColorToHex(str) {
    if (!str) return '';
    if (str.startsWith('#')) {
      const h = str.slice(1);
      return h.length === 3 ? h.split('').map(c => c + c).join('').toUpperCase() : h.slice(0, 6).toUpperCase();
    }
    const m = str.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (!m) return '';
    return [m[1], m[2], m[3]].map(n => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function exportDocx({ title, author, html, pageSettings }) {
    const media = [];
    const bodyXml = htmlToDocxBody(html, media);
    const ps = pageSettings || {};
    const marMap = { narrow: 720, normal: 1440, wide: 2160 };
    const mar = marMap[ps.margin] || 1440;
    const imgExts = [...new Set(media.map(m => m.ext))];
    const imgDefaults = imgExts.map(ext => `<Default Extension="${ext}" ContentType="image/${ext}"/>`).join('\n  ');
    const imgRels = media.map(m => `<Relationship Id="${m.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.target}"/>`).join('\n  ');

    const hasHeader = !!(ps.header && ps.header.trim());
    const hasFooter = !!(ps.footer && ps.footer.trim());
    const hfOverrides = [
      hasHeader ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' : '',
      hasFooter ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ''
    ].filter(Boolean).join('\n  ');
    const hfRels = [
      hasHeader ? '<Relationship Id="rIdHdr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' : '',
      hasFooter ? '<Relationship Id="rIdFtr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : ''
    ].filter(Boolean).join('\n  ');
    const sectRefs = [
      hasHeader ? '<w:headerReference w:type="default" r:id="rIdHdr"/>' : '',
      hasFooter ? '<w:footerReference w:type="default" r:id="rIdFtr"/>' : ''
    ].join('');

    const entries = [
      {
        name: '[Content_Types].xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${imgDefaults}
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  ${hfOverrides}
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`
      },
      {
        name: '_rels/.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`
      },
      { name: 'docProps/core.xml', data: corePropsXml(title, author) },
      { name: 'docProps/app.xml', data: appPropsXml(author) },
      {
        name: 'word/_rels/document.xml.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  ${hfRels}
  ${imgRels}
</Relationships>`
      },
      {
        name: 'word/styles.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="40"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style>
</w:styles>`
      },
      {
        name: 'word/document.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>${bodyXml}<w:sectPr>${sectRefs}<w:pgMar w:top="${mar}" w:right="${mar}" w:bottom="${mar}" w:left="${mar}"/></w:sectPr></w:body>
</w:document>`
      }
    ];
    if (hasHeader) {
      entries.push({
        name: 'word/header1.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t>${escXml(ps.header)}</w:t></w:r></w:p></w:hdr>`
      });
    }
    if (hasFooter) {
      entries.push({
        name: 'word/footer1.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t>${escXml(ps.footer)}</w:t></w:r></w:p></w:ftr>`
      });
    }
    media.forEach(m => entries.push({ name: m.name, data: m.bytes }));
    return new Blob([makeZip(entries)], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  async function importDocx(arrayBuffer) {
    const zip = await readZip(arrayBuffer);
    const docBytes = zip.get('word/document.xml');
    if (!docBytes) throw new Error('Không tìm thấy word/document.xml trong file.');
    const xml = new DOMParser().parseFromString(dec.decode(docBytes), 'application/xml');
    const body = xml.getElementsByTagNameNS('*', 'body')[0];
    if (!body) return '<p></p>';
    const parts = [];

    for (const child of body.children) {
      const local = child.localName;
      if (local === 'p') {
        const pStyleEl = child.getElementsByTagNameNS('*', 'pStyle')[0];
        const pStyle = pStyleEl ? (pStyleEl.getAttribute('w:val') || pStyleEl.getAttribute('val') || '') : '';
        let tag = 'p';
        if (/heading1|title/i.test(pStyle)) tag = 'h1';
        else if (/heading2/i.test(pStyle)) tag = 'h2';
        else if (/heading3/i.test(pStyle)) tag = 'h3';

        let inner = '';
        for (const r of child.getElementsByTagNameNS('*', 'r')) {
          const texts = Array.from(r.getElementsByTagNameNS('*', 't')).map(t => escXml(t.textContent)).join('');
          if (!texts) continue;
          const rPr = r.getElementsByTagNameNS('*', 'rPr')[0];
          let chunk = texts;
          if (rPr) {
            if (rPr.getElementsByTagNameNS('*', 'u').length) chunk = `<u>${chunk}</u>`;
            if (rPr.getElementsByTagNameNS('*', 'i').length) chunk = `<i>${chunk}</i>`;
            if (rPr.getElementsByTagNameNS('*', 'b').length) chunk = `<b>${chunk}</b>`;
          }
          inner += chunk;
        }
        parts.push(`<${tag}>${inner || '<br>'}</${tag}>`);
      } else if (local === 'tbl') {
        const rows = [];
        for (const tr of child.getElementsByTagNameNS('*', 'tr')) {
          const cells = [];
          for (const tc of tr.getElementsByTagNameNS('*', 'tc')) {
            const text = Array.from(tc.getElementsByTagNameNS('*', 't')).map(t => t.textContent).join('');
            cells.push(`<td>${escXml(text)}</td>`);
          }
          rows.push(`<tr>${cells.join('')}</tr>`);
        }
        parts.push(`<table>${rows.join('')}</table>`);
      }
    }
    return parts.join('') || '<p></p>';
  }

  // ==================== EXCEL (.xlsx) ====================
  function colIndexToLetter(idx) {
    let s = '';
    let n = idx;
    while (n >= 0) {
      s = String.fromCharCode((n % 26) + 65) + s;
      n = Math.floor(n / 26) - 1;
    }
    return s;
  }

  function colLetterToIndex(letters) {
    let n = 0;
    for (let i = 0; i < letters.length; i++) {
      n = n * 26 + (letters.charCodeAt(i) - 64);
    }
    return n - 1;
  }

  function exportXlsx({ title, author, sheetName, rows, sheets }) {
    const sheetList = (sheets && sheets.length)
      ? sheets
      : [{ name: sheetName || 'Sheet1', rows: rows || [], styles: {}, colWidths: [], merges: [] }];

    // Dynamic style registry for cellXfs
    const fonts = ['<font><sz val="11"/><name val="Calibri"/></font>'];
    const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
    const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>'];
    const xfMap = new Map();

    function getStyleIdx(st) {
      if (!st || (!st.bold && !st.italic && !st.color && !st.bg && !st.align && (!st.fmt || st.fmt === 'general'))) return 0;
      const key = JSON.stringify(st);
      if (xfMap.has(key)) return xfMap.get(key);

      let fontId = 0;
      if (st.bold || st.italic || st.color) {
        const colHex = cssColorToHex(st.color);
        fonts.push(`<font>${st.bold ? '<b/>' : ''}${st.italic ? '<i/>' : ''}<sz val="11"/>${colHex ? `<color rgb="FF${colHex}"/>` : ''}<name val="Calibri"/></font>`);
        fontId = fonts.length - 1;
      }
      let fillId = 0;
      if (st.bg) {
        const bgHex = cssColorToHex(st.bg);
        if (bgHex) {
          fills.push(`<fill><patternFill patternType="solid"><fgColor rgb="FF${bgHex}"/></patternFill></fill>`);
          fillId = fills.length - 1;
        }
      }
      const numFmtMap = { currency: 3, percent: 10, decimal: 4 };
      const numFmtId = numFmtMap[st.fmt] || 0;
      const alignXml = st.align ? `<alignment horizontal="${st.align}"/>` : '';
      xfs.push(`<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="${st.align ? 1 : 0}">${alignXml}</xf>`);
      const idx = xfs.length - 1;
      xfMap.set(key, idx);
      return idx;
    }

    const sheetEntries = [];
    const sheetOverrides = [];
    const wbRels = [];
    const wbSheets = [];

    sheetList.forEach((sh, idx) => {
      const sNum = idx + 1;
      const safeName = escXml((sh.name || `Sheet${sNum}`).replace(/[\\/?*[\]:]/g, '').slice(0, 31) || `Sheet${sNum}`);
      sheetOverrides.push(`<Override PartName="/xl/worksheets/sheet${sNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
      wbRels.push(`<Relationship Id="rIdS${sNum}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sNum}.xml"/>`);
      wbSheets.push(`<sheet name="${safeName}" sheetId="${sNum}" r:id="rIdS${sNum}"/>`);

      const colXml = (sh.colWidths && sh.colWidths.length)
        ? `<cols>${sh.colWidths.map((w, ci) => `<col min="${ci + 1}" max="${ci + 1}" width="${Math.max(8, Math.round(w / 7.5))}" customWidth="1"/>`).join('')}</cols>`
        : '';

      const rowXmls = [];
      const sRows = sh.rows || [];
      for (let r = 0; r < sRows.length; r++) {
        const row = sRows[r] || [];
        const cellXmls = [];
        for (let c = 0; c < row.length; c++) {
          const raw = row[c] == null ? '' : String(row[c]);
          const stIdx = getStyleIdx(sh.styles && sh.styles[`${r},${c}`]);
          if (raw === '' && stIdx === 0) continue;
          const ref = `${colIndexToLetter(c)}${r + 1}`;
          const sAttr = stIdx ? ` s="${stIdx}"` : '';
          if (raw.startsWith('=')) {
            cellXmls.push(`<c r="${ref}"${sAttr}><f>${escXml(raw.slice(1))}</f></c>`);
          } else if (raw.trim() !== '' && !isNaN(Number(raw))) {
            cellXmls.push(`<c r="${ref}"${sAttr}><v>${Number(raw)}</v></c>`);
          } else {
            cellXmls.push(`<c r="${ref}"${sAttr} t="inlineStr"><is><t xml:space="preserve">${escXml(raw)}</t></is></c>`);
          }
        }
        if (cellXmls.length) rowXmls.push(`<row r="${r + 1}">${cellXmls.join('')}</row>`);
      }

      const mergeXml = (sh.merges && sh.merges.length)
        ? `<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${colIndexToLetter(m.c1)}${m.r1 + 1}:${colIndexToLetter(m.c2)}${m.r2 + 1}"/>`).join('')}</mergeCells>`
        : '';

      sheetEntries.push({
        name: `xl/worksheets/sheet${sNum}.xml`,
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${colXml}<sheetData>${rowXmls.join('')}</sheetData>${mergeXml}
</worksheet>`
      });
    });

    const entries = [
      {
        name: '[Content_Types].xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  ${sheetOverrides.join('\n  ')}
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`
      },
      {
        name: '_rels/.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`
      },
      { name: 'docProps/core.xml', data: corePropsXml(title, author) },
      { name: 'docProps/app.xml', data: appPropsXml(author) },
      {
        name: 'xl/_rels/workbook.xml.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${wbRels.join('\n  ')}
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
      },
      {
        name: 'xl/workbook.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${wbSheets.join('')}</sheets>
</workbook>`
      },
      {
        name: 'xl/styles.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="${fonts.length}">${fonts.join('')}</fonts>
  <fills count="${fills.length}">${fills.join('')}</fills>
  <borders count="1"><border/></borders>
  <cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>
</styleSheet>`
      },
      ...sheetEntries
    ];
    return new Blob([makeZip(entries)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  async function importXlsx(arrayBuffer) {
    const zip = await readZip(arrayBuffer);
    const sharedStrings = [];
    const ssBytes = zip.get('xl/sharedStrings.xml');
    if (ssBytes) {
      const ssXml = new DOMParser().parseFromString(dec.decode(ssBytes), 'application/xml');
      for (const si of ssXml.getElementsByTagNameNS('*', 'si')) {
        sharedStrings.push(Array.from(si.getElementsByTagNameNS('*', 't')).map(t => t.textContent).join(''));
      }
    }

    const sheetNames = [];
    const wbBytes = zip.get('xl/workbook.xml');
    if (wbBytes) {
      const wbXml = new DOMParser().parseFromString(dec.decode(wbBytes), 'application/xml');
      for (const sh of wbXml.getElementsByTagNameNS('*', 'sheet')) {
        sheetNames.push(sh.getAttribute('name') || `Sheet${sheetNames.length + 1}`);
      }
    }

    const sheetKeys = Array.from(zip.keys())
      .filter(k => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
      .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));
    if (!sheetKeys.length) throw new Error('Không tìm thấy worksheet trong file Excel.');

    const sheets = sheetKeys.map((key, idx) => {
      const sheetXml = new DOMParser().parseFromString(dec.decode(zip.get(key)), 'application/xml');
      let maxR = 25, maxC = 10;
      const cells = [];
      for (const c of sheetXml.getElementsByTagNameNS('*', 'c')) {
        const m = (c.getAttribute('r') || '').match(/^([A-Z]+)(\d+)$/i);
        if (!m) continue;
        const col = colLetterToIndex(m[1].toUpperCase());
        const row = parseInt(m[2], 10) - 1;
        if (row + 1 > maxR) maxR = row + 1;
        if (col + 1 > maxC) maxC = col + 1;
        const fEl = c.getElementsByTagNameNS('*', 'f')[0];
        const vEl = c.getElementsByTagNameNS('*', 'v')[0];
        const tAttr = c.getAttribute('t');
        let val = '';
        if (fEl && fEl.textContent) val = '=' + fEl.textContent;
        else if (tAttr === 's' && vEl) val = sharedStrings[parseInt(vEl.textContent, 10)] || '';
        else if (tAttr === 'inlineStr') val = Array.from(c.getElementsByTagNameNS('*', 't')).map(t => t.textContent).join('');
        else if (vEl) val = vEl.textContent || '';
        cells.push({ row, col, val });
      }
      const grid = Array.from({ length: maxR }, () => Array(maxC).fill(''));
      for (const item of cells) grid[item.row][item.col] = item.val;
      return { name: sheetNames[idx] || `Sheet${idx + 1}`, rows: grid };
    });

    return { sheets };
  }

  // ==================== POWERPOINT (.pptx) ====================
  function cleanHex(hex, fallback) {
    const h = String(hex || '').replace('#', '').toUpperCase();
    return /^[0-9A-F]{6}$/.test(h) ? h : fallback;
  }

  function makePptxTextParas(text, sizePt, colorHex, bold, align) {
    const lines = String(text || '').split('\n');
    return lines.map(line => `<a:p>
      <a:pPr algn="${align || 'l'}"/>
      <a:r>
        <a:rPr lang="vi-VN" sz="${sizePt * 100}" b="${bold ? '1' : '0'}" dirty="0">
          <a:solidFill><a:srgbClr val="${colorHex}"/></a:solidFill>
          <a:latin typeface="Calibri"/>
        </a:rPr>
        <a:t>${escXml(line)}</a:t>
      </a:r>
    </a:p>`).join('');
  }

  function makeSlideXml(slide, idx, author, mediaCollector, slideRelsOut) {
    const bg = cleanHex(slide.bg, 'FFFFFF');
    const sx = 12192000 / 880;
    const sy = 6858000 / 495;
    const elements = Array.isArray(slide.elements) ? slide.elements : [
      { type: 'text', x: 60, y: 40, w: 760, h: 80, text: slide.title || '', size: 34, bold: true, color: slide.accent || '#2563EB', align: slide.layout === 'cover' ? 'center' : 'left' },
      { type: 'text', x: 60, y: 140, w: 760, h: 280, text: slide.body || '', size: 22, bold: false, color: slide.textColor || '#1E293B', align: slide.layout === 'cover' ? 'center' : 'left' }
    ];

    let spId = 2;
    const shapesXml = elements.map(el => {
      const id = spId++;
      const x = Math.round((el.x || 0) * sx);
      const y = Math.round((el.y || 0) * sy);
      const cx = Math.max(200000, Math.round((el.w || 200) * sx));
      const cy = Math.max(150000, Math.round((el.h || 80) * sy));
      const alignMap = { left: 'l', center: 'ctr', right: 'r' };

      if (el.type === 'text') {
        const col = cleanHex(el.color, '1E293B');
        const fillXml = el.bg && el.bg !== 'transparent' ? `<a:solidFill><a:srgbClr val="${cleanHex(el.bg, 'FFFFFF')}"/></a:solidFill>` : '';
        return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${fillXml}</p:spPr><p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${makePptxTextParas(el.text || '', el.size || 20, col, !!el.bold, alignMap[el.align] || 'l')}</p:txBody></p:sp>`;
      }
      if (el.type === 'shape') {
        const prst = el.shape === 'circle' ? 'ellipse' : el.shape === 'arrow' ? 'rightArrow' : 'roundRect';
        const fill = cleanHex(el.bg, '2563EB');
        const col = cleanHex(el.color, 'FFFFFF');
        return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Shape ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="${prst}"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${fill}"/></a:solidFill></p:spPr><p:txBody><a:bodyPr anchor="ctr"/><a:lstStyle/>${makePptxTextParas(el.text || '', el.size || 16, col, true, 'ctr')}</p:txBody></p:sp>`;
      }
      if (el.type === 'image' || el.type === 'chart') {
        const parsed = dataUrlToBytes(el.src);
        if (!parsed) return '';
        const mIdx = mediaCollector.length + 1;
        const rId = `rIdImg${mIdx}`;
        mediaCollector.push({ name: `ppt/media/image${mIdx}.${parsed.ext}`, ext: parsed.ext, bytes: parsed.bytes });
        slideRelsOut.push(`<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${mIdx}.${parsed.ext}"/>`);
        return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="Pic ${id}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
      }
      if (el.type === 'table') {
        const rows = el.rows || [['A', 'B']];
        const colW = Math.round(cx / Math.max(rows[0].length, 1));
        const rowH = Math.round(cy / Math.max(rows.length, 1));
        const gridCols = rows[0].map(() => `<a:gridCol w="${colW}"/>`).join('');
        const trs = rows.map(r => `<a:tr h="${rowH}">${r.map(cell => `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>${makePptxTextParas(cell, 14, '1E293B', false, 'l')}</a:txBody><a:tcPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:tcPr></a:tc>`).join('')}</a:tr>`).join('');
        return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id}" name="Table ${id}"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${gridCols}</a:tblGrid>${trs}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
      }
      return '';
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="${bg}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      ${shapesXml}
      <p:sp>
        <p:nvSpPr><p:cNvPr id="${spId}" name="Footer"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="685800" y="6300000"/><a:ext cx="10820400" cy="360000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${makePptxTextParas(`${author || 'Cá nhân'}  •  Slide ${idx + 1}`, 11, '94A3B8', false, 'r')}</p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`;
  }

  function exportPptx({ title, author, slides }) {
    const list = (slides && slides.length) ? slides : [{ bg: '#FFFFFF', elements: [{ type: 'text', x: 60, y: 60, w: 760, h: 80, text: 'Slide 1' }] }];
    const media = [];
    const slideEntries = [];

    list.forEach((slide, i) => {
      const slideRels = [];
      const xml = makeSlideXml(slide, i, author, media, slideRels);
      slideEntries.push({
        name: `ppt/slides/_rels/slide${i + 1}.xml.rels`,
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  ${slideRels.join('\n  ')}
</Relationships>`
      });
      slideEntries.push({ name: `ppt/slides/slide${i + 1}.xml`, data: xml });
    });

    const imgDefaults = [...new Set(media.map(m => m.ext))]
      .map(ext => `<Default Extension="${ext}" ContentType="image/${ext}"/>`).join('\n  ');
    const slideOverrides = list.map((_, i) =>
      `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    ).join('\n  ');
    const slideRels = list.map((_, i) =>
      `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    ).join('\n  ');
    const sldIdLst = list.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('');

    const entries = [
      {
        name: '[Content_Types].xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${imgDefaults}
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
  ${slideOverrides}
</Types>`
      },
      {
        name: '_rels/.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`
      },
      { name: 'docProps/core.xml', data: corePropsXml(title, author) },
      { name: 'docProps/app.xml', data: appPropsXml(author) },
      {
        name: 'ppt/_rels/presentation.xml.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${slideRels}
</Relationships>`
      },
      {
        name: 'ppt/presentation.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdLst}</p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
      },
      {
        name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
      },
      {
        name: 'ppt/slideMasters/slideMaster1.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
      },
      {
        name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
      },
      {
        name: 'ppt/slideLayouts/slideLayout1.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
      },
      {
        name: 'ppt/theme/theme1.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Personal">
  <a:themeElements>
    <a:clrScheme name="Personal"><a:dk1><a:srgbClr val="1E293B"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="334155"/></a:dk2><a:lt2><a:srgbClr val="F1F5F9"/></a:lt2><a:accent1><a:srgbClr val="2563EB"/></a:accent1><a:accent2><a:srgbClr val="10B981"/></a:accent2><a:accent3><a:srgbClr val="F59E0B"/></a:accent3><a:accent4><a:srgbClr val="EF4444"/></a:accent4><a:accent5><a:srgbClr val="8B5CF6"/></a:accent5><a:accent6><a:srgbClr val="06B6D4"/></a:accent6><a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme>
    <a:fontScheme name="Personal"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Personal"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`
      },
      ...slideEntries,
      ...media.map(m => ({ name: m.name, data: m.bytes }))
    ];

    return new Blob([makeZip(entries)], {
      type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    });
  }

  async function importPptx(arrayBuffer) {
    const zip = await readZip(arrayBuffer);
    const slideKeys = Array.from(zip.keys())
      .filter(k => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));

    if (!slideKeys.length) throw new Error('Không tìm thấy slide nào trong file PPTX.');

    return slideKeys.map((key, idx) => {
      const xml = new DOMParser().parseFromString(dec.decode(zip.get(key)), 'application/xml');
      const shapes = Array.from(xml.getElementsByTagNameNS('*', 'sp'));
      const texts = shapes.map(sp => {
        const paras = Array.from(sp.getElementsByTagNameNS('*', 'p')).map(p =>
          Array.from(p.getElementsByTagNameNS('*', 't')).map(t => t.textContent).join('')
        ).filter(Boolean);
        return paras.join('\n');
      }).filter(Boolean);

      return {
        title: texts[0] || `Slide ${idx + 1}`,
        body: texts.slice(1).join('\n\n'),
        bg: '#FFFFFF',
        textColor: '#1E293B',
        accent: '#2563EB',
        layout: idx === 0 ? 'cover' : 'content'
      };
    });
  }

  global.PersonalOOXML = {
    makeZip,
    readZip,
    colIndexToLetter,
    colLetterToIndex,
    exportDocx,
    importDocx,
    exportXlsx,
    importXlsx,
    exportPptx,
    importPptx
  };
})(window);
