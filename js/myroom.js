/* ==========================================================================
   마이홈 (방 꾸미기) & 공용 스테이지 렌더러
   ========================================================================== */
const MYROOM_BG_PRESETS = [
  { name: '파스텔 우주', val: 'linear-gradient(160deg, #f3ecff 0%, #ffeef7 55%, #e4f3ff 100%)' },
  { name: '노을 창가',   val: 'linear-gradient(160deg, #ffe2d6 0%, #ffd9ec 55%, #e2d8ff 100%)' },
  { name: '밤하늘 방',   val: 'linear-gradient(160deg, #211f3f 0%, #342959 60%, #26365e 100%)' },
  { name: '크림 룸',     val: 'linear-gradient(160deg, #fff9ee 0%, #f6efe2 100%)' }
];

const QUICK_STICKERS = ['🛋️','🛏️','🪟','🌙','⭐','🪴','🕯️','🍷','🍰','📚','🐱','🐶','🧸','🎀','🪞','🖼️','🎹','☕'];

function buildMyroomStageHTML(editable = false) {
  const rm = state.myroom;
  const bgStyle = rm.bgImage
    ? `background-image:url("${rm.bgImage}");`
    : `background:${rm.bgColor || 'linear-gradient(160deg,#f3ecff,#ffeef7,#e4f3ff)'};`;

  const itemsHtml = rm.items.filter(it => !it.hidden).map(it => {
    const isSel = editable && selectedRoomItemId === it.id;
    const transform = `rotate(${it.rot || 0}deg) scaleX(${it.flipX ? -1 : 1})`;
    return `
      <div
        class="myroom-item ${editable ? '' : 'readonly'} ${it.locked ? 'locked' : ''} ${isSel ? 'selected' : ''}"
        data-item-id="${it.id}"
        style="left:${it.x}%; top:${it.y}%; width:${it.w}%; opacity:${(it.opacity ?? 100) / 100}; transform:${transform};"
      >
        ${it.kind === 'image'
          ? `<img src="${it.src}" alt="${esc(it.name)}" draggable="false" />`
          : `<div class="emoji-sticker">${esc(it.src)}</div>`
        }
        ${isSel && !it.locked ? `<div class="myroom-resize-handle" data-resize-id="${it.id}"></div>` : ''}
      </div>
    `;
  }).join('');

  return `<div class="myroom-stage" id="${editable ? 'myroomEditorStage' : 'homeMyroomStage'}" style="${bgStyle}">${itemsHtml}</div>`;
}

