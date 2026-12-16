/* ==========================================================================
   이미지 갤러리 (깔끔한 순수 카드형 + 클릭 시 제목·내용·태그 상세 보기)
   ========================================================================== */
let tempGalImg = '';

function renderGallery(root) {
  const tags = ['전체', ...new Set((state.gallery || []).flatMap(g => g.tags || []))];
  const list = (state.gallery || []).filter(
    g => galleryTagFilter === '전체' || (g.tags || []).includes(galleryTagFilter)
  );

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🎨 이미지 갤러리 (${list.length})</div>
      <div class="btn-row">
        ${tags.map(t => `
          <button class="btn btn-sm ${galleryTagFilter === t ? 'btn-primary' : ''}" onclick="setGalleryFilter('${esc(t)}')">${esc(t)}</button>
        `).join('')}
        <button class="btn btn-primary btn-sm" onclick="openGalleryModal()">+ 이미지 올리기</button>
      </div>
    </div>

    ${list.length ? `
      <div class="gallery-card-grid">
        ${list.map(g => `
          <div class="gallery-clean-card" onclick="openGalleryDetail('${g.id}')">
            <img src="${g.image}" alt="${esc(g.title)}" loading="lazy" />
            <div class="gallery-card-hover">
              <div style="font-weight:700;font-size:0.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(g.title)}</div>
              ${g.date ? `<div style="font-size:0.72rem;opacity:0.82;margin-top:2px;">${esc(g.date)}</div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">등록된 이미지가 없습니다. 카드를 추가해 보세요!</div>`}
  `;
}

window.setGalleryFilter = (t) => {
  galleryTagFilter = t;
  renderAll();
};

window.openGalleryDetail = (id) => {
  const g = (state.gallery || []).find(x => x.id === id);
  if (!g) return;

  openModal(`
    <div class="section-bar">
      <div class="section-title">🖼️ ${esc(g.title || '제목 없음')}</div>
      <div class="btn-row">
        <button class="btn btn-sm btn-danger" onclick="deleteGallery('${g.id}')">삭제</button>
        <button class="btn btn-sm" onclick="closeModal()">닫기</button>
      </div>
    </div>

    <img
      src="${g.image}"
      alt="${esc(g.title)}"
      onclick="openLightbox('${g.image}', '${esc(g.title)}')"
      style="width:100%;max-height:56vh;object-fit:contain;border-radius:16px;background:rgba(0,0,0,0.04);display:block;margin:0 auto 14px;cursor:zoom-in;"
      title="클릭하면 원본 크기로 봅니다"
    />

    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${(g.tags || []).map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}
      </div>
      <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);">${esc(g.date || '')}</span>
    </div>

    <div class="glass-box" style="font-size:0.9rem;line-height:1.8;white-space:pre-wrap;">${esc(g.memo || '기록된 내용이 없습니다.')}</div>
  `, true);
};

window.openGalleryModal = () => {
  tempGalImg = '';
  openModal(`
    <div class="section-bar">
      <div class="section-title">갤러리 카드 추가</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div>
        <label class="form-label">이미지 파일 선택</label>
        <input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempGalImg = u)" />
      </div>
      <div>
        <label class="form-label">제목</label>
        <input class="input" id="gal_title" placeholder="그림 제목" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">날짜</label><input class="input" type="date" id="gal_date" value="${todayYMD()}" /></div>
        <div><label class="form-label">태그 (쉼표 구분)</label><input class="input" id="gal_tags" placeholder="연성, 커미션, 로그" /></div>
      </div>
      <div>
        <label class="form-label">설명 / 메모</label>
        <textarea class="textarea" id="gal_memo" placeholder="그림에 대한 메모나 코멘트를 적어보세요..."></textarea>
      </div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveGallery()">저장</button>
      </div>
    </div>
  `);
};

window.saveGallery = async () => {
  if (!tempGalImg) return showToast('이미지를 선택하세요.');
  state.gallery.unshift({
    id: uid('gal'),
    title: (document.getElementById('gal_title')?.value || '').trim() || '제목 없음',
    date: (document.getElementById('gal_date')?.value || '').trim(),
    tags: (document.getElementById('gal_tags')?.value || '').split(',').map(s => s.trim()).filter(Boolean),
    memo: (document.getElementById('gal_memo')?.value || '').trim(),
    image: tempGalImg
  });
  await saveState();
  closeModal();
  renderAll();
  showToast('갤러리에 추가되었습니다.');
};

window.deleteGallery = async (id) => {
  if (!confirm('이 이미지를 삭제할까요?')) return;
  state.gallery = state.gallery.filter(x => x.id !== id);
  await saveState();
  closeModal();
  renderAll();
};
/* ==========================================================================
   이미지 갤러리 (깔끔한 순수 카드형 + 클릭 시 제목·내용·태그 상세 보기)
   ========================================================================== */
let tempGalImg = '';

function renderGallery(root) {
  const tags = ['전체', ...new Set((state.gallery || []).flatMap(g => g.tags || []))];
  const list = (state.gallery || []).filter(
    g => galleryTagFilter === '전체' || (g.tags || []).includes(galleryTagFilter)
  );

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🎨 이미지 갤러리 (${list.length})</div>
      <div class="btn-row">
        ${tags.map(t => `
          <button class="btn btn-sm ${galleryTagFilter === t ? 'btn-primary' : ''}" onclick="setGalleryFilter('${esc(t)}')">${esc(t)}</button>
        `).join('')}
        <button class="btn btn-primary btn-sm" onclick="openGalleryModal()">+ 이미지 올리기</button>
      </div>
    </div>

    ${list.length ? `
      <div class="gallery-card-grid">
        ${list.map(g => `
          <div class="gallery-clean-card" onclick="openGalleryDetail('${g.id}')">
            <img src="${g.image}" alt="${esc(g.title)}" loading="lazy" />
            <div class="gallery-card-hover">
              <div style="font-weight:700;font-size:0.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(g.title)}</div>
              ${g.date ? `<div style="font-size:0.72rem;opacity:0.82;margin-top:2px;">${esc(g.date)}</div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">등록된 이미지가 없습니다. 카드를 추가해 보세요!</div>`}
  `;
}

window.setGalleryFilter = (t) => {
  galleryTagFilter = t;
  renderAll();
};

window.openGalleryDetail = (id) => {
  const g = (state.gallery || []).find(x => x.id === id);
  if (!g) return;

  openModal(`
    <div class="section-bar">
      <div class="section-title">🖼️ ${esc(g.title || '제목 없음')}</div>
      <div class="btn-row">
        <button class="btn btn-sm btn-danger" onclick="deleteGallery('${g.id}')">삭제</button>
        <button class="btn btn-sm" onclick="closeModal()">닫기</button>
      </div>
    </div>

    <img
      src="${g.image}"
      alt="${esc(g.title)}"
      onclick="openLightbox('${g.image}', '${esc(g.title)}')"
      style="width:100%;max-height:56vh;object-fit:contain;border-radius:16px;background:rgba(0,0,0,0.04);display:block;margin:0 auto 14px;cursor:zoom-in;"
      title="클릭하면 원본 크기로 봅니다"
    />

    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${(g.tags || []).map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}
      </div>
      <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);">${esc(g.date || '')}</span>
    </div>

    <div class="glass-box" style="font-size:0.9rem;line-height:1.8;white-space:pre-wrap;">${esc(g.memo || '기록된 내용이 없습니다.')}</div>
  `, true);
};

window.openGalleryModal = () => {
  tempGalImg = '';
  openModal(`
    <div class="section-bar">
      <div class="section-title">갤러리 카드 추가</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div>
        <label class="form-label">이미지 파일 선택</label>
        <input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempGalImg = u)" />
      </div>
      <div>
        <label class="form-label">제목</label>
        <input class="input" id="gal_title" placeholder="그림 제목" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">날짜</label><input class="input" type="date" id="gal_date" value="${todayYMD()}" /></div>
        <div><label class="form-label">태그 (쉼표 구분)</label><input class="input" id="gal_tags" placeholder="연성, 커미션, 로그" /></div>
      </div>
      <div>
        <label class="form-label">설명 / 메모</label>
        <textarea class="textarea" id="gal_memo" placeholder="그림에 대한 메모나 코멘트를 적어보세요..."></textarea>
      </div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveGallery()">저장</button>
      </div>
    </div>
  `);
};

window.saveGallery = async () => {
  if (!tempGalImg) return showToast('이미지를 선택하세요.');
  state.gallery.unshift({
    id: uid('gal'),
    title: (document.getElementById('gal_title')?.value || '').trim() || '제목 없음',
    date: (document.getElementById('gal_date')?.value || '').trim(),
    tags: (document.getElementById('gal_tags')?.value || '').split(',').map(s => s.trim()).filter(Boolean),
    memo: (document.getElementById('gal_memo')?.value || '').trim(),
    image: tempGalImg
  });
  await saveState();
  closeModal();
  renderAll();
  showToast('갤러리에 추가되었습니다.');
};

window.deleteGallery = async (id) => {
  if (!confirm('이 이미지를 삭제할까요?')) return;
  state.gallery = state.gallery.filter(x => x.id !== id);
  await saveState();
  closeModal();
  renderAll();
};