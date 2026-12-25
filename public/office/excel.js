(function (global) {
  'use strict';

  function makeEmptyGrid(rows = 25, cols = 10) {
    return Array.from({ length: rows }, () => Array(cols).fill(''));
  }

  function makeSheet(name, rows) {
    const r = rows || makeEmptyGrid(25, 10);
    return {
      name: name || 'Sheet1',
      rows: r,
      styles: {},      // "r,c": { bold, italic, color, bg, align, fmt }
      colWidths: Array(r[0].length).fill(112),
      merges: []       // { r1, c1, r2, c2 }
    };
  }

  function normalizeExcelDoc(doc) {
    if (!doc.sheets || !doc.sheets.length) {
      doc.sheets = [makeSheet('Sheet1', doc.rows || makeEmptyGrid(25, 10))];
      delete doc.rows;
    }
    doc.sheets.forEach(s => {
      if (!s.styles) s.styles = {};
      if (!s.merges) s.merges = [];
      if (!s.colWidths || s.colWidths.length < s.rows[0].length) {
        s.colWidths = Array(s.rows[0].length).fill(112);
      }
    });
    if (doc.activeSheet == null || doc.activeSheet >= doc.sheets.length) doc.activeSheet = 0;
  }

  // ==================== FORMULA ENGINE ====================
  function toNum(v) {
    if (typeof v === 'number') return v;
    const s = String(v == null ? '' : v).trim();
    if (s === '') return 0;
    const n = Number(s);
    return isNaN(n) ? NaN : n;
  }

  function unquote(v) {
    const s = String(v == null ? '' : v).trim();
    return (s.startsWith('"') && s.endsWith('"')) ? s.slice(1, -1) : s;
  }

  function parseRef(ref) {
    const m = ref.trim().toUpperCase().match(/^\$?([A-Z]+)\$?(\d+)$/);
    if (!m) return null;
    return { c: PersonalOOXML.colLetterToIndex(m[1]), r: parseInt(m[2], 10) - 1 };
  }

  function getRangeMatrix(rangeStr, rows, visited) {
    const parts = rangeStr.split(':');
    if (parts.length === 2) {
      const a = parseRef(parts[0]), b = parseRef(parts[1]);
      if (!a || !b) return [];
      const mat = [];
      for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) {
        const line = [];
        for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) {
          line.push(evalCell(rows, r, c, visited));
        }
        mat.push(line);
      }
      return mat;
    }
    const single = parseRef(rangeStr);
    if (single) return [[evalCell(rows, single.r, single.c, visited)]];
    return [[evalFormula(rangeStr, rows, visited)]];
  }

  function getRangeFlat(rangeStr, rows, visited) {
    return getRangeMatrix(rangeStr, rows, visited).flat();
  }

  function splitArgs(str) {
    const args = [];
    let cur = '', depth = 0, inStr = false;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '"') inStr = !inStr;
      if (!inStr) {
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        else if (ch === ',' && depth === 0) { args.push(cur.trim()); cur = ''; continue; }
      }
      cur += ch;
    }
    if (cur.trim() !== '') args.push(cur.trim());
    return args;
  }

  function matchCriteria(val, criteriaRaw) {
    const crit = unquote(criteriaRaw);
    const m = crit.match(/^(>=|<=|<>|!=|=|>|<)(.*)$/);
    if (m) {
      const op = m[1], rhs = m[2].trim();
      const ln = toNum(val), rn = toNum(rhs);
      const a = !isNaN(ln) && !isNaN(rn) ? ln : String(val);
      const b = !isNaN(ln) && !isNaN(rn) ? rn : rhs;
      if (op === '>=') return a >= b;
      if (op === '<=') return a <= b;
      if (op === '<>' || op === '!=') return a != b;
      if (op === '=') return a == b;
      if (op === '>') return a > b;
      if (op === '<') return a < b;
    }
    return String(val).toLowerCase() === crit.toLowerCase();
  }

  function evalCondition(condStr, rows, visited) {
    const trimmed = condStr.trim();
    if (/^true$/i.test(trimmed)) return true;
    if (/^false$/i.test(trimmed)) return false;
    const m = trimmed.match(/^(.+?)(>=|<=|<>|!=|=|>|<)(.+)$/);
    if (!m) {
      const v = evalFormula(trimmed, rows, visited);
      return v === true || (typeof v === 'number' ? v !== 0 : String(v).toLowerCase() === 'true');
    }
    const left = evalFormula(m[1], rows, visited);
    const right = evalFormula(m[3], rows, visited);
    const ln = toNum(left), rn = toNum(right);
    const a = !isNaN(ln) && !isNaN(rn) ? ln : String(left);
    const b = !isNaN(ln) && !isNaN(rn) ? rn : String(right);
    switch (m[2]) {
      case '>=': return a >= b;
      case '<=': return a <= b;
      case '<>': case '!=': return a != b;
      case '=': return a == b;
      case '>': return a > b;
      case '<': return a < b;
      default: return false;
    }
  }

  function evalCell(rows, r, c, visited = new Set()) {
    const raw = (rows[r] && rows[r][c] != null) ? String(rows[r][c]) : '';
    if (!raw.startsWith('=')) return raw;
    const key = `${r},${c}`;
    if (visited.has(key)) return '#REF!';
    visited.add(key);
    try {
      const val = evalFormula(raw.slice(1).trim(), rows, visited);
      visited.delete(key);
      return val;
    } catch (e) {
      visited.delete(key);
      return e.message && e.message.startsWith('#') ? e.message : '#ERROR!';
    }
  }

  function evalFormula(expr, rows, visited) {
    let s = expr;
    const fnRegex = /([A-Z_]+)\(([^()]*)\)/i;
    let guard = 0;
    while (fnRegex.test(s) && guard++ < 50) {
      s = s.replace(fnRegex, (_, fnName, argsRaw) => {
        const name = fnName.toUpperCase();
        const args = splitArgs(argsRaw);
        const flatVals = () => args.flatMap(a => getRangeFlat(a, rows, visited));
        const nums = () => flatVals().map(v => String(v).trim() === '' ? NaN : Number(v)).filter(n => !isNaN(n));

        let res;
        if (name === 'SUM') res = nums().reduce((a, b) => a + b, 0);
        else if (name === 'AVERAGE' || name === 'AVG') {
          const ns = nums(); res = ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
        }
        else if (name === 'MIN') { const ns = nums(); res = ns.length ? Math.min(...ns) : 0; }
        else if (name === 'MAX') { const ns = nums(); res = ns.length ? Math.max(...ns) : 0; }
        else if (name === 'COUNT') res = nums().length;
        else if (name === 'COUNTA') res = flatVals().filter(v => String(v).trim() !== '').length;
        else if (name === 'ABS') res = Math.abs(toNum(evalFormula(args[0] || '0', rows, visited)));
        else if (name === 'ROUND') {
          const val = toNum(evalFormula(args[0] || '0', rows, visited));
          const dec = toNum(evalFormula(args[1] || '0', rows, visited));
          const f = Math.pow(10, dec);
          res = Math.round(val * f) / f;
        }
        else if (name === 'IF') {
          const cond = evalCondition(args[0] || '0', rows, visited);
          res = evalFormula((cond ? args[1] : args[2]) || '""', rows, visited);
        }
        else if (name === 'AND') res = args.every(a => evalCondition(a, rows, visited)) ? 'TRUE' : 'FALSE';
        else if (name === 'OR') res = args.some(a => evalCondition(a, rows, visited)) ? 'TRUE' : 'FALSE';
        else if (name === 'COUNTIF') {
          const vals = getRangeFlat(args[0] || '', rows, visited);
          const crit = evalFormula(args[1] || '""', rows, visited);
          res = vals.filter(v => matchCriteria(v, crit)).length;
        }
        else if (name === 'SUMIF') {
          const critVals = getRangeFlat(args[0] || '', rows, visited);
          const crit = evalFormula(args[1] || '""', rows, visited);
          const sumVals = args[2] ? getRangeFlat(args[2], rows, visited) : critVals;
          res = critVals.reduce((acc, v, idx) => acc + (matchCriteria(v, crit) ? (toNum(sumVals[idx]) || 0) : 0), 0);
        }
        else if (name === 'VLOOKUP') {
          const key = String(evalFormula(args[0] || '""', rows, visited)).toLowerCase();
          const table = getRangeMatrix(args[1] || '', rows, visited);
          const colIdx = Math.max(1, parseInt(evalFormula(args[2] || '1', rows, visited), 10)) - 1;
          const found = table.find(row => String(row[0]).toLowerCase() === key);
          if (!found) throw new Error('#N/A');
          res = found[colIdx] != null ? found[colIdx] : '';
        }
        else if (name === 'LEFT') {
          const txt = String(evalFormula(args[0] || '""', rows, visited));
          const n = parseInt(evalFormula(args[1] || '1', rows, visited), 10);
          return `"${txt.slice(0, n)}"`;
        }
        else if (name === 'RIGHT') {
          const txt = String(evalFormula(args[0] || '""', rows, visited));
          const n = parseInt(evalFormula(args[1] || '1', rows, visited), 10);
          return `"${txt.slice(-n)}"`;
        }
        else if (name === 'MID') {
          const txt = String(evalFormula(args[0] || '""', rows, visited));
          const start = Math.max(1, parseInt(evalFormula(args[1] || '1', rows, visited), 10)) - 1;
          const len = parseInt(evalFormula(args[2] || '1', rows, visited), 10);
          return `"${txt.substr(start, len)}"`;
        }
        else if (name === 'CONCAT' || name === 'CONCATENATE') {
          return `"${flatVals().map(v => unquote(v)).join('')}"`;
        }
        else if (name === 'UPPER') return `"${String(evalFormula(args[0] || '""', rows, visited)).toUpperCase()}"`;
        else if (name === 'LOWER') return `"${String(evalFormula(args[0] || '""', rows, visited)).toLowerCase()}"`;
        else if (name === 'LEN') res = String(evalFormula(args[0] || '""', rows, visited)).length;
        else if (name === 'TODAY') return `"${new Date().toLocaleDateString('vi-VN')}"`;
        else if (name === 'NOW') return `"${new Date().toLocaleString('vi-VN')}"`;
        else throw new Error('#NAME?');

        return typeof res === 'string' && !/^(TRUE|FALSE)$/.test(res) ? `"${res}"` : String(res);
      });
    }

    const trimmed = s.trim();
    if (/^".*"$/.test(trimmed)) return trimmed.slice(1, -1);
    if (/^(TRUE|FALSE)$/i.test(trimmed)) return trimmed.toUpperCase();

    s = s.replace(/\b\$?([A-Z]+)\$?(\d+)\b/gi, (_, colL, rowN) => {
      const c = PersonalOOXML.colLetterToIndex(colL.toUpperCase());
      const r = parseInt(rowN, 10) - 1;
      const v = evalCell(rows, r, c, visited);
      const n = toNum(v);
      return isNaN(n) ? `"${v}"` : String(n);
    });
    if (/^".*"$/.test(s.trim())) return s.trim().slice(1, -1);
    return parseArithmetic(s);
  }

  function parseArithmetic(input) {
    let i = 0;
    const str = input.replace(/\s+/g, '');
    const peek = () => str[i];
    function parseExpr() {
      let val = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = str[i++]; const r = parseTerm();
        val = op === '+' ? val + r : val - r;
      }
      return val;
    }
    function parseTerm() {
      let val = parsePower();
      while (peek() === '*' || peek() === '/') {
        const op = str[i++]; const r = parsePower();
        if (op === '/' && r === 0) throw new Error('#DIV/0!');
        val = op === '*' ? val * r : val / r;
      }
      return val;
    }
    function parsePower() {
      let val = parseUnary();
      if (peek() === '^') { i++; val = Math.pow(val, parsePower()); }
      return val;
    }
    function parseUnary() {
      if (peek() === '-') { i++; return -parseUnary(); }
      if (peek() === '+') { i++; return parseUnary(); }
      return parsePrimary();
    }
    function parsePrimary() {
      if (peek() === '(') { i++; const v = parseExpr(); if (peek() === ')') i++; return v; }
      const start = i;
      while (i < str.length && /[0-9.]/.test(str[i])) i++;
      if (start === i) throw new Error('#ERROR!');
      return parseFloat(str.slice(start, i));
    }
    const result = parseExpr();
    if (i < str.length || isNaN(result)) throw new Error('#ERROR!');
    return Math.round(result * 1e10) / 1e10;
  }

  function shiftFormula(formula, dRow, dCol) {
    if (!String(formula).startsWith('=')) return formula;
    return formula.replace(/(\$?)([A-Z]+)(\$?)(\d+)/gi, (m, absC, colL, absR, rowN) => {
      const c = absC ? PersonalOOXML.colLetterToIndex(colL.toUpperCase()) : Math.max(0, PersonalOOXML.colLetterToIndex(colL.toUpperCase()) + dCol);
      const r = absR ? parseInt(rowN, 10) : Math.max(1, parseInt(rowN, 10) + dRow);
      return `${absC}${PersonalOOXML.colIndexToLetter(c)}${absR}${r}`;
    });
  }

  function formatDisplay(val, fmt) {
    if (val === '' || val == null) return '';
    const num = Number(val);
    if (isNaN(num) || String(val).trim() === '') return String(val);
    if (fmt === 'currency') return num.toLocaleString('vi-VN') + ' ₫';
    if (fmt === 'percent') return (num * 100).toFixed(1) + '%';
    if (fmt === 'decimal') return num.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return String(val);
  }

  // ==================== CHART RENDERER ====================
  function drawChart(canvas, type, labels, values) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width = 350;
    const H = canvas.height = 240;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);

    const colors = ['#2563eb', '#16a34a', '#ea580c', '#8b5cf6', '#06b6d4', '#eab308', '#ec4899', '#64748b'];
    if (!values.length) {
      ctx.fillStyle = '#64748b';
      ctx.font = '13px Segoe UI';
      ctx.fillText('Chưa có dữ liệu số để vẽ biểu đồ.', 65, 120);
      return;
    }

    if (type === 'pie') {
      const total = values.reduce((a, b) => a + Math.abs(b), 0) || 1;
      let start = -Math.PI / 2;
      const cx = 115, cy = 120, r = 82;
      values.forEach((v, i) => {
        const slice = (Math.abs(v) / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, start + slice);
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        start += slice;

        // Legend
        ctx.fillRect(218, 28 + i * 22, 12, 12);
        ctx.fillStyle = '#0f172a';
        ctx.font = '11px Segoe UI';
        ctx.fillText(`${String(labels[i] || '').slice(0, 12)} (${Math.round(Math.abs(v) / total * 100)}%)`, 235, 38 + i * 22);
      });
      return;
    }

    const padL = 42, padB = 34, padT = 20, padR = 16;
    const cw = W - padL - padR, ch = H - padT - padB;
    const maxV = Math.max(...values, 1);

    // Axes
    ctx.strokeStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, H - padB);
    ctx.lineTo(W - padR, H - padB);
    ctx.stroke();

    if (type === 'bar') {
      const step = cw / values.length;
      const bw = Math.max(12, step * 0.62);
      values.forEach((v, i) => {
        const bh = (Math.max(0, v) / maxV) * ch;
        const x = padL + i * step + (step - bw) / 2;
        const y = H - padB - bh;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(x, y, bw, bh);
        ctx.fillStyle = '#334155';
        ctx.font = '10px Segoe UI';
        ctx.fillText(String(labels[i] || '').slice(0, 8), x, H - 14);
      });
    } else if (type === 'line') {
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      values.forEach((v, i) => {
        const x = padL + (values.length === 1 ? cw / 2 : (i / (values.length - 1)) * cw);
        const y = H - padB - (Math.max(0, v) / maxV) * ch;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      values.forEach((v, i) => {
        const x = padL + (values.length === 1 ? cw / 2 : (i / (values.length - 1)) * cw);
        const y = H - padB - (Math.max(0, v) / maxV) * ch;
        ctx.fillStyle = '#2563eb';
        ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.font = '10px Segoe UI';
        ctx.fillText(String(labels[i] || '').slice(0, 7), x - 12, H - 14);
      });
    }
  }

  // ==================== RENDER EXCEL EDITOR ====================
  let sel = { r1: 0, c1: 0, r2: 0, c2: 0 };
  let filterText = '';
  let chartOpen = false;
  let chartType = 'bar';

  function renderExcelEditor(container, doc, ctx) {
    normalizeExcelDoc(doc);
    const sheet = doc.sheets[doc.activeSheet];
    const numRows = sheet.rows.length;
    const numCols = sheet.rows[0].length;

    container.innerHTML = `
      <div class="toolbar">
        <button class="tb-btn" id="xBold"><b>B</b></button>
        <button class="tb-btn" id="xItalic"><i>I</i></button>
        <label class="tb-label" title="Màu chữ">A<input type="color" class="tb-color" id="xColor" value="#0f172a"></label>
        <label class="tb-label" title="Màu nền ô">🎨<input type="color" class="tb-color" id="xBg" value="#fef08a"></label>
        <div class="sep"></div>
        <button class="tb-btn" data-align="left">⯇</button>
        <button class="tb-btn" data-align="center">☰</button>
        <button class="tb-btn" data-align="right">⯈</button>
        <select class="tb-select" id="xFmt" title="Định dạng số">
          <option value="general">Định dạng: Chung</option>
          <option value="currency">Tiền tệ (₫)</option>
          <option value="percent">Phần trăm (%)</option>
          <option value="decimal">Số thập phân (0.00)</option>
        </select>
        <div class="sep"></div>
        <button class="tb-btn" id="xMerge" title="Gộp hoặc bỏ gộp vùng đang chọn">⊞ Gộp ô</button>
        <button class="tb-btn" id="xFillDown" title="Kéo công thức từ dòng đầu vùng chọn xuống">↓ Kéo công thức</button>
        <button class="tb-btn" id="xQuickSum">Σ SUM</button>
      </div>
      <div class="toolbar-row2">
        <button class="tb-btn" id="xAddRow">+Dòng</button>
        <button class="tb-btn" id="xAddCol">+Cột</button>
        <div class="sep" style="width:1px;height:18px;background:#cbd5e1;"></div>
        <button class="tb-btn" id="xSortAsc">⇅ Sắp xếp A→Z</button>
        <button class="tb-btn" id="xSortDesc">⇅ Sắp xếp Z→A</button>
        <input type="text" id="xFilterInp" placeholder="Lọc cột hiện tại..." value="${filterText}" style="padding:3px 7px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px;width:140px;">
        <div class="sep" style="width:1px;height:18px;background:#cbd5e1;"></div>
        <button class="tb-btn ${chartOpen ? 'active' : ''}" id="xChartToggle">📊 Biểu đồ</button>
        <span style="color:#64748b;margin-left:auto;font-size:11px;">VLOOKUP, SUMIF, COUNTIF, IF, AND, OR, LEFT, RIGHT, MID, NOW...</span>
      </div>
      <div class="formula-bar">
        <div class="cell-ref-box" id="cellRefBox">A1</div>
        <span class="fx-label">fx</span>
        <input class="formula-input" id="formulaInput" placeholder="Nhập giá trị hoặc công thức (VD: =SUMIF(A2:A5,\">10\",B2:B5))..." />
      </div>
      <div class="excel-body">
        <div class="sheet-wrap"><table class="sheet-table" id="sheetTable"></table></div>
        <div class="chart-panel ${chartOpen ? 'open' : ''}" id="chartPanel">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>Biểu đồ trực tiếp</strong>
            <select class="tb-select" id="xChartType">
              <option value="bar" ${chartType === 'bar' ? 'selected' : ''}>Biểu đồ Cột</option>
              <option value="line" ${chartType === 'line' ? 'selected' : ''}>Biểu đồ Đường</option>
              <option value="pie" ${chartType === 'pie' ? 'selected' : ''}>Biểu đồ Tròn</option>
            </select>
          </div>
          <canvas class="chart-canvas" id="chartCanvas"></canvas>
          <small style="color:#64748b;">Tự động lấy cột Nhãn + cột Số từ dữ liệu bảng hiện tại (hoặc vùng bạn đang bôi đen).</small>
        </div>
      </div>
      <div class="sheet-tabs-bar" id="sheetTabsBar"></div>
      <div class="statusbar">
        <span>${sheet.name} • ${numRows} dòng × ${numCols} cột • Giữ Shift + Click để chọn nhiều ô</span>
        <span>Định dạng xuất: Microsoft Excel (.xlsx)</span>
      </div>
    `;

    const table = document.getElementById('sheetTable');
    const cellRefBox = document.getElementById('cellRefBox');
    const formulaInput = document.getElementById('formulaInput');
    const tabsBar = document.getElementById('sheetTabsBar');

    function getMergeInfo(r, c) {
      for (const m of sheet.merges) {
        if (r === m.r1 && c === m.c1) return { master: true, rs: m.r2 - m.r1 + 1, cs: m.c2 - m.c1 + 1, m };
        if (r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2) return { hidden: true, m };
      }
      return null;
    }

    function buildTable() {
      let html = '<thead><tr><th class="corner"></th>';
      for (let c = 0; c < sheet.rows[0].length; c++) {
        const w = sheet.colWidths[c] || 112;
        html += `<th style="width:${w}px">${PersonalOOXML.colIndexToLetter(c)}<div class="col-resizer" data-col="${c}"></div></th>`;
      }
      html += '</tr></thead><tbody>';

      const fq = filterText.trim().toLowerCase();
      for (let r = 0; r < sheet.rows.length; r++) {
        if (fq && r > 0) {
          const val = String(evalCell(sheet.rows, r, sel.c1)).toLowerCase();
          if (!val.includes(fq)) continue;
        }
        html += `<tr><th class="row-hdr">${r + 1}</th>`;
        for (let c = 0; c < sheet.rows[0].length; c++) {
          const mi = getMergeInfo(r, c);
          if (mi && mi.hidden) continue;
          const spanAttr = mi && mi.master ? ` rowspan="${mi.rs}" colspan="${mi.cs}"` : '';
          html += `<td${spanAttr}><input class="sheet-cell" data-r="${r}" data-c="${c}" /></td>`;
        }
        html += '</tr>';
      }
      html += '</tbody>';
      table.innerHTML = html;
      refreshDisplay();
      highlightSelection();
    }

    function applyCellStyle(inp, r, c) {
      const st = sheet.styles[`${r},${c}`] || {};
      inp.style.fontWeight = st.bold ? '700' : '400';
      inp.style.fontStyle = st.italic ? 'italic' : 'normal';
      inp.style.color = st.color || '#0f172a';
      inp.style.backgroundColor = st.bg || '';
      inp.style.textAlign = st.align || '';
    }

    function refreshDisplay() {
      table.querySelectorAll('.sheet-cell').forEach(inp => {
        const r = Number(inp.dataset.r), c = Number(inp.dataset.c);
        applyCellStyle(inp, r, c);
        if (document.activeElement === inp) return;
        const val = evalCell(sheet.rows, r, c);
        const st = sheet.styles[`${r},${c}`] || {};
        inp.value = formatDisplay(val, st.fmt);
        if (!st.align) {
          const isNum = val !== '' && !isNaN(Number(val));
          inp.style.textAlign = isNum ? 'right' : 'left';
        }
      });
      if (chartOpen) updateChart();
    }

    function normRange() {
      return {
        r1: Math.min(sel.r1, sel.r2), c1: Math.min(sel.c1, sel.c2),
        r2: Math.max(sel.r1, sel.r2), c2: Math.max(sel.c1, sel.c2)
      };
    }

    function highlightSelection() {
      const rg = normRange();
      table.querySelectorAll('.sheet-cell').forEach(inp => {
        const r = Number(inp.dataset.r), c = Number(inp.dataset.c);
        inp.classList.toggle('selected', r === sel.r1 && c === sel.c1);
        inp.classList.toggle('in-range', r >= rg.r1 && r <= rg.r2 && c >= rg.c1 && c <= rg.c2 && !(r === sel.r1 && c === sel.c1));
      });
      const ref1 = `${PersonalOOXML.colIndexToLetter(rg.c1)}${rg.r1 + 1}`;
      const ref2 = `${PersonalOOXML.colIndexToLetter(rg.c2)}${rg.r2 + 1}`;
      cellRefBox.textContent = (ref1 === ref2) ? ref1 : `${ref1}:${ref2}`;
      formulaInput.value = (sheet.rows[sel.r1] && sheet.rows[sel.r1][sel.c1]) || '';
      const st = sheet.styles[`${sel.r1},${sel.c1}`] || {};
      document.getElementById('xFmt').value = st.fmt || 'general';
    }

    function mutateSelectedStyle(fn) {
      const rg = normRange();
      for (let r = rg.r1; r <= rg.r2; r++) {
        for (let c = rg.c1; c <= rg.c2; c++) {
          const k = `${r},${c}`;
          if (!sheet.styles[k]) sheet.styles[k] = {};
          fn(sheet.styles[k]);
        }
      }
      refreshDisplay();
      ctx.scheduleSave();
    }

    function updateChart() {
      const canvas = document.getElementById('chartCanvas');
      if (!canvas) return;
      const labels = [], values = [];
      const rg = normRange();
      const useRange = (rg.r2 > rg.r1 && rg.c2 >= rg.c1 + 1);
      const rStart = useRange ? rg.r1 : 1;
      const rEnd = useRange ? rg.r2 : sheet.rows.length - 1;
      const labelCol = useRange ? rg.c1 : 0;
      const valCol = useRange ? rg.c2 : (sheet.rows[0].length > 3 && evalCell(sheet.rows, 1, 3) !== '' ? 3 : 1);

      for (let r = rStart; r <= rEnd; r++) {
        const lbl = String(evalCell(sheet.rows, r, labelCol)).trim();
        const v = Number(evalCell(sheet.rows, r, valCol));
        if (lbl && !isNaN(v) && String(evalCell(sheet.rows, r, valCol)).trim() !== '') {
          labels.push(lbl);
          values.push(v);
        }
      }
      drawChart(canvas, chartType, labels, values);
    }

    // Column resize drag
    table.addEventListener('mousedown', (e) => {
      if (!e.target.classList.contains('col-resizer')) return;
      e.preventDefault();
      const c = Number(e.target.dataset.col);
      const startX = e.clientX;
      const startW = sheet.colWidths[c] || 112;
      const th = e.target.parentElement;
      function onMove(ev) {
        const w = Math.max(48, startW + (ev.clientX - startX));
        sheet.colWidths[c] = w;
        th.style.width = w + 'px';
      }
      function onUp() {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        ctx.scheduleSave();
      }
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    table.addEventListener('mousedown', (e) => {
      if (!e.target.classList.contains('sheet-cell')) return;
      const r = Number(e.target.dataset.r), c = Number(e.target.dataset.c);
      if (e.shiftKey) { sel.r2 = r; sel.c2 = c; }
      else { sel = { r1: r, c1: c, r2: r, c2: c }; }
      highlightSelection();
      if (chartOpen) updateChart();
    });

    table.addEventListener('focusin', (e) => {
      if (!e.target.classList.contains('sheet-cell')) return;
      const r = Number(e.target.dataset.r), c = Number(e.target.dataset.c);
      e.target.value = sheet.rows[r][c] || '';
    });
    table.addEventListener('input', (e) => {
      if (!e.target.classList.contains('sheet-cell')) return;
      const r = Number(e.target.dataset.r), c = Number(e.target.dataset.c);
      sheet.rows[r][c] = e.target.value;
      formulaInput.value = e.target.value;
      ctx.scheduleSave();
    });
    table.addEventListener('focusout', (e) => {
      if (e.target.classList.contains('sheet-cell')) refreshDisplay();
    });
    table.addEventListener('keydown', (e) => {
      if (!e.target.classList.contains('sheet-cell')) return;
      const r = Number(e.target.dataset.r), c = Number(e.target.dataset.c);
      let nr = r, nc = c;
      if (e.key === 'Enter' || e.key === 'ArrowDown') nr = Math.min(sheet.rows.length - 1, r + 1);
      else if (e.key === 'ArrowUp') nr = Math.max(0, r - 1);
      else return;
      e.preventDefault();
      sel = { r1: nr, c1: nc, r2: nr, c2: nc };
      highlightSelection();
      const next = table.querySelector(`.sheet-cell[data-r="${nr}"][data-c="${nc}"]`);
      if (next) next.focus();
    });

    formulaInput.addEventListener('input', () => {
      sheet.rows[sel.r1][sel.c1] = formulaInput.value;
      const inp = table.querySelector(`.sheet-cell[data-r="${sel.r1}"][data-c="${sel.c1}"]`);
      if (inp) inp.value = formulaInput.value;
      ctx.scheduleSave();
    });
    formulaInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        refreshDisplay();
        const nr = Math.min(sheet.rows.length - 1, sel.r1 + 1);
        sel = { r1: nr, c1: sel.c1, r2: nr, c2: sel.c1 };
        highlightSelection();
      }
    });

    // Toolbar actions
    document.getElementById('xBold').addEventListener('click', () => {
      const cur = !!(sheet.styles[`${sel.r1},${sel.c1}`]?.bold);
      mutateSelectedStyle(st => st.bold = !cur);
    });
    document.getElementById('xItalic').addEventListener('click', () => {
      const cur = !!(sheet.styles[`${sel.r1},${sel.c1}`]?.italic);
      mutateSelectedStyle(st => st.italic = !cur);
    });
    document.getElementById('xColor').addEventListener('input', (e) => mutateSelectedStyle(st => st.color = e.target.value));
    document.getElementById('xBg').addEventListener('input', (e) => mutateSelectedStyle(st => st.bg = e.target.value));
    container.querySelectorAll('[data-align]').forEach(btn => {
      btn.addEventListener('click', () => mutateSelectedStyle(st => st.align = btn.dataset.align));
    });
    document.getElementById('xFmt').addEventListener('change', (e) => mutateSelectedStyle(st => st.fmt = e.target.value));

    document.getElementById('xMerge').addEventListener('click', () => {
      const rg = normRange();
      const existingIdx = sheet.merges.findIndex(m => m.r1 === rg.r1 && m.c1 === rg.c1);
      if (existingIdx !== -1) {
        sheet.merges.splice(existingIdx, 1);
      } else {
        if (rg.r1 === rg.r2 && rg.c1 === rg.c2) return alert('Giữ Shift + Click để chọn ít nhất 2 ô rồi bấm Gộp ô.');
        sheet.merges = sheet.merges.filter(m => m.r2 < rg.r1 || m.r1 > rg.r2 || m.c2 < rg.c1 || m.c1 > rg.c2);
        sheet.merges.push(rg);
      }
      ctx.scheduleSave();
      buildTable();
    });

    document.getElementById('xFillDown').addEventListener('click', () => {
      const rg = normRange();
      if (rg.r2 <= rg.r1) return alert('Giữ Shift + Click chọn ô gốc và các ô phía dưới muốn kéo công thức.');
      for (let c = rg.c1; c <= rg.c2; c++) {
        const src = sheet.rows[rg.r1][c] || '';
        for (let r = rg.r1 + 1; r <= rg.r2; r++) {
          sheet.rows[r][c] = shiftFormula(src, r - rg.r1, 0);
        }
      }
      refreshDisplay();
      ctx.scheduleSave();
    });

    document.getElementById('xQuickSum').addEventListener('click', () => {
      if (sel.r1 === 0) return;
      const colL = PersonalOOXML.colIndexToLetter(sel.c1);
      sheet.rows[sel.r1][sel.c1] = `=SUM(${colL}1:${colL}${sel.r1})`;
      formulaInput.value = sheet.rows[sel.r1][sel.c1];
      refreshDisplay();
      ctx.scheduleSave();
    });

    document.getElementById('xAddRow').addEventListener('click', () => {
      sheet.rows.push(Array(sheet.rows[0].length).fill(''));
      ctx.scheduleSave();
      renderExcelEditor(container, doc, ctx);
    });
    document.getElementById('xAddCol').addEventListener('click', () => {
      sheet.rows.forEach(r => r.push(''));
      sheet.colWidths.push(112);
      ctx.scheduleSave();
      renderExcelEditor(container, doc, ctx);
    });

    function sortColumn(asc) {
      const header = sheet.rows[0];
      const body = sheet.rows.slice(1);
      const nonEmpty = body.filter(row => row.some(cell => String(cell).trim() !== ''));
      const empty = body.filter(row => !row.some(cell => String(cell).trim() !== ''));
      nonEmpty.sort((a, b) => {
        const va = a[sel.c1] || '', vb = b[sel.c1] || '';
        const na = Number(va), nb = Number(vb);
        const cmp = (!isNaN(na) && !isNaN(nb) && va !== '' && vb !== '') ? (na - nb) : String(va).localeCompare(String(vb), 'vi');
        return asc ? cmp : -cmp;
      });
      sheet.rows = [header, ...nonEmpty, ...empty];
      ctx.scheduleSave();
      buildTable();
    }
    document.getElementById('xSortAsc').addEventListener('click', () => sortColumn(true));
    document.getElementById('xSortDesc').addEventListener('click', () => sortColumn(false));

    document.getElementById('xFilterInp').addEventListener('input', (e) => {
      filterText = e.target.value;
      buildTable();
    });

    document.getElementById('xChartToggle').addEventListener('click', () => {
      chartOpen = !chartOpen;
      document.getElementById('chartPanel').classList.toggle('open', chartOpen);
      document.getElementById('xChartToggle').classList.toggle('active', chartOpen);
      if (chartOpen) updateChart();
    });
    document.getElementById('xChartType').addEventListener('change', (e) => {
      chartType = e.target.value;
      updateChart();
    });

    // Multi-sheet tabs
    function renderTabs() {
      tabsBar.innerHTML = '';
      doc.sheets.forEach((s, i) => {
        const tab = document.createElement('div');
        tab.className = 'sheet-tab' + (i === doc.activeSheet ? ' active' : '');
        tab.innerHTML = `<span></span>${doc.sheets.length > 1 ? '<button class="sheet-tab-del" title="Xóa trang">✕</button>' : ''}`;
        tab.querySelector('span').textContent = s.name;
        tab.addEventListener('click', (e) => {
          if (e.target.classList.contains('sheet-tab-del')) return;
          doc.activeSheet = i;
          sel = { r1: 0, c1: 0, r2: 0, c2: 0 };
          renderExcelEditor(container, doc, ctx);
        });
        tab.addEventListener('dblclick', () => {
          const nn = prompt('Đổi tên trang tính:', s.name);
          if (nn && nn.trim()) { s.name = nn.trim(); ctx.scheduleSave(); renderTabs(); }
        });
        const del = tab.querySelector('.sheet-tab-del');
        if (del) {
          del.addEventListener('click', () => {
            if (!confirm(`Xóa trang tính "${s.name}"?`)) return;
            doc.sheets.splice(i, 1);
            doc.activeSheet = Math.max(0, doc.activeSheet - 1);
            ctx.scheduleSave();
            renderExcelEditor(container, doc, ctx);
          });
        }
        tabsBar.appendChild(tab);
      });
      const addBtn = document.createElement('button');
      addBtn.className = 'tb-btn';
      addBtn.textContent = '+ Trang mới';
      addBtn.addEventListener('click', () => {
        doc.sheets.push(makeSheet(`Sheet${doc.sheets.length + 1}`));
        doc.activeSheet = doc.sheets.length - 1;
        ctx.scheduleSave();
        renderExcelEditor(container, doc, ctx);
      });
      tabsBar.appendChild(addBtn);
    }

    renderTabs();
    buildTable();
  }

  global.ExcelModule = {
    renderExcelEditor,
    normalizeExcelDoc,
    makeSheet,
    evalCell,
    shiftFormula
  };
})(window);
