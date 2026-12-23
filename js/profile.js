/* ==========================================================================
   캐릭터 프로필 & 페어 관계성 노트
   ========================================================================== */
const splitTags = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);
const imageReady = src => !!src && !src.startsWith('pairblob:'); // 아직 내려받는 중인 이미지는 제외

// 처음 만난 날을 1일째로 센다
function pairDayCount(since) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(since || '');
  if (!m) return 0;
  const now = new Date();
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(m[1], m[2] - 1, m[3])) / 86400000) + 1;
}

// "3월 14일", "3.14", "1995-03-14" 처럼 적은 생일에서 남은 날을 구한다 (못 읽으면 빈 값)
function birthdayDday(text) {
  const m = /(\d{1,2})\s*(?:월|[./-])\s*(\d{1,2})\D*$/.exec(text || '');
  if (!m || m[1] < 1 || m[1] > 12 || m[2] < 1 || m[2] > 31) return '';
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  let next = Date.UTC(now.getFullYear(), m[1] - 1, m[2]);
  if (next < today) next = Date.UTC(now.getFullYear() + 1, m[1] - 1, m[2]);
  const left = Math.round((next - today) / 86400000);
  return left ? `D-${left}` : '오늘!';
}

// "항목: 내용" 으로 적은 줄들
const charExtras = c => (c.extra || '').split('\n').map(x => x.trim()).filter(Boolean).map((line) => {
  const m = /^([^:：]{1,20})[:：]\s*(.+)$/.exec(line);
  return m ? [m[1].trim(), m[2]] : ['', line];
});

function renderProfile(root) {
  const p = state.pair;
  const days = pairDayCount(p.since);
  const [a, b] = p.chars;
  const hasPortrait = p.chars.some(c => c.portrait);

  root.innerHTML = `
    <section class="pf-hero" style="--ca:${esc(a?.color || '')};--cb:${esc(b?.color || '')}">
      <div class="pf-hero-text">
        <h2>${esc(p.pairName)}</h2>
        ${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
      </div>
      ${days > 0 ? `
        <div class="pf-days"><span>함께한 지</span><strong>${days.toLocaleString()}<small>일째</small></strong><span>${esc(p.since.replaceAll('-', '.'))}부터</span></div>
      ` : `<button type="button" class="pf-days empty" onclick="openPairNoteModal()">처음 만난 날을 적으면<br/>함께한 날을 세어 드려요</button>`}
      <button class="btn btn-sm pf-hero-edit" onclick="openPairNoteModal()">페어 정보 수정</button>
    </section>

    <div class="profile-grid ${hasPortrait ? 'has-portrait' : ''}">
      ${p.chars.map(profileCardHtml).join('')}
    </div>

    ${p.chars.length > 1 ? `
      <section class="pf-panel">
        <h3>서로에게</h3>
        <div class="pf-each">${p.chars.slice(0, 2).map((c, i) => profileToOtherHtml(c, p.chars[1 - i], i)).join('')}</div>
      </section>` : ''}

    <section class="pf-panel">
      <div class="pf-panel-head"><h3>관계성 노트</h3><button class="btn btn-sm" onclick="openPairNoteModal()">수정</button></div>
      <div class="pf-notes">${esc(p.relationNotes) || '<span class="pf-muted">두 사람의 관계, 함께 겪은 사건을 자유롭게 적어 보세요.</span>'}</div>
    </section>
  `;
}

