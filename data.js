// ㅁㅁ키우기 시제품: 수치와 글은 모두 이 파일에 모읍니다.
// [기획]  기획메모 9차에 적힌 값
// [임시]  기획에 숫자나 글이 없어 임시로 정한 값 (기획_질문.md 참고)

// ───────── 캐릭터 카드: 이 블록만 바꾸면 이름과 모습이 바뀝니다 ─────────
window.CHARACTER = {
  gameTitle: '키메이커',            // [기획] 샘플 제목
  name: '키',
  homeName: '키의 집',
  intro: '이미 데뷔한 아티스트.',            // [임시]
  start: { perf: 0, myst: 0, soc: 0, cute: 0, scary: 0, humor: 0 },
  startFans: 50000,
  birthday: { month: 9, day: 23 },            // 게임은 생일에 시작합니다
  sprite: {                                   // 정면, 측면(오른쪽 보기), 후면
    src: 'img/캐릭터_게임용.png',
    w: 24, h: 45,
    front: 0, side: 1, back: 2
  },
  food: { like: '당근카레', dislike: '고수샐러드' },   // [임시] 2단계 간식에서 씁니다
  lines: {                                    // [임시] 말투
    home:     ['오늘도 잘 해보자.', '이번 주는 뭘 할까?', '준비됐어.', '컨디션 괜찮아.'],
    tired:    ['몸이 좀 무거워...', '조금만 쉬고 싶어.'],
    sad:      ['요즘 좀 지치네.', '재미있는 거 없을까?'],
    comeback: ['이번 주 끝에 컴백이야!', '컴백 준비, 떨린다.'],
    praised:  ['헤헤, 고마워!', '힘이 난다!'],
    birthday: ['생일 축하 고마워!', '올해도 잘 부탁해.'],
    gifts:    ['손편지', '작은 꽃다발', '직접 구운 쿠키', '커플 키링'],
    care:     '힘들어... 쉬어도 돼?',
    rest:     '고마워, 푹 잘게.',
    sick:     '으으... 앓아누웠어.',
    burnout:  '아무것도 하기 싫어.'
  }
};

