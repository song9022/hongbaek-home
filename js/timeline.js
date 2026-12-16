/* ==========================================================================
   타임라인
   ========================================================================== */
let tempTlImg = '';

function renderTimeline(root) {
  const cats = ['전체', ...new Set(state.timeline.map(t => t.category).filter(Boolean))];
  const list = [...state.timeline]
    .filter(t => timelineCatFilter === '전체' || t.category === timelineCatFilter)
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">⏳ 타임라인 (${list.length})</div>
      <div class="btn-row">
        ${cats.map(c => `<button class="btn btn-sm ${timelineCatFilter===c?'btn-primary':''}" onclick="setTimelineCat('${esc(c)}')">${esc(c)}</button>`).join('')}
        <button class="btn btn-primary btn-sm" onclick="openTimelineModal()">+ 사건 추가</button>
      </div>
    </div>
    ${list.length ? `
      <div class="timeline-list">
        ${list.map(t => `
          <div class="timeline-item">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <strong style="color:var(--accent);font-family:var(--font-ui);font-size:0.86rem;">${esc(t.date)}</strong>
                ${t.category ? `<span class="tag-chip">${esc(t.category)}</span>` : ''}
              </div>
              <div class="btn-row">
                <button class="btn btn-sm" onclick="openTimelineModal('${t.id}')">수정</button>
                <button class="btn btn-sm btn-danger" onclick="deleteTimeline('${t.id}')">삭제</button>
              </div>
            </div>
            <h4 style="font-size:1.02rem;margin-bottom:6px;">${esc(t.title)}</h4>
            <div style="font-size:0.88rem;line-height:1.7;white-space:pre-wrap;color:var(--text-sub);">${esc(t.content)}</div>
            ${t.image ? `<img src="${t.image}" style="max-width:260px;border-radius:12px;margin-top:10px;cursor:pointer;" onclick="openLightbox('${t.image}')" />` : ''}
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">등록된 타임라인 사건이 없습니다.</div>`}
  `;
}

window.setTimelineCat = (c) => { timelineCatFilter = c; renderAll(); };

window.openTimelineModal = (id = null) => {
  const t = id ? state.timeline.find(x => x.id === id) : { date: nowStr().slice(0, 10), category: '본편', title: '', content: '', image: '' };
  tempTlImg = t.image || '';
  openModal(`
    <div class="section-bar"><div class="section-title">${id ? '사건 수정' : '새 사건 추가'}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">날짜 / 시기</label><input class="input" id="tl_date" value="${esc(t.date)}" /></div>
        <div><label class="form-label">분류 (본편/TRPG/AU 등)</label><input class="input" id="tl_cat" value="${esc(t.category)}" /></div>
      </div>
      <div><label class="form-label">제목</label><input class="input" id="tl_title" value="${esc(t.title)}" /></div>
      <div><label class="form-label">내용</label><textarea class="textarea" id="tl_content">${esc(t.content)}</textarea></div>
      <div><label class="form-label">이미지 첨부 (선택)</label><input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempTlImg = u)" /></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveTimeline('${id || ''}')">저장</button>
      </div>
    </div>
  `);
};

window.saveTimeline = async (id) => {
  const title = document.getElementById('tl_title').value.trim();
  if (!title) return showToast('제목을 입력하세요.');
  const obj = {
    id: id || uid('tl'),
    date: document.getElementById('tl_date').value.trim(),
    category: document.getElementById('tl_cat').value.trim(),
    title,
    content: document.getElementById('tl_content').value,
    image: tempTlImg
  };
  if (id) state.timeline = state.timeline.map(x => x.id === id ? obj : x);
  else state.timeline.push(obj);
  await saveState();
  closeModal();
  renderAll();
};

window.deleteTimeline = async (id) => {
  if (!confirm('이 사건을 삭제할까요?')) return;
  state.timeline = state.timeline.filter(x => x.id !== id);
  await saveState();
  renderAll();
};
/* ==========================================================================
   타임라인
   ========================================================================== */
let tempTlImg = '';

function renderTimeline(root) {
  const cats = ['전체', ...new Set(state.timeline.map(t => t.category).filter(Boolean))];
  const list = [...state.timeline]
    .filter(t => timelineCatFilter === '전체' || t.category === timelineCatFilter)
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">⏳ 타임라인 (${list.length})</div>
      <div class="btn-row">
        ${cats.map(c => `<button class="btn btn-sm ${timelineCatFilter===c?'btn-primary':''}" onclick="setTimelineCat('${esc(c)}')">${esc(c)}</button>`).join('')}
        <button class="btn btn-primary btn-sm" onclick="openTimelineModal()">+ 사건 추가</button>
      </div>
    </div>
    ${list.length ? `
      <div class="timeline-list">
        ${list.map(t => `
          <div class="timeline-item">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <strong style="color:var(--accent);font-family:var(--font-ui);font-size:0.86rem;">${esc(t.date)}</strong>
                ${t.category ? `<span class="tag-chip">${esc(t.category)}</span>` : ''}
              </div>
              <div class="btn-row">
                <button class="btn btn-sm" onclick="openTimelineModal('${t.id}')">수정</button>
                <button class="btn btn-sm btn-danger" onclick="deleteTimeline('${t.id}')">삭제</button>
              </div>
            </div>
            <h4 style="font-size:1.02rem;margin-bottom:6px;">${esc(t.title)}</h4>
            <div style="font-size:0.88rem;line-height:1.7;white-space:pre-wrap;color:var(--text-sub);">${esc(t.content)}</div>
            ${t.image ? `<img src="${t.image}" style="max-width:260px;border-radius:12px;margin-top:10px;cursor:pointer;" onclick="openLightbox('${t.image}')" />` : ''}
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">등록된 타임라인 사건이 없습니다.</div>`}
  `;
}

window.setTimelineCat = (c) => { timelineCatFilter = c; renderAll(); };

window.openTimelineModal = (id = null) => {
  const t = id ? state.timeline.find(x => x.id === id) : { date: nowStr().slice(0, 10), category: '본편', title: '', content: '', image: '' };
  tempTlImg = t.image || '';
  openModal(`
    <div class="section-bar"><div class="section-title">${id ? '사건 수정' : '새 사건 추가'}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">날짜 / 시기</label><input class="input" id="tl_date" value="${esc(t.date)}" /></div>
        <div><label class="form-label">분류 (본편/TRPG/AU 등)</label><input class="input" id="tl_cat" value="${esc(t.category)}" /></div>
      </div>
      <div><label class="form-label">제목</label><input class="input" id="tl_title" value="${esc(t.title)}" /></div>
      <div><label class="form-label">내용</label><textarea class="textarea" id="tl_content">${esc(t.content)}</textarea></div>
      <div><label class="form-label">이미지 첨부 (선택)</label><input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempTlImg = u)" /></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveTimeline('${id || ''}')">저장</button>
      </div>
    </div>
  `);
};

window.saveTimeline = async (id) => {
  const title = document.getElementById('tl_title').value.trim();
  if (!title) return showToast('제목을 입력하세요.');
  const obj = {
    id: id || uid('tl'),
    date: document.getElementById('tl_date').value.trim(),
    category: document.getElementById('tl_cat').value.trim(),
    title,
    content: document.getElementById('tl_content').value,
    image: tempTlImg
  };
  if (id) state.timeline = state.timeline.map(x => x.id === id ? obj : x);
  else state.timeline.push(obj);
  await saveState();
  closeModal();
  renderAll();
};

window.deleteTimeline = async (id) => {
  if (!confirm('이 사건을 삭제할까요?')) return;
  state.timeline = state.timeline.filter(x => x.id !== id);
  await saveState();
  renderAll();
};