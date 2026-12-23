/* ==========================================================================
   이미지 갤러리 (그림 비율을 살린 액자 배치 + 클릭 시 상세 보기)
   ========================================================================== */
let tempGalImg = '';

// 이미지별 가로세로 비율 (한 번 읽으면 기억해 다시 그릴 때 흔들리지 않게 한다)
const galleryRatios = new Map();

const getGalleryList = () => (state.gallery || []).filter(
  g => galleryTagFilter === '전체' || (g.tags || []).includes(galleryTagFilter)
);

function renderGallery(root) {
  const tags = ['전체', ...new Set((state.gallery || []).flatMap(g => g.tags || []))];
  const list = getGalleryList();
  // 등장 효과는 게시판에 들어오거나 태그를 바꿀 때만 (상대 수정으로 다시 그릴 때는 생략)
  const entering = root.querySelector('.gallery-wall')?.dataset.tag !== galleryTagFilter;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">이미지 갤러리 <span class="gallery-count">${list.length}</span></div>
      <button class="btn btn-primary btn-sm" onclick="openGalleryModal()">+ 이미지 올리기</button>
    </div>

    ${tags.length > 1 ? `
      <div class="gallery-tags">
        ${tags.map(t => `
          <button type="button" class="${galleryTagFilter === t ? 'active' : ''}" data-tag="${esc(t)}" onclick="setGalleryFilter(this.dataset.tag)">${t === '전체' ? t : `#${esc(t)}`}</button>
        `).join('')}
      </div>
    ` : ''}

    ${list.length ? `
      <div class="gallery-wall ${entering ? 'is-entering' : ''}" data-tag="${esc(galleryTagFilter)}">
        ${list.map(g => `
          <button type="button" class="gallery-item" style="--ratio:${galleryRatios.get(g.id) || 1}" data-id="${g.id}" onclick="openGalleryDetail('${g.id}')">
            <span class="gallery-frame"><img src="${g.image}" alt="${esc(g.title)}" /></span>
          </button>
        `).join('')}
      </div>
    ` : `<div class="empty-state">등록된 이미지가 없습니다. 카드를 추가해 보세요!</div>`}
  `;

  root.querySelectorAll('.gallery-item').forEach((card) => {
    const img = card.querySelector('img');
    const fit = () => {
      if (!img.naturalWidth) return;
      // 아주 길거나 넓은 그림만 미리보기에서 살짝 잘라 배치를 맞춘다
      const ratio = Math.min(2.2, Math.max(0.6, img.naturalWidth / img.naturalHeight));
      galleryRatios.set(card.dataset.id, ratio);
      card.style.setProperty('--ratio', ratio);
    };
    if (img.complete) fit();
    else img.addEventListener('load', fit);
  });
}

window.setGalleryFilter = (t) => {
  galleryTagFilter = t;
  renderAll();
};

window.openGalleryDetail = (id) => {
  const list = getGalleryList();
  const at = list.findIndex(x => x.id === id);
  const g = list[at];
  if (!g) return;
  const many = list.length > 1;

  openModal(`
    <div class="gallery-detail" data-id="${g.id}">
      <div class="gallery-stage">
        <img class="gallery-stage-bg" src="${g.image}" alt="" aria-hidden="true" />
        <img class="gallery-stage-img" src="${g.image}" alt="${esc(g.title)}" onclick="zoomGalleryImage('${g.id}')" title="클릭하면 크게 봅니다" />
        ${many ? `
          <button type="button" class="gallery-arrow prev" onclick="stepGallery(-1)" aria-label="이전 이미지">‹</button>
          <button type="button" class="gallery-arrow next" onclick="stepGallery(1)" aria-label="다음 이미지">›</button>
        ` : ''}
      </div>
      <div class="gallery-info">
        <div class="gallery-info-top">
          <span>${many ? `${at + 1} / ${list.length}` : ''}</span>
          <button class="btn btn-sm" onclick="closeModal()">닫기</button>
        </div>
        <h3>${esc(g.title || '제목 없음')}</h3>
        ${g.date ? `<time>${esc(g.date.replaceAll('-', '.'))}</time>` : ''}
        ${(g.tags || []).length ? `<div class="gallery-info-tags">${g.tags.map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</div>` : ''}
        ${g.memo ? `<p>${esc(g.memo)}</p>` : ''}
        <div class="btn-row gallery-info-actions">
          <button class="btn btn-sm" onclick="openGalleryModal('${g.id}')">수정</button>
          <button class="btn btn-sm btn-danger" onclick="deleteGallery('${g.id}')">삭제</button>
        </div>
      </div>
    </div>
  `, true);
};

window.zoomGalleryImage = (id) => {
  const g = (state.gallery || []).find(x => x.id === id);
  if (g) openLightbox(g.image, g.title);
};

window.stepGallery = (delta) => {
  const list = getGalleryList();
  const at = list.findIndex(x => x.id === document.querySelector('.gallery-detail')?.dataset.id);
  if (at >= 0) openGalleryDetail(list[(at + delta + list.length) % list.length].id);
};

document.addEventListener('keydown', (e) => {
  if (!document.querySelector('.modal-backdrop.open .gallery-detail')) return;
  if (e.key === 'ArrowLeft') stepGallery(-1);
  else if (e.key === 'ArrowRight') stepGallery(1);
  else if (e.key === 'Escape') closeModal();
});

// id가 있으면 수정, 없으면 새로 올리기
window.openGalleryModal = (id = '') => {
  const g = id ? (state.gallery || []).find(x => x.id === id) : null;
  if (id && !g) return;
  tempGalImg = '';
  openModal(`
    <div class="section-bar">
      <div class="section-title">${g ? '갤러리 카드 수정' : '갤러리 카드 추가'}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      ${g ? `<img src="${g.image}" alt="" style="max-height:180px;max-width:100%;object-fit:contain;border-radius:12px;align-self:flex-start;" />` : ''}
      <div>
        <label class="form-label" for="gal_file">${g ? '다른 이미지로 바꾸기 (선택)' : '이미지 파일 선택'}</label>
        <input class="input" type="file" id="gal_file" accept="image/*" onchange="if(this.files[0]) readFileAsDataURL(this.files[0]).then(u => tempGalImg = u)" />
      </div>
      <div>
        <label class="form-label" for="gal_title">제목</label>
        <input class="input" id="gal_title" placeholder="그림 제목" value="${esc(g?.title || '')}" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label" for="gal_date">날짜</label><input class="input" type="date" id="gal_date" value="${esc(g ? g.date || '' : todayYMD())}" /></div>
        <div><label class="form-label" for="gal_tags">태그 (쉼표 구분)</label><input class="input" id="gal_tags" placeholder="연성, 커미션, 로그" value="${esc((g?.tags || []).join(', '))}" /></div>
      </div>
      <div>
        <label class="form-label" for="gal_memo">설명 / 메모</label>
        <textarea class="textarea" id="gal_memo" placeholder="그림에 대한 메모나 코멘트를 적어보세요...">${esc(g?.memo || '')}</textarea>
      </div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="${g ? `openGalleryDetail('${g.id}')` : 'closeModal()'}">취소</button>
        <button class="btn btn-primary" onclick="saveGallery('${id}')">저장</button>
      </div>
    </div>
  `);
};

window.saveGallery = async (id = '') => {
  const old = id ? (state.gallery || []).find(x => x.id === id) : null;
  if (id && !old) {
    closeModal();
    return showToast('상대가 이미 삭제한 이미지입니다.');
  }
  if (!old && !tempGalImg) return showToast('이미지를 선택하세요.');
  const val = key => (document.getElementById(`gal_${key}`)?.value || '').trim();
  const data = {
    title: val('title') || '제목 없음',
    date: val('date'),
    tags: val('tags').split(',').map(s => s.trim()).filter(Boolean),
    memo: val('memo')
  };
  if (tempGalImg) data.image = tempGalImg;

  if (old) {
    Object.assign(old, data);
    if (data.image) galleryRatios.delete(id);
  } else {
    state.gallery.unshift({ id: uid('gal'), ...data });
  }
  // 고른 태그가 더는 없으면 전체 보기로 돌아간다
  if (!state.gallery.some(g => (g.tags || []).includes(galleryTagFilter))) galleryTagFilter = '전체';
  await saveState();
  closeModal();
  renderAll();
  if (old) openGalleryDetail(id);
  showToast(old ? '수정되었습니다.' : '갤러리에 추가되었습니다.');
};

window.deleteGallery = async (id) => {
  if (!confirm('이 이미지를 삭제할까요?')) return;
  state.gallery = state.gallery.filter(x => x.id !== id);
  await saveState();
  closeModal();
  renderAll();
};