window.DATA = {
  abilities: [
    { id: 'perf',  name: '퍼포먼스', color: '#e0662a' },
    { id: 'myst',  name: '신비',     color: '#8a5ad8' },
    { id: 'soc',   name: '사교성',   color: '#1f9a86' },
    { id: 'cute',  name: '귀여움',   color: '#d8508f' },
    { id: 'scary', name: '스캐어리', color: '#2f6fe0' },
    { id: 'humor', name: '유머',     color: '#c0941a' }
  ],

  rules: {
    weeks: 260,              // 5년. 한 차례는 한 주
    slots: 7,                // 하루에 한 칸
    gainRate: 0.04, gainCurve: { low: 3, high: 0.15 },   // [조정 12/12] 원래 0.055, 곡선 없음         // 하루에 오르는 양 = 표의 점수 x 0.055
    fanScale: 0.13,          // 하루 활동의 팬 = 표의 팬 x 0.13
    abilityMax: 100,         // [기획]
    startStamina: 100,
    startMood: 70,
    // 앓아눕기, 번아웃
    sickSlots: 2,
    sickRestStamina: 60,     // 앓아누우면 이틀 쉬고 체력 60
    burnoutStamina: 30,      // [기획] 체력 30 이하이면서
    burnoutMood: 20,         // [기획] 기분 20 이하
    burnoutSlots: 5,
    burnoutRecover: { stamina: 80, mood: 70 }
  },

  // [임시] 기획에 숫자가 없는 값
  temp: {
    lowStamina: 30,          // 칸을 시작할 때 체력이 이 이하이면
    lowStaminaFactor: 0.5,   // 능력과 팬이 이만큼만 오름
    careStamina: 30,         // 이 이하이면 "쉬게 하기" 말풍선
    careMood: 25,
    praiseMood: 10,          // 칭찬: 기분 +10, 달마다 한 번
    birthdayMood: 20,        // 생일 축하: 기분
    birthdayFans: 10000,     // 생일 축하: 팬 (첫 생일은 시작이라 없음)
    // 친밀도 (0~100)
    affinity: { start: 10, praise: 0.5, rest: 0.2, birthday: 5, gift: 3, collapse: -5 },
    gift: { affinity: 30, mood: 50, stamina: 40, moodUp: 10 },   // 유저 생일 선물 조건과 효과
    // 활동 성공: score = (그 스케줄이 보는 능력 평균 + 기분) / 2   (0~100)
    star3Base: 0.10, star3Per: 0.50,   // 별 셋 확률 = 0.10 + 0.50 x score/100
    star1Base: 0.35, star1Per: 0.30,   // 별 하나 확률 = 0.35 - 0.30 x score/100
    star1LowMood: 30, star1LowMoodAdd: 0.25,   // 기분 30 미만이면 +0.25
    starFans: [0.3, 1, 2],   // 별 하나, 둘, 셋일 때 팬 배수
    star1Mood: -5,           // 실패면 기분 추가 감소
    star3Mood: 3,            // 대성공이면 기분 추가
    starGain: [0.5, 1, 1.5]  // 작업이 실패, 성공, 대성공일 때 오르는 양 배수
  },

  tabs: [
    { id: 'work',  name: '작업' },
    { id: 'act',   name: '활동' },
    { id: 'daily', name: '일상' }
  ],

  // [기획] 제안 21. fans(팬 기본 증가)와 대사는 [임시]
  // act: true 인 것만 별(성공 여부)이 붙습니다
  schedules: [
    { id: 'dance',   tab: 'work', name: '안무 연습', short: '안무', place: 'practice', points: { perf: 3, scary: 1 }, stamina: -12, mood: -7, lines: ['동작이 몸에 붙는다.', '한 번만 더 해 볼게.'] },
    { id: 'vocal',   tab: 'work', name: '보컬 연습', short: '보컬', place: 'practice', points: { perf: 2, myst: 2 }, stamina: -10, mood: -5, lines: ['목소리가 잘 풀렸어.', '이 음, 마음에 들어.'] },
    { id: 'lyrics',  tab: 'work', name: '작사 작업', short: '작사', place: 'studio',   points: { myst: 3, humor: 1 }, stamina: -8, mood: -6, lines: ['한 줄이 떠올랐다.', '밤이 되니 써지네.'] },
    { id: 'meeting', tab: 'work', name: '앨범 회의', short: '회의', place: 'studio',   points: { soc: 2, humor: 2 }, stamina: -6, mood: -5, lines: ['아이디어가 쏟아졌어.', '다들 의견이 많네.'] },

    { id: 'music',   tab: 'act', act: true, broadcast: true, name: '음악방송', short: '음방',   place: 'stage',   points: { perf: 2, cute: 2 }, stamina: -15, mood: -4, fans: 6000 },
    { id: 'variety', tab: 'act', act: true, broadcast: true, name: '예능',     short: '예능',   place: 'variety', points: { humor: 3, soc: 1 }, stamina: -12, mood: -3, fans: 10000 },
    { id: 'radio',   tab: 'act', act: true, broadcast: true, name: '라디오',   short: '라디오', place: 'radio',   points: { soc: 3, myst: 1 }, stamina: -8, mood: -1, fans: 3000 },
    { id: 'photo',   tab: 'act', act: true, name: '화보 촬영', short: '화보', place: 'photo', points: { cute: 3, scary: 1 }, stamina: -12, mood: -3, fans: 7000, unlock: { fans: 100000 } },
    { id: 'drama',   tab: 'act', act: true, name: '드라마나 뮤지컬 출연', button: '드라마, 뮤지컬', short: '드라마', place: 'photo', points: { scary: 3, perf: 1 }, stamina: -15, mood: -6, fans: 8000, unlock: { ability: 'scary', value: 15 } },
    { id: 'concert', tab: 'act', act: true, name: '단독 콘서트', short: '콘서트', place: 'concert', points: { perf: 2, soc: 1, scary: 1 }, stamina: -22, mood: 6, fans: 20000, unlock: { fans: 300000 } },

    { id: 'walk',    tab: 'daily', name: '산책',      short: '산책',    place: 'park',    points: { myst: 2, scary: 1 }, stamina: 10, mood: 8, lines: ['바람이 좋다.', '조금 멀리 걸었어.'] },
    // [사용자 12/17] 목욕 → 자기관리(가칭): 목욕, 머리 다듬기, 꾸미기를 묶음. id 는 저장 호환을 위해 bath 그대로
    { id: 'bath',    tab: 'daily', name: '자기관리',  short: '자기관리',   place: 'bath',    points: { cute: 3 },           stamina: 12, mood: 8, lines: ['뽀송뽀송해.', '오늘 좀 멋진 듯?'] },
    { id: 'exhibit', tab: 'daily', name: '전시 관람', short: '전시',    place: 'gallery', points: { scary: 2, myst: 1 }, stamina: 6,  mood: 7, lines: ['저 그림, 오래 남아.', '영감을 얻었어.'] },
    { id: 'netflix', tab: 'daily', name: '넷플릭스',  short: '넷플',    place: 'home',    points: { humor: 2, scary: 1 }, stamina: 8, mood: 9, lines: ['한 편만 더...', '이거 너무 웃겨.'] },
    { id: 'cook',    tab: 'daily', name: '요리',      short: '요리',    place: 'kitchen', points: { soc: 2, humor: 1 },  stamina: 6,  mood: 9, lines: ['맛있게 됐다!', '다음엔 나눠 먹자.'] },
    { id: 'garden',  tab: 'daily', name: '가드닝',    short: '가드닝',  place: 'garden',  points: { cute: 2, soc: 1 },   stamina: 10, mood: 9, lines: ['새 잎이 났어.', '쑥쑥 자라라.'] },
    // [사용자 12/17] 쇼핑. 다녀와서 마음에 드는 걸 샀으면(luck) 기분이 더 오릅니다. 수치는 [임시]
    { id: 'shop',    tab: 'daily', name: '쇼핑',      short: '쇼핑',    place: 'shop',    points: { cute: 1, scary: 1, soc: 1 }, stamina: 2, mood: 5,
      lines: ['오늘은 그냥 그러네.', '구경만 하고 왔어.'],
      luck: { chance: 0.5, mood: 8, lines: ['맘에 드는 걸 샀어!', '이거 완전 내 스타일이야!'] } },
    { id: 'sleep',   tab: 'daily', name: '푹 자기',   short: '취침', place: 'bed',     points: {},                    stamina: 35, mood: 4, lines: ['잘 잤다.', '쿨... 쿨...'] }
  ],

  // [사용자 12/17] 한 주 구경에서 하루 동안 하는 세 박자: [몸짓, 잘됐을 때 말, 안됐을 때 말]. 글과 몸짓은 [임시]
  // 작업과 활동은 그날 결과(별)에 맞춰 박자마다 O, X 가 정해집니다. 대성공 OOO, 성공 O 둘 X 하나, 실패 O 하나 이하.
  // 일상은 모두 O. 쇼핑의 마지막 박자만 '마음에 드는 걸 샀는지'로 O, X. 안됐을 때 말이 없으면 잘됐을 때 말을 씁니다
  // 몸짓: talk 떠들기, laugh 웃기, memo 메모, think 생각, sing 노래, dance 춤, sweat 땀, cheer 환호, pose 포즈,
  //       walk 걷기, look 둘러보기(뒤돌기), tv 화면 보기, cook 요리, eat 먹기, water 물 주기, bath 씻기, comb 머리 다듬기, mirror 거울 보며 꾸미기, sleep 자기
  beats: {
    dance:   [['dance', '하나, 둘, 셋, 넷!', '어? 박자 놓쳤다'], ['sweat', '이 동작 됐다!', '헉... 헉...'], ['dance', '완벽해!', '또 틀렸어...']],
    vocal:   [['sing', '아~ 아~ 좋아!', '삑사리...'], ['think', '음정 잡았다!', '음정이 좀...'], ['sing', '라라라~', '목이 잠겼어']],
    lyrics:  [['think', '떠올랐다!', '음...'], ['memo', '끄적끄적', '지우고 또 지우고'], ['think', '이 단어 좋다!', '막혔어...']],
    meeting: [['talk', '그러니까~', '어... 그게...'], ['memo', '적어 둘게.', '뭐였더라?'], ['talk', '이건 어때?', '다들 조용하네']],
    music:   [['think', '떨리지만 괜찮아', '너무 떨려...'], ['dance', '랄라~', '안무 꼬였다!'], ['pose', '브이!', '카메라 어디지?']],
    variety: [['talk', '안녕하세요!', '어... 안녕하세요'], ['laugh', 'ㅋㅋㅋㅋ', '(정적)'], ['talk', '그게 말이죠~', '말이 꼬였다']],
    radio:   [['talk', '여러분 안녕~', '목소리가 떨려'], ['memo', '사연 읽는 중', '글자가 안 보여'], ['laugh', '하하하!', '방송 사고...?']],
    photo:   [['pose', '찰칵!', '눈 감았다!'], ['pose', '이 각도?', '표정이 굳었어'], ['pose', '찰칵!', '한 번만 더요...']],
    drama:   [['memo', '대본 다 외웠어', '대사가 기억 안 나'], ['talk', '"그럴 리 없어!"', 'NG!'], ['think', '컷! 좋았어', '다시 갈게요...']],
    concert: [['cheer', '다들 안녕!', '마이크가...?'], ['dance', '소리 질러!', '인이어가...'], ['sing', '같이 불러 줘!', '음이 나갔다']],
    walk:    [['walk', ''], ['look', '저 구름 봐.'], ['walk', '']],
    bath:    [['bath', '첨벙첨벙~'], ['comb', '머리 좀 다듬고...'], ['mirror', '오늘 괜찮은데?']],
    exhibit: [['look', '오...'], ['memo', '기억해 둬야지.'], ['look', '이 색 좋다.']],
    netflix: [['tv', ''], ['laugh', 'ㅋㅋㅋ'], ['tv', '다음 화...']],
    cook:    [['cook', '썰고...'], ['cook', '보글보글'], ['eat', '냠!']],
    garden:  [['water', '물 주기'], ['look', '싹이 났네!'], ['water', '쑥쑥 자라라~']],
    shop:    [['look', '이거 어때?'], ['walk', ''], ['think', '이거 살래!', '살까 말까...']],
    sleep:   [['sleep', 'Zzz...'], ['sleep', ''], ['sleep', '쿨...']]
  },

  // [임시] 작업의 실패, 성공, 대성공 대사 (성공은 스케줄의 lines)
  workFail:  ['으, 자꾸 틀려...', '오늘은 영 안 풀리네.'],
  workGreat: ['완벽해! 감 잡았어.', '이거다! 오늘 최고야.'],

  // [임시] 활동의 별 하나, 둘, 셋 대사
  actLines: {
    music:   ['오늘은 좀 떨렸어.', '무대, 무난했어.', '오늘 무대, 감이 좋았어.'],
    variety: ['타이밍을 놓쳤어...', '그럭저럭 웃겼어.', '방금 그거 방송 나가!'],
    radio:   ['말이 자꾸 꼬였어.', '편하게 얘기했어.', '사연에 같이 울컥했어.'],
    photo:   ['표정이 어색했나.', '컷이 괜찮게 나왔어.', '이건 표지감이야.'],
    drama:   ['NG를 많이 냈어.', '장면은 잘 넘겼어.', '감독님이 박수 쳤어.'],
    concert: ['음향이 아쉬웠어.', '다 같이 즐겼어.', '객석이 떠나갈 듯했어!']
  },

  places: {   // 장면 이름 (그림은 scenes.js)
    home: '집', practice: '연습실', studio: '작업실', stage: '음악방송 무대', concert: '콘서트장',
    variety: '예능 스튜디오', radio: '라디오 부스', photo: '촬영장', park: '공원', gallery: '전시장',
    bath: '욕실', kitchen: '부엌', garden: '마당', bed: '침실', shop: '옷 가게'
  },

  comeback: {
    mainMin: 25,          // [조정 12/12] 원래 50          // [기획]
    subMin: 15,           // [조정 12/12] 원래 35           // [기획]  주 >= 보조
    gap: 52,              // [조정 12/12] 컴백 사이 52주 이상 (1년에 한 번). 원래 26
    lead: 4,              // 예고하고 4주 뒤에 컴백
    moodDivisor: 4,       // [기획] 점수 = 주 x 2 + 보조 + 기분/4
    // [임시] 점수가 앞에서부터 이 값 이상이면 1위, 2위 ... 9위. 모두 못 넘으면 10위
    rankScore: [200, 190, 182, 175, 168, 162, 156, 150, 142],
    rankFans:  [150000, 120000, 100000, 80000, 65000, 55000, 45000, 35000, 25000, 20000],   // [임시] 1위~10위
    comments: [           // [임시] 팬의 한마디: 1~3위, 4~7위, 8~10위
      ['이번 컨셉 미쳤다!', '1년 내내 들을 거야.', '무대 천재 아니야?'],
      ['이번 것도 좋다.', '점점 더 잘하네.', '의상 너무 잘 어울려.'],
      ['다음이 더 기대돼.', '난 이 노래 좋은데!', '천천히 가자, 응원해.']
    ]
  },

  // 엔딩 판정 기준 [기획] 제안 29, 34
  endingRules: { burnouts: 3, snacks: 100, allMin: 75, allComebacks: 4 },

  // ───────── 엔딩 카드: 이름표와 글 (이름표는 [기획], 글과 색은 [임시]) ─────────
  endings: [
    { id: 'gasoline', name: '가솔린 키',      main: 'perf',  sub: 'soc',   color: '#c8402a', text: '무대에 불이 붙었고, 모두가 함께 달렸다.' },
    { id: 'badlove',  name: '배드러브 키',    main: 'perf',  sub: 'myst',  color: '#5a3a9a', text: '다섯 해의 끝, 무대 위의 잔상이 오래 남았다.' },
    { id: 'freak',    name: '프릭키',         main: 'perf',  sub: 'humor', color: '#d86a1a', text: '정해진 틀은 없었다. 춤은 점점 자유로워졌다.' },
    { id: 'unreal',   name: '언릴키',         main: 'myst',  sub: 'perf',  color: '#3a4a8a', text: '진짜인지 꿈인지 모를 무대를 남겼다.' },
    { id: 'occult',   name: '오컬트키',       main: 'myst',  sub: 'cute',  color: '#4a2a5a', text: '작은 부적 같은 노래들이 하나씩 쌓였다.' },
    { id: 'count',    name: '백작 키',        main: 'myst',  sub: 'soc',   color: '#6a1a2a', text: '밤마다 손님을 맞는 우아한 주인이 되었다.' },
    { id: 'creature', name: '크리쳐 키',      main: 'myst',  sub: 'scary', color: '#2a5a4a', text: '이름 붙일 수 없는 존재가 되어 돌아왔다.' },
    { id: 'intern',   name: '굿앤그 인턴 키', main: 'soc',   sub: 'perf',  color: '#2a7a6a', text: '누구와도 합이 맞는, 모두가 찾는 사람이 되었다.' },
    { id: 'dad',      name: '꼼가 아빠 키',   main: 'soc',   sub: 'cute',  color: '#5a6a7a', text: '다정한 손길로 주변을 챙기는 사람이 되었다.' },
    { id: 'beom',     name: '범동이 키',      main: 'soc',   sub: 'humor', color: '#c89a3a', text: '어딜 가나 웃음과 친구가 따라다녔다.' },
    { id: 'alien',    name: '왹져공주 키',    main: 'cute',  sub: 'myst',  color: '#5ac8a0', text: '저 먼 별에서 온 공주님이라는 말을 들었다.' },
    { id: 'angel',    name: '천사 키',        main: 'cute',  sub: 'soc',   color: '#a8c8e8', text: '곁에 있는 것만으로 마음이 놓이는 사람.' },
    { id: 'mochi',    name: '말랑콩떡 키',    main: 'cute',  sub: 'humor', color: '#e8a0b0', text: '말랑말랑한 웃음으로 모두를 녹였다.' },
    { id: 'hunter',   name: '헌터 키',        main: 'scary', sub: 'perf',  color: '#7a2a1a', text: '사냥하듯 무대를 낚아채는 사람이 되었다.' },
    { id: 'blackhunter', name: '헌터 검정키', main: 'scary', sub: 'myst',  color: '#1a1a24', text: '어둠 속에서 조용히, 그러나 정확하게.' },
    { id: 'villain',  name: '빌런 키',        main: 'scary', sub: 'soc',   color: '#5a1a6a', text: '미워할 수 없는 악당이 무대를 지배했다.' },
    { id: 'killer',   name: '킬러 키',        main: 'scary', sub: 'humor', color: '#8a1a1a', text: '웃다가도 서늘해지는 한 방을 가졌다.' },
    { id: 'itbeom',   name: '잇범 키',        main: 'humor', sub: 'cute',  color: '#e8b82a', text: '요즘 가장 유행하는 웃음의 주인공.' },
    { id: 'allround', name: '만능 엔터테이너', special: true, color: '#c89a2a', text: '못 하는 것이 없는 사람이 되었다.' },
    { id: 'rest',     name: '쉬어 가는 해',    special: true, color: '#4a8aa8', text: '잠시 쉬어 갔다. 그리고 환하게 돌아왔다.' },
    { id: 'chubby',   name: '뚱키',            special: true, color: '#d87a3a', text: '맛있게 먹은 다섯 해. 볼이 통통해졌다.' },
    { id: 'preparing', name: '다음 앨범 준비 중', special: true, color: '#6a6a7a', text: '아직 꺼내지 않은 이야기가 많이 남았다.' }
  ],

  // [임시] 컴백 횟수에 따른 한 줄 (제안 29) : 0번, 1번, 2번, 3번 이상
  endingComebackLines: [
    '새 앨범은 서랍 속에서 때를 기다린다.',
    '단 한 번의 컴백이 모두의 기억에 남았다.',
    '두 번의 컴백으로 색깔이 또렷해졌다.',
    '컴백마다 새로운 모습으로 놀라게 했다.'
  ],
  // [임시] 팬 수에 따른 마지막 줄 (제안 33)
  endingFanLines: [
    { min: 0,       text: '작은 공연장을 가득 채웠다.' },
    { min: 500000,  text: '큰 공연장이 매진됐다.' },
    { min: 1200000, text: '월드 투어를 돌았다.' }
  ]
};

