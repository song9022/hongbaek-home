/* ==========================================================================
   메인 라우터 & 초기 실행
   ========================================================================== */
window.goTab = (id) => {
  currentTab = id;
  renderAll();
};

function renderAll() {
  applyTheme();
  renderSidebar();
  renderHeader();

  const root = document.getElementById('viewRoot');
  const viewMap = {
    home: renderHome,
    myroom: renderMyroom,
    profile: renderProfile,
    chat: renderChat,
    au: renderAU,
    timeline: renderTimeline,
    rp: renderRp,
    ssul: renderSsul,
    gallery: renderGallery,
    settings: renderSettings
  };

  (viewMap[currentTab] || renderHome)(root);
}

(async function init() {
  const saved = await loadStateFromDB();
  if (saved && saved.schema === 'pairhome-v2') {
    state = saved;
    if (!state.menus || !state.menus.length) {
      state.menus = structuredClone(DEFAULT_MENUS);
    }
    if (state.chatRooms?.[0]) {
      currentRoomId = state.chatRooms[0].id;
    }
  }
  renderAll();
})();