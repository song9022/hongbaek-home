/* ==========================================================================
   썰 피드
   ========================================================================== */
let pendingSsulImages = [];

function renderSsul(root) {
  const list = [...state.ssuls]
    .filter(s => !ssulSearch || s.content.toLowerCase().includes(ssulSearch.toLowerCase()))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🫧 썰 피드 (${state.ssuls.length})</div>
      <input class="input" style="max-width:240px;" placeholder="썰 검색 / #태그..." value="${esc(ssulSearch)}" oninput="ssulSearch=this.value;renderAll();" />
    </div>

    <div class="glass-box" style="margin-bottom:18px;">
      <textarea id="ssulInput" class="textarea" placeholder="떠오른 썰, 짧은 장면, 대사를 자유롭게 백업해 보세요... (#태그 지원)"></textarea>
      ${pendingSsulImages.length ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
          ${pendingSsulImages.map((img, i) => `<div style="position:relative;"><img src="${img}" style="height:64px;border-radius:10px;" /><button class="btn btn-sm btn-danger" style="position:absolute;top:2px;right:2px;padding:1px 5px;" onclick="pendingSsulImages.splice(${i},1);renderAll();">✕</button></div>`).join('')}
        </div>` : ''}
      <div class="btn-row" style="justify-content:space-between;margin-top:10px;">
        <label class="btn btn-sm" style="cursor:pointer;">
          🖼️ 이미지 첨부
          <input type="file" accept="image/*" multiple style="display:none" onchange="attachSsulImgs(this)" />
        </label>
        <button class="btn btn-primary btn-sm" onclick="addSsul()">썰 등록</button>
      </div>
    </div>

    <div class="ssul-list">
      ${list.map(s => `
        <div class="ssul-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-family:var(--font-ui);font-size:0.78rem;color:var(--text-muted);">${s.pinned ? '📌 고정됨 · ' : ''}${esc(s.createdAt)}</span>
            <div class="btn-row">
              <button class="btn btn-sm" onclick="toggleSsulPin('${s.id}')">${s.pinned ? '고정 해제' : '📌 고정'}</button>
              <button class="btn btn-sm" onclick="toggleSsulLike('${s.id}')">${s.liked ? '❤️' : '🤍'} ${s.likes || 0}</button>
              <button class="btn btn-sm btn-danger" onclick="deleteSsul('${s.id}')">삭제</button>
            </div>
          </div>
          <div style="font-size:0.93rem;line-height:1.8;white-space:pre-wrap;">${esc(s.content)}</div>
          ${(s.images || []).length ? `
            <div class="ssul-images">
              ${s.images.map(img => `<img src="${img}" onclick="openLightbox('${img}')" />`).join('')}
            </div>` : ''}
        </div>
      `).join('') || `<div class="empty-state">등록된 썰이 없습니다.</div>`}
    </div>
  `;
}

window.attachSsulImgs = async (input) => {
  for (const f of Array.from(input.files || [])) {
    pendingSsulImages.push(await readFileAsDataURL(f));
  }
  renderAll();
};

window.addSsul = async () => {
  const content = (document.getElementById('ssulInput')?.value || '').trim();
  if (!content && !pendingSsulImages.length) return;
  state.ssuls.unshift({
    id: uid('ssul'),
    content,
    images: [...pendingSsulImages],
    pinned: false,
    likes: 0,
    liked: false,
    createdAt: nowStr()
  });
  pendingSsulImages = [];
  await saveState();
  renderAll();
};

window.toggleSsulPin = async (id) => {
  const s = state.ssuls.find(x => x.id === id);
  if (s) s.pinned = !s.pinned;
  await saveState();
  renderAll();
};

window.toggleSsulLike = async (id) => {
  const s = state.ssuls.find(x => x.id === id);
  if (!s) return;
  s.liked = !s.liked;
  s.likes = Math.max(0, (s.likes || 0) + (s.liked ? 1 : -1));
  await saveState();
  renderAll();
};

window.deleteSsul = async (id) => {
  state.ssuls = state.ssuls.filter(x => x.id !== id);
  await saveState();
  renderAll();
};
/* ==========================================================================
   썰 피드
   ========================================================================== */
let pendingSsulImages = [];

function renderSsul(root) {
  const list = [...state.ssuls]
    .filter(s => !ssulSearch || s.content.toLowerCase().includes(ssulSearch.toLowerCase()))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🫧 썰 피드 (${state.ssuls.length})</div>
      <input class="input" style="max-width:240px;" placeholder="썰 검색 / #태그..." value="${esc(ssulSearch)}" oninput="ssulSearch=this.value;renderAll();" />
    </div>

    <div class="glass-box" style="margin-bottom:18px;">
      <textarea id="ssulInput" class="textarea" placeholder="떠오른 썰, 짧은 장면, 대사를 자유롭게 백업해 보세요... (#태그 지원)"></textarea>
      ${pendingSsulImages.length ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
          ${pendingSsulImages.map((img, i) => `<div style="position:relative;"><img src="${img}" style="height:64px;border-radius:10px;" /><button class="btn btn-sm btn-danger" style="position:absolute;top:2px;right:2px;padding:1px 5px;" onclick="pendingSsulImages.splice(${i},1);renderAll();">✕</button></div>`).join('')}
        </div>` : ''}
      <div class="btn-row" style="justify-content:space-between;margin-top:10px;">
        <label class="btn btn-sm" style="cursor:pointer;">
          🖼️ 이미지 첨부
          <input type="file" accept="image/*" multiple style="display:none" onchange="attachSsulImgs(this)" />
        </label>
        <button class="btn btn-primary btn-sm" onclick="addSsul()">썰 등록</button>
      </div>
    </div>

    <div class="ssul-list">
      ${list.map(s => `
        <div class="ssul-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-family:var(--font-ui);font-size:0.78rem;color:var(--text-muted);">${s.pinned ? '📌 고정됨 · ' : ''}${esc(s.createdAt)}</span>
            <div class="btn-row">
              <button class="btn btn-sm" onclick="toggleSsulPin('${s.id}')">${s.pinned ? '고정 해제' : '📌 고정'}</button>
              <button class="btn btn-sm" onclick="toggleSsulLike('${s.id}')">${s.liked ? '❤️' : '🤍'} ${s.likes || 0}</button>
              <button class="btn btn-sm btn-danger" onclick="deleteSsul('${s.id}')">삭제</button>
            </div>
          </div>
          <div style="font-size:0.93rem;line-height:1.8;white-space:pre-wrap;">${esc(s.content)}</div>
          ${(s.images || []).length ? `
            <div class="ssul-images">
              ${s.images.map(img => `<img src="${img}" onclick="openLightbox('${img}')" />`).join('')}
            </div>` : ''}
        </div>
      `).join('') || `<div class="empty-state">등록된 썰이 없습니다.</div>`}
    </div>
  `;
}

window.attachSsulImgs = async (input) => {
  for (const f of Array.from(input.files || [])) {
    pendingSsulImages.push(await readFileAsDataURL(f));
  }
  renderAll();
};

window.addSsul = async () => {
  const content = (document.getElementById('ssulInput')?.value || '').trim();
  if (!content && !pendingSsulImages.length) return;
  state.ssuls.unshift({
    id: uid('ssul'),
    content,
    images: [...pendingSsulImages],
    pinned: false,
    likes: 0,
    liked: false,
    createdAt: nowStr()
  });
  pendingSsulImages = [];
  await saveState();
  renderAll();
};

window.toggleSsulPin = async (id) => {
  const s = state.ssuls.find(x => x.id === id);
  if (s) s.pinned = !s.pinned;
  await saveState();
  renderAll();
};

window.toggleSsulLike = async (id) => {
  const s = state.ssuls.find(x => x.id === id);
  if (!s) return;
  s.liked = !s.liked;
  s.likes = Math.max(0, (s.likes || 0) + (s.liked ? 1 : -1));
  await saveState();
  renderAll();
};

window.deleteSsul = async (id) => {
  state.ssuls = state.ssuls.filter(x => x.id !== id);
  await saveState();
  renderAll();
};