// 키를 부를 이름에 따라 타고나는 능력 [조정 12/12]. 직접 적으면 두 능력이 무작위로 +8, +4
window.DATA.traits = {
  '키':     { add: { perf: 2, myst: 2, soc: 2, cute: 2, scary: 2, humor: 2 }, line: '내 이름 그대로네. 뭐든 해 볼게!' },
  '기범이': { add: { soc: 8, myst: 4 },   line: '기범이라니, 왠지 마음이 차분해져.' },
  '버미':   { add: { humor: 8, soc: 4 },  line: '버미? 벌써 웃음이 나.' },
  '대장':   { add: { perf: 8, scary: 4 }, line: '대장이라고? 몸이 먼저 움직이는데!' },
  '귀요미': { add: { cute: 8, soc: 4 },   line: '귀요미라니... 싫진 않아.' },
  '말랑이': { add: { cute: 8, humor: 4 }, line: '말랑말랑, 힘 빼고 가 볼까.' },
  custom:   { line: '처음 듣는 이름이야. 마음에 들어!' }
};

// 선물 버튼 [조정 12/12]. 이름과 대사, 수치는 임시입니다. 음식은 뚱키 엔딩에 셉니다
window.DATA.giftItems = [
  { id: 'curry',      kind: 'food',  name: '당근카레',   mood: 10, stamina: 10, affinity: 1,   line: '당근카레! 최고야.' },
  { id: 'cake',       kind: 'food',  name: '케이크',     mood: 8,  stamina: 5,  affinity: 0.5, line: '달다. 한 입 먹을래?' },
  { id: 'coriander',  kind: 'food',  name: '고수샐러드', mood: -5, stamina: 8,  affinity: 0,   line: '고수는... 마음만 받을게.' },
  { id: 'candle',     kind: 'thing', name: '향초',       mood: 4,  affinity: 1, ability: 'myst', line: '향이 좋다. 켜 둘게.' },
  { id: 'plant',      kind: 'thing', name: '화분',       mood: 4,  affinity: 1, ability: 'soc',  line: '같이 키우는 거지?' },
  { id: 'headphone',  kind: 'thing', name: '헤드폰',     mood: 4,  affinity: 1, ability: 'perf', line: '이걸로 연습해야지.' },
  { id: 'doll',       kind: 'thing', name: '인형',       mood: 4,  affinity: 1, ability: 'cute', line: '귀엽다. 이름 지어 줘.' }
];
window.DATA.giftAbilityUp = 0.5;
// 키가 혼자 외출했다가 사 오는 선물. 높은 능력에 따라 다릅니다
window.DATA.outing = {
  affinity: 50, mood: 70, ability: 40, gap: 13, chance: 0.3,
  gifts: {
    perf:  { item: '공연 티켓',     line: '제일 앞자리야. 꼭 와.' },
    myst:  { item: '작은 수정 구슬', line: '이거 보니까 네 생각 났어.' },
    soc:   { item: '커플 머그컵',   line: '같이 쓰자고 두 개 샀어.' },
    cute:  { item: '곰 인형',       line: '나 닮았지?' },
    scary: { item: '해골 열쇠고리', line: '안 무서워. 자세히 봐.' },
    humor: { item: '웃긴 안경',     line: '써 봐. 빨리!' }
  }
};

