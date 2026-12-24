/* ==========================================================================
   메인 대문 (넓은 캔버스 + 우측 캘린더/BGM/영수증 + 자유배치 클리커)
   ========================================================================== */
function renderRailCalendar() {
  const y = calViewYear;
  const m = calViewMonth;
  const firstDow = new Date(y, m, 1).getDay();
  const lastDate = new Date(y, m + 1, 0).getDate();
  const today = todayYMD();
  const dayEvs = getEventsForDate(calSelectedDate);

  const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const dows = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  let cells = dows.map(d => `<div class="rail-cal-dow">${d}</div>`).join('');
  for (let i = 0; i < firstDow; i++) {
    cells += `<div class="rail-cal-day" style="opacity:0.22;cursor:default;"></div>`;
  }
  for (let d = 1; d <= lastDate; d++) {
    const ymd = toYMD(y, m + 1, d);
    const hasEv = getEventsForDate(ymd).length > 0;
    const isToday = ymd === today;
    const isSel = ymd === calSelectedDate;
    cells += `
      <div
        class="rail-cal-day ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}"
        onclick="selectMiniCalDate('${ymd}')"
        title="${ymd}"
      >
        ${d}
        ${hasEv ? `<span class="rail-cal-dot"></span>` : ''}
      </div>
    `;
  }

  return `
    <div class="borderless-widget">
      <div class="rail-heading">
        <span>CALENDAR</span>
        <button class="btn btn-sm" style="padding:2px 8px;font-size:0.7rem;" onclick="goTab('calendar')">OPEN</button>
      </div>
      <div class="rail-cal-month">
        <span>${monthNames[m]} ${y}</span>
        <div class="btn-row" style="gap:4px;">
          <button class="btn btn-sm" style="padding:1px 6px;" onclick="stepMiniCal(-1)">‹</button>
          <button class="btn btn-sm" style="padding:1px 6px;" onclick="stepMiniCal(1)">›</button>
        </div>
      </div>
      <div class="rail-cal-grid">${cells}</div>

      <div style="margin-top:10px;padding-top:8px;font-family:var(--font-ui);font-size:0.75rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <span style="color:var(--text-sub);font-weight:600;">${esc(calSelectedDate)}</span>
          <button class="btn btn-sm" style="padding:1px 6px;font-size:0.68rem;" onclick="openShiftEventModal('${calSelectedDate}')">+ 추가</button>
        </div>
        ${dayEvs.length
          ? dayEvs.map(ev => `
              <div style="display:flex;align-items:center;gap:6px;padding:2px 0;">
                <span class="pair-dot" style="background:${esc(ev.color || 'var(--accent)')}"></span>
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ev.time ? `${esc(ev.time)} ` : ''}${esc(ev.title)}</span>
              </div>
            `).join('')
          : `<div style="color:var(--text-muted);font-size:0.72rem;">일정 없음</div>`
        }
      </div>
    </div>
  `;
}

window.stepMiniCal = (delta) => {
  const d = new Date(calViewYear, calViewMonth + delta, 1);
  calViewYear = d.getFullYear();
  calViewMonth = d.getMonth();
  renderAll();
};

window.selectMiniCalDate = (ymd) => {
  calSelectedDate = ymd;
  renderAll();
};

