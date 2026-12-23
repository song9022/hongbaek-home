/* ==========================================================================
   설정 & 백업 (오너 계정, 파비콘, 대문 HTML 편집, 클리커, 커서, 폴더메뉴, JSON 복원)
   ========================================================================== */
function renderSettings(root) {
  const s = state.site;
  const t = state.theme;
  const cl = state.clicker;
  const folders = state.menuFolders || [];

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">⚙️ 설정 &amp; 데이터 백업</div>
      <div class="btn-row">
        <button class="btn btn-sm" onclick="openFrontpageEditor()">&lt;/&gt; 대문 HTML 편집</button>
        <button class="btn btn-sm" onclick="renderLoginOverlay(true)">🔄 오너 계정 전환</button>
      </div>
    </div>

    <div class="form-stack">
      <!-- 1. 사이트 · 파비콘 · 커서 · 테마 · 별가루 -->
      <div class="glass-box">
        <strong style="display:block;margin-bottom:12px;">✨ 테마 · 파비콘 · 커서 · 별가루</strong>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
          <div><label class="form-label">홈페이지 제목</label><input class="input" id="st_title" value="${esc(s.title)}" /></div>
          <div><label class="form-label">부제목</label><input class="input" id="st_sub" value="${esc(s.subtitle)}" /></div>
          <div>
            <label class="form-label">컬러 테마</label>
            <select class="select" id="st_theme">
              <option value="pastel-space" ${t.name==='pastel-space'?'selected':''}>파스텔 우주</option>
              <option value="peach" ${t.name==='peach'?'selected':''}>피치 클라우드</option>
              <option value="mint" ${t.name==='mint'?'selected':''}>민트 드림</option>
              <option value="night" ${t.name==='night'?'selected':''}>미드나잇 문</option>
            </select>
          </div>
          <div>
            <label class="form-label">폰트</label>
            <select class="select" id="st_font">
              <option value="chosun" ${t.font==='chosun'?'selected':''}>고운바탕 (감성 명조)</option>
              <option value="dodum" ${t.font==='dodum'?'selected':''}>고운돋움 (부드러운 손글씨)</option>
              <option value="noto" ${t.font==='noto'?'selected':''}>노토산스 (깔끔한 고딕)</option>
            </select>
          </div>
          <div>
            <label class="form-label">마우스 커서 생김새</label>
            <select class="select" id="st_cursor">
              <option value="default" ${t.cursorType==='default'?'selected':''}>기본 커서</option>
              <option value="star" ${t.cursorType==='star'?'selected':''}>별빛 커서 (✦)</option>
              <option value="heart" ${t.cursorType==='heart'?'selected':''}>하트 커서 (🩷)</option>
              <option value="sparkle" ${t.cursorType==='sparkle'?'selected':''}>마법봉 커서 (🪄)</option>
              <option value="custom" ${t.cursorType==='custom'?'selected':''}>커스텀 이미지 커서</option>
            </select>
          </div>
          <div>
            <label class="form-label">커스텀 커서 이미지</label>
            <input class="input" type="file" accept="image/*" style="padding:7px;" onchange="uploadCursorImg(this)" />
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-top:14px;padding-top:12px;">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;font-size:0.9rem;">
            <input type="checkbox" id="st_stardust" ${t.stardust ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent);" />
            ✨ 별가루 배경 효과 ON / OFF
          </label>

          <div class="btn-row">
            <label class="btn btn-sm" style="cursor:pointer;">
              🌟 파비콘 이미지 설정
              <input type="file" accept="image/*" style="display:none" onchange="uploadFaviconImg(this)" />
            </label>
            <label class="btn btn-sm" style="cursor:pointer;">
              🪪 메뉴 로고 이미지
              <input type="file" accept="image/*" style="display:none" onchange="uploadSiteLogoImg(this)" />
            </label>
            ${s.logoImage ? `<button class="btn btn-sm btn-danger" onclick="clearSiteLogoImg()">로고 초기화</button>` : ''}
            ${s.favicon ? `<button class="btn btn-sm btn-danger" onclick="clearFaviconImg()">파비콘 초기화</button>` : ''}
            <label class="btn btn-sm" style="cursor:pointer;">
              🖼️ 배경 이미지
              <input type="file" accept="image/*" style="display:none" onchange="uploadSiteBg(this)" />
            </label>
            ${t.bgImage ? `<button class="btn btn-sm btn-danger" onclick="clearSiteBg()">배경 제거</button>` : ''}
            <button class="btn btn-primary btn-sm" onclick="saveSiteSettings()">설정 적용</button>
          </div>
        </div>
      </div>

      <!-- 2. 2인 오너 계정 관리 -->
      <div class="glass-box">
        <div class="section-bar" style="margin-bottom:10px;">
          <strong>👥 2인 오너 계정 설정</strong>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-family:var(--font-ui);font-size:0.82rem;font-weight:600;">
            <input type="checkbox" id="st_req_login" ${state.auth.requireLogin ? 'checked' : ''} onchange="toggleRequireLogin(this.checked)" />
            접속 시 오너 선택 화면 띄우기
          </label>
        </div>

        <div class="profile-grid" style="margin-bottom:0;">
          ${state.auth.owners.map((o, idx) => {
            const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[idx];
            return `
              <div style="background:var(--card-bg-strong);border-radius:16px;padding:14px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
                  <div style="display:flex;align-items:center;gap:10px;">
                    <div class="owner-mini-avatar" style="width:40px;height:40px;border:2px solid ${esc(ch.color)}">
                      ${ch.avatar ? `<img src="${ch.avatar}" alt="" />` : esc(ch.name.slice(0, 1))}
                    </div>
                    <div>
                      <div style="font-weight:700;font-size:0.95rem;">${esc(ch.name)}</div>
                      <div style="font-family:var(--font-ui);font-size:0.78rem;color:var(--text-sub);">오너: ${esc(o.ownerName)}</div>
                    </div>
                  </div>
                  <button class="btn btn-sm" onclick="openOwnerEditModal(${idx})">오너 수정</button>
                </div>
                <div style="font-size:0.8rem;color:var(--text-muted);margin-top:2px;">상태: ${esc(o.statusMsg || '-')}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

<!-- 3. 홈 화면 다중 클리커 꾸미기 -->
      <div class="glass-box">
        <div class="section-bar" style="margin-bottom:10px;">
          <strong>📸 홈 화면 클리커 목록 (${(state.clickers || []).length}개)</strong>
          <button class="btn btn-primary btn-sm" onclick="addNewClickerItem()">+ 클리커 추가</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          ${(state.clickers || []).map((cl, idx) => `
            <div style="background:var(--card-bg-strong);border-radius:16px;padding:14px;">
              <div class="section-bar" style="margin-bottom:8px;">
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-family:var(--font-ui);font-size:0.84rem;font-weight:700;">
                  <input type="checkbox" ${cl.enabled !== false ? 'checked' : ''} onchange="toggleClickerItemEnabled(${idx}, this.checked)" />
                  ${esc(cl.title || `클리커 ${idx + 1}`)} (누적 ${cl.count || 0}회)
                </label>
                <div class="btn-row" style="gap:5px;">
                  <button class="btn btn-sm" onclick="resetClickerItemPos(${idx})">위치 초기화</button>
                  <button class="btn btn-sm" onclick="resetClickerItemCount(${idx})">0 초기화</button>
                  ${state.clickers.length > 1 ? `<button class="btn btn-sm btn-danger" onclick="deleteClickerItem(${idx})">삭제</button>` : ''}
                </div>
              </div>

              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;">
                <div>
                  <label class="form-label">제목</label>
                  <input class="input" id="cl_title_${idx}" value="${esc(cl.title || '')}" />
                </div>
                <div>
                  <label class="form-label">크기 (px)</label>
                  <input class="input" type="number" min="56" max="240" id="cl_size_${idx}" value="${cl.size || 104}" />
                </div>
                <div>
                  <label class="form-label">소리</label>
                  <select class="select" id="cl_sound_${idx}">
                    <option value="mechanical" ${cl.soundType==='mechanical'?'selected':''}>찰칵! 스위치</option>
                    <option value="camera" ${cl.soundType==='camera'?'selected':''}>셔터 찰칵</option>
                    <option value="bubble" ${cl.soundType==='bubble'?'selected':''}>뽀글 버블</option>
                    <option value="custom" ${cl.soundType==='custom'?'selected':''}>커스텀 파일</option>
                  </select>
                </div>
                <div>
                  <label class="form-label">클리커 이미지</label>
                  <input class="input" type="file" accept="image/*" style="padding:7px;" onchange="uploadClickerItemImg(${idx}, this)" />
                </div>
                <div>
                  <label class="form-label">커스텀 소리</label>
                  <input class="input" type="file" accept="audio/*" style="padding:7px;" onchange="uploadClickerItemSound(${idx}, this)" />
                </div>
              </div>

              <div class="btn-row" style="margin-top:10px;justify-content:flex-end;">
                <button class="btn btn-sm" onclick="playClickerSoundFor(state.clickers[${idx}])">🔊 소리 듣기</button>
                <button class="btn btn-primary btn-sm" onclick="saveClickerItem(${idx})">이 클리커 저장</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 4. 왼쪽 폴더 메뉴 자유 편집 & 아이콘 지정 -->
      <div class="glass-box">
        <div class="section-bar" style="margin-bottom:8px;">
          <strong>📁 왼쪽 메뉴 폴더 자유 편집 &amp; 아이콘 지정</strong>
          <button class="btn btn-primary btn-sm" onclick="addMenuFolder()">+ 새 폴더 추가</button>
        </div>
        <p style="font-size:0.82rem;color:var(--text-sub);margin-bottom:12px;">
          폴더를 새로 만들거나 삭제하고, 아래에서 각 메뉴가 어느 폴더에 들어갈지 자유롭게 바꿀 수 있습니다. (상단 로고가 홈 버튼 역할을 하며, 설정은 단독 아이콘으로 표시됩니다.)
        </p>

        <!-- 폴더 목록 (추가 / 이름·이모지 수정 / 아이콘 업로드 / 삭제) -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin-bottom:16px;">
          ${folders.map((f, idx) => `
            <div class="icon-manage-row" style="align-items:flex-start;">
              <div class="icon-preview-box">
                ${f.iconImage ? `<img src="${f.iconImage}" alt="" />` : esc(f.emoji || '📁')}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;gap:5px;margin-bottom:5px;">
                  <input class="input" style="width:46px;padding:4px;text-align:center;font-size:0.85rem;" value="${esc(f.emoji || '📁')}" onchange="editMenuFolderEmoji(${idx}, this.value)" title="폴더 이모지" />
                  <input class="input" style="padding:4px 8px;font-size:0.82rem;" value="${esc(f.name)}" onchange="renameMenuFolder(${idx}, this.value)" placeholder="폴더 이름" />
                </div>
                <div class="btn-row" style="gap:4px;">
                  <label class="btn btn-sm" style="cursor:pointer;">
                    이미지
                    <input type="file" accept="image/*" style="display:none" onchange="setFolderIconImg('${f.id}', this)" />
                  </label>
                  ${f.iconImage ? `<button class="btn btn-sm" onclick="resetFolderIcon('${f.id}')">초기화</button>` : ''}
                  ${folders.length > 1 ? `<button class="btn btn-sm btn-danger" onclick="deleteMenuFolder(${idx})">폴더 삭제</button>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- 각 메뉴별 소속 폴더 지정 + 메뉴 아이콘 변경 -->
        <div class="icon-manage-grid">
          ${state.menus.filter(m => m.id !== 'home').map(m => {
            const ownerFolder = folders.find(f => (f.items || []).includes(m.id));
            return `
              <div class="icon-manage-row">
                <div class="icon-preview-box">
                  ${m.iconImage ? `<img src="${m.iconImage}" alt="" />` : esc(m.emoji)}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-family:var(--font-ui);font-size:0.82rem;font-weight:700;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)}</div>
                  ${m.id !== 'settings' ? `
                    <select class="select" style="padding:4px 7px;font-size:0.75rem;margin-bottom:5px;" onchange="assignMenuToFolder('${m.id}', this.value)">
                      <option value="">(숨김 / 미배치)</option>
                      ${folders.map(f => `<option value="${f.id}" ${ownerFolder?.id === f.id ? 'selected' : ''}>📁 ${esc(f.name)}</option>`).join('')}
                    </select>
                  ` : `<div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:5px;">단독 아이콘 고정</div>`}
                  <div class="btn-row" style="gap:4px;">
                    <label class="btn btn-sm" style="cursor:pointer;">
                      아이콘
                      <input type="file" accept="image/*" style="display:none" onchange="setMenuIconImg('${m.id}', this)" />
                    </label>
                    ${m.iconImage ? `<button class="btn btn-sm btn-danger" onclick="resetMenuIcon('${m.id}')">초기화</button>` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

        <div class="icon-manage-grid">
          ${state.menus.map(m => `
            <div class="icon-manage-row">
              <div class="icon-preview-box">
                ${m.iconImage ? `<img src="${m.iconImage}" alt="" />` : esc(m.emoji)}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-family:var(--font-ui);font-size:0.82rem;font-weight:600;margin-bottom:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)}</div>
                <div class="btn-row" style="gap:5px;">
                  <label class="btn btn-sm" style="cursor:pointer;">
                    이미지
                    <input type="file" accept="image/*" style="display:none" onchange="setMenuIconImg('${m.id}', this)" />
                  </label>
                  ${m.iconImage ? `<button class="btn btn-sm btn-danger" onclick="resetMenuIcon('${m.id}')">초기화</button>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 5. JSON 백업 / 기존 백업 파일 복원 -->
      <div class="glass-box">
        <strong style="display:block;margin-bottom:6px;">💾 전체 데이터 백업 &amp; 불러오기</strong>
        <p style="font-size:0.83rem;color:var(--text-sub);margin-bottom:12px;">
          현재 페어홈 데이터를 JSON으로 내려받거나, 기존 <code>pastel-home-backup-2026-12-15.json</code> 파일을 불러올 수 있습니다.
        </p>
        <div class="btn-row">
          <button class="btn btn-primary" onclick="exportBackupJson()">⬇️ 전체 백업 JSON 다운로드</button>
          <label class="btn" style="cursor:pointer;">
            ⬆️ 백업 JSON 불러오기 (기존 파일 호환)
            <input type="file" accept=".json,application/json" style="display:none" onchange="importBackupJson(this)" />
          </label>
          ${findSampleItems().length ? `<button class="btn" onclick="openSampleCleaner()">🧹 예시 데이터 지우기</button>` : ''}
          <button class="btn btn-danger" onclick="resetAllData()">데이터 초기화</button>
        </div>
      </div>
    </div>
  `;
}

window.renameMenuFolder = async (idx, val) => {
  const f = state.menuFolders?.[idx];
  if (!f) return;
  f.name = (val || '').trim() || f.name;
  await saveState();
  renderSidebar();
};

window.addMenuFolder = async () => {
  const name = prompt('새 폴더 이름을 입력하세요:', '새 폴더');
  if (!name?.trim()) return;
  state.menuFolders.push({
    id: uid('fld'),
    name: name.trim(),
    emoji: '📁',
    iconImage: '',
    items: []
  });
  await saveState();
  renderAll();
  showToast('새 폴더가 추가되었습니다. 아래 메뉴에서 소속 폴더를 선택해 주세요.');
};

window.editMenuFolderEmoji = async (idx, val) => {
  const f = state.menuFolders?.[idx];
  if (!f) return;
  f.emoji = (val || '').trim() || '📁';
  await saveState();
  renderSidebar();
};

window.deleteMenuFolder = async (idx) => {
  const target = state.menuFolders?.[idx];
  if (!target) return;
  if (!confirm(`'${target.name}' 폴더를 삭제할까요? 안의 메뉴는 첫 번째 폴더로 이동됩니다.`)) return;
  const moved = [...(target.items || [])];
  state.menuFolders.splice(idx, 1);
  if (state.menuFolders[0]) {
    state.menuFolders[0].items.push(...moved);
  }
  await saveState();
  renderAll();
};

window.assignMenuToFolder = async (menuId, targetFolderId) => {
  for (const f of state.menuFolders) {
    f.items = (f.items || []).filter(id => id !== menuId);
  }
  if (targetFolderId) {
    const dest = state.menuFolders.find(f => f.id === targetFolderId);
    if (dest) dest.items.push(menuId);
  }
  await saveState();
  renderSidebar();
  showToast('메뉴 폴더 배치가 변경되었습니다.');
};

window.setFolderIconImg = async (folderId, input) => {
  const f = input.files?.[0];
  if (!f) return;
  const fld = (state.menuFolders || []).find(x => x.id === folderId);
  if (fld) {
    fld.iconImage = await readFileAsDataURL(f);
    await saveState();
    renderAll();
  }
};

window.resetFolderIcon = async (folderId) => {
  const fld = (state.menuFolders || []).find(x => x.id === folderId);
  if (fld) {
    fld.iconImage = '';
    await saveState();
    renderAll();
  }
};

window.resetClickerPos = async () => {
  state.clicker.x = 12;
  state.clicker.y = 72;
  await saveState();
  renderAll();
  showToast('클리커 위치가 초기화되었습니다.');
};

window.saveSiteSettings = async () => {
  state.site.title = (document.getElementById('st_title')?.value || '').trim() || '나의 파스텔 우주';
  state.site.subtitle = (document.getElementById('st_sub')?.value || '').trim();
  state.theme.name = document.getElementById('st_theme')?.value || 'pastel-space';
  state.theme.font = document.getElementById('st_font')?.value || 'chosun';
  state.theme.cursorType = document.getElementById('st_cursor')?.value || 'default';
  state.theme.stardust = !!document.getElementById('st_stardust')?.checked;
  await saveState();
  renderAll();
  showToast('설정이 적용되었습니다.');
};

window.uploadFaviconImg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.site.favicon = await readFileAsDataURL(f);
  await saveState();
  renderAll();
  showToast('파비콘이 변경되었습니다.');
};

window.clearFaviconImg = async () => {
  state.site.favicon = '';
  await saveState();
  renderAll();
  showToast('파비콘이 초기화되었습니다.');
};

window.uploadCursorImg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.theme.cursorImage = await readFileAsDataURL(f);
  state.theme.cursorType = 'custom';
  await saveState();
  renderAll();
  showToast('커스텀 커서 이미지가 적용되었습니다.');
};

window.uploadSiteBg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.theme.bgImage = await readFileAsDataURL(f);
  await saveState();
  renderAll();
};

window.clearSiteBg = async () => {
  state.theme.bgImage = '';
  await saveState();
  renderAll();
};

window.toggleRequireLogin = async (checked) => {
  state.auth.requireLogin = checked;
  await saveState();
};

window.openOwnerEditModal = (idx) => {
  const o = state.auth.owners[idx];
  const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[idx];

  openModal(`
    <div class="section-bar">
      <div class="section-title">오너 계정 수정 (${esc(ch.name)})</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">캐릭터 이름</label><input class="input" id="oe_char_name" value="${esc(ch.name)}" /></div>
        <div><label class="form-label">오너 이름</label><input class="input" id="oe_owner_name" value="${esc(o.ownerName)}" /></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">입장 PIN (선택 · 비워두면 바로 입장)</label><input class="input" id="oe_pin" value="${esc(o.pin || '')}" placeholder="예: 1234" /></div>
      </div>
      <div><label class="form-label">상태 메시지</label><input class="input" id="oe_status" value="${esc(o.statusMsg || '')}" /></div>
      <div>
        <label class="form-label">캐릭터 프로필 사진 변경</label>
        <input class="input" type="file" accept="image/*" style="padding:7px;" onchange="uploadCharAvatarFromOwner(${idx}, this)" />
      </div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveOwnerEdit(${idx})">저장</button>
      </div>
    </div>
  `);
};

window.uploadCharAvatarFromOwner = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  const o = state.auth.owners[idx];
  const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[idx];
  ch.avatar = await readFileAsDataURL(f);
  await saveState();
  showToast('캐릭터 프로필 사진이 반영되었습니다.');
};

window.saveOwnerEdit = async (idx) => {
  const o = state.auth.owners[idx];
  const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[idx];
  ch.name = (document.getElementById('oe_char_name')?.value || '').trim() || ch.name;
  o.ownerName = (document.getElementById('oe_owner_name')?.value || '').trim() || o.ownerName;
  o.pin = (document.getElementById('oe_pin')?.value || '').trim();
  o.statusMsg = (document.getElementById('oe_status')?.value || '').trim();
  await saveState();
  closeModal();
  renderAll();
  showToast('오너 계정이 저장되었습니다.');
};

window.uploadSiteLogoImg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.site.logoImage = await readFileAsDataURL(f);
  await saveState();
  renderAll();
  showToast('메뉴 로고 이미지가 변경되었습니다.');
};

window.clearSiteLogoImg = async () => {
  state.site.logoImage = '';
  await saveState();
  renderAll();
  showToast('메뉴 로고 이미지가 초기화되었습니다.');
};

window.addNewClickerItem = async () => {
  const n = (state.clickers?.length || 0) + 1;
  state.clickers.push({
    id: uid('clk'),
    enabled: true,
    title: `클리커 ${n}`,
    emoji: '✨',
    image: '',
    pressedImage: '',
    soundType: 'mechanical',
    customSound: '',
    popTexts: ['찰칵!', '♥', '✦', '+1'],
    count: 0,
    ownerCounts: { owner_a: 0, owner_b: 0 },
    x: Math.min(75, 14 + n * 12),
    y: Math.min(78, 55 + (n % 2) * 14),
    size: 104,
    locked: false
  });
  await saveState();
  renderAll();
  showToast('새 클리커가 추가되었습니다.');
};

window.toggleClickerItemEnabled = async (idx, checked) => {
  state.clickers[idx].enabled = checked;
  await saveState();
};

window.resetClickerItemPos = async (idx) => {
  state.clickers[idx].x = 10 + idx * 14;
  state.clickers[idx].y = 72;
  await saveState();
  renderAll();
};

window.resetClickerItemCount = async (idx) => {
  state.clickers[idx].count = 0;
  state.clickers[idx].ownerCounts = { owner_a: 0, owner_b: 0 };
  await saveState();
  renderAll();
};

window.deleteClickerItem = async (idx) => {
  state.clickers.splice(idx, 1);
  await saveState();
  renderAll();
};

window.uploadClickerItemImg = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.clickers[idx].image = await readFileAsDataURL(f);
  await saveState();
  renderAll();
  showToast('클리커 이미지가 등록되었습니다.');
};

window.uploadClickerItemSound = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.clickers[idx].customSound = await readFileAsDataURL(f);
  state.clickers[idx].soundType = 'custom';
  await saveState();
  renderAll();
  showToast('커스텀 소리가 등록되었습니다.');
};

window.saveClickerItem = async (idx) => {
  const cl = state.clickers[idx];
  cl.title = (document.getElementById(`cl_title_${idx}`)?.value || '').trim() || `클리커 ${idx + 1}`;
  cl.size = Math.max(56, Math.min(240, Number(document.getElementById(`cl_size_${idx}`)?.value) || 104));
  cl.soundType = document.getElementById(`cl_sound_${idx}`)?.value || 'mechanical';
  await saveState();
  renderAll();
  showToast('클리커 설정이 저장되었습니다.');
};

window.setMenuIconImg = async (menuId, input) => {
  const f = input.files?.[0];
  if (!f) return;
  const m = state.menus.find(x => x.id === menuId);
  if (m) {
    m.iconImage = await readFileAsDataURL(f);
    await saveState();
    renderAll();
    showToast(`'${m.name}' 아이콘이 변경되었습니다.`);
  }
};

window.resetMenuIcon = async (menuId) => {
  const m = state.menus.find(x => x.id === menuId);
  if (m) {
    m.iconImage = '';
    await saveState();
    renderAll();
  }
};

window.exportBackupJson = () => {
  if (PairSync.hasMissingBlobs()) return showToast('이미지를 아직 불러오는 중입니다. 잠시 후 다시 눌러 주세요.');
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pairhome-backup-${nowStr().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('백업 JSON 파일이 다운로드되었습니다.');
};

window.importBackupJson = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  try {
    const raw = JSON.parse(await readFileAsText(f));
    if (!confirm('불러온 내용이 두 사람 모두의 페어홈에 바로 적용됩니다. 계속할까요?')) {
      input.value = '';
      return;
    }
    if (raw.schema === 'pairhome-v3' || raw.schema === 'pairhome-v2') {
      state = hydrateState(raw);
    } else if (raw.version === 1) {
      if (raw.site) state.site = { ...state.site, ...raw.site };
      if (raw.theme) state.theme = { ...state.theme, ...raw.theme };
      if (raw.frontpageHtml) state.frontpageHtml = raw.frontpageHtml;
      if (Array.isArray(raw.menus)) {
        const map = { home: 'home', memo: 'ssul', works: 'gallery', characters: 'profile', trpg: 'rp' };
        raw.menus.forEach(oldM => {
          const target = state.menus.find(m => m.id === map[oldM.id]);
          if (target && oldM.iconImage) target.iconImage = oldM.iconImage;
        });
      }
      if (Array.isArray(raw.trpgLogs)) {
        const existingIds = new Set(state.rpLogs.map(x => x.id));
        raw.trpgLogs.forEach(log => {
          if (!existingIds.has(log.id)) state.rpLogs.unshift(log);
        });
      }
      if (Array.isArray(raw.gallery)) {
        const existingIds = new Set(state.gallery.map(x => x.id));
        raw.gallery.forEach(g => {
          if (!existingIds.has(g.id)) state.gallery.unshift(g);
        });
      }
      if (Array.isArray(raw.memos)) {
        const existingIds = new Set(state.ssuls.map(x => x.id));
        raw.memos.forEach(m => {
          if (!existingIds.has(m.id)) {
            state.ssuls.unshift({
              id: m.id,
              content: m.content || '',
              images: m.images || [],
              pinned: !!m.pinned,
              likes: m.likes || 0,
              liked: !!m.liked,
              createdAt: (m.createdAt || '').slice(0, 16).replace('T', ' ')
            });
          }
        });
      }
    } else {
      throw new Error('지원하지 않는 JSON 형식입니다.');
    }
    await saveState();
    renderAll();
    showToast('백업 데이터를 성공적으로 불러왔습니다!');
  } catch (err) {
    alert('JSON 불러오기 실패: ' + err.message);
  }
  input.value = '';
};

window.resetAllData = async () => {
  if (!confirm('두 사람 모두의 데이터를 초기 상태로 되돌릴까요? (먼저 백업 JSON 다운로드를 권장합니다)')) return;
  state = createDefaultState();
  currentRoomId = state.chatRooms[0].id;
  currentCocRoomId = state.coc.rooms[0].id;
  await saveState();
  renderAll();
  showToast('초기화되었습니다.');
};
/* ==========================================================================
   설정 & 백업 (오너 계정, 파비콘, 대문 HTML 편집, 클리커, 커서, 폴더메뉴, JSON 복원)
   ========================================================================== */
function renderSettings(root) {
  const s = state.site;
  const t = state.theme;
  const cl = state.clicker;
  const folders = state.menuFolders || [];

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">⚙️ 설정 &amp; 데이터 백업</div>
      <div class="btn-row">
        <button class="btn btn-sm" onclick="openFrontpageEditor()">&lt;/&gt; 대문 HTML 편집</button>
        <button class="btn btn-sm" onclick="renderLoginOverlay(true)">🔄 오너 계정 전환</button>
      </div>
    </div>

    <div class="form-stack">
      <!-- 1. 사이트 · 파비콘 · 커서 · 테마 · 별가루 -->
      <div class="glass-box">
        <strong style="display:block;margin-bottom:12px;">✨ 테마 · 파비콘 · 커서 · 별가루</strong>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
          <div><label class="form-label">홈페이지 제목</label><input class="input" id="st_title" value="${esc(s.title)}" /></div>
          <div><label class="form-label">부제목</label><input class="input" id="st_sub" value="${esc(s.subtitle)}" /></div>
          <div>
            <label class="form-label">컬러 테마</label>
            <select class="select" id="st_theme">
              <option value="pastel-space" ${t.name==='pastel-space'?'selected':''}>파스텔 우주</option>
              <option value="peach" ${t.name==='peach'?'selected':''}>피치 클라우드</option>
              <option value="mint" ${t.name==='mint'?'selected':''}>민트 드림</option>
              <option value="night" ${t.name==='night'?'selected':''}>미드나잇 문</option>
            </select>
          </div>
          <div>
            <label class="form-label">폰트</label>
            <select class="select" id="st_font">
              <option value="chosun" ${t.font==='chosun'?'selected':''}>고운바탕 (감성 명조)</option>
              <option value="dodum" ${t.font==='dodum'?'selected':''}>고운돋움 (부드러운 손글씨)</option>
              <option value="noto" ${t.font==='noto'?'selected':''}>노토산스 (깔끔한 고딕)</option>
            </select>
          </div>
          <div>
            <label class="form-label">마우스 커서 생김새</label>
            <select class="select" id="st_cursor">
              <option value="default" ${t.cursorType==='default'?'selected':''}>기본 커서</option>
              <option value="star" ${t.cursorType==='star'?'selected':''}>별빛 커서 (✦)</option>
              <option value="heart" ${t.cursorType==='heart'?'selected':''}>하트 커서 (🩷)</option>
              <option value="sparkle" ${t.cursorType==='sparkle'?'selected':''}>마법봉 커서 (🪄)</option>
              <option value="custom" ${t.cursorType==='custom'?'selected':''}>커스텀 이미지 커서</option>
            </select>
          </div>
          <div>
            <label class="form-label">커스텀 커서 이미지</label>
            <input class="input" type="file" accept="image/*" style="padding:7px;" onchange="uploadCursorImg(this)" />
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-top:14px;padding-top:12px;">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;font-size:0.9rem;">
            <input type="checkbox" id="st_stardust" ${t.stardust ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent);" />
            ✨ 별가루 배경 효과 ON / OFF
          </label>

          <div class="btn-row">
            <label class="btn btn-sm" style="cursor:pointer;">
              🌟 파비콘 이미지 설정
              <input type="file" accept="image/*" style="display:none" onchange="uploadFaviconImg(this)" />
            </label>
            <label class="btn btn-sm" style="cursor:pointer;">
              🪪 메뉴 로고 이미지
              <input type="file" accept="image/*" style="display:none" onchange="uploadSiteLogoImg(this)" />
            </label>
            ${s.logoImage ? `<button class="btn btn-sm btn-danger" onclick="clearSiteLogoImg()">로고 초기화</button>` : ''}
            ${s.favicon ? `<button class="btn btn-sm btn-danger" onclick="clearFaviconImg()">파비콘 초기화</button>` : ''}
            <label class="btn btn-sm" style="cursor:pointer;">
              🖼️ 배경 이미지
              <input type="file" accept="image/*" style="display:none" onchange="uploadSiteBg(this)" />
            </label>
            ${t.bgImage ? `<button class="btn btn-sm btn-danger" onclick="clearSiteBg()">배경 제거</button>` : ''}
            <button class="btn btn-primary btn-sm" onclick="saveSiteSettings()">설정 적용</button>
          </div>
        </div>
      </div>

      <!-- 2. 2인 오너 계정 관리 -->
      <div class="glass-box">
        <div class="section-bar" style="margin-bottom:10px;">
          <strong>👥 2인 오너 계정 설정</strong>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-family:var(--font-ui);font-size:0.82rem;font-weight:600;">
            <input type="checkbox" id="st_req_login" ${state.auth.requireLogin ? 'checked' : ''} onchange="toggleRequireLogin(this.checked)" />
            접속 시 오너 선택 화면 띄우기
          </label>
        </div>

        <div class="profile-grid" style="margin-bottom:0;">
          ${state.auth.owners.map((o, idx) => {
            const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[idx];
            return `
              <div style="background:var(--card-bg-strong);border-radius:16px;padding:14px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
                  <div style="display:flex;align-items:center;gap:10px;">
                    <div class="owner-mini-avatar" style="width:40px;height:40px;border:2px solid ${esc(ch.color)}">
                      ${ch.avatar ? `<img src="${ch.avatar}" alt="" />` : esc(ch.name.slice(0, 1))}
                    </div>
                    <div>
                      <div style="font-weight:700;font-size:0.95rem;">${esc(ch.name)}</div>
                      <div style="font-family:var(--font-ui);font-size:0.78rem;color:var(--text-sub);">오너: ${esc(o.ownerName)}</div>
                    </div>
                  </div>
                  <button class="btn btn-sm" onclick="openOwnerEditModal(${idx})">오너 수정</button>
                </div>
                <div style="font-size:0.8rem;color:var(--text-muted);margin-top:2px;">상태: ${esc(o.statusMsg || '-')}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

<!-- 3. 홈 화면 다중 클리커 꾸미기 -->
      <div class="glass-box">
        <div class="section-bar" style="margin-bottom:10px;">
          <strong>📸 홈 화면 클리커 목록 (${(state.clickers || []).length}개)</strong>
          <button class="btn btn-primary btn-sm" onclick="addNewClickerItem()">+ 클리커 추가</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          ${(state.clickers || []).map((cl, idx) => `
            <div style="background:var(--card-bg-strong);border-radius:16px;padding:14px;">
              <div class="section-bar" style="margin-bottom:8px;">
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-family:var(--font-ui);font-size:0.84rem;font-weight:700;">
                  <input type="checkbox" ${cl.enabled !== false ? 'checked' : ''} onchange="toggleClickerItemEnabled(${idx}, this.checked)" />
                  ${esc(cl.title || `클리커 ${idx + 1}`)} (누적 ${cl.count || 0}회)
                </label>
                <div class="btn-row" style="gap:5px;">
                  <button class="btn btn-sm" onclick="resetClickerItemPos(${idx})">위치 초기화</button>
                  <button class="btn btn-sm" onclick="resetClickerItemCount(${idx})">0 초기화</button>
                  ${state.clickers.length > 1 ? `<button class="btn btn-sm btn-danger" onclick="deleteClickerItem(${idx})">삭제</button>` : ''}
                </div>
              </div>

              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;">
                <div>
                  <label class="form-label">제목</label>
                  <input class="input" id="cl_title_${idx}" value="${esc(cl.title || '')}" />
                </div>
                <div>
                  <label class="form-label">크기 (px)</label>
                  <input class="input" type="number" min="56" max="240" id="cl_size_${idx}" value="${cl.size || 104}" />
                </div>
                <div>
                  <label class="form-label">소리</label>
                  <select class="select" id="cl_sound_${idx}">
                    <option value="mechanical" ${cl.soundType==='mechanical'?'selected':''}>찰칵! 스위치</option>
                    <option value="camera" ${cl.soundType==='camera'?'selected':''}>셔터 찰칵</option>
                    <option value="bubble" ${cl.soundType==='bubble'?'selected':''}>뽀글 버블</option>
                    <option value="custom" ${cl.soundType==='custom'?'selected':''}>커스텀 파일</option>
                  </select>
                </div>
                <div>
                  <label class="form-label">클리커 이미지</label>
                  <input class="input" type="file" accept="image/*" style="padding:7px;" onchange="uploadClickerItemImg(${idx}, this)" />
                </div>
                <div>
                  <label class="form-label">커스텀 소리</label>
                  <input class="input" type="file" accept="audio/*" style="padding:7px;" onchange="uploadClickerItemSound(${idx}, this)" />
                </div>
              </div>

              <div class="btn-row" style="margin-top:10px;justify-content:flex-end;">
                <button class="btn btn-sm" onclick="playClickerSoundFor(state.clickers[${idx}])">🔊 소리 듣기</button>
                <button class="btn btn-primary btn-sm" onclick="saveClickerItem(${idx})">이 클리커 저장</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 4. 왼쪽 폴더 메뉴 자유 편집 & 아이콘 지정 -->
      <div class="glass-box">
        <div class="section-bar" style="margin-bottom:8px;">
          <strong>📁 왼쪽 메뉴 폴더 자유 편집 &amp; 아이콘 지정</strong>
          <button class="btn btn-primary btn-sm" onclick="addMenuFolder()">+ 새 폴더 추가</button>
        </div>
        <p style="font-size:0.82rem;color:var(--text-sub);margin-bottom:12px;">
          폴더를 새로 만들거나 삭제하고, 아래에서 각 메뉴가 어느 폴더에 들어갈지 자유롭게 바꿀 수 있습니다. (상단 로고가 홈 버튼 역할을 하며, 설정은 단독 아이콘으로 표시됩니다.)
        </p>

        <!-- 폴더 목록 (추가 / 이름·이모지 수정 / 아이콘 업로드 / 삭제) -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin-bottom:16px;">
          ${folders.map((f, idx) => `
            <div class="icon-manage-row" style="align-items:flex-start;">
              <div class="icon-preview-box">
                ${f.iconImage ? `<img src="${f.iconImage}" alt="" />` : esc(f.emoji || '📁')}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;gap:5px;margin-bottom:5px;">
                  <input class="input" style="width:46px;padding:4px;text-align:center;font-size:0.85rem;" value="${esc(f.emoji || '📁')}" onchange="editMenuFolderEmoji(${idx}, this.value)" title="폴더 이모지" />
                  <input class="input" style="padding:4px 8px;font-size:0.82rem;" value="${esc(f.name)}" onchange="renameMenuFolder(${idx}, this.value)" placeholder="폴더 이름" />
                </div>
                <div class="btn-row" style="gap:4px;">
                  <label class="btn btn-sm" style="cursor:pointer;">
                    이미지
                    <input type="file" accept="image/*" style="display:none" onchange="setFolderIconImg('${f.id}', this)" />
                  </label>
                  ${f.iconImage ? `<button class="btn btn-sm" onclick="resetFolderIcon('${f.id}')">초기화</button>` : ''}
                  ${folders.length > 1 ? `<button class="btn btn-sm btn-danger" onclick="deleteMenuFolder(${idx})">폴더 삭제</button>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- 각 메뉴별 소속 폴더 지정 + 메뉴 아이콘 변경 -->
        <div class="icon-manage-grid">
          ${state.menus.filter(m => m.id !== 'home').map(m => {
            const ownerFolder = folders.find(f => (f.items || []).includes(m.id));
            return `
              <div class="icon-manage-row">
                <div class="icon-preview-box">
                  ${m.iconImage ? `<img src="${m.iconImage}" alt="" />` : esc(m.emoji)}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-family:var(--font-ui);font-size:0.82rem;font-weight:700;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)}</div>
                  ${m.id !== 'settings' ? `
                    <select class="select" style="padding:4px 7px;font-size:0.75rem;margin-bottom:5px;" onchange="assignMenuToFolder('${m.id}', this.value)">
                      <option value="">(숨김 / 미배치)</option>
                      ${folders.map(f => `<option value="${f.id}" ${ownerFolder?.id === f.id ? 'selected' : ''}>📁 ${esc(f.name)}</option>`).join('')}
                    </select>
                  ` : `<div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:5px;">단독 아이콘 고정</div>`}
                  <div class="btn-row" style="gap:4px;">
                    <label class="btn btn-sm" style="cursor:pointer;">
                      아이콘
                      <input type="file" accept="image/*" style="display:none" onchange="setMenuIconImg('${m.id}', this)" />
                    </label>
                    ${m.iconImage ? `<button class="btn btn-sm btn-danger" onclick="resetMenuIcon('${m.id}')">초기화</button>` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

        <div class="icon-manage-grid">
          ${state.menus.map(m => `
            <div class="icon-manage-row">
              <div class="icon-preview-box">
                ${m.iconImage ? `<img src="${m.iconImage}" alt="" />` : esc(m.emoji)}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-family:var(--font-ui);font-size:0.82rem;font-weight:600;margin-bottom:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)}</div>
                <div class="btn-row" style="gap:5px;">
                  <label class="btn btn-sm" style="cursor:pointer;">
                    이미지
                    <input type="file" accept="image/*" style="display:none" onchange="setMenuIconImg('${m.id}', this)" />
                  </label>
                  ${m.iconImage ? `<button class="btn btn-sm btn-danger" onclick="resetMenuIcon('${m.id}')">초기화</button>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 5. JSON 백업 / 기존 백업 파일 복원 -->
      <div class="glass-box">
        <strong style="display:block;margin-bottom:6px;">💾 전체 데이터 백업 &amp; 불러오기</strong>
        <p style="font-size:0.83rem;color:var(--text-sub);margin-bottom:12px;">
          현재 페어홈 데이터를 JSON으로 내려받거나, 기존 <code>pastel-home-backup-2026-12-15.json</code> 파일을 불러올 수 있습니다.
        </p>
        <div class="btn-row">
          <button class="btn btn-primary" onclick="exportBackupJson()">⬇️ 전체 백업 JSON 다운로드</button>
          <label class="btn" style="cursor:pointer;">
            ⬆️ 백업 JSON 불러오기 (기존 파일 호환)
            <input type="file" accept=".json,application/json" style="display:none" onchange="importBackupJson(this)" />
          </label>
          ${findSampleItems().length ? `<button class="btn" onclick="openSampleCleaner()">🧹 예시 데이터 지우기</button>` : ''}
          <button class="btn btn-danger" onclick="resetAllData()">데이터 초기화</button>
        </div>
      </div>
    </div>
  `;
}

window.renameMenuFolder = async (idx, val) => {
  const f = state.menuFolders?.[idx];
  if (!f) return;
  f.name = (val || '').trim() || f.name;
  await saveState();
  renderSidebar();
};

window.addMenuFolder = async () => {
  const name = prompt('새 폴더 이름을 입력하세요:', '새 폴더');
  if (!name?.trim()) return;
  state.menuFolders.push({
    id: uid('fld'),
    name: name.trim(),
    emoji: '📁',
    iconImage: '',
    items: []
  });
  await saveState();
  renderAll();
  showToast('새 폴더가 추가되었습니다. 아래 메뉴에서 소속 폴더를 선택해 주세요.');
};

window.editMenuFolderEmoji = async (idx, val) => {
  const f = state.menuFolders?.[idx];
  if (!f) return;
  f.emoji = (val || '').trim() || '📁';
  await saveState();
  renderSidebar();
};

window.deleteMenuFolder = async (idx) => {
  const target = state.menuFolders?.[idx];
  if (!target) return;
  if (!confirm(`'${target.name}' 폴더를 삭제할까요? 안의 메뉴는 첫 번째 폴더로 이동됩니다.`)) return;
  const moved = [...(target.items || [])];
  state.menuFolders.splice(idx, 1);
  if (state.menuFolders[0]) {
    state.menuFolders[0].items.push(...moved);
  }
  await saveState();
  renderAll();
};

window.assignMenuToFolder = async (menuId, targetFolderId) => {
  for (const f of state.menuFolders) {
    f.items = (f.items || []).filter(id => id !== menuId);
  }
  if (targetFolderId) {
    const dest = state.menuFolders.find(f => f.id === targetFolderId);
    if (dest) dest.items.push(menuId);
  }
  await saveState();
  renderSidebar();
  showToast('메뉴 폴더 배치가 변경되었습니다.');
};

window.setFolderIconImg = async (folderId, input) => {
  const f = input.files?.[0];
  if (!f) return;
  const fld = (state.menuFolders || []).find(x => x.id === folderId);
  if (fld) {
    fld.iconImage = await readFileAsDataURL(f);
    await saveState();
    renderAll();
  }
};

window.resetFolderIcon = async (folderId) => {
  const fld = (state.menuFolders || []).find(x => x.id === folderId);
  if (fld) {
    fld.iconImage = '';
    await saveState();
    renderAll();
  }
};

window.resetClickerPos = async () => {
  state.clicker.x = 12;
  state.clicker.y = 72;
  await saveState();
  renderAll();
  showToast('클리커 위치가 초기화되었습니다.');
};

window.saveSiteSettings = async () => {
  state.site.title = (document.getElementById('st_title')?.value || '').trim() || '나의 파스텔 우주';
  state.site.subtitle = (document.getElementById('st_sub')?.value || '').trim();
  state.theme.name = document.getElementById('st_theme')?.value || 'pastel-space';
  state.theme.font = document.getElementById('st_font')?.value || 'chosun';
  state.theme.cursorType = document.getElementById('st_cursor')?.value || 'default';
  state.theme.stardust = !!document.getElementById('st_stardust')?.checked;
  await saveState();
  renderAll();
  showToast('설정이 적용되었습니다.');
};

window.uploadFaviconImg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.site.favicon = await readFileAsDataURL(f);
  await saveState();
  renderAll();
  showToast('파비콘이 변경되었습니다.');
};

window.clearFaviconImg = async () => {
  state.site.favicon = '';
  await saveState();
  renderAll();
  showToast('파비콘이 초기화되었습니다.');
};

window.uploadCursorImg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.theme.cursorImage = await readFileAsDataURL(f);
  state.theme.cursorType = 'custom';
  await saveState();
  renderAll();
  showToast('커스텀 커서 이미지가 적용되었습니다.');
};

window.uploadSiteBg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.theme.bgImage = await readFileAsDataURL(f);
  await saveState();
  renderAll();
};

window.clearSiteBg = async () => {
  state.theme.bgImage = '';
  await saveState();
  renderAll();
};

window.toggleRequireLogin = async (checked) => {
  state.auth.requireLogin = checked;
  await saveState();
};

window.openOwnerEditModal = (idx) => {
  const o = state.auth.owners[idx];
  const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[idx];

  openModal(`
    <div class="section-bar">
      <div class="section-title">오너 계정 수정 (${esc(ch.name)})</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">캐릭터 이름</label><input class="input" id="oe_char_name" value="${esc(ch.name)}" /></div>
        <div><label class="form-label">오너 이름</label><input class="input" id="oe_owner_name" value="${esc(o.ownerName)}" /></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label class="form-label">입장 PIN (선택 · 비워두면 바로 입장)</label><input class="input" id="oe_pin" value="${esc(o.pin || '')}" placeholder="예: 1234" /></div>
      </div>
      <div><label class="form-label">상태 메시지</label><input class="input" id="oe_status" value="${esc(o.statusMsg || '')}" /></div>
      <div>
        <label class="form-label">캐릭터 프로필 사진 변경</label>
        <input class="input" type="file" accept="image/*" style="padding:7px;" onchange="uploadCharAvatarFromOwner(${idx}, this)" />
      </div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveOwnerEdit(${idx})">저장</button>
      </div>
    </div>
  `);
};

window.uploadCharAvatarFromOwner = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  const o = state.auth.owners[idx];
  const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[idx];
  ch.avatar = await readFileAsDataURL(f);
  await saveState();
  showToast('캐릭터 프로필 사진이 반영되었습니다.');
};

window.saveOwnerEdit = async (idx) => {
  const o = state.auth.owners[idx];
  const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[idx];
  ch.name = (document.getElementById('oe_char_name')?.value || '').trim() || ch.name;
  o.ownerName = (document.getElementById('oe_owner_name')?.value || '').trim() || o.ownerName;
  o.pin = (document.getElementById('oe_pin')?.value || '').trim();
  o.statusMsg = (document.getElementById('oe_status')?.value || '').trim();
  await saveState();
  closeModal();
  renderAll();
  showToast('오너 계정이 저장되었습니다.');
};

window.uploadSiteLogoImg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.site.logoImage = await readFileAsDataURL(f);
  await saveState();
  renderAll();
  showToast('메뉴 로고 이미지가 변경되었습니다.');
};

window.clearSiteLogoImg = async () => {
  state.site.logoImage = '';
  await saveState();
  renderAll();
  showToast('메뉴 로고 이미지가 초기화되었습니다.');
};

window.addNewClickerItem = async () => {
  const n = (state.clickers?.length || 0) + 1;
  state.clickers.push({
    id: uid('clk'),
    enabled: true,
    title: `클리커 ${n}`,
    emoji: '✨',
    image: '',
    pressedImage: '',
    soundType: 'mechanical',
    customSound: '',
    popTexts: ['찰칵!', '♥', '✦', '+1'],
    count: 0,
    ownerCounts: { owner_a: 0, owner_b: 0 },
    x: Math.min(75, 14 + n * 12),
    y: Math.min(78, 55 + (n % 2) * 14),
    size: 104,
    locked: false
  });
  await saveState();
  renderAll();
  showToast('새 클리커가 추가되었습니다.');
};

window.toggleClickerItemEnabled = async (idx, checked) => {
  state.clickers[idx].enabled = checked;
  await saveState();
};

window.resetClickerItemPos = async (idx) => {
  state.clickers[idx].x = 10 + idx * 14;
  state.clickers[idx].y = 72;
  await saveState();
  renderAll();
};

window.resetClickerItemCount = async (idx) => {
  state.clickers[idx].count = 0;
  state.clickers[idx].ownerCounts = { owner_a: 0, owner_b: 0 };
  await saveState();
  renderAll();
};

window.deleteClickerItem = async (idx) => {
  state.clickers.splice(idx, 1);
  await saveState();
  renderAll();
};

window.uploadClickerItemImg = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.clickers[idx].image = await readFileAsDataURL(f);
  await saveState();
  renderAll();
  showToast('클리커 이미지가 등록되었습니다.');
};

window.uploadClickerItemSound = async (idx, input) => {
  const f = input.files?.[0];
  if (!f) return;
  state.clickers[idx].customSound = await readFileAsDataURL(f);
  state.clickers[idx].soundType = 'custom';
  await saveState();
  renderAll();
  showToast('커스텀 소리가 등록되었습니다.');
};

window.saveClickerItem = async (idx) => {
  const cl = state.clickers[idx];
  cl.title = (document.getElementById(`cl_title_${idx}`)?.value || '').trim() || `클리커 ${idx + 1}`;
  cl.size = Math.max(56, Math.min(240, Number(document.getElementById(`cl_size_${idx}`)?.value) || 104));
  cl.soundType = document.getElementById(`cl_sound_${idx}`)?.value || 'mechanical';
  await saveState();
  renderAll();
  showToast('클리커 설정이 저장되었습니다.');
};

window.setMenuIconImg = async (menuId, input) => {
  const f = input.files?.[0];
  if (!f) return;
  const m = state.menus.find(x => x.id === menuId);
  if (m) {
    m.iconImage = await readFileAsDataURL(f);
    await saveState();
    renderAll();
    showToast(`'${m.name}' 아이콘이 변경되었습니다.`);
  }
};

window.resetMenuIcon = async (menuId) => {
  const m = state.menus.find(x => x.id === menuId);
  if (m) {
    m.iconImage = '';
    await saveState();
    renderAll();
  }
};

window.exportBackupJson = () => {
  if (PairSync.hasMissingBlobs()) return showToast('이미지를 아직 불러오는 중입니다. 잠시 후 다시 눌러 주세요.');
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pairhome-backup-${nowStr().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('백업 JSON 파일이 다운로드되었습니다.');
};

window.importBackupJson = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  try {
    const raw = JSON.parse(await readFileAsText(f));
    if (!confirm('불러온 내용이 두 사람 모두의 페어홈에 바로 적용됩니다. 계속할까요?')) {
      input.value = '';
      return;
    }
    if (raw.schema === 'pairhome-v3' || raw.schema === 'pairhome-v2') {
      state = hydrateState(raw);
    } else if (raw.version === 1) {
      if (raw.site) state.site = { ...state.site, ...raw.site };
      if (raw.theme) state.theme = { ...state.theme, ...raw.theme };
      if (raw.frontpageHtml) state.frontpageHtml = raw.frontpageHtml;
      if (Array.isArray(raw.menus)) {
        const map = { home: 'home', memo: 'ssul', works: 'gallery', characters: 'profile', trpg: 'rp' };
        raw.menus.forEach(oldM => {
          const target = state.menus.find(m => m.id === map[oldM.id]);
          if (target && oldM.iconImage) target.iconImage = oldM.iconImage;
        });
      }
      if (Array.isArray(raw.trpgLogs)) {
        const existingIds = new Set(state.rpLogs.map(x => x.id));
        raw.trpgLogs.forEach(log => {
          if (!existingIds.has(log.id)) state.rpLogs.unshift(log);
        });
      }
      if (Array.isArray(raw.gallery)) {
        const existingIds = new Set(state.gallery.map(x => x.id));
        raw.gallery.forEach(g => {
          if (!existingIds.has(g.id)) state.gallery.unshift(g);
        });
      }
      if (Array.isArray(raw.memos)) {
        const existingIds = new Set(state.ssuls.map(x => x.id));
        raw.memos.forEach(m => {
          if (!existingIds.has(m.id)) {
            state.ssuls.unshift({
              id: m.id,
              content: m.content || '',
              images: m.images || [],
              pinned: !!m.pinned,
              likes: m.likes || 0,
              liked: !!m.liked,
              createdAt: (m.createdAt || '').slice(0, 16).replace('T', ' ')
            });
          }
        });
      }
    } else {
      throw new Error('지원하지 않는 JSON 형식입니다.');
    }
    await saveState();
    renderAll();
    showToast('백업 데이터를 성공적으로 불러왔습니다!');
  } catch (err) {
    alert('JSON 불러오기 실패: ' + err.message);
  }
  input.value = '';
};

window.resetAllData = async () => {
  if (!confirm('두 사람 모두의 데이터를 초기 상태로 되돌릴까요? (먼저 백업 JSON 다운로드를 권장합니다)')) return;
  state = createDefaultState();
  currentRoomId = state.chatRooms[0].id;
  currentCocRoomId = state.coc.rooms[0].id;
  await saveState();
  renderAll();
  showToast('초기화되었습니다.');
};

/* 예전 버전이 넣어 둔 예시 항목을 골라서 지우기 */
window.openSampleCleaner = () => {
  const found = findSampleItems();
  openModal(`
    <div class="section-bar">
      <div class="section-title">🧹 예시 데이터 지우기</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <p style="font-size:0.84rem;color:var(--text-sub);margin-bottom:12px;">체크한 항목이 두 사람 모두의 페어홈에서 지워집니다. 남기고 싶은 항목은 체크를 풀어 주세요.</p>
    <div class="form-stack">
      ${found.map(x => `
        <label style="display:flex;gap:9px;align-items:flex-start;font-size:0.86rem;cursor:pointer;">
          <input type="checkbox" class="sample-check" value="${x.id}" ${x.keep ? '' : 'checked'} style="margin-top:4px;" />
          <span><strong>${x.kind}</strong> · ${esc(String(x.item.title || x.item.name || x.item.text || x.item.content || '').slice(0, 60))}</span>
        </label>
      `).join('')}
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-danger" onclick="removeSampleItems()">선택 항목 지우기</button>
      </div>
    </div>
  `);
};

window.removeSampleItems = async () => {
  const picked = new Set([...document.querySelectorAll('.sample-check:checked')].map(el => el.value));
  if (!picked.size) return showToast('지울 항목을 선택하세요.');
  for (const x of findSampleItems()) {
    if (!picked.has(x.id)) continue;
    const list = x.list(state);
    list.splice(list.indexOf(x.item), 1);
  }
  await saveState();
  closeModal();
  renderAll();
  showToast('예시 데이터를 지웠습니다.');
};
