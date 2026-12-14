/* ==========================================================================
   홈 (대문 HTML + 마이홈 실시간 동기화)
   ========================================================================== */
function renderHome(root) {
  const syncedRoom = state.myroom.syncToHome ? `
    <div class="myroom-wrap">
      <div class="section-bar" style="margin-bottom:10px;">
        <div class="section-title">🛋️ ${esc(state.myroom.title || '마이홈')} <span class="tag-chip">실시간 동기화</span></div>
        <button class="btn btn-sm" onclick="goTab('myroom')">방 꾸미러 가기 →</button>
      </div>
      ${buildMyroomStageHTML(false)}
    </div>
  ` : '';

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">✦ 대문</div>
      <div class="btn-row">
        <button class="btn btn-sm" onclick="openFrontpageEditor()">&lt;/&gt; 대문 HTML 편집</button>
      </div>
    </div>
    ${syncedRoom}
    <div id="frontpageRenderArea">${state.frontpageHtml}</div>
  `;
}

window.openFrontpageEditor = () => {
  openModal(`
    <div class="section-bar">
      <div class="section-title">&lt;/&gt; 대문 HTML 편집</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <textarea id="fpHtmlInput" class="textarea" style="min-height:300px;font-family:monospace;font-size:0.84rem;">${esc(state.frontpageHtml)}</textarea>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveFrontpageHtml()">저장</button>
      </div>
    </div>
  `, true);
};

window.saveFrontpageHtml = async () => {
  state.frontpageHtml = document.getElementById('fpHtmlInput').value;
  await saveState();
  closeModal();
  renderAll();
  showToast('대문 HTML이 저장되었습니다.');
};