function profileCardHtml(c, i) {
  const dday = birthdayDday(c.birthday);
  const facts = [
    ['나이', c.age],
    ['키 / 체격', c.height],
    ['생일', c.birthday, dday],
    ...charExtras(c)
  ];
  const filled = facts.filter(([, v]) => v);
  const missing = facts.filter(([, v]) => !v).map(([label]) => label);
  return `
    <article class="pf-card" style="--c:${esc(c.color)}">
      <div class="pf-cover">
        ${imageReady(c.portrait)
          ? `<img src="${c.portrait}" alt="${esc(c.name)} 대표 이미지" onclick="openLightbox(state.pair.chars[${i}].portrait)" />`
          : `<span aria-hidden="true">${esc(c.enName || c.name)}</span>`}
        <div class="pf-cover-tools">
          <label class="btn btn-sm">${c.portrait ? '이미지 변경' : '+ 대표 이미지'}<input type="file" accept="image/*" hidden onchange="uploadCharPortrait(${i}, this)" /></label>
          ${c.portrait ? `<button class="btn btn-sm" onclick="removeCharPortrait(${i})">지우기</button>` : ''}
        </div>
      </div>

      <div class="pf-body">
        <div class="pf-head">
          <label class="pf-avatar" title="클릭해서 프로필 이미지 변경">
            ${imageReady(c.avatar) ? `<img src="${c.avatar}" alt="${esc(c.name)}" />` : esc(c.name.slice(0, 1))}
            <input type="file" accept="image/*" hidden onchange="uploadCharAvatar(${i}, this)" />
          </label>
          <button class="btn btn-sm" onclick="openCharEditModal(${i})">프로필 수정</button>
        </div>
        <h3 class="pf-name">${esc(c.name)} <small>${esc(c.enName || '')}</small></h3>
        <div class="pf-tags">${splitTags(c.keywords).map(k => `<span>#${esc(k)}</span>`).join('')}</div>
        ${c.quote ? `<blockquote class="pf-quote">${esc(c.quote)}</blockquote>` : ''}
        ${filled.length ? `
          <dl class="pf-facts">
            ${filled.map(([label, value, badge]) => `<div class="${label ? '' : 'wide'}">${label ? `<dt>${esc(label)}</dt>` : ''}<dd>${esc(value)}${badge ? ` <em>${badge}</em>` : ''}</dd></div>`).join('')}
          </dl>` : ''}
        ${missing.length ? `<button type="button" class="pf-fill" onclick="openCharEditModal(${i})">+ ${esc(missing.join(', '))} 적어 두기</button>` : ''}
        ${c.bio ? `<p class="pf-bio">${esc(c.bio)}</p>` : ''}
      </div>
    </article>`;
}

function profileToOtherHtml(c, other, i) {
  const face = imageReady(c.avatar) ? `<img src="${c.avatar}" alt="" />` : esc(c.name.slice(0, 1));
  return `
    <div class="pf-say ${i ? 'right' : ''}" style="--c:${esc(c.color)}">
      <span class="pf-face">${face}</span>
      <div>
        <div class="pf-say-who"><b>${esc(c.name)}</b> → ${esc(other.name)}</div>
        ${c.callName || c.toOther ? `
          <div class="pf-bubble">
            ${c.callName ? `<div class="pf-call">부르는 말 <b>${esc(c.callName)}</b></div>` : ''}
            ${c.toOther ? `<div>${esc(c.toOther)}</div>` : ''}
          </div>` : `
          <button type="button" class="pf-bubble empty" onclick="openCharEditModal(${i}, 'ce_call')">상대를 부르는 말과 속마음을 적어 보세요</button>`}
      </div>
    </div>`;
}

/* ---------------- 이미지 ---------------- */
async function setCharImage(idx, key, file) {
  if (!file) return;
  const id = state.pair.chars[idx].id;
  const image = await readFileAsDataURL(file);
  const c = state.pair.chars.find(x => x.id === id);
  if (!c) return;
  c[key] = image;
  await saveState();
  renderAll();
  showToast(key === 'portrait' ? '대표 이미지가 변경되었습니다.' : '프로필 이미지가 변경되었습니다.');
}
window.uploadCharAvatar = (idx, input) => setCharImage(idx, 'avatar', input.files?.[0]);
window.uploadCharPortrait = (idx, input) => setCharImage(idx, 'portrait', input.files?.[0]);

window.removeCharPortrait = async (idx) => {
  if (!confirm('대표 이미지를 지울까요?')) return;
  state.pair.chars[idx].portrait = '';
  await saveState();
  renderAll();
};

/* ---------------- 수정 창 ---------------- */
window.openCharEditModal = (idx, focusId = '') => {
  const c = state.pair.chars[idx];
  const other = state.pair.chars[1 - idx];
  const field = (id, label, value, placeholder = '') => `<div><label class="form-label" for="${id}">${label}</label><input class="input" id="${id}" value="${esc(value || '')}" placeholder="${esc(placeholder)}" /></div>`;
  openModal(`
    <div class="section-bar"><div class="section-title">캐릭터 수정 — ${esc(c.name)}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        ${field('ce_name', '이름', c.name)}
        ${field('ce_en', '영문명 / 별칭', c.enName)}
        ${field('ce_age', '나이', c.age)}
        ${field('ce_height', '키 / 체격', c.height)}
        ${field('ce_birth', '생일', c.birthday, '예: 3월 14일')}
        <div><label class="form-label" for="ce_color">테마 컬러</label><input class="input" type="color" id="ce_color" value="${esc(c.color || '#8f7df2')}" style="height:42px;padding:4px;" /></div>
      </div>
      ${field('ce_kw', '키워드 (쉼표 구분)', c.keywords)}
      ${field('ce_quote', '대표 대사', c.quote)}
      <div><label class="form-label" for="ce_extra">더 적고 싶은 정보 (한 줄에 하나씩, "항목: 내용")</label><textarea class="textarea" id="ce_extra" placeholder="직업: 바텐더&#10;좋아하는 것: 와인, 밤 산책&#10;싫어하는 것: 추위">${esc(c.extra || '')}</textarea></div>
      ${other ? `
        ${field('ce_call', `${esc(other.name)} 캐릭터를 부르는 말`, c.callName, '예: 형, 기현 씨')}
        <div><label class="form-label" for="ce_to">${esc(other.name)} 캐릭터를 어떻게 생각하나요?</label><textarea class="textarea" id="ce_to">${esc(c.toOther || '')}</textarea></div>` : ''}
      <div><label class="form-label" for="ce_bio">상세 프로필 / 메모</label><textarea class="textarea" id="ce_bio" style="min-height:150px;">${esc(c.bio || '')}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveCharEdit(${idx})">저장</button>
      </div>
    </div>
  `);
  if (focusId) document.getElementById(focusId)?.focus();
};

window.saveCharEdit = async (idx) => {
  const c = state.pair.chars[idx];
  const val = id => document.getElementById(id)?.value.trim() || '';
  c.name = val('ce_name') || c.name;
  c.enName = val('ce_en');
  c.age = val('ce_age');
  c.height = val('ce_height');
  c.birthday = val('ce_birth');
  c.color = document.getElementById('ce_color').value;
  c.keywords = val('ce_kw');
  c.quote = val('ce_quote');
  c.extra = val('ce_extra');
  if (document.getElementById('ce_call')) {
    c.callName = val('ce_call');
    c.toOther = val('ce_to');
  }
  c.bio = document.getElementById('ce_bio').value;
  await saveState();
  closeModal();
  renderAll();
  showToast('캐릭터 프로필을 저장했습니다.');
};

window.openPairNoteModal = () => {
  const p = state.pair;
  openModal(`
    <div class="section-bar"><div class="section-title">페어 정보 수정</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label" for="pn_name">페어명</label><input class="input" id="pn_name" value="${esc(p.pairName)}" /></div>
        <div><label class="form-label" for="pn_since">처음 만난 날</label><input class="input" type="date" id="pn_since" max="${todayYMD()}" value="${esc(p.since || '')}" /></div>
      </div>
      <div><label class="form-label" for="pn_sum">한 줄 요약</label><input class="input" id="pn_sum" value="${esc(p.summary)}" /></div>
      <div><label class="form-label" for="pn_notes">관계성 노트</label><textarea class="textarea" id="pn_notes" style="min-height:200px;">${esc(p.relationNotes)}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="savePairNotes()">저장</button>
      </div>
    </div>
  `);
};

window.savePairNotes = async () => {
  state.pair.pairName = document.getElementById('pn_name').value.trim() || '페어';
  state.pair.since = document.getElementById('pn_since').value;
  state.pair.summary = document.getElementById('pn_sum').value.trim();
  state.pair.relationNotes = document.getElementById('pn_notes').value;
  await saveState();
  closeModal();
  renderAll();
};