// 번아웃 휴가 [2단계, 임시 수치]. 번아웃이 오면 쉬는 닷새를 어떻게 보낼지 고릅니다. 마지막 칸까지 이 값으로 회복합니다
window.DATA.vacations = [
  { id: 'home',  name: '집에서 푹 쉬기', stamina: 95, mood: 55, affinity: 0, desc: '체력을 가장 많이 채워요',   line: '이불 밖은 위험해...' },
  { id: 'sea',   name: '바닷가 산책',   stamina: 70, mood: 95, affinity: 1, desc: '기분을 가장 많이 채워요',   line: '바다 보니까 좀 낫다.' },
  { id: 'eat',   name: '맛집 투어',     stamina: 80, mood: 80, affinity: 0.5, desc: '체력, 기분을 고루 채워요', line: '다 먹고 나서 생각할래.' },
  { id: 'study', name: '몰래 연습하기', stamina: 60, mood: 60, affinity: 0, ability: 2, desc: '덜 쉬는 대신 가장 높은 능력이 올라요', line: '쉬는 거 맞아. 연습이 취미니까.' }
];

// 연말 시상식과 콘서트 [2단계, 임시 수치]. 12월 31일이 든 주가 시작될 때
window.DATA.awards = { grandRank: 3, fansGain: 150000, abilityMin: 35, affinity: 60, concertFans: 20000, winFans: 15000, winMood: 5 };

