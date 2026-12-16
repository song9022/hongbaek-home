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

  const doneCount = all.filter(t => t.done).length;
  const [c1, c2] = state.pair.chars;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">☑️ TRPG 시나리오 To-do (${doneCount}/${all.length} 완주)</div>
      <div class="btn-row">
        ${['전체', '진행예정', '완주완료'].map(f => `
          <button class="btn btn-sm ${todoFilter === f ? 'btn-primary' : ''}" onclick="setTodoFilter('${f}')">${f}</button>
        `).join('')}
        <button class="btn btn-primary btn-sm" onclick="openTodoModal()">+ 시나리오 추가</button>
      </div>
    </div>

    ${list.length ? `
      <div class="todo-table-wrap">
        <table class="todo-table">
          <thead>
            <tr>
              <th style="width:58px;">No.</th>
              <th style="width:68px;">완주</th>
              <th>시나리오 제목</th>
              <th style="width:180px;">배역 (KPC / PC)</th>
              <th style="width:90px;">링크</th>
              <th style="width:110px;">날짜</th>
              <th style="width:120px;text-align:right;">관리</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(t => `
              <tr class="${t.done ? 'todo-row-done' : ''}">
                <td style="font-family:var(--font-mono);font-weight:700;color:var(--accent);">#${String(t.num || 0).padStart(2, '0')}</td>
                <td>
                  <input
                    type="checkbox"
                    ${t.done ? 'checked' : ''}
                    onchange="toggleTodoDone('${t.id}')"
                    style="width:18px;height:18px;accent-color:var(--accent);cursor:pointer;"
                    title="완주 완료 체크 (대문 영수증 위젯에도 반영됩니다)"
                  />
                </td>
                <td>
                  <div class="todo-title-text" style="font-weight:700;font-size:0.92rem;">${esc(t.title)}</div>
                  ${t.memo ? `<div style="font-size:0.78rem;color:var(--text-sub);margin-top:2px;">${esc(t.memo)}</div>` : ''}
                </td>
                <td>
                  <div style="display:flex;flex-direction:column;gap:3px;font-size:0.78rem;">
                    <span><strong style="color:${esc(c1.name === t.kpc ? c1.color : (c2.name === t.kpc ? c2.color : 'var(--accent)'))};">KPC</strong> ${esc(t.kpc || '-')}</span>
                    <span><strong style="color:${esc(c1.name === t.pc ? c1.color : (c2.name === t.pc ? c2.color : 'var(--accent)'))};">PC</strong> ${esc(t.pc || '-')}</span>
                  </div>
                </td>
                <td>
                  ${t.link
                    ? `<a href="${esc(t.link)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm" style="text-decoration:none;">🔗 열기</a>`
                    : `<span style="color:var(--text-muted);font-size:0.78rem;">-</span>`
                  }
                </td>
                <td style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-sub);">${esc(t.date || '-')}</td>
                <td style="text-align:right;">
                  <div class="btn-row" style="justify-content:flex-end;gap:5px;">
                    <button class="btn btn-sm" onclick="openTodoModal('${t.id}')">수정</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteTodo('${t.id}')">삭제</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : `<div class="empty-state">등록된 TRPG 시나리오가 없습니다. 같이 갈 시나리오를 추가해 보세요!</div>`}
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

  const doneCount = all.filter(t => t.done).length;
  const [c1, c2] = state.pair.chars;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">☑️ TRPG 시나리오 To-do (${doneCount}/${all.length} 완주)</div>
      <div class="btn-row">
        ${['전체', '진행예정', '완주완료'].map(f => `
          <button class="btn btn-sm ${todoFilter === f ? 'btn-primary' : ''}" onclick="setTodoFilter('${f}')">${f}</button>
        `).join('')}
        <button class="btn btn-primary btn-sm" onclick="openTodoModal()">+ 시나리오 추가</button>
      </div>
    </div>

    ${list.length ? `
      <div class="todo-table-wrap">
        <table class="todo-table">
          <thead>
            <tr>
              <th style="width:58px;">No.</th>
              <th style="width:68px;">완주</th>
              <th>시나리오 제목</th>
              <th style="width:180px;">배역 (KPC / PC)</th>
              <th style="width:90px;">링크</th>
              <th style="width:110px;">날짜</th>
              <th style="width:120px;text-align:right;">관리</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(t => `
              <tr class="${t.done ? 'todo-row-done' : ''}">
                <td style="font-family:var(--font-mono);font-weight:700;color:var(--accent);">#${String(t.num || 0).padStart(2, '0')}</td>
                <td>
                  <input
                    type="checkbox"
                    ${t.done ? 'checked' : ''}
                    onchange="toggleTodoDone('${t.id}')"
                    style="width:18px;height:18px;accent-color:var(--accent);cursor:pointer;"
                    title="완주 완료 체크 (대문 영수증 위젯에도 반영됩니다)"
                  />
                </td>
                <td>
                  <div class="todo-title-text" style="font-weight:700;font-size:0.92rem;">${esc(t.title)}</div>
                  ${t.memo ? `<div style="font-size:0.78rem;color:var(--text-sub);margin-top:2px;">${esc(t.memo)}</div>` : ''}
                </td>
                <td>
                  <div style="display:flex;flex-direction:column;gap:3px;font-size:0.78rem;">
                    <span><strong style="color:${esc(c1.name === t.kpc ? c1.color : (c2.name === t.kpc ? c2.color : 'var(--accent)'))};">KPC</strong> ${esc(t.kpc || '-')}</span>
                    <span><strong style="color:${esc(c1.name === t.pc ? c1.color : (c2.name === t.pc ? c2.color : 'var(--accent)'))};">PC</strong> ${esc(t.pc || '-')}</span>
                  </div>
                </td>
                <td>
                  ${t.link
                    ? `<a href="${esc(t.link)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm" style="text-decoration:none;">🔗 열기</a>`
                    : `<span style="color:var(--text-muted);font-size:0.78rem;">-</span>`
                  }
                </td>
                <td style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-sub);">${esc(t.date || '-')}</td>
                <td style="text-align:right;">
                  <div class="btn-row" style="justify-content:flex-end;gap:5px;">
                    <button class="btn btn-sm" onclick="openTodoModal('${t.id}')">수정</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteTodo('${t.id}')">삭제</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : `<div class="empty-state">등록된 TRPG 시나리오가 없습니다. 같이 갈 시나리오를 추가해 보세요!</div>`}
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