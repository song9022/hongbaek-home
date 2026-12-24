/* ==========================================================================
   메인 라우터 & 초기 실행
   ========================================================================== */
window.goTab = (id) => {
  leaveRpPage();
  leaveKakaoPage();
  currentTab = id;
  renderAll();
};

function renderAll() {
  if (currentTab !== 'rp' && rpPageId) leaveRpPage();
  if (currentTab !== 'ssul' && kakaoPageId) leaveKakaoPage();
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
    rp: renderRp,
    ssul: renderKakao,
    gallery: renderGallery,
    settings: renderSettings
  };

  (viewMap[currentTab] || renderHome)(root);
  fitMyroomStages();
  renderMiniChat();
}

// 계정 로그인과 데이터 준비가 끝나면 PairSync가 호출한다
PairSync.boot(() => {
  if (state.chatRooms?.[0]) currentRoomId = state.chatRooms[0].id;
  if (state.coc?.rooms?.[0]) currentCocRoomId = state.coc.rooms[0].id;

  // 이 계정이 전에 고른 오너로 자동 입장
  if (!getCurrentOwner()) currentOwnerId = localStorage.getItem(PairSync.ownerKey());
  const activeOwner = getCurrentOwner();
  if (activeOwner) syncSpeakersToOwner(activeOwner);

  renderAll();
  renderLoginOverlay(false);
  showEntryDoor();
});
