let selectedMyroomItemId = null;
let draggedMyroomIndex = null;
let draggingStageItemIdx = null;
let resizingStageItemIdx = null;
let stageDragOffset = { x: 0, y: 0 };
let stageResizeStart = { mouseX: 0, mouseY: 0, baseScale: 1, baseW: 110, baseH: 110 };

function ensureMyroomState() {
  if (!state.myroom || typeof state.myroom !== 'object') {
    state.myroom = {};
  }
  if (!Array.isArray(state.myroom.items)) {
    state.myroom.items = [];
  }
  if (typeof state.myroom.title !== 'string') {
    state.myroom.title = 'MY ROOM';
  }
  if (typeof state.myroom.syncToHome !== 'boolean') {
    state.myroom.syncToHome = true;
  }
  return state.myroom;
}

function getMyroomItems() {
  return ensureMyroomState().items;
}

function getMyroomItemSrc(item) {
  return item?.image || item?.src || item?.url || '';
}

function renderMyroomLayerThumb(item) {
  const src = getMyroomItemSrc(item);
  if (src) {
    return `<img src="${esc(src)}" alt="${esc(item.name || '레이어')}" />`;
  }
  return `<span style="font-size:18px;line-height:1;">${esc(item.emoji || '🧩')}</span>`;
}

// 홈 화면에서도 공용으로 쓸 수 있는 마이홈 스테이지 HTML
// 직접 고른 배경이 없으면 테마에 맞는 기본 배경(style.css)을 쓴다
const MYROOM_DEFAULT_BG = createDefaultState().myroom.bgColor;

function buildMyroomStageHTML(isEditor = false) {
  const room = ensureMyroomState();
  const items = room.items;
  const bgStyle = room.bgImage
    ? `background-image:url('${esc(room.bgImage)}');background-size:cover;background-position:center;`
    : (room.bgColor && room.bgColor !== MYROOM_DEFAULT_BG ? `background:${esc(room.bgColor)};` : '');

  const layerNodes = items.map((item, idx) => {
    const id = String(item.id ?? idx);
    const isSelected = isEditor && String(selectedMyroomItemId) === id;
    const x = Number(item.x ?? 80);
    const y = Number(item.y ?? 80);
    const scale = Number(item.scale ?? 1);
    const rotate = Number(item.rotate ?? 0);
    const flipX = item.flipX ? -1 : 1;
    const zIndex = items.length - idx;
    const src = getMyroomItemSrc(item);

    const contentHtml = src
      ? `<img src="${esc(src)}" alt="${esc(item.name || '아이템')}" style="width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;" />`
      : `<span style="font-size:${Math.round(36 * scale)}px;line-height:1;pointer-events:none;user-select:none;">${esc(item.emoji || '🧩')}</span>`;

    const widthPx = Math.max(24, Math.round(Number(item.width || 110) * scale));
    const heightPx = Math.max(24, Math.round(Number(item.height || 110) * scale));

    const resizeHandleHtml = isSelected
      ? `<div class="myroom-resize-handle" title="드래그해서 크기 조절" onpointerdown="startStageItemResize(event, ${idx})"></div>`
      : '';

    return `
      <div
        class="myroom-stage-item ${isSelected ? 'is-selected' : ''}"
        data-stage-index="${idx}"
        data-id="${esc(id)}"
        style="
          position:absolute;
          left:${x}px;
          top:${y}px;
          width:${widthPx}px;
          height:${heightPx}px;
          transform:rotate(${rotate}deg) scaleX(${flipX});
          z-index:${zIndex};
          cursor:${isEditor ? 'grab' : 'default'};
          user-select:none;
        "
        ${isEditor ? `onpointerdown="startStageItemDrag(event, ${idx})"` : ''}
      >
        ${contentHtml}
        ${resizeHandleHtml}
      </div>
    `;
  }).join('');

  return `
    <div class="myroom-fit">
    <div
      class="myroom-stage"
      id="${isEditor ? 'myroomEditorStage' : 'myroomHomeStage'}"
      style="position:relative;min-height:420px;border-radius:16px;overflow:hidden;${bgStyle}"
      ${isEditor ? `onclick="if(event.target===this){selectedMyroomItemId=null;renderAll();}"` : ''}
    >
      ${layerNodes}
    </div>
    </div>
  `;
}

/* 방은 PC 크기의 px 좌표로 꾸며져 있으므로, 좁은 화면에서는 방 전체를 그대로 축소해 보여 준다 */
const MYROOM_BASE_WIDTH = 760;

