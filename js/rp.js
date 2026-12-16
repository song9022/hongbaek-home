/* ==========================================================================
   롤플 / TRPG HTML 로그 백업 & 뷰어
   ========================================================================== */
let tempRpThumb = '';
let tempRpHtml = '';

function renderRp(root) {
  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🎲 롤플 / TRPG HTML 로그 백업 (${state.rpLogs.length})</div>
      <button class="btn btn-primary btn-sm" onclick="openRpModal()">+ HTML 로그 추가</button>
    </div>
    ${state.rpLogs.length ? `
      <div class="card-grid">
        ${state.rpLogs.map(r => `
          <div class="item-card">
            ${r.image
              ? `<img class="item-thumb" src="${r.image}" onclick="openRpViewer('${r.id}')" />`
              : `<div class="item-thumb" onclick="openRpViewer('${r.id}')">🎲</div>`}
            <div class="item-body">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span class="tag-chip">${esc(r.system || 'TRPG')}</span>
                <span style="font-size:0.76rem;color:var(--text-muted);">${esc(r.date || '')}</span>
              </div>
              <strong style="font-size:1rem;cursor:pointer;" onclick="openRpViewer('${r.id}')">${r.password ? '🔒 ' : ''}${esc(r.title)}</strong>
              <p style="font-size:0.83rem;color:var(--text-sub);flex:1;">${esc(r.summary || '')}</p>
              <div class="btn-row" style="justify-content:flex-end;">
                <button class="btn btn-sm btn-primary" onclick="openRpViewer('${r.id}')">열람</button>
                <button class="btn btn-sm btn-danger" onclick="deleteRp('${r.id}')">삭제</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">백업된 롤플/TRPG 로그가 없습니다.<br/>HTML 파일을 올리거나 <strong>설정 탭</strong>에서 기존 백업 JSON을 불러와 보세요!</div>`}
  `;
}

window.openRpModal = () => {
  tempRpThumb = '';
  tempRpHtml = '';
  openModal(`
    <div class="section-bar"><div class="section-title">새 롤플 / TRPG 로그 백업</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">제목 / 시나리오명</label><input class="input" id="rp_title" /></div>
        <div><label class="form-label">시스템 / 분류</label><input class="input" id="rp_sys" value="CoC 7th" /></div>
        <div><label class="form-label">날짜</label><input class="input" id="rp_date" value="${nowStr().slice(0, 10)}" /></div>
        <div><label class="form-label">비밀번호 잠금 (선택)</label><input class="input" id="rp_pw" placeholder="비워두면 공개" /></div>
      </div>
      <div><label class="form-label">요약 메모</label><input class="input" id="rp_sum" /></div>
      <div><label class="form-label">썸네일 이미지 (선택)</label><input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempRpThumb = u)" /></div>
      <div><label class="form-label">HTML 로그 파일 업로드 (.html)</label><input class="input" type="file" accept=".html,.htm,text/html" onchange="readFileAsText(this.files[0]).then(t => { tempRpHtml = t; document.getElementById('rp_html').value = t; })" /></div>
      <div><label class="form-label">또는 HTML/텍스트 직접 붙여넣기</label><textarea class="textarea" id="rp_html" style="min-height:130px;font-family:monospace;font-size:0.8rem;"></textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveRp()">저장</button>
      </div>
    </div>
  `);
};

window.saveRp = async () => {
  const title = document.getElementById('rp_title').value.trim();
  if (!title) return showToast('제목을 입력하세요.');
  state.rpLogs.unshift({
    id: uid('rp'),
    title,
    system: document.getElementById('rp_sys').value.trim() || 'TRPG',
    date: document.getElementById('rp_date').value.trim(),
    password: document.getElementById('rp_pw').value.trim(),
    summary: document.getElementById('rp_sum').value.trim(),
    image: tempRpThumb,
    htmlContent: document.getElementById('rp_html').value || tempRpHtml
  });
  await saveState();
  closeModal();
  renderAll();
  showToast('로그가 백업되었습니다.');
};

window.openRpViewer = (id) => {
  const r = state.rpLogs.find(x => x.id === id);
  if (!r) return;
  if (r.password) {
    const entered = prompt('비밀번호를 입력하세요:');
    if (entered !== r.password) return showToast('비밀번호가 일치하지 않습니다.');
  }
  openModal(`
    <div class="section-bar">
      <div class="section-title">🎲 ${esc(r.title)} <span class="tag-chip">${esc(r.system || 'TRPG')}</span></div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <iframe class="rp-iframe" id="rpViewerFrame" sandbox="allow-same-origin"></iframe>
  `, true);
  document.getElementById('rpViewerFrame').srcdoc = r.htmlContent || '<p style="padding:20px;">내용이 없습니다.</p>';
};

window.deleteRp = async (id) => {
  if (!confirm('이 로그를 삭제할까요?')) return;
  state.rpLogs = state.rpLogs.filter(x => x.id !== id);
  await saveState();
  renderAll();
};
/* ==========================================================================
   롤플 / TRPG HTML 로그 백업 & 뷰어
   ========================================================================== */
let tempRpThumb = '';
let tempRpHtml = '';

function renderRp(root) {
  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🎲 롤플 / TRPG HTML 로그 백업 (${state.rpLogs.length})</div>
      <button class="btn btn-primary btn-sm" onclick="openRpModal()">+ HTML 로그 추가</button>
    </div>
    ${state.rpLogs.length ? `
      <div class="card-grid">
        ${state.rpLogs.map(r => `
          <div class="item-card">
            ${r.image
              ? `<img class="item-thumb" src="${r.image}" onclick="openRpViewer('${r.id}')" />`
              : `<div class="item-thumb" onclick="openRpViewer('${r.id}')">🎲</div>`}
            <div class="item-body">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span class="tag-chip">${esc(r.system || 'TRPG')}</span>
                <span style="font-size:0.76rem;color:var(--text-muted);">${esc(r.date || '')}</span>
              </div>
              <strong style="font-size:1rem;cursor:pointer;" onclick="openRpViewer('${r.id}')">${r.password ? '🔒 ' : ''}${esc(r.title)}</strong>
              <p style="font-size:0.83rem;color:var(--text-sub);flex:1;">${esc(r.summary || '')}</p>
              <div class="btn-row" style="justify-content:flex-end;">
                <button class="btn btn-sm btn-primary" onclick="openRpViewer('${r.id}')">열람</button>
                <button class="btn btn-sm btn-danger" onclick="deleteRp('${r.id}')">삭제</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    ` : `<div class="empty-state">백업된 롤플/TRPG 로그가 없습니다.<br/>HTML 파일을 올리거나 <strong>설정 탭</strong>에서 기존 백업 JSON을 불러와 보세요!</div>`}
  `;
}

window.openRpModal = () => {
  tempRpThumb = '';
  tempRpHtml = '';
  openModal(`
    <div class="section-bar"><div class="section-title">새 롤플 / TRPG 로그 백업</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">제목 / 시나리오명</label><input class="input" id="rp_title" /></div>
        <div><label class="form-label">시스템 / 분류</label><input class="input" id="rp_sys" value="CoC 7th" /></div>
        <div><label class="form-label">날짜</label><input class="input" id="rp_date" value="${nowStr().slice(0, 10)}" /></div>
        <div><label class="form-label">비밀번호 잠금 (선택)</label><input class="input" id="rp_pw" placeholder="비워두면 공개" /></div>
      </div>
      <div><label class="form-label">요약 메모</label><input class="input" id="rp_sum" /></div>
      <div><label class="form-label">썸네일 이미지 (선택)</label><input class="input" type="file" accept="image/*" onchange="readFileAsDataURL(this.files[0]).then(u => tempRpThumb = u)" /></div>
      <div><label class="form-label">HTML 로그 파일 업로드 (.html)</label><input class="input" type="file" accept=".html,.htm,text/html" onchange="readFileAsText(this.files[0]).then(t => { tempRpHtml = t; document.getElementById('rp_html').value = t; })" /></div>
      <div><label class="form-label">또는 HTML/텍스트 직접 붙여넣기</label><textarea class="textarea" id="rp_html" style="min-height:130px;font-family:monospace;font-size:0.8rem;"></textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveRp()">저장</button>
      </div>
    </div>
  `);
};

window.saveRp = async () => {
  const title = document.getElementById('rp_title').value.trim();
  if (!title) return showToast('제목을 입력하세요.');
  state.rpLogs.unshift({
    id: uid('rp'),
    title,
    system: document.getElementById('rp_sys').value.trim() || 'TRPG',
    date: document.getElementById('rp_date').value.trim(),
    password: document.getElementById('rp_pw').value.trim(),
    summary: document.getElementById('rp_sum').value.trim(),
    image: tempRpThumb,
    htmlContent: document.getElementById('rp_html').value || tempRpHtml
  });
  await saveState();
  closeModal();
  renderAll();
  showToast('로그가 백업되었습니다.');
};

window.openRpViewer = (id) => {
  const r = state.rpLogs.find(x => x.id === id);
  if (!r) return;
  if (r.password) {
    const entered = prompt('비밀번호를 입력하세요:');
    if (entered !== r.password) return showToast('비밀번호가 일치하지 않습니다.');
  }
  openModal(`
    <div class="section-bar">
      <div class="section-title">🎲 ${esc(r.title)} <span class="tag-chip">${esc(r.system || 'TRPG')}</span></div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <iframe class="rp-iframe" id="rpViewerFrame" sandbox="allow-same-origin"></iframe>
  `, true);
  document.getElementById('rpViewerFrame').srcdoc = r.htmlContent || '<p style="padding:20px;">내용이 없습니다.</p>';
};

window.deleteRp = async (id) => {
  if (!confirm('이 로그를 삭제할까요?')) return;
  state.rpLogs = state.rpLogs.filter(x => x.id !== id);
  await saveState();
  renderAll();
};