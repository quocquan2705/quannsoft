(function (global) {
  'use strict';

  const MARGINS = {
    narrow: '24px 32px',
    normal: '44px 58px',
    wide: '56px 88px'
  };

  function ensureWordProps(doc) {
    if (!doc.pageSettings) {
      doc.pageSettings = { margin: 'normal', lineHeight: '1.65', header: '', footer: '', showPageNum: true };
    }
  }

  function renderWordEditor(container, doc, ctx) {
    ensureWordProps(doc);
    const ps = doc.pageSettings;

    container.innerHTML = `
      <div class="toolbar">
        <button class="tb-btn" data-cmd="undo" title="Hoàn tác (Ctrl+Z)">↶</button>
        <button class="tb-btn" data-cmd="redo" title="Làm lại (Ctrl+Y)">↷</button>
        <div class="sep"></div>
        <select class="tb-select" id="wBlock" title="Kiểu đoạn">
          <option value="p">Văn bản thường</option>
          <option value="h1">Tiêu đề 1</option>
          <option value="h2">Tiêu đề 2</option>
          <option value="h3">Tiêu đề 3</option>
          <option value="blockquote">Trích dẫn</option>
        </select>
        <select class="tb-select" id="wFont" title="Phông chữ">
          <option value="Segoe UI">Segoe UI</option>
          <option value="Arial">Arial</option>
          <option value="Times New Roman">Times New Roman</option>
          <option value="Calibri">Calibri</option>
          <option value="Georgia">Georgia</option>
          <option value="Consolas">Consolas</option>
        </select>
        <select class="tb-select" id="wSize" title="Cỡ chữ">
          <option value="2">10pt</option>
          <option value="3" selected>12pt</option>
          <option value="4">14pt</option>
          <option value="5">18pt</option>
          <option value="6">24pt</option>
          <option value="7">32pt</option>
        </select>
        <div class="sep"></div>
        <button class="tb-btn" data-cmd="bold" title="In đậm"><b>B</b></button>
        <button class="tb-btn" data-cmd="italic" title="In nghiêng"><i>I</i></button>
        <button class="tb-btn" data-cmd="underline" title="Gạch chân"><u>U</u></button>
        <button class="tb-btn" data-cmd="strikeThrough" title="Gạch ngang"><s>S</s></button>
        <button class="tb-btn" data-cmd="superscript" title="Chỉ số trên">X<sup>2</sup></button>
        <button class="tb-btn" data-cmd="subscript" title="Chỉ số dưới">X<sub>2</sub></button>
        <label class="tb-label" title="Màu chữ">A<input type="color" class="tb-color" id="wForeColor" value="#0f172a"></label>
        <label class="tb-label" title="Màu nền chữ (Highlight)">🖍<input type="color" class="tb-color" id="wBgColor" value="#fef08a"></label>
        <div class="sep"></div>
        <button class="tb-btn" data-cmd="justifyLeft" title="Căn trái">⯇</button>
        <button class="tb-btn" data-cmd="justifyCenter" title="Căn giữa">☰</button>
        <button class="tb-btn" data-cmd="justifyRight" title="Căn phải">⯈</button>
        <button class="tb-btn" data-cmd="justifyFull" title="Căn đều">≣</button>
        <select class="tb-select" id="wLineHeight" title="Giãn dòng">
          <option value="1.2" ${ps.lineHeight === '1.2' ? 'selected' : ''}>Giãn 1.2</option>
          <option value="1.65" ${ps.lineHeight === '1.65' ? 'selected' : ''}>Giãn 1.5</option>
          <option value="2.0" ${ps.lineHeight === '2.0' ? 'selected' : ''}>Giãn 2.0</option>
        </select>
      </div>

      <div class="toolbar-row2">
        <button class="tb-btn" data-cmd="insertUnorderedList">• Danh sách</button>
        <button class="tb-btn" data-cmd="insertOrderedList">1. Đánh số</button>
        <button class="tb-btn" id="wImgBtn">🖼 Chèn ảnh</button>
        <input type="file" id="wImgInput" accept="image/*" hidden>
        <button class="tb-btn" id="wLinkBtn">🔗 Liên kết</button>
        <button class="tb-btn" data-cmd="insertHorizontalRule">― Đường kẻ</button>
        <div class="sep" style="width:1px;height:18px;background:#cbd5e1;"></div>
        <button class="tb-btn" id="wInsTable">▦ Chèn bảng</button>
        <button class="tb-btn" id="wAddRow">+Dòng</button>
        <button class="tb-btn" id="wDelRow">-Dòng</button>
        <button class="tb-btn" id="wAddCol">+Cột</button>
        <button class="tb-btn" id="wDelCol">-Cột</button>
        <div class="sep" style="width:1px;height:18px;background:#cbd5e1;"></div>
        <select class="tb-select" id="wMargin" title="Lề trang">
          <option value="narrow" ${ps.margin === 'narrow' ? 'selected' : ''}>Lề hẹp</option>
          <option value="normal" ${ps.margin === 'normal' ? 'selected' : ''}>Lề thường</option>
          <option value="wide" ${ps.margin === 'wide' ? 'selected' : ''}>Lề rộng</option>
        </select>
        <label class="tb-label"><input type="checkbox" id="wShowPageNum" ${ps.showPageNum ? 'checked' : ''}> Số trang</label>
        <button class="tb-btn" id="wFindToggle">🔍 Tìm & Thay thế</button>
        <button class="tb-btn" data-cmd="removeFormat">✕ Xóa kiểu</button>
      </div>

      <div class="find-bar" id="wFindBar">
        <input type="text" id="wFindInput" placeholder="Tìm kiếm..." />
        <input type="text" id="wReplaceInput" placeholder="Thay thế bằng..." />
        <button class="btn btn-sm" id="wFindNextBtn">Tìm tiếp</button>
        <button class="btn btn-sm" id="wReplaceOneBtn">Thay thế</button>
        <button class="btn btn-sm btn-primary" id="wReplaceAllBtn">Thay tất cả</button>
        <span id="wFindMsg" style="color:#64748b;"></span>
        <button class="tb-btn" id="wFindClose" style="margin-left:auto;">✕</button>
      </div>

      <div class="word-scroll">
        <div class="word-sheet">
          <div class="word-header-area">
            <input class="word-hf-input" id="wHeaderInput" placeholder="Nhập đầu trang (Header)..." />
            <span>${ctx.getAuthor()}</span>
          </div>
          <div class="word-page" id="wordPage" contenteditable="true"></div>
          <div class="word-footer-area">
            <input class="word-hf-input" id="wFooterInput" placeholder="Nhập chân trang (Footer)..." />
            <span id="wPageNumLabel">${ps.showPageNum ? 'Trang 1' : ''}</span>
          </div>
        </div>
      </div>

      <div class="statusbar">
        <span id="wordStats">0 từ • 0 ký tự</span>
        <span>Ctrl+F: Tìm kiếm • Định dạng xuất: Microsoft Word (.docx)</span>
      </div>
    `;

    const page = document.getElementById('wordPage');
    const stats = document.getElementById('wordStats');
    const headerInp = document.getElementById('wHeaderInput');
    const footerInp = document.getElementById('wFooterInput');
    const pageNumLabel = document.getElementById('wPageNumLabel');
    const findBar = document.getElementById('wFindBar');

    page.innerHTML = doc.content || '<p></p>';
    page.style.padding = MARGINS[ps.margin] || MARGINS.normal;
    page.style.lineHeight = ps.lineHeight || '1.65';
    headerInp.value = ps.header || '';
    footerInp.value = ps.footer || '';

    function sync() {
      doc.content = page.innerHTML;
      const text = (page.innerText || '').trim();
      const words = text ? text.split(/\s+/).length : 0;
      stats.textContent = `${words} từ • ${text.length} ký tự`;
      ctx.scheduleSave();
    }
    sync();

    page.addEventListener('input', sync);

    headerInp.addEventListener('input', () => { ps.header = headerInp.value; ctx.scheduleSave(); });
    footerInp.addEventListener('input', () => { ps.footer = footerInp.value; ctx.scheduleSave(); });

    container.querySelectorAll('[data-cmd]').forEach(btn => {
      btn.addEventListener('click', () => {
        page.focus();
        document.execCommand(btn.dataset.cmd, false, null);
        sync();
      });
    });

    document.getElementById('wBlock').addEventListener('change', (e) => {
      page.focus();
      document.execCommand('formatBlock', false, `<${e.target.value}>`);
      sync();
    });
    document.getElementById('wFont').addEventListener('change', (e) => {
      page.focus();
      document.execCommand('fontName', false, e.target.value);
      sync();
    });
    document.getElementById('wSize').addEventListener('change', (e) => {
      page.focus();
      document.execCommand('fontSize', false, e.target.value);
      sync();
    });
    document.getElementById('wForeColor').addEventListener('input', (e) => {
      page.focus();
      document.execCommand('foreColor', false, e.target.value);
      sync();
    });
    document.getElementById('wBgColor').addEventListener('input', (e) => {
      page.focus();
      document.execCommand('hiliteColor', false, e.target.value);
      sync();
    });
    document.getElementById('wLineHeight').addEventListener('change', (e) => {
      ps.lineHeight = e.target.value;
      page.style.lineHeight = ps.lineHeight;
      ctx.scheduleSave();
    });
    document.getElementById('wMargin').addEventListener('change', (e) => {
      ps.margin = e.target.value;
      page.style.padding = MARGINS[ps.margin] || MARGINS.normal;
      ctx.scheduleSave();
    });
    document.getElementById('wShowPageNum').addEventListener('change', (e) => {
      ps.showPageNum = e.target.checked;
      pageNumLabel.textContent = ps.showPageNum ? 'Trang 1' : '';
      ctx.scheduleSave();
    });

    // Image insert (embeds as dataURL -> also embedded in .docx!)
    const imgInput = document.getElementById('wImgInput');
    document.getElementById('wImgBtn').addEventListener('click', () => imgInput.click());
    imgInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      e.target.value = '';
      const reader = new FileReader();
      reader.onload = () => {
        page.focus();
        document.execCommand('insertHTML', false, `<img src="${reader.result}" alt="image" style="max-width:480px;"><p></p>`);
        sync();
      };
      reader.readAsDataURL(file);
    });

    // Link insert
    document.getElementById('wLinkBtn').addEventListener('click', () => {
      const url = prompt('Nhập địa chỉ liên kết (URL):', 'https://');
      if (!url) return;
      page.focus();
      document.execCommand('createLink', false, url);
      sync();
    });

    // Table operations
    function getActiveTableCell() {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return null;
      let node = sel.anchorNode;
      while (node && node !== page) {
        if (node.nodeType === 1 && (node.tagName === 'TD' || node.tagName === 'TH')) return node;
        node = node.parentNode;
      }
      return null;
    }

    document.getElementById('wInsTable').addEventListener('click', () => {
      page.focus();
      document.execCommand('insertHTML', false,
        '<table><tr><th>Cột 1</th><th>Cột 2</th><th>Cột 3</th></tr><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr></table><p></p>');
      sync();
    });

    document.getElementById('wAddRow').addEventListener('click', () => {
      const cell = getActiveTableCell();
      if (!cell) return alert('Hãy đặt con trỏ vào bên trong một ô của bảng trước.');
      const tr = cell.parentElement;
      const newTr = document.createElement('tr');
      for (let i = 0; i < tr.children.length; i++) {
        const td = document.createElement('td');
        td.innerHTML = '&nbsp;';
        newTr.appendChild(td);
      }
      tr.after(newTr);
      sync();
    });

    document.getElementById('wDelRow').addEventListener('click', () => {
      const cell = getActiveTableCell();
      if (!cell) return alert('Hãy đặt con trỏ vào dòng cần xóa.');
      const tr = cell.parentElement;
      const table = tr.closest('table');
      if (table.rows.length <= 1) table.remove();
      else tr.remove();
      sync();
    });

    document.getElementById('wAddCol').addEventListener('click', () => {
      const cell = getActiveTableCell();
      if (!cell) return alert('Hãy đặt con trỏ vào một ô trong bảng.');
      const idx = cell.cellIndex;
      const table = cell.closest('table');
      for (const row of table.rows) {
        const tag = row.cells[idx]?.tagName === 'TH' ? 'th' : 'td';
        const el = document.createElement(tag);
        el.innerHTML = '&nbsp;';
        if (row.cells[idx]) row.cells[idx].after(el);
        else row.appendChild(el);
      }
      sync();
    });

    document.getElementById('wDelCol').addEventListener('click', () => {
      const cell = getActiveTableCell();
      if (!cell) return alert('Hãy đặt con trỏ vào cột cần xóa.');
      const idx = cell.cellIndex;
      const table = cell.closest('table');
      for (const row of table.rows) {
        if (row.cells.length <= 1) { table.remove(); break; }
        if (row.cells[idx]) row.cells[idx].remove();
      }
      sync();
    });

    // Find & Replace
    const findInput = document.getElementById('wFindInput');
    const replaceInput = document.getElementById('wReplaceInput');
    const findMsg = document.getElementById('wFindMsg');

    function openFind() {
      findBar.classList.add('open');
      findInput.focus();
      findInput.select();
    }
    document.getElementById('wFindToggle').addEventListener('click', openFind);
    document.getElementById('wFindClose').addEventListener('click', () => findBar.classList.remove('open'));

    document.getElementById('wFindNextBtn').addEventListener('click', () => {
      const q = findInput.value;
      if (!q) return;
      const ok = window.find(q, false, false, true);
      findMsg.textContent = ok ? '' : 'Không tìm thấy';
    });

    function replaceInTextNodes(root, search, rep, all) {
      let count = 0;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) nodes.push(n);
      for (const node of nodes) {
        if (!node.nodeValue.includes(search)) continue;
        if (all) {
          const parts = node.nodeValue.split(search);
          count += parts.length - 1;
          node.nodeValue = parts.join(rep);
        } else {
          node.nodeValue = node.nodeValue.replace(search, rep);
          count = 1;
          break;
        }
      }
      return count;
    }

    document.getElementById('wReplaceOneBtn').addEventListener('click', () => {
      const q = findInput.value;
      if (!q) return;
      const c = replaceInTextNodes(page, q, replaceInput.value, false);
      findMsg.textContent = c ? 'Đã thay 1 vị trí' : 'Không tìm thấy';
      if (c) sync();
    });

    document.getElementById('wReplaceAllBtn').addEventListener('click', () => {
      const q = findInput.value;
      if (!q) return;
      const c = replaceInTextNodes(page, q, replaceInput.value, true);
      findMsg.textContent = `Đã thay ${c} vị trí`;
      if (c) sync();
    });

    page.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h')) {
        e.preventDefault();
        openFind();
      }
    });
  }

  global.WordModule = { renderWordEditor };
})(window);
