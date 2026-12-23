/* ==========================================================================
   초기 데이터, 폴더형 메뉴, 전역 상태 & 버전 병합 관리
   ========================================================================== */
const DEFAULT_HOME_APPLE_ICON = "data:image/webp;base64,UklGRpYEAABXRUJQVlA4WAoAAAAwAAAAHwAAHwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZBTFBISgAAAAEPMP8REYJRbFttfvoSCUj50n6kIQUJLEm96cVBRP8nQHoVSRQpU+UFl8GfEmgAjWAZbAZbn/y8XtlpBs2gCXwEF6ATKCSbSFABVlA4IFYCAABwCwCdASogACAAPkEYikOioaEb/VQAKAQEtgBWGUI68854oOgrphkz9ADpVbMDkB+V94MoHgBpJpi3i++mfYG6NPoAfrgQEGTpScybGvG5+BHP+hznCyRA91gQKC5rnBjkvblAAP7++kTuH5isKy1FiNK7r5N10k8rVk05BCd7FXc4XC3bMEFyQnjq6cMfCE3deOSI/BXP2iC0MZ/XF+Dcn+yRdo6e53uazRumbHrKv/MXvJ2IXSphhXBlfnj6/b97V58snWqomW6fry2LV0S220Vo3cimvAalsu2jbbnlf/T5VkceK6Tbi7p3rJVNfW4IcX/gfb3t19Nj+7ZtBcgJKaseneRi0sP9GYx1I/gFAHxdjAvEavBR/40OjnZLwzQQvXNjNuuQSjqNfxNCx/4pr8A8L46iXNpyMpnzOPqvOU/03ibr32PWT9QD1XU2tAHAgV8k8OzP9OfzMWvnPx/yr3WYbeVRuaUY+7Gsh1KxbY9Kg3iY7XnXi9rbpz2//jy3/jR/8TdmA5KkETUr6UzE3VSuKj9pXnR3IGdOJUFoK/9zzv6S0LnPzNddK5aniKCp1eO8d0WdiOVITSU7lmEmp3KaL1Ie/+SNU24y6cyKaGh/I+G/dzFbGJmccxeJcQCaD5B5fqECkS5FlnTkHaP9v6s93l+F+kYuQ/SKEQimNPG/LS+6e+B+O80GxlAp2pBdxK9ei25nVdXhj7FO0SH1AjFTStR7QsGFTmew/OMifR75ZUq3mjinlwhqMCFBnkBZbUxlUbpPR+7t+qOcR3dll6UAGVAA";

const DEFAULT_MENUS = [
  { id: 'home',     name: '홈',           emoji: '🏠', iconImage: DEFAULT_HOME_APPLE_ICON },
  { id: 'myroom',   name: '마이홈',       emoji: '🛋️', iconImage: '' },
  { id: 'profile',  name: '프로필',       emoji: '🪪', iconImage: '' },
  { id: 'chat',     name: '실시간 톡',    emoji: '💬', iconImage: '' },
  { id: 'calendar', name: '캘린더',       emoji: '📅', iconImage: '' },
  { id: 'todo',     name: 'TRPG 투두',    emoji: '☑️', iconImage: '' },
  { id: 'coc',      name: 'CoC 플레이방', emoji: '🐙', iconImage: '' },
  { id: 'au',       name: 'AU 백업',      emoji: '🌌', iconImage: '' },
  { id: 'rp',       name: '롤플 백업',    emoji: '🎲', iconImage: '' },
  { id: 'ssul',     name: '카톡 백업',    emoji: '🫧', iconImage: '' },
  { id: 'gallery',  name: '이미지',       emoji: '🎨', iconImage: '' },
  { id: 'settings', name: '설정 & 백업',  emoji: '⚙️', iconImage: '' }
];

const DEFAULT_MENU_FOLDERS = [
  {
    id: 'fld_home',
    name: '공간',
    emoji: '🏡',
    iconImage: '',
    items: ['myroom', 'calendar']
  },
  {
    id: 'fld_pair',
    name: '페어/기록',
    emoji: '🫧',
    iconImage: '',
    items: ['profile', 'chat', 'ssul', 'gallery', 'au']
  },
  {
    id: 'fld_trpg',
    name: 'TRPG',
    emoji: '🎲',
    iconImage: '',
    items: ['todo', 'coc', 'rp']
  }
];

