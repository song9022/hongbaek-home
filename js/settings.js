/* ==========================================================================
   설정 & JSON 백업 / 기존 백업 파일 호환 복원
   ========================================================================== */
function renderSettings(root) {
  const s = state.site;
  const t = state.theme;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">⚙️ 설정 &amp; 데이터 백업</div>
    </div>

    <div class="form-stack">
      <!-- 1. 테마 & 화면 설정 (별가루 ON/OFF 포함) -->
      <div class="glass-box">
        <strong style="display:block;margin-bottom:12px;">✨ 테마 &amp; 화면 설정</strong>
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
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-top:14px;padding-top:12px;border-top:1px solid rgba(143,125,242,0.14);">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;font-size:0.9rem;">
            <input type="checkbox" id="st_stardust" ${t.stardust ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent);" />
            ✨ 별가루 배경 효과 ON / OFF
          </label>
          <div class="btn-row">
            <label class="btn btn-sm" style="cursor:pointer;">
              🖼️ 배경 이미지 변경
              <input type="file" accept="image/*" style="display:none" onchange="uploadSiteBg(this)" />
            </label>
            ${t.bgImage ? `<button class="btn btn-sm btn-danger" onclick="clearSiteBg()">배경 제거</button>` : ''}
            <button class="btn btn-primary btn-sm" onclick="saveSiteSettings()">설정 적용</button>
          </div>
        </div>
      </div>

      <!-- 2. 왼쪽 세로 메뉴 아이콘 관리 -->
      <div class="glass-box">
        <strong style="display:block;margin-bottom:4px;">🍎 왼쪽 메뉴 아이콘 이미지 지정</strong>
        <p style="font-size:0.82rem;color:var(--text-sub);margin-bottom:12px;">
          원하는 투명 PNG/WebP/GIF 이미지를 올려 각 메뉴의 아이콘으로 지정할 수 있습니다. (왼쪽 메뉴를 우클릭해도 바로 바꿀 수 있어요)
        </p>
        <div class="icon-manage-grid">
          ${state.menus.map(m => `
            <div class="icon-manage-row">
              <div class="icon-preview-box">
                ${m.iconImage ? `<img src="${m.iconImage}" alt="" />` : esc(m.emoji)}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-family:var(--font-ui);font-size:0.84rem;font-weight:600;margin-bottom:5px;">${esc(m.name)}</div>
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

      <!-- 3. JSON 백업 / 복원 -->
      <div class="glass-box">
        <strong style="display:block;margin-bottom:6px;">💾 전체 데이터 백업 &amp; 불러오기</strong>
        <p style="font-size:0.83rem;color:var(--text-sub);margin-bottom:12px;">
          현재 페어홈 데이터를 JSON으로 저장하거나, 기존 <code>pastel-home-backup-2026-12-15.json</code> 파일을 그대로 불러올 수 있습니다.
        </p>
        <div class="btn-row">
          <button class="btn btn-primary" onclick="exportBackupJson()">⬇️ 전체 백업 JSON 다운로드</button>
          <label class="btn" style="cursor:pointer;">
            ⬆️ 백업 JSON 불러오기 (기존 파일 호환)
            <input type="file" accept=".json,application/json" style="display:none" onchange="importBackupJson(this)" />
          </label>
          <button class="btn btn-danger" onclick="resetAllData()">데이터 초기화</button>
        </div>
      </div>
    </div>
  `;
}

window.saveSiteSettings = async () => {
  state.site.title = document.getElementById('st_title').value.trim() || '나의 파스텔 우주';
  state.site.subtitle = document.getElementById('st_sub').value.trim();
  state.theme.name = document.getElementById('st_theme').value;
  state.theme.font = document.getElementById('st_font').value;
  state.theme.stardust = document.getElementById('st_stardust').checked;
  await saveState();
  renderAll();
  showToast('설정이 저장되었습니다.');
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
    if (raw.schema === 'pairhome-v2') {
      state = raw;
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
  if (!confirm('모든 데이터를 초기 상태로 되돌릴까요? (먼저 백업 JSON 다운로드를 권장합니다)')) return;
  state = createDefaultState();
  currentRoomId = state.chatRooms[0].id;
  await saveState();
  renderAll();
  showToast('초기화되었습니다.');
};