function renderMyroom(root) {
  const rm = state.myroom;
  const sel = rm.items.find(i => i.id === selectedRoomItemId) || null;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🛋️ 마이홈 방 꾸미기</div>
      <div class="btn-row">
        <label class="btn btn-sm" style="cursor:pointer;">
          <input type="checkbox" id="syncHomeChk" ${rm.syncToHome ? 'checked' : ''} style="margin-right:4px;" />
          대문(홈) 실시간 동기화
        </label>
        <label class="btn btn-primary btn-sm" style="cursor:pointer;">
          + 이미지 소품 추가
          <input type="file" id="myroomImgAdd" accept="image/*" multiple style="display:none" />
        </label>
        <button class="btn btn-sm" onclick="addMyroomUrlPrompt()">+ URL 이미지</button>
      </div>
    </div>

    <div class="myroom-editor-grid">
      <div>
        ${buildMyroomStageHTML(true)}
        <div style="margin-top:10px;font-family:var(--font-ui);font-size:0.78rem;color:var(--text-sub);">
          💡 소품을 클릭해서 드래그로 이동하고, 오른쪽 아래 보라색 점을 끌어 크기를 조절하세요. 변경 사항은 대문에 즉시 동기화됩니다.
        </div>
      </div>

      <div class="myroom-panel">
        <div class="glass-box" style="padding:14px;">
          <label class="form-label">방 이름</label>
          <input class="input" id="roomTitleInput" value="${esc(rm.title)}" style="margin-bottom:10px;" />

          <label class="form-label">방 배경</label>
          <div class="btn-row" style="margin-bottom:8px;">
            ${MYROOM_BG_PRESETS.map((p, idx) => `<button class="btn btn-sm" onclick="setRoomBgPreset(${idx})">${p.name}</button>`).join('')}
          </div>
          <div class="btn-row">
            <label class="btn btn-sm" style="cursor:pointer;flex:1;">
              🖼️ 배경 이미지 업로드
              <input type="file" id="roomBgUpload" accept="image/*" style="display:none" />
            </label>
            ${rm.bgImage ? `<button class="btn btn-sm btn-danger" onclick="clearRoomBg()">제거</button>` : ''}
          </div>
        </div>

        <div class="glass-box" style="padding:14px;">
          <label class="form-label">빠른 스티커 추가</label>
          <div class="sticker-palette">
            ${QUICK_STICKERS.map(em => `<button class="sticker-pick" onclick="addRoomEmoji('${em}')">${em}</button>`).join('')}
          </div>
        </div>

        ${sel ? `
        <div class="glass-box" style="padding:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:0.86rem;">선택 소품: ${esc(sel.name)}</strong>
            <button class="btn btn-sm btn-danger" onclick="deleteRoomItem('${sel.id}')">삭제</button>
          </div>
          <label class="form-label">크기 (${Math.round(sel.w)}%)</label>
          <input type="range" min="4" max="90" value="${Math.round(sel.w)}" oninput="updateSelRoomProp('w', +this.value)" style="width:100%;margin-bottom:8px;" />
          <label class="form-label">회전 (${sel.rot || 0}°)</label>
          <input type="range" min="-180" max="180" value="${sel.rot || 0}" oninput="updateSelRoomProp('rot', +this.value)" style="width:100%;margin-bottom:8px;" />
          <label class="form-label">투명도 (${sel.opacity ?? 100}%)</label>
          <input type="range" min="10" max="100" value="${sel.opacity ?? 100}" oninput="updateSelRoomProp('opacity', +this.value)" style="width:100%;margin-bottom:10px;" />
          <div class="btn-row">
            <button class="btn btn-sm" onclick="toggleSelRoomProp('flipX')">좌우 반전</button>
            <button class="btn btn-sm" onclick="toggleSelRoomProp('locked')">${sel.locked ? '🔓 잠금 해제' : '🔒 위치 잠금'}</button>
            <button class="btn btn-sm" onclick="moveRoomLayer('${sel.id}', 1)">▲ 앞으로</button>
            <button class="btn btn-sm" onclick="moveRoomLayer('${sel.id}', -1)">▼ 뒤로</button>
          </div>
        </div>` : ''}

        <div class="glass-box" style="padding:14px;">
          <label class="form-label">배치된 레이어 (${rm.items.length})</label>
          <div class="layer-list">
            ${[...rm.items].reverse().map(it => `
              <div class="layer-row ${selectedRoomItemId === it.id ? 'active' : ''}" onclick="selectRoomItem('${it.id}')">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${it.locked ? '🔒 ' : ''}${esc(it.name)}</span>
                <div class="btn-row" style="gap:4px;">
                  <button class="btn btn-sm" style="padding:2px 6px;" onclick="event.stopPropagation();toggleRoomHidden('${it.id}')">${it.hidden ? '🙈' : '👁️'}</button>
                  <button class="btn btn-sm btn-danger" style="padding:2px 6px;" onclick="event.stopPropagation();deleteRoomItem('${it.id}')">✕</button>
                </div>
              </div>
            `).join('') || `<div style="font-size:0.8rem;color:var(--text-muted);text-align:center;padding:10px;">배치된 소품이 없습니다.</div>`}
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('syncHomeChk').onchange = async (e) => {
    state.myroom.syncToHome = e.target.checked;
    await saveState();
    showToast(e.target.checked ? '대문과 실시간 동기화됩니다.' : '대문 표시가 꺼졌습니다.');
  };
  document.getElementById('roomTitleInput').onchange = async (e) => {
    state.myroom.title = e.target.value.trim() || '마이홈';
    await saveState();
  };
  document.getElementById('myroomImgAdd').onchange = async (e) => {
    for (const f of Array.from(e.target.files || [])) {
      const src = await readFileAsDataURL(f);
      const id = uid('rm');
      state.myroom.items.push({
        id, name: f.name.replace(/\.[^.]+$/, ''), kind: 'image', src,
        x: 35, y: 30, w: 22, rot: 0, opacity: 100, flipX: false, locked: false, hidden: false
      });
      selectedRoomItemId = id;
    }
    await saveState();
    renderAll();
    showToast('이미지를 마이홈에 추가했습니다.');
  };
  document.getElementById('roomBgUpload').onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    state.myroom.bgImage = await readFileAsDataURL(f);
    await saveState();
    renderAll();
    showToast('방 배경 이미지가 적용되었습니다.');
  };

  bindMyroomStageEvents();
}

function bindMyroomStageEvents() {
  const stage = document.getElementById('myroomEditorStage');
  if (!stage) return;

  let mode = null; // 'drag' | 'resize'
  let activeId = null;
  let startX = 0, startY = 0;
  let origX = 0, origY = 0, origW = 0;

  stage.addEventListener('pointerdown', (e) => {
    const resizeEl = e.target.closest('[data-resize-id]');
    const itemEl = e.target.closest('[data-item-id]');
    if (!itemEl) {
      if (selectedRoomItemId) { selectedRoomItemId = null; renderAll(); }
      return;
    }
    const id = itemEl.dataset.itemId;
    const item = state.myroom.items.find(i => i.id === id);
    if (!item) return;

    if (selectedRoomItemId !== id) {
      selectedRoomItemId = id;
      renderAll();
    }
    if (item.locked) return;

    mode = resizeEl ? 'resize' : 'drag';
    activeId = id;
    startX = e.clientX;
    startY = e.clientY;
    origX = item.x;
    origY = item.y;
    origW = item.w;
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!mode || !activeId) return;
    const item = state.myroom.items.find(i => i.id === activeId);
    const el = stage.querySelector(`[data-item-id="${activeId}"]`);
    if (!item || !el) return;
    const rect = stage.getBoundingClientRect();
    const dxPct = ((e.clientX - startX) / rect.width) * 100;
    const dyPct = ((e.clientY - startY) / rect.height) * 100;

    if (mode === 'drag') {
      item.x = Math.max(-20, Math.min(95, +(origX + dxPct).toFixed(2)));
      item.y = Math.max(-20, Math.min(95, +(origY + dyPct).toFixed(2)));
      el.style.left = item.x + '%';
      el.style.top = item.y + '%';
    } else if (mode === 'resize') {
      item.w = Math.max(4, Math.min(95, +(origW + dxPct).toFixed(2)));
      el.style.width = item.w + '%';
    }
  });

  stage.addEventListener('pointerup', async () => {
    if (!mode) return;
    mode = null;
    activeId = null;
    await saveState();
    renderAll();
  });
}

window.setRoomBgPreset = async (idx) => {
  state.myroom.bgImage = '';
  state.myroom.bgColor = MYROOM_BG_PRESETS[idx].val;
  await saveState();
  renderAll();
};
window.clearRoomBg = async () => { state.myroom.bgImage = ''; await saveState(); renderAll(); };
window.addRoomEmoji = async (em) => {
  const id = uid('rm');
  state.myroom.items.push({ id, name: em, kind: 'emoji', src: em, x: 42, y: 38, w: 14, rot: 0, opacity: 100, flipX: false, locked: false, hidden: false });
  selectedRoomItemId = id;
  await saveState();
  renderAll();
};
window.addMyroomUrlPrompt = () => {
  const url = prompt('추가할 이미지 URL을 입력하세요 (투명 PNG/GIF 권장):');
  if (!url) return;
  const id = uid('rm');
  state.myroom.items.push({ id, name: 'URL 이미지', kind: 'image', src: url.trim(), x: 35, y: 30, w: 22, rot: 0, opacity: 100, flipX: false, locked: false, hidden: false });
  selectedRoomItemId = id;
  saveState().then(() => renderAll());
};
window.selectRoomItem = (id) => { selectedRoomItemId = id; renderAll(); };
window.updateSelRoomProp = async (key, val) => {
  const it = state.myroom.items.find(i => i.id === selectedRoomItemId);
  if (!it) return;
  it[key] = val;
  const el = document.querySelector(`#myroomEditorStage [data-item-id="${it.id}"]`);
  if (el) {
    el.style.width = it.w + '%';
    el.style.opacity = (it.opacity ?? 100) / 100;
    el.style.transform = `rotate(${it.rot || 0}deg) scaleX(${it.flipX ? -1 : 1})`;
  }
  await saveState();
};
window.toggleSelRoomProp = async (key) => {
  const it = state.myroom.items.find(i => i.id === selectedRoomItemId);
  if (!it) return;
  it[key] = !it[key];
  await saveState();
  renderAll();
};
window.toggleRoomHidden = async (id) => {
  const it = state.myroom.items.find(i => i.id === id);
  if (!it) return;
  it.hidden = !it.hidden;
  await saveState();
  renderAll();
};
window.moveRoomLayer = async (id, delta) => {
  const arr = state.myroom.items;
  const idx = arr.findIndex(i => i.id === id);
  const next = idx + delta;
  if (idx < 0 || next < 0 || next >= arr.length) return;
  [arr[idx], arr[next]] = [arr[next], arr[idx]];
  await saveState();
  renderAll();
};
window.deleteRoomItem = async (id) => {
  state.myroom.items = state.myroom.items.filter(i => i.id !== id);
  if (selectedRoomItemId === id) selectedRoomItemId = null;
  await saveState();
  renderAll();
};