function fitMyroomStages() {
  document.querySelectorAll('.myroom-fit').forEach((fit) => {
    const stage = fit.firstElementChild;
    const width = fit.clientWidth;
    const small = width > 0 && width < 640;
    if (!small) {
      if (fit.style.height) {
        fit.style.height = '';
        Object.assign(stage.style, { width: '', height: '', transform: '' });
      }
      return;
    }
    // 배치된 이미지가 모두 들어오는 크기를 기준으로 줄인다
    let right = 0;
    let bottom = 0;
    for (const item of getMyroomItems()) {
      const scale = Number(item.scale ?? 1);
      right = Math.max(right, Number(item.x ?? 80) + Number(item.width || 110) * scale);
      bottom = Math.max(bottom, Number(item.y ?? 80) + Number(item.height || 110) * scale);
    }
    const w = Math.min(1100, Math.max(MYROOM_BASE_WIDTH, right));
    const h = Math.min(w, Math.max(w * 9 / 16, 420, bottom));
    const zoom = width / w;
    Object.assign(stage.style, { width: `${w}px`, height: `${h}px`, transform: `scale(${zoom})` });
    fit.style.height = `${h * zoom}px`;
  });
}

// 화면에 실제로 보이는 방의 축소 비율 (손가락·마우스 이동 거리를 방 좌표로 바꿀 때 쓴다)
function getMyroomStageZoom() {
  const stage = document.getElementById('myroomEditorStage');
  return stage?.offsetWidth ? stage.getBoundingClientRect().width / stage.offsetWidth : 1;
}

window.addEventListener('resize', fitMyroomStages);

// 선택된 이미지 속성 조절 패널 (퍼센티지 텍스트/슬라이더 크기, 회전, 좌표, 반전)
function buildMyroomInspectorHTML() {
  const items = getMyroomItems();
  const idx = items.findIndex((it, i) => String(it.id ?? i) === String(selectedMyroomItemId));
  if (idx === -1) {
    return `
      <div style="font-size:0.8rem;color:var(--text-muted);padding:10px 4px;text-align:center;">
        방 안의 이미지나 아래 레이어를 클릭하면<br/>크기와 각도를 조절할 수 있어요.
      </div>
    `;
  }

  const item = items[idx];
  const scale = Number(item.scale ?? 1);
  const pct = Math.round(scale * 100);
  const rotate = Number(item.rotate ?? 0);
  const x = Math.round(Number(item.x ?? 0));
  const y = Math.round(Number(item.y ?? 0));

  return `
    <div id="myroomInspectorBox" style="display:flex;flex-direction:column;gap:10px;padding:10px;border-radius:12px;background:rgba(143,125,242,0.08);border:1px solid rgba(143,125,242,0.22);margin-bottom:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <input
          type="text"
          class="input"
          value="${esc(item.name || `레이어 ${idx + 1}`)}"
          onchange="updateMyroomItemProp(${idx}, 'name', this.value)"
          style="font-size:0.82rem;padding:4px 8px;font-weight:700;"
        />
        <button
          type="button"
          class="myroom-layer-btn"
          onclick="updateMyroomItemProp(${idx}, 'flipX', ${!item.flipX})"
          title="좌우 반전"
        >↔ 반전</button>
      </div>

      <label style="display:flex;flex-direction:column;gap:5px;font-size:0.76rem;color:var(--text-sub);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span>크기 (%)</span>
          <div style="display:inline-flex;align-items:center;gap:4px;">
            <input
              id="myroomScalePctInput"
              type="number"
              class="input"
              min="10"
              max="500"
              step="1"
              value="${pct}"
              onkeydown="if(event.key==='Enter'){this.blur();}"
              onchange="applyMyroomScalePercent(${idx}, this.value)"
              style="width:66px;padding:2px 6px;font-size:0.78rem;font-weight:700;text-align:right;"
            />
            <span style="font-weight:700;">%</span>
          </div>
        </div>
        <input
          id="myroomScaleRange"
          type="range"
          min="10"
          max="300"
          step="1"
          value="${Math.min(300, Math.max(10, pct))}"
          oninput="previewMyroomScalePercent(${idx}, this.value)"
          onchange="applyMyroomScalePercent(${idx}, this.value)"
        />
      </label>

      <label style="display:flex;flex-direction:column;gap:4px;font-size:0.76rem;color:var(--text-sub);">
        <div style="display:flex;justify-content:space-between;">
          <span>회전 각도</span>
          <strong>${rotate}°</strong>
        </div>
        <input
          type="range"
          min="-180"
          max="180"
          step="1"
          value="${rotate}"
          oninput="previewMyroomItemTransform(${idx}, 'rotate', this.value)"
          onchange="updateMyroomItemProp(${idx}, 'rotate', Number(this.value))"
        />
      </label>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:0.76rem;color:var(--text-sub);">
        <label style="display:flex;align-items:center;gap:6px;">
          <span>X</span>
          <input
            type="number"
            class="input"
            value="${x}"
            onchange="updateMyroomItemProp(${idx}, 'x', Number(this.value))"
            style="padding:3px 6px;font-size:0.78rem;"
          />
        </label>
        <label style="display:flex;align-items:center;gap:6px;">
          <span>Y</span>
          <input
            type="number"
            class="input"
            value="${y}"
            onchange="updateMyroomItemProp(${idx}, 'y', Number(this.value))"
            style="padding:3px 6px;font-size:0.78rem;"
          />
        </label>
      </div>
    </div>
  `;
}