// ───────── [밤작업 12/18] 켜고 끄기 ─────────
// 밤사이 넣은 것들입니다. 마음에 안 들면 false 로 바꾸면 그것만 원래대로 돌아갑니다
window.DATA.extras = {
  fade: true,       // 화면이 바뀔 때 0.2초 어둡게 바뀌기
  floatNums: true,  // 한 주 구경: 오른 능력이 머리 위로 떠오르기
  flash: true,      // 한 주 구경: 대성공은 흰빛 번쩍 + 별 셋, 실패는 화면 흔들림
  fanRoll: true,    // 아래 팬 숫자가 굴러 올라가기
  newsStep: true,   // 주 결과: 소식이 아이콘과 함께 한 줄씩 나타나기
  fever: true,      // 한 주에 대성공이 연달아 나면 FEVER! (보여 주기만, 수치는 그대로)
  newsCards: true,  // 소식 카드 (기획 제안 24): 새 주가 시작될 때 가끔
  achieve: true,    // 도전과제 12개 (기획 제안 38)
  rankRoll: true,   // 컴백 무대: 순위가 10위부터 굴러 멈추기
  awardFlip: true,  // 연말 시상식: 상 카드가 뒤집히기
  icons: true,      // 스케줄 아이콘 (스케줄 짜기, 홈 요일 칸)
  profile: true,    // 상태 화면을 '프로필' 모양으로, 친밀도 하트 막대
  endSummary: true, // 엔딩: 5년 요약과 '도감에 기록됨'
  vacThumbs: true,  // 번아웃 휴가: 카드마다 장면 작은 그림
  minigame: true    // 컴백 무대 미니게임 (기획 제안 26, 27). 타이틀의 '미니게임' 버튼으로도 끌 수 있어요
};

