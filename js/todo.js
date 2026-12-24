/* ==========================================================================
   TRPG 시나리오 To-do 게시판 (넘버, 시나리오명, KPC/PC, 링크, 완주 체크)
   ========================================================================== */
let todoJustStamped = ''; // 방금 도장을 찍은 항목만 찍히는 움직임을 보여 준다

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
    return `<span class="check-cast"><small>${role}</small><i style="background:${esc(color)}"></i>${esc(name || '미정')}</span>`;
  };

  root.innerHTML = `
    <h2 class="sr-only">${esc(boardName)}</h2>
    <div class="section-bar">
      <div class="check-filter" role="group" aria-label="보기">
        ${[['전체', '전체'], ['진행예정', '예정'], ['완주완료', '완주']].map(([f, label]) => `
          <button type="button" class="${todoFilter === f ? 'active' : ''}" aria-pressed="${todoFilter === f}" onclick="setTodoFilter('${f}')">${label} <b>${count[f]}</b></button>
        `).join('')}
      </div>
      <button class="btn btn-primary btn-sm" onclick="openTodoModal()">+ 시나리오 추가</button>
    </div>

    ${list.length ? `
      <div class="check-list">
        ${list.map(t => `
          <article class="check ${t.done ? 'is-done' : ''}">
            <div class="check-no"><small>No.</small>${String(t.num || 0).padStart(2, '0')}</div>
            <div class="check-main">
              <div class="check-head">
                <span>${esc(boardName)}</span>
                ${t.date ? `<time>${esc(t.date.replaceAll('-', '. '))}</time>` : ''}
              </div>
              <h3 class="check-title">${esc(t.title)}</h3>
              ${t.memo ? `<p class="check-memo">${esc(t.memo)}</p>` : ''}
              <div class="check-foot">
                ${cast('KPC', t.kpc)}
                ${cast('PC', t.pc)}
                <span class="check-tools">
                  ${t.link ? `<a href="${esc(t.link)}" target="_blank" rel="noopener noreferrer">링크 열기</a>` : ''}
                  <button type="button" onclick="openTodoModal('${t.id}')">수정</button>
                  <button type="button" class="danger" onclick="deleteTodo('${t.id}')">삭제</button>
                </span>
              </div>
            </div>
            <button type="button" class="check-stamp ${t.id === todoJustStamped ? 'just' : ''}" aria-pressed="${!!t.done}" aria-label="${esc(t.title)} 완주 도장"
              title="${t.done ? '누르면 도장을 지워요' : '완주했으면 도장을 찍어 주세요'}" onclick="toggleTodoDone('${t.id}')">
              <span>${t.done ? '완주' : '도장<br/>찍기'}</span>
            </button>
          </article>
        `).join('')}
      </div>
    ` : `<div class="empty-state">${all.length ? '여기에 해당하는 시나리오가 없어요.' : '아직 발행한 수표가 없어요. 같이 갈 시나리오를 추가해 보세요!'}</div>`}
  `;
  todoJustStamped = '';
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
  todoJustStamped = t.done ? id : '';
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
  renderAll();
};