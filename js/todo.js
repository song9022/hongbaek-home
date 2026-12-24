/* ==========================================================================
   TRPG 시나리오 To-do 게시판 (넘버, 시나리오명, KPC/PC, 링크, 완주 체크)
   ========================================================================== */
function renderTodo(root) {
  const all = [...(state.todos || [])].sort((a, b) => (a.num || 0) - (b.num || 0));
  const list = all.filter(t => {
    if (todoFilter === '진행예정') return !t.done;
    if (todoFilter === '완주완료') return !!t.done;
    return true;
  });

  const boardName = state.menus.find(m => m.id === 'todo')?.name || '공수표';
  const count = { 전체: all.length, 진행예정: all.filter(t => !t.done).length, 완주완료: all.filter(t => t.done).length };
  const cast = (role, name) => {
    const color = state.pair.chars.find(c => c.name === name)?.color || '#b9b1d1';
    return `<span class="todo-cast" title="${role}: ${esc(name || '미정')}"><small>${role}</small><i style="background:${esc(color)}"></i><span>${esc(name || '미정')}</span></span>`;
  };

  root.innerHTML = `
    <h2 class="sr-only">${esc(boardName)}</h2>
    <div class="todo-board">
      <div class="section-bar">
        <div class="todo-filter" role="group" aria-label="보기">
          ${[['전체', '전체'], ['진행예정', '예정'], ['완주완료', '완주']].map(([f, label]) => `
            <button type="button" class="${todoFilter === f ? 'active' : ''}" aria-pressed="${todoFilter === f}" onclick="setTodoFilter('${f}')">${label} <b>${count[f]}</b></button>
          `).join('')}
        </div>
        <button class="btn btn-primary btn-sm" onclick="openTodoModal()">+ 시나리오 추가</button>
      </div>

      ${list.length ? `
        <ul class="todo-list">
          ${list.map(t => `
            <li class="${t.done ? 'is-done' : ''}">
              <input type="checkbox" class="todo-check" ${t.done ? 'checked' : ''} aria-label="${esc(t.title)} 완주" title="완주 체크" onchange="toggleTodoDone('${t.id}')" />
              <span class="todo-no">${String(t.num || 0).padStart(2, '0')}</span>
              <button type="button" class="todo-name" title="눌러서 수정" onclick="openTodoModal('${t.id}')">
                <strong>${esc(t.title)}</strong>
                ${t.memo ? `<span>${esc(t.memo)}</span>` : ''}
              </button>
              ${t.link ? `<a class="todo-link" href="${esc(t.link)}" target="_blank" rel="noopener noreferrer" title="시나리오 링크 열기" aria-label="${esc(t.title)} 링크 열기"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg></a>` : ''}
              <span class="todo-info">
                ${cast('KPC', t.kpc)}
                ${cast('PC', t.pc)}
                <time>${esc((t.date || '').slice(2).replaceAll('-', '.'))}</time>
              </span>
            </li>
          `).join('')}
        </ul>
      ` : `<div class="empty-state">${all.length ? '여기에 해당하는 시나리오가 없어요.' : '아직 등록한 시나리오가 없어요. 같이 갈 시나리오를 추가해 보세요!'}</div>`}
    </div>
  `;
}

window.setTodoFilter = (f) => {
  todoFilter = f;
  renderAll();
};

window.toggleTodoDone = async (id) => {
  const t = state.todos.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  if (t.done && !t.date) {
    t.date = todayYMD();
  }
  await saveState();
  renderAll();
  showToast(t.done ? '완주 완료! 대문 영수증 위젯에도 반영됩니다.' : '진행 예정으로 변경되었습니다.');
};

