/* ==========================================================================
   3교대 근무표 & 2인 일정 맞추기 (오픈 / 미들 / 마감 / 휴무)
   ========================================================================== */
const DEFAULT_PAIR_COLOR_1 = '#c32828';
const DEFAULT_PAIR_COLOR_2 = '#c4b1a0';

const SHIFT_DEFS = [
  { key: 'open',   label: '오픈', short: '오픈', time: '07:00~15:30', cls: 'shift-open' },
  { key: 'middle', label: '미들', short: '미들', time: '11:00~19:30', cls: 'shift-middle' },
  { key: 'close',  label: '마감', short: '마감', time: '14:30~23:00', cls: 'shift-close' },
  { key: 'off',    label: '휴무', short: '휴무', time: '종일 휴무',    cls: 'shift-off' }
];

const SHIFT_DOW_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

let shiftCalYear = new Date().getFullYear();
let shiftCalMonth = new Date().getMonth(); // 0 ~ 11
let shiftCalFilter = 'all'; // 'all' | 'shifts' | 'events'
let shiftCalStampMode = false;
let shiftCalStampOwnerId = null;
let shiftCalStampType = 'open'; // 'open' | 'middle' | 'close' | 'off' | 'erase'
let shiftCalShowShortSlots = false;
let shiftCalLastRoot = null;
let shiftCalSaveTimer = null;

function shiftCalEnsureState() {
  if (!state.shiftSchedules || typeof state.shiftSchedules !== 'object') {
    state.shiftSchedules = {};
  }
  return state.shiftSchedules;
}

function shiftCalRerender() {
  if (shiftCalLastRoot && document.body.contains(shiftCalLastRoot)) {
    renderCalendar(shiftCalLastRoot);
  } else if (typeof renderAll === 'function') {
    renderAll();
  }
}

function shiftCalScheduleSave() {
  clearTimeout(shiftCalSaveTimer);
  shiftCalSaveTimer = setTimeout(async () => {
    try {
      if (typeof saveState === 'function') {
        await saveState();
      }
    } catch (err) {
      console.error('[calendar] saveState error:', err);
      if (typeof showToast === 'function') {
        showToast('근무표 저장 중 오류가 발생했습니다. F12 콘솔을 확인해 주세요.');
      }
    }
  }, 220);
}

function shiftCalApplyDefaultPairColorsOnce() {
  if (state._pairColorsAppliedV1) return false;
  ['owners', 'characters', 'chars', 'profiles'].forEach((key) => {
    const box = state[key];
    if (!box || typeof box !== 'object') return;
    const list = Array.isArray(box) ? box : Object.values(box);
    if (list[0] && typeof list[0] === 'object') list[0].color = DEFAULT_PAIR_COLOR_1;
    if (list[1] && typeof list[1] === 'object') list[1].color = DEFAULT_PAIR_COLOR_2;
  });
  state._pairColorsAppliedV1 = true;
  shiftCalScheduleSave();
  return true;
}

function shiftCalGetEventArray() {
  if (Array.isArray(state.calendarEvents)) return state.calendarEvents;
  if (Array.isArray(state.events)) return state.events;
  if (state.calendar && Array.isArray(state.calendar.events)) return state.calendar.events;
  state.calendarEvents = [];
  return state.calendarEvents;
}

function shiftCalSetEventArray(nextList) {
  if (Array.isArray(state.calendarEvents)) {
    state.calendarEvents = nextList;
  } else if (Array.isArray(state.events)) {
    state.events = nextList;
  } else if (state.calendar && Array.isArray(state.calendar.events)) {
    state.calendar.events = nextList;
  } else {
    state.calendarEvents = nextList;
  }
}

function shiftCalPickOwnerName(entry) {
  if (typeof entry === 'string') return entry.trim();
  if (entry && typeof entry === 'object') {
    return String(
      entry.ownerName || entry.owner || entry.nickname || entry.name || entry.displayName || ''
    ).trim();
  }
  return '';
}