// 소식 카드 [기획 제안 24, 수치와 글은 임시]. 새 주가 시작될 때 가끔 한 장. extra: true 는 밤작업에서 보탠 카드
// fans: 늘어나는 팬, per: 능력 1(속값)마다 더 느는 팬, rest: 이번 주 첫날 쉬기, choice: 수락/거절
window.DATA.newsCards = {
  chance: 0.1, gap: 6,   // 새 주마다 10%, 카드 사이 6주 이상: 한 판에 15장 안팎
  list: [
    { id: 'viral',     title: '영상이 화제',      text: '예전 예능 클립이 다시 퍼지고 있어요.',     fans: 10000, per: { humor: 500 }, line: '이게 왜 지금 떠? ㅋㅋ' },
    { id: 'casting',   title: '갑작스러운 섭외',  text: '이번 주 예능에서 급하게 섭외가 왔어요.',   choice: true, sched: 'variety', declineMood: -5, line: '갑자기? 좋아, 해 볼게!', noLine: '이번엔 쉴래... 미안.' },
    { id: 'cold',      title: '감기',             text: '으슬으슬 감기 기운이 있어요.',             rest: 1, line: '콜록... 첫날은 쉴게.' },
    { id: 'dinner',    title: '동료들과 밥',      text: '동료들이 밥 먹자고 불렀어요.',             mood: 20, line: '배부르다! 얘기도 실컷 했어.' },
    { id: 'allnight',  title: '밤샘 촬영',        text: '촬영이 길어져 밤을 새웠어요.',             stamina: -15, fans: 12000, line: '졸려... 그래도 잘 나왔대.' },
    { id: 'letter',    extra: true, title: '팬레터 한 상자', text: '회사로 팬레터가 한 상자 도착했어요.', mood: 10, affinity: 1, line: '하나하나 다 읽을 거야.' },
    { id: 'challenge', extra: true, title: '챌린지 유행',    text: '춤 챌린지 영상이 유행하고 있어요.',   fans: 6000, per: { perf: 400 }, line: '다들 따라 하더라!' }
  ],
  coldLine: '콜록... 오늘은 쉴게.'
};

