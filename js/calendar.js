/* ==========================================================================
   캘린더 (전체 캘린더 페이지 & 메인 화면 우측 미니 캘린더 위젯)
   ========================================================================== */
function pad2(n) {
  return String(n).padStart(2, '0');
}

function toYMD(y, m, d) {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}

function getEventsForDate(ymd) {
  return (state.calendarEvents || []).filter(ev => ev.date === ymd);
}

function renderMiniCalendarWidget() {
  const y = calViewYear;
  const m = calViewMonth;
  const firstDow = new Date(y, m, 1).getDay();
  const lastDate = new Date(y, m + 1, 0).getDate();
  const today = todayYMD();
  const dayEvs = getEventsForDate(calSelectedDate);

  const dows = ['일', '월', '화', '수', '목', '금', '토'];
  let cells = dows.map(d => `<div class="mini-cal-dow">${d}</div>`).join('');

  for (let i = 0; i < firstDow; i++) {
    cells += `<div class="mini-cal-day" style="opacity:0.25;cursor:default;"></div>`;
  }

  for (let d = 1; d <= lastDate; d++) {
    const ymd = toYMD(y, m, d);
    const hasEv = getEventsForDate(ymd).length > 0;
    const isToday = ymd === today;
    const isSel = ymd === calSelectedDate;
    cells += `
      <div
        class="mini-cal-day ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}"
        onclick="selectMiniCalDate('${ymd}')"
        title="${ymd}"
      >
        ${d}
        ${hasEv ? `<span class="mini-cal-dot"></span>` : ''}
      </div>
    `;
  }

  return `
    <div class="soft-widget" id="miniCalendarWidget">
      <div class="mini-cal-head">
        <span>📅 ${y}년 ${m + 1}월</span>
        <div class="btn-row" style="gap:4px;">
          <button class="btn btn-sm" style="padding:2px 7px;" onclick="shiftCalMonth(-1)">‹</button>
          <button class="btn btn-sm" style="padding:2px 7px;" onclick="shiftCalMonth(1)">›</button>
          <button class="btn btn-sm" style="padding:2px 7px;" onclick="goTab('calendar')">전체</button>
        </div>
      </div>

      <div class="mini-cal-grid">${cells}</div>

      <div style="margin-top:10px;padding-top:9px;border-top:1px dashed rgba(143,125,242,0.18);font-family:var(--font-ui);font-size:0.76rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
          <strong style="color:var(--text-sub);">${esc(calSelectedDate)} 일정</strong>
          <button class="btn btn-sm" style="padding:1px 7px;font-size:0.7rem;" onclick="openCalendarEventModal(null, '${calSelectedDate}')">+ 추가</button>
        </div>
        ${dayEvs.length
          ? dayEvs.map(ev => `
              <div style="display:flex;align-items:center;gap:6px;padding:3px 0;">
                <span class="pair-dot" style="background:${esc(ev.color || '#8f7df2')}"></span>
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ev.time ? `[${esc(ev.time)}] ` : ''}${esc(ev.title)}</span>
              </div>
            `).join('')
          : `<div style="color:var(--text-muted);">등록된 일정이 없습니다.</div>`
        }
      </div>
    </div>
  `;
}

