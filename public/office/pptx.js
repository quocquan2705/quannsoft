(function (global) {
  'use strict';

  const THEMES = {
    light: { name: 'Sáng tối giản', bg: '#FFFFFF', textColor: '#1E293B', accent: '#2563EB' },
    dark: { name: 'Tối hiện đại', bg: '#0F172A', textColor: '#E2E8F0', accent: '#38BDF8' },
    navy: { name: 'Xanh doanh nghiệp', bg: '#1E3A8A', textColor: '#EFF6FF', accent: '#FBBF24' },
    warm: { name: 'Ấm áp giấy kem', bg: '#FFFBEB', textColor: '#451A03', accent: '#D97706' }
  };

  function elId() {
    return 'el_' + Math.random().toString(36).slice(2, 9);
  }

  function makeDefaultSlide(title, body, themeKey, isCover) {
    const th = THEMES[themeKey || 'light'];
    return {
      bg: th.bg,
      transition: 'fade',
      notes: '',
      elements: [
        {
          id: elId(), type: 'text',
          x: 60, y: isCover ? 150 : 36, w: 760, h: isCover ? 90 : 72,
          text: title || 'Tiêu đề Slide',
          font: 'Segoe UI', size: isCover ? 40 : 30, bold: true, italic: false,
          color: th.accent, bg: 'transparent', align: isCover ? 'center' : 'left'
        },
        {
          id: elId(), type: 'text',
          x: 60, y: isCover ? 260 : 128, w: 760, h: isCover ? 110 : 290,
          text: body || '• Ý chính 1\n• Ý chính 2',
          font: 'Segoe UI', size: 20, bold: false, italic: false,
          color: th.textColor, bg: 'transparent', align: isCover ? 'center' : 'left'
        }
      ]
    };
  }

  function normalizePptxDoc(doc) {
    if (!doc.slides || !doc.slides.length) {
      doc.slides = [makeDefaultSlide('BÀI THUYẾT TRÌNH CỦA TÔI', 'Nhấp vào khung để chỉnh sửa hoặc kéo thả tự do.', 'navy', true)];
      return;
    }
    // Migrate v1 slides ({title, body}) to v2 elements
    doc.slides = doc.slides.map(s => {
      if (Array.isArray(s.elements)) {
        if (!s.transition) s.transition = 'fade';
        if (s.notes == null) s.notes = '';
        return s;
      }
      const isCover = s.layout === 'cover';
      return {
        bg: s.bg || '#FFFFFF',
        transition: 'fade',
        notes: '',
        elements: [
          {
            id: elId(), type: 'text', x: 60, y: isCover ? 150 : 36, w: 760, h: 80,
            text: s.title || '', font: 'Segoe UI', size: isCover ? 40 : 30, bold: true, italic: false,
            color: s.accent || '#2563EB', bg: 'transparent', align: isCover ? 'center' : 'left'
          },
          {
            id: elId(), type: 'text', x: 60, y: isCover ? 250 : 130, w: 760, h: 280,
            text: s.body || '', font: 'Segoe UI', size: 20, bold: false, italic: false,
            color: s.textColor || '#1E293B', bg: 'transparent', align: isCover ? 'center' : 'left'
          }
        ]
      };
    });
  }

  function renderChartToDataUrl(labels, values) {
    const c = document.createElement('canvas');
    c.width = 480; c.height = 280;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    const colors = ['#2563eb', '#16a34a', '#ea580c', '#8b5cf6', '#06b6d4', '#eab308'];
    const maxV = Math.max(...values, 1);
    const padL = 44, padB = 38, padT = 24, padR = 20;
    const cw = c.width - padL - padR, ch = c.height - padT - padB;
    ctx.strokeStyle = '#cbd5e1';
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, c.height - padB); ctx.lineTo(c.width - padR, c.height - padB); ctx.stroke();
    const step = cw / Math.max(values.length, 1);
    const bw = Math.max(18, step * 0.58);
    values.forEach((v, i) => {
      const bh = (Math.max(0, v) / maxV) * ch;
      const x = padL + i * step + (step - bw) / 2;
      const y = c.height - padB - bh;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, bw, bh);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px Segoe UI';
      ctx.fillText(String(v), x + bw / 4, y - 6);
      ctx.font = '12px Segoe UI';
      ctx.fillText(String(labels[i] || ''), x, c.height - 14);
    });
    return c.toDataURL('image/png');
  }

  let activeSlideIdx = 0;
  let selectedElId = null;
  let presentIdx = 0;

  function renderElementDOM(el, editable, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'slide-el' + (editable && el.id === selectedElId ? ' selected' : '');
    wrap.dataset.id = el.id;
    wrap.style.left = el.x + 'px';
    wrap.style.top = el.y + 'px';
    wrap.style.width = el.w + 'px';
    wrap.style.height = el.h + 'px';

    if (el.type === 'text') {
      wrap.style.background = el.bg || 'transparent';
      const inner = document.createElement('div');
      inner.className = 'slide-el-content';
      inner.contentEditable = editable ? 'true' : 'false';
      inner.style.fontFamily = el.font || 'Segoe UI';
      inner.style.fontSize = (el.size || 20) + 'px';
      inner.style.fontWeight = el.bold ? '700' : '400';
      inner.style.fontStyle = el.italic ? 'italic' : 'normal';
      inner.style.color = el.color || '#1E293B';
      inner.style.textAlign = el.align || 'left';
      inner.innerText = el.text || '';
      if (editable) {
        inner.addEventListener('input', () => { el.text = inner.innerText; onChange(false); });
      }
      wrap.appendChild(inner);
    } else if (el.type === 'shape') {
      if (el.shape === 'rect') {
        wrap.style.background = el.bg || '#2563EB';
        wrap.style.borderRadius = '8px';
      } else if (el.shape === 'circle') {
        wrap.style.background = el.bg || '#16A34A';
        wrap.style.borderRadius = '50%';
      } else if (el.shape === 'arrow') {
        wrap.innerHTML = `<svg viewBox="0 0 100 50" preserveAspectRatio="none" style="width:100%;height:100%;"><polygon points="0,15 65,15 65,0 100,25 65,50 65,35 0,35" fill="${el.bg || '#EA580C'}"/></svg>`;
      }
      if (el.shape !== 'arrow') {
        const inner = document.createElement('div');
        inner.className = 'slide-el-content';
        inner.contentEditable = editable ? 'true' : 'false';
        inner.style.display = 'grid';
        inner.style.placeItems = 'center';
        inner.style.color = el.color || '#FFFFFF';
        inner.style.fontSize = (el.size || 16) + 'px';
        inner.style.fontWeight = el.bold ? '700' : '600';
        inner.innerText = el.text || '';
        if (editable) inner.addEventListener('input', () => { el.text = inner.innerText; onChange(false); });
        wrap.appendChild(inner);
      }
    } else if (el.type === 'image' || el.type === 'chart') {
      const img = document.createElement('img');
      img.src = el.src;
      wrap.appendChild(img);
    } else if (el.type === 'table') {
      const tbl = document.createElement('table');
      (el.rows || [['Cột 1', 'Cột 2'], ['A', '100']]).forEach((row, r) => {
        const tr = document.createElement('tr');
        row.forEach((cell, c) => {
          const td = document.createElement(r === 0 ? 'th' : 'td');
          td.contentEditable = editable ? 'true' : 'false';
          td.textContent = cell;
          if (editable) {
            td.addEventListener('input', () => { el.rows[r][c] = td.textContent; onChange(false); });
          }
          tr.appendChild(td);
        });
        tbl.appendChild(tr);
      });
      wrap.appendChild(tbl);
    }

    if (editable) {
      const handle = document.createElement('div');
      handle.className = 'resize-handle';
      wrap.appendChild(handle);
    }
    return wrap;
  }

  function renderPptxEditor(container, doc, ctx) {
    normalizePptxDoc(doc);
    if (activeSlideIdx >= doc.slides.length) activeSlideIdx = doc.slides.length - 1;
    const slide = doc.slides[activeSlideIdx];
    const selEl = slide.elements.find(e => e.id === selectedElId) || null;

    container.innerHTML = `
      <div class="toolbar">
        <button class="tb-btn" id="pAddSlide">+ Slide</button>
        <button class="tb-btn" id="pDupSlide">⧉ Nhân đôi</button>
        <button class="tb-btn" id="pMoveUp" title="Đưa slide lên">▲</button>
        <button class="tb-btn" id="pMoveDown" title="Đưa slide xuống">▼</button>
        <button class="tb-btn btn-danger" id="pDelSlide">✕ Xóa</button>
        <div class="sep"></div>
        <button class="tb-btn" id="pAddText">+ Chữ</button>
        <button class="tb-btn" id="pAddImg">+ Ảnh</button>
        <input type="file" id="pImgInput" accept="image/*" hidden>
        <button class="tb-btn" id="pAddRect">▭ Chữ nhật</button>
        <button class="tb-btn" id="pAddCircle">◯ Tròn</button>
        <button class="tb-btn" id="pAddArrow">➜ Mũi tên</button>
        <button class="tb-btn" id="pAddTable">▦ Bảng</button>
        <button class="tb-btn" id="pAddChart">📊 Biểu đồ</button>
        <div class="sep"></div>
        <select class="tb-select" id="pTheme">
          <option value="">Đổi nền...</option>
          ${Object.entries(THEMES).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('')}
        </select>
        <select class="tb-select" id="pTrans" title="Hiệu ứng chuyển slide">
          <option value="none" ${slide.transition === 'none' ? 'selected' : ''}>Hiệu ứng: Không</option>
          <option value="fade" ${slide.transition === 'fade' ? 'selected' : ''}>Hiệu ứng: Mờ dần (Fade)</option>
          <option value="slide" ${slide.transition === 'slide' ? 'selected' : ''}>Hiệu ứng: Trượt (Slide)</option>
          <option value="zoom" ${slide.transition === 'zoom' ? 'selected' : ''}>Hiệu ứng: Phóng to (Zoom)</option>
        </select>
        <button class="btn btn-sm btn-primary" id="pPresent" style="margin-left:auto;">▶ Trình chiếu</button>
      </div>

      <div class="toolbar-row2" id="pPropBar">
        <span style="color:#64748b;">Khung đang chọn:</span>
        <select class="tb-select" id="pElFont" ${!selEl ? 'disabled' : ''}>
          <option value="Segoe UI">Segoe UI</option>
          <option value="Arial">Arial</option>
          <option value="Times New Roman">Times New Roman</option>
          <option value="Georgia">Georgia</option>
        </select>
        <input type="number" id="pElSize" min="10" max="80" value="${selEl?.size || 20}" style="width:56px;padding:3px;border:1px solid #cbd5e1;border-radius:5px;" ${!selEl ? 'disabled' : ''}>
        <button class="tb-btn ${selEl?.bold ? 'active' : ''}" id="pElBold" ${!selEl ? 'disabled' : ''}><b>B</b></button>
        <button class="tb-btn ${selEl?.italic ? 'active' : ''}" id="pElItalic" ${!selEl ? 'disabled' : ''}><i>I</i></button>
        <label class="tb-label">Chữ<input type="color" class="tb-color" id="pElColor" value="${selEl?.color && selEl.color.startsWith('#') ? selEl.color : '#1e293b'}" ${!selEl ? 'disabled' : ''}></label>
        <label class="tb-label">Nền<input type="color" class="tb-color" id="pElBg" value="${selEl?.bg && selEl.bg.startsWith('#') ? selEl.bg : '#2563eb'}" ${!selEl ? 'disabled' : ''}></label>
        <button class="tb-btn" data-palign="left" ${!selEl ? 'disabled' : ''}>⯇</button>
        <button class="tb-btn" data-palign="center" ${!selEl ? 'disabled' : ''}>☰</button>
        <button class="tb-btn" data-palign="right" ${!selEl ? 'disabled' : ''}>⯈</button>
        <button class="tb-btn btn-danger" id="pDelEl" ${!selEl ? 'disabled' : ''}>🗑 Xóa khung</button>
      </div>

      <div class="pptx-layout">
        <div class="slide-strip" id="slideStrip"></div>
        <div class="slide-center">
          <div class="slide-stage-wrap">
            <div class="slide-stage" id="slideStage" style="background:${slide.bg};"></div>
          </div>
          <div class="slide-notes-box">
            <label>Ghi chú diễn giả (Speaker Notes) — Slide ${activeSlideIdx + 1}</label>
            <textarea id="pNotes" placeholder="Nhập ghi chú thuyết trình cho slide này..."></textarea>
          </div>
        </div>
      </div>

      <div class="statusbar">
        <span>Slide ${activeSlideIdx + 1} / ${doc.slides.length} • Kéo viền để di chuyển, kéo góc phải dưới để đổi kích thước</span>
        <span>Định dạng xuất: Microsoft PowerPoint (.pptx)</span>
      </div>
    `;

    const strip = document.getElementById('slideStrip');
    const stage = document.getElementById('slideStage');
    const notesEl = document.getElementById('pNotes');
    notesEl.value = slide.notes || '';
    if (selEl && selEl.font) document.getElementById('pElFont').value = selEl.font;

    // Render thumbnails
    doc.slides.forEach((s, i) => {
      const th = document.createElement('div');
      th.className = 'slide-thumb' + (i === activeSlideIdx ? ' active' : '');
      th.style.background = s.bg;
      const firstText = s.elements.find(e => e.type === 'text');
      th.innerHTML = `<span class="slide-thumb-num">${i + 1}</span><div class="slide-thumb-title"></div>`;
      const titleDiv = th.querySelector('.slide-thumb-title');
      titleDiv.style.color = firstText?.color || '#1E293B';
      titleDiv.textContent = firstText?.text?.split('\n')[0] || `Slide ${i + 1}`;
      th.addEventListener('click', () => { activeSlideIdx = i; selectedElId = null; renderPptxEditor(container, doc, ctx); });
      strip.appendChild(th);
    });

    // Render stage elements + drag/resize
    function rerenderStage() {
      stage.innerHTML = '';
      slide.elements.forEach(el => {
        const node = renderElementDOM(el, true, () => ctx.scheduleSave());
        node.addEventListener('mousedown', (e) => {
          if (selectedElId !== el.id) {
            selectedElId = el.id;
            renderPptxEditor(container, doc, ctx);
            return;
          }
          // Resize
          if (e.target.classList.contains('resize-handle')) {
            e.preventDefault(); e.stopPropagation();
            const sx = e.clientX, sy = e.clientY, sw = el.w, sh = el.h;
            function onMove(ev) {
              el.w = Math.max(40, sw + (ev.clientX - sx));
              el.h = Math.max(30, sh + (ev.clientY - sy));
              node.style.width = el.w + 'px';
              node.style.height = el.h + 'px';
            }
            function onUp() { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); ctx.scheduleSave(); }
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
            return;
          }
          // Drag (skip if editing text directly inside contentEditable unless dragging border)
          if (e.target.isContentEditable && document.activeElement === e.target) return;
          const sx = e.clientX, sy = e.clientY, ox = el.x, oy = el.y;
          let moved = false;
          function onMove(ev) {
            const dx = ev.clientX - sx, dy = ev.clientY - sy;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
            if (!moved) return;
            el.x = Math.max(0, Math.min(840, ox + dx));
            el.y = Math.max(0, Math.min(460, oy + dy));
            node.style.left = el.x + 'px';
            node.style.top = el.y + 'px';
          }
          function onUp() {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (moved) ctx.scheduleSave();
          }
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        });
        stage.appendChild(node);
      });

      const footer = document.createElement('div');
      footer.className = 'slide-footer';
      footer.style.color = '#94A3B8';
      footer.textContent = `${ctx.getAuthor()} • Slide ${activeSlideIdx + 1} / ${doc.slides.length}`;
      stage.appendChild(footer);
    }
    rerenderStage();

    stage.addEventListener('mousedown', (e) => {
      if (e.target === stage && selectedElId) {
        selectedElId = null;
        renderPptxEditor(container, doc, ctx);
      }
    });

    notesEl.addEventListener('input', () => { slide.notes = notesEl.value; ctx.scheduleSave(); });

    // Slide actions
    document.getElementById('pAddSlide').addEventListener('click', () => {
      doc.slides.splice(activeSlideIdx + 1, 0, makeDefaultSlide(`Slide ${doc.slides.length + 1}`, '• Nội dung mới', 'light', false));
      activeSlideIdx++; selectedElId = null; ctx.scheduleSave(); renderPptxEditor(container, doc, ctx);
    });
    document.getElementById('pDupSlide').addEventListener('click', () => {
      const clone = JSON.parse(JSON.stringify(slide));
      clone.elements.forEach(e => e.id = elId());
      doc.slides.splice(activeSlideIdx + 1, 0, clone);
      activeSlideIdx++; selectedElId = null; ctx.scheduleSave(); renderPptxEditor(container, doc, ctx);
    });
    document.getElementById('pMoveUp').addEventListener('click', () => {
      if (activeSlideIdx === 0) return;
      [doc.slides[activeSlideIdx - 1], doc.slides[activeSlideIdx]] = [doc.slides[activeSlideIdx], doc.slides[activeSlideIdx - 1]];
      activeSlideIdx--; ctx.scheduleSave(); renderPptxEditor(container, doc, ctx);
    });
    document.getElementById('pMoveDown').addEventListener('click', () => {
      if (activeSlideIdx >= doc.slides.length - 1) return;
      [doc.slides[activeSlideIdx + 1], doc.slides[activeSlideIdx]] = [doc.slides[activeSlideIdx], doc.slides[activeSlideIdx + 1]];
      activeSlideIdx++; ctx.scheduleSave(); renderPptxEditor(container, doc, ctx);
    });
    document.getElementById('pDelSlide').addEventListener('click', () => {
      if (doc.slides.length <= 1) return alert('Cần giữ lại ít nhất 1 slide.');
      doc.slides.splice(activeSlideIdx, 1);
      activeSlideIdx = Math.max(0, activeSlideIdx - 1);
      selectedElId = null; ctx.scheduleSave(); renderPptxEditor(container, doc, ctx);
    });

    // Add elements
    function addEl(el) {
      slide.elements.push(el);
      selectedElId = el.id;
      ctx.scheduleSave();
      renderPptxEditor(container, doc, ctx);
    }
    document.getElementById('pAddText').addEventListener('click', () => addEl({
      id: elId(), type: 'text', x: 120, y: 180, w: 340, h: 80,
      text: 'Khung văn bản mới', font: 'Segoe UI', size: 22, bold: false, italic: false,
      color: '#1E293B', bg: 'transparent', align: 'left'
    }));
    const pImgInput = document.getElementById('pImgInput');
    document.getElementById('pAddImg').addEventListener('click', () => pImgInput.click());
    pImgInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      e.target.value = '';
      const reader = new FileReader();
      reader.onload = () => addEl({ id: elId(), type: 'image', x: 240, y: 120, w: 360, h: 240, src: reader.result });
      reader.readAsDataURL(file);
    });
    document.getElementById('pAddRect').addEventListener('click', () => addEl({
      id: elId(), type: 'shape', shape: 'rect', x: 160, y: 160, w: 200, h: 110, bg: '#2563EB', color: '#FFFFFF', text: 'Khối chữ nhật', size: 16, bold: true
    }));
    document.getElementById('pAddCircle').addEventListener('click', () => addEl({
      id: elId(), type: 'shape', shape: 'circle', x: 340, y: 160, w: 140, h: 140, bg: '#16A34A', color: '#FFFFFF', text: 'Tròn', size: 16, bold: true
    }));
    document.getElementById('pAddArrow').addEventListener('click', () => addEl({
      id: elId(), type: 'shape', shape: 'arrow', x: 260, y: 200, w: 180, h: 70, bg: '#EA580C'
    }));
    document.getElementById('pAddTable').addEventListener('click', () => addEl({
      id: elId(), type: 'table', x: 140, y: 160, w: 460, h: 160,
      rows: [['Mục', 'Quý 1', 'Quý 2'], ['Doanh thu', '120', '185'], ['Lợi nhuận', '45', '72']]
    }));
    document.getElementById('pAddChart').addEventListener('click', () => {
      const raw = prompt('Nhập dữ liệu biểu đồ (Tên:Số, cách nhau dấu phẩy):', 'Q1:40, Q2:65, Q3:55, Q4:90');
      if (!raw) return;
      const labels = [], values = [];
      raw.split(',').forEach(p => {
        const [k, v] = p.split(':');
        if (k && v && !isNaN(Number(v))) { labels.push(k.trim()); values.push(Number(v)); }
      });
      if (!values.length) return alert('Dữ liệu chưa đúng định dạng Tên:Số');
      addEl({ id: elId(), type: 'chart', x: 200, y: 120, w: 460, h: 270, src: renderChartToDataUrl(labels, values) });
    });

    document.getElementById('pTheme').addEventListener('change', (e) => {
      const th = THEMES[e.target.value];
      if (!th) return;
      slide.bg = th.bg;
      slide.elements.forEach((el, i) => {
        if (el.type === 'text') el.color = i === 0 ? th.accent : th.textColor;
      });
      ctx.scheduleSave();
      renderPptxEditor(container, doc, ctx);
    });
    document.getElementById('pTrans').addEventListener('change', (e) => {
      slide.transition = e.target.value;
      ctx.scheduleSave();
    });

    // Selected element property bar
    if (selEl) {
      const upd = () => { ctx.scheduleSave(); renderPptxEditor(container, doc, ctx); };
      document.getElementById('pElFont').addEventListener('change', (e) => { selEl.font = e.target.value; upd(); });
      document.getElementById('pElSize').addEventListener('change', (e) => { selEl.size = Number(e.target.value) || 18; upd(); });
      document.getElementById('pElBold').addEventListener('click', () => { selEl.bold = !selEl.bold; upd(); });
      document.getElementById('pElItalic').addEventListener('click', () => { selEl.italic = !selEl.italic; upd(); });
      document.getElementById('pElColor').addEventListener('input', (e) => { selEl.color = e.target.value; ctx.scheduleSave(); rerenderStage(); });
      document.getElementById('pElBg').addEventListener('input', (e) => { selEl.bg = e.target.value; ctx.scheduleSave(); rerenderStage(); });
      container.querySelectorAll('[data-palign]').forEach(btn => {
        btn.addEventListener('click', () => { selEl.align = btn.dataset.palign; upd(); });
      });
      document.getElementById('pDelEl').addEventListener('click', () => {
        slide.elements = slide.elements.filter(e => e.id !== selEl.id);
        selectedElId = null;
        upd();
      });
    }

    document.getElementById('pPresent').addEventListener('click', () => startPresentation(doc, ctx));
  }

  // ==================== FULLSCREEN PRESENTATION ====================
  let activePresDoc = null;
  let activePresCtx = null;

  function renderPresentSlide() {
    if (!activePresDoc) return;
    const overlay = document.getElementById('presentOverlay');
    const stage = document.getElementById('presentStage');
    const counter = document.getElementById('presentCounter');
    const slide = activePresDoc.slides[presentIdx];

    const scale = Math.min((window.innerWidth * 0.94) / 880, (window.innerHeight * 0.86) / 495);
    stage.style.transform = `scale(${scale})`;
    stage.style.background = slide.bg;
    stage.className = 'present-stage';
    void stage.offsetWidth;
    if (slide.transition === 'fade') stage.classList.add('tr-fade');
    else if (slide.transition === 'slide') stage.classList.add('tr-slide');
    else if (slide.transition === 'zoom') stage.classList.add('tr-zoom');

    stage.innerHTML = '';
    slide.elements.forEach(el => stage.appendChild(renderElementDOM(el, false, () => {})));
    const footer = document.createElement('div');
    footer.className = 'slide-footer';
    footer.style.color = '#94A3B8';
    footer.textContent = `${activePresCtx.getAuthor()} • ${presentIdx + 1} / ${activePresDoc.slides.length}`;
    stage.appendChild(footer);
    counter.textContent = `${presentIdx + 1} / ${activePresDoc.slides.length}`;
    overlay.classList.add('open');
  }

  function startPresentation(doc, ctx) {
    activePresDoc = doc;
    activePresCtx = ctx;
    presentIdx = activeSlideIdx;
    renderPresentSlide();
  }

  function stepPresent(delta) {
    if (!activePresDoc) return;
    presentIdx = Math.max(0, Math.min(activePresDoc.slides.length - 1, presentIdx + delta));
    renderPresentSlide();
  }

  function stopPresentation() {
    document.getElementById('presentOverlay').classList.remove('open');
    activePresDoc = null;
  }

  global.PptxModule = {
    renderPptxEditor,
    normalizePptxDoc,
    makeDefaultSlide,
    stepPresent,
    stopPresentation
  };
})(window);
