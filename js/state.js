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
  { id: 'timeline', name: '타임라인',     emoji: '⏳', iconImage: '' },
  { id: 'rp',       name: '롤플 백업',    emoji: '🎲', iconImage: '' },
  { id: 'ssul',     name: '썰 피드',      emoji: '🫧', iconImage: '' },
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
    items: ['profile', 'chat', 'ssul', 'gallery', 'au', 'timeline']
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
        caption: '우리의 기록 ♥',
        date: todayYMD()
      }
    ],

    myroom: {
      title: '홍백의 작은 방',
      syncToHome: true,
      bgColor: 'linear-gradient(160deg, #f3ecff 0%, #ffeef7 55%, #e4f3ff 100%)',
      bgImage: '',
      items: [
        { id: 'rm_1', name: '초승달', kind: 'emoji', src: '🌙', x: 10, y: 12, w: 11, rot: -8, opacity: 95, flipX: false, locked: false, hidden: false },
        { id: 'rm_2', name: '소파',   kind: 'emoji', src: '🛋️', x: 38, y: 54, w: 22, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false },
        { id: 'rm_3', name: '와인',   kind: 'emoji', src: '🍷', x: 65, y: 62, w: 10, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false },
        { id: 'rm_4', name: '화분',   kind: 'emoji', src: '🪴', x: 16, y: 58, w: 13, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false }
      ]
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
      tracks: [
        { id: 'bgm_1', title: 'YouTube 또는 MP3 링크를 추가해 보세요', artist: 'PLAYLIST', url: '' }
      ],
      currentTrackId: 'bgm_1',
      volume: 65,
      loop: true
    },
    calendarEvents: [
      { id: 'ev_1', date: '2026-12-15', time: '21:00', color: '#e582a2', title: '홍백 페어홈 오픈', memo: '같이 구경하기!', authorId: 'owner_a' }
    ],
    todos: [
      {
        id: 'td_1',
        num: 1,
        title: '어느 쪽이 좋아? (돗치스키)',
        kpc: '백기현',
        pc: '홍사일',
        link: '',
        done: true,
        date: '2026-11-25',
        memo: 'CoC 7th · 무사 귀환 (보상: 평소보다 귀여워진 백기현)'
      },
      {
        id: 'td_2',
        num: 2,
        title: '다음에 같이 갈 시나리오를 추가해 보세요',
        kpc: '홍사일',
        pc: '백기현',
        link: '',
        done: false,
        date: '',
        memo: '일정 조율 예정'
      }
    ],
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
          messages: [
            {
              id: 'cm_1',
              type: 'narration',
              speakerId: 'narration',
              speakerName: '▶ KP',
              color: '#8f7df2',
              text: 'CoC 7th 세션방이 열렸습니다. 왼쪽 시트의 기능치를 클릭하거나 입력창에 /r 1d100, /cc 65 관찰력 처럼 입력해 판정할 수 있어요.',
              createdAt: nowStr()
            }
          ]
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
        title: '🌙 베란다 밤바람 톡',
        messages: [
          { id: 'm1', speakerId: 'narration', speakerName: '▶', color: '#8f7df2', text: '평화로운 밤, 베란다에 선선한 바람이 불어옵니다.', image: '', createdAt: '2026-12-15 02:30' },
          { id: 'm2', speakerId: 'char_b', speakerName: '백기현', color: '#c4b1a0', text: '가끔 이렇게 밤바람 쐬는 것도 좋네.', image: '', createdAt: '2026-12-15 02:31' },
          { id: 'm3', speakerId: 'char_a', speakerName: '홍사일', color: '#c32828', text: '형이랑 같이 있으니까 더 좋아요. 와인 한 잔 더 따를까요?', image: '', createdAt: '2026-12-15 02:32' }
        ]
      }
    ],
    aus: [
      {
        id: 'au_1',
        title: '기본 세계관 (본편)',
        tags: ['현대', '동거', '일상'],
        cover: '',
        summary: '두 사람이 함께 살아가는 본편 세계관 설정과 주요 에피소드를 기록합니다.',
        content: '여기에 AU 세계관 설정, 직업, 만남의 계기, 차이점 등을 자유롭게 적어둘 수 있습니다.'
      }
    ],
    timeline: [
      {
        id: 'tl_1',
        date: '2026-11-25',
        category: 'TRPG',
        title: 'CoC 시나리오 「어느 쪽이 좋아?」 (돗치스키)',
        content: 'KPC 백기현 / PC 홍사일 — 베란다에서 와인을 마시던 밤에 벌어진 기묘한 사건과 무사 귀환.',
        image: ''
      }
    ],
    rpLogs: [],
    ssuls: [
      {
        id: 'ssul_1',
        content: '여기에 짧은 썰이나 대사 조각, 떠올랐던 장면들을 타임라인처럼 편하게 백업해 둘 수 있어요. #홍백 #일상',
        images: [],
        pinned: true,
        likes: 1,
        liked: false,
        createdAt: '2026-12-15 02:35'
      }
    ],
    gallery: []
  };
}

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

  return merged;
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
let ssulSearch = '';
let galleryTagFilter = '전체';
let timelineCatFilter = '전체';
let todoFilter = '전체';
let calViewYear = new Date().getFullYear();
let calViewMonth = new Date().getMonth();
let calSelectedDate = todayYMD();
let quickIconTargetMenuId = null;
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
  { id: 'timeline', name: '타임라인',     emoji: '⏳', iconImage: '' },
  { id: 'rp',       name: '롤플 백업',    emoji: '🎲', iconImage: '' },
  { id: 'ssul',     name: '썰 피드',      emoji: '🫧', iconImage: '' },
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
    items: ['profile', 'chat', 'ssul', 'gallery', 'au', 'timeline']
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
        caption: '우리의 기록 ♥',
        date: todayYMD()
      }
    ],

    myroom: {
      title: '홍백의 작은 방',
      syncToHome: true,
      bgColor: 'linear-gradient(160deg, #f3ecff 0%, #ffeef7 55%, #e4f3ff 100%)',
      bgImage: '',
      items: [
        { id: 'rm_1', name: '초승달', kind: 'emoji', src: '🌙', x: 10, y: 12, w: 11, rot: -8, opacity: 95, flipX: false, locked: false, hidden: false },
        { id: 'rm_2', name: '소파',   kind: 'emoji', src: '🛋️', x: 38, y: 54, w: 22, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false },
        { id: 'rm_3', name: '와인',   kind: 'emoji', src: '🍷', x: 65, y: 62, w: 10, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false },
        { id: 'rm_4', name: '화분',   kind: 'emoji', src: '🪴', x: 16, y: 58, w: 13, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false }
      ]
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
      tracks: [
        { id: 'bgm_1', title: 'YouTube 또는 MP3 링크를 추가해 보세요', artist: 'PLAYLIST', url: '' }
      ],
      currentTrackId: 'bgm_1',
      volume: 65,
      loop: true
    },
    calendarEvents: [
      { id: 'ev_1', date: '2026-12-15', time: '21:00', color: '#e582a2', title: '홍백 페어홈 오픈', memo: '같이 구경하기!', authorId: 'owner_a' }
    ],
    todos: [
      {
        id: 'td_1',
        num: 1,
        title: '어느 쪽이 좋아? (돗치스키)',
        kpc: '백기현',
        pc: '홍사일',
        link: '',
        done: true,
        date: '2026-11-25',
        memo: 'CoC 7th · 무사 귀환 (보상: 평소보다 귀여워진 백기현)'
      },
      {
        id: 'td_2',
        num: 2,
        title: '다음에 같이 갈 시나리오를 추가해 보세요',
        kpc: '홍사일',
        pc: '백기현',
        link: '',
        done: false,
        date: '',
        memo: '일정 조율 예정'
      }
    ],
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
          messages: [
            {
              id: 'cm_1',
              type: 'narration',
              speakerId: 'narration',
              speakerName: '▶ KP',
              color: '#8f7df2',
              text: 'CoC 7th 세션방이 열렸습니다. 왼쪽 시트의 기능치를 클릭하거나 입력창에 /r 1d100, /cc 65 관찰력 처럼 입력해 판정할 수 있어요.',
              createdAt: nowStr()
            }
          ]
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
        title: '🌙 베란다 밤바람 톡',
        messages: [
          { id: 'm1', speakerId: 'narration', speakerName: '▶', color: '#8f7df2', text: '평화로운 밤, 베란다에 선선한 바람이 불어옵니다.', image: '', createdAt: '2026-12-15 02:30' },
          { id: 'm2', speakerId: 'char_b', speakerName: '백기현', color: '#c4b1a0', text: '가끔 이렇게 밤바람 쐬는 것도 좋네.', image: '', createdAt: '2026-12-15 02:31' },
          { id: 'm3', speakerId: 'char_a', speakerName: '홍사일', color: '#c32828', text: '형이랑 같이 있으니까 더 좋아요. 와인 한 잔 더 따를까요?', image: '', createdAt: '2026-12-15 02:32' }
        ]
      }
    ],
    aus: [
      {
        id: 'au_1',
        title: '기본 세계관 (본편)',
        tags: ['현대', '동거', '일상'],
        cover: '',
        summary: '두 사람이 함께 살아가는 본편 세계관 설정과 주요 에피소드를 기록합니다.',
        content: '여기에 AU 세계관 설정, 직업, 만남의 계기, 차이점 등을 자유롭게 적어둘 수 있습니다.'
      }
    ],
    timeline: [
      {
        id: 'tl_1',
        date: '2026-11-25',
        category: 'TRPG',
        title: 'CoC 시나리오 「어느 쪽이 좋아?」 (돗치스키)',
        content: 'KPC 백기현 / PC 홍사일 — 베란다에서 와인을 마시던 밤에 벌어진 기묘한 사건과 무사 귀환.',
        image: ''
      }
    ],
    rpLogs: [],
    ssuls: [
      {
        id: 'ssul_1',
        content: '여기에 짧은 썰이나 대사 조각, 떠올랐던 장면들을 타임라인처럼 편하게 백업해 둘 수 있어요. #홍백 #일상',
        images: [],
        pinned: true,
        likes: 1,
        liked: false,
        createdAt: '2026-12-15 02:35'
      }
    ],
    gallery: []
  };
}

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

  return merged;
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
let ssulSearch = '';
let galleryTagFilter = '전체';
let timelineCatFilter = '전체';
let todoFilter = '전체';
let calViewYear = new Date().getFullYear();
let calViewMonth = new Date().getMonth();
let calSelectedDate = todayYMD();
let quickIconTargetMenuId = null;