function renderCalendar(root) {
  const y = calViewYear;
  const m = calViewMonth;
  const firstDow = new Date(y, m, 1).getDay();
  const lastDate = new Date(y, m + 1, 0).getDate();
  const today = todayYMD();
  const selectedEvs = getEventsForDate(calSelectedDate);

  const dows = ['일', '월', '화', '수', '목', '금', '토'];
  let gridHtml = dows.map(d => `
    <div style="text-align:center;font-family:var(--font-ui);font-size:0.78rem;font-weight:700;color:var(--text-sub);padding:4px 0;">${d}</div>
  `).join('');

  for (let i = 0; i < firstDow; i++) {
    gridHtml += `<div class="full-cal-cell" style="opacity:0.25;cursor:default;"></div>`;
  }

  for (let d = 1; d <= lastDate; d++) {
    const ymd = toYMD(y, m, d);
    const evs = getEventsForDate(ymd);
    const isToday = ymd === today;
    const isSel = ymd === calSelectedDate;

    gridHtml += `
      <div
        class="full-cal-cell ${isToday ? 'today' : ''}"
        style="${isSel ? 'background:var(--card-bg-strong);' : ''}"
        onclick="selectFullCalDate('${ymd}')"
      >
        <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-ui);font-size:0.78rem;">
          <strong style="${isToday ? 'color:var(--accent);' : ''}">${d}</strong>
          <span style="font-size:0.68rem;color:var(--text-muted);cursor:pointer;" onclick="event.stopPropagation();openCalendarEventModal(null,'${ymd}')">+</span>
        </div>
        ${evs.map(ev => `
          <div class="cal-ev-pill" style="background:${esc(ev.color || '#8f7df2')}" title="${esc(ev.title)}">
            ${ev.time ? `${esc(ev.time)} ` : ''}${esc(ev.title)}
          </div>
        `).join('')}
      </div>
    `;
  }

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">📅 ${y}년 ${m + 1}월 캘린더</div>
      <div class="btn-row">
        <button class="btn btn-sm" onclick="shiftCalMonth(-1)">‹ 이전 달</button>
        <button class="btn btn-sm" onclick="jumpCalToday()">오늘</button>
        <button class="btn btn-sm" onclick="shiftCalMonth(1)">다음 달 ›</button>
        <button class="btn btn-primary btn-sm" onclick="openCalendarEventModal(null, '${calSelectedDate}')">+ 일정 추가</button>
      </div>
    </div>

    <div class="full-cal-grid" style="margin-bottom:20px;">${gridHtml}</div>

    <div class="soft-widget">
      <div class="section-bar" style="margin-bottom:10px;">
        <div class="section-title" style="font-size:1rem;">📌 ${esc(calSelectedDate)} 일정 (${selectedEvs.length})</div>
        <button class="btn btn-primary btn-sm" onclick="openCalendarEventModal(null, '${calSelectedDate}')">+ 이 날에 일정 추가</button>
      </div>
      ${selectedEvs.length ? `
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${selectedEvs.map(ev => {
            const author = state.auth.owners.find(o => o.id === ev.authorId);
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:14px;background:var(--card-bg-strong);">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.9rem;">
                    <span class="pair-dot" style="background:${esc(ev.color || '#8f7df2')}"></span>
                    ${ev.time ? `<span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-sub);">${esc(ev.time)}</span>` : ''}
                    <span>${esc(ev.title)}</span>
                    ${author ? `<span class="tag-chip">${esc(author.ownerName)}</span>` : ''}
                  </div>
                  ${ev.memo ? `<div style="font-size:0.82rem;color:var(--text-sub);margin-top:4px;">${esc(ev.memo)}</div>` : ''}
                </div>
                <div class="btn-row">
                  <button class="btn btn-sm" onclick="openCalendarEventModal('${ev.id}')">수정</button>
                  <button class="btn btn-sm btn-danger" onclick="deleteCalendarEvent('${ev.id}')">삭제</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `<div style="font-size:0.86rem;color:var(--text-muted);">선택한 날짜에 등록된 일정이 없습니다.</div>`}
    </div>
  `;
}

window.shiftCalMonth = (delta) => {
  const dt = new Date(calViewYear, calViewMonth + delta, 1);
  calViewYear = dt.getFullYear();
  calViewMonth = dt.getMonth();
  renderAll();
};

window.jumpCalToday = () => {
  const now = new Date();
  calViewYear = now.getFullYear();
  calViewMonth = now.getMonth();
  calSelectedDate = todayYMD();
  renderAll();
};

window.selectMiniCalDate = (ymd) => {
  calSelectedDate = ymd;
  renderAll();
};

window.selectFullCalDate = (ymd) => {
  calSelectedDate = ymd;
  renderAll();
};

window.openCalendarEventModal = (id = null, defaultDate = '') => {
  const ev = id
    ? state.calendarEvents.find(x => x.id === id)
    : { date: defaultDate || calSelectedDate || todayYMD(), time: '', color: '#8f7df2', title: '', memo: '' };

  openModal(`
    <div class="section-bar">
      <div class="section-title">${id ? '일정 수정' : '새 일정 추가'}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr 80px;gap:10px;">
        <div><label class="form-label">날짜</label><input class="input" type="date" id="ev_date" value="${esc(ev.date)}" /></div>
        <div><label class="form-label">시간 (선택)</label><input class="input" type="time" id="ev_time" value="${esc(ev.time || '')}" /></div>
        <div><label class="form-label">색상</label><input class="input" type="color" id="ev_color" value="${esc(ev.color || '#8f7df2')}" style="height:42px;padding:3px;" /></div>
      </div>
      <div><label class="form-label">일정 제목</label><input class="input" id="ev_title" value="${esc(ev.title)}" placeholder="예: TRPG 세션, 기념일, 롤플 약속" /></div>
      <div><label class="form-label">메모</label><textarea class="textarea" id="ev_memo" style="min-height:80px;">${esc(ev.memo || '')}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveCalendarEvent('${id || ''}')">저장</button>
      </div>
    </div>
  `);
};

window.saveCalendarEvent = async (id) => {
  const title = (document.getElementById('ev_title')?.value || '').trim();
  const date = (document.getElementById('ev_date')?.value || '').trim();
  if (!title || !date) return showToast('날짜와 일정 제목을 입력하세요.');

  const obj = {
    id: id || uid('ev'),
    date,
    time: (document.getElementById('ev_time')?.value || '').trim(),
    color: document.getElementById('ev_color')?.value || '#8f7df2',
    title,
    memo: (document.getElementById('ev_memo')?.value || '').trim(),
    authorId: currentOwnerId || 'owner_a'
  };

  if (id) state.calendarEvents = state.calendarEvents.map(x => x.id === id ? obj : x);
  else state.calendarEvents.push(obj);

  calSelectedDate = date;
  await saveState();
  closeModal();
  renderAll();
  showToast('일정이 저장되었습니다.');
};

window.deleteCalendarEvent = async (id) => {
  if (!confirm('이 일정을 삭제할까요?')) return;
  state.calendarEvents = state.calendarEvents.filter(x => x.id !== id);
  await saveState();
  renderAll();
};
/* ==========================================================================
   캘린더 (전체 캘린더 페이지 & 메인 화면 우측 미니 캘린더 위젯)
   ========================================================================== */
function pad2(n) {
  return String(n).padStart(2, '0');
}

function toYMD(y, m, d) {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}

function getEventsForDate(ymd) {
  return (state.calendarEvents || []).filter(ev => ev.date === ymd);
}

function renderMiniCalendarWidget() {
  const y = calViewYear;
  const m = calViewMonth;
  const firstDow = new Date(y, m, 1).getDay();
  const lastDate = new Date(y, m + 1, 0).getDate();
  const today = todayYMD();
  const dayEvs = getEventsForDate(calSelectedDate);

  const dows = ['일', '월', '화', '수', '목', '금', '토'];
  let cells = dows.map(d => `<div class="mini-cal-dow">${d}</div>`).join('');

  for (let i = 0; i < firstDow; i++) {
    cells += `<div class="mini-cal-day" style="opacity:0.25;cursor:default;"></div>`;
  }

  for (let d = 1; d <= lastDate; d++) {
    const ymd = toYMD(y, m, d);
    const hasEv = getEventsForDate(ymd).length > 0;
    const isToday = ymd === today;
    const isSel = ymd === calSelectedDate;
    cells += `
      <div
        class="mini-cal-day ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}"
        onclick="selectMiniCalDate('${ymd}')"
        title="${ymd}"
      >
        ${d}
        ${hasEv ? `<span class="mini-cal-dot"></span>` : ''}
      </div>
    `;
  }

  return `
    <div class="soft-widget" id="miniCalendarWidget">
      <div class="mini-cal-head">
        <span>📅 ${y}년 ${m + 1}월</span>
        <div class="btn-row" style="gap:4px;">
          <button class="btn btn-sm" style="padding:2px 7px;" onclick="shiftCalMonth(-1)">‹</button>
          <button class="btn btn-sm" style="padding:2px 7px;" onclick="shiftCalMonth(1)">›</button>
          <button class="btn btn-sm" style="padding:2px 7px;" onclick="goTab('calendar')">전체</button>
        </div>
      </div>

      <div class="mini-cal-grid">${cells}</div>

      <div style="margin-top:10px;padding-top:9px;border-top:1px dashed rgba(143,125,242,0.18);font-family:var(--font-ui);font-size:0.76rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
          <strong style="color:var(--text-sub);">${esc(calSelectedDate)} 일정</strong>
          <button class="btn btn-sm" style="padding:1px 7px;font-size:0.7rem;" onclick="openCalendarEventModal(null, '${calSelectedDate}')">+ 추가</button>
        </div>
        ${dayEvs.length
          ? dayEvs.map(ev => `
              <div style="display:flex;align-items:center;gap:6px;padding:3px 0;">
                <span class="pair-dot" style="background:${esc(ev.color || '#8f7df2')}"></span>
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ev.time ? `[${esc(ev.time)}] ` : ''}${esc(ev.title)}</span>
              </div>
            `).join('')
          : `<div style="color:var(--text-muted);">등록된 일정이 없습니다.</div>`
        }
      </div>
    </div>
  `;
}

function renderCalendar(root) {
  const y = calViewYear;
  const m = calViewMonth;
  const firstDow = new Date(y, m, 1).getDay();
  const lastDate = new Date(y, m + 1, 0).getDate();
  const today = todayYMD();
  const selectedEvs = getEventsForDate(calSelectedDate);

  const dows = ['일', '월', '화', '수', '목', '금', '토'];
  let gridHtml = dows.map(d => `
    <div style="text-align:center;font-family:var(--font-ui);font-size:0.78rem;font-weight:700;color:var(--text-sub);padding:4px 0;">${d}</div>
  `).join('');

  for (let i = 0; i < firstDow; i++) {
    gridHtml += `<div class="full-cal-cell" style="opacity:0.25;cursor:default;"></div>`;
  }

  for (let d = 1; d <= lastDate; d++) {
    const ymd = toYMD(y, m, d);
    const evs = getEventsForDate(ymd);
    const isToday = ymd === today;
    const isSel = ymd === calSelectedDate;

    gridHtml += `
      <div
        class="full-cal-cell ${isToday ? 'today' : ''}"
        style="${isSel ? 'background:var(--card-bg-strong);' : ''}"
        onclick="selectFullCalDate('${ymd}')"
      >
        <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-ui);font-size:0.78rem;">
          <strong style="${isToday ? 'color:var(--accent);' : ''}">${d}</strong>
          <span style="font-size:0.68rem;color:var(--text-muted);cursor:pointer;" onclick="event.stopPropagation();openCalendarEventModal(null,'${ymd}')">+</span>
        </div>
        ${evs.map(ev => `
          <div class="cal-ev-pill" style="background:${esc(ev.color || '#8f7df2')}" title="${esc(ev.title)}">
            ${ev.time ? `${esc(ev.time)} ` : ''}${esc(ev.title)}
          </div>
        `).join('')}
      </div>
    `;
  }

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">📅 ${y}년 ${m + 1}월 캘린더</div>
      <div class="btn-row">
        <button class="btn btn-sm" onclick="shiftCalMonth(-1)">‹ 이전 달</button>
        <button class="btn btn-sm" onclick="jumpCalToday()">오늘</button>
        <button class="btn btn-sm" onclick="shiftCalMonth(1)">다음 달 ›</button>
        <button class="btn btn-primary btn-sm" onclick="openCalendarEventModal(null, '${calSelectedDate}')">+ 일정 추가</button>
      </div>
    </div>

    <div class="full-cal-grid" style="margin-bottom:20px;">${gridHtml}</div>

    <div class="soft-widget">
      <div class="section-bar" style="margin-bottom:10px;">
        <div class="section-title" style="font-size:1rem;">📌 ${esc(calSelectedDate)} 일정 (${selectedEvs.length})</div>
        <button class="btn btn-primary btn-sm" onclick="openCalendarEventModal(null, '${calSelectedDate}')">+ 이 날에 일정 추가</button>
      </div>
      ${selectedEvs.length ? `
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${selectedEvs.map(ev => {
            const author = state.auth.owners.find(o => o.id === ev.authorId);
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:14px;background:var(--card-bg-strong);">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.9rem;">
                    <span class="pair-dot" style="background:${esc(ev.color || '#8f7df2')}"></span>
                    ${ev.time ? `<span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-sub);">${esc(ev.time)}</span>` : ''}
                    <span>${esc(ev.title)}</span>
                    ${author ? `<span class="tag-chip">${esc(author.ownerName)}</span>` : ''}
                  </div>
                  ${ev.memo ? `<div style="font-size:0.82rem;color:var(--text-sub);margin-top:4px;">${esc(ev.memo)}</div>` : ''}
                </div>
                <div class="btn-row">
                  <button class="btn btn-sm" onclick="openCalendarEventModal('${ev.id}')">수정</button>
                  <button class="btn btn-sm btn-danger" onclick="deleteCalendarEvent('${ev.id}')">삭제</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `<div style="font-size:0.86rem;color:var(--text-muted);">선택한 날짜에 등록된 일정이 없습니다.</div>`}
    </div>
  `;
}

window.shiftCalMonth = (delta) => {
  const dt = new Date(calViewYear, calViewMonth + delta, 1);
  calViewYear = dt.getFullYear();
  calViewMonth = dt.getMonth();
  renderAll();
};

window.jumpCalToday = () => {
  const now = new Date();
  calViewYear = now.getFullYear();
  calViewMonth = now.getMonth();
  calSelectedDate = todayYMD();
  renderAll();
};

window.selectMiniCalDate = (ymd) => {
  calSelectedDate = ymd;
  renderAll();
};

window.selectFullCalDate = (ymd) => {
  calSelectedDate = ymd;
  renderAll();
};

window.openCalendarEventModal = (id = null, defaultDate = '') => {
  const ev = id
    ? state.calendarEvents.find(x => x.id === id)
    : { date: defaultDate || calSelectedDate || todayYMD(), time: '', color: '#8f7df2', title: '', memo: '' };

  openModal(`
    <div class="section-bar">
      <div class="section-title">${id ? '일정 수정' : '새 일정 추가'}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr 80px;gap:10px;">
        <div><label class="form-label">날짜</label><input class="input" type="date" id="ev_date" value="${esc(ev.date)}" /></div>
        <div><label class="form-label">시간 (선택)</label><input class="input" type="time" id="ev_time" value="${esc(ev.time || '')}" /></div>
        <div><label class="form-label">색상</label><input class="input" type="color" id="ev_color" value="${esc(ev.color || '#8f7df2')}" style="height:42px;padding:3px;" /></div>
      </div>
      <div><label class="form-label">일정 제목</label><input class="input" id="ev_title" value="${esc(ev.title)}" placeholder="예: TRPG 세션, 기념일, 롤플 약속" /></div>
      <div><label class="form-label">메모</label><textarea class="textarea" id="ev_memo" style="min-height:80px;">${esc(ev.memo || '')}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveCalendarEvent('${id || ''}')">저장</button>
      </div>
    </div>
  `);
};

window.saveCalendarEvent = async (id) => {
  const title = (document.getElementById('ev_title')?.value || '').trim();
  const date = (document.getElementById('ev_date')?.value || '').trim();
  if (!title || !date) return showToast('날짜와 일정 제목을 입력하세요.');

  const obj = {
    id: id || uid('ev'),
    date,
    time: (document.getElementById('ev_time')?.value || '').trim(),
    color: document.getElementById('ev_color')?.value || '#8f7df2',
    title,
    memo: (document.getElementById('ev_memo')?.value || '').trim(),
    authorId: currentOwnerId || 'owner_a'
  };

  if (id) state.calendarEvents = state.calendarEvents.map(x => x.id === id ? obj : x);
  else state.calendarEvents.push(obj);

  calSelectedDate = date;
  await saveState();
  closeModal();
  renderAll();
  showToast('일정이 저장되었습니다.');
};

window.deleteCalendarEvent = async (id) => {
  if (!confirm('이 일정을 삭제할까요?')) return;
  state.calendarEvents = state.calendarEvents.filter(x => x.id !== id);
  await saveState();
  renderAll();
};