// 배치된 레이어 목록(왼쪽 썸네일 + 드래그 순서 변경 + 위/아래 버튼 이동)
function buildMyroomLayersListHTML() {
  const items = getMyroomItems();
  if (!items.length) {
    return `<div style="font-size:0.82rem;color:var(--text-muted);padding:12px 6px;">아직 배치된 레이어가 없습니다.</div>`;
  }

  return `
    <div class="myroom-layer-list" id="myroomLayerList">
      ${items.map((item, idx) => {
        const id = String(item.id ?? idx);
        const isSelected = String(selectedMyroomItemId) === id;
        const label = item.name || item.label || `레이어 ${idx + 1}`;
        const x = Math.round(Number(item.x ?? 0));
        const y = Math.round(Number(item.y ?? 0));
        const pct = Math.round(Number(item.scale ?? 1) * 100);

        return `
          <div
            class="myroom-layer-item ${isSelected ? 'is-selected' : ''}"
            draggable="true"
            data-index="${idx}"
            data-id="${esc(id)}"
            onclick="selectMyroomLayer('${esc(id)}')"
          >
            <div class="myroom-layer-left">
              <div class="myroom-layer-thumb">
                ${renderMyroomLayerThumb(item)}
              </div>
              <div class="myroom-layer-meta">
                <span class="myroom-layer-name">${esc(label)}</span>
                <span class="myroom-layer-sub">순서 ${idx + 1} · ${pct}% · (${x}, ${y})</span>
              </div>
            </div>

            <div class="myroom-layer-controls" onclick="event.stopPropagation()">
              <button
                type="button"
                class="myroom-layer-btn"
                title="앞/위로 이동"
                onclick="moveMyroomLayer(${idx}, -1)"
                ${idx === 0 ? 'disabled style="opacity:0.35;cursor:default;"' : ''}
              >▲</button>
              <button
                type="button"
                class="myroom-layer-btn"
                title="뒤/아래로 이동"
                onclick="moveMyroomLayer(${idx}, 1)"
                ${idx === items.length - 1 ? 'disabled style="opacity:0.35;cursor:default;"' : ''}
              >▼</button>
              <button
                type="button"
                class="myroom-layer-btn is-danger"
                title="레이어 삭제"
                onclick="deleteMyroomLayer(${idx})"
              >✕</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function bindMyroomLayerDragEvents() {
  const listEl = document.getElementById('myroomLayerList');
  if (!listEl) return;

  const rows = listEl.querySelectorAll('.myroom-layer-item');
  rows.forEach((row) => {
    row.addEventListener('dragstart', (e) => {
      draggedMyroomIndex = Number(row.dataset.index);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(draggedMyroomIndex));
    });

    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      rows.forEach(r => r.classList.remove('is-drag-over'));
      row.classList.add('is-drag-over');
    });

    row.addEventListener('dragleave', () => {
      row.classList.remove('is-drag-over');
    });

    row.addEventListener('drop', async (e) => {
      e.preventDefault();
      row.classList.remove('is-drag-over');
      const fromIdx = draggedMyroomIndex !== null
        ? draggedMyroomIndex
        : Number(e.dataTransfer.getData('text/plain'));
      const toIdx = Number(row.dataset.index);
      draggedMyroomIndex = null;

      if (Number.isNaN(fromIdx) || Number.isNaN(toIdx) || fromIdx === toIdx) return;

      const items = getMyroomItems();
      const [moved] = items.splice(fromIdx, 1);
      items.splice(toIdx, 0, moved);

      await saveState();
      renderAll();
    });

    row.addEventListener('dragend', () => {
      draggedMyroomIndex = null;
      rows.forEach(r => r.classList.remove('is-drag-over'));
    });
  });
}