function shiftCalGetOwners() {
  const roots = [state, state.settings, state.site, state.auth].filter(Boolean);
  let name1 = '';
  let name2 = '';

  for (const r of roots) {
    for (const key of ['owners', 'ownerAccounts', 'ownerList', 'ownerNames', 'accounts']) {
      const box = r[key];
      if (!box || typeof box !== 'object') continue;
      const list = Array.isArray(box) ? box : Object.values(box);
      if (list.length >= 2) {
        const n1 = shiftCalPickOwnerName(list[0]);
        const n2 = shiftCalPickOwnerName(list[1]);
        if (n1 && n2) {
          name1 = n1;
          name2 = n2;
          break;
        }
      }
    }
    if (name1 && name2) break;

    const pairs = [
      [r.owner1, r.owner2],
      [r.ownerA, r.ownerB],
      [r.owner1Name, r.owner2Name],
      [r.ownerAName, r.ownerBName],
      [r.hongOwner, r.baekOwner]
    ];
    for (const [a, b] of pairs) {
      const n1 = shiftCalPickOwnerName(a);
      const n2 = shiftCalPickOwnerName(b);
      if (n1 && n2) {
        name1 = n1;
        name2 = n2;
        break;
      }
    }
    if (name1 && name2) break;

    for (const cKey of ['characters', 'chars', 'profiles']) {
      const cBox = r[cKey];
      if (!cBox || typeof cBox !== 'object') continue;
      const cList = Array.isArray(cBox) ? cBox : Object.values(cBox);
      if (cList.length >= 2 && typeof cList[0] === 'object' && typeof cList[1] === 'object') {
        const n1 = String(cList[0].ownerName || cList[0].owner || '').trim();
        const n2 = String(cList[1].ownerName || cList[1].owner || '').trim();
        if (n1 && n2) {
          name1 = n1;
          name2 = n2;
          break;
        }
      }
    }
    if (name1 && name2) break;
  }

  return [
    { id: 'owner1', name: name1 || '오너 1', color: DEFAULT_PAIR_COLOR_1 },
    { id: 'owner2', name: name2 || '오너 2', color: DEFAULT_PAIR_COLOR_2 }
  ];
}

function shiftCalDateKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function shiftCalDow(dateKey) {
  const parts = String(dateKey || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  return SHIFT_DOW_LABELS[new Date(parts[0], parts[1] - 1, parts[2]).getDay()] || '';
}

function shiftCalShortDate(dateKey) {
  const parts = String(dateKey || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return String(dateKey || '');
  const dow = shiftCalDow(dateKey);
  return `${parts[1]}/${parts[2]}(${dow})`;
}

function shiftCalFindDef(key) {
  return SHIFT_DEFS.find(s => s.key === key) || null;
}

function shiftCalEvaluateMatch(s1, s2) {
  if (!s1 || !s2) return null;
  const pair = [s1, s2].sort().join('+');

  if (pair === 'off+off') {
    return { tier: 'best', badge: '🌟 동시 휴무', slot: '종일 가능 (동시 휴무)' };
  }
  if (pair === 'off+open') {
    return { tier: 'good', badge: '✨ 오후~저녁', slot: '오후~저녁 가능 (오픈 퇴근 후)' };
  }
  if (pair === 'close+off') {
    return { tier: 'good', badge: '✨ 오전~점심', slot: '오전~점심 가능 (마감 출근 전)' };
  }
  if (pair === 'middle+off') {
    return { tier: 'good', badge: '✨ 전후 가능', slot: '저녁 늦게 / 오전 가능 (미들 전후)' };
  }
  if (pair === 'open+open') {
    return { tier: 'good', badge: '✨ 저녁 가능', slot: '퇴근 후 저녁 가능 (둘 다 오픈)' };
  }
  if (pair === 'close+close') {
    return { tier: 'good', badge: '✨ 오전~점심', slot: '출근 전 오전~점심 가능 (둘 다 마감)' };
  }
  if (pair === 'middle+open') {
    return { tier: 'short', badge: '🌙 밤 가능', slot: '밤 20시 이후 가능 (미들 퇴근 후)' };
  }
  if (pair === 'middle+middle') {
    return { tier: 'short', badge: '🌙 밤 가능', slot: '밤 20시 이후 가능 (둘 다 미들)' };
  }
  if (pair === 'close+middle') {
    return { tier: 'short', badge: '☀️ 이른 오전', slot: '오전 11시 전 짧은 만남 가능' };
  }
  return { tier: 'none', badge: '', slot: '' };
}

function shiftCalGetMonthMatches(year, month, owners) {
  const schedules = shiftCalEnsureState();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const bestDays = [];
  const goodDays = [];
  const shortDays = [];

  for (let d = 1; d <= lastDay; d++) {
    const key = shiftCalDateKey(year, month, d);
    const dayMap = schedules[key];
    if (!dayMap) continue;
    const match = shiftCalEvaluateMatch(dayMap[owners[0].id], dayMap[owners[1].id]);
    if (!match || match.tier === 'none') continue;

    const item = { dateKey: key, label: shiftCalShortDate(key), ...match };
    if (match.tier === 'best') bestDays.push(item);
    else if (match.tier === 'good') goodDays.push(item);
    else if (match.tier === 'short') shortDays.push(item);
  }
  return { bestDays, goodDays, shortDays };
}

function shiftCalBuildGridCells(year, month, owners) {
  const schedules = shiftCalEnsureState();
  const events = shiftCalGetEventArray();
  const firstDow = new Date(year, month, 1).getDay();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const todayObj = new Date();
  const todayKey = shiftCalDateKey(todayObj.getFullYear(), todayObj.getMonth(), todayObj.getDate());

  const cells = [];

  for (let i = 0; i < firstDow; i++) {
    cells.push(`<div class="full-cal-cell shift-cal-empty"></div>`);
  }

  for (let d = 1; d <= lastDay; d++) {
    const key = shiftCalDateKey(year, month, d);
    const dayMap = schedules[key] || {};
    const s1 = dayMap[owners[0].id];
    const s2 = dayMap[owners[1].id];
    const match = shiftCalEvaluateMatch(s1, s2);
    const dayEvents = events.filter(ev => (ev.date || ev.day) === key);

    const isToday = key === todayKey;
    const matchCls = match?.tier === 'best'
      ? 'is-golden-off'
      : (match?.tier === 'good' ? 'is-good-match' : '');
    const dow = (firstDow + d - 1) % 7;
    const dowCls = dow === 0 ? 'is-sun' : (dow === 6 ? 'is-sat' : '');

    const shiftRowsHtml = (shiftCalFilter === 'all' || shiftCalFilter === 'shifts') ? `
      <div class="shift-cell-badges">
        ${owners.map(owner => {
          const sKey = dayMap[owner.id];
          const def = shiftCalFindDef(sKey);
          if (!def) return '';
          return `
            <span class="shift-pill ${def.cls}" title="${esc(owner.name)}: ${def.label} (${def.time})">
              <i class="shift-owner-dot" style="background:${esc(owner.color)}"></i>
              <span class="shift-owner-short">${esc(owner.name.slice(0, 2))}</span>
              <b>${def.short}</b>
            </span>
          `;
        }).join('')}
      </div>
    ` : '';

    const eventsHtml = (shiftCalFilter === 'all' || shiftCalFilter === 'events') ? `
      <div class="shift-cell-events">
        ${dayEvents.map(ev => `
          <div
            class="cal-ev-pill"
            style="background:${esc(ev.color || DEFAULT_PAIR_COLOR_1)}"
            title="${esc(ev.title || ev.name || '일정')}${ev.time ? ` (${esc(ev.time)})` : ''}"
            ${shiftCalStampMode ? '' : `onclick="event.stopPropagation(); openShiftEventModal('${key}', '${ev.id}')"`}
          >
            ${ev.time ? `<span style="opacity:0.85;margin-right:3px;">${esc(ev.time)}</span>` : ''}${esc(ev.title || ev.name || '일정')}
          </div>
        `).join('')}
      </div>
    ` : '';

    const matchIcon = match?.tier === 'best'
      ? `<span class="shift-match-mark best" title="동시 휴무">🌟</span>`
      : (match?.tier === 'good'
        ? `<span class="shift-match-mark good" title="${esc(match.slot)}">✨</span>`
        : '');

    cells.push(`
      <div
        class="full-cal-cell shift-cal-cell ${isToday ? 'today' : ''} ${matchCls} ${shiftCalStampMode ? 'is-stamp-mode' : ''}"
        onclick="handleShiftCalCellClick('${key}')"
      >
        <div class="shift-cell-head">
          <span class="shift-cell-day ${dowCls}">${d}</span>
          ${matchIcon}
        </div>
        ${shiftRowsHtml}
        ${eventsHtml}
      </div>
    `);
  }

  return cells.join('');
}

window.shiftCalMoveMonth = (delta) => {
  shiftCalMonth += delta;
  if (shiftCalMonth < 0) {
    shiftCalMonth = 11;
    shiftCalYear -= 1;
  } else if (shiftCalMonth > 11) {
    shiftCalMonth = 0;
    shiftCalYear += 1;
  }
  shiftCalRerender();
};

window.shiftCalGoToday = () => {
  const now = new Date();
  shiftCalYear = now.getFullYear();
  shiftCalMonth = now.getMonth();
  shiftCalRerender();
};

window.shiftCalSetFilter = (f) => {
  shiftCalFilter = f;
  shiftCalRerender();
};

window.shiftCalToggleStampMode = () => {
  shiftCalStampMode = !shiftCalStampMode;
  if (shiftCalStampMode && shiftCalFilter === 'events') {
    shiftCalFilter = 'all';
  }
  shiftCalRerender();
};

window.shiftCalSelectStampOwner = (ownerId) => {
  shiftCalStampOwnerId = ownerId;
  shiftCalStampMode = true;
  if (shiftCalFilter === 'events') shiftCalFilter = 'all';
  shiftCalRerender();
};

window.shiftCalSelectStampType = (typeKey) => {
  shiftCalStampType = typeKey;
  shiftCalStampMode = true;
  if (shiftCalFilter === 'events') shiftCalFilter = 'all';
  shiftCalRerender();
};

window.shiftCalToggleShortSlots = () => {
  shiftCalShowShortSlots = !shiftCalShowShortSlots;
  shiftCalRerender();
};

window.pickShiftEventColor = (hex) => {
  const el = document.getElementById('shift_ev_color');
  if (el) el.value = hex;
};

window.handleShiftCalCellClick = (dateKey) => {
  if (shiftCalStampMode) {
    const owners = shiftCalGetOwners();
    const targetOwnerId = shiftCalStampOwnerId || owners[0].id;
    const schedules = shiftCalEnsureState();
    if (!schedules[dateKey]) schedules[dateKey] = {};

    if (shiftCalStampType === 'erase' || schedules[dateKey][targetOwnerId] === shiftCalStampType) {
      delete schedules[dateKey][targetOwnerId];
      if (!Object.keys(schedules[dateKey]).length) delete schedules[dateKey];
    } else {
      schedules[dateKey][targetOwnerId] = shiftCalStampType;
    }

    if (shiftCalFilter === 'events') shiftCalFilter = 'all';
    shiftCalRerender();
    shiftCalScheduleSave();
    return;
  }

  openShiftDayDetailModal(dateKey);
};

window.shiftCalClearOwnerMonth = async () => {
  const owners = shiftCalGetOwners();
  const target = owners.find(o => o.id === shiftCalStampOwnerId) || owners[0];
  if (!confirm(`${shiftCalYear}년 ${shiftCalMonth + 1}월의 [${target.name}] 근무표를 모두 지울까요?`)) return;

  const schedules = shiftCalEnsureState();
  const prefix = `${shiftCalYear}-${String(shiftCalMonth + 1).padStart(2, '0')}-`;
  Object.keys(schedules).forEach(k => {
    if (k.startsWith(prefix) && schedules[k]) {
      delete schedules[k][target.id];
      if (!Object.keys(schedules[k]).length) delete schedules[k];
    }
  });

  shiftCalRerender();
  try {
    await saveState();
    showToast(`${target.name}님의 ${shiftCalMonth + 1}월 근무표를 비웠습니다.`);
  } catch (err) {
    console.error(err);
  }
};

window.setOwnerShiftOnDay = (dateKey, ownerId, shiftKey) => {
  const schedules = shiftCalEnsureState();
  if (!schedules[dateKey]) schedules[dateKey] = {};

  if (!shiftKey || schedules[dateKey][ownerId] === shiftKey) {
    delete schedules[dateKey][ownerId];
    if (!Object.keys(schedules[dateKey]).length) delete schedules[dateKey];
  } else {
    schedules[dateKey][ownerId] = shiftKey;
  }

  shiftCalRerender();
  openShiftDayDetailModal(dateKey);
  shiftCalScheduleSave();
};

window.openShiftDayDetailModal = (dateKey) => {
  const owners = shiftCalGetOwners();
  const schedules = shiftCalEnsureState();
  const dayMap = schedules[dateKey] || {};
  const match = shiftCalEvaluateMatch(dayMap[owners[0].id], dayMap[owners[1].id]);
  const dayEvents = shiftCalGetEventArray().filter(ev => (ev.date || ev.day) === dateKey);
  const dow = shiftCalDow(dateKey);

  openModal(`
    <div class="section-bar">
      <div class="section-title">📅 ${esc(dateKey)}${dow ? ` (${dow})` : ''}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>

    ${match && match.tier !== 'none' ? `
      <div class="shift-detail-match-banner is-${match.tier}">
        <span>${match.badge}</span>
        <strong>${esc(match.slot)}</strong>
      </div>
    ` : (dayMap[owners[0].id] && dayMap[owners[1].id] ? `
      <div class="shift-detail-match-banner is-none">
        <span>⏳ 근무 시간 엇갈림 (오픈 ↔ 마감)</span>
      </div>
    ` : '')}

    <div class="shift-detail-section">
      <div class="shift-detail-subtitle">두 오너 근무 설정 (클릭해서 변경 · 다시 클릭하면 해제)</div>
      <div class="shift-owner-edit-list">
        ${owners.map(owner => {
          const cur = dayMap[owner.id] || '';
          return `
            <div class="shift-owner-edit-row">
              <div class="shift-owner-label">
                <i class="shift-owner-dot" style="background:${esc(owner.color)}"></i>
                <strong>${esc(owner.name)}</strong>
              </div>
              <div class="shift-btn-group">
                ${SHIFT_DEFS.map(def => `
                  <button
                    type="button"
                    class="shift-pick-btn ${def.cls} ${cur === def.key ? 'is-active' : ''}"
                    onclick="setOwnerShiftOnDay('${dateKey}', '${esc(owner.id)}', '${def.key}')"
                  >${def.label}</button>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="shift-detail-section" style="margin-top:16px;">
      <div class="section-bar" style="margin-bottom:10px;">
        <div class="shift-detail-subtitle" style="margin:0;">이 날의 약속 / 일정 (${dayEvents.length})</div>
        <button class="btn btn-primary btn-sm" onclick="openShiftEventModal('${dateKey}', '', '${esc(match && match.tier !== 'none' ? match.slot : '')}')">+ 이 날 약속 잡기</button>
      </div>
      ${dayEvents.length ? `
        <div class="shift-day-event-list">
          ${dayEvents.map(ev => `
            <div class="shift-day-event-row">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                <span class="shift-ev-color-dot" style="background:${esc(ev.color || DEFAULT_PAIR_COLOR_1)}"></span>
                <div style="min-width:0;">
                  <div style="font-weight:700;font-size:0.88rem;">
                    ${ev.time ? `<span style="color:var(--accent);margin-right:6px;">${esc(ev.time)}</span>` : ''}${esc(ev.title || ev.name || '일정')}
                  </div>
                  ${ev.memo ? `<div style="font-size:0.78rem;color:var(--text-sub);margin-top:2px;">${esc(ev.memo)}</div>` : ''}
                </div>
              </div>
              <div class="btn-row" style="flex-shrink:0;">
                <button class="btn btn-sm" onclick="openShiftEventModal('${dateKey}', '${ev.id}')">수정</button>
                <button class="btn btn-sm btn-danger" onclick="deleteShiftEvent('${ev.id}', '${dateKey}')">삭제</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="shift-empty-mini">등록된 약속이 없습니다.</div>`}
    </div>
  `);
};

window.openShiftEventModal = (dateKey = '', eventId = '', suggestedMemo = '') => {
  const events = shiftCalGetEventArray();
  const todayObj = new Date();
  const defaultDate = dateKey || shiftCalDateKey(todayObj.getFullYear(), todayObj.getMonth(), todayObj.getDate());
  const ev = eventId
    ? (events.find(x => x.id === eventId) || {})
    : { date: defaultDate, title: '', time: '', color: DEFAULT_PAIR_COLOR_1, memo: suggestedMemo };

  openModal(`
    <div class="section-bar">
      <div class="section-title">${eventId ? '약속 수정' : '📅 새 약속 / 일정 잡기'}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div class="au-form-2col">
        <div>
          <label class="form-label">날짜</label>
          <input class="input" type="date" id="shift_ev_date" value="${esc(ev.date || ev.day || defaultDate)}" />
        </div>
        <div>
          <label class="form-label">시간 (선택)</label>
          <input class="input" id="shift_ev_time" value="${esc(ev.time || '')}" placeholder="예: 18:00 / 저녁 / 오전" />
        </div>
      </div>
      <div class="au-form-2col">
        <div>
          <label class="form-label">일정 제목</label>
          <input class="input" id="shift_ev_title" value="${esc(ev.title || ev.name || '')}" placeholder="예: CoC 세션 / 카페 데이트 / 합작" />
        </div>
        <div>
          <label class="form-label" style="display:flex;justify-content:space-between;align-items:center;">
            <span>배지 색상</span>
            <span style="display:inline-flex;gap:5px;">
              <button type="button" onclick="pickShiftEventColor('${DEFAULT_PAIR_COLOR_1}')" style="width:16px;height:16px;border-radius:50%;border:1px solid rgba(0,0,0,0.2);background:${DEFAULT_PAIR_COLOR_1};cursor:pointer;" title="${DEFAULT_PAIR_COLOR_1}"></button>
              <button type="button" onclick="pickShiftEventColor('${DEFAULT_PAIR_COLOR_2}')" style="width:16px;height:16px;border-radius:50%;border:1px solid rgba(0,0,0,0.2);background:${DEFAULT_PAIR_COLOR_2};cursor:pointer;" title="${DEFAULT_PAIR_COLOR_2}"></button>
            </span>
          </label>
          <input class="input au-color-input" type="color" id="shift_ev_color" value="${esc(ev.color || DEFAULT_PAIR_COLOR_1)}" />
        </div>
      </div>
      <div>
        <label class="form-label">메모</label>
        <textarea class="textarea" id="shift_ev_memo" placeholder="장소, 준비물, 시간 조율 메모 등">${esc(ev.memo || ev.desc || '')}</textarea>
      </div>
      <div class="btn-row" style="justify-content:flex-end;">
        ${eventId ? `<button class="btn btn-danger" onclick="deleteShiftEvent('${eventId}')">삭제</button>` : ''}
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveShiftEvent('${eventId || ''}')">저장</button>
      </div>
    </div>
  `);
};

window.saveShiftEvent = async (eventId = '') => {
  const date = document.getElementById('shift_ev_date')?.value;
  const title = document.getElementById('shift_ev_title')?.value.trim();
  if (!date || !title) return showToast('날짜와 일정 제목을 입력하세요.');

  const obj = {
    id: eventId || uid('ev'),
    date,
    title,
    time: document.getElementById('shift_ev_time')?.value.trim() || '',
    color: document.getElementById('shift_ev_color')?.value || DEFAULT_PAIR_COLOR_1,
    memo: document.getElementById('shift_ev_memo')?.value.trim() || ''
  };

  const list = shiftCalGetEventArray();
  const next = eventId
    ? list.map(x => x.id === eventId ? { ...x, ...obj } : x)
    : [...list, obj];

  shiftCalSetEventArray(next);
  closeModal();
  renderAll();
  try {
    await saveState();
    showToast('일정이 저장되었습니다.');
  } catch (err) {
    console.error(err);
    showToast('저장 중 오류가 발생했습니다.');
  }
};

window.deleteShiftEvent = async (eventId, reopenDateKey = '') => {
  if (!confirm('이 일정을 삭제할까요?')) return;
  const list = shiftCalGetEventArray().filter(x => x.id !== eventId);
  shiftCalSetEventArray(list);
  closeModal();
  renderAll();
  if (reopenDateKey) openShiftDayDetailModal(reopenDateKey);
  try {
    await saveState();
  } catch (err) {
    console.error(err);
  }
};

function renderCalendar(root) {
  shiftCalLastRoot = root;

  if (shiftCalApplyDefaultPairColorsOnce() && typeof renderHeader === 'function') {
    renderHeader();
  }

  const owners = shiftCalGetOwners();
  if (!shiftCalStampOwnerId || !owners.some(o => o.id === shiftCalStampOwnerId)) {
    shiftCalStampOwnerId = owners[0].id;
  }

  const activeOwner = owners.find(o => o.id === shiftCalStampOwnerId) || owners[0];
  const activeShiftLabel = shiftCalStampType === 'erase'
    ? '지우기'
    : (shiftCalFindDef(shiftCalStampType)?.label || '오픈');

  const { bestDays, goodDays, shortDays } = shiftCalGetMonthMatches(shiftCalYear, shiftCalMonth, owners);
  const shownGood = shiftCalShowShortSlots ? [...goodDays, ...shortDays] : goodDays;

  root.innerHTML = `
    <div class="shift-cal-wrap">
      <!-- 상단 헤더: 월 이동 + 필터 + 약속 추가 -->
      <div class="section-bar">
        <div class="btn-row" style="align-items:center;">
          <button class="btn btn-sm" onclick="shiftCalMoveMonth(-1)">◀</button>
          <div class="section-title" style="margin:0;min-width:138px;justify-content:center;">
            📅 ${shiftCalYear}년 ${shiftCalMonth + 1}월
          </div>
          <button class="btn btn-sm" onclick="shiftCalMoveMonth(1)">▶</button>
          <button class="btn btn-sm" onclick="shiftCalGoToday()">오늘</button>
        </div>

        <div class="btn-row">
          <div class="shift-filter-group">
            <button class="shift-filter-btn ${shiftCalFilter === 'all' ? 'is-active' : ''}" onclick="shiftCalSetFilter('all')">전체</button>
            <button class="shift-filter-btn ${shiftCalFilter === 'shifts' ? 'is-active' : ''}" onclick="shiftCalSetFilter('shifts')">근무표만</button>
            <button class="shift-filter-btn ${shiftCalFilter === 'events' ? 'is-active' : ''}" onclick="shiftCalSetFilter('events')">약속만</button>
          </div>
          <button class="btn btn-primary btn-sm" onclick="openShiftEventModal()">+ 약속 추가</button>
        </div>
      </div>

      <!-- 원클릭 근무표 도장 모드 바 -->
      <div class="glass-box shift-stamp-bar ${shiftCalStampMode ? 'is-on' : ''}">
        <div class="shift-stamp-row">
          <button
            class="btn btn-sm ${shiftCalStampMode ? 'btn-primary' : ''}"
            onclick="shiftCalToggleStampMode()"
          >
            ${shiftCalStampMode ? '🏷️ 근무표 도장 모드 ON' : '🏷️ 근무표 도장 모드 켜기'}
          </button>

          <div class="shift-stamp-divider"></div>

          <div class="shift-stamp-owners">
            ${owners.map(owner => `
              <button
                type="button"
                class="shift-owner-chip ${shiftCalStampOwnerId === owner.id ? 'is-active' : ''}"
                onclick="shiftCalSelectStampOwner('${esc(owner.id)}')"
              >
                <i class="shift-owner-dot" style="background:${esc(owner.color)}"></i>
                ${esc(owner.name)}
              </button>
            `).join('')}
          </div>

          <div class="shift-stamp-divider"></div>

          <div class="shift-stamp-types">
            ${SHIFT_DEFS.map(def => `
              <button
                type="button"
                class="shift-pick-btn ${def.cls} ${shiftCalStampType === def.key && shiftCalStampMode ? 'is-active' : ''}"
                title="${def.time}"
                onclick="shiftCalSelectStampType('${def.key}')"
              >${def.label}</button>
            `).join('')}
            <button
              type="button"
              class="shift-pick-btn shift-erase ${shiftCalStampType === 'erase' && shiftCalStampMode ? 'is-active' : ''}"
              onclick="shiftCalSelectStampType('erase')"
            >지우기</button>
          </div>

          <button class="btn btn-sm btn-danger" style="margin-left:auto;" onclick="shiftCalClearOwnerMonth()">이번 달 비우기</button>
        </div>
        <div class="shift-stamp-hint">
          ${shiftCalStampMode
            ? `현재 도장: <b>${esc(activeOwner.name)} · ${esc(activeShiftLabel)}</b> — 달력 날짜를 클릭하면 즉시 찍힙니다. (같은 근무를 다시 누르면 해제)`
            : '오너와 근무(오픈/미들/마감/휴무)를 누르면 도장 모드가 자동으로 켜집니다. 꺼진 상태에서는 날짜를 눌러 상세 일정과 약속을 관리합니다.'}
        </div>
      </div>

      <!-- 이번 달 동시 휴무 & 겹치는 자유 시간 자동 매칭 요약 -->
      <div class="glass-box shift-match-panel">
        <div class="shift-match-head">
          <div class="shift-match-title">✨ ${shiftCalMonth + 1}월 둘이 맞추기 좋은 날</div>
          <label class="shift-short-toggle">
            <input type="checkbox" ${shiftCalShowShortSlots ? 'checked' : ''} onchange="shiftCalToggleShortSlots()" />
            <span>밤(20시+)/이른 오전도 보기</span>
          </label>
        </div>

        <div class="shift-match-groups">
          <div class="shift-match-row">
            <span class="shift-match-label best">🌟 동시 휴무 (${bestDays.length})</span>
            <div class="shift-match-chips">
              ${bestDays.length
                ? bestDays.map(item => `
                    <button
                      type="button"
                      class="shift-match-chip is-best"
                      onclick="openShiftEventModal('${item.dateKey}', '', '${esc(item.slot)}')"
                      title="클릭해서 이 날 약속 잡기"
                    >
                      <b>${item.label}</b> · 종일 가능
                    </button>
                  `).join('')
                : `<span class="shift-match-none">아직 입력된 동시 휴무일이 없어요.</span>`}
            </div>
          </div>

          <div class="shift-match-row">
            <span class="shift-match-label good">✨ 겹치는 시간 (${shownGood.length})</span>
            <div class="shift-match-chips">
              ${shownGood.length
                ? shownGood.map(item => `
                    <button
                      type="button"
                      class="shift-match-chip is-${item.tier}"
                      onclick="openShiftEventModal('${item.dateKey}', '', '${esc(item.slot)}')"
                      title="${esc(item.slot)} · 클릭해서 약속 잡기"
                    >
                      <b>${item.label}</b> · ${esc(item.badge.replace(/^[^\s]+\s/, ''))}
                    </button>
                  `).join('')
                : `<span class="shift-match-none">두 오너의 근무를 입력하면 만날 수 있는 날을 자동으로 찾아드려요.</span>`}
            </div>
          </div>
        </div>
      </div>

      <!-- 요일 헤더 & 달력 본체 -->
      <div class="shift-cal-dow-row">
        ${SHIFT_DOW_LABELS.map((d, i) => `
          <div class="shift-cal-dow ${i === 0 ? 'is-sun' : (i === 6 ? 'is-sat' : '')}">${d}</div>
        `).join('')}
      </div>
      <div class="full-cal-grid">
        ${shiftCalBuildGridCells(shiftCalYear, shiftCalMonth, owners)}
      </div>
    </div>
  `;
}

window.renderCalendar = renderCalendar;

/* ==========================================================================
   홈 화면 미니 캘린더(home.js) 호환 함수
   ========================================================================== */
function getEventsForDate(dateKey) {
  let key = '';
  if (dateKey instanceof Date) {
    key = shiftCalDateKey(dateKey.getFullYear(), dateKey.getMonth(), dateKey.getDate());
  } else {
    key = String(dateKey || '');
  }
  return shiftCalGetEventArray().filter(ev => (ev.date || ev.day) === key);
}

function openEventModal(arg1 = '', arg2 = '') {
  const isDate1 = /^\d{4}-\d{2}-\d{2}$/.test(String(arg1 || ''));
  const isDate2 = /^\d{4}-\d{2}-\d{2}$/.test(String(arg2 || ''));
  if (isDate1) {
    openShiftEventModal(arg1, arg2 || '');
  } else if (isDate2) {
    openShiftEventModal(arg2, arg1 || '');
  } else {
    openShiftEventModal('', arg1 || '');
  }
}

function deleteEvent(eventId) {
  return deleteShiftEvent(eventId);
}

window.getEventsForDate = getEventsForDate;
window.openEventModal = openEventModal;
window.deleteEvent = deleteEvent;

function toYMD(a, b, c) {
  if (a === undefined || a === null) {
    const now = new Date();
    return shiftCalDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  }
  if (a instanceof Date) {
    return shiftCalDateKey(a.getFullYear(), a.getMonth(), a.getDate());
  }
  if (typeof a === 'number' && typeof b === 'number' && typeof c === 'number') {
    const m = b === 0 ? 1 : b;
    return `${a}-${String(m).padStart(2, '0')}-${String(c).padStart(2, '0')}`;
  }
  if (typeof a === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(a)) return a;
    const parsed = new Date(a);
    if (!Number.isNaN(parsed.getTime())) {
      return shiftCalDateKey(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  }
  const now = new Date();
  return shiftCalDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

window.toYMD = toYMD;