function createDefaultCocSheets() {
  return {
    char_a: {
      hp: 12, maxHp: 12, mp: 12, maxMp: 12, san: 60, maxSan: 99, luck: 55,
      stats: { STR: 65, CON: 60, SIZ: 65, DEX: 60, APP: 65, INT: 60, POW: 60, EDU: 65 },
      skills: [
        { name: '관찰력', val: 65 },
        { name: '듣기',   val: 55 },
        { name: '자료조사', val: 60 },
        { name: '심리학', val: 50 },
        { name: '회피',   val: 45 },
        { name: '근접전(격투)', val: 55 },
        { name: '정신분석', val: 40 },
        { name: '은밀행동', val: 50 }
      ]
    },
    char_b: {
      hp: 11, maxHp: 11, mp: 14, maxMp: 14, san: 65, maxSan: 99, luck: 60,
      stats: { STR: 50, CON: 55, SIZ: 60, DEX: 60, APP: 75, INT: 75, POW: 70, EDU: 75 },
      skills: [
        { name: '관찰력', val: 60 },
        { name: '듣기',   val: 50 },
        { name: '자료조사', val: 70 },
        { name: '심리학', val: 65 },
        { name: '매혹',   val: 65 },
        { name: '응급처치', val: 55 },
        { name: '오컬트', val: 50 },
        { name: '회피',   val: 40 }
      ]
    }
  };
}

