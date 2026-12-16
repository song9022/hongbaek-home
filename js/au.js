/* ==========================================================================
   AU 백업 아카이브
   ========================================================================== */
let tempAuCover = '';

function renderAU(root) {
  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🌌 AU 아카이브 (${state.aus.length})</div>
      <button class="btn btn-primary btn-sm" onclick="openAuModal()">+ 새 AU 추가</button>
    </div>
    ${state.aus.length ? `
      <div class="card-grid">
        ${state.aus.map(a => `
          <div class="item-card">
            ${a.cover
              ? `<img class="item-thumb" src="${a.cover}" onclick="openAuDetail('${a.id}')" />`
              : `<div class="item-thumb" onclick="openAuDetail('${a.id}')">🌌</div>`}
            <div class="item-body">
              <strong style="font-size:1rem;cursor:pointer;" onclick="openAuDetail('${a.id}')">${esc(a.title)}</strong>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">${(a.tags || []).map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</div>
              <p style="font-size:0.84rem;color:var(--text-sub);line-height:1.6;flex:1;">${esc(a.summary)}</p>
              <div class="btn-row" style="justify-content:flex-end;">
                <button class="btn btn-sm" onclick="openAuDetail('${a.id}')">열람</button>
                <button class="btn btn-sm" onclick="openAuModal('${a.id}')">수정</button>
                <button class="btn btn-sm btn-danger" onclick="deleteAu('${a.id}')">삭제</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">등록된 AU가 없습니다. 첫 AU를 추가해 보세요!</div>`}
  `;
}

window.openAuDetail = (id) => {
  const a = state.aus.find(x => x.id === id);
  if (!a) return;
  openModal(`
    <div class="section-bar"><div class="section-title">🌌 ${esc(a.title)}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    ${a.cover ? `<img src="${a.cover}" style="width:100%;max-height:280px;object-fit:cover;border-radius:16px;margin-bottom:14px;" />` : ''}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">${(a.tags || []).map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</div>
    <div style="font-size:0.92rem;line-height:1.85;white-space:pre-wrap;">${esc(a.content || a.summary)}</div>
  `);
};

window.openAuModal = (id = null) => {
  const a = id ? state.aus.find(x => x.id === id) : { title: '', tags: [], cover: '', summary: '', content: '' };
  tempAuCover = a.cover || '';
  openModal(`
    <div class="section-bar"><div class="section-title">${id ? 'AU 수정' : '새 AU 추가'}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div><label class="form-label">AU 제목</label><input class="input" id="au_title" value="${esc(a.title)}" /></div>
      <div><label class="form-label">태그 (쉼표 구분)</label><input class="input" id="au_tags" value="${esc((a.tags || []).join(', '))}" /></div>
      <div><label class="form-label">커버 이미지</label><input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempAuCover = u)" /></div>
      <div><label class="form-label">한 줄 요약</label><input class="input" id="au_sum" value="${esc(a.summary)}" /></div>
      <div><label class="form-label">상세 세계관 / 설정</label><textarea class="textarea" id="au_content" style="min-height:170px;">${esc(a.content)}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveAu('${id || ''}')">저장</button>
      </div>
    </div>
  `);
};

window.saveAu = async (id) => {
  const title = document.getElementById('au_title').value.trim();
  if (!title) return showToast('AU 제목을 입력하세요.');
  const obj = {
    id: id || uid('au'),
    title,
    tags: document.getElementById('au_tags').value.split(',').map(s => s.trim()).filter(Boolean),
    cover: tempAuCover,
    summary: document.getElementById('au_sum').value.trim(),
    content: document.getElementById('au_content').value
  };
  if (id) state.aus = state.aus.map(x => x.id === id ? obj : x);
  else state.aus.unshift(obj);
  await saveState();
  closeModal();
  renderAll();
};

window.deleteAu = async (id) => {
  if (!confirm('이 AU를 삭제할까요?')) return;
  state.aus = state.aus.filter(x => x.id !== id);
  await saveState();
  renderAll();
};
/* ==========================================================================
   AU 백업 아카이브
   ========================================================================== */
let tempAuCover = '';

function renderAU(root) {
  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🌌 AU 아카이브 (${state.aus.length})</div>
      <button class="btn btn-primary btn-sm" onclick="openAuModal()">+ 새 AU 추가</button>
    </div>
    ${state.aus.length ? `
      <div class="card-grid">
        ${state.aus.map(a => `
          <div class="item-card">
            ${a.cover
              ? `<img class="item-thumb" src="${a.cover}" onclick="openAuDetail('${a.id}')" />`
              : `<div class="item-thumb" onclick="openAuDetail('${a.id}')">🌌</div>`}
            <div class="item-body">
              <strong style="font-size:1rem;cursor:pointer;" onclick="openAuDetail('${a.id}')">${esc(a.title)}</strong>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">${(a.tags || []).map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</div>
              <p style="font-size:0.84rem;color:var(--text-sub);line-height:1.6;flex:1;">${esc(a.summary)}</p>
              <div class="btn-row" style="justify-content:flex-end;">
                <button class="btn btn-sm" onclick="openAuDetail('${a.id}')">열람</button>
                <button class="btn btn-sm" onclick="openAuModal('${a.id}')">수정</button>
                <button class="btn btn-sm btn-danger" onclick="deleteAu('${a.id}')">삭제</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">등록된 AU가 없습니다. 첫 AU를 추가해 보세요!</div>`}
  `;
}

window.openAuDetail = (id) => {
  const a = state.aus.find(x => x.id === id);
  if (!a) return;
  openModal(`
    <div class="section-bar"><div class="section-title">🌌 ${esc(a.title)}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    ${a.cover ? `<img src="${a.cover}" style="width:100%;max-height:280px;object-fit:cover;border-radius:16px;margin-bottom:14px;" />` : ''}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">${(a.tags || []).map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</div>
    <div style="font-size:0.92rem;line-height:1.85;white-space:pre-wrap;">${esc(a.content || a.summary)}</div>
  `);
};

window.openAuModal = (id = null) => {
  const a = id ? state.aus.find(x => x.id === id) : { title: '', tags: [], cover: '', summary: '', content: '' };
  tempAuCover = a.cover || '';
  openModal(`
    <div class="section-bar"><div class="section-title">${id ? 'AU 수정' : '새 AU 추가'}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div><label class="form-label">AU 제목</label><input class="input" id="au_title" value="${esc(a.title)}" /></div>
      <div><label class="form-label">태그 (쉼표 구분)</label><input class="input" id="au_tags" value="${esc((a.tags || []).join(', '))}" /></div>
      <div><label class="form-label">커버 이미지</label><input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempAuCover = u)" /></div>
      <div><label class="form-label">한 줄 요약</label><input class="input" id="au_sum" value="${esc(a.summary)}" /></div>
      <div><label class="form-label">상세 세계관 / 설정</label><textarea class="textarea" id="au_content" style="min-height:170px;">${esc(a.content)}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveAu('${id || ''}')">저장</button>
      </div>
    </div>
  `);
};

window.saveAu = async (id) => {
  const title = document.getElementById('au_title').value.trim();
  if (!title) return showToast('AU 제목을 입력하세요.');
  const obj = {
    id: id || uid('au'),
    title,
    tags: document.getElementById('au_tags').value.split(',').map(s => s.trim()).filter(Boolean),
    cover: tempAuCover,
    summary: document.getElementById('au_sum').value.trim(),
    content: document.getElementById('au_content').value
  };
  if (id) state.aus = state.aus.map(x => x.id === id ? obj : x);
  else state.aus.unshift(obj);
  await saveState();
  closeModal();
  renderAll();
};

window.deleteAu = async (id) => {
  if (!confirm('이 AU를 삭제할까요?')) return;
  state.aus = state.aus.filter(x => x.id !== id);
  await saveState();
  renderAll();
};