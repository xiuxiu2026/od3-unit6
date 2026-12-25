(function () {
  'use strict';

  const DATA = window.OD_DATA;
  if (!DATA) return;

  const STATIC_MODE = !!window.OD_STATIC_MEDIA;

  const SECTIONS = [
    { id: 'warmup', no: 1, en: 'Get Ready', zh: '热身词汇' },
    { id: 'reading', no: 2, en: 'Reading', zh: '阅读' },
    { id: 'understand', no: 3, en: 'Understand', zh: '理解练习' },
    { id: 'grammar', no: 4, en: 'Grammar', zh: '语法' },
    { id: 'listening', no: 5, en: 'Listening & Speaking', zh: '听说' },
    { id: 'wordstudy', no: 6, en: 'Word & Writing', zh: '语音与写作' },
    { id: 'wrapup', no: 7, en: 'Wrap Up', zh: '写诗工坊' },
    { id: 'tutor', no: '★', en: 'AI Tutor', zh: '外教陪聊', optional: true }
  ];

  const STATE_KEY = 'od3-unit6-state';

  const DEFAULT_STATE = {
    savedAt: 0,
    progress: {},
    comp: { A: {}, B: null, C: {} },
    grammar: { E: null, matching: {}, practice: { mastered: [], mistakes: {} } },
    listening: { matches: {}, B: {} },
    wordStudy: { syllables: {}, sentences: [] },
    wrapUp: { answers: {}, poems: [] },
    chat: [],
    settings: { voiceOn: true },
    studio: {
      type: 'acrostic',
      title: '',
      acrosticTopic: 'SUN',
      acroLines: {},
      cinquain: { l1: '', l2: '', l3: '', l4: '', l5: '' },
      haiku: { h1: '', h2: '', h3: '' },
      why: ''
    }
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function mergeState(raw) {
    const d = clone(DEFAULT_STATE);
    if (!raw || typeof raw !== 'object') return d;
    d.savedAt = raw.savedAt || 0;
    d.progress = Object.assign({}, raw.progress || {});
    d.comp = {
      A: Object.assign({}, raw.comp && raw.comp.A),
      B: raw.comp && raw.comp.B !== undefined ? raw.comp.B : null,
      C: Object.assign({}, raw.comp && raw.comp.C)
    };
    d.grammar = {
      E: raw.grammar && raw.grammar.E !== undefined ? raw.grammar.E : null,
      matching: Object.assign({}, raw.grammar && raw.grammar.matching),
      practice: {
        mastered: (raw.grammar && raw.grammar.practice && raw.grammar.practice.mastered) ? raw.grammar.practice.mastered.slice() : [],
        mistakes: Object.assign({}, raw.grammar && raw.grammar.practice && raw.grammar.practice.mistakes)
      }
    };
    d.listening = {
      matches: Object.assign({}, raw.listening && raw.listening.matches),
      B: Object.assign({}, raw.listening && raw.listening.B)
    };
    d.wordStudy = {
      syllables: Object.assign({}, raw.wordStudy && raw.wordStudy.syllables),
      sentences: (raw.wordStudy && raw.wordStudy.sentences) ? raw.wordStudy.sentences.slice() : []
    };
    d.wrapUp = {
      answers: Object.assign({}, raw.wrapUp && raw.wrapUp.answers),
      poems: (raw.wrapUp && raw.wrapUp.poems) ? raw.wrapUp.poems.slice() : []
    };
    d.chat = (raw.chat || []).slice();
    d.settings = Object.assign({ voiceOn: true }, raw.settings || {});
    const s = raw.studio || {};
    d.studio = {
      type: s.type || 'acrostic',
      title: s.title || '',
      acrosticTopic: s.acrosticTopic !== undefined ? s.acrosticTopic : 'SUN',
      acroLines: Object.assign({}, s.acroLines || {}),
      cinquain: Object.assign({ l1: '', l2: '', l3: '', l4: '', l5: '' }, s.cinquain || {}),
      haiku: Object.assign({ h1: '', h2: '', h3: '' }, s.haiku || {}),
      why: s.why || ''
    };
    return d;
  }

  let state = clone(DEFAULT_STATE);
  let currentSection = 'warmup';
  let saveTimer = null;

  function persist() {
    state.savedAt = Date.now();
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {}
    clearTimeout(saveTimer);
    if (STATIC_MODE) return;
    saveTimer = setTimeout(function () {
      fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      }).catch(function () {});
    }, 500);
  }

  async function initState() {
    let local = null;
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) local = mergeState(JSON.parse(raw));
    } catch (e) {}
    if (local) state = local;
    if (STATIC_MODE) return;
    let serverState = null;
    try {
      const r = await fetch('/api/state');
      if (r.ok) serverState = await r.json();
    } catch (e) {}
    if (serverState && (serverState.savedAt || 0) > (state.savedAt || 0)) {
      state = mergeState(serverState);
      try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {}
    } else if (state.savedAt && !serverState) {
      persist();
    }
  }

  /* ---------------- helpers ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------------- glossary ---------------- */
  const GLOSSARY = {};
  DATA.vocab.forEach(function (v) { GLOSSARY[v.word.toLowerCase()] = { say: v.word, def: v.def }; });
  DATA.wordsInContext.forEach(function (v) { GLOSSARY[v.word.toLowerCase()] = { say: v.word, def: v.def }; });
  Object.assign(GLOSSARY, {
    observes: { say: 'observes', def: DATA.wordsInContext[0].def },
    imagination: { say: 'imagination', def: 'The power to make pictures and new ideas in your mind. When you imagine, you use your imagination.' },
    verbs: { say: 'verbs', def: DATA.vocab[2].def },
    nouns: { say: 'nouns', def: DATA.vocab[3].def },
    adjectives: { say: 'adjectives', def: DATA.vocab[4].def },
    syllables: { say: 'syllables', def: DATA.vocab[5].def },
    letters: { say: 'letters', def: DATA.vocab[6].def }
  });
  const GLOSS_KEYS = Object.keys(GLOSSARY).sort(function (a, b) { return b.length - a.length; });
  const GLOSS_RE = new RegExp('\\b(' + GLOSS_KEYS.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\b', 'gi');

  function glossify(text) {
    const safe = esc(text);
    return safe.replace(GLOSS_RE, function (m) {
      const k = m.toLowerCase();
      if (!GLOSSARY[k]) return m;
      return '<span class="gloss" role="button" tabindex="0" data-gloss="' + k + '">' + m + '</span>';
    });
  }

  /* ---------------- speech & media ---------------- */
  let voices = [];
  let currentAudio = null;
  let mediaFiles = [];
  let mediaMap = {};
  let videoFile = null;
  let grammarVideo = null;

  function refreshVoices() {
    try { voices = ('speechSynthesis' in window) ? window.speechSynthesis.getVoices() : []; } catch (e) { voices = []; }
  }
  if ('speechSynthesis' in window) {
    refreshVoices();
    try { window.speechSynthesis.onvoiceschanged = refreshVoices; } catch (e) {}
    setTimeout(refreshVoices, 700);
  }
  function pickVoice() {
    if (!voices.length) refreshVoices();
    const en = voices.filter(function (v) { return /^en[-_]/i.test(v.lang || ''); });
    const prefer = ['Microsoft Aria', 'Microsoft Zira', 'Google US English', 'Samantha', 'Microsoft Jenny', 'Microsoft Guy', 'Microsoft David'];
    for (let i = 0; i < prefer.length; i++) {
      const f = en.find(function (v) { return (v.name || '').indexOf(prefer[i]) !== -1; });
      if (f) return f;
    }
    return en.find(function (v) { return /en[-_]US/i.test(v.lang || ''); }) || en[0] || null;
  }
  function stopSpeech() {
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function stopAudio() {
    if (currentAudio) { try { currentAudio.pause(); } catch (e) {} currentAudio = null; }
  }
  function speak(text, opts) {
    if (!('speechSynthesis' in window) || !text) return;
    opts = opts || {};
    stopSpeech();
    stopAudio();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = 'en-US';
    u.rate = opts.rate || 0.88;
    u.pitch = opts.pitch || 1;
    const v = pickVoice();
    if (v) u.voice = v;
    try { window.speechSynthesis.speak(u); } catch (e) {}
  }
  function hasTrack(track) { return !!mediaMap[track]; }
  function trackBtn(track, ttsLabel, fallbackText, extraClass) {
    const orig = hasTrack(track);
    return '<button type="button" class="btn small audio-btn' + (orig ? ' orig' : '') + (extraClass ? ' ' + extraClass : '') +
      '" data-track="' + esc(track) + '" data-say="' + esc(fallbackText || '') + '">' +
      (orig ? '▶ 原版音频 ' + esc(track) : '🔊 ' + esc(ttsLabel)) + '</button>';
  }
  function playTrack(track, fallbackText) {
    stopSpeech();
    stopAudio();
    const f = mediaMap[track];
    if (f) {
      let fellBack = false;
      const start = function (url, isFallback) {
        let failed = false;
        const a = new Audio(url);
        currentAudio = a;
        const fail = function () {
          if (failed) return;
          failed = true;
          if (!isFallback && f.fallbackUrl && !fellBack) {
            fellBack = true;
            start(f.fallbackUrl, true);
          } else if (fallbackText) {
            speak(fallbackText);
          }
        };
        a.addEventListener('error', fail, { once: true });
        a.play().catch(fail);
      };
      start(f.url, !f.fallbackUrl);
      return true;
    }
    if (fallbackText) speak(fallbackText);
    return false;
  }
  function videoTag(f) {
    const urls = [];
    if (f && f.url) urls.push(f.url);
    if (f && f.fallbackUrl) urls.push(f.fallbackUrl);
    return '<video controls playsinline preload="metadata">' + urls.map(function (u) {
      return '<source src="' + esc(u) + '" type="video/mp4">';
    }).join('') + '</video>';
  }
  async function loadMedia() {
    if (STATIC_MODE) {
      mediaFiles = (window.OD_STATIC_MEDIA.files || []).slice();
    } else {
      try {
        const r = await fetch('/api/media');
        const j = await r.json();
        mediaFiles = j.files || [];
      } catch (e) {
        mediaFiles = [];
      }
    }
    mediaMap = {};
    mediaFiles.forEach(function (f) { if (f.track && !mediaMap[f.track]) mediaMap[f.track] = f; });
    videoFile = mediaFiles.find(function (f) { return f.kind === 'video' && f.isBigQuestion; }) ||
      mediaFiles.find(function (f) { return f.kind === 'video'; }) || null;
    grammarVideo = mediaFiles.find(function (f) { return f.kind === 'video' && (f.videoId === 'grammar' || /grammar/i.test(f.name || '')); }) || null;
    const ms = document.getElementById('media-status');
    if (ms) {
      const audioCount = mediaFiles.filter(function (f) { return f.kind === 'audio'; }).length;
      const videoCount = mediaFiles.filter(function (f) { return f.kind === 'video'; }).length;
      const cloudCount = mediaFiles.filter(function (f) { return f.source === 'baidu'; }).length;
      if (mediaFiles.length) {
        ms.textContent = '原版媒体：' + audioCount + ' 个音频' + (videoCount ? ' + ' + videoCount + ' 个视频' : '') +
          (STATIC_MODE ? '（已内置）' : (cloudCount ? '（☁ 百度网盘在线播放，不占本地空间）' : ''));
        ms.classList.add('ok');
      } else {
        ms.classList.remove('ok');
        ms.textContent = STATIC_MODE
          ? '原版音频/视频缺失：请确认 media/od3 文件夹已随站点一起上传，当前使用浏览器语音朗读'
          : '原版音频/视频暂不可用：请检查百度网盘授权或把媒体放进 media 文件夹，当前使用浏览器语音朗读';
      }
    }
  }

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  function showToastHTML(html) {
    const el = document.getElementById('glossary-toast');
    if (!el) return;
    el.innerHTML = html + '<button type="button" class="gt-close" aria-label="Close">✕</button>';
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 6500);
    const close = el.querySelector('.gt-close');
    if (close) close.onclick = function () { el.hidden = true; clearTimeout(toastTimer); };
  }
  function showToast(word, def) {
    showToastHTML('<div><span class="gt-word">' + esc(word) + '</span> ' + esc(def) + '</div>');
  }
  function toastMsg(msg) {
    showToastHTML('<div>' + esc(msg) + '</div>');
  }

  /* ---------------- progress & nav ---------------- */
  function learningSections() { return SECTIONS.filter(function (s) { return !s.optional; }); }
  function updateProgressUI() {
    const list = learningSections();
    const done = list.filter(function (s) { return !!state.progress[s.id]; }).length;
    const txt = document.getElementById('progress-text');
    const fill = document.getElementById('progress-fill');
    if (txt) txt.textContent = done + ' / ' + list.length;
    if (fill) fill.style.width = (list.length ? (done / list.length) * 100 : 0) + '%';
  }
  function renderNav() {
    const nav = document.getElementById('nav');
    if (!nav) return;
    nav.innerHTML = SECTIONS.map(function (s) {
      const done = !!state.progress[s.id];
      const active = currentSection === s.id;
      return '<button type="button" class="nav-btn' + (active ? ' active' : '') + (done ? ' done' : '') + '" data-nav="' + s.id + '">' +
        '<span class="nav-no"><span>' + esc(s.no) + '</span></span>' +
        '<span class="nav-text"><strong>' + esc(s.en) + '</strong><small>' + esc(s.zh) + '</small></span></button>';
    }).join('');
    updateProgressUI();
  }
  function updateCompleteButtons() {
    $$('[data-complete]').forEach(function (btn) {
      const done = !!state.progress[btn.dataset.complete];
      btn.classList.toggle('done', done);
      btn.textContent = done ? '✓ 已完成' : '标记完成';
    });
  }
  function toggleComplete(id) {
    if (state.progress[id]) delete state.progress[id]; else state.progress[id] = true;
    persist();
    renderNav();
    updateCompleteButtons();
  }
  function autoComplete(id) {
    if (state.progress[id]) return;
    state.progress[id] = true;
    persist();
    renderNav();
    updateCompleteButtons();
  }
  function switchSection(id, instant) {
    currentSection = id;
    $$('.section').forEach(function (sec) { sec.classList.toggle('active', sec.dataset.section === id); });
    try { if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id); } catch (e) {}
    renderNav();
    if (!instant) {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    }
    if (id === 'tutor') {
      setTimeout(function () {
        const log = document.getElementById('chat-log');
        if (log) log.scrollTop = log.scrollHeight;
      }, 40);
    }
  }
  function sectionHead(no, en, zh, id, optional) {
    const done = !!state.progress[id];
    const btn = optional ? '' : '<button type="button" class="complete-btn' + (done ? ' done' : '') + '" data-complete="' + id + '">' + (done ? '✓ 已完成' : '标记完成') + '</button>';
    return '<div class="section-head"><div class="section-title"><span class="no">' + esc(no) + '</span><div><h2>' + esc(en) + '</h2><small>' + esc(zh) + '</small></div></div>' + btn + '</div>';
  }

  /* ---------------- hero ---------------- */
  function renderHero() {
    const m = DATA.meta;
    const hero = document.getElementById('hero');
    if (!hero) return;
    hero.innerHTML =
      '<span class="hero-kicker">Oxford Discover 3 · 2nd Edition · Unit 6</span>' +
      '<h1 class="hero-title">You Can Be a Poet<span class="bq">Big Question ' + m.bigQuestionNo + ': ' + esc(m.bigQuestion) + '</span></h1>' +
      '<p class="hero-sub">' + esc(m.theme) + ' · Reading: “' + esc(m.readingTitle) + '” · Grammar: Past Continuous and Simple Past · Writing: Action Verbs</p>' +
      '<div class="hero-badges"><span class="hero-badge">📖 Reading Strategy: ' + esc(m.readingStrategy) + '</span><span class="hero-badge">🎵 Rhyming Words</span><span class="hero-badge">✍️ Write Your Own Poem</span><span class="hero-badge">🎓 AI Tutor</span></div>';
  }

  /* ---------------- section 1: warmup ---------------- */
  function vocabCard(v) {
    return '<div class="vocab-card c-' + v.color + '" data-say="' + esc(v.word) + '" tabindex="0" role="button" aria-label="Hear ' + esc(v.word) + '">' +
      '<button type="button" class="icon-btn vc-say" data-say="' + esc(v.word) + '" aria-label="Play">🔊</button>' +
      '<div class="vc-emoji">' + (v.image ? '<img src="' + esc(v.image) + '" alt="' + esc(v.word) + '" loading="lazy">' : v.emoji) + '</div>' +
      '<div class="vc-word">' + esc(v.word) + '</div>' +
      '<div class="vc-pos">' + esc(v.pos) + (v.ipa ? ' · <span class="vc-ipa">' + esc(v.ipa) + '</span>' : '') + '</div>' +
      '<div class="vc-def">' + esc(v.def) + '</div>' +
      '<div class="vc-example">“<span data-say="' + esc(v.example) + '" role="button" tabindex="0">' + esc(v.example) + '</span>”</div></div>';
  }
  function contextCard(v) {
    return '<div class="context-card" data-say="' + esc(v.word) + '" role="button" tabindex="0">' +
      '<div class="cc-top"><span class="cc-emoji">' + v.emoji + '</span><div><div class="cc-word">' + esc(v.word) + '</div><div class="cc-pos">' + esc(v.pos) + '</div></div>' +
      '<button type="button" class="icon-btn" style="margin-left:auto" data-say="' + esc(v.word) + '" aria-label="Play">🔊</button></div>' +
      '<div class="cc-def">' + esc(v.def) + '</div>' +
      '<div class="cc-example">“<span data-say="' + esc(v.example) + '" role="button" tabindex="0">' + esc(v.example) + '</span>”</div></div>';
  }
  function renderWarmup() {
    const m = DATA.meta;
    const videoHtml = videoFile
      ? videoTag(videoFile)
      : '<div class="video-placeholder"><span class="big">🎬</span><p><b>Big Question 3 视频</b></p><p>原版视频暂不可用。请稍后刷新页面重试。</p></div>';
    const allWords = DATA.vocab.map(function (v) { return v.word; }).join(', ');
    return sectionHead(1, 'Get Ready', '热身词汇 · 看图片、听发音、猜词义', 'warmup') +
      '<div class="panel"><div class="bq-head"><span class="bq-pill">BIG QUESTION ' + m.bigQuestionNo + '</span><h2 class="bq-title">' + esc(m.bigQuestion) + '</h2></div>' +
      '<div class="bq-grid"><div class="video-wrap">' + videoHtml + '</div>' +
      '<div class="bq-side"><p class="bq-quote">“People write poems to share their ideas.”</p>' +
      '<p class="think-line" data-say="Watch the video. Think about the Big Question. Talk about it with a partner." role="button" tabindex="0"><b>💭 Think:</b> What do you think? Talk about it with a partner. <span>🔊</span></p>' +
      '<p class="think-line">Try to answer in a full sentence: <b>“I think people write poems because …”</b></p></div></div></div>' +

      '<div class="panel"><div class="row spread" style="margin-bottom:6px"><h3 class="panel-title">Get Ready · Words to Know <span class="tag">10 words</span></h3>' +
      trackBtn(m.tracks.vocab, '听全部单词', allWords) + '</div>' +
      '<p class="panel-sub">点单词卡片听发音，看图片和英文线索猜意思。这里特意<b>不给中文翻译</b>——靠上下文猜词，才是真本事。</p>' +
      '<div class="vocab-grid">' + DATA.vocab.map(vocabCard).join('') + '</div></div>' +

      '<div class="panel"><h3 class="panel-title">Words in Context <span class="tag">4 words</span></h3>' +
      '<p class="panel-sub">These words help you talk about poems. Tap a card to hear the word; tap the example to hear the sentence.</p>' +
      '<div class="context-grid">' + DATA.wordsInContext.map(contextCard).join('') + '</div></div>';
  }

  /* ---------------- section 2: reading ---------------- */
  function renderKind(k) {
    let body = '';
    if (k.id === 'acrostic') {
      const acroLines = k.acrostic.map(function (pair) {
        const restCls = pair[1] === 'ngelfish' ? 'acro-rest acro-was' : 'acro-rest';
        return '<div class="acro-line" data-say="' + esc(pair[0] + pair[1]) + '" role="button" tabindex="0"><span class="acro-letter">' + esc(pair[0]) + '</span><span class="' + restCls + '">' + esc(pair[1]) + '</span></div>';
      }).join('');
      const hearAll = k.acrostic.map(function (p) { return p[0] + p[1]; }).join(', ');
      body = '<ul class="how-list">' + k.how.map(function (x) { return '<li>' + glossify(x) + '</li>'; }).join('') + '</ul>' +
        '<div class="acrostic-box"><p class="example-note">' + esc(k.exampleTitle) + '</p>' +
        '<div class="row spread" style="align-items:flex-start"><div>' + acroLines + '</div>' +
        '<button type="button" class="btn small audio-btn" data-say="' + esc(hearAll) + '">🔊 Hear poem</button></div></div>';
    } else if (k.id === 'cinquain') {
      body = '<div class="cinquain-how">' + k.how.map(function (row) {
        return '<div class="ch-row"><div class="ch-label">' + esc(row.label) + '</div><div><div class="ch-rule">' + glossify(row.rule) + '</div>' +
          '<div class="ch-ex" data-say="' + esc(row.ex) + '" role="button" tabindex="0">' + glossify(row.ex) + ' <span>🔊</span></div></div></div>';
      }).join('') + '</div>';
    } else {
      body = '<div class="haiku-how">' + k.how.map(function (row) {
        return '<div class="haiku-row"><div class="haiku-rule"><span>' + esc(row.label) + '</span><span>' + esc(row.rule) + '</span></div>' +
          '<div class="haiku-ex" data-say="' + esc(row.ex) + '" role="button" tabindex="0">' + glossify(row.ex) + ' <span>🔊</span></div></div>';
      }).join('') + '</div>' + (k.outro ? '<p class="kind-intro">' + glossify(k.outro) + '</p>' : '');
    }
    return '<div class="kind-card ' + k.color + '">' +
      '<h3 class="kind-name">' + esc(k.name) + ' <button type="button" class="icon-btn" data-say="' + esc(k.name) + '" aria-label="Hear">🔊</button></h3>' +
      '<div class="kind-pronounce">' + esc(k.pronounce) + '</div>' +
      '<p class="kind-intro">' + glossify(k.intro) + '</p>' +
      '<div class="how-title">' + esc(k.howTitle) + '</div>' + body +
      '<div class="think-bubble" data-say="' + esc(k.think) + '" role="button" tabindex="0"><span class="tb-emoji">💭</span><div><b>Think</b> ' + esc(k.think) + ' <span>🔊</span></div></div></div>';
  }
  function renderReading() {
    const r = DATA.reading;
    const allText = [r.intro].concat(r.points.map(function (p) { return p.text; })).concat([r.outro]).join(' ');
    const article = '<div class="panel article-panel">' +
      '<div class="reading-banner"><div><h3 class="reading-title">' + esc(r.title) + '</h3>' +
      '<div class="reading-meta"><span class="meta-chip">Read</span><span class="meta-chip">Instructional Text · Nonfiction</span><span class="meta-chip">Strategy: ' + esc(r.strategy.name) + '</span></div></div>' +
      trackBtn(r.track, '朗读课文', allText) + '</div>' +
      '<div class="strategy-note"><b>' + esc(r.strategy.name) + ':</b> ' + esc(r.strategy.tip) + ' <span class="muted">（读的时候在脑海里“放电影”。）</span></div>' +
      '<div class="paragraph">' + glossify(r.intro) + '</div>' +
      '<div class="point-list">' + r.points.map(function (p) {
        return '<div class="point-item"><span class="point-no">' + p.n + '</span><div class="point-text">' + glossify(p.text) + '</div>' +
          '<button type="button" class="btn small audio-btn" data-say="' + esc(p.text) + '">🔊</button></div>';
      }).join('') + '</div>' +
      '<div class="paragraph" style="margin-bottom:0">' + glossify(r.outro) + '</div></div>';
    return sectionHead(2, 'Reading', '阅读 · You Can Be a Poet', 'reading') +
      article + '<div class="kinds-grid">' + r.kinds.map(renderKind).join('') + '</div>';
  }

  /* ---------------- section 3: understand ---------------- */
  let compChipSel = null;
  let compCResult = null;

  function renderCompA() {
    const A = DATA.comprehension.partA;
    return '<p class="instruction">' + esc(A.instruction) + ' <span class="zh">给每句话选出它描述的诗歌类型。</span></p><div>' +
      A.items.map(function (it) {
        const chosen = state.comp.A[it.id];
        const solved = chosen === it.answer;
        const opts = A.poemTypes.map(function (pt) {
          let cls = 'opt-btn';
          if (solved && pt.id === it.answer) cls += ' correct';
          else if (chosen === pt.id && !solved) cls += ' wrong';
          return '<button type="button" class="' + cls + '" data-a-item="' + it.id + '" data-a-choice="' + pt.id + '"' + (solved ? ' disabled' : '') + '>' + esc(pt.label) + '</button>';
        }).join('');
        return '<div class="comp-item"><div class="comp-sentence"><span class="n">' + it.id + '</span>' + glossify(it.text) + '</div><div class="opt-row">' + opts + '</div></div>';
      }).join('') + '</div>';
  }
  function refreshCompA() { const el = document.getElementById('comp-a-list'); if (el) el.innerHTML = renderCompA(); }

  function renderCompB() {
    const B = DATA.comprehension.partB;
    const sel = state.comp.B;
    const solved = sel === B.answer;
    return '<p class="instruction">' + esc(B.instruction) + ' <span class="zh">选出文章的主旨。</span></p><div class="b-options">' +
      B.options.map(function (opt, i) {
        let cls = 'b-option';
        if (sel === i) cls += ' selected';
        if (sel === i && i === B.answer) cls += ' correct';
        if (sel === i && i !== B.answer) cls += ' wrong';
        return '<button type="button" class="' + cls + '" data-b-index="' + i + '"' + (solved ? ' disabled' : '') + '><span class="box"></span><span>' + esc(String.fromCharCode(65 + i)) + '. ' + esc(opt) + '</span></button>';
      }).join('') + '</div>';
  }
  function refreshCompB() { const el = document.getElementById('comp-b-list'); if (el) el.innerHTML = renderCompB(); }

  function renderCompC() {
    const C = DATA.comprehension.partC;
    const vals = state.comp.C;
    const usedWords = Object.keys(vals).map(function (k) { return vals[k]; });
    const bank = '<div class="wordbank">' + C.bank.map(function (w) {
      const used = usedWords.indexOf(w) !== -1;
      const cls = 'wb-chip' + (compChipSel === w ? ' selected' : '') + (used ? ' used' : '');
      return '<button type="button" class="' + cls + '" data-c-chip="' + esc(w) + '">' + esc(w) + '</button>';
    }).join('') + '</div>';
    const items = C.items.map(function (it) {
      const val = vals[it.id] || '';
      let cls = 'blank-btn' + (val ? ' filled' : '');
      if (compCResult) {
        if (val === it.answer) cls += ' correct';
        else if (val) cls += ' wrong';
      }
      return '<div class="c-item"><span class="n">' + it.id + '</span><span>' + esc(it.before) + '</span>' +
        '<button type="button" class="' + cls + '" data-c-blank="' + it.id + '">' + (val ? esc(val) : '________') + '</button>' +
        '<span>' + esc(it.after) + '</span></div>';
    }).join('');
    let resultHtml = '';
    if (compCResult) {
      const good = compCResult.correct === C.items.length;
      resultHtml = '<div class="score-line ' + (good ? 'good' : 'bad') + '">' + (good ? '✓ All correct! 太棒了！' : '答对 ' + compCResult.correct + ' / ' + C.items.length + '，再检查一下红色的空。') + '</div>';
    }
    return '<p class="instruction">' + esc(C.instruction) + ' <span class="zh">先点上面的单词，再点句子里的空格。</span></p>' + bank + items +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-action="check-c">Check answers</button></div>' + resultHtml;
  }
  function refreshCompC() { const el = document.getElementById('comp-c-area'); if (el) el.innerHTML = renderCompC(); }

  function checkUnderstandDone() {
    const A = DATA.comprehension.partA.items.every(function (it) { return state.comp.A[it.id] === it.answer; });
    const B = state.comp.B === DATA.comprehension.partB.answer;
    const C = DATA.comprehension.partC.items.every(function (it) { return state.comp.C[it.id] === it.answer; });
    if (A && B && C) autoComplete('understand');
  }

  function renderUnderstand() {
    const c = DATA.comprehension;
    return sectionHead(3, 'Understand', '理解练习 · 课文理解 + 词汇', 'understand') +
      '<div class="panel"><div class="think-bubble" data-say="' + esc(c.think) + '" role="button" tabindex="0"><span class="tb-emoji">💭</span><div><b>Think</b> ' + esc(c.think) + ' <span>🔊</span></div></div></div>' +
      '<div class="panel"><h3 class="panel-title">A · Which kind of poem? <span class="tag">Comprehension</span></h3><div id="comp-a-list">' + renderCompA() + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">B · Main idea</h3><div id="comp-b-list">' + renderCompB() + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">C · Words in Context</h3><div id="comp-c-area">' + renderCompC() + '</div></div>';
  }

  /* ---------------- section 4: grammar ---------------- */
  let matchSel = null;
  let matchFeedback = null;
  let practiceRun = null;

  function renderGrammarE() {
    const E = DATA.grammar.exerciseE;
    const sel = state.grammar.E;
    const solved = sel === E.answer;
    const tokens = E.tokens.map(function (tok, i) {
      let cls = 'opt-btn';
      if (solved && i === E.answer) cls += ' correct';
      else if (!solved && sel === i) cls += ' wrong';
      return '<button type="button" class="' + cls + '" data-e-index="' + i + '"' + (solved ? ' disabled' : '') + '>' + esc(tok) + '</button>';
    }).join(' ');
    let fb = '';
    if (solved) fb = '<div class="practice-hint good">✓ ' + esc(E.explanation) + '</div>';
    else if (sel !== null) fb = '<div class="practice-hint bad">Not quite. Look for <b>was / were + verb-ing</b> — the action that was going on.</div>';
    return '<p class="instruction">' + esc(E.instruction) + ' <span class="zh">点出使用“过去进行时”的短语。</span></p>' +
      '<div class="practice-card"><div class="practice-sentence">' + tokens + '</div>' + fb + '</div>';
  }
  function refreshGrammarE() { const el = document.getElementById('grammar-e-area'); if (el) el.innerHTML = renderGrammarE(); }

  function renderMatching() {
    const m = DATA.grammar.matching;
    const matched = state.grammar.matching;
    const matchedRight = Object.keys(matched).map(function (k) { return matched[k]; });
    const left = m.left.map(function (l) {
      const done = !!matched[l.id];
      return '<button type="button" class="match-item' + (done ? ' matched' : '') + (matchSel === l.id ? ' selected' : '') + '" data-match-left="' + l.id + '"><span class="pair-no">' + l.id + '</span><span>' + esc(l.text) + '</span></button>';
    }).join('');
    const right = m.right.map(function (r, i) {
      const done = matchedRight.indexOf(r.id) !== -1;
      return '<button type="button" class="match-item' + (done ? ' matched' : '') + '" data-match-right="' + r.id + '"><span class="pair-no">' + 'abc'[i] + '</span><span>' + esc(r.text) + '</span></button>';
    }).join('');
    const fb = matchFeedback ? '<div class="practice-hint ' + (matchFeedback.ok ? 'good' : 'bad') + '" style="margin-top:10px">' + esc(matchFeedback.text) + '</div>' : '';
    return '<p class="instruction">' + esc(m.instruction) + ' <span class="zh">先点左边，再点右边。</span></p>' +
      '<div class="match-grid"><div class="match-col">' + left + '</div><div class="match-col">' + right + '</div></div>' + fb;
  }
  function refreshMatching() { const el = document.getElementById('match-area'); if (el) el.innerHTML = renderMatching(); }

  function checkGrammarDone() {
    const eOk = state.grammar.E === DATA.grammar.exerciseE.answer;
    const ans = DATA.grammar.matching.answers;
    const mOk = Object.keys(ans).every(function (k) { return state.grammar.matching[k] === ans[k]; });
    if (eOk && mOk) autoComplete('grammar');
  }

  function renderPracticeArea() {
    const total = DATA.grammar.practice.length;
    const mastered = state.grammar.practice.mastered.length;
    let body = '';
    if (practiceRun) {
      if (practiceRun.done) {
        body = '<div class="practice-summary"><div class="big-emoji">🎉</div><h4 style="margin:6px 0">全部掌握！</h4>' +
          '<p class="muted">本组完成 ' + practiceRun.total + ' 题，累计答错 ' + practiceRun.mistakes + ' 次。已掌握 ' + mastered + ' / ' + total + ' 题。</p>' +
          '<div class="row" style="justify-content:center"><button type="button" class="btn" data-action="practice-start" data-mode="challenge">再练一遍</button>' +
          '<button type="button" class="btn ghost" data-action="practice-start" data-mode="basic">练未掌握的</button></div></div>';
      } else {
        const id = practiceRun.queue[0];
        const item = DATA.grammar.practice.find(function (x) { return x.id === id; });
        const answered = practiceRun.answered;
        const opts = item.options.map(function (opt) {
          let cls = 'practice-opt';
          if (answered) {
            if (opt === item.answer) cls += ' correct';
            else if (opt === practiceRun.selected) cls += ' wrong';
          }
          return '<button type="button" class="' + cls + '" data-practice-opt="' + esc(opt) + '"' + (answered ? ' disabled' : '') + '>' + esc(opt) + '</button>';
        }).join('');
        let fb = '';
        if (answered && practiceRun.feedback) {
          const full = item.before + ' ' + item.answer + ' ' + item.after;
          fb = '<div class="practice-hint ' + (practiceRun.feedback.ok ? 'good' : 'bad') + '">' + esc(practiceRun.feedback.text) +
            (practiceRun.feedback.ok ? ' <button type="button" class="btn small audio-btn" data-say="' + esc(full) + '">🔊</button>' : '') + '</div>';
        }
        body = '<div class="practice-meta"><span>本组共 <b>' + practiceRun.total + '</b> 题 · 还剩 <b>' + practiceRun.queue.length + '</b> 题</span>' +
          '<span>已掌握 <b>' + mastered + '/' + total + '</b> · 答错 <b>' + practiceRun.mistakes + '</b> 次</span></div>' +
          '<div class="practice-card"><div class="practice-sentence">' + esc(item.before) + ' <span class="practice-blank">' + (answered ? esc(item.answer) : '______') + '</span> ' + esc(item.after) + '</div>' +
          '<div class="practice-opts">' + opts + '</div>' + fb + '</div>';
      }
    } else {
      body = '<div class="row"><button type="button" class="btn" data-action="practice-start" data-mode="basic">▶ 基础练习（跳过已掌握）</button>' +
        '<button type="button" class="btn soft" data-action="practice-start" data-mode="challenge">⚡ 加强练习（全部 10 题）</button></div>' +
        '<p class="small-text muted" style="margin-top:8px">已掌握 ' + mastered + ' / ' + total + ' 题。答错的题会排队再出现，直到做对为止。</p>';
    }
    const el = document.getElementById('practice-area');
    if (el) el.innerHTML = body;
  }

  function startPractice(mode) {
    let pool = DATA.grammar.practice.slice();
    if (mode === 'basic') {
      const un = pool.filter(function (it) { return state.grammar.practice.mastered.indexOf(it.id) === -1; });
      if (un.length) pool = un;
    }
    pool = shuffle(pool);
    practiceRun = {
      queue: pool.map(function (it) { return it.id; }),
      total: pool.length,
      mistakes: 0,
      answered: false,
      selected: null,
      feedback: null,
      done: false
    };
    renderPracticeArea();
  }

  function renderGrammar() {
    const g = DATA.grammar;
    const songAll = g.song.stanzas.map(function (st) { return st.join(' '); }).join(' ');
    return sectionHead(4, 'Grammar', '语法 · 过去进行时 + 一般过去时', 'grammar') +
      '<div class="panel"><div class="row spread"><h3 class="panel-title">🎵 Listen and sing along — ' + esc(g.song.title) + '</h3>' + trackBtn(g.song.track, '朗读歌词', songAll) + '</div>' +
      '<p class="panel-sub">Click any line to hear it.</p><div class="song-grid">' +
      g.song.stanzas.map(function (st) {
        return '<div class="stanza"><div class="song-line" data-say="' + esc(st[0]) + '" role="button" tabindex="0">' + esc(st[0]) + '</div>' +
          '<div class="song-line indent" data-say="' + esc(st[1]) + '" role="button" tabindex="0">' + esc(st[1]) + '</div></div>';
      }).join('') + '</div></div>' +

      '<div class="panel"><h3 class="panel-title">🎬 Grammar Video <span class="tag">Past Continuous and Simple Past</span></h3>' +
      (grammarVideo
        ? '<div class="video-wrap grammar-video">' + videoTag(grammarVideo) + '</div>' +
          '<p class="small-text muted" style="margin-top:8px">' + (STATIC_MODE ? '原版语法视频（在线播放）。' : '原版语法视频来自百度网盘，在线播放，不占本地空间。') + '</p>'
        : '<div class="notice">' + (STATIC_MODE ? '原版语法视频暂不可用：请确认 media/od3 文件夹已随站点一起上传。' : '原版语法视频暂不可用。请确认百度网盘授权（<code>~/.bypy/bypy.json</code>）正常后刷新页面。') + '</div>') +
      '</div>' +

      '<div class="panel"><h3 class="panel-title">E · Spot the past continuous</h3><div id="grammar-e-area">' + renderGrammarE() + '</div></div>' +

      '<div class="panel"><h3 class="panel-title">📘 Learn Grammar <span class="tag">Past Continuous and Simple Past</span></h3>' +
      '<div class="grammar-box">' +
      '<div class="formula"><span class="formula-part ongoing">What was going on = was / were + 动词-ing</span><span class="when-word">when</span><span class="formula-part happened">What happened = 动词过去式</span>' +
      '<div class="formula-caption"><span>过去进行时：当时正在做的事</span><span>一般过去时：突然发生的事</span></div></div>' +
      '<div class="example-sentence" data-say="I was walking to school this morning when I saw an orange butterfly." role="button" tabindex="0"><span class="hl-pc">I was walking to school this morning</span> <b>when</b> <span class="hl-sp">I saw an orange butterfly.</span> 🔊</div>' +
      '<div class="zh-notes">' +
      '<div class="zh-note-item"><b>1. 过去进行时：</b><span class="en">was / were + 动词-ing</span>，表示过去某一时刻“正在做”的事（What was going on）。</div>' +
      '<div class="zh-note-item"><b>2. 一般过去时：</b>用动词的过去式，表示过去“发生”的事（What happened）。</div>' +
      '<div class="zh-note-item"><b>3. when 的作用：</b>把两个动作连起来——一个长动作正在进行，突然被一个短动作打断；短动作用 when 引出，用一般过去时。</div>' +
      '<div class="zh-note-item"><b>4. was 还是 were：</b>I / he / she / it / 单数名词 → <span class="en">was</span>；you / we / they / 复数名词 → <span class="en">were</span>。</div>' +
      '<div class="zh-note-item"><b>5. 语序可以换：</b>When I saw an orange butterfly, I was walking to school this morning.（when 从句放前面时，后面加逗号。）</div>' +
      '<h4>常见错误</h4><div class="mistake-list">' +
      '<div class="mistake-item"><span class="x">✗ I were reading a book...</span> → <span class="v">✓ I was reading a book...</span></div>' +
      '<div class="mistake-item"><span class="x">✗ She was walk to school...</span> → <span class="v">✓ She was walking to school...</span></div>' +
      '<div class="mistake-item"><span class="x">✗ ... when I see a bird.</span> → <span class="v">✓ ... when I saw a bird.</span></div></div>' +
      '</div></div></div>' +

      '<div class="panel"><h3 class="panel-title">🧩 Match the sentence parts</h3><div id="match-area">' + renderMatching() + '</div></div>' +

      '<div class="panel"><h3 class="panel-title">🎯 Adaptive Practice <span class="tag">会的少做 · 不会的多练</span></h3>' +
      '<p class="panel-sub">Choose the correct form to complete each sentence. 答对的题会标记为“已掌握”，答错的题会再回来找你，直到全部做对。</p>' +
      '<div id="practice-area">' + '' + '</div></div>';
  }

  /* ---------------- section 5: listening & speaking ---------------- */
  let listenSel = null;
  let listenFeedback = null;

  function renderListeningA() {
    const l = DATA.listening.partA;
    const matched = state.listening.matches;
    const matchedRight = Object.keys(matched).map(function (k) { return matched[k]; });
    const left = l.left.map(function (w, i) {
      const done = !!matched[w];
      return '<button type="button" class="match-item' + (done ? ' matched' : '') + (listenSel === w ? ' selected' : '') + '" data-l-left="' + esc(w) + '"><span class="pair-no">' + (i + 1) + '</span><span>' + esc(w) + '</span></button>';
    }).join('');
    const right = l.right.map(function (w, i) {
      const done = matchedRight.indexOf(w) !== -1;
      return '<button type="button" class="match-item' + (done ? ' matched' : '') + '" data-l-right="' + esc(w) + '"><span class="pair-no">' + 'abcdefg'[i] + '</span><span>' + esc(w) + '</span></button>';
    }).join('');
    const fb = listenFeedback ? '<div class="practice-hint ' + (listenFeedback.ok ? 'good' : 'bad') + '" style="margin-top:10px">' + esc(listenFeedback.text) + '</div>' : '';
    return '<div class="listen-grid"><div><div class="listen-col-title">Left</div><div class="match-col">' + left + '</div></div>' +
      '<div><div class="listen-col-title">Right</div><div class="match-col">' + right + '</div></div></div>' + fb;
  }
  function refreshListeningA() { const el = document.getElementById('listen-a-area'); if (el) el.innerHTML = renderListeningA(); }

  function renderListeningB() {
    const B = DATA.listening.partB;
    const hasAudio = hasTrack(B.track);
    const audioRow = hasAudio
      ? '<div class="row" style="margin:8px 0 12px"><button type="button" class="btn" data-track="' + esc(B.track) + '" data-say="">▶ 播放原版音频 ' + esc(B.track) + '</button></div>'
      : '<div class="notice" style="margin:8px 0 12px">原版音频 <b>' + esc(B.track) + '</b> 暂不可用。请确认百度网盘授权正常（或把音频放进 <code>media</code> 文件夹后刷新）；当前可先用浏览器语音朗读完成这道听力。</div>';
    const people = '<div class="lb-people">' + B.people.map(function (p) { return '<span class="lb-person"><b>' + p.no + '</b>' + esc(p.name) + '</span>'; }).join('') + '</div>';
    const pictures = '<div class="lb-pictures">' + B.pictures.map(function (pic) {
      const val = state.listening.B[pic.id] || '';
      return '<div class="lb-picture"><div class="emoji">' + pic.emoji + '</div><div class="lbl">' + esc(pic.label) + '</div>' +
        '<input class="lb-no-input" type="number" min="1" max="4" inputmode="numeric" data-lb-pic="' + pic.id + '" value="' + esc(val) + '" aria-label="Number for ' + esc(pic.label) + '"></div>';
    }).join('') + '</div>';
    return '<p class="instruction">' + esc(B.instruction) + '</p>' + people + audioRow + pictures;
  }

  function renderListening() {
    const sp = DATA.speaking;
    const allDialogue = sp.dialogue.map(function (d) { return d.text.replace(/\.\.\./g, ''); }).join(' ');
    const learn = '<div class="learn-box"><h4>🔎 Learn · ' + esc(sp.learn.title) + '</h4><p>' + esc(sp.learn.intro) + '</p><div class="phrase-list">' +
      sp.learn.phrases.map(function (p) {
        return '<div class="phrase-card" data-say="' + esc(p) + '" role="button" tabindex="0"><span class="txt">' + esc(p) + '</span><span>🔊</span></div>';
      }).join('') + '</div></div>';
    const dialogue = '<div class="dialogue">' + sp.dialogue.map(function (d) {
      return '<div class="bubble-row ' + d.who + '"><span class="avatar">' + (d.who === 'boy' ? '🧒' : '👧') + '</span>' +
        '<button type="button" class="bubble" data-say="' + esc(d.text.replace(/\.\.\./g, '')) + '">' + esc(d.text) + '</button></div>';
    }).join('') + '</div>';
    const prompts = '<div class="prompt-grid">' + sp.practice.prompts.map(function (q) {
      return '<div class="prompt-card"><div class="qtext" data-say="' + esc(q) + '" role="button" tabindex="0">' + esc(q) + ' 🔊</div><div class="row">' +
        sp.practice.starts.map(function (st) {
          return '<button type="button" class="starter-chip" data-say="' + esc(st.replace(/\.\.\./g, '')) + '">' + esc(st) + '</button>';
        }).join('') +
        '<button type="button" class="btn small" data-action="ask-tutor" data-q="' + esc(q) + '">问 AI 老师</button></div></div>';
    }).join('') + '</div>';
    return sectionHead(5, 'Listening & Speaking', '听说 · 押韵词 + 询问观点', 'listening') +
      '<div class="panel"><div class="think-bubble" data-say="' + esc(DATA.listening.think) + '" role="button" tabindex="0"><span class="tb-emoji">💭</span><div><b>Think</b> ' + esc(DATA.listening.think) + ' <span>🔊</span></div></div></div>' +
      '<div class="panel"><div class="row spread" style="margin-bottom:4px"><h3 class="panel-title">A · Listening · Rhyming Words</h3>' +
      trackBtn(DATA.listening.partA.track, '读所有单词', DATA.listening.partA.left.concat(DATA.listening.partA.right).join(', ')) + '</div>' +
      '<p class="instruction">' + esc(DATA.listening.partA.instruction) + ' <span class="zh">先点左边一个词，再点右边和它押韵的词；点词本身可以听发音。</span></p>' +
      '<div id="listen-a-area">' + renderListeningA() + '</div></div>' +
      '<div class="panel"><div class="row spread" style="margin-bottom:4px"><h3 class="panel-title">B · Listening · Who wrote which poem?</h3></div>' +
      '<div id="listen-b-area">' + renderListeningB() + '</div></div>' +
      '<div class="panel"><div class="row spread" style="margin-bottom:10px"><h3 class="panel-title">C · Speaking · ' + esc(sp.learn.title) + '</h3>' + trackBtn(sp.track, '播放对话', allDialogue) + '</div>' +
      '<div class="speech-stage"><div>' + learn + '</div><div><p class="panel-sub" style="margin-bottom:8px">Click each speech bubble to hear it.</p>' + dialogue + '</div></div></div>' +
      '<div class="panel"><h3 class="panel-title">🗣️ Practice · Ask for opinions</h3><p class="instruction">' + esc(sp.practice.instruction) + ' <span class="zh">点问题听发音；想不出来怎么回答？点“问 AI 老师”。</span></p>' + prompts + '</div>';
  }

  /* ---------------- section 6: word study & writing study ---------------- */
  const sylShown = {};
  const sylWrong = {};
  let vbNoun = null;
  let vbVerb = null;
  let vbDraft = '';

  function renderSyllableGrid() {
    const ws = DATA.wordStudy.syllable;
    return ws.words.map(function (w) {
      const done = !!state.wordStudy.syllables[w.word];
      const showParts = done || !!sylShown[w.word];
      const wrong3 = sylWrong[w.word] === 3;
      const wrong4 = sylWrong[w.word] === 4;
      return '<div class="syl-card' + (done ? ' syl-word-card-done' : '') + '">' +
        '<div class="syl-head"><span class="syl-word" data-say="' + esc(w.word) + '" role="button" tabindex="0">' + esc(w.word) + ' 🔊</span>' +
        '<button type="button" class="ghost-btn" data-action="toggle-parts" data-word="' + esc(w.word) + '">' + (showParts ? '隐藏拆分' : '拆分') + '</button></div>' +
        '<div class="syl-parts' + (showParts ? ' show' : '') + '">' + w.parts.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</div>' +
        '<div class="syl-actions">' +
        '<button type="button" class="syl-count-btn' + (wrong3 ? ' wrong' : '') + '" data-action="syl-answer" data-word="' + esc(w.word) + '" data-count="3"' + (done ? ' disabled' : '') + '>3 syllables</button>' +
        '<button type="button" class="syl-count-btn' + (wrong4 ? ' wrong' : '') + '" data-action="syl-answer" data-word="' + esc(w.word) + '" data-count="4"' + (done ? ' disabled' : '') + '>4 syllables</button>' +
        (done ? '<span class="small-text" style="color:#17794a;font-weight:700;align-self:center">✓ ' + w.count + ' syllables</span>' : '') +
        '</div></div>';
    }).join('');
  }
  function refreshSyllableGrid() {
    const el = document.getElementById('syllable-grid');
    if (el) el.innerHTML = renderSyllableGrid();
  }
  function checkWordStudyDone() {
    const all = DATA.wordStudy.syllable.words.every(function (w) { return !!state.wordStudy.syllables[w.word]; });
    if (all) autoComplete('wordstudy');
  }

  function makeBaseSentence() {
    const av = DATA.wordStudy.actionVerbs;
    const n = av.nouns.find(function (x) { return x.word === vbNoun; });
    if (!n || !vbVerb) return '';
    return 'The ' + n.word + ' ' + (n.plural ? 'are' : 'is') + ' ' + vbVerb + '.';
  }
  function renderVerbBuilder() {
    const av = DATA.wordStudy.actionVerbs;
    const nounChips = av.nouns.map(function (n) {
      return '<button type="button" class="word-chip' + (vbNoun === n.word ? ' selected' : '') + '" data-vb-noun="' + esc(n.word) + '">' + esc(n.word) + '</button>';
    }).join('');
    const verbChips = av.verbs.map(function (v) {
      return '<button type="button" class="word-chip' + (vbVerb === v ? ' selected' : '') + '" data-vb-verb="' + esc(v) + '">' + esc(v) + '</button>';
    }).join('');
    const base = vbDraft || makeBaseSentence();
    return '<div class="verb-builder">' +
      '<div class="verb-box"><h5>Choose a noun</h5><div class="word-chips">' + nounChips + '</div></div>' +
      '<div class="verb-box"><h5>Choose an action verb</h5><div class="word-chips">' + verbChips + '</div></div></div>' +
      '<div class="builder-area"><div class="builder-preview">' + (base ? esc(base) : '<span class="muted">Pick one word from each box ☝️</span>') + '</div>' +
      ((vbNoun || vbVerb) ? '<input id="vb-input" class="builder-edit" type="text" value="' + esc(vbDraft) + '" placeholder="Make it more creative: add words like around the flowers...">' : '') +
      '<div class="builder-actions"><button type="button" class="btn" data-action="save-sentence"' + (base ? '' : ' disabled') + '>💾 Add to my sentences</button>' +
      '<button type="button" class="btn ghost small" data-action="clear-builder">Clear</button></div></div>';
  }
  function refreshVB() {
    const area = document.getElementById('vb-area');
    if (area) area.innerHTML = renderVerbBuilder();
  }
  function renderSavedSentences() {
    const arr = state.wordStudy.sentences;
    if (!arr.length) return '<p class="small-text muted" style="margin-top:10px">写好的句子会保存在这里。</p>';
    return '<h4 style="margin:12px 0 4px;font-size:14px">My Sentences</h4>' + arr.map(function (s) {
      return '<div class="saved-item"><span class="txt">' + esc(s.text) + '</span>' +
        '<button type="button" class="icon-btn" data-say="' + esc(s.text) + '" aria-label="Play">🔊</button>' +
        '<button type="button" class="del" data-action="sentence-delete" data-id="' + esc(s.id) + '" aria-label="Delete">✕</button></div>';
    }).join('');
  }
  function refreshSavedSentences() {
    const el = document.getElementById('vb-saved');
    if (el) el.innerHTML = renderSavedSentences();
  }

  function renderWordStudy() {
    const ws = DATA.wordStudy.syllable;
    const av = DATA.wordStudy.actionVerbs;
    return sectionHead(6, 'Word & Writing', '语音与写作 · 音节 + 动作动词', 'wordstudy') +
      '<div class="panel"><div class="row spread" style="margin-bottom:4px"><h3 class="panel-title">🔤 Word Study · Syllables</h3>' +
      trackBtn(ws.track, '读单词', ws.words.map(function (w) { return w.word; }).join(', ')) + '</div>' +
      '<div class="learn-box" style="margin-bottom:12px"><h4>Learn · Syllables</h4><p>Large words can have many syllables. When you say each word slowly, you can hear the syllables more clearly. Example: in · ter · est · ing (4 syllables).</p></div>' +
      '<p class="instruction">' + esc(ws.instruction) + ' <span class="zh">点单词听发音；点“拆分”看音节；再判断它是 3 个还是 4 个音节。</span></p>' +
      '<div class="syllable-grid" id="syllable-grid">' + renderSyllableGrid() + '</div></div>' +

      '<div class="panel"><h3 class="panel-title">✏️ Writing Study · Action Verbs</h3>' +
      '<div class="learn-box"><h4>Learn · Action Verbs</h4><p>' + esc(av.learnText) + '</p><div class="phrase-list">' +
      av.learnExamples.map(function (ex) {
        return '<div class="phrase-card" data-say="' + esc(ex) + '" role="button" tabindex="0"><span class="txt">' + esc(ex) + '</span><span>🔊</span></div>';
      }).join('') + '</div></div>' +
      '<p class="instruction" style="margin-top:14px">' + esc(av.instruction) + ' <span class="zh">从左右两框各选一个词，再改成更生动的句子。</span></p>' +
      '<div id="vb-area">' + renderVerbBuilder() + '</div>' +
      '<div class="saved-list" id="vb-saved">' + renderSavedSentences() + '</div>' +
      '<p class="small-text muted" style="margin-top:8px">Book example: “' + esc(av.example) + '”</p></div>';
  }

  /* ---------------- section 7: wrap up ---------------- */
  function getTopicLetters() {
    return ((state.studio.acrosticTopic || '').toUpperCase().match(/[A-Z]/g) || []);
  }
  function renderAcroFieldsInner() {
    const letters = getTopicLetters();
    if (!letters.length) return '<p class="small-text muted">Type a topic word with letters, e.g. SUN, HAWAII, FRIEND.</p>';
    return letters.map(function (L, i) {
      const val = state.studio.acroLines[i] || '';
      return '<div class="acro-field-row"><span class="acro-letter-badge">' + esc(L) + '</span>' +
        '<input type="text" data-acro-index="' + i + '" value="' + esc(val) + '" placeholder="A word or phrase starting with ' + esc(L) + '..."></div>';
    }).join('');
  }
  function countSyllablesWord(w) {
    if (!w) return 0;
    w = w.toLowerCase();
    if (w.length <= 3) return 1;
    w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const m = w.match(/[aeiouy]{1,2}/g);
    return m ? m.length : 1;
  }
  function countSyllables(text) {
    const words = String(text || '').toLowerCase().match(/[a-z']+/g) || [];
    return words.reduce(function (sum, w) { return sum + countSyllablesWord(w); }, 0);
  }
  function defaultStudioTitle(type) {
    return type === 'acrostic' ? 'My Acrostic Poem' : type === 'cinquain' ? 'My Cinquain Poem' : 'My Haiku';
  }
  function buildDraftPoem() {
    const type = state.studio.type;
    const title = (state.studio.title || '').trim() || defaultStudioTitle(type);
    let lines = [];
    let complete = false;
    if (type === 'acrostic') {
      const letters = getTopicLetters();
      const entries = letters.map(function (L, i) { return (state.studio.acroLines[i] || '').trim(); });
      lines = letters.map(function (L, i) { return L + entries[i]; });
      complete = letters.length > 0 && entries.every(Boolean);
    } else if (type === 'cinquain') {
      lines = ['l1', 'l2', 'l3', 'l4', 'l5'].map(function (k) { return (state.studio.cinquain[k] || '').trim(); });
      complete = lines.every(Boolean);
    } else {
      lines = ['h1', 'h2', 'h3'].map(function (k) { return (state.studio.haiku[k] || '').trim(); });
      complete = lines.every(Boolean);
    }
    return { type: type, title: title, lines: lines, why: (state.studio.why || '').trim(), complete: complete };
  }
  function updatePreview() {
    const box = document.getElementById('poem-preview');
    if (!box) return;
    const type = state.studio.type;
    const title = (state.studio.title || '').trim() || defaultStudioTitle(type);
    let html = '<div class="preview-title">My Poem Preview</div><div class="preview-poem-title">' + esc(title) + '</div>';
    if (type === 'acrostic') {
      const letters = getTopicLetters();
      if (!letters.length) html += '<div class="preview-empty">Type a topic word to start your acrostic poem.</div>';
      else {
        html += letters.map(function (L, i) {
          const line = (state.studio.acroLines[i] || '').trim();
          return '<div class="preview-line"><span class="pl-letter">' + esc(L) + '</span>' + (line ? esc(line) : '<span class="preview-empty">…</span>') + '</div>';
        }).join('');
      }
    } else if (type === 'cinquain') {
      const vals = ['l1', 'l2', 'l3', 'l4', 'l5'].map(function (k) { return state.studio.cinquain[k] || ''; });
      if (vals.every(function (v) { return !v.trim(); })) html += '<div class="preview-empty">Fill in the five lines to see your cinquain.</div>';
      else html += vals.map(function (v) { return '<div class="preview-line">' + (v.trim() ? esc(v) : '<span class="preview-empty">…</span>') + '</div>'; }).join('');
    } else {
      const vals = [state.studio.haiku.h1 || '', state.studio.haiku.h2 || '', state.studio.haiku.h3 || ''];
      const targets = [5, 7, 5];
      if (vals.every(function (v) { return !v.trim(); })) html += '<div class="preview-empty">Write three lines: 5 syllables, 7 syllables, 5 syllables.</div>';
      else html += vals.map(function (v, i) {
        const c = countSyllables(v);
        const ok = c === targets[i];
        return '<div class="preview-line">' + (v.trim() ? esc(v) : '<span class="preview-empty">…</span>') + '<span class="syll-count ' + (ok ? 'ok' : 'off') + '">' + c + '/' + targets[i] + '</span></div>';
      }).join('');
    }
    if ((state.studio.why || '').trim()) html += '<div class="preview-why">' + esc(state.studio.why.trim()) + '</div>';
    box.innerHTML = html;
  }
  function updateHaikuCounts() {
    [1, 2, 3].forEach(function (n, i) {
      const key = 'h' + n;
      const el = $('[data-haiku="' + key + '"]');
      const badge = document.getElementById('haiku-count-' + i);
      if (!el || !badge) return;
      const target = [5, 7, 5][i];
      const c = countSyllables(el.value);
      badge.textContent = c + ' / ' + target;
      badge.className = 'syll-count ' + (c === target ? 'ok' : 'off');
    });
  }
  function renderStudio() {
    const type = state.studio.type;
    const tabs = [['acrostic', 'Acrostic 藏头诗'], ['cinquain', 'Cinquain 五行诗'], ['haiku', 'Haiku 俳句']].map(function (t) {
      return '<button type="button" class="studio-tab' + (type === t[0] ? ' active' : '') + '" data-action="writing-type" data-type="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    let fields = '';
    if (type === 'acrostic') {
      fields = '<div class="field"><label>Topic word (letters only)</label><input id="acro-topic" type="text" value="' + esc(state.studio.acrosticTopic) + '" placeholder="e.g. SUN" autocomplete="off" spellcheck="false"></div>' +
        '<div class="acro-fields" id="acro-fields">' + renderAcroFieldsInner() + '</div>';
    } else if (type === 'cinquain') {
      const rows = [
        ['l1', 'Line 1 · One noun (the topic word)', 'Snow'],
        ['l2', 'Line 2 · Two adjectives', 'Cold, silent'],
        ['l3', 'Line 3 · Three action verbs ending in -ing', 'Falling, dancing, glittering'],
        ['l4', 'Line 4 · A sentence about the topic', 'Tiny snowflakes kiss my nose.'],
        ['l5', 'Line 5 · One new noun similar to the topic', 'Crystals']
      ];
      fields = rows.map(function (r) {
        return '<div class="field"><label>' + esc(r[1]) + '</label><input type="text" data-cinq="' + r[0] + '" value="' + esc(state.studio.cinquain[r[0]] || '') + '" placeholder="' + esc(r[2]) + '"></div>';
      }).join('');
    } else {
      const targets = [5, 7, 5];
      const phs = ['Summer sings hello', 'A robin hops through the grass', 'Looking for a worm'];
      fields = [1, 2, 3].map(function (n, i) {
        const k = 'h' + n;
        const c = countSyllables(state.studio.haiku[k] || '');
        return '<div class="field"><label>Line ' + n + ' · ' + targets[i] + ' syllables <span class="syll-count ' + (c === targets[i] ? 'ok' : 'off') + '" id="haiku-count-' + i + '">' + c + ' / ' + targets[i] + '</span></label>' +
          '<input type="text" data-haiku="' + k + '" value="' + esc(state.studio.haiku[k] || '') + '" placeholder="' + phs[i] + '"></div>';
      }).join('');
    }
    return '<div class="panel"><h3 class="panel-title">✍️ Writing Studio · 写一首自己的诗 <span class="tag">Writing Process · Step 1–2</span></h3>' +
      '<p class="panel-sub">Choose a poem type, follow the rules, then write a short paragraph telling why you wrote it.</p>' +
      '<div class="studio"><div class="studio-tabs">' + tabs + '</div><div class="studio-grid"><div>' + fields +
      '<div class="field"><label>Title</label><input id="studio-title" type="text" value="' + esc(state.studio.title) + '" placeholder="e.g. My Sun Poem"></div>' +
      '<div class="field"><label>Why I wrote it · 1–4 sentences</label><textarea id="studio-why" placeholder="I chose the topic word ... because ...">' + esc(state.studio.why) + '</textarea></div>' +
      '<div class="studio-actions"><button type="button" class="btn" data-action="save-poem">💾 Save my poem</button>' +
      '<button type="button" class="btn soft" data-action="read-draft">🔊 Read aloud</button></div></div>' +
      '<div class="preview-box" id="poem-preview"></div></div></div></div>';
  }
  function refreshStudio() {
    const el = document.getElementById('studio-wrap');
    if (el) el.innerHTML = renderStudio();
    updatePreview();
  }
  function renderWorksInner() {
    const arr = state.wrapUp.poems;
    if (!arr.length) return '<p class="small-text muted">还没有保存的诗。写好一首诗，它就会出现在这里。</p>';
    return arr.map(function (p) {
      return '<div class="work-card"><div class="work-head"><div><span class="work-title">' + esc(p.title) + '</span><span class="work-type">' + esc(p.typeLabel) + '</span>' +
        '<div class="small-text muted">' + esc(p.date || '') + '</div></div>' +
        '<div class="work-actions"><button type="button" class="icon-btn" data-action="poem-read" data-id="' + esc(p.id) + '" title="Read aloud">🔊</button>' +
        '<button type="button" class="del" data-action="poem-delete" data-id="' + esc(p.id) + '" title="Delete" style="border:0;background:#fff0f0;color:#b62f2f;width:28px;height:28px;border-radius:50%;cursor:pointer">✕</button></div></div>' +
        '<div class="work-body">' + esc(p.lines.join('\n')) + '</div>' +
        '<div class="work-why">' + esc(p.why) + '</div></div>';
    }).join('');
  }
  function refreshWorks() {
    const el = document.getElementById('works-list');
    if (el) el.innerHTML = renderWorksInner();
  }
  function renderWrapUp() {
    const w = DATA.wrapUp.writing;
    const sample = '<div class="panel"><h3 class="panel-title">📖 Read · Sara\'s Cinquain Poem</h3>' +
      '<p class="panel-sub">' + esc(w.intro) + '</p>' +
      '<div class="sara-grid"><div class="cinquain-sample"><div class="csq-sun">☀️</div>' +
      w.cinquain.map(function (row) {
        return '<div class="csq-row"><div class="csq-label">' + esc(row.label) + '</div><div class="csq-value" data-say="' + esc(row.value) + '" role="button" tabindex="0">' + esc(row.value) + ' 🔊</div></div>';
      }).join('') +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn small audio-btn" data-say="Sun. Warm, bright. Shining, glowing, smiling. I like to play in the sun. Friend.">🔊 Hear the poem</button></div></div>' +
      '<div class="para-card"><h4 class="para-title">' + esc(w.paragraphTitle) + '</h4>' +
      '<div class="topic-sent" data-say="' + esc(w.topicSentence) + '" role="button" tabindex="0"><span class="para-tag topic">Topic sentence</span>' + esc(w.topicSentence) + '</div>' +
      w.supporting.map(function (s) {
        return '<div class="support-sent" data-say="' + esc(s) + '" role="button" tabindex="0"><span class="para-tag support">Supporting</span>' + esc(s) + '</div>';
      }).join('') +
      '<div class="row speak-all"><button type="button" class="btn small audio-btn" data-say="' + esc([w.topicSentence].concat(w.supporting).join(' ')) + '">🔊 Hear the paragraph</button></div></div></div></div>';

    const questions = '<div class="panel"><h3 class="panel-title">❓ Answer the questions</h3><p class="panel-sub">先自己说一说，再点 Show answer 对照。</p><div class="q-list" id="q-list">' +
      w.questions.map(function (q, i) {
        const shown = !!state.wrapUp.answers['q' + i];
        return '<div class="q-card"><div class="q-row"><div class="q-text"><span class="n">' + (i + 1) + '</span>' + esc(q.q) + '</div>' +
          '<button type="button" class="q-btn" data-action="reveal-answer" data-q="' + i + '">' + (shown ? '隐藏答案' : 'Show answer') + '</button></div>' +
          (shown ? '<div class="q-answer">' + esc(q.a) + ' <button type="button" class="icon-btn" data-say="' + esc(q.a) + '" aria-label="Play">🔊</button></div>' : '') + '</div>';
      }).join('') + '</div></div>';

    const learn = '<div class="panel"><div class="learn-grid">' +
      '<div class="learn-card"><h4>💡 ' + esc(w.learnTitle) + '</h4><ol>' + w.learnSteps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="learn-card pink-bg"><h4>🖊️ ' + esc(w.processTitle) + ' · ' + esc(w.processSubtitle) + '</h4><ul>' + w.processSteps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
      '</div></div>';

    const works = '<div class="panel"><h3 class="panel-title">📚 My Poems · 我的作品 <span class="tag">saved locally</span></h3>' +
      '<div class="works-list" id="works-list">' + renderWorksInner() + '</div></div>';

    return sectionHead(7, 'Wrap Up', '写作 · 读懂范文 + 写自己的诗', 'wrapup') +
      sample + questions + learn + '<div id="studio-wrap">' + renderStudio() + '</div>' + works;
  }

  /* ---------------- section 8: tutor ---------------- */
  const TUTOR_SYSTEM = 'You are a warm, patient English tutor for a young learner who is studying Oxford Discover 3 (2nd Edition), Unit 6: "Why do people write poems?" (Big Question 3). ' +
    'Keep the conversation strictly inside Unit 6 content: the reading "You Can Be a Poet"; three poem types (acrostic, cinquain, haiku); ' +
    'vocabulary: sentence, rhyming words, verb, noun, adjective, syllable, letter, robin, angelfish, snowflakes, observe, imagine, describe, exact; ' +
    'grammar: past continuous (was/were + verb-ing) and simple past with "when"; rhyming words; asking for opinions (Which ... do you like best? / What do you think of ...?); ' +
    'syllables; action verbs; writing a poem and a paragraph about why you wrote it. ' +
    'Rules: ' +
    '1. Speak mainly in simple English at an elementary level, with short sentences and common words. ' +
    '2. Always respond to the learner\'s idea first, then ask ONE short follow-up question to keep them talking. ' +
    '3. If the learner makes a grammar or word mistake, gently show the corrected full sentence, for example: We say: "I was reading a book when the phone rang." Can you say it with me? ' +
    '4. Encourage the learner to answer in complete sentences. ' +
    '5. If the learner asks what a word means, explain it in very simple English first, then add a short Chinese explanation in parentheses. ' +
    '6. Stay on Unit 6 topics. If the learner asks about something else, answer briefly and bring them back to Unit 6. ' +
    '7. Keep every reply under 70 words. Do not use markdown lists or emojis.';

  const GREETING = "Hi! I'm your Unit 6 tutor. Let's talk about poems! Which poem do you like best: acrostic, cinquain, or haiku?";
  let chatBusy = false;
  let recognition = null;
  let isListening = false;

  function renderChatLog() {
    const log = document.getElementById('chat-log');
    if (!log) return;
    let html = '';
    if (!state.chat.length) {
      html += '<div class="msg assistant"><span class="msg-avatar">🎓</span><div class="bubble-text">' + esc(GREETING) + '</div><button type="button" class="speak-reply" data-say="' + esc(GREETING) + '" title="朗读">🔊</button></div>';
    } else {
      html += state.chat.map(function (m) {
        const who = m.role === 'user' ? 'user' : (m.role === 'system' ? 'system' : 'assistant');
        const avatar = who === 'user' ? '🙂' : (who === 'system' ? '⚠️' : '🎓');
        const speakBtn = who === 'assistant' ? '<button type="button" class="speak-reply" data-say="' + esc(m.content) + '" title="朗读">🔊</button>' : '';
        return '<div class="msg ' + who + '"><span class="msg-avatar">' + avatar + '</span><div class="bubble-text">' + esc(m.content) + '</div>' + speakBtn + '</div>';
      }).join('');
    }
    log.innerHTML = html;
  }
  function scrollChat() {
    const log = document.getElementById('chat-log');
    if (log) log.scrollTop = log.scrollHeight;
  }
  function renderTutor() {
    const voiceOn = !!state.settings.voiceOn;
    const quick = [
      'Which poem do you like best?',
      "Can you explain the word 'syllable'?",
      "Let's practice 'was / were + -ing'.",
      'Quiz me on Unit 6 vocabulary.'
    ];
    return sectionHead('★', 'AI Tutor', '外教陪聊 · 只聊 Unit 6：诗、单词、语法', 'tutor', true) +
      (STATIC_MODE ? '<div class="notice" style="margin-bottom:12px">在线 iPad 版暂未开启 AI 陪聊（需要电脑端服务）。其余单词、阅读、语法、听力等练习都可以正常使用。</div>' : '') +
      '<div class="tutor-grid"><div class="chat-panel">' +
      '<div class="chat-head"><div class="who"><span class="bot-avatar">🎓</span><div><strong>Unit 6 Tutor</strong><small>DeepSeek · 引导说整句 · 纠错 · 用中文解释生词</small></div></div>' +
      '<label class="voice-toggle"><input type="checkbox" id="voice-toggle"' + (voiceOn ? ' checked' : '') + '> 🔈 自动朗读回复</label></div>' +
      '<div class="chat-log" id="chat-log"></div>' +
      '<form class="chat-input-row" id="chat-form"><button type="button" class="mic-btn" id="mic-btn" title="按一下说英语">🎤</button>' +
      '<textarea id="chat-input" rows="1" placeholder="Type in English... or tap 🎤 to speak"></textarea>' +
      '<button type="submit" class="btn send-btn" id="chat-send">Send</button></form></div>' +
      '<div class="chat-side"><div class="side-card"><h4>💡 聊什么？</h4><div class="quick-prompts">' +
      quick.map(function (q) {
        return '<button type="button" class="quick-chip" data-action="quick-prompt" data-q="' + esc(q) + '">“' + esc(q) + '”</button>';
      }).join('') + '</div></div>' +
      '<div class="side-card"><h4>🎯 Tutor 的小规则</h4><p>· 每次回答都尽量说完整句子<br>· 说错了它会帮你改对<br>· 不懂的词先用简单英文解释，再用中文补充<br>· 只聊 Unit 6 的诗、单词和语法</p>' +
      '<p class="ai-note">语音识别用的是浏览器自带功能（Chrome / Edge 支持较好）。如果没反应，可以直接打字。</p>' +
      '<button type="button" class="ghost-btn" data-action="clear-chat">清空聊天记录</button></div></div></div>';
  }
  async function sendTutorMessage(text) {
    text = (text || '').trim();
    if (!text || chatBusy) return;
    stopSpeech();
    if (STATIC_MODE) {
      state.chat.push({ role: 'user', content: text });
      if (state.chat.length > 60) state.chat = state.chat.slice(-60);
      state.chat.push({ role: 'system', content: '（在线 iPad 版暂未开启 AI 陪聊，其他练习都可以正常使用。）' });
      persist();
      renderChatLog();
      scrollChat();
      return;
    }
    chatBusy = true;
    state.chat.push({ role: 'user', content: text });
    if (state.chat.length > 60) state.chat = state.chat.slice(-60);
    persist();
    renderChatLog();
    const log = document.getElementById('chat-log');
    if (log) {
      const typing = document.createElement('div');
      typing.className = 'msg assistant typing';
      typing.id = 'typing-indicator';
      typing.innerHTML = '<span class="msg-avatar">🎓</span><div class="bubble-text"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>';
      log.appendChild(typing);
      scrollChat();
    }
    const sendBtn = document.getElementById('chat-send');
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = '...'; }
    try {
      const history = state.chat.filter(function (m) { return m.role === 'user' || m.role === 'assistant'; }).slice(-14);
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ system: TUTOR_SYSTEM, messages: history })
      });
      const data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
      const reply = (data.reply || '').trim() || 'Sorry, I could not answer. Please try again.';
      state.chat.push({ role: 'assistant', content: reply });
      persist();
      if (state.settings.voiceOn) speak(reply, { rate: 0.92 });
    } catch (err) {
      state.chat.push({ role: 'system', content: '（Tutor 暂时连接失败：' + (err && err.message ? err.message : err) + '）' });
      persist();
    } finally {
      chatBusy = false;
      const sb = document.getElementById('chat-send');
      if (sb) { sb.disabled = false; sb.textContent = 'Send'; }
      renderChatLog();
      scrollChat();
    }
  }
  function updateMicUI() {
    const mic = document.getElementById('mic-btn');
    if (mic) mic.classList.toggle('listening', isListening);
  }
  function toggleMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toastMsg('当前浏览器不支持语音识别，请用 Chrome / Edge，或直接打字。'); return; }
    if (isListening && recognition) { try { recognition.stop(); } catch (e) {} return; }
    recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = function () { isListening = true; updateMicUI(); };
    recognition.onend = function () { isListening = false; updateMicUI(); };
    recognition.onerror = function (ev) {
      isListening = false; updateMicUI();
      if (ev && ev.error === 'not-allowed') toastMsg('麦克风权限被拒绝，请在浏览器地址栏允许麦克风。');
    };
    recognition.onresult = function (ev) {
      const text = ev.results[0][0].transcript;
      sendTutorMessage(text);
    };
    try { recognition.start(); } catch (e) { isListening = false; updateMicUI(); }
  }

  /* ---------------- global actions ---------------- */
  function refreshQList() {
    const el = document.getElementById('q-list');
    if (!el) return;
    const w = DATA.wrapUp.writing;
    el.innerHTML = w.questions.map(function (q, i) {
      const shown = !!state.wrapUp.answers['q' + i];
      return '<div class="q-card"><div class="q-row"><div class="q-text"><span class="n">' + (i + 1) + '</span>' + esc(q.q) + '</div>' +
        '<button type="button" class="q-btn" data-action="reveal-answer" data-q="' + i + '">' + (shown ? '隐藏答案' : 'Show answer') + '</button></div>' +
        (shown ? '<div class="q-answer">' + esc(q.a) + ' <button type="button" class="icon-btn" data-say="' + esc(q.a) + '" aria-label="Play">🔊</button></div>' : '') + '</div>';
    }).join('');
  }
  function refreshListenB() { const el = document.getElementById('listen-b-area'); if (el) el.innerHTML = renderListeningB(); }

  function handleClick(e) {
    const target = e.target;

    const gloss = target.closest('.gloss');
    if (gloss) {
      const k = gloss.dataset.gloss;
      const g = GLOSSARY[k];
      if (g) { speak(g.say); showToast(g.say, g.def); }
      return;
    }

    const trackEl = target.closest('[data-track]');
    if (trackEl) {
      e.preventDefault();
      playTrack(trackEl.dataset.track, trackEl.dataset.say || '');
      return;
    }

    const sayEl = target.closest('[data-say]');
    if (sayEl) {
      const text = sayEl.dataset.say;
      if (text) speak(text);
      return;
    }

    const navBtn = target.closest('[data-nav]');
    if (navBtn) { switchSection(navBtn.dataset.nav); return; }

    const completeBtn = target.closest('[data-complete]');
    if (completeBtn) { toggleComplete(completeBtn.dataset.complete); return; }

    if (target.closest('#reset-btn')) {
      if (window.confirm('确定要清空 Unit 6 的进度、练习记录和写诗作品吗？')) {
        state = clone(DEFAULT_STATE);
        compChipSel = null; compCResult = null; matchSel = null; matchFeedback = null; practiceRun = null;
        listenSel = null; listenFeedback = null; vbNoun = null; vbVerb = null; vbDraft = '';
        persist();
        currentSection = 'warmup';
        renderAll();
        toastMsg('已重置本单元。');
      }
      return;
    }

    /* comprehension */
    const aBtn = target.closest('[data-a-item]');
    if (aBtn) {
      const itemId = Number(aBtn.dataset.aItem);
      const item = DATA.comprehension.partA.items.find(function (x) { return x.id === itemId; });
      if (!item || state.comp.A[itemId] === item.answer) return;
      state.comp.A[itemId] = aBtn.dataset.aChoice;
      persist();
      refreshCompA();
      checkUnderstandDone();
      return;
    }
    const bBtn = target.closest('[data-b-index]');
    if (bBtn) {
      const idx = Number(bBtn.dataset.bIndex);
      if (state.comp.B === DATA.comprehension.partB.answer) return;
      state.comp.B = idx;
      persist();
      refreshCompB();
      checkUnderstandDone();
      return;
    }
    const cChip = target.closest('[data-c-chip]');
    if (cChip) {
      const w = cChip.dataset.cChip;
      compChipSel = (compChipSel === w) ? null : w;
      compCResult = null;
      refreshCompC();
      return;
    }
    const cBlank = target.closest('[data-c-blank]');
    if (cBlank) {
      const id = Number(cBlank.dataset.cBlank);
      if (compChipSel) {
        const vals = state.comp.C;
        Object.keys(vals).forEach(function (k) { if (vals[k] === compChipSel) delete vals[k]; });
        state.comp.C[id] = compChipSel;
        compChipSel = null;
        compCResult = null;
        persist();
        refreshCompC();
      } else if (state.comp.C[id]) {
        delete state.comp.C[id];
        compCResult = null;
        persist();
        refreshCompC();
      } else {
        toastMsg('先点上面的单词，再点这个空格。');
      }
      return;
    }
    if (target.closest('[data-action="check-c"]')) {
      const C = DATA.comprehension.partC;
      let correct = 0;
      C.items.forEach(function (it) {
        if (state.comp.C[it.id] === it.answer) correct++;
        else if (state.comp.C[it.id]) {
          const buttons = $$('[data-c-chip]');
          /* keep custom feedback for blanks */
        }
      });
      compCResult = { correct: correct };
      refreshCompC();
      checkUnderstandDone();
      return;
    }

    /* grammar */
    const eBtn = target.closest('[data-e-index]');
    if (eBtn) {
      const idx = Number(eBtn.dataset.eIndex);
      if (state.grammar.E === DATA.grammar.exerciseE.answer) return;
      state.grammar.E = idx;
      persist();
      refreshGrammarE();
      checkGrammarDone();
      return;
    }
    const mlBtn = target.closest('[data-match-left]');
    if (mlBtn) {
      const id = mlBtn.dataset.matchLeft;
      if (state.grammar.matching[id]) return;
      matchSel = (matchSel === id) ? null : id;
      matchFeedback = null;
      refreshMatching();
      return;
    }
    const mrBtn = target.closest('[data-match-right]');
    if (mrBtn) {
      const rid = mrBtn.dataset.matchRight;
      const ans = DATA.grammar.matching.answers;
      const matchedValues = Object.keys(state.grammar.matching).map(function (k) { return state.grammar.matching[k]; });
      if (matchedValues.indexOf(rid) !== -1) return;
      if (!matchSel) {
        matchFeedback = { ok: false, text: '先点左边的一句话，再点右边。' };
        refreshMatching();
        return;
      }
      const leftItem = DATA.grammar.matching.left.find(function (l) { return l.id === matchSel; });
      const rightItem = DATA.grammar.matching.right.find(function (r) { return r.id === rid; });
      if (ans[matchSel] === rid) {
        state.grammar.matching[matchSel] = rid;
        const sentence = leftItem.text + ' ' + rightItem.text;
        matchFeedback = { ok: true, text: '✓ ' + sentence };
        matchSel = null;
        persist();
        refreshMatching();
        speak(sentence);
        checkGrammarDone();
      } else {
        matchFeedback = { ok: false, text: '✗ Not quite. Read both parts again and try another one.' };
        refreshMatching();
      }
      return;
    }
    const startBtn = target.closest('[data-action="practice-start"]');
    if (startBtn) { startPractice(startBtn.dataset.mode); return; }
    const pOpt = target.closest('[data-practice-opt]');
    if (pOpt) {
      const opt = pOpt.dataset.practiceOpt;
      const run = practiceRun;
      if (!run || run.answered || run.done) return;
      const item = DATA.grammar.practice.find(function (x) { return x.id === run.queue[0]; });
      if (!item) return;
      run.answered = true;
      run.selected = opt;
      const correct = (opt === item.answer);
      if (correct) {
        run.feedback = { ok: true, text: '✓ Correct! ' + item.before + ' ' + item.answer + ' ' + item.after };
        if (state.grammar.practice.mastered.indexOf(item.id) === -1) state.grammar.practice.mastered.push(item.id);
      } else {
        run.feedback = { ok: false, text: item.hint };
        state.grammar.practice.mistakes[item.id] = (state.grammar.practice.mistakes[item.id] || 0) + 1;
        run.mistakes++;
      }
      persist();
      renderPracticeArea();
      setTimeout(function () {
        if (practiceRun !== run) return;
        run.queue.shift();
        if (!correct) run.queue.push(item.id);
        run.answered = false; run.selected = null; run.feedback = null;
        if (run.queue.length === 0) {
          run.done = true;
          checkGrammarDone();
        }
        renderPracticeArea();
      }, correct ? 1700 : 2600);
      return;
    }

    /* listening */
    const lLeft = target.closest('[data-l-left]');
    if (lLeft) {
      const w = lLeft.dataset.lLeft;
      if (state.listening.matches[w]) { speak(w); return; }
      listenSel = (listenSel === w) ? null : w;
      listenFeedback = null;
      speak(w);
      refreshListeningA();
      return;
    }
    const lRight = target.closest('[data-l-right]');
    if (lRight) {
      const w = lRight.dataset.lRight;
      const matchedValues = Object.keys(state.listening.matches).map(function (k) { return state.listening.matches[k]; });
      if (matchedValues.indexOf(w) !== -1) { speak(w); return; }
      if (!listenSel) {
        listenFeedback = { ok: false, text: '先点左边的一个单词，再点右边和它押韵的词。' };
        refreshListeningA();
        return;
      }
      speak(w);
      const targetWord = DATA.listening.partA.pairs[listenSel];
      if (w === targetWord) {
        const prev = listenSel;
        state.listening.matches[prev] = w;
        listenSel = null;
        listenFeedback = { ok: true, text: '✓ ' + prev + ' ↔ ' + w + ' — they rhyme!' };
        persist();
        refreshListeningA();
        if (Object.keys(state.listening.matches).length === DATA.listening.partA.left.length) autoComplete('listening');
      } else {
        listenFeedback = { ok: false, text: '✗ ' + listenSel + ' and ' + w + ' do not rhyme. Try again!' };
        refreshListeningA();
      }
      return;
    }

    /* speaking -> tutor */
    const askTutor = target.closest('[data-action="ask-tutor"]');
    if (askTutor) {
      const q = askTutor.dataset.q;
      switchSection('tutor');
      setTimeout(function () { sendTutorMessage(q); }, 80);
      return;
    }

    /* word study */
    const toggleParts = target.closest('[data-action="toggle-parts"]');
    if (toggleParts) {
      const w = toggleParts.dataset.word;
      if (sylShown[w]) delete sylShown[w]; else sylShown[w] = true;
      refreshSyllableGrid();
      return;
    }
    const sylBtn = target.closest('[data-action="syl-answer"]');
    if (sylBtn) {
      const word = sylBtn.dataset.word;
      const count = Number(sylBtn.dataset.count);
      if (state.wordStudy.syllables[word]) return;
      const item = DATA.wordStudy.syllable.words.find(function (x) { return x.word === word; });
      if (!item) return;
      if (count === item.count) {
        state.wordStudy.syllables[word] = true;
        delete sylWrong[word];
        persist();
        refreshSyllableGrid();
        checkWordStudyDone();
      } else {
        sylWrong[word] = count;
        sylShown[word] = true;
        refreshSyllableGrid();
        setTimeout(function () { delete sylWrong[word]; refreshSyllableGrid(); }, 900);
      }
      return;
    }
    const vbNounBtn = target.closest('[data-vb-noun]');
    if (vbNounBtn) {
      const w = vbNounBtn.dataset.vbNoun;
      vbNoun = (vbNoun === w) ? null : w;
      vbDraft = makeBaseSentence();
      refreshVB();
      return;
    }
    const vbVerbBtn = target.closest('[data-vb-verb]');
    if (vbVerbBtn) {
      const v = vbVerbBtn.dataset.vbVerb;
      vbVerb = (vbVerb === v) ? null : v;
      vbDraft = makeBaseSentence();
      refreshVB();
      return;
    }
    if (target.closest('[data-action="save-sentence"]')) {
      const draft = (document.getElementById('vb-input') ? document.getElementById('vb-input').value : vbDraft) || '';
      const text = draft.trim();
      if (!text) return;
      state.wordStudy.sentences.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text: text });
      vbNoun = null; vbVerb = null; vbDraft = '';
      persist();
      refreshVB();
      refreshSavedSentences();
      toastMsg('已添加到 My Sentences 💾');
      return;
    }
    if (target.closest('[data-action="clear-builder"]')) {
      vbNoun = null; vbVerb = null; vbDraft = '';
      refreshVB();
      return;
    }
    const delSent = target.closest('[data-action="sentence-delete"]');
    if (delSent) {
      const id = delSent.dataset.id;
      state.wordStudy.sentences = state.wordStudy.sentences.filter(function (s) { return s.id !== id; });
      persist();
      refreshSavedSentences();
      refreshVB();
      return;
    }

    /* wrap up */
    const revealBtn = target.closest('[data-action="reveal-answer"]');
    if (revealBtn) {
      const idx = Number(revealBtn.dataset.q);
      const key = 'q' + idx;
      if (state.wrapUp.answers[key]) delete state.wrapUp.answers[key];
      else state.wrapUp.answers[key] = true;
      persist();
      refreshQList();
      return;
    }
    const typeBtn = target.closest('[data-action="writing-type"]');
    if (typeBtn) {
      state.studio.type = typeBtn.dataset.type;
      persist();
      refreshStudio();
      return;
    }
    if (target.closest('[data-action="read-draft"]')) {
      const d = buildDraftPoem();
      const parts = [d.title].concat(d.lines);
      if (d.why) parts.push(d.why);
      speak(parts.join('. '));
      return;
    }
    if (target.closest('[data-action="save-poem"]')) {
      const d = buildDraftPoem();
      if (!d.complete) { toastMsg('请先把诗的每一行写完。'); return; }
      if (!d.why) {
        toastMsg('别忘了写一小段 Why I wrote it（1–2 句也可以）。');
        const w = document.getElementById('studio-why');
        if (w) w.focus();
        return;
      }
      const typeLabel = d.type === 'acrostic' ? 'Acrostic' : d.type === 'cinquain' ? 'Cinquain' : 'Haiku';
      state.wrapUp.poems.unshift({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        type: d.type, typeLabel: typeLabel, title: d.title, lines: d.lines, why: d.why,
        date: new Date().toLocaleString('zh-CN')
      });
      state.studio.title = '';
      state.studio.why = '';
      state.studio.acroLines = {};
      state.studio.acrosticTopic = 'SUN';
      state.studio.cinquain = { l1: '', l2: '', l3: '', l4: '', l5: '' };
      state.studio.haiku = { h1: '', h2: '', h3: '' };
      persist();
      autoComplete('wrapup');
      refreshStudio();
      refreshWorks();
      toastMsg('已保存到 My Poems 🎉');
      return;
    }
    const readPoemBtn = target.closest('[data-action="poem-read"]');
    if (readPoemBtn) {
      const p = state.wrapUp.poems.find(function (x) { return x.id === readPoemBtn.dataset.id; });
      if (p) speak([p.title].concat(p.lines).concat([p.why]).join('. '));
      return;
    }
    const delPoemBtn = target.closest('[data-action="poem-delete"]');
    if (delPoemBtn) {
      state.wrapUp.poems = state.wrapUp.poems.filter(function (p) { return p.id !== delPoemBtn.dataset.id; });
      persist();
      refreshWorks();
      return;
    }

    /* tutor */
    const quickBtn = target.closest('[data-action="quick-prompt"]');
    if (quickBtn) { sendTutorMessage(quickBtn.dataset.q); return; }
    if (target.closest('[data-action="clear-chat"]')) {
      state.chat = [];
      persist();
      renderChatLog();
      return;
    }
  }

  function handleInput(e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'chat-input') {
      t.style.height = 'auto';
      t.style.height = Math.min(t.scrollHeight, 110) + 'px';
      return;
    }
    if (t.dataset && t.dataset.lbPic) {
      const id = t.dataset.lbPic;
      const v = t.value.trim();
      if (v) state.listening.B[id] = v; else delete state.listening.B[id];
      persist();
      return;
    }
    if (t.id === 'acro-topic') {
      state.studio.acrosticTopic = t.value;
      persist();
      const af = document.getElementById('acro-fields');
      if (af) af.innerHTML = renderAcroFieldsInner();
      updatePreview();
      return;
    }
    if (t.dataset && t.dataset.acroIndex !== undefined) {
      state.studio.acroLines[t.dataset.acroIndex] = t.value;
      persist();
      updatePreview();
      return;
    }
    if (t.dataset && t.dataset.cinq) {
      state.studio.cinquain[t.dataset.cinq] = t.value;
      persist();
      updatePreview();
      return;
    }
    if (t.dataset && t.dataset.haiku) {
      state.studio.haiku[t.dataset.haiku] = t.value;
      persist();
      updateHaikuCounts();
      updatePreview();
      return;
    }
    if (t.id === 'studio-title') {
      state.studio.title = t.value;
      persist();
      updatePreview();
      return;
    }
    if (t.id === 'studio-why') {
      state.studio.why = t.value;
      persist();
      updatePreview();
      return;
    }
    if (t.id === 'vb-input') {
      vbDraft = t.value;
      return;
    }
  }

  function attachDirectListeners() {
    const form = document.getElementById('chat-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const inp = document.getElementById('chat-input');
        const v = inp ? inp.value.trim() : '';
        if (inp) { inp.value = ''; inp.style.height = '44px'; }
        sendTutorMessage(v);
      });
    }
    const inp = document.getElementById('chat-input');
    if (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          const v = inp.value.trim();
          inp.value = '';
          inp.style.height = '44px';
          sendTutorMessage(v);
        }
      });
    }
    const vt = document.getElementById('voice-toggle');
    if (vt) {
      vt.addEventListener('change', function () {
        state.settings.voiceOn = vt.checked;
        persist();
        if (!vt.checked) stopSpeech();
      });
    }
    const mic = document.getElementById('mic-btn');
    if (mic) mic.addEventListener('click', toggleMic);
  }

  /* ---------------- render all ---------------- */
  function renderAll() {
    renderHero();
    renderNav();
    const host = document.getElementById('sections');
    if (!host) return;
    host.innerHTML =
      '<section class="section" data-section="warmup">' + renderWarmup() + '</section>' +
      '<section class="section" data-section="reading">' + renderReading() + '</section>' +
      '<section class="section" data-section="understand">' + renderUnderstand() + '</section>' +
      '<section class="section" data-section="grammar">' + renderGrammar() + '</section>' +
      '<section class="section" data-section="listening">' + renderListening() + '</section>' +
      '<section class="section" data-section="wordstudy">' + renderWordStudy() + '</section>' +
      '<section class="section" data-section="wrapup">' + renderWrapUp() + '</section>' +
      '<section class="section" data-section="tutor">' + renderTutor() + '</section>';
    compChipSel = null;
    compCResult = null;
    matchSel = null;
    matchFeedback = null;
    practiceRun = null;
    listenSel = null;
    listenFeedback = null;
    renderChatLog();
    renderPracticeArea();
    updatePreview();
    attachDirectListeners();
    switchSection(currentSection, true);
  }

  function init() {
    window.addEventListener('error', function (ev) {
      try {
        const host = document.getElementById('sections');
        if (host) {
          const info = 'JS Error: ' + (ev.message || '') + ' @ ' + (ev.filename || '') + ':' + (ev.lineno || '') + '\n' + ((ev.error && ev.error.stack) || '');
          host.innerHTML = '<pre style="white-space:pre-wrap;color:#b00;background:#fff;padding:14px;border-radius:12px">' + esc(info) + '</pre>';
        }
      } catch (e) {}
    });
    const hashId = (location.hash || '').replace('#', '');
    if (SECTIONS.some(function (s) { return s.id === hashId; })) currentSection = hashId;
    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const el = document.activeElement;
      if (!el || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'BUTTON') return;
      if (el.matches && el.matches('[data-say], .gloss, [data-nav], [data-gloss]')) {
        e.preventDefault();
        el.click();
      }
    });
    initState().then(function () {
      return loadMedia();
    }).then(function () {
      renderAll();
    }).catch(function (err) {
      const host = document.getElementById('sections');
      if (host) host.innerHTML = '<pre style="white-space:pre-wrap;color:#b00;background:#fff;padding:14px;border-radius:12px">JS Error: ' + esc(err && err.stack ? err.stack : err) + '</pre>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
