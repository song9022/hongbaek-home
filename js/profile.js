/* ==========================================================================
   캐릭터 프로필 & 페어 관계성 노트
   ========================================================================== */
function renderProfile(root) {
  const p = state.pair;
  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🪪 캐릭터 프로필 · ${esc(p.pairName)}</div>
      <button class="btn btn-sm" onclick="openPairNoteModal()">페어 관계성 편집</button>
    </div>

    <div class="profile-grid">
      ${p.chars.map((c, i) => `
        <div class="char-card">
          <div class="char-banner-bar" style="background:${esc(c.color)}"></div>
          <div class="char-head">
            <label class="char-avatar" title="클릭해서 프로필 이미지 변경">
              ${c.avatar ? `<img src="${c.avatar}" alt="${esc(c.name)}" />` : esc(c.name.slice(0, 1))}
              <input type="file" accept="image/*" style="display:none" onchange="uploadCharAvatar(${i}, this)" />
            </label>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <h3 style="font-size:1.18rem;">${esc(c.name)}</h3>
                <button class="btn btn-sm" onclick="openCharEditModal(${i})">수정</button>
              </div>
              <div style="font-size:0.8rem;color:var(--text-sub);">${esc(c.enName || '')}</div>
              <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;">
                ${(c.keywords || '').split(',').filter(Boolean).map(k => `<span class="tag-chip">#${esc(k.trim())}</span>`).join('')}
              </div>
            </div>
          </div>

          <div class="char-meta-grid">
            <div class="char-meta-item"><span class="char-meta-label">나이</span>${esc(c.age || '-')}</div>
            <div class="char-meta-item"><span class="char-meta-label">키 / 체격</span>${esc(c.height || '-')}</div>
            <div class="char-meta-item"><span class="char-meta-label">생일</span>${esc(c.birthday || '-')}</div>
            <div class="char-meta-item"><span class="char-meta-label">테마 컬러</span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${esc(c.color)};margin-right:5px;"></span>${esc(c.color)}</div>
          </div>

          ${c.quote ? `<div class="char-quote" style="border-left-color:${esc(c.color)}">${esc(c.quote)}</div>` : ''}
          <div style="font-size:0.88rem;line-height:1.7;white-space:pre-wrap;color:var(--text-main);">${esc(c.bio || '')}</div>
        </div>
      `).join('')}
    </div>

    <div class="glass-box">
      <div style="font-weight:700;margin-bottom:6px;">💞 페어 요약 &amp; 관계성 노트</div>
      <div style="font-size:0.9rem;color:var(--text-sub);margin-bottom:10px;">${esc(p.summary)}</div>
      <div style="font-size:0.88rem;line-height:1.75;white-space:pre-wrap;">${esc(p.relationNotes)}</div>
    </div>
  `;
}

window.uploadCharAvatar = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.pair.chars[idx].avatar = await readFileAsDataURL(f);
  await saveState();
  renderAll();
  showToast('프로필 이미지가 변경되었습니다.');
};

window.openCharEditModal = (idx) => {
  const c = state.pair.chars[idx];
  openModal(`
    <div class="section-bar"><div class="section-title">캐릭터 수정 — ${esc(c.name)}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">이름</label><input class="input" id="ce_name" value="${esc(c.name)}" /></div>
        <div><label class="form-label">영문명 / 별칭</label><input class="input" id="ce_en" value="${esc(c.enName || '')}" /></div>
        <div><label class="form-label">나이</label><input class="input" id="ce_age" value="${esc(c.age || '')}" /></div>
        <div><label class="form-label">키 / 체격</label><input class="input" id="ce_height" value="${esc(c.height || '')}" /></div>
        <div><label class="form-label">생일</label><input class="input" id="ce_birth" value="${esc(c.birthday || '')}" /></div>
        <div><label class="form-label">테마 컬러</label><input class="input" type="color" id="ce_color" value="${esc(c.color || '#8f7df2')}" style="height:42px;padding:4px;" /></div>
      </div>
      <div><label class="form-label">키워드 (쉼표 구분)</label><input class="input" id="ce_kw" value="${esc(c.keywords || '')}" /></div>
      <div><label class="form-label">대표 대사</label><input class="input" id="ce_quote" value="${esc(c.quote || '')}" /></div>
      <div><label class="form-label">상세 프로필 / 메모</label><textarea class="textarea" id="ce_bio">${esc(c.bio || '')}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveCharEdit(${idx})">저장</button>
      </div>
    </div>
  `);
};

window.saveCharEdit = async (idx) => {
  const c = state.pair.chars[idx];
  c.name = document.getElementById('ce_name').value.trim() || c.name;
  c.enName = document.getElementById('ce_en').value.trim();
  c.age = document.getElementById('ce_age').value.trim();
  c.height = document.getElementById('ce_height').value.trim();
  c.birthday = document.getElementById('ce_birth').value.trim();
  c.color = document.getElementById('ce_color').value;
  c.keywords = document.getElementById('ce_kw').value.trim();
  c.quote = document.getElementById('ce_quote').value.trim();
  c.bio = document.getElementById('ce_bio').value;
  await saveState();
  closeModal();
  renderAll();
  showToast('캐릭터 프로필을 저장했습니다.');
};

window.openPairNoteModal = () => {
  const p = state.pair;
  openModal(`
    <div class="section-bar"><div class="section-title">페어 관계성 편집</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div><label class="form-label">페어명</label><input class="input" id="pn_name" value="${esc(p.pairName)}" /></div>
      <div><label class="form-label">한 줄 요약</label><input class="input" id="pn_sum" value="${esc(p.summary)}" /></div>
      <div><label class="form-label">관계성 노트</label><textarea class="textarea" id="pn_notes" style="min-height:160px;">${esc(p.relationNotes)}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="savePairNotes()">저장</button>
      </div>
    </div>
  `);
};

window.savePairNotes = async () => {
  state.pair.pairName = document.getElementById('pn_name').value.trim() || '페어';
  state.pair.summary = document.getElementById('pn_sum').value.trim();
  state.pair.relationNotes = document.getElementById('pn_notes').value;
  await saveState();
  closeModal();
  renderAll();
};
/* ==========================================================================
   캐릭터 프로필 & 페어 관계성 노트
   ========================================================================== */
function renderProfile(root) {
  const p = state.pair;
  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">🪪 캐릭터 프로필 · ${esc(p.pairName)}</div>
      <button class="btn btn-sm" onclick="openPairNoteModal()">페어 관계성 편집</button>
    </div>

    <div class="profile-grid">
      ${p.chars.map((c, i) => `
        <div class="char-card">
          <div class="char-banner-bar" style="background:${esc(c.color)}"></div>
          <div class="char-head">
            <label class="char-avatar" title="클릭해서 프로필 이미지 변경">
              ${c.avatar ? `<img src="${c.avatar}" alt="${esc(c.name)}" />` : esc(c.name.slice(0, 1))}
              <input type="file" accept="image/*" style="display:none" onchange="uploadCharAvatar(${i}, this)" />
            </label>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <h3 style="font-size:1.18rem;">${esc(c.name)}</h3>
                <button class="btn btn-sm" onclick="openCharEditModal(${i})">수정</button>
              </div>
              <div style="font-size:0.8rem;color:var(--text-sub);">${esc(c.enName || '')}</div>
              <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;">
                ${(c.keywords || '').split(',').filter(Boolean).map(k => `<span class="tag-chip">#${esc(k.trim())}</span>`).join('')}
              </div>
            </div>
          </div>

          <div class="char-meta-grid">
            <div class="char-meta-item"><span class="char-meta-label">나이</span>${esc(c.age || '-')}</div>
            <div class="char-meta-item"><span class="char-meta-label">키 / 체격</span>${esc(c.height || '-')}</div>
            <div class="char-meta-item"><span class="char-meta-label">생일</span>${esc(c.birthday || '-')}</div>
            <div class="char-meta-item"><span class="char-meta-label">테마 컬러</span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${esc(c.color)};margin-right:5px;"></span>${esc(c.color)}</div>
          </div>

          ${c.quote ? `<div class="char-quote" style="border-left-color:${esc(c.color)}">${esc(c.quote)}</div>` : ''}
          <div style="font-size:0.88rem;line-height:1.7;white-space:pre-wrap;color:var(--text-main);">${esc(c.bio || '')}</div>
        </div>
      `).join('')}
    </div>

    <div class="glass-box">
      <div style="font-weight:700;margin-bottom:6px;">💞 페어 요약 &amp; 관계성 노트</div>
      <div style="font-size:0.9rem;color:var(--text-sub);margin-bottom:10px;">${esc(p.summary)}</div>
      <div style="font-size:0.88rem;line-height:1.75;white-space:pre-wrap;">${esc(p.relationNotes)}</div>
    </div>
  `;
}

window.uploadCharAvatar = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.pair.chars[idx].avatar = await readFileAsDataURL(f);
  await saveState();
  renderAll();
  showToast('프로필 이미지가 변경되었습니다.');
};

window.openCharEditModal = (idx) => {
  const c = state.pair.chars[idx];
  openModal(`
    <div class="section-bar"><div class="section-title">캐릭터 수정 — ${esc(c.name)}</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">이름</label><input class="input" id="ce_name" value="${esc(c.name)}" /></div>
        <div><label class="form-label">영문명 / 별칭</label><input class="input" id="ce_en" value="${esc(c.enName || '')}" /></div>
        <div><label class="form-label">나이</label><input class="input" id="ce_age" value="${esc(c.age || '')}" /></div>
        <div><label class="form-label">키 / 체격</label><input class="input" id="ce_height" value="${esc(c.height || '')}" /></div>
        <div><label class="form-label">생일</label><input class="input" id="ce_birth" value="${esc(c.birthday || '')}" /></div>
        <div><label class="form-label">테마 컬러</label><input class="input" type="color" id="ce_color" value="${esc(c.color || '#8f7df2')}" style="height:42px;padding:4px;" /></div>
      </div>
      <div><label class="form-label">키워드 (쉼표 구분)</label><input class="input" id="ce_kw" value="${esc(c.keywords || '')}" /></div>
      <div><label class="form-label">대표 대사</label><input class="input" id="ce_quote" value="${esc(c.quote || '')}" /></div>
      <div><label class="form-label">상세 프로필 / 메모</label><textarea class="textarea" id="ce_bio">${esc(c.bio || '')}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveCharEdit(${idx})">저장</button>
      </div>
    </div>
  `);
};

window.saveCharEdit = async (idx) => {
  const c = state.pair.chars[idx];
  c.name = document.getElementById('ce_name').value.trim() || c.name;
  c.enName = document.getElementById('ce_en').value.trim();
  c.age = document.getElementById('ce_age').value.trim();
  c.height = document.getElementById('ce_height').value.trim();
  c.birthday = document.getElementById('ce_birth').value.trim();
  c.color = document.getElementById('ce_color').value;
  c.keywords = document.getElementById('ce_kw').value.trim();
  c.quote = document.getElementById('ce_quote').value.trim();
  c.bio = document.getElementById('ce_bio').value;
  await saveState();
  closeModal();
  renderAll();
  showToast('캐릭터 프로필을 저장했습니다.');
};

window.openPairNoteModal = () => {
  const p = state.pair;
  openModal(`
    <div class="section-bar"><div class="section-title">페어 관계성 편집</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div><label class="form-label">페어명</label><input class="input" id="pn_name" value="${esc(p.pairName)}" /></div>
      <div><label class="form-label">한 줄 요약</label><input class="input" id="pn_sum" value="${esc(p.summary)}" /></div>
      <div><label class="form-label">관계성 노트</label><textarea class="textarea" id="pn_notes" style="min-height:160px;">${esc(p.relationNotes)}</textarea></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="savePairNotes()">저장</button>
      </div>
    </div>
  `);
};

window.savePairNotes = async () => {
  state.pair.pairName = document.getElementById('pn_name').value.trim() || '페어';
  state.pair.summary = document.getElementById('pn_sum').value.trim();
  state.pair.relationNotes = document.getElementById('pn_notes').value;
  await saveState();
  closeModal();
  renderAll();
};