/* ==========================================================================
   왼쪽 메뉴 편집 (폴더 카드 · 끌어서 이동 · 눌러서 이름/아이콘 수정)
   ========================================================================== */
const MENU_EMOJI_CHOICES = [
  '🏠', '🏡', '🛋️', '🐻', '🐶', '🐱', '🐰', '🐙', '🍎', '🍷', '🌙', '⭐',
  '🌌', '🌸', '🍀', '❤️', '💜', '💭', '💬', '📖', '📝', '📁', '📅', '⏳',
  '📷', '🎨', '🎵', '🎲', '🎮', '🔮', '🎀', '💎', '👥', '👤', '✅', '⚙️'
];
let menuDragId = null;
let menuDraft = null;

const menuIconHtml = (image, emoji) => (image ? `<img src="${image}" alt="" />` : esc(emoji || '📁'));
const findMenuFolderOf = menuId => state.menuFolders.find(f => (f.items || []).includes(menuId));

function renderMenuEditor() {
  const byId = new Map(state.menus.map(m => [m.id, m]));
  const movable = state.menus.filter(m => m.id !== 'home' && m.id !== 'settings');
  const placed = new Set(state.menuFolders.flatMap(f => f.items || []));
  const hidden = movable.filter(m => !placed.has(m.id));
  const settingsMenu = byId.get('settings');

  const rowHtml = m => `
    <button type="button" class="menu-row" draggable="true" data-menu-id="${m.id}"
      onclick="openMenuItemEditor('menu','${m.id}')" title="눌러서 수정 · 끌어서 이동">
      <span class="menu-row-grip" aria-hidden="true">⠿</span>
      <span class="icon-preview-box">${menuIconHtml(m.iconImage, m.emoji)}</span>
      <span class="menu-row-name">${esc(m.name)}</span>
      <span class="menu-row-edit">수정</span>
    </button>`;
  const fixedHtml = (kind, id, icon, name, note) => `
    <button type="button" class="menu-row" onclick="openMenuItemEditor('${kind}','${id}')">
      <span class="icon-preview-box">${icon}</span>
      <span class="menu-row-name">${name}<small>${note}</small></span>
      <span class="menu-row-edit">수정</span>
    </button>`;

  return `
    <div class="glass-box">
      <div class="section-bar" style="margin-bottom:8px;">
        <strong>📁 왼쪽 메뉴 편집</strong>
        <button class="btn btn-primary btn-sm" onclick="addMenuFolder()">+ 새 폴더</button>
      </div>
      <p style="font-size:0.82rem;color:var(--text-sub);margin-bottom:12px;">
        메뉴를 <b>누르면</b> 이름·아이콘·폴더를 바꾸고, <b>끌면</b> 다른 폴더나 순서로 옮길 수 있어요.
      </p>

      <div class="menu-fixed">
        ${fixedHtml('logo', 'logo', menuIconHtml(state.site.logoImage, state.site.logoEmoji || '🌌'), '상단 로고', '누르면 홈으로 이동')}
        ${settingsMenu ? fixedHtml('menu', 'settings', menuIconHtml(settingsMenu.iconImage, settingsMenu.emoji), esc(settingsMenu.name), '항상 맨 아래에 표시') : ''}
      </div>

      <div class="menu-board">
        ${state.menuFolders.map((f, idx) => `
          <section class="menu-folder" data-folder-id="${f.id}">
            <header class="menu-folder-head">
              <button type="button" class="icon-preview-box" onclick="openMenuItemEditor('folder','${f.id}')" title="폴더 아이콘 바꾸기" aria-label="${esc(f.name)} 폴더 아이콘 바꾸기">${menuIconHtml(f.iconImage, f.emoji)}</button>
              <strong class="menu-row-name">${esc(f.name)}</strong>
              <button type="button" class="btn btn-sm" onclick="moveMenuFolder('${f.id}',-1)" ${idx === 0 ? 'disabled' : ''} title="앞으로" aria-label="${esc(f.name)} 폴더 앞으로">←</button>
              <button type="button" class="btn btn-sm" onclick="moveMenuFolder('${f.id}',1)" ${idx === state.menuFolders.length - 1 ? 'disabled' : ''} title="뒤로" aria-label="${esc(f.name)} 폴더 뒤로">→</button>
              <button type="button" class="btn btn-sm" onclick="openMenuItemEditor('folder','${f.id}')">수정</button>
            </header>
            ${(f.items || []).map(id => byId.get(id)).filter(Boolean).map(rowHtml).join('')
              || '<div class="menu-empty">메뉴를 여기로 끌어오세요<br><small>빈 폴더는 왼쪽 메뉴에 보이지 않아요</small></div>'}
          </section>
        `).join('')}
        <section class="menu-folder is-hidden" data-folder-id="">
          <header class="menu-folder-head"><strong class="menu-row-name">🙈 숨긴 메뉴</strong></header>
          ${hidden.map(rowHtml).join('') || '<div class="menu-empty">숨기고 싶은 메뉴를 여기로 끌어오세요</div>'}
        </section>
      </div>
    </div>
  `;
}