function syncStageNodeVisual(idx) {
  const item = getMyroomItems()[idx];
  if (!item) return;
  const stageEl = document.getElementById('myroomEditorStage');
  const node = stageEl?.querySelector(`.myroom-stage-item[data-stage-index="${idx}"]`);
  if (!node) return;

  const scale = Number(item.scale ?? 1);
  const rotate = Number(item.rotate ?? 0);
  const flipX = item.flipX ? -1 : 1;
  node.style.width = `${Math.max(24, Math.round(Number(item.width || 110) * scale))}px`;
  node.style.height = `${Math.max(24, Math.round(Number(item.height || 110) * scale))}px`;
  node.style.transform = `rotate(${rotate}deg) scaleX(${flipX})`;
}

// 퍼센티지 슬라이더 드래그 중 실시간 미리보기
window.previewMyroomScalePercent = (idx, rawPct) => {
  const items = getMyroomItems();
  const item = items[idx];
  if (!item) return;

  const pct = Math.min(500, Math.max(10, Number(rawPct) || 100));
  item.scale = Number((pct / 100).toFixed(3));
  syncStageNodeVisual(idx);

  const numInput = document.getElementById('myroomScalePctInput');
  if (numInput && document.activeElement !== numInput) {
    numInput.value = String(pct);
  }
};

// 퍼센티지 입력 확정 및 저장
window.applyMyroomScalePercent = async (idx, rawPct) => {
  const items = getMyroomItems();
  if (!items[idx]) return;

  const parsed = Number(rawPct);
  if (Number.isNaN(parsed)) return;
  const pct = Math.min(500, Math.max(10, parsed));
  items[idx].scale = Number((pct / 100).toFixed(3));

  await saveState();
  renderAll();
};

// 회전 슬라이더 드래그 중 실시간 미리보기
window.previewMyroomItemTransform = (idx, prop, rawVal) => {
  const items = getMyroomItems();
  const item = items[idx];
  if (!item) return;

  item[prop] = Number(rawVal);
  syncStageNodeVisual(idx);
};

window.updateMyroomItemProp = async (idx, prop, val) => {
  const items = getMyroomItems();
  if (!items[idx]) return;
  items[idx][prop] = val;
  await saveState();
  renderAll();
};

// 모서리 핸들을 직접 드래그해서 크기 조절
window.startStageItemResize = (e, idx) => {
  if (e.button !== 0) return;
  const items = getMyroomItems();
  const item = items[idx];
  if (!item) return;

  e.preventDefault();
  e.stopPropagation();

  resizingStageItemIdx = idx;
  selectedMyroomItemId = String(item.id ?? idx);

  const zoom = getMyroomStageZoom();
  const baseW = Number(item.width || 110);
  const baseH = Number(item.height || 110);
  const baseScale = Number(item.scale ?? 1);
  const curW = Math.max(24, baseW * baseScale);
  const curH = Math.max(24, baseH * baseScale);

  stageResizeStart = {
    mouseX: e.clientX,
    mouseY: e.clientY,
    baseScale,
    curW,
    curH
  };

  const onMouseMove = (moveEvent) => {
    if (resizingStageItemIdx === null) return;
    const targetItem = getMyroomItems()[resizingStageItemIdx];
    if (!targetItem) return;

    const dx = (moveEvent.clientX - stageResizeStart.mouseX) / zoom;
    const dy = (moveEvent.clientY - stageResizeStart.mouseY) / zoom;
    const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;

    const nextW = Math.max(28, stageResizeStart.curW + delta);
    const ratio = nextW / Math.max(28, stageResizeStart.curW);
    const nextScale = Math.min(5, Math.max(0.1, Number((stageResizeStart.baseScale * ratio).toFixed(3))));

    targetItem.scale = nextScale;
    syncStageNodeVisual(resizingStageItemIdx);

    const pct = Math.round(nextScale * 100);
    const numInput = document.getElementById('myroomScalePctInput');
    const rangeInput = document.getElementById('myroomScaleRange');
    if (numInput) numInput.value = String(pct);
    if (rangeInput) rangeInput.value = String(Math.min(300, Math.max(10, pct)));
  };

  const onMouseUp = async () => {
    window.removeEventListener('pointermove', onMouseMove);
    window.removeEventListener('pointerup', onMouseUp);
    window.removeEventListener('pointercancel', onMouseUp);
    if (resizingStageItemIdx === null) return;
    resizingStageItemIdx = null;
    await saveState();
    renderAll();
  };

  window.addEventListener('pointermove', onMouseMove);
  window.addEventListener('pointerup', onMouseUp);
  window.addEventListener('pointercancel', onMouseUp);
};

