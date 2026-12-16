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
    calendar: renderCalendar,
    todo: renderTodo,
    coc: renderCoc,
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
  if (saved) {
    state = hydrateState(saved);
    if (state.chatRooms?.[0]) currentRoomId = state.chatRooms[0].id;
    if (state.coc?.rooms?.[0]) currentCocRoomId = state.coc.rooms[0].id;
  }

  const activeOwner = getCurrentOwner();
  if (activeOwner) {
    syncSpeakersToOwner(activeOwner);
  }

  renderAll();
  renderLoginOverlay(false);
})();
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
    calendar: renderCalendar,
    todo: renderTodo,
    coc: renderCoc,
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
  if (saved) {
    state = hydrateState(saved);
    if (state.chatRooms?.[0]) currentRoomId = state.chatRooms[0].id;
    if (state.coc?.rooms?.[0]) currentCocRoomId = state.coc.rooms[0].id;
  }

  const activeOwner = getCurrentOwner();
  if (activeOwner) {
    syncSpeakersToOwner(activeOwner);
  }

  renderAll();
  renderLoginOverlay(false);
})();