/* ==========================================================================
   롤플 / TRPG HTML 로그 백업 & 뷰어
   ========================================================================== */
let tempRpThumb = '';
let tempRpHtml = '';

function renderRp(root) {
  if (rpPageId) {
    const r = state.rpLogs.find(x => x.id === rpPageId);
    if (r) return renderRpPage(root, r);
    leaveRpPage(); // 읽는 사이 삭제된 로그
  }
  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">롤플 / TRPG HTML 로그 백업 (${state.rpLogs.length})</div>
      <button class="btn btn-primary btn-sm" onclick="openRpModal()">+ HTML 로그 추가</button>
    </div>
    ${state.rpLogs.length ? `
      <div class="ticket-grid">
        ${state.rpLogs.map((r, i) => `
          <article class="ticket">
            <div class="ticket-paper">
              <button type="button" class="ticket-main" onclick="openRpViewer('${r.id}')">
                <span class="ticket-art">
                  ${r.image
                    ? `<img src="${r.image}" alt="" />`
                    : `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M24 3 42 13.5v21L24 45 6 34.5v-21z"/><path d="M24 13 34 31H14zM24 3v10M6 13.5 24 13l18 .5M6 34.5 14 31 6 13.5M42 34.5 34 31l8-17.5M14 31l10 14 10-14"/></svg>`}
                </span>
                <span class="ticket-body">
                  <span class="ticket-system">${esc(r.system || 'TRPG')}</span>
                  <strong class="ticket-title">${esc(r.title)}</strong>
                  ${r.summary ? `<span class="ticket-summary">${esc(r.summary)}</span>` : ''}
                  <span class="ticket-meta">
                    <span><small>DATE</small>${esc((r.date || '').replaceAll('-', '.') || '미정')}</span>
                    <span><small>ENTRY</small>${r.password ? '비밀번호' : '자유 입장'}</span>
                  </span>
                </span>
              </button>
              <div class="ticket-stub">
                <span class="ticket-no"><small>NO.</small>${String(state.rpLogs.length - i).padStart(3, '0')}</span>
                <span class="ticket-barcode" aria-hidden="true"></span>
                <button type="button" class="ticket-open" onclick="openRpViewer('${r.id}')">열람</button>
                <span class="ticket-tools">
                  <button type="button" onclick="openRpModal('${r.id}')">수정</button>
                  <button type="button" class="ticket-delete" onclick="deleteRp('${r.id}')">삭제</button>
                </span>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `<div class="empty-state">백업된 롤플/TRPG 로그가 없습니다.<br/>HTML 파일을 올리거나 <strong>설정 탭</strong>에서 기존 백업 JSON을 불러와 보세요!</div>`}
  `;
}

const RP_EDIT_MAX = 400000; // 이보다 긴 본문은 입력창에 넣으면 느려져서 파일로만 바꾼다
let rpHtmlShown = '';       // 수정 창을 열었을 때 입력창에 있던 본문

// id가 있으면 수정, 없으면 새로 추가. 잠긴 로그는 비밀번호를 먼저 확인한다
window.openRpModal = (id = '', unlocked = false) => {
  const r = id ? state.rpLogs.find(x => x.id === id) : null;
  if (id && !r) return;
  if (r?.password && !unlocked && rpUnlockedId !== id) return askRpEditPassword(r);

  tempRpThumb = '';
  tempRpHtml = '';
  const tooLong = !!r && (r.htmlContent || '').length > RP_EDIT_MAX;
  openModal(`
    <div class="section-bar"><div class="section-title">${r ? '로그 수정' : '새 롤플 / TRPG 로그 백업'}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label" for="rp_title">제목 / 시나리오명</label><input class="input" id="rp_title" value="${esc(r?.title || '')}" /></div>
        <div><label class="form-label" for="rp_sys">시스템 / 분류</label><input class="input" id="rp_sys" value="${esc(r ? r.system || '' : 'CoC 7th')}" /></div>
        <div><label class="form-label" for="rp_date">날짜</label><input class="input" id="rp_date" value="${esc(r ? r.date || '' : nowStr().slice(0, 10))}" /></div>
        <div><label class="form-label" for="rp_pw">비밀번호 잠금 (선택)</label><input class="input" id="rp_pw" placeholder="비워두면 공개" value="${esc(r?.password || '')}" /></div>
      </div>
      <div><label class="form-label" for="rp_sum">요약 메모</label><input class="input" id="rp_sum" value="${esc(r?.summary || '')}" /></div>
      <div>
        <label class="form-label" for="rp_thumb">${r?.image ? '미리보기 이미지 바꾸기 (선택)' : '미리보기 이미지 (선택)'}</label>
        ${r?.image ? `
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <img src="${r.image}" alt="" style="height:84px;max-width:60%;object-fit:contain;border-radius:10px;" />
            <label style="display:flex;align-items:center;gap:6px;font-size:0.84rem;"><input type="checkbox" id="rp_noimg" /> 이미지 빼기</label>
          </div>
        ` : ''}
        <input class="input" type="file" id="rp_thumb" accept="image/*" onchange="if(this.files[0]) readFileAsDataURL(this.files[0]).then(u => tempRpThumb = u)" />
      </div>
      <div><label class="form-label" for="rp_file">${r ? '다른 HTML 로그 파일로 바꾸기 (선택)' : 'HTML 로그 파일 업로드 (.html)'}</label><input class="input" type="file" id="rp_file" accept=".html,.htm,text/html" onchange="if(this.files[0]) loadRpFile(this.files[0])" /></div>
      <div>
        <label class="form-label" for="rp_html">${r ? '본문 HTML / 텍스트' : '또는 HTML/텍스트 직접 붙여넣기'}</label>
        <textarea class="textarea" id="rp_html" style="min-height:130px;font-family:monospace;font-size:0.8rem;" placeholder="${tooLong ? '본문이 길어서 여기에 표시하지 않았어요. 비워 두면 지금 본문이 그대로 남아요.' : ''}"></textarea>
      </div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveRp('${id}')">저장</button>
      </div>
    </div>
  `);
  const box = document.getElementById('rp_html');
  if (r && !tooLong) box.value = r.htmlContent || '';
  rpHtmlShown = box.value;
};

function askRpEditPassword(r) {
  openModal(`
    <form class="rp-lock" onsubmit="event.preventDefault(); checkRpEditPassword('${r.id}', this.elements.pw)">
      <strong>비밀번호가 있는 로그예요</strong>
      <input class="input" type="password" name="pw" placeholder="비밀번호" aria-label="비밀번호" autocomplete="off" />
      <div class="btn-row" style="justify-content:center;">
        <button type="button" class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary">확인</button>
      </div>
    </form>
  `);
  document.querySelector('#modalBox .rp-lock input')?.focus();
}

window.checkRpEditPassword = (id, input) => {
  const r = state.rpLogs.find(x => x.id === id);
  if (!r) return closeModal();
  if (r.password && input.value !== r.password) {
    input.select();
    return showToast('비밀번호가 일치하지 않습니다.');
  }
  openRpModal(id, true);
};

window.loadRpFile = async (file) => {
  tempRpHtml = await readFileAsText(file);
  const box = document.getElementById('rp_html');
  if (box) box.value = tempRpHtml;
};

window.saveRp = async (id = '') => {
  const old = id ? state.rpLogs.find(x => x.id === id) : null;
  if (id && !old) {
    closeModal();
    return showToast('상대가 이미 삭제한 로그입니다.');
  }
  const val = key => document.getElementById(`rp_${key}`).value.trim();
  if (!val('title')) return showToast('제목을 입력하세요.');
  const data = {
    title: val('title'),
    system: val('sys') || 'TRPG',
    date: val('date'),
    password: val('pw'),
    summary: val('sum')
  };
  const html = document.getElementById('rp_html').value;

  if (old) {
    if (tempRpThumb) data.image = tempRpThumb;
    else if (document.getElementById('rp_noimg')?.checked) data.image = '';
    if (html !== rpHtmlShown) data.htmlContent = html; // 건드리지 않은 본문은 그대로 둔다
    Object.assign(old, data);
    if (rpPageId === id) rpUnlockedId = id;
  } else {
    state.rpLogs.unshift({ id: uid('rp'), ...data, image: tempRpThumb, htmlContent: html || tempRpHtml });
  }
  await saveState();
  closeModal();
  renderAll();
  showToast(old ? '로그가 수정되었습니다.' : '로그가 백업되었습니다.');
};

/* ---------------- 로그 읽기 페이지 (목록 자리에 그대로 펼쳐진다) ---------------- */
let rpPageId = '';       // 지금 읽는 로그 (비어 있으면 목록)
let rpUnlockedId = '';   // 비밀번호를 맞힌 로그
let rpListScroll = 0;    // 목록으로 돌아갈 때 되돌릴 위치
let rpHistoryLength = 0;

function renderRpPage(root, r) {
  const locked = r.password && rpUnlockedId !== r.id;
  const head = `
    <div class="rp-page-bar">
      <button type="button" class="btn btn-sm" onclick="closeRpPage()">← 목록으로</button>
      <button type="button" class="btn btn-sm" onclick="openRpModal('${r.id}')">수정</button>
    </div>
    ${r.image ? `<img class="rp-page-cover" src="${r.image}" alt="${esc(r.title)}" />` : ''}
    <div class="rp-page-title">
      <span class="ticket-system">${esc(r.system || 'TRPG')}</span>
      <h2>${esc(r.title)}</h2>
      ${r.date ? `<time>${esc(r.date.replaceAll('-', '.'))}</time>` : ''}
      ${r.summary ? `<p>${esc(r.summary)}</p>` : ''}
    </div>`;
  const kind = locked ? 'locked' : 'open';

  // 상대가 다른 곳을 고쳐 다시 그려질 때 읽던 로그가 처음부터 다시 열리지 않게 한다
  let page = root.querySelector('.rp-page');
  if (!page || page.dataset.id !== r.id || page.dataset.kind !== kind) {
    root.innerHTML = `
      <article class="rp-page" data-id="${esc(r.id)}" data-kind="${kind}">
        <header class="rp-page-head"></header>
        ${locked ? `
          <form class="rp-lock" onsubmit="event.preventDefault(); unlockRpPage(this.elements.pw)">
            <strong>비밀번호가 있는 로그예요</strong>
            <input class="input" type="password" name="pw" placeholder="비밀번호" aria-label="비밀번호" autocomplete="off" />
            <button class="btn btn-primary">입장하기</button>
          </form>
        ` : `
          <div class="rp-page-log"></div>
          <div class="rp-page-foot"><button type="button" class="btn" onclick="closeRpPage()">← 목록으로</button></div>
        `}
      </article>
    `;
    page = root.querySelector('.rp-page');
  }
  const headEl = page.querySelector('.rp-page-head');
  if (headEl._html !== head) headEl.innerHTML = headEl._html = head;
  if (locked) return;

  const html = r.htmlContent || '<p style="padding:20px;">내용이 없습니다.</p>';
  const box = page.querySelector('.rp-page-log');
  if (box._html === html) return;
  box._html = html;
  const frame = document.createElement('iframe');
  frame.className = 'rp-page-frame';
  frame.title = r.title;
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.addEventListener('load', () => fitRpFrame(frame));
  frame.srcdoc = html;
  box.replaceChildren(frame);
}

// 로그 길이만큼 틀을 늘려, 안쪽 스크롤 없이 페이지 전체가 이어서 내려가게 한다
function fitRpFrame(frame) {
  const doc = frame.contentDocument;
  if (!doc?.documentElement) return;
  const fit = () => {
    if (!frame.isConnected) return;
    const y = window.scrollY;
    const page = doc.documentElement;
    page.style.overflow = '';
    frame.style.height = `${window.innerHeight}px`;
    const full = Math.max(window.innerHeight * 0.6, page.scrollHeight);
    frame.style.height = `${full}px`;
    // 화면 높이(vh)로 꾸민 로그는 틀을 늘리면 같이 늘어난다
    const extra = page.scrollHeight - full;
    if (extra > 100) frame.style.height = `${window.innerHeight * 0.85}px`; // 표지 등이 커지면 안쪽 스크롤로 둔다
    else if (extra > 0) page.style.overflow = 'hidden'; // 여백만 조금 넘친 경우
    if (window.scrollY !== y) window.scrollTo(0, y);
  };
  let timer = 0;
  const later = () => { clearTimeout(timer); timer = setTimeout(fit, 80); };
  fit();
  doc.addEventListener('load', later, true); // 늦게 뜨는 그림
  doc.addEventListener('toggle', later, true); // 접기/펼치기
  // 로그 안의 목차 링크는 바깥 페이지를 그 위치로 내린다
  doc.addEventListener('click', (e) => {
    const hash = e.target.closest?.('a[href^="#"]')?.getAttribute('href').slice(1);
    if (hash === undefined) return;
    e.preventDefault();
    let name = hash;
    try { name = decodeURIComponent(hash); } catch {}
    const target = name ? doc.getElementById(name) || doc.getElementsByName(name)[0] : doc.documentElement;
    if (!target) return;
    target.scrollIntoView();
    if (frame.clientHeight > window.innerHeight) {
      window.scrollTo(0, window.scrollY + frame.getBoundingClientRect().top + target.getBoundingClientRect().top - 12);
    }
  });
  doc.fonts?.ready.then(later);
  let width = frame.clientWidth;
  new ResizeObserver(() => {
    if (frame.clientWidth === width) return;
    width = frame.clientWidth;
    later();
  }).observe(frame);
}

window.openRpViewer = (id) => {
  if (!state.rpLogs.some(x => x.id === id)) return;
  rpListScroll = window.scrollY;
  rpPageId = id;
  rpUnlockedId = '';
  // 브라우저·휴대폰의 뒤로 가기로도 목록에 돌아올 수 있게 한다
  history.pushState({ rp: id }, '');
  rpHistoryLength = history.length;
  renderAll();
  window.scrollTo(0, 0);
  document.querySelector('.rp-lock input')?.focus();
};

window.unlockRpPage = (input) => {
  const r = state.rpLogs.find(x => x.id === rpPageId);
  if (!r) return;
  if (input.value !== r.password) {
    input.select();
    return showToast('비밀번호가 일치하지 않습니다.');
  }
  rpUnlockedId = r.id;
  renderAll();
};

// 읽기 페이지 상태만 정리한다 (다른 메뉴로 옮길 때도 쓴다)
function leaveRpPage() {
  rpPageId = '';
  rpUnlockedId = '';
  if (history.state?.rp) history.replaceState(null, '');
}

window.closeRpPage = () => {
  // 로그 안의 링크로 기록이 늘지 않았다면 뒤로 가기와 똑같이 움직인다
  if (history.state?.rp && history.length === rpHistoryLength) return history.back();
  leaveRpPage();
  renderAll();
  window.scrollTo(0, rpListScroll);
};

window.addEventListener('popstate', (e) => {
  if (!getCurrentOwner()) return;
  const id = e.state?.rp || '';
  if (!id && !rpPageId) return;
  rpUnlockedId = '';
  rpPageId = id;
  if (id) currentTab = 'rp';
  renderAll();
  window.scrollTo(0, id ? 0 : rpListScroll);
});

window.deleteRp = async (id) => {
  if (!confirm('이 로그를 삭제할까요?')) return;
  state.rpLogs = state.rpLogs.filter(x => x.id !== id);
  await saveState();
  renderAll();
};