window.openTodoModal = (id = null) => {
  const [c1, c2] = state.pair.chars;
  const nextNum = (state.todos || []).reduce((m, x) => Math.max(m, Number(x.num) || 0), 0) + 1;
  const t = id
    ? state.todos.find(x => x.id === id)
    : { num: nextNum, title: '', kpc: c2.name, pc: c1.name, link: '', done: false, date: '', memo: '' };

  openModal(`
    <div class="section-bar">
      <div class="section-title">${id ? '시나리오 수정' : '새 TRPG 시나리오 추가'}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:90px 1fr;gap:10px;">
        <div><label class="form-label">넘버 (No.)</label><input class="input" type="number" id="td_num" value="${t.num || nextNum}" /></div>
        <div><label class="form-label">시나리오 제목</label><input class="input" id="td_title" value="${esc(t.title)}" placeholder="시나리오 이름을 입력하세요" /></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div>
          <label class="form-label">KPC 담당</label>
          <select class="select" id="td_kpc">
            <option value="${esc(c1.name)}" ${t.kpc === c1.name ? 'selected' : ''}>${esc(c1.name)}</option>
            <option value="${esc(c2.name)}" ${t.kpc === c2.name ? 'selected' : ''}>${esc(c2.name)}</option>
            <option value="공동 / 미정" ${t.kpc === '공동 / 미정' ? 'selected' : ''}>공동 / 미정</option>
          </select>
        </div>
        <div>
          <label class="form-label">PC 담당</label>
          <select class="select" id="td_pc">
            <option value="${esc(c1.name)}" ${t.pc === c1.name ? 'selected' : ''}>${esc(c1.name)}</option>
            <option value="${esc(c2.name)}" ${t.pc === c2.name ? 'selected' : ''}>${esc(c2.name)}</option>
            <option value="공동 / 미정" ${t.pc === '공동 / 미정' ? 'selected' : ''}>공동 / 미정</option>
          </select>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 150px;gap:10px;">
        <div><label class="form-label">시나리오 / 세션 링크 (URL)</label><input class="input" id="td_link" value="${esc(t.link || '')}" placeholder="https://..." /></div>
        <div><label class="form-label">예정일 / 완주일</label><input class="input" type="date" id="td_date" value="${esc(t.date || '')}" /></div>
      </div>

      <div><label class="form-label">메모 (추천 기능 / 인원 / 후기 등)</label><textarea class="textarea" id="td_memo" style="min-height:76px;">${esc(t.memo || '')}</textarea></div>

      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-family:var(--font-ui);font-size:0.86rem;font-weight:600;">
        <input type="checkbox" id="td_done" ${t.done ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--accent);" />
        완주 완료로 표시 (대문 영수증 위젯에 자동 출력)
      </label>

      <div class="btn-row" style="justify-content:flex-end;">
        ${id ? `<button class="btn btn-danger" style="margin-right:auto;" onclick="deleteTodo('${id}')">삭제</button>` : ''}
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveTodo('${id || ''}')">저장</button>
      </div>
    </div>
  `);
};

window.saveTodo = async (id) => {
  const title = (document.getElementById('td_title')?.value || '').trim();
  if (!title) return showToast('시나리오 제목을 입력하세요.');

  const obj = {
    id: id || uid('td'),
    num: Number(document.getElementById('td_num')?.value) || 1,
    title,
    kpc: document.getElementById('td_kpc')?.value || '',
    pc: document.getElementById('td_pc')?.value || '',
    link: (document.getElementById('td_link')?.value || '').trim(),
    date: (document.getElementById('td_date')?.value || '').trim(),
    memo: (document.getElementById('td_memo')?.value || '').trim(),
    done: !!document.getElementById('td_done')?.checked
  };

  if (id) state.todos = state.todos.map(x => x.id === id ? obj : x);
  else state.todos.push(obj);

  await saveState();
  closeModal();
  renderAll();
  showToast('TRPG 시나리오가 저장되었습니다.');
};

window.deleteTodo = async (id) => {
  if (!confirm('이 시나리오 항목을 삭제할까요?')) return;
  state.todos = state.todos.filter(x => x.id !== id);
  await saveState();
  closeModal();
  renderAll();
};