/* 메뉴를 폴더의 beforeId 앞(없으면 맨 끝)으로 옮긴다. folderId가 비면 숨김 */
function placeMenu(menuId, folderId, beforeId = null) {
  if (menuId === beforeId) return;
  for (const f of state.menuFolders) f.items = (f.items || []).filter(id => id !== menuId);
  const dest = state.menuFolders.find(f => f.id === folderId);
  if (!dest) return;
  const at = beforeId ? dest.items.indexOf(beforeId) : -1;
  dest.items.splice(at < 0 ? dest.items.length : at, 0, menuId);
}

window.moveMenuFolder = async (folderId, delta) => {
  const list = state.menuFolders;
  const from = list.findIndex(f => f.id === folderId);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= list.length) return;
  list.splice(to, 0, ...list.splice(from, 1));
  await saveState();
  renderAll();
};

/* 끌어서 이동: 화면이 다시 그려져도 동작하도록 문서에서 한 번만 받는다 */
function menuDropTarget(e) {
  const folder = e.target.closest?.('.menu-folder');
  if (!folder) return null;
  let row = e.target.closest('.menu-row');
  if (row) {
    const r = row.getBoundingClientRect();
    if (e.clientY > r.top + r.height / 2) row = row.nextElementSibling;
  }
  return { folder, row };
}
const clearMenuDropMarks = () => document.querySelectorAll('.menu-folder.drag-over, .menu-row.drop-before')
  .forEach(el => el.classList.remove('drag-over', 'drop-before'));

document.addEventListener('dragstart', (e) => {
  const row = e.target.closest?.('.menu-row[draggable]');
  if (!row) return;
  menuDragId = row.dataset.menuId;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', menuDragId);
  row.classList.add('dragging');
});
document.addEventListener('dragover', (e) => {
  if (!menuDragId) return;
  clearMenuDropMarks();
  const t = menuDropTarget(e);
  if (!t) return;
  e.preventDefault();
  t.folder.classList.add('drag-over');
  t.row?.classList.add('drop-before');
});
document.addEventListener('drop', async (e) => {
  if (!menuDragId) return;
  const t = menuDropTarget(e);
  const id = menuDragId;
  menuDragId = null;
  if (!t) return;
  e.preventDefault();
  placeMenu(id, t.folder.dataset.folderId, t.row?.dataset.menuId);
  await saveState();
  renderAll();
});
document.addEventListener('dragend', () => {
  menuDragId = null;
  clearMenuDropMarks();
  document.querySelectorAll('.menu-row.dragging').forEach(el => el.classList.remove('dragging'));
});

