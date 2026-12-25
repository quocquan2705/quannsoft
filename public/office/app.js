(function () {
  'use strict';

  const STORAGE_KEY = 'personal_office_docs_v1';
  const AUTHOR_KEY = 'personal_office_author_v1';
  const IDB_NAME = 'PersonalOfficeDB';
  const IDB_STORE = 'state';

  let author = localStorage.getItem(AUTHOR_KEY) || '';
  let docs = [];
  let activeDocId = null;
  let saveTimer = null;

  const brandLogo = document.getElementById('brandLogo');
  const brandTitle = document.getElementById('brandTitle');
  const authorDisplay = document.getElementById('authorDisplay');
  const footerAuthor = document.getElementById('footerAuthor');
  const docTitleInput = document.getElementById('docTitleInput');
  const saveBadge = document.getElementById('saveBadge');
  const docListEl = document.getElementById('docList');
  const docCountEl = document.getElementById('docCount');
  const searchInput = document.getElementById('searchInput');
  const editorPane = document.getElementById('editorPane');
  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');
  const fileImportInput = document.getElementById('fileImportInput');
  const printBtn = document.getElementById('printBtn');
  const authorModal = document.getElementById('authorModal');
  const authorInput = document.getElementById('authorInput');

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // --- IndexedDB Storage (supports large embedded images, falls back to localStorage) ---
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('No IDB'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbSave(data) {
    try {
      const db = await openDB();
      await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(data, 'docs');
        tx.oncomplete = res;
        tx.onerror = rej;
      });
    } catch (_) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (__) {}
    }
  }

  async function dbLoad() {
    try {
      const db = await openDB();
      const val = await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get('docs');
        req.onsuccess = () => res(req.result);
        req.onerror = rej;
      });
      if (Array.isArray(val) && val.length) return val;
    } catch (_) {}

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    return createDefaultDocs();
  }

  function createDefaultDocs() {
    const now = Date.now();
    const sheet1 = ExcelModule.makeSheet('Chi tiêu');
    sheet1.rows[0] = ['Hạng mục', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Ghi chú', '', '', '', '', ''];
    sheet1.rows[1] = ['Cà phê', '15', '35000', '=B2*C2', '=IF(D2>500000,"Cao","Ổn")', '', '', '', '', ''];
    sheet1.rows[2] = ['Ăn trưa', '22', '45000', '=B3*C3', '=IF(D3>500000,"Cao","Ổn")', '', '', '', '', ''];
    sheet1.rows[3] = ['Internet', '1', '220000', '=B4*C4', '=IF(D4>500000,"Cao","Ổn")', '', '', '', '', ''];
    sheet1.rows[4] = ['Tổng cộng', '=SUM(B2:B4)', '', '=SUM(D2:D4)', '', '', '', '', '', ''];
    sheet1.styles['0,0'] = { bold: true, bg: '#e2e8f0' };
    sheet1.styles['0,1'] = { bold: true, bg: '#e2e8f0' };
    sheet1.styles['0,2'] = { bold: true, bg: '#e2e8f0' };
    sheet1.styles['0,3'] = { bold: true, bg: '#e2e8f0' };
    sheet1.styles['0,4'] = { bold: true, bg: '#e2e8f0' };
    sheet1.styles['4,0'] = { bold: true };
    sheet1.styles['4,3'] = { bold: true, fmt: 'currency', color: '#16a34a' };

    return [
      {
        id: uid(),
        type: 'word',
        title: 'Tài liệu Word đầu tiên',
        updatedAt: now,
        pageSettings: { margin: 'normal', lineHeight: '1.65', header: 'Tài liệu cá nhân', footer: '', showPageNum: true },
        content: '<h1>Xin chào! Bộ Office Cá Nhân bản đầy đủ</h1><p>Hỗ trợ <b>định dạng chữ</b>, màu nền, chèn ảnh, liên kết, bảng nâng cao, tìm &amp; thay thế (Ctrl+F), đầu trang / chân trang và xuất file <b>.docx</b> chuẩn.</p>'
      },
      {
        id: uid(),
        type: 'excel',
        title: 'Bảng tính chi tiêu mẫu',
        updatedAt: now - 1000,
        activeSheet: 0,
        sheets: [sheet1, ExcelModule.makeSheet('Tổng hợp')]
      },
      {
        id: uid(),
        type: 'pptx',
        title: 'Bài thuyết trình mẫu',
        updatedAt: now - 2000,
        slides: [
          PptxModule.makeDefaultSlide('BÀI THUYẾT TRÌNH CỦA TÔI', 'Kéo thả tự do văn bản, ảnh, hình khối, bảng & biểu đồ.\nXuất file .pptx mang tên tác giả của bạn.', 'navy', true),
          PptxModule.makeDefaultSlide('Tính năng nổi bật', '• Chèn & kéo thả khung tự do\n• Hiệu ứng chuyển slide Fade / Slide / Zoom\n• Ghi chú diễn giả (Speaker Notes)', 'light', false)
        ]
      }
    ];
  }

  function getActiveDoc() {
    return docs.find(d => d.id === activeDocId) || null;
  }

  function getAuthor() {
    return author.trim() || 'Của Tôi';
  }

  function scheduleSave() {
    saveBadge.textContent = 'Đang lưu...';
    const doc = getActiveDoc();
    if (doc) doc.updatedAt = Date.now();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await dbSave(docs);
      saveBadge.textContent = '✓ Đã tự động lưu';
      renderSidebar();
    }, 300);
  }

  function updateAuthorUI() {
    const name = getAuthor();
    document.title = `${name} Office`;
    brandTitle.textContent = `${name} Office`;
    brandLogo.textContent = name.charAt(0).toUpperCase();
    authorDisplay.textContent = name;
    footerAuthor.textContent = `Tác giả: ${name}`;
  }

  function openAuthorModal() {
    authorInput.value = author;
    authorModal.classList.add('open');
    setTimeout(() => authorInput.focus(), 50);
  }

  function saveAuthor() {
    author = authorInput.value.trim() || 'Của Tôi';
    localStorage.setItem(AUTHOR_KEY, author);
    updateAuthorUI();
    authorModal.classList.remove('open');
    renderEditor();
  }

  function renderSidebar() {
    const q = searchInput.value.trim().toLowerCase();
    const filtered = docs
      .filter(d => !q || (d.title || '').toLowerCase().includes(q))
      .sort((a, b) => b.updatedAt - a.updatedAt);

    docCountEl.textContent = `${docs.length} tệp`;
    docListEl.innerHTML = '';

    for (const d of filtered) {
      const el = document.createElement('div');
      el.className = 'doc-item' + (d.id === activeDocId ? ' active' : '');
      const letter = d.type === 'word' ? 'W' : d.type === 'excel' ? 'X' : 'P';
      const dateStr = new Date(d.updatedAt).toLocaleString('vi-VN', {
        hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'
      });
      el.innerHTML = `
        <div class="doc-badge ${d.type}">${letter}</div>
        <div class="doc-meta">
          <div class="doc-name"></div>
          <div class="doc-date">${dateStr}</div>
        </div>
        <button class="doc-del" title="Xóa tài liệu">✕</button>
      `;
      el.querySelector('.doc-name').textContent = d.title || 'Không tên';
      el.addEventListener('click', (e) => {
        if (e.target.classList.contains('doc-del')) return;
        activeDocId = d.id;
        renderSidebar();
        renderEditor();
      });
      el.querySelector('.doc-del').addEventListener('click', async () => {
        if (!confirm(`Xóa "${d.title}"?`)) return;
        docs = docs.filter(x => x.id !== d.id);
        if (activeDocId === d.id) activeDocId = docs[0] ? docs[0].id : null;
        await dbSave(docs);
        renderSidebar();
        renderEditor();
      });
      docListEl.appendChild(el);
    }
  }

  function createDoc(type) {
    const labels = { word: 'Văn bản mới', excel: 'Bảng tính mới', pptx: 'Trình chiếu mới' };
    const doc = { id: uid(), type, title: labels[type], updatedAt: Date.now() };
    if (type === 'word') {
      doc.pageSettings = { margin: 'normal', lineHeight: '1.65', header: '', footer: '', showPageNum: true };
      doc.content = '<h1>Tiêu đề tài liệu</h1><p>Nhập nội dung tại đây...</p>';
    } else if (type === 'excel') {
      doc.activeSheet = 0;
      doc.sheets = [ExcelModule.makeSheet('Sheet1')];
    } else if (type === 'pptx') {
      doc.slides = [PptxModule.makeDefaultSlide('Tiêu đề bài trình chiếu', 'Phụ đề hoặc tên tác giả', 'light', true)];
    }
    docs.unshift(doc);
    activeDocId = doc.id;
    scheduleSave();
    renderSidebar();
    renderEditor();
  }

  const editorCtx = { scheduleSave, getAuthor };

  function renderEditor() {
    const doc = getActiveDoc();
    if (!doc) {
      docTitleInput.value = '';
      editorPane.innerHTML = '<div style="margin:auto;color:#64748b">Chọn hoặc tạo mới tài liệu Word, Excel hoặc PowerPoint ở cột trái.</div>';
      return;
    }
    docTitleInput.value = doc.title || '';
    const ext = doc.type === 'word' ? '.docx' : doc.type === 'excel' ? '.xlsx' : '.pptx';
    exportBtn.textContent = `⬇ Xuất ${ext}`;

    if (doc.type === 'word') WordModule.renderWordEditor(editorPane, doc, editorCtx);
    else if (doc.type === 'excel') ExcelModule.renderExcelEditor(editorPane, doc, editorCtx);
    else if (doc.type === 'pptx') PptxModule.renderPptxEditor(editorPane, doc, editorCtx);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  exportBtn.addEventListener('click', () => {
    const doc = getActiveDoc();
    if (!doc) return;
    const safeName = (doc.title || 'tai-lieu').replace(/[\\/:*?"<>|]/g, '_');
    const creator = getAuthor();
    if (doc.type === 'word') {
      const blob = PersonalOOXML.exportDocx({ title: doc.title, author: creator, html: doc.content, pageSettings: doc.pageSettings });
      downloadBlob(blob, `${safeName}.docx`);
    } else if (doc.type === 'excel') {
      ExcelModule.normalizeExcelDoc(doc);
      const blob = PersonalOOXML.exportXlsx({ title: doc.title, author: creator, sheets: doc.sheets });
      downloadBlob(blob, `${safeName}.xlsx`);
    } else if (doc.type === 'pptx') {
      PptxModule.normalizePptxDoc(doc);
      const blob = PersonalOOXML.exportPptx({ title: doc.title, author: creator, slides: doc.slides });
      downloadBlob(blob, `${safeName}.pptx`);
    }
  });

  importBtn.addEventListener('click', () => fileImportInput.click());
  fileImportInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    const ext = file.name.split('.').pop().toLowerCase();
    const baseName = file.name.replace(/\.[^.]+$/, '');
    try {
      const buf = await file.arrayBuffer();
      let newDoc = null;
      if (ext === 'docx') {
        const html = await PersonalOOXML.importDocx(buf);
        newDoc = { id: uid(), type: 'word', title: baseName, updatedAt: Date.now(), content: html };
      } else if (ext === 'xlsx') {
        const res = await PersonalOOXML.importXlsx(buf);
        const sheets = Array.isArray(res.sheets)
          ? res.sheets.map(s => ExcelModule.makeSheet(s.name, s.rows))
          : [ExcelModule.makeSheet('Sheet1', res)];
        newDoc = { id: uid(), type: 'excel', title: baseName, updatedAt: Date.now(), activeSheet: 0, sheets };
      } else if (ext === 'pptx') {
        const slides = await PersonalOOXML.importPptx(buf);
        newDoc = { id: uid(), type: 'pptx', title: baseName, updatedAt: Date.now(), slides };
      } else {
        alert('Chỉ hỗ trợ file .docx, .xlsx hoặc .pptx');
        return;
      }
      docs.unshift(newDoc);
      activeDocId = newDoc.id;
      await dbSave(docs);
      renderSidebar();
      renderEditor();
    } catch (err) {
      alert('Không đọc được file: ' + err.message);
    }
  });

  printBtn.addEventListener('click', () => window.print());
  docTitleInput.addEventListener('input', () => {
    const doc = getActiveDoc();
    if (!doc) return;
    doc.title = docTitleInput.value;
    scheduleSave();
  });
  searchInput.addEventListener('input', renderSidebar);
  document.getElementById('newWordBtn').addEventListener('click', () => createDoc('word'));
  document.getElementById('newExcelBtn').addEventListener('click', () => createDoc('excel'));
  document.getElementById('newPptxBtn').addEventListener('click', () => createDoc('pptx'));
  document.getElementById('authorBtn').addEventListener('click', openAuthorModal);
  document.getElementById('cancelAuthorBtn').addEventListener('click', () => authorModal.classList.remove('open'));
  document.getElementById('saveAuthorBtn').addEventListener('click', saveAuthor);
  authorInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveAuthor(); });

  // Presentation controls
  document.getElementById('prevSlideBtn').addEventListener('click', () => PptxModule.stepPresent(-1));
  document.getElementById('nextSlideBtn').addEventListener('click', () => PptxModule.stepPresent(1));
  document.getElementById('exitPresentBtn').addEventListener('click', () => PptxModule.stopPresentation());
  window.addEventListener('keydown', (e) => {
    if (!document.getElementById('presentOverlay').classList.contains('open')) return;
    if (e.key === 'Escape') PptxModule.stopPresentation();
    else if (e.key === 'ArrowRight' || e.key === ' ') PptxModule.stepPresent(1);
    else if (e.key === 'ArrowLeft') PptxModule.stepPresent(-1);
  });

  // Boot
  (async function init() {
    updateAuthorUI();
    docs = await dbLoad();
    activeDocId = docs[0] ? docs[0].id : null;
    renderSidebar();
    renderEditor();
    if (!localStorage.getItem(AUTHOR_KEY)) openAuthorModal();
  })();
})();