// 도전과제 12개 [기획 제안 38]. 판을 넘어 남습니다(도감과 같이). 글은 임시
window.DATA.achievements = [
  { id: 'first1',   name: '첫 1위',       desc: '컴백 무대에서 1위' },
  { id: 'concert',  name: '단독 콘서트',  desc: '처음으로 단독 콘서트' },
  { id: 'million',  name: '팬 100만',     desc: '팬이 100만 명' },
  { id: 'grand',    name: '대상',         desc: '연말 시상식에서 올해의 가수상' },
  { id: 'awards6',  name: '상 여섯',      desc: '서로 다른 상 여섯 가지 (여러 판을 합쳐도 돼요)' },
  { id: 'safe',     name: '무사히 5년',   desc: '앓지도 번아웃도 없이 엔딩' },
  { id: 'allSched', name: '스케줄 모두',  desc: '한 판에 모든 스케줄을 한 번씩' },
  { id: 'great10',  name: '별 셋 열 번',  desc: '한 판에 대성공 10번' },
  { id: 'oneWell',  name: '한 우물',      desc: '한 능력을 1000까지' },
  { id: 'perfect',  name: '완벽한 무대',  desc: '컴백 미니게임에서 신호 다섯 번 모두 맞춤' },
  { id: 'half',     name: '엔딩 절반',    desc: '엔딩 11개를 만나기' },
  { id: 'allEnd',   name: '엔딩 모두',    desc: '엔딩 22개를 모두 만나기' }
];

// 컴백 무대 미니게임 [기획 제안 26, 27]. 박자에 맞춰 누르는 포즈 신호 다섯 번, 15초 안팎
// 맞춘 수에 따라 무대 점수 -10% ~ +10% (다섯 번 다 맞추면 +10%, 하나도 못 맞추면 -10%). 타이틀에서 끌 수 있고, 끄면 늘 0%
window.DATA.minigame = { signals: 5, first: 2000, gap: 2600, approach: 1100, window: 230, outro: 1500, bonus: 0.1 };