// 스테이지 위에서 아이템 좌표 드래그 이동
window.startStageItemDrag = (e, idx) => {
  if (e.button !== 0) return;
  if (e.target.closest?.('.myroom-resize-handle')) return;

  const items = getMyroomItems();
  const item = items[idx];
  if (!item) return;

  e.preventDefault();
  e.stopPropagation();

  draggingStageItemIdx = idx;
  selectedMyroomItemId = String(item.id ?? idx);

  const stageEl = document.getElementById('myroomEditorStage');
  const stageRect = stageEl ? stageEl.getBoundingClientRect() : { left: 0, top: 0 };
  const zoom = getMyroomStageZoom();
  const curX = Number(item.x ?? 80);
  const curY = Number(item.y ?? 80);

  stageDragOffset = {
    x: (e.clientX - stageRect.left) / zoom - curX,
    y: (e.clientY - stageRect.top) / zoom - curY
  };

  const onMouseMove = (moveEvent) => {
    if (draggingStageItemIdx === null) return;
    const targetItem = getMyroomItems()[draggingStageItemIdx];
    if (!targetItem) return;

    const nextX = Math.max(0, Math.round((moveEvent.clientX - stageRect.left) / zoom - stageDragOffset.x));
    const nextY = Math.max(0, Math.round((moveEvent.clientY - stageRect.top) / zoom - stageDragOffset.y));
    targetItem.x = nextX;
    targetItem.y = nextY;

    const node = stageEl?.querySelector(`.myroom-stage-item[data-stage-index="${draggingStageItemIdx}"]`);
    if (node) {
      node.style.left = `${nextX}px`;
      node.style.top = `${nextY}px`;
    }
  };

  const onMouseUp = async () => {
    window.removeEventListener('pointermove', onMouseMove);
    window.removeEventListener('pointerup', onMouseUp);
    window.removeEventListener('pointercancel', onMouseUp);
    if (draggingStageItemIdx === null) return;
    draggingStageItemIdx = null;
    await saveState();
    renderAll();
  };

  window.addEventListener('pointermove', onMouseMove);
  window.addEventListener('pointerup', onMouseUp);
  window.addEventListener('pointercancel', onMouseUp);
};

window.selectMyroomLayer = (id) => {
  selectedMyroomItemId = id;
  renderAll();
};

window.moveMyroomLayer = async (idx, delta) => {
  const items = getMyroomItems();
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= items.length) return;

  const [moved] = items.splice(idx, 1);
  items.splice(targetIdx, 0, moved);

  await saveState();
  renderAll();
};

window.deleteMyroomLayer = async (idx) => {
  if (!confirm('이 이미지를 방에서 뺄까요?')) return;
  const items = getMyroomItems();
  items.splice(idx, 1);
  await saveState();
  renderAll();
};

window.addMyroomImageLayer = async (input) => {
  const file = input.files?.[0];
  if (!file) return;
  const dataUrl = await readFileAsDataURL(file);
  const items = getMyroomItems();
  const newItem = {
    id: typeof uid === 'function' ? uid('layer') : `layer_${Date.now()}`,
    name: file.name.replace(/\.[^.]+$/, ''),
    image: dataUrl,
    x: 90 + (items.length * 16) % 140,
    y: 80 + (items.length * 16) % 120,
    width: 110,
    height: 110,
    scale: 1,
    rotate: 0,
    flipX: false
  };
  items.push(newItem);
  selectedMyroomItemId = String(newItem.id);
  input.value = '';
  await saveState();
  renderAll();
  showToast('이미지가 추가되었습니다.');
};

// 방꾸미기 탭 메인 렌더링
function renderMyroom(root) {
  root.innerHTML = `
    <div class="myroom-edit-layout">
      <div>
        ${buildMyroomStageHTML(true)}
      </div>

      <aside class="card" style="padding:14px;border-radius:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <strong style="font-size:0.9rem;">이미지 조절 & 레이어</strong>
          <label class="btn btn-sm" style="cursor:pointer;margin:0;">
            + 이미지 추가
            <input type="file" accept="image/*" style="display:none" onchange="addMyroomImageLayer(this)" />
          </label>
        </div>

        ${buildMyroomInspectorHTML()}

        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <span style="font-size:0.78rem;font-weight:700;color:var(--text-sub);">배치된 레이어</span>
          <span style="font-size:0.7rem;color:var(--text-muted);">드래그 또는 ▲▼</span>
        </div>
        ${buildMyroomLayersListHTML()}
      </aside>
    </div>
  `;

  bindMyroomLayerDragEvents();
}