function createDefaultState() {
  return {
    schema: 'pairhome-v3',
    site: {
      title: '나의 파스텔 우주',
      subtitle: '홍사일 & 백기현 — 별빛과 기록이 머무는 페어홈',
      logoEmoji: '🌌',
      logoImage: '',
      favicon: ''
    },
    theme: {
      name: 'pastel-space',
      stardust: true,
      font: 'chosun',
      bgImage: '',
      overlay: 20,
      blur: 0,
      cursorType: 'default',
      cursorImage: ''
    },
    auth: {
      requireLogin: true,
      owners: [
        {
          id: 'owner_a',
          charId: 'char_a',
          ownerName: '빵떡',
          pin: '',
          statusMsg: '형아 내 거!',
          lastLogin: ''
        },
        {
          id: 'owner_b',
          charId: 'char_b',
          ownerName: '봉식',
          pin: '',
          statusMsg: '오냐, 그래라.',
          lastLogin: ''
        }
      ],
    },
    menus: structuredClone(DEFAULT_MENUS),
    menuFolders: structuredClone(DEFAULT_MENU_FOLDERS),
    frontpageHtml: `<style>
  .fp-soft-hero {
    padding: 22px 20px;
    border-radius: 20px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.24));
    backdrop-filter: blur(10px);
  }
  .fp-badge {
    display: inline-block;
    padding: 3px 11px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.68);
    color: #6f5bc7;
    font-family: 'Noto Sans KR', sans-serif;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    margin-bottom: 8px;
  }
  .fp-soft-hero h2 { margin: 0 0 6px; font-size: 1.38rem; }
  .fp-soft-hero p  { margin: 0; font-size: 0.89rem; opacity: 0.82; }
</style>
<div class="fp-soft-hero">
  <span class="fp-badge">✦ HONG × BAEK ARCHIVE ✦</span>
  <h2>별빛과 이야기가 머무는 작은 우주</h2>
  <p>설정 탭의 <strong>&lt;/&gt; 대문 HTML 편집</strong>에서 이 문구를 자유롭게 꾸밀 수 있습니다.</p>
</div>`,

polaroids: [
      {
        id: 'pol_1',
        image: '',
        caption: '',
        date: todayYMD()
      }
    ],

    myroom: {
      title: '홍백의 작은 방',
      syncToHome: true,
      bgColor: 'linear-gradient(160deg, #f3ecff 0%, #ffeef7 55%, #e4f3ff 100%)',
      bgImage: '',
      items: []
    },
    clickers: [
      {
        id: 'clk_1',
        enabled: true,
        title: '클리커 1',
        emoji: '🍎',
        image: DEFAULT_HOME_APPLE_ICON,
        pressedImage: '',
        soundType: 'mechanical',
        customSound: '',
        popTexts: ['찰칵!', '♥', '✦', '+1'],
        count: 0,
        ownerCounts: { owner_a: 0, owner_b: 0 },
        x: 10,
        y: 72,
        size: 104,
        locked: false
      }
    ],
    bgm: {
      tracks: [],
      currentTrackId: '',
      volume: 65,
      loop: true
    },
    calendarEvents: [],
    todos: [],
    receipt: {
      shopName: 'HONG × BAEK TRPG RECEIPT',
      footerMsg: 'THANK YOU FOR PLAYING TOGETHER ♥'
    },
    coc: {
      rooms: [
        {
          id: 'coc_room_1',
          title: '🐙 새 CoC 7th 세션방',
          date: todayYMD(),
          bgImage: '',
          bgmTitle: '',
          bgmUrl: '',
          sheets: createDefaultCocSheets(),
          messages: []
        }
      ]
    },
    pair: {
      pairName: '홍백',
      summary: '베란다에서 함께 밤바람을 쐬며 와인을 나누는 두 사람의 아카이브.',
      relationNotes: '호칭, 관계성 키워드, 함께 겪은 사건 등을 자유롭게 기록해 두세요.',
      chars: [
        {
          id: 'char_a',
          name: '홍사일',
          enName: 'Hong Sa-il',
          color: '#c32828',
          avatar: '',
          age: '',
          height: '',
          birthday: '',
          keywords: '대형견, 직진, 다정',
          quote: '“내가 좋아하는 건 언제나 형밖에 없어요.”',
          bio: '백기현을 유독 잘 따르며 감정에 솔직한 편. 프로필 수정 버튼으로 세부 설정을 채워보세요.'
        },
        {
          id: 'char_b',
          name: '백기현',
          enName: 'Baek Ki-hyun',
          color: '#c4b1a0',
          avatar: '',
          age: '',
          height: '',
          birthday: '',
          keywords: '여유, 어른스러움, 은근한 애정',
          quote: '“가끔 이렇게 밤바람 쐬는 것도 좋네.”',
          bio: '차분하고 여유로워 보이지만 사일에게 약한 구석이 있다. 프로필 수정 버튼으로 세부 설정을 채워보세요.'
        }
      ]
    },
    chatRooms: [
      {
        id: 'room_default',
        title: '새 대화방',
        messages: []
      }
    ],
    aus: [],
    timeline: [], // 게시판은 없앴지만 예전 기록은 지우지 않고 남겨 둔다
    rpLogs: [],
    ssuls: [], // 썰 피드는 없앴지만 예전 글은 지우지 않고 남겨 둔다
    kakaoLogs: [],
    gallery: []
  };
}

// 예전 버전이 처음에 넣어 두던 예시 항목 (keep: 실제 기록일 수 있어 기본으로 선택하지 않음)
const SAMPLE_ITEMS = [
  { id: 'm1',     kind: '실시간 톡',   list: s => s.chatRooms?.find(r => r.id === 'room_default')?.messages },
  { id: 'm2',     kind: '실시간 톡',   list: s => s.chatRooms?.find(r => r.id === 'room_default')?.messages },
  { id: 'm3',     kind: '실시간 톡',   list: s => s.chatRooms?.find(r => r.id === 'room_default')?.messages },
  { id: 'cm_1',   kind: 'CoC 안내문',  list: s => s.coc?.rooms?.find(r => r.id === 'coc_room_1')?.messages },
  { id: 'ev_1',   kind: '캘린더',      list: s => s.calendarEvents },
  { id: 'td_2',   kind: 'TRPG 투두',   list: s => s.todos },
  { id: 'au_1',   kind: 'AU 백업',     list: s => s.aus },
  { id: 'ssul_1', kind: '썰 피드',     list: s => s.ssuls },
  { id: 'bgm_1',  kind: '플레이리스트', list: s => s.bgm?.tracks },
  { id: 'rm_1',   kind: '마이홈',      list: s => s.myroom?.items },
  { id: 'rm_2',   kind: '마이홈',      list: s => s.myroom?.items },
  { id: 'rm_3',   kind: '마이홈',      list: s => s.myroom?.items },
  { id: 'rm_4',   kind: '마이홈',      list: s => s.myroom?.items },
  { id: 'td_1',   kind: 'TRPG 투두',   list: s => s.todos, keep: true },
  { id: 'tl_1',   kind: '타임라인',    list: s => s.timeline, keep: true }
];

