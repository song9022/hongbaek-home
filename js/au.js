/* ==========================================================================
   AU 백업 아카이브 (폴더형 2열 목록 + 클릭 시 진입하는 두상/설정 상세 페이지)
   ========================================================================== */
const DEFAULT_AU_COLOR_1 = '#c32828';
const DEFAULT_AU_COLOR_2 = '#c4b1a0';

let activeAuId = null;
let tempAuCover = '';
let tempAuHeadA = '';
let tempAuHeadB = '';

function renderAU(root) {
  const list = Array.isArray(state.aus) ? state.aus : [];
  const activeAu = activeAuId ? list.find(x => x.id === activeAuId) : null;

  if (activeAu) {
    renderAuDetailPage(root, activeAu);
    return;
  }

  activeAuId = null;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🌌 AU 아카이브 (${list.length})</div>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" onclick="openAuModal()">+ 새 AU 추가</button>
      </div>
    </div>
    ${list.length ? `
      <div class="au-folder-grid">
        ${list.map((a, idx) => {
          const badgeLabel = a.summary || ((a.tags && a.tags[0]) ? `${a.title} · ${a.tags[0]}` : a.title);
          const dot1 = a.dotColor1 || DEFAULT_AU_COLOR_1;
          const dot2 = a.dotColor2 || DEFAULT_AU_COLOR_2;
          return `
            <article class="au-folder-card" onclick="openAuDetail('${a.id}')">
              <div class="au-folder-tab">
                <span class="au-folder-dots" aria-hidden="true">
                  <i style="background:${esc(dot1)}"></i>
                  <i style="background:${esc(dot2)}"></i>
                </span>
              </div>

              <div class="au-folder-body">
                <div class="au-folder-actions" onclick="event.stopPropagation()">
                  <button class="btn btn-sm" onclick="openAuModal('${a.id}')">수정</button>
                  <button class="btn btn-sm btn-danger" onclick="deleteAu('${a.id}')">삭제</button>
                </div>

                <div class="au-folder-img-wrap">
                  ${a.cover
                    ? `<img class="au-folder-img" src="${a.cover}" alt="${esc(a.title)}" />`
                    : `<div class="au-folder-empty">🌌 이미지를 등록해 보세요</div>`}
                </div>

                <div class="au-folder-footer">
                  <span class="au-folder-num">NO.${idx + 1}</span>
                  <span class="au-folder-title" title="${esc(a.title)}">${esc(a.title || badgeLabel)}</span>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    ` : `<div class="empty-state">등록된 AU가 없습니다. 첫 AU를 추가해 보세요!</div>`}
  `;
}

function renderTagPills(raw = '') {
  const items = String(raw)
    .split(/[,/\n]/)
    .map(s => s.trim())
    .filter(Boolean);
  if (!items.length) return '';
  return `<div class="au-polaroid-tags">${items.map(t => `<span class="au-sheet-pill">${esc(t)}</span>`).join('')}</div>`;
}

function renderAuDetailPage(root, a) {
  const dot1 = a.dotColor1 || DEFAULT_AU_COLOR_1;
  const dot2 = a.dotColor2 || DEFAULT_AU_COLOR_2;
  const charAName = a.charAName || '캐릭터 A';
  const charBName = a.charBName || '캐릭터 B';
  const leftTitle = a.leftBoxTitle || '설정 / 서사';
  const leftText = a.leftBoxText || a.summary || '';
  const rightTitle = a.rightBoxTitle || 'WORLD';
  const rightText = a.rightBoxText || a.content || '';

  root.innerHTML = `
    <div class="au-detail-page">
      <div class="section-bar au-detail-topbar">
        <div class="btn-row" style="align-items:center;">
          <button class="btn btn-sm" onclick="backToAuList()">← AU 목록</button>
          <div class="section-title" style="margin:0;">🌌 ${esc(a.title)}</div>
        </div>
        <div class="btn-row">
          <button class="btn btn-sm" onclick="openAuModal('${a.id}')">수정</button>
          <button class="btn btn-sm btn-danger" onclick="deleteAu('${a.id}')">삭제</button>
        </div>
      </div>

      <div class="au-sheet-board">
        ${a.cover ? `<div class="au-sheet-backdrop" style="background-image:url('${a.cover}')"></div>` : ''}

        <div class="au-sheet-inner">
          <!-- 페이지 맨 위: 두 사람의 두상 영역 -->
          <div class="au-polaroid-stage">
            <!-- 좌측 캐릭터 A 두상 -->
            <div class="au-polaroid-card is-left">
              ${renderTagPills(a.charATags)}
              <div class="au-polaroid-photo ${a.headAImg ? 'is-clickable' : ''}" ${a.headAImg ? `onclick="openAuHeadLightbox('${a.id}', 'A')"` : ''}>
                ${a.headAImg
                  ? `<img src="${a.headAImg}" alt="${esc(charAName)} 두상" />`
                  : `<div class="au-headshot-empty">두상 이미지 A<br /><small>수정에서 등록</small></div>`}
                ${a.charACatch ? `<span class="au-catchphrase">${esc(a.charACatch)}</span>` : ''}
              </div>
              <div class="au-polaroid-caption">
                <div class="au-char-name">${esc(charAName)}</div>
                ${a.charASub ? `<div class="au-char-sub">${esc(a.charASub)}</div>` : ''}
                ${a.charAMeta ? `<div class="au-char-meta">${esc(a.charAMeta)}</div>` : ''}
                <span class="au-polaroid-heart" style="color:${esc(dot1)}">♥</span>
              </div>
            </div>

            <!-- 중앙 관계 말풍선 & 양방향 화살표 -->
            <div class="au-rel-bridge">
              ${a.relTop ? `<div class="au-rel-bubble">${esc(a.relTop)}</div>` : ''}
              <div class="au-rel-bar" style="background:${esc(dot1)}">───→</div>
              <div class="au-rel-bar" style="background:${esc(dot2)}">←───</div>
              ${a.relBottom ? `<div class="au-rel-bubble">${esc(a.relBottom)}</div>` : ''}
            </div>

            <!-- 우측 캐릭터 B 두상 -->
            <div class="au-polaroid-card is-right">
              ${renderTagPills(a.charBTags)}
              <div class="au-polaroid-photo ${a.headBImg ? 'is-clickable' : ''}" ${a.headBImg ? `onclick="openAuHeadLightbox('${a.id}', 'B')"` : ''}>
                ${a.headBImg
                  ? `<img src="${a.headBImg}" alt="${esc(charBName)} 두상" />`
                  : `<div class="au-headshot-empty">두상 이미지 B<br /><small>수정에서 등록</small></div>`}
                ${a.charBCatch ? `<span class="au-catchphrase">${esc(a.charBCatch)}</span>` : ''}
              </div>
              <div class="au-polaroid-caption">
                <div class="au-char-name">${esc(charBName)}</div>
                ${a.charBSub ? `<div class="au-char-sub">${esc(a.charBSub)}</div>` : ''}
                ${a.charBMeta ? `<div class="au-char-meta">${esc(a.charBMeta)}</div>` : ''}
                <span class="au-polaroid-heart" style="color:${esc(dot2)}">♥</span>
              </div>
            </div>
          </div>

          ${(a.tags && a.tags.length) ? `
            <div class="au-detail-tags">
              ${a.tags.map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}
            </div>
          ` : ''}

          <!-- 아래: 간단한 AU 설정 박스 -->
          <div class="au-notes-grid">
            <div class="au-note-box">
              <div class="au-note-title">${esc(leftTitle)}</div>
              <div class="au-note-body">${esc(leftText || '내용을 입력해 주세요.')}</div>
            </div>
            <div class="au-note-box">
              <div class="au-note-title">${esc(rightTitle)}</div>
              <div class="au-note-body">${esc(rightText || '세계관 설정을 입력해 주세요.')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

window.openAuDetail = (id) => {
  activeAuId = id;
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.backToAuList = () => {
  activeAuId = null;
  renderAll();
};

window.openAuHeadLightbox = (id, side) => {
  const a = state.aus.find(x => x.id === id);
  if (!a) return;
  const src = side === 'A' ? a.headAImg : a.headBImg;
  const label = side === 'A' ? (a.charAName || '캐릭터 A 두상') : (a.charBName || '캐릭터 B 두상');
  if (src && typeof openLightbox === 'function') {
    openLightbox(src, label);
  }
};

window.resetAuDefaultColors = () => {
  const el1 = document.getElementById('au_dot1');
  const el2 = document.getElementById('au_dot2');
  if (el1) el1.value = DEFAULT_AU_COLOR_1;
  if (el2) el2.value = DEFAULT_AU_COLOR_2;
};

window.openAuModal = (id = null) => {
  const base = {
    title: '',
    tags: [],
    cover: '',
    summary: '',
    content: '',
    dotColor1: DEFAULT_AU_COLOR_1,
    dotColor2: DEFAULT_AU_COLOR_2,
    charAName: '',
    charASub: '',
    charAMeta: '',
    charATags: '',
    charACatch: '',
    headAImg: '',
    charBName: '',
    charBSub: '',
    charBMeta: '',
    charBTags: '',
    charBCatch: '',
    headBImg: '',
    relTop: '',
    relBottom: '',
    leftBoxTitle: '설정 / 서사',
    leftBoxText: '',
    rightBoxTitle: 'WORLD',
    rightBoxText: ''
  };
  const a = id ? { ...base, ...(state.aus.find(x => x.id === id) || {}) } : base;

  tempAuCover = a.cover || '';
  tempAuHeadA = a.headAImg || '';
  tempAuHeadB = a.headBImg || '';

  openModal(`
    <div class="section-bar">
      <div class="section-title">${id ? 'AU 수정' : '새 AU 추가'}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div class="au-form-2col">
        <div>
          <label class="form-label">AU 제목 (폴더 하단 표시)</label>
          <input class="input" id="au_title" value="${esc(a.title)}" placeholder="예: 기본 세계관 (본편)" />
        </div>
        <div>
          <label class="form-label">태그 (쉼표 구분)</label>
          <input class="input" id="au_tags" value="${esc((a.tags || []).join(', '))}" placeholder="예: 현대, 누아르" />
        </div>
      </div>

      <div class="au-form-2col">
        <div>
          <label class="form-label">바깥 폴더 대표 이미지</label>
          <input class="input" type="file" accept="image/*" onchange="if(this.files[0]) readFileAsDataURL(this.files[0]).then(u => tempAuCover = u)" />
        </div>
        <div>
          <label class="form-label">한 줄 요약</label>
          <input class="input" id="au_sum" value="${esc(a.summary)}" placeholder="예: 두 사람의 본편 세계관" />
        </div>
      </div>

      <div class="au-form-2col">
        <div>
          <label class="form-label">캐릭터 A 포인트 색 (폴더 점1 · 하트 · 화살표)</label>
          <input class="input au-color-input" type="color" id="au_dot1" value="${esc(a.dotColor1 || DEFAULT_AU_COLOR_1)}" />
        </div>
        <div>
          <label class="form-label" style="display:flex;justify-content:space-between;align-items:center;">
            <span>캐릭터 B 포인트 색 (폴더 점2 · 하트 · 화살표)</span>
            <button type="button" class="btn btn-sm" style="padding:2px 8px;font-size:0.7rem;" onclick="resetAuDefaultColors()">기본색 적용</button>
          </label>
          <input class="input au-color-input" type="color" id="au_dot2" value="${esc(a.dotColor2 || DEFAULT_AU_COLOR_2)}" />
        </div>
      </div>

      <hr class="au-form-divider" />
      <div class="au-form-subtitle">상단 두상 — 캐릭터 A (좌측)</div>
      <div class="au-form-2col">
        <div>
          <label class="form-label">두상 이미지 A</label>
          <input class="input" type="file" accept="image/*" onchange="if(this.files[0]) readFileAsDataURL(this.files[0]).then(u => tempAuHeadA = u)" />
        </div>
        <div>
          <label class="form-label">이름</label>
          <input class="input" id="au_charA_name" value="${esc(a.charAName)}" placeholder="예: 한글 이름" />
        </div>
        <div>
          <label class="form-label">영문명 / 부제</label>
          <input class="input" id="au_charA_sub" value="${esc(a.charASub)}" placeholder="예: English Name" />
        </div>
        <div>
          <label class="form-label">키 / 체형 / 직업 등</label>
          <input class="input" id="au_charA_meta" value="${esc(a.charAMeta)}" placeholder="예: 178cm / 65kg" />
        </div>
        <div>
          <label class="form-label">성격 키워드 (쉼표 구분)</label>
          <input class="input" id="au_charA_tags" value="${esc(a.charATags)}" placeholder="예: 다정, 솔직함" />
        </div>
        <div>
          <label class="form-label">캐치프레이즈 (사진 하단 배지)</label>
          <input class="input" id="au_charA_catch" value="${esc(a.charACatch)}" placeholder="예: 캐치프레이즈" />
        </div>
      </div>

      <hr class="au-form-divider" />
      <div class="au-form-subtitle">상단 두상 — 캐릭터 B (우측)</div>
      <div class="au-form-2col">
        <div>
          <label class="form-label">두상 이미지 B</label>
          <input class="input" type="file" accept="image/*" onchange="if(this.files[0]) readFileAsDataURL(this.files[0]).then(u => tempAuHeadB = u)" />
        </div>
        <div>
          <label class="form-label">이름</label>
          <input class="input" id="au_charB_name" value="${esc(a.charBName)}" placeholder="예: 한글 이름" />
        </div>
        <div>
          <label class="form-label">영문명 / 부제</label>
          <input class="input" id="au_charB_sub" value="${esc(a.charBSub)}" placeholder="예: English Name" />
        </div>
        <div>
          <label class="form-label">키 / 체형 / 직업 등</label>
          <input class="input" id="au_charB_meta" value="${esc(a.charBMeta)}" placeholder="예: 182cm / 70kg / 직업" />
        </div>
        <div>
          <label class="form-label">성격 키워드 (쉼표 구분)</label>
          <input class="input" id="au_charB_tags" value="${esc(a.charBTags)}" placeholder="예: 차가운, 서늘한" />
        </div>
        <div>
          <label class="form-label">캐치프레이즈 (사진 하단 배지)</label>
          <input class="input" id="au_charB_catch" value="${esc(a.charBCatch)}" placeholder="예: 캐치프레이즈" />
        </div>
      </div>

      <hr class="au-form-divider" />
      <div class="au-form-subtitle">관계 한마디 & 하단 AU 설정</div>
      <div class="au-form-2col">
        <div>
          <label class="form-label">A → B 한마디 (위쪽 말풍선)</label>
          <input class="input" id="au_rel_top" value="${esc(a.relTop)}" placeholder="예: 바보 고양이" />
        </div>
        <div>
          <label class="form-label">B → A 한마디 (아래쪽 말풍선)</label>
          <input class="input" id="au_rel_bottom" value="${esc(a.relBottom)}" placeholder="예: 멍청한 돼지" />
        </div>
        <div>
          <label class="form-label">왼쪽 설정 박스 제목</label>
          <input class="input" id="au_left_title" value="${esc(a.leftBoxTitle)}" placeholder="예: 설정 / 서사" />
        </div>
        <div>
          <label class="form-label">오른쪽 설정 박스 제목</label>
          <input class="input" id="au_right_title" value="${esc(a.rightBoxTitle)}" placeholder="예: WORLD" />
        </div>
      </div>

      <div class="au-form-2col">
        <div>
          <label class="form-label">왼쪽 설정 내용</label>
          <textarea class="textarea" id="au_left_text" style="min-height:140px;">${esc(a.leftBoxText || a.summary || '')}</textarea>
        </div>
        <div>
          <label class="form-label">오른쪽 설정 내용 (세계관)</label>
          <textarea class="textarea" id="au_right_text" style="min-height:140px;">${esc(a.rightBoxText || a.content || '')}</textarea>
        </div>
      </div>

      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveAu('${id || ''}')">저장</button>
      </div>
    </div>
  `, true);
};

window.saveAu = async (id) => {
  const title = document.getElementById('au_title').value.trim();
  if (!title) return showToast('AU 제목을 입력하세요.');

  const leftBoxText = document.getElementById('au_left_text').value;
  const rightBoxText = document.getElementById('au_right_text').value;
  const summaryInput = document.getElementById('au_sum').value.trim();

  const obj = {
    id: id || uid('au'),
    title,
    tags: document.getElementById('au_tags').value.split(',').map(s => s.trim()).filter(Boolean),
    cover: tempAuCover,
    summary: summaryInput || leftBoxText.slice(0, 80),
    content: rightBoxText,
    dotColor1: document.getElementById('au_dot1')?.value || DEFAULT_AU_COLOR_1,
    dotColor2: document.getElementById('au_dot2')?.value || DEFAULT_AU_COLOR_2,
    charAName: document.getElementById('au_charA_name').value.trim(),
    charASub: document.getElementById('au_charA_sub').value.trim(),
    charAMeta: document.getElementById('au_charA_meta').value.trim(),
    charATags: document.getElementById('au_charA_tags').value.trim(),
    charACatch: document.getElementById('au_charA_catch').value.trim(),
    headAImg: tempAuHeadA,
    charBName: document.getElementById('au_charB_name').value.trim(),
    charBSub: document.getElementById('au_charB_sub').value.trim(),
    charBMeta: document.getElementById('au_charB_meta').value.trim(),
    charBTags: document.getElementById('au_charB_tags').value.trim(),
    charBCatch: document.getElementById('au_charB_catch').value.trim(),
    headBImg: tempAuHeadB,
    relTop: document.getElementById('au_rel_top').value.trim(),
    relBottom: document.getElementById('au_rel_bottom').value.trim(),
    leftBoxTitle: document.getElementById('au_left_title').value.trim() || '설정 / 서사',
    leftBoxText,
    rightBoxTitle: document.getElementById('au_right_title').value.trim() || 'WORLD',
    rightBoxText
  };

  if (id) state.aus = state.aus.map(x => x.id === id ? obj : x);
  else state.aus.push(obj);

  await saveState();
  closeModal();
  renderAll();
};

window.deleteAu = async (id) => {
  if (!confirm('이 AU를 삭제할까요?')) return;
  state.aus = state.aus.filter(x => x.id !== id);
  if (activeAuId === id) activeAuId = null;
  await saveState();
  renderAll();
};