/* ==========================================================================
   이미지 갤러리
   ========================================================================== */
let tempGalImg = '';

function renderGallery(root) {
  const tags = ['전체', ...new Set(state.gallery.flatMap(g => g.tags || []))];
  const list = state.gallery.filter(g => galleryTagFilter === '전체' || (g.tags || []).includes(galleryTagFilter));

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🎨 이미지 갤러리 (${list.length})</div>
      <div class="btn-row">
        ${tags.map(t => `<button class="btn btn-sm ${galleryTagFilter===t?'btn-primary':''}" onclick="galleryTagFilter='${esc(t)}';renderAll();">${esc(t)}</button>`).join('')}
        <button class="btn btn-primary btn-sm" onclick="openGalleryModal()">+ 이미지 업로드</button>
      </div>
    </div>
    ${list.length ? `
      <div class="card-grid">
        ${list.map(g => `
          <div class="item-card">
            <img class="item-thumb" src="${g.image}" alt="${esc(g.title)}" onclick="openLightbox('${g.image}', '${esc(g.title)}')" />
            <div class="item-body">
              <strong>${esc(g.title)}</strong>
              <span style="font-size:0.76rem;color:var(--text-muted);">${esc(g.date || '')}</span>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">${(g.tags || []).map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</div>
              ${g.memo ? `<p style="font-size:0.82rem;color:var(--text-sub);">${esc(g.memo)}</p>` : ''}
              <div class="btn-row" style="justify-content:flex-end;margin-top:auto;">
                <button class="btn btn-sm btn-danger" onclick="deleteGallery('${g.id}')">삭제</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">등록된 이미지가 없습니다.</div>`}
  `;
}

window.openGalleryModal = () => {
  tempGalImg = '';
  openModal(`
    <div class="section-bar"><div class="section-title">이미지 백업 추가</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div><label class="form-label">이미지 파일 선택</label><input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempGalImg = u)" /></div>
      <div><label class="form-label">제목</label><input class="input" id="gal_title" /></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">날짜</label><input class="input" id="gal_date" value="${nowStr().slice(0, 10)}" /></div>
        <div><label class="form-label">태그 (쉼표 구분)</label><input class="input" id="gal_tags" placeholder="커미션, 연성, 크리스마스" /></div>
      </div>
      <div><label class="form-label">메모</label><textarea class="textarea" id="gal_memo"></textarea></div>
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
    title: document.getElementById('gal_title').value.trim() || '제목 없음',
    date: document.getElementById('gal_date').value.trim(),
    tags: document.getElementById('gal_tags').value.split(',').map(s => s.trim()).filter(Boolean),
    memo: document.getElementById('gal_memo').value.trim(),
    image: tempGalImg
  });
  await saveState();
  closeModal();
  renderAll();
};

window.deleteGallery = async (id) => {
  if (!confirm('이 이미지를 삭제할까요?')) return;
  state.gallery = state.gallery.filter(x => x.id !== id);
  await saveState();
  renderAll();
};