function renderRailBgm() {
  const bgm = ensureBgmState();
  const track = getCurrentBgmTrack();
  const tracks = bgm.tracks || [];

  if (typeof scheduleBgmAutoPlayCheck === 'function') {
    scheduleBgmAutoPlayCheck();
  }

  return `
    <div class="borderless-widget" id="railBgmWidget">
      <div class="rail-heading">
        <span>PLAYLIST</span>
        <button class="btn btn-sm" onclick="openBgmAddModal()">+ ADD</button>
      </div>

      <div class="rail-bgm-title">${esc(bgmTrackTitle(track))}</div>
      <div class="rail-bgm-sub">${esc(bgmTrackSub(track))}</div>
      <p class="rail-bgm-note" id="railBgmNote" role="status"${bgmNote ? '' : ' hidden'}>${esc(bgmNote)}</p>

      <div class="rail-bgm-bar" style="justify-content:center;gap:14px;margin:14px 0 22px;">
        <button class="rail-bgm-shuffle" onclick="toggleBgmShuffle()" aria-pressed="${bgmShuffle}" aria-label="랜덤 재생" title="랜덤 재생">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
        </button>
        <button class="btn btn-sm" onclick="prevBgmTrack()" title="이전 곡">⏮</button>
        <button class="rail-bgm-play" onclick="toggleBgmPlay()" title="재생/일시정지">
          ${bgmIsPlaying ? '⏸' : '▶'}
        </button>
        <button class="btn btn-sm" onclick="nextBgmTrack()" title="다음 곡">⏭</button>
        <span class="rail-bgm-gap" aria-hidden="true"></span>
      </div>

      <div class="rail-volume">
        <span>VOL</span>
        ${bgmVolumeLocked ? '<span>기기의 음량 버튼으로 조절해 주세요</span>' : `
        <input
          type="range"
          id="railBgmVolume"
          aria-label="BGM 음량"
          min="0"
          max="100"
          value="${bgm.volume ?? 65}"
          style="--vol:${bgm.volume ?? 65}%"
          oninput="setBgmVolume(+this.value)"
        />
        <span class="rail-volume-num">${bgm.volume ?? 65}%</span>`}
      </div>

      <div class="bgm-track-list" style="margin-top:0;">
        ${tracks.map(t => `
          <div class="bgm-track-item ${t.id === track?.id ? 'active' : ''}" data-id="${t.id}" onclick="selectBgmTrack('${t.id}')">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">♪ ${esc(t.title)}</span>
            ${tracks.length > 1 ? `<span onclick="event.stopPropagation();deleteBgmTrack('${t.id}')" style="color:var(--text-muted);">✕</span>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

const RECEIPT_MAX_TODOS = 10;

function renderReceiptWidget() {
  // 최근에 추가한 것부터, 완료한 것은 뒤로
  const todos = [...(state.todos || [])].reverse().sort((a, b) => !!a.done - !!b.done);
  const shown = todos.slice(0, RECEIPT_MAX_TODOS);

  return `
    <div class="borderless-widget">
      <div class="rail-heading">
        <span>TODO RECEIPT</span>
        <button class="btn btn-sm" style="padding:2px 8px;font-size:0.7rem;" onclick="goTab('todo')">TODO</button>
      </div>
      <div class="receipt-widget" id="trpgReceiptWidget">
        <div style="text-align:center;font-weight:700;font-size:0.78rem;letter-spacing:0.04em;">
          ${esc(state.receipt?.shopName || 'HONG × BAEK TODO RECEIPT')}
        </div>
        <div class="receipt-dash"></div>
        ${shown.length ? shown.map(t => `
          <div class="receipt-row" onclick="goTab('todo')" title="클릭해서 To-do 게시판으로 이동">
            <div style="min-width:0;flex:1;">
              <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${t.done ? 'text-decoration:line-through;opacity:0.65;' : ''}">
                #${String(t.num || 0).padStart(2, '0')} ${esc(t.title)}
              </div>
              <div style="font-size:0.66rem;opacity:0.68;">KPC ${esc(t.kpc || '-')} / PC ${esc(t.pc || '-')}</div>
            </div>
            <span style="flex-shrink:0;font-weight:700;">${t.done ? 'DONE' : 'TODO'}</span>
          </div>
        `).join('') : `
          <div style="text-align:center;padding:10px 4px;font-size:0.72rem;opacity:0.72;">
            등록된 To-do 항목이 없습니다.
          </div>
        `}
        ${todos.length > shown.length ? `
          <div style="text-align:center;padding:6px 4px 0;font-size:0.7rem;opacity:0.72;cursor:pointer;" onclick="goTab('todo')">외 ${todos.length - shown.length}개 더 보기</div>
        ` : ''}
        <div class="receipt-dash"></div>
        <div style="display:flex;justify-content:space-between;font-size:0.7rem;font-weight:700;">
          <span>DONE / TOTAL</span>
          <span>${todos.filter(t => t.done).length} / ${todos.length}</span>
        </div>
        <div style="text-align:center;font-size:0.66rem;opacity:0.7;margin-top:6px;">
          ${esc(state.receipt?.footerMsg || 'THANK YOU FOR PLAYING TOGETHER ♥')}
        </div>
        <div class="receipt-barcode"></div>
      </div>
    </div>
  `;
}

let activePolaroidIdx = 0;

// 고른 폴라로이드를 이 기기에 기억한다 (순서가 바뀌어도 같은 사진이 나오도록 id로 저장)
function setActivePolaroid(idx) {
  activePolaroidIdx = idx;
  localStorage.setItem('pairhome_polaroid_id', state.polaroids[idx]?.id || '');
}

function renderSinglePolaroidCard(p, realIdx, roleClass) {
  const list = state.polaroids || [];
  const isMain = roleClass === 'is-main';

  return `
    <div class="polaroid-card ${roleClass}">
      <div class="polaroid-tape"></div>

      <div class="polaroid-actions">
        <label class="polaroid-mini-btn" style="cursor:pointer;" title="사진 변경">
          📷
          <input type="file" accept="image/*" style="display:none" onchange="uploadPolaroidImg(${realIdx}, this)" />
        </label>
        ${list.length > 1 ? `
          <button
            type="button"
            class="polaroid-mini-btn"
            onclick="event.stopPropagation(); deletePolaroidCard(${realIdx})"
            title="이 폴라로이드 삭제"
          >✕</button>
        ` : ''}
      </div>

      <label class="polaroid-photo-box" title="클릭해서 폴라로이드 사진 넣기">
        ${p.image
          ? `<img src="${p.image}" alt="${esc(p.caption || '폴라로이드')}" />`
          : `<span style="font-size:${isMain ? '26px' : '20px'};">📷</span><span>${isMain ? '클릭해서 사진 넣기' : '사진'}</span>`
        }
        <input type="file" accept="image/*" style="display:none" onchange="uploadPolaroidImg(${realIdx}, this)" />
      </label>

      <div class="polaroid-caption-row">
        <input
          class="polaroid-caption-input"
          value="${esc(p.caption || '')}"
          placeholder="${isMain ? '여기에 짧은 한마디...' : '메모'}"
          onchange="updatePolaroidCaption(${realIdx}, this.value)"
        />
        ${isMain && p.date ? `<div class="polaroid-date-text">${esc(p.date)}</div>` : ''}
      </div>

      ${isMain ? `
        <div class="polaroid-nav-bar">
          <button type="button" class="polaroid-arrow-btn" onclick="stepPolaroid(-1)" title="이전 사진">&lt;</button>
          <div class="polaroid-dots">
            ${list.map((_, i) => `
              <button
                type="button"
                class="polaroid-dot ${i === realIdx ? 'active' : ''}"
                onclick="selectPolaroid(${i})"
                aria-label="${i + 1}번째 사진"
              ></button>
            `).join('')}
          </div>
          <button type="button" class="polaroid-arrow-btn" onclick="stepPolaroid(1)" title="다음 사진">&gt;</button>
        </div>
      ` : ''}
    </div>
  `;
}

function renderPolaroidWidget() {
  const list = state.polaroids || [];
  if (!list.length) return '';

  const savedIdx = list.findIndex(p => p.id === localStorage.getItem('pairhome_polaroid_id'));
  if (savedIdx >= 0) activePolaroidIdx = savedIdx;
  if (activePolaroidIdx >= list.length) activePolaroidIdx = 0;
  if (activePolaroidIdx < 0) activePolaroidIdx = list.length - 1;

  const len = list.length;
  const mainIdx = activePolaroidIdx;
  const leftIdx = len > 1 ? (mainIdx - 1 + len) % len : -1;
  const rightIdx = len > 2 ? (mainIdx + 1) % len : -1;

  return `
    <div class="borderless-widget">
      <div class="polaroid-showcase">
        ${leftIdx !== -1 ? renderSinglePolaroidCard(list[leftIdx], leftIdx, 'is-side is-left') : ''}
        ${renderSinglePolaroidCard(list[mainIdx], mainIdx, 'is-main')}
        ${rightIdx !== -1 ? renderSinglePolaroidCard(list[rightIdx], rightIdx, 'is-side is-right') : ''}
      </div>
      <div style="display:flex;justify-content:center;margin-top:4px;">
        <button
          type="button"
          class="btn btn-sm"
          style="opacity:0.85;font-size:0.74rem;"
          onclick="addPolaroidCard()"
        >+ 폴라로이드 추가</button>
      </div>
    </div>
  `;
}

window.stepPolaroid = (delta) => {
  const len = state.polaroids?.length || 0;
  if (!len) return;
  setActivePolaroid((activePolaroidIdx + delta + len) % len);
  renderAll();
};

window.selectPolaroid = (idx) => {
  setActivePolaroid(idx);
  renderAll();
};

window.uploadPolaroidImg = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.polaroids[idx].image = await readFileAsDataURL(f);
  if (!state.polaroids[idx].date) state.polaroids[idx].date = todayYMD();
  setActivePolaroid(idx);
  await saveState();
  renderAll();
  showToast('폴라로이드 사진이 등록되었습니다.');
};

window.updatePolaroidCaption = async (idx, val) => {
  if (!state.polaroids?.[idx]) return;
  state.polaroids[idx].caption = val;
  await saveState();
};

window.addPolaroidCard = async () => {
  state.polaroids.push({
    id: uid('pol'),
    image: '',
    caption: '',
    date: todayYMD()
  });
  setActivePolaroid(state.polaroids.length - 1);
  await saveState();
  renderAll();
};

window.deletePolaroidCard = async (idx) => {
  if (!confirm('이 폴라로이드를 삭제할까요?')) return;
  state.polaroids.splice(idx, 1);
  if (idx === activePolaroidIdx) setActivePolaroid(Math.max(0, Math.min(idx, state.polaroids.length - 1)));
  await saveState();
  renderAll();
};

function renderHome(root) {
  markVisibleChatRead(); // 미니 톡으로 보고 있는 대화는 읽은 것으로 처리
  const syncedRoomHtml = state.myroom.syncToHome ? `
    <div class="borderless-widget">
      <div class="rail-heading" style="margin-bottom:8px;">
        <span>${esc(state.myroom.title || 'MY ROOM')}</span>
        <button class="btn btn-sm" style="padding:2px 8px;font-size:0.7rem;" onclick="goTab('myroom')">방 꾸미기</button>
      </div>
      ${buildMyroomStageHTML(false)}
    </div>
  ` : '';

  root.innerHTML = `
    <div class="home-board-layout">
      <div class="home-canvas-area" id="homeCanvasArea">
        ${renderPolaroidWidget()}
        ${syncedRoomHtml}
        ${renderFreeClickers()}
      </div>

      <aside class="home-right-rail">
        ${renderRailCalendar()}
        ${renderRailBgm()}
        ${renderReceiptWidget()}
      </aside>
    </div>
  `;

  bindClickerEvents();
}