const findSampleItems = () => SAMPLE_ITEMS
  .map(x => ({ ...x, item: x.list(state)?.find(i => i.id === x.id) }))
  .filter(x => x.item);

function hydrateState(saved) {
  const def = createDefaultState();
  if (!saved || typeof saved !== 'object') return def;

  const merged = {
    ...def,
    ...saved,
    schema: 'pairhome-v3',
    site:    { ...def.site,    ...(saved.site || {}) },
    theme:   { ...def.theme,   ...(saved.theme || {}) },
    auth:    { ...def.auth,    ...(saved.auth || {}) },
    myroom:  { ...def.myroom,  ...(saved.myroom || {}) },
    polaroids: Array.isArray(saved.polaroids) && saved.polaroids.length
      ? saved.polaroids
      : structuredClone(def.polaroids),
    clickers: Array.isArray(saved.clickers) && saved.clickers.length
      ? saved.clickers.map(c => ({ ...def.clickers[0], ...c }))
      : structuredClone(def.clickers),
    bgm:     { ...def.bgm,     ...(saved.bgm || {}) },
    receipt: { ...def.receipt, ...(saved.receipt || {}) },
    coc:     { ...def.coc,     ...(saved.coc || {}) },
    pair:    { ...def.pair,    ...(saved.pair || {}) }
  };

  if (!Array.isArray(merged.auth.owners) || merged.auth.owners.length < 2) {
    merged.auth.owners = def.auth.owners;
  }
  if (!Array.isArray(merged.coc.rooms) || !merged.coc.rooms.length) {
    merged.coc.rooms = def.coc.rooms;
  }

  const savedMenus = Array.isArray(saved.menus) ? saved.menus : [];
  const savedMap = new Map(savedMenus.map(m => [m.id, m]));
  merged.menus = DEFAULT_MENUS.map(dm => {
    const old = savedMap.get(dm.id);
    return old ? { ...dm, ...old } : { ...dm };
  });

  let folders = Array.isArray(saved.menuFolders) && saved.menuFolders.length
    ? saved.menuFolders.map(f => ({
        ...f,
        items: (f.items || []).filter(id => id !== 'home' && id !== 'settings')
      }))
    : structuredClone(DEFAULT_MENU_FOLDERS);

  merged.menuFolders = folders;
  dropRemovedMenus(merged);

  return merged;
}

// 없앤 게시판이 저장된 메뉴에 남아 있으면 뺀다
function dropRemovedMenus(s) {
  // 썰 피드 자리는 카톡 백업이 쓴다 (직접 바꾼 이름은 그대로 둔다)
  const kakao = s.menus?.find(m => m.id === 'ssul');
  if (kakao?.name === '썰 피드') kakao.name = '카톡 백업';
  const removed = ['timeline'];
  if (s.menus?.some(m => removed.includes(m.id))) s.menus = s.menus.filter(m => !removed.includes(m.id));
  for (const f of s.menuFolders || []) {
    if (f.items?.some(id => removed.includes(id))) f.items = f.items.filter(id => !removed.includes(id));
  }
}

let state = createDefaultState();
let currentTab = 'home';
let currentOwnerId = sessionStorage.getItem('pairhome_owner_id') || null;
let currentRoomId = 'room_default';
let currentCocRoomId = 'coc_room_1';
let chatViewMode = 'bubble';
let chatSpeakerId = 'char_a';
let cocSpeakerId = 'char_a';
let chatPendingImage = '';
let selectedRoomItemId = null;
let galleryTagFilter = '전체';
let todoFilter = '전체';
let calViewYear = new Date().getFullYear();
let calViewMonth = new Date().getMonth();
let calSelectedDate = todayYMD();
let quickIconTargetMenuId = null;