/* ---------------- 수정 창 ---------------- */
window.openMenuItemEditor = (kind, id) => {
  if (kind === 'logo') {
    menuDraft = { kind, id, name: '상단 로고', emoji: state.site.logoEmoji || '🌌', image: state.site.logoImage || '' };
  } else {
    const src = (kind === 'folder' ? state.menuFolders : state.menus).find(x => x.id === id);
    if (!src) return;
    menuDraft = { kind, id, name: src.name, emoji: src.emoji || '', image: src.iconImage || '' };
  }
  const canMove = kind === 'menu' && id !== 'settings';
  const current = canMove ? findMenuFolderOf(id)?.id : null;

  openModal(`
    <div class="section-bar">
      <div class="section-title">${kind === 'folder' ? '폴더' : kind === 'logo' ? '상단 로고' : '메뉴'} 수정</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        <div class="icon-preview-box menu-draft-preview" id="menuDraftPreview"></div>
        <label class="btn btn-primary" style="cursor:pointer;">
          🖼️ 내 이미지 올리기
          <input type="file" accept="image/*" style="display:none" onchange="setMenuDraftImage(this)" />
        </label>
        <button class="btn btn-sm" id="menuDraftClear" onclick="clearMenuDraftImage()">이미지 빼기</button>
      </div>
      <div>
        <span class="form-label">또는 이모지 고르기</span>
        <div class="menu-emoji-grid">
          ${MENU_EMOJI_CHOICES.map(e => `<button type="button" data-emoji="${e}" onclick="setMenuDraftEmoji('${e}')">${e}</button>`).join('')}
        </div>
        <input class="input" id="menuDraftEmoji" aria-label="이모지 직접 입력" placeholder="이모지 직접 입력" value="${esc(menuDraft.emoji)}" style="max-width:170px;margin-top:8px;" oninput="setMenuDraftEmoji(this.value)" />
      </div>
      ${kind === 'logo' ? '' : `<div><label class="form-label" for="menuDraftName">이름</label><input class="input" id="menuDraftName" value="${esc(menuDraft.name)}" /></div>`}
      ${canMove ? `
        <div>
          <label class="form-label" for="menuDraftFolder">들어갈 폴더</label>
          <select class="select" id="menuDraftFolder">
            ${state.menuFolders.map(f => `<option value="${f.id}" ${f.id === current ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
            <option value="" ${current ? '' : 'selected'}>숨기기</option>
          </select>
        </div>` : ''}
      <div class="btn-row" style="justify-content:space-between;">
        ${kind === 'folder' && state.menuFolders.length > 1 ? `<button class="btn btn-danger" onclick="deleteMenuFolder('${id}')">폴더 삭제</button>` : '<span></span>'}
        <div class="btn-row">
          <button class="btn" onclick="closeModal()">취소</button>
          <button class="btn btn-primary" onclick="saveMenuDraft()">저장</button>
        </div>
      </div>
    </div>
  `);
  paintMenuDraft();
};

function paintMenuDraft() {
  document.getElementById('menuDraftPreview').innerHTML = menuIconHtml(menuDraft.image, menuDraft.emoji);
  document.getElementById('menuDraftClear').hidden = !menuDraft.image;
  document.querySelectorAll('.menu-emoji-grid button').forEach(b =>
    b.classList.toggle('active', !menuDraft.image && b.dataset.emoji === menuDraft.emoji));
}

window.setMenuDraftEmoji = (emoji) => {
  menuDraft.emoji = emoji.trim();
  menuDraft.image = '';
  const input = document.getElementById('menuDraftEmoji');
  if (input !== document.activeElement) input.value = menuDraft.emoji;
  paintMenuDraft();
};

window.setMenuDraftImage = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  const draft = menuDraft;
  const url = await readFileAsDataURL(f);
  const probe = new Image();
  probe.src = url;
  try {
    await probe.decode();
  } catch {
    return showToast('열 수 없는 이미지 형식입니다. PNG나 JPG로 올려 주세요.');
  }
  draft.image = url;
  if (draft === menuDraft) paintMenuDraft();
};

window.clearMenuDraftImage = () => {
  menuDraft.image = '';
  paintMenuDraft();
};

window.saveMenuDraft = async () => {
  const d = menuDraft;
  if (d.kind === 'logo') {
    state.site.logoImage = d.image;
    state.site.logoEmoji = d.emoji || '🌌';
  } else {
    const target = (d.kind === 'folder' ? state.menuFolders : state.menus).find(x => x.id === d.id);
    if (!target) {
      closeModal();
      return showToast('상대가 이미 삭제한 항목입니다.');
    }
    target.name = document.getElementById('menuDraftName').value.trim() || target.name;
    target.emoji = d.emoji || target.emoji;
    target.iconImage = d.image;
    const folder = document.getElementById('menuDraftFolder');
    if (folder && folder.value !== (findMenuFolderOf(d.id)?.id || '')) placeMenu(d.id, folder.value);
  }
  await saveState();
  closeModal();
  renderAll();
  showToast('저장되었습니다.');
};

/* ---------------- 폴더 추가 / 삭제 ---------------- */
window.addMenuFolder = async () => {
  const name = prompt('새 폴더 이름을 입력하세요:', '새 폴더');
  if (!name?.trim()) return;
  state.menuFolders.push({ id: uid('fld'), name: name.trim(), emoji: '📁', iconImage: '', items: [] });
  await saveState();
  renderAll();
  showToast('새 폴더가 추가되었습니다. 메뉴를 끌어다 넣어 보세요.');
};

window.deleteMenuFolder = async (folderId) => {
  const target = state.menuFolders.find(f => f.id === folderId);
  if (!target || state.menuFolders.length < 2) return;
  const heir = state.menuFolders.find(f => f !== target);
  if (!confirm(`'${target.name}' 폴더를 삭제할까요? 안의 메뉴는 '${heir.name}' 폴더로 이동됩니다.`)) return;
  heir.items = [...(heir.items || []), ...(target.items || [])];
  state.menuFolders = state.menuFolders.filter(f => f !== target);
  await saveState();
  closeModal();
  renderAll();
};
