    const GOOGLE_CLIENT_ID = 'GOOGLE_CLIENT_ID_PLACEHOLDER'.replace('GOOGLE_CLIENT_ID_PLACEHOLDER', '1012588789183-htccs86asgg6ajgg5bcvao1qf6d55faa.apps.googleusercontent.com');

    // Не размещайте Telegram Bot Token во фронтенде.
    // Укажите серверный POST endpoint для HMAC-проверки полей Telegram (id, auth_date, hash и др.).
    // Если оставить пустым, привязка сохранится только локально на этом устройстве и не будет
    // считаться криптографически подтвержденной сервером.
    const TELEGRAM_AUTH_VERIFY_ENDPOINT = '';

    const ACCENT_THEMES = {
      cyan:    { hex: '#00f0ff', rgb: '0, 240, 255',   text: '#041014', glow: 'rgba(0, 240, 255, 0.36)',   soft: 'rgba(0, 240, 255, 0.14)' },
      purple:  { hex: '#a855f7', rgb: '168, 85, 247',  text: '#ffffff', glow: 'rgba(168, 85, 247, 0.42)',  soft: 'rgba(168, 85, 247, 0.16)' },
      crimson: { hex: '#ff2e7a', rgb: '255, 46, 122',  text: '#ffffff', glow: 'rgba(255, 46, 122, 0.4)',   soft: 'rgba(255, 46, 122, 0.15)' },
      emerald: { hex: '#10b981', rgb: '16, 185, 129',  text: '#03150e', glow: 'rgba(16, 185, 129, 0.38)',  soft: 'rgba(16, 185, 129, 0.15)' }
    };
    let currentAccentRgb = '0, 240, 255';

    function applyAccentTheme(key) {
      const theme = ACCENT_THEMES[key] || ACCENT_THEMES.cyan;
      const root = document.documentElement.style;
      root.setProperty('--accent', theme.hex);
      root.setProperty('--accent-rgb', theme.rgb);
      root.setProperty('--accent-text', theme.text);
      root.setProperty('--accent-glow', theme.glow);
      root.setProperty('--accent-soft', theme.soft);
      currentAccentRgb = theme.rgb;
      localStorage.setItem('cybersound_accent', key);
      document.querySelectorAll('.accent-swatch').forEach(btn => btn.classList.toggle('active', btn.dataset.accent === key));
    }

    const DEFAULT_LOGO_SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">' +
      '<rect width="96" height="96" rx="24" fill="#121218" stroke="#3a3a48" stroke-width="2"/>' +
      '<path d="M18 48h6M30 34v28M40 24v48M50 36v24M58 28h18v9H67v22h9v9H58z" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
      '</svg>'
    );
    ['headerLogoImg', 'authLogoImg'].forEach(id => {
      const img = document.getElementById(id);
      if (img) { img.src = DEFAULT_LOGO_SVG; img.onerror = () => { img.src = DEFAULT_LOGO_SVG; }; }
    });

    function showToast(message, icon = '✦') {
      const container = document.getElementById('toastContainer');
      if (!container) return;
      const el = document.createElement('div');
      el.className = 'toast';
      el.innerHTML = `<span style="color:var(--accent);">${escapeHtml(icon)}</span><span>${escapeHtml(message)}</span>`;
      container.appendChild(el);
      setTimeout(() => {
        el.classList.add('out');
        el.addEventListener('animationend', () => el.remove(), { once: true });
      }, 2600);
    }

    document.addEventListener('pointerdown', (e) => {
      const target = e.target.closest('.play-big-btn, .nav-btn, .logo-btn, .profile-chip, .trends-link-btn, .toggle-pill, .settings-tab-btn, .primary-btn, .secondary-btn, .logout-btn, .track-play-btn, .track-add-btn, .track-like-btn, .mp-btn, .oauth-btn, .sheet-option, .accent-swatch, .fs-pill-btn, .fs-big-play');
      if (!target) return;
      target.classList.add('ripple-host');
      const rect = target.getBoundingClientRect();
      const wave = document.createElement('span');
      wave.className = 'ripple-wave';
      const size = Math.max(rect.width, rect.height) * 0.6;
      wave.style.width = `${size}px`; wave.style.height = `${size}px`;
      wave.style.left = `${e.clientX - rect.left}px`; wave.style.top = `${e.clientY - rect.top}px`;
      target.appendChild(wave);
      wave.addEventListener('animationend', () => wave.remove(), { once: true });
    });

    function escapeHtml(str) {
      return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function safeUrl(url) {
      if (!url || typeof url !== 'string') return '';
      if (url.startsWith('data:image/')) return url;
      try { const u = new URL(url); return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : ''; } catch { return ''; }
    }
    function formatTime(value) {
      const seconds = Math.max(0, Math.floor(Number(value) || 0));
      if (!Number.isFinite(seconds)) return '0:00';
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const remainder = seconds % 60;
      return hours > 0
        ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
        : `${minutes}:${String(remainder).padStart(2, '0')}`;
    }
    function normalizeTelegramUrl(raw) {
      const val = (raw || '').trim();
      if (!val) return '';
      if (val.startsWith('https://t.me/') || val.startsWith('http://t.me/')) return val;
      const u = val.replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '');
      return u ? `https://t.me/${u}` : '';
    }
    function formatTelegramLabel(raw) {
      const val = (raw || '').trim();
      if (!val) return '';
      if (val.startsWith('@')) return val;
      const m = val.match(/t\.me\/([a-zA-Z0-9_]+)/i);
      return m ? `@${m[1]}` : val;
    }

    function compressImageFile(file, maxWidth, maxHeight, quality = 0.82) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('read error'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('img error'));
          img.onload = () => {
            const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
            const cvs = document.createElement('canvas');
            cvs.width = Math.round(img.width * ratio);
            cvs.height = Math.round(img.height * ratio);
            cvs.getContext('2d').drawImage(img, 0, 0, cvs.width, cvs.height);
            resolve(cvs.toDataURL('image/jpeg', quality));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function parseJwtUtf8(token) {
      const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      const bin = atob(padded);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder('utf-8').decode(bytes));
    }

    function updateDeviceClock() {
      const el = document.getElementById('liveClockText');
      if (el) el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    updateDeviceClock();
    setInterval(updateDeviceClock, 1000);

    // === ДАННЫЕ И АНАЛИЗ ИНТЕРЕСОВ ===
    function readStoredJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null || raw === '') return fallback;
        const value = JSON.parse(raw);
        return value == null ? fallback : value;
      } catch (error) {
        console.warn(`CyberSound: повреждённое localStorage значение ${key}`, error);
        return fallback;
      }
    }
    let currentUser = readStoredJSON('cybersound_user', null);
    const normalizeLegacyMusicTrack = track => (track?.provider === 'soundcloud' && track.sourceUrl)
      ? { ...track, provider: 'soundcloud-embed', streamUrl: '', streamCandidates: [] }
      : track;
    let favorites = (Array.isArray(readStoredJSON('cybersound_favorites', [])) ? readStoredJSON('cybersound_favorites', []) : []).filter(track => track && typeof track === 'object').map(normalizeLegacyMusicTrack);
    let historyList = (Array.isArray(readStoredJSON('cybersound_history', [])) ? readStoredJSON('cybersound_history', []) : []).filter(track => track && typeof track === 'object').map(normalizeLegacyMusicTrack);
    localStorage.setItem('cybersound_favorites', JSON.stringify(favorites));
    localStorage.setItem('cybersound_history', JSON.stringify(historyList));
    let searchHistory = readStoredJSON('cybersound_search_queries', ['Noize MC', 'KAMZONER', 'Автоспорт']);
    if (!Array.isArray(searchHistory)) searchHistory = ['Noize MC', 'KAMZONER', 'Автоспорт'];
    searchHistory = searchHistory.filter(item => typeof item === 'string' && item.trim());
    let totalPlaysCount = Number(localStorage.getItem('cybersound_total_plays')) || historyList.length;
    let activeVibeFilter = 'all';

    let draftAvatarDataUrl = null;
    let draftBannerDataUrl = null;

    function getProfilePrefs() { const value = readStoredJSON('cybersound_profile_prefs', {}); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
    function saveProfilePrefs(prefs) { localStorage.setItem('cybersound_profile_prefs', JSON.stringify(prefs)); }

    function isTrackLiked(id) { return favorites.some(t => t.id === String(id)); }

    function toggleFavoriteTrack(track) {
      if (!track) return;
      const idx = favorites.findIndex(t => t.id === track.id);
      if (idx >= 0) {
        favorites.splice(idx, 1);
        showToast(`Удалено из избранного: ${track.title}`, '♡');
      } else {
        favorites.unshift(track);
        showToast(`Добавлено в избранное: ${track.title}`, '♥');
      }
      localStorage.setItem('cybersound_favorites', JSON.stringify(favorites));
      updateProfileStatsUI();
      rebuildSmartVibeQueue(false);
      refreshAllTrackViews();
      updateMiniPlayerUI();
    }

    function recordTrackPlay(track) {
      if (!track) return;
      totalPlaysCount += 1;
      localStorage.setItem('cybersound_total_plays', String(totalPlaysCount));
      historyList = historyList.filter(item => item.id !== track.id);
      historyList.unshift({ ...track, playedAt: Date.now() });
      if (historyList.length > 50) historyList = historyList.slice(0, 50);
      localStorage.setItem('cybersound_history', JSON.stringify(historyList));
      updateProfileStatsUI();
      renderHistoryView();
    }

    function updateProfileStatsUI() {
      document.getElementById('statPlaysCount').textContent = String(totalPlaysCount);
      document.getElementById('statLikesCount').textContent = String(favorites.length);
    }

    function computeTasteProfile() {
      const artistWeights = {};
      const genreWeights = { alt: 1, phonk: 1, electronic: 1, lofi: 1 };

      const scoreTrack = (t, mult) => {
        const artist = (t.artist || '').toLowerCase();
        const title = (t.title || '').toLowerCase();
        artistWeights[artist] = (artistWeights[artist] || 0) + mult;
        if (/noize|автоспорт|танк|rock|punk|инди|alt|kamzoner/.test(artist + ' ' + title)) genreWeights.alt += mult;
        if (/phonk|drift|cowbell|bass|dvrst/.test(artist + ' ' + title)) genreWeights.phonk += mult;
        if (/synth|wave|cyber|electro|house|techno/.test(artist + ' ' + title)) genreWeights.electronic += mult;
        if (/lofi|lo-fi|chill|ambient|night|rain/.test(artist + ' ' + title)) genreWeights.lofi += mult;
      };

      favorites.forEach(t => scoreTrack(t, 3.0));
      historyList.slice(0, 20).forEach((t, i) => scoreTrack(t, Math.max(0.6, 2.0 - i * 0.08)));
      searchHistory.slice(-10).forEach(q => {
        const ql = q.toLowerCase();
        if (/phonk|drift/.test(ql)) genreWeights.phonk += 1.4;
        if (/lo-fi|lofi/.test(ql)) genreWeights.lofi += 1.4;
        if (/synth|wave|electro/.test(ql)) genreWeights.electronic += 1.4;
        if (/noize|автоспорт|kamzoner|танк|rock|punk/.test(ql)) genreWeights.alt += 1.4;
      });

      const topArtists = Object.entries(artistWeights)
        .filter(([k]) => k && k !== 'unknown artist')
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k]) => k);

      const topGenre = Object.entries(genreWeights).sort((a, b) => b[1] - a[1])[0]?.[0] || 'alt';
      return { artistWeights, genreWeights, topArtists, topGenre };
    }

    function scoreTrackForVibe(track, taste) {
      let score = Math.random() * 1.4;
      const artist = (track.artist || '').toLowerCase();
      const title = (track.title || '').toLowerCase();

      if (taste.artistWeights[artist]) score += taste.artistWeights[artist] * 2.5;
      if (isTrackLiked(track.id)) score += 4;
      if (historyList.some(h => h.id === track.id)) score -= 1.2;

      const isAlt = /noize|автоспорт|танк|rock|punk|kamzoner|инди/.test(artist + ' ' + title);
      const isPhonk = /phonk|drift|cowbell|dvrst/.test(artist + ' ' + title);
      const isElec = /synth|wave|cyber|electro|house|techno/.test(artist + ' ' + title);
      const isLofi = /lofi|lo-fi|chill|ambient|night/.test(artist + ' ' + title);

      if (activeVibeFilter === 'alt') score += isAlt ? 8 : -2;
      if (activeVibeFilter === 'phonk') score += isPhonk ? 8 : -2;
      if (activeVibeFilter === 'electronic') score += isElec ? 8 : -2;
      if (activeVibeFilter === 'lofi') score += isLofi ? 8 : -2;

      if (activeVibeFilter === 'all') {
        if (taste.topGenre === 'alt' && isAlt) score += 2.5;
        if (taste.topGenre === 'phonk' && isPhonk) score += 2.5;
        if (taste.topGenre === 'electronic' && isElec) score += 2.5;
        if (taste.topGenre === 'lofi' && isLofi) score += 2.5;
      }
      return score;
    }

    // === НАСТРОЙКИ АУДИО ===
    const DEFAULT_AUDIO_SETTINGS = { gapless: true, crossfade: false, normalize: true, notificationBehavior: 'duck' };
    let audioSettings = { ...DEFAULT_AUDIO_SETTINGS, ...(readStoredJSON('cybersound_audio_settings', {}) || {}) };

    function saveAudioSettings() {
      localStorage.setItem('cybersound_audio_settings', JSON.stringify(audioSettings));
      renderAudioSettingsUI();
      applyAudioEffects();
    }

    function renderAudioSettingsUI() {
      const setPill = (id, on) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = on ? 'Вкл' : 'Выкл';
        el.classList.toggle('on', on);
      };
      setPill('toggleGaplessBtn', audioSettings.gapless);
      setPill('toggleCrossfadeBtn', audioSettings.crossfade);
      setPill('toggleNormalizeBtn', audioSettings.normalize);

      const labels = { duck: 'Заглушать', pause: 'Останавливать', none: 'Ничего не делать' };
      const notifLabel = document.getElementById('notificationBehaviorLabel');
      if (notifLabel) notifLabel.textContent = labels[audioSettings.notificationBehavior] || 'Заглушать';
      document.querySelectorAll('.sheet-option').forEach(opt => {
        const active = opt.dataset.notif === audioSettings.notificationBehavior;
        opt.classList.toggle('active', active);
        const check = opt.querySelector('.sheet-check');
        if (check) check.textContent = active ? '✓' : '';
      });
    }

    // === МУЗЫКАЛЬНЫЙ ДВИЖОК: PIPED + INVIDIOUS + AUDIUS FALLBACK ===
    // Списки Piped/Invidious обновляются из официальных реестров, а перед запросом
    // ноды проверяются в браузере. CORS/HTTP/timeout/empty response => следующая нода.
    const DEFAULT_PIPED_API_NODES = [
      'https://pipedapi.kavin.rocks',
      'https://pipedapi.leptons.xyz',
      'https://pipedapi.nosebs.ru',
      'https://pipedapi-libre.kavin.rocks',
      'https://piped-api.privacy.com.de',
      'https://pipedapi.adminforge.de',
      'https://api.piped.yt',
      'https://pipedapi.drgns.space',
      'https://pipedapi.owo.si',
      'https://pipedapi.ducks.party',
      'https://piped-api.codespace.cz',
      'https://pipedapi.reallyaweso.me',
      'https://api.piped.private.coffee',
      'https://pipedapi.darkness.services',
      'https://pipedapi.orangenet.cc'
    ];
    const DEFAULT_INVIDIOUS_API_NODES = ['https://yt.chocolatemoo53.com'];
    const AUDIUS_API_NODES = [
      'https://api.audius.co/v1',
      'https://discoveryprovider.audius.co/v1'
    ];
    const PIPED_REGISTRY_URL = 'https://raw.githubusercontent.com/TeamPiped/documentation/main/content/docs/public-instances/index.md';
    const INVIDIOUS_REGISTRY_URL = 'https://api.invidious.io/instances.json?pretty=1&sort_by=health';
    const MUSIC_API_TIMEOUT_MS = 3800;
    const NODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

    let PIPED_API_NODES = readStoredJSON('cybersound_piped_api_nodes', DEFAULT_PIPED_API_NODES);
    let INVIDIOUS_API_NODES = readStoredJSON('cybersound_invidious_api_nodes', DEFAULT_INVIDIOUS_API_NODES);
    if (!Array.isArray(PIPED_API_NODES) || !PIPED_API_NODES.length) PIPED_API_NODES = DEFAULT_PIPED_API_NODES.slice();
    if (!Array.isArray(INVIDIOUS_API_NODES) || !INVIDIOUS_API_NODES.length) INVIDIOUS_API_NODES = DEFAULT_INVIDIOUS_API_NODES.slice();
    PIPED_API_NODES = [...new Set(PIPED_API_NODES.map(v => safeUrl(String(v || '')).replace(/\/+$/, '')).filter(v => v && new URL(v).protocol === 'https:'))];
    INVIDIOUS_API_NODES = [...new Set(INVIDIOUS_API_NODES.map(v => safeUrl(String(v || '')).replace(/\/+$/, '')).filter(v => v && new URL(v).protocol === 'https:'))];
    if (!PIPED_API_NODES.length) PIPED_API_NODES = DEFAULT_PIPED_API_NODES.slice();
    if (!INVIDIOUS_API_NODES.length) INVIDIOUS_API_NODES = DEFAULT_INVIDIOUS_API_NODES.slice();

    let activeApiFamily = localStorage.getItem('cybersound_active_api_family') || 'piped';
    let pipedNodeStartIndex = Math.max(0, Number(localStorage.getItem('cybersound_piped_node_index') || 0) % PIPED_API_NODES.length);
    let invidiousNodeStartIndex = Math.max(0, Number(localStorage.getItem('cybersound_invidious_node_index') || 0) % INVIDIOUS_API_NODES.length);
    let audiusNodeStartIndex = Math.max(0, Number(localStorage.getItem('cybersound_audius_node_index') || 0) % AUDIUS_API_NODES.length);
    let activePipedNode = '';
    let activeInvidiousNode = '';
    let activeAudiusNode = '';
    let lastMusicQuery = 'Noize MC';
    let searchRequestId = 0;
    let registryRefreshPromise = null;
    let probePromise = null;

    let catalogTracks = [];
    let homeTracks = [];
    let searchTracks = [];
    let activeQueue = [];
    let currentTrackIndex = 0;
    let isPlaying = false;
    let isDucked = false;
    let pendingTrackToAdd = null;
    let addTrackToNewPlaylistAfterCreate = false;
    let activePlaylistId = null;
    let editingPlaylistId = null;
    let crossfadeTriggeredForTrack = false;

    let isShuffle = localStorage.getItem('cybersound_shuffle') === 'true';
    let repeatMode = localStorage.getItem('cybersound_repeat') || 'all';
    let userVolume = Number(localStorage.getItem('cybersound_volume') ?? 1);
    if (!Number.isFinite(userVolume)) userVolume = 1;
    userVolume = Math.max(0, Math.min(1, userVolume));
    let isMuted = false;

    const audioPlayer = new Audio();
    audioPlayer.preload = 'none';
    let audioCtx = null, analyser = null, freqData = null, gainNode = null, compressorNode = null;

    // Do not WebAudio-route cross-origin streams unless the host explicitly grants CORS.
    // A native <audio> element can play those streams without making them unreadable to JS.
    function setupAudioGraph() {
      audioPlayer.volume = isMuted ? 0 : userVolume;
      return null;
    }
    function applyAudioEffects() {
      const volume = isMuted ? 0 : Math.max(0, Math.min(1, Number(userVolume) || 0));
      audioPlayer.volume = volume;
      try { youtubePlayer?.setVolume?.(Math.round(volume * 100)); } catch (error) {}
      try { soundcloudWidget?.setVolume?.(volume * 100); } catch (error) {}
      if (typeof updateVolumeUI === 'function') updateVolumeUI();
    }

    let youtubePlayer = null;
    let youtubeApiPromise = null;
    let pendingYoutubeRecord = false;
    let lastRecordedYoutubeTrackId = '';
    const youtubePlayerDock = document.getElementById('youtubePlayerDock');

    let soundcloudWidget = null;
    let soundcloudApiPromise = null;
    let soundcloudCurrentDuration = 0;
    let soundcloudCurrentTime = 0;
    let soundcloudPlayRecordPending = false;
    const soundcloudPlayerDock = document.getElementById('soundcloudPlayerDock');

    function setServerStatus(text, isOnline) {
      const badge = document.getElementById('serverBadgePill');
      const label = document.getElementById('apiStatusText');
      const dot = document.getElementById('serverDot');
      const settingsLabel = document.getElementById('settingsNodeInfo');
      if (label) label.textContent = text;
      if (dot) {
        dot.style.background = isOnline ? '#4ade80' : '#f59e0b';
        dot.style.boxShadow = isOnline ? '0 0 10px rgba(74, 222, 128, 0.7)' : '0 0 10px rgba(245, 158, 11, 0.55)';
      }
      if (settingsLabel) settingsLabel.textContent = text;
      if (badge) {
        badge.dataset.online = isOnline ? 'true' : 'false';
        badge.title = 'Нажмите, чтобы переключить музыкальный API и повторить поиск.';
        badge.setAttribute('aria-label', 'Состояние музыкального сервера. Нажмите, чтобы переключить источник.');
      }
    }

    function setSearchStatus(message, mode = 'idle') {
      const box = document.getElementById('apiSearchStatus');
      const text = document.getElementById('apiSearchStatusText');
      if (text) text.textContent = message;
      if (box) box.classList.toggle('loading', mode === 'loading');
    }

    async function fetchJsonWithTimeout(url, timeoutMs = MUSIC_API_TIMEOUT_MS) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(url, {
          method: 'GET', mode: 'cors', cache: 'no-store',
          headers: { 'Accept': 'application/json' }, signal: controller.signal
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const type = response.headers.get('content-type') || '';
        if (type && !/json|javascript|text\/plain/i.test(type)) throw new Error('Ответ не JSON');
        const payload = await response.json();
        if (payload && (payload.error || payload.message === 'error')) throw new Error(String(payload.error || payload.message));
        return payload;
      } catch (error) {
        if (error?.name === 'AbortError') throw new Error('Таймаут API (3.8 с)');
        throw error;
      } finally {
        clearTimeout(timer);
      }
    }

    function dedupeTracks(list) {
      const seen = new Set();
      return (Array.isArray(list) ? list : []).filter(track => {
        if (!track || typeof track !== 'object') return false;
        const key = track.id ? String(track.id) : `${String(track.title || '').toLowerCase()}__${String(track.artist || '').toLowerCase()}__${String(track.sourceUrl || '')}`;
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    function extractVideoId(item) {
      const direct = String(item?.videoId || item?.id || item?.video_id || '').trim();
      if (/^[a-zA-Z0-9_-]{11}$/.test(direct)) return direct;
      for (const value of [item?.url, item?.link, item?.webpage_url, item?.watchUrl]) {
        if (!value) continue;
        const raw = String(value);
        const match = raw.match(/[?&]v=([a-zA-Z0-9_-]{11})/) || raw.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) || raw.match(/\/shorts\/([a-zA-Z0-9_-]{11})/) || raw.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
        if (match) return match[1];
      }
      return '';
    }

    function pickThumbnail(item) {
      const candidates = [];
      for (const key of ['thumbnail', 'thumbnailUrl', 'playlistThumbnail']) {
        if (typeof item?.[key] === 'string') candidates.push({ url: item[key], width: 0 });
      }
      (Array.isArray(item?.videoThumbnails) ? item.videoThumbnails : []).forEach(t => {
        if (t?.url) candidates.push({ url: t.url, width: Number(t.width || 0) });
      });
      const best = candidates.sort((a, b) => b.width - a.width)[0];
      return best?.url ? safeUrl(best.url) : '';
    }

    function normalizeRemoteTrack(item, source, node) {
      const videoId = extractVideoId(item);
      if (!videoId) return null;
      const title = String(item?.title || item?.name || 'Без названия').trim();
      const artist = String(item?.uploaderName || item?.uploader || item?.author || item?.channelName || item?.channel?.name || 'Неизвестный исполнитель').trim();
      const durationSec = Math.max(0, Number(item?.duration ?? item?.lengthSeconds ?? item?.length ?? 0) || 0);
      const artwork = pickThumbnail(item) || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      const family = source === 'invidious' ? 'invidious' : 'piped';
      return {
        id: `yt-${videoId}`, sourceId: videoId, youtubeVideoId: videoId,
        provider: family, searchEngine: family, apiNode: node,
        title, artist, durationSec, duration: durationSec,
        artwork, cover: artwork,
        sourceUrl: `https://www.youtube.com/watch?v=${videoId}`, streamUrl: ''
      };
    }

    function normalizePipedSearch(payload, node) {
      const rows = Array.isArray(payload) ? payload
        : (Array.isArray(payload?.items) ? payload.items
        : Array.isArray(payload?.results) ? payload.results
        : Array.isArray(payload?.data) ? payload.data
        : Array.isArray(payload?.content) ? payload.content : []);
      return dedupeTracks(rows
        .filter(item => !item?.type || ['stream', 'video', 'music', 'song'].includes(String(item.type).toLowerCase()))
        .map(item => normalizeRemoteTrack(item, 'piped', node)).filter(Boolean));
    }

    function normalizeInvidiousSearch(payload, node) {
      const rows = Array.isArray(payload) ? payload
        : (Array.isArray(payload?.items) ? payload.items
        : Array.isArray(payload?.results) ? payload.results : []);
      return dedupeTracks(rows
        .filter(item => !item?.type || String(item.type).toLowerCase() === 'video')
        .map(item => normalizeRemoteTrack(item, 'invidious', node)).filter(Boolean));
    }

    function normalizeAudiusSearch(payload, node) {
      const rows = Array.isArray(payload?.data) ? payload.data : (Array.isArray(payload) ? payload : []);
      return dedupeTracks(rows.filter(item => item && item.id && item.is_streamable !== false).map(item => {
        const artworkObj = item.artwork && typeof item.artwork === 'object' ? item.artwork : {};
        const artwork = safeUrl(
          artworkObj['1000x1000'] || artworkObj['480x480'] || artworkObj['150x150'] ||
          item.artwork_url || item.cover_art || ''
        ) || '';
        const id = String(item.id);
        const durationSec = Math.max(0, Number(item.full_duration ?? item.duration ?? 0) || 0);
        return {
          id: `audius-${id}`, sourceId: id, provider: 'audius', searchEngine: 'audius', apiNode: node,
          title: String(item.title || 'Без названия').trim(),
          artist: String(item.user?.name || item.user?.handle || item.artist || 'Неизвестный исполнитель').trim(),
          durationSec, duration: durationSec, artwork, cover: artwork,
          sourceUrl: safeUrl(item.permalink || item.permalink_url || '') || '',
          streamUrl: '', isStreamable: item.is_streamable !== false
        };
      }));
    }

    async function fetchFirstNonEmptyNode(nodes, startIndex, makePath, normalize, purpose, batchSize = 7) {
      const uniqueNodes = [...new Set((Array.isArray(nodes) ? nodes : []).filter(Boolean).map(node => String(node).replace(/\/+$/, '')))];
      if (!uniqueNodes.length) throw new Error(`${purpose}: нет доступных API-нод`);
      const start = Math.max(0, Number(startIndex) || 0) % uniqueNodes.length;
      const ordered = uniqueNodes.map((_, i) => uniqueNodes[(start + i) % uniqueNodes.length]);
      const failures = [];

      for (let offset = 0; offset < ordered.length; offset += Math.max(1, batchSize)) {
        const batch = ordered.slice(offset, offset + Math.max(1, batchSize));
        const attempts = await Promise.allSettled(batch.map(async base => {
          const payload = await fetchJsonWithTimeout(`${base}${makePath()}`, MUSIC_API_TIMEOUT_MS);
          const rows = normalize(payload, base);
          if (!Array.isArray(rows) || rows.length === 0) throw new Error('Пустой результат API');
          return { base, rows, index: uniqueNodes.indexOf(base), purpose };
        }));
        const winner = attempts.find(result => result.status === 'fulfilled');
        if (winner) return winner.value;
        attempts.forEach((result, i) => failures.push(`${batch[i]}: ${result.reason?.message || 'недоступно'}`));
      }
      throw new Error(failures.slice(0, 12).join(' | ') || `${purpose}: все ноды недоступны`);
    }

    async function refreshPublicNodeLists(force = false) {
      if (registryRefreshPromise && !force) return registryRefreshPromise;
      const cachedAt = Number(localStorage.getItem('cybersound_node_registry_at') || 0);
      if (!force && Date.now() - cachedAt < NODE_CACHE_TTL_MS) return { piped: PIPED_API_NODES, invidious: INVIDIOUS_API_NODES };
      registryRefreshPromise = (async () => {
        const jobs = [
          (async () => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), MUSIC_API_TIMEOUT_MS);
            let textResponse;
            try { textResponse = await fetch(PIPED_REGISTRY_URL, { mode: 'cors', cache: 'no-store', signal: controller.signal }); }
            finally { clearTimeout(timer); }
            if (!textResponse.ok) throw new Error(`Piped registry HTTP ${textResponse.status}`);
            const text = await textResponse.text();
            const urls = [...text.matchAll(/https:\/\/[a-z0-9.-]+/gi)].map(m => m[0].replace(/\/$/, ''));
            const found = [...new Set(urls.filter(url => {
              try { const host = new URL(url).hostname; return /piped.*api|api.*piped/i.test(host); } catch { return false; }
            }))];
            if (found.length) PIPED_API_NODES = [...new Set([...found, ...DEFAULT_PIPED_API_NODES])];
          })(),
          (async () => {
            const payload = await fetchJsonWithTimeout(INVIDIOUS_REGISTRY_URL);
            const found = [];
            if (Array.isArray(payload)) payload.forEach(entry => {
              if (Array.isArray(entry) && entry.length > 1 && typeof entry[0] === 'string' && entry[1]?.api === true && entry[1]?.cors === true) {
                found.push(`https://${entry[0]}`);
              }
            });
            if (found.length) INVIDIOUS_API_NODES = [...new Set([...found, ...DEFAULT_INVIDIOUS_API_NODES])];
          })()
        ];
        await Promise.allSettled(jobs);
        PIPED_API_NODES = [...new Set(PIPED_API_NODES.map(u => safeUrl(u).replace(/\/+$/, '')).filter(Boolean))];
        INVIDIOUS_API_NODES = [...new Set(INVIDIOUS_API_NODES.map(u => safeUrl(u).replace(/\/+$/, '')).filter(Boolean))];
        try {
          localStorage.setItem('cybersound_piped_api_nodes', JSON.stringify(PIPED_API_NODES));
          localStorage.setItem('cybersound_invidious_api_nodes', JSON.stringify(INVIDIOUS_API_NODES));
          localStorage.setItem('cybersound_node_registry_at', String(Date.now()));
        } catch (error) {}
        return { piped: PIPED_API_NODES, invidious: INVIDIOUS_API_NODES };
      })().finally(() => { registryRefreshPromise = null; });
      return registryRefreshPromise;
    }

    async function searchPipedNodes(query, nodes = PIPED_API_NODES, startIndex = pipedNodeStartIndex) {
      const encoded = encodeURIComponent(query);
      return fetchFirstNonEmptyNode(nodes, startIndex,
        () => `/search?q=${encoded}&filter=music_songs`, normalizePipedSearch, 'piped-search', 8);
    }

    async function searchInvidiousNodes(query, nodes = INVIDIOUS_API_NODES, startIndex = invidiousNodeStartIndex) {
      const encoded = encodeURIComponent(query);
      return fetchFirstNonEmptyNode(nodes, startIndex,
        () => `/api/v1/search?q=${encoded}&type=video&region=RU`, normalizeInvidiousSearch, 'invidious-search', 4);
    }

    async function searchAudiusNodes(query, nodes = AUDIUS_API_NODES, startIndex = audiusNodeStartIndex) {
      const encoded = encodeURIComponent(query);
      return fetchFirstNonEmptyNode(nodes, startIndex,
        () => `/tracks/search?query=${encoded}&limit=25&sort_method=relevant&app_name=CyberSound`, normalizeAudiusSearch, 'audius-search', 2);
    }

    function updateActiveNode(result) {
      if (!result) return;
      if (result.purpose.startsWith('piped')) {
        activeApiFamily = 'piped'; activePipedNode = result.base; pipedNodeStartIndex = result.index;
        try { localStorage.setItem('cybersound_piped_node_index', String(pipedNodeStartIndex)); } catch (error) {}
        setServerStatus('Piped • Online', true);
      } else if (result.purpose.startsWith('invidious')) {
        activeApiFamily = 'invidious'; activeInvidiousNode = result.base; invidiousNodeStartIndex = result.index;
        try { localStorage.setItem('cybersound_invidious_node_index', String(invidiousNodeStartIndex)); } catch (error) {}
        setServerStatus('Invidious • Online', true);
      } else {
        activeApiFamily = 'audius'; activeAudiusNode = result.base; audiusNodeStartIndex = result.index;
        try { localStorage.setItem('cybersound_audius_node_index', String(audiusNodeStartIndex)); } catch (error) {}
        setServerStatus('Audius • Online', true);
      }
      try { localStorage.setItem('cybersound_active_api_family', activeApiFamily); } catch (error) {}
    }

    function getLocalSearchMatches(query) {
      const q = String(query || '').trim().toLocaleLowerCase();
      const all = dedupeTracks([...catalogTracks, ...favorites, ...historyList]);
      if (!q) return all.slice(0, 24);
      return all.filter(track =>
        String(track.title || '').toLocaleLowerCase().includes(q) || String(track.artist || '').toLocaleLowerCase().includes(q)
      );
    }

    async function searchCatalog(query) {
      const q = String(query || '').trim();
      const resultsEl = document.getElementById('searchResultsList');
      const titleEl = document.getElementById('searchResultsTitle');
      const requestId = ++searchRequestId;
      if (!resultsEl || !titleEl) return;

      if (!q) {
        titleEl.textContent = 'Ваша музыка';
        searchTracks = getLocalSearchMatches('');
        renderTracks(searchTracks, resultsEl, searchTracks, { emptyText: 'Введите название трека или исполнителя, чтобы найти музыку.' });
        setSearchStatus('Введите запрос. Поиск проверяет Piped, Invidious и Audius.');
        return;
      }

      lastMusicQuery = q;
      searchHistory = [...(Array.isArray(searchHistory) ? searchHistory : []).filter(item => String(item).toLowerCase() !== q.toLowerCase()), q].slice(-15);
      try { localStorage.setItem('cybersound_search_queries', JSON.stringify(searchHistory)); } catch (error) {}
      titleEl.textContent = `Ищем «${q}»`;
      resultsEl.innerHTML = '<div class="empty-state"><h3>Ищем музыку…</h3><p>Проверяем доступные источники параллельно. Первые найденные треки появятся здесь.</p></div>';
      setSearchStatus('Проверяем Piped, Invidious и Audius…', 'loading');
      setServerStatus('Music API • Поиск…', false);

      let [pipedSettled, invidiousSettled, audiusSettled] = await Promise.allSettled([
        searchPipedNodes(q),
        searchInvidiousNodes(q),
        searchAudiusNodes(q)
      ]);
      if (requestId !== searchRequestId) return;

      const apiErrors = [];
      if (pipedSettled.status === 'rejected') apiErrors.push(`Piped: ${pipedSettled.reason?.message || 'ошибка'}`);
      if (invidiousSettled.status === 'rejected') apiErrors.push(`Invidious: ${invidiousSettled.reason?.message || 'ошибка'}`);
      if (audiusSettled.status === 'rejected') apiErrors.push(`Audius: ${audiusSettled.reason?.message || 'ошибка'}`);

      // If all YouTube mirrors failed, refresh their official registries once and retry.
      if (pipedSettled.status === 'rejected' || invidiousSettled.status === 'rejected') {
        setSearchStatus('Некоторые ноды недоступны. Обновляем публичные реестры и повторяем проверку…', 'loading');
        try {
          await refreshPublicNodeLists(true);
          if (requestId !== searchRequestId) return;
          const retries = await Promise.allSettled([
            pipedSettled.status === 'rejected' ? searchPipedNodes(q, PIPED_API_NODES, pipedNodeStartIndex) : Promise.resolve(pipedSettled.value),
            invidiousSettled.status === 'rejected' ? searchInvidiousNodes(q, INVIDIOUS_API_NODES, invidiousNodeStartIndex) : Promise.resolve(invidiousSettled.value)
          ]);
          [pipedSettled, invidiousSettled] = retries;
          if (pipedSettled.status === 'rejected') apiErrors.push(`Piped retry: ${pipedSettled.reason?.message || 'ошибка'}`);
          if (invidiousSettled.status === 'rejected') apiErrors.push(`Invidious retry: ${invidiousSettled.reason?.message || 'ошибка'}`);
        } catch (error) {
          apiErrors.push(`Обновление реестров: ${error?.message || 'ошибка'}`);
        }
      }
      if (requestId !== searchRequestId) return;

      const piped = pipedSettled.status === 'fulfilled' ? pipedSettled.value : null;
      const inv = invidiousSettled.status === 'fulfilled' ? invidiousSettled.value : null;
      const audius = audiusSettled.status === 'fulfilled' ? audiusSettled.value : null;
      const remoteRows = dedupeTracks([
        ...(piped?.rows || []),
        ...(inv?.rows || []),
        ...(audius?.rows || [])
      ]);
      const local = getLocalSearchMatches(q);
      searchTracks = dedupeTracks([...remoteRows, ...local]).slice(0, 60);
      catalogTracks = dedupeTracks([...remoteRows, ...catalogTracks]).slice(0, 180);
      rebuildSmartVibeQueue(false);
      titleEl.textContent = `Найдено: ${remoteRows.length} • «${q}»`;

      // Honour the selected source when it produced results, otherwise choose an available source.
      const preferred = activeApiFamily === 'invidious' ? inv
        : activeApiFamily === 'audius' ? audius : piped;
      const selected = preferred || piped || inv || audius;
      if (selected) updateActiveNode(selected);

      if (remoteRows.length) {
        const labels = [];
        if (piped?.rows?.length) labels.push('Piped');
        if (inv?.rows?.length) labels.push('Invidious');
        if (audius?.rows?.length) labels.push('Audius');
        setSearchStatus(`Найдено в ${labels.join(' + ')}. Нажмите «Играть» для запуска в нижнем плеере.`);
        renderTracks(searchTracks, resultsEl, searchTracks, { emptyText: 'Совпадений не найдено.' });
      } else if (local.length) {
        setServerStatus('Локальная медиатека • Offline API', false);
        setSearchStatus('Внешние источники не ответили. Показаны совпадения из вашей медиатеки.');
        renderTracks(local, resultsEl, local, { emptyText: 'Совпадений не найдено.' });
      } else {
        setServerStatus('Music API • Offline', false);
        setSearchStatus(apiErrors.length
          ? `Источники временно недоступны: ${apiErrors.slice(0, 3).join(' · ')}`
          : 'Источники не вернули подходящих треков. Попробуйте другой запрос.');
        renderTracks([], resultsEl, [], { emptyText: 'Не удалось получить результаты. Проверьте соединение и повторите поиск.' });
        console.warn('CyberSound search failed:', apiErrors.join(' | '));
      }
    }

    function getAudioMime(item) {
      return String(item?.mimeType || item?.type || item?.mime_type || '').split(';')[0].trim().toLowerCase();
    }

    function sortAudioCandidates(candidates) {
      const seen = new Set();
      return (Array.isArray(candidates) ? candidates : []).filter(item => {
        if (!item?.streamUrl || seen.has(item.streamUrl)) return false;
        seen.add(item.streamUrl);
        return true;
      }).sort((a, b) => {
        const score = item => {
          const mime = String(item.mimeType || '').toLowerCase();
          const url = String(item.streamUrl || '').toLowerCase();
          let points = Number(item.bitrate || 0) / 100;
          if (/audio\/mp4|audio\/aac/.test(mime) || /\.m4a(?:\?|$)/.test(url)) points += 3000;
          else if (/audio\/mpeg|audio\/mp3/.test(mime) || /\.mp3(?:\?|$)/.test(url)) points += 2500;
          else if (/audio\/webm|opus/.test(mime)) points += 1800;
          else if (/mpegurl|m3u8/.test(mime + url)) points += 900;
          const canPlay = audioPlayer.canPlayType?.(mime) || '';
          if (canPlay === 'probably') points += 200;
          if (canPlay === 'maybe') points += 80;
          return points;
        };
        return score(b) - score(a);
      });
    }

    async function fetchPipedStreams(videoId, preferredNode = '', exclude = []) {
      const ordered = [...new Set([preferredNode, ...PIPED_API_NODES].filter(Boolean))].filter(node => !exclude.includes(node));
      const result = await fetchFirstNonEmptyNode(ordered, 0,
        () => `/streams/${encodeURIComponent(videoId)}`,
        payload => {
          const list = Array.isArray(payload?.audioStreams) ? payload.audioStreams : [];
          const candidates = list.filter(item => item?.url && item.videoOnly !== true)
            .map(item => ({
              streamUrl: safeUrl(item.url), mimeType: getAudioMime(item), bitrate: Number(item.bitrate || 0),
              node: '', family: 'Piped', format: item.format || '',
              quality: item.quality || ''
            })).filter(item => item.streamUrl);
          return sortAudioCandidates(candidates);
        }, 'piped-stream', 4);
      result.rows.forEach(item => { item.node = result.base; item.family = 'Piped'; });
      return { candidates: result.rows, node: result.base, index: result.index, family: 'Piped' };
    }

    async function fetchInvidiousStreams(videoId, preferredNode = '') {
      const ordered = [...new Set([preferredNode, ...INVIDIOUS_API_NODES].filter(Boolean))];
      const result = await fetchFirstNonEmptyNode(ordered, 0,
        () => `/api/v1/videos/${encodeURIComponent(videoId)}?region=RU`,
        payload => {
          const formats = Array.isArray(payload?.adaptiveFormats) ? payload.adaptiveFormats : [];
          const candidates = formats.filter(item => item?.url && /^audio\//i.test(getAudioMime(item)))
            .map(item => ({ streamUrl: safeUrl(item.url), mimeType: getAudioMime(item), bitrate: parseInt(item.bitrate, 10) || 0, node: '', family: 'Invidious' }))
            .filter(item => item.streamUrl);
          return sortAudioCandidates(candidates);
        }, 'invidious-stream', 2);
      result.rows.forEach(item => { item.node = result.base; item.family = 'Invidious'; });
      return { candidates: result.rows, node: result.base, index: result.index, family: 'Invidious' };
    }

    async function resolveRemoteAudioStreams(track) {
      const videoId = String(track?.sourceId || track?.youtubeVideoId || '').trim();
      if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) throw new Error('Некорректный ID видео');

      const errors = [];
      const pipedPreferred = track?.searchEngine === 'piped' ? track.apiNode : activePipedNode;
      const invidiousPreferred = track?.searchEngine === 'invidious' ? track.apiNode : activeInvidiousNode;
      const pipedNodes = [...new Set([pipedPreferred, ...PIPED_API_NODES].filter(Boolean))].slice(0, 8);
      const invidiousNodes = [...new Set([invidiousPreferred, ...INVIDIOUS_API_NODES].filter(Boolean))].slice(0, 4);

      const collectPiped = async () => {
        const attempts = await Promise.allSettled(pipedNodes.map(async base => {
          const payload = await fetchJsonWithTimeout(`${base}/streams/${encodeURIComponent(videoId)}`, MUSIC_API_TIMEOUT_MS);
          const streams = Array.isArray(payload?.audioStreams) ? payload.audioStreams : [];
          const rows = streams.filter(item => item?.url && item.videoOnly !== true).map(item => ({
            streamUrl: safeUrl(item.url),
            mimeType: getAudioMime(item),
            bitrate: Number(item.bitrate || 0),
            node: base,
            family: 'Piped',
            format: item.format || '',
            quality: item.quality || ''
          })).filter(item => item.streamUrl);
          if (!rows.length) throw new Error('Нет audioStreams');
          return rows;
        }));
        const rows = [];
        attempts.forEach((result, index) => {
          if (result.status === 'fulfilled') rows.push(...result.value);
          else errors.push(`Piped ${pipedNodes[index]}: ${result.reason?.message || 'ошибка'}`);
        });
        return rows;
      };

      const collectInvidious = async () => {
        const attempts = await Promise.allSettled(invidiousNodes.map(async base => {
          const payload = await fetchJsonWithTimeout(`${base}/api/v1/videos/${encodeURIComponent(videoId)}?region=RU`, MUSIC_API_TIMEOUT_MS);
          const formats = Array.isArray(payload?.adaptiveFormats) ? payload.adaptiveFormats : [];
          const rows = formats.filter(item => item?.url && /^audio\//i.test(getAudioMime(item))).map(item => ({
            streamUrl: safeUrl(item.url),
            mimeType: getAudioMime(item),
            bitrate: parseInt(item.bitrate, 10) || 0,
            node: base,
            family: 'Invidious',
            format: item.encoding || ''
          })).filter(item => item.streamUrl);
          if (!rows.length) throw new Error('Нет аудиоформатов в adaptiveFormats');
          return rows;
        }));
        const rows = [];
        attempts.forEach((result, index) => {
          if (result.status === 'fulfilled') rows.push(...result.value);
          else errors.push(`Invidious ${invidiousNodes[index]}: ${result.reason?.message || 'ошибка'}`);
        });
        return rows;
      };

      const [pipedRows, invidiousRows] = await Promise.all([collectPiped(), collectInvidious()]);
      const candidates = sortAudioCandidates([...pipedRows, ...invidiousRows]);
      const unique = [];
      const seen = new Set();
      candidates.forEach(candidate => {
        const key = candidate.streamUrl;
        if (key && !seen.has(key)) { seen.add(key); unique.push(candidate); }
      });
      if (unique.length) return unique;
      throw new Error(errors.slice(0, 8).join(' | ') || 'Не найден аудиоформат');
    }

    function playAudioUrl(url, token, timeoutMs = 9500) {
      return new Promise((resolve, reject) => {
        let settled = false;
        const cleanup = () => {
          clearTimeout(timer);
          audioPlayer.removeEventListener('canplay', onCanPlay);
          audioPlayer.removeEventListener('error', onError);
        };
        const finish = (fn, value) => {
          if (settled) return;
          settled = true; cleanup(); fn(value);
        };
        const onCanPlay = async () => {
          if (token !== playbackAttemptToken) return finish(reject, new Error('Воспроизведение отменено'));
          try {
            await audioPlayer.play();
            finish(resolve, true);
          } catch (error) { finish(reject, error); }
        };
        const onError = () => {
          const code = audioPlayer.error?.code;
          finish(reject, new Error(`Аудиофайл не загрузился${code ? ` (код ${code})` : ''}`));
        };
        const timer = setTimeout(() => finish(reject, new Error('Таймаут загрузки аудиопотока')), timeoutMs);
        audioPlayer.addEventListener('canplay', onCanPlay);
        audioPlayer.addEventListener('error', onError);
        audioPlayer.volume = isMuted ? 0 : userVolume;
        audioPlayer.src = url;
        audioPlayer.load();
        if (audioPlayer.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) onCanPlay();
      });
    }

    function normalizeCompareText(value) {
      return String(value || '').toLocaleLowerCase().replace(/[ё]/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    }

    function findAudiusEquivalent(track, rows) {
      const queryTitle = normalizeCompareText(track?.title);
      const queryArtist = normalizeCompareText(track?.artist);
      if (!queryTitle) return null;
      const titleTokens = queryTitle.split(/\s+/).filter(token => token.length > 2);
      const artistTokens = queryArtist.split(/\s+/).filter(token => token.length > 2);
      const ranked = (rows || []).map(candidate => {
        const t = normalizeCompareText(candidate.title);
        const a = normalizeCompareText(candidate.artist);
        const titleHits = titleTokens.filter(token => t.includes(token)).length;
        const artistHits = artistTokens.filter(token => a.includes(token)).length;
        const titleScore = titleTokens.length ? titleHits / titleTokens.length : 0;
        const artistScore = artistTokens.length ? artistHits / artistTokens.length : 0;
        return { candidate, score: titleScore * 0.75 + artistScore * 0.25 };
      }).sort((a, b) => b.score - a.score);
      return ranked[0]?.score >= 0.55 ? ranked[0].candidate : null;
    }

    async function startAudiusTrack(track, shouldRecordPlay = true, existingToken = null) {
      const token = existingToken || ++playbackAttemptToken;
      sourceLoadPending = true;
      audioPlayer.pause();
      youtubePlayer?.pauseVideo?.();
      soundcloudWidget?.pause?.();
      youtubePlayerDock?.classList.remove('visible');
      soundcloudPlayerDock?.classList.remove('visible');
      isPlaying = false;
      updateMiniPlayerUI();

      const trackId = String(track?.sourceId || track?.id || '').replace(/^audius-/, '');
      if (!trackId) {
        sourceLoadPending = false;
        showToast('У Audius отсутствует идентификатор трека.', '⚠');
        updateMiniPlayerUI();
        return;
      }

      const bases = [...AUDIUS_API_NODES.slice(audiusNodeStartIndex), ...AUDIUS_API_NODES.slice(0, audiusNodeStartIndex)];
      const errors = [];
      let blockedByBrowser = false;

      for (let i = 0; i < bases.length; i++) {
        if (token !== playbackAttemptToken) return;
        const base = bases[i];
        const streamUrl = `${base}/tracks/${encodeURIComponent(trackId)}/stream?app_name=CyberSound`;
        try {
          await playAudioUrl(streamUrl, token, 12000);
          if (token !== playbackAttemptToken || activeQueue[currentTrackIndex]?.id !== track.id) return;

          sourceLoadPending = false;
          isPlaying = true;
          track.apiNode = base;
          activeAudiusNode = base;
          audiusNodeStartIndex = AUDIUS_API_NODES.indexOf(base);
          try { try { localStorage.setItem('cybersound_audius_node_index', String(audiusNodeStartIndex)); } catch (error) {} } catch (error) {}
          updateActiveNode({ base, index: audiusNodeStartIndex, purpose: 'audius-stream' });
          if (shouldRecordPlay) recordTrackPlay(track);
          updateMiniPlayerUI();
          return;
        } catch (error) {
          errors.push(`${base}: ${error?.message || 'ошибка потока'}`);
          audioPlayer.pause();
          audioPlayer.removeAttribute('src');
          audioPlayer.load();
          if (error?.name === 'NotAllowedError') { blockedByBrowser = true; break; }
        }
      }

      if (token !== playbackAttemptToken) return;
      sourceLoadPending = false;
      isPlaying = false;
      updateMiniPlayerUI();
      showToast(blockedByBrowser
        ? 'Браузер заблокировал запуск. Нажмите «Играть» ещё раз.'
        : 'Audius не смог запустить этот трек. Попробуйте другую запись.', '⚠');
      console.warn('CyberSound Audius playback:', errors.join(' | '));
    }

    async function startPipedTrack(track, shouldRecordPlay = true) {
      const token = ++playbackAttemptToken;
      sourceLoadPending = true;
      audioPlayer.pause();
      audioPlayer.removeAttribute('src');
      audioPlayer.load();
      youtubePlayer?.pauseVideo?.();
      soundcloudWidget?.pause?.();
      youtubePlayerDock?.classList.remove('visible');
      soundcloudPlayerDock?.classList.remove('visible');
      isPlaying = false;
      updateMiniPlayerUI();
      const errors = [];
      try {
        const candidates = await resolveRemoteAudioStreams(track);
        const candidateNodes = [...new Set(candidates.map(candidate => candidate.node).filter(Boolean))];
        const candidatesByNode = candidateNodes.flatMap(node => candidates.filter(candidate => candidate.node === node).slice(0, 2));
        const orderedCandidates = candidatesByNode.length ? candidatesByNode : candidates;
        for (const candidate of orderedCandidates.slice(0, 16)) {
          if (token !== playbackAttemptToken || activeQueue[currentTrackIndex]?.id !== track.id) return;
          try {
            await playAudioUrl(candidate.streamUrl, token, 9500);
            if (token !== playbackAttemptToken || activeQueue[currentTrackIndex]?.id !== track.id) return;
            track.streamNode = candidate.node;
            track.streamFormat = candidate.mimeType;
            sourceLoadPending = false;
            isPlaying = true;
            if (shouldRecordPlay) recordTrackPlay(track);
            updateMiniPlayerUI();
            if (candidate.family === 'Piped') {
              const nodeIndex = Math.max(0, PIPED_API_NODES.indexOf(candidate.node));
              updateActiveNode({ base: candidate.node, index: nodeIndex, purpose: 'piped-stream' });
            } else {
              const nodeIndex = Math.max(0, INVIDIOUS_API_NODES.indexOf(candidate.node));
              updateActiveNode({ base: candidate.node, index: nodeIndex, purpose: 'invidious-stream' });
            }
            return;
          } catch (error) {
            errors.push(`${candidate.family}: ${error?.message || 'ошибка потока'}`);
            audioPlayer.pause(); audioPlayer.removeAttribute('src'); audioPlayer.load();
            if (error?.name === 'NotAllowedError') throw error;
          }
        }
        throw new Error('Все найденные аудиоформаты не загрузились');
      } catch (error) {
        errors.push(error?.message || 'API error');
      }
      if (token !== playbackAttemptToken || activeQueue[currentTrackIndex]?.id !== track.id) return;

      // If a YouTube/Piped stream failed, try to find a close playable match in Audius.
      try {
        const fallback = await searchAudiusNodes(`${track.artist || ''} ${track.title || ''}`.trim());
        const match = findAudiusEquivalent(track, fallback.rows);
        if (match && token === playbackAttemptToken && activeQueue[currentTrackIndex]?.id === track.id) {
          activeQueue = activeQueue.slice();
          activeQueue[currentTrackIndex] = match;
          catalogTracks = dedupeTracks([match, ...catalogTracks]);
          updateMiniPlayerUI();
          await startAudiusTrack(match, shouldRecordPlay, token);
          return;
        }
      } catch (fallbackError) {
        errors.push(`Audius fallback: ${fallbackError?.message || 'недоступен'}`);
      }

      if (token !== playbackAttemptToken) return;
      sourceLoadPending = false;
      isPlaying = false;
      updateMiniPlayerUI();
      const blocked = errors.some(message => /NotAllowedError/.test(message));
      showToast(blocked ? 'Браузер заблокировал автозапуск. Нажмите «Играть» ещё раз.' : 'Не удалось загрузить поток. Попробуйте другой трек или повторите позже.', '⚠');
      console.warn('CyberSound playback failed:', errors.join(' | '));
    }

    function setManualServerFamily(family) {
      activeApiFamily = family;
      if (family === 'piped') pipedNodeStartIndex = (pipedNodeStartIndex + 1) % Math.max(1, PIPED_API_NODES.length);
      else if (family === 'invidious') invidiousNodeStartIndex = (invidiousNodeStartIndex + 1) % Math.max(1, INVIDIOUS_API_NODES.length);
      else audiusNodeStartIndex = (audiusNodeStartIndex + 1) % AUDIUS_API_NODES.length;
      localStorage.setItem(`cybersound_${family}_node_index`, String(family === 'piped' ? pipedNodeStartIndex : family === 'invidious' ? invidiousNodeStartIndex : audiusNodeStartIndex));
      localStorage.setItem('cybersound_active_api_family', family);
    }

    function switchMusicNode() {
      const cycle = ['piped', 'invidious', 'audius'];
      const next = cycle[(cycle.indexOf(activeApiFamily) + 1) % cycle.length];
      setManualServerFamily(next);
      setServerStatus(`${next[0].toUpperCase()}${next.slice(1)} • Проверка…`, false);
      showToast(`Переключаем музыкальный источник: ${next}`, '↻');
      if (lastMusicQuery) searchCatalog(lastMusicQuery);
      else probeMusicServices(true);
    }
    document.getElementById('serverBadgePill')?.addEventListener('click', switchMusicNode);

    async function probeMusicServices(force = false) {
      if (probePromise && !force) return probePromise;
      probePromise = (async () => {
        setServerStatus('Проверка музыкальных API…', false);
        await refreshPublicNodeLists(false);
        const checks = [
          (async () => {
            const result = await searchPipedNodes('Noize MC', PIPED_API_NODES, 0);
            return { ...result, purpose: 'piped-probe' };
          })(),
          (async () => {
            const result = await searchAudiusNodes('music');
            return { ...result, purpose: 'audius-probe' };
          })(),
          (async () => {
            const result = await searchInvidiousNodes('music', INVIDIOUS_API_NODES, 0);
            return { ...result, purpose: 'invidious-probe' };
          })()
        ];
        const results = await Promise.allSettled(checks);
        const preferred = results.find(r => r.status === 'fulfilled' && r.value.purpose === `${activeApiFamily}-probe`)
          || results.find(r => r.status === 'fulfilled' && r.value.purpose === 'piped-probe')
          || results.find(r => r.status === 'fulfilled' && r.value.purpose === 'audius-probe')
          || results.find(r => r.status === 'fulfilled');
        if (preferred) updateActiveNode({ ...preferred.value, purpose: preferred.value.purpose.replace('-probe', '-search') });
        else setServerStatus('Music API • Offline', false);
        return results;
      })().finally(() => { probePromise = null; });
      return probePromise;
    }

    function rebuildSmartVibeQueue(notify = false) {
      const taste = computeTasteProfile() || { topGenre: 'alt', topArtists: [] };
      const pool = dedupeTracks([...(catalogTracks || []), ...(homeTracks || []), ...(favorites || []), ...(historyList || [])]);
      const vibeNames = { all: 'Авто-вайб', alt: 'Альт / Рок', phonk: 'Phonk / Drift', electronic: 'Synth / Wave', lofi: 'Lo-Fi / Night' };
      const vibeLabel = vibeNames[activeVibeFilter] || vibeNames.all;
      const genreLabel = String(taste.topGenre || 'alt').toUpperCase();
      const topArtist = Array.isArray(taste.topArtists) ? taste.topArtists[0] : '';
      const artistHint = topArtist ? ` • ${topArtist}` : '';
      if (!pool.length) {
        const note = document.getElementById('homeTrackList');
        if (note) note.innerHTML = '<div class="empty-state"><h3>Найдите свою музыку</h3><p>Введите исполнителя или название в разделе «Поиск» — результаты появятся прямо в CyberSound.</p></div>';
        const hero = document.getElementById('heroSubtitle');
        const badge = document.getElementById('fsVibeBadge');
        const summary = document.getElementById('tasteSummaryText');
        if (hero) hero.textContent = `${vibeLabel}${artistHint}`;
        if (badge) badge.textContent = `${vibeLabel} • Умный подбор`;
        if (summary) summary.textContent = `Топ-направление: ${genreLabel} • Треков в пуле: 0`;
        return;
      }
      const ranked = pool.map(track => ({ track, score: scoreTrackForVibe(track, taste) })).sort((a, b) => b.score - a.score).map(row => row.track);
      homeTracks = ranked.slice(0, 28);
      if (!activeQueue.length) activeQueue = homeTracks;
      const hero = document.getElementById('heroSubtitle');
      const badge = document.getElementById('fsVibeBadge');
      const summary = document.getElementById('tasteSummaryText');
      if (hero) hero.textContent = `${vibeLabel}${artistHint}`;
      if (badge) badge.textContent = `${vibeLabel} • Умный подбор`;
      if (summary) summary.textContent = `Топ-направление: ${genreLabel} • Треков в пуле: ${pool.length}`;
      renderTracks(homeTracks.slice(0, 5), document.getElementById('homeTrackList'), homeTracks);
      renderTrendsModalList();
      renderFullscreenQueue();
      if (notify) showToast('Умный вайб пересобран под ваши интересы', '✦');
    }

    function initMusicEngine() {
      const legacyTracks = [...(Array.isArray(favorites) ? favorites : []), ...(Array.isArray(historyList) ? historyList : [])].map(normalizeLegacyMusicTrack);
      catalogTracks = dedupeTracks(legacyTracks);
      homeTracks = catalogTracks.slice(0, 28);
      setServerStatus('Проверка музыкальных API…', false);
      setSearchStatus('Поиск готов: проверяем Piped, Invidious и Audius.');
      rebuildSmartVibeQueue(false);
      if (!searchTracks.length) {
        searchTracks = catalogTracks.slice(0, 24);
        renderTracks(searchTracks, document.getElementById('searchResultsList'), searchTracks, { emptyText: 'Введите название трека или исполнителя, чтобы начать поиск.' });
      }
      refreshPublicNodeLists(false).then(() => probeMusicServices()).catch(error => {
        console.warn('CyberSound node discovery failed:', error);
        probeMusicServices().catch(() => setServerStatus('Music API • Offline', false));
      });
    }
    // === ПЛЕЕР (МИНИ + ПОЛНОЭКРАННЫЙ) ===
    const miniPlayer = document.getElementById('miniPlayer');
    const fullscreenPlayer = document.getElementById('fullscreenPlayer');
    const mpProgressSlider = document.getElementById('mpProgressSlider');
    const fsProgressSlider = document.getElementById('fsProgressSlider');

    function updateVolumeUI() {
      const s = document.getElementById('mpVolumeSlider');
      const m = document.getElementById('mpMuteBtn');
      if (s) s.value = isMuted ? 0 : Math.round(userVolume * 100);
      if (m) m.textContent = (isMuted || userVolume === 0) ? '🔇' : (userVolume < 0.45 ? '🔉' : '🔊');
    }

    function updateModeButtonsUI() {
      const shTitle = isShuffle ? 'Перемешать: Вкл' : 'Перемешать: Выкл';
      const rpIcon = repeatMode === 'one' ? '🔂' : '🔁';
      const rpTitle = repeatMode === 'off' ? 'Повтор: Выкл' : (repeatMode === 'all' ? 'Повтор: Все' : 'Повтор: Один');
      ['mpShuffleBtn', 'fsShuffleBtn'].forEach(id => { const b = document.getElementById(id); if (b) { b.classList.toggle('active', isShuffle); b.title = shTitle; } });
      ['mpRepeatBtn', 'fsRepeatBtn'].forEach(id => { const b = document.getElementById(id); if (b) { b.classList.toggle('active', repeatMode !== 'off'); b.textContent = rpIcon; b.title = rpTitle; } });
    }

    function renderFullscreenQueue() {
      const box = document.getElementById('fsQueueList');
      if (!box) return;
      box.innerHTML = '';
      activeQueue.slice(0, 18).forEach((t, idx) => {
        const div = document.createElement('div');
        div.className = 'fs-queue-item' + (idx === currentTrackIndex ? ' active' : '');
        div.innerHTML = `<span>${escapeHtml(t.title)} — ${escapeHtml(t.artist)}</span><span>${formatTime(t.durationSec)}</span>`;
        div.onclick = () => startTrackFromQueue(activeQueue, idx);
        box.appendChild(div);
      });
    }

    function updateMiniPlayerUI() {
      const track = activeQueue[currentTrackIndex];
      if (!track) return;

      const currentDuration = track.provider === 'youtube' ? (youtubePlayer?.getDuration?.() || track.durationSec) : (track.provider === 'soundcloud-embed' ? (soundcloudCurrentDuration || track.durationSec) : (audioPlayer.duration || track.durationSec));
      const durText = formatTime(currentDuration);
      document.getElementById('mpTitle').textContent = track.title;
      document.getElementById('mpArtist').textContent = track.artist;
      document.getElementById('mpTotalTime').textContent = durText;

      document.getElementById('fsTitle').textContent = track.title;
      document.getElementById('fsArtist').textContent = track.artist;
      document.getElementById('fsTotalTime').textContent = durText;

      const bgUrl = track.artwork ? `url("${track.artwork.replace(/"/g, '%22')}")` : 'none';
      document.getElementById('mpEqBox').style.backgroundImage = bgUrl;
      document.getElementById('fsArt').style.backgroundImage = bgUrl;

      if (activeQueue[currentTrackIndex]) miniPlayer.classList.add('visible');
      youtubePlayerDock?.classList.toggle('visible', track.provider === 'youtube');
      soundcloudPlayerDock?.classList.toggle('visible', track.provider === 'soundcloud-embed');
      document.getElementById('mpEqBars').classList.toggle('paused', !isPlaying);
      miniPlayer.classList.toggle('is-playing', isPlaying);
      fullscreenPlayer.classList.toggle('playing', isPlaying);

      const playIcon = isPlaying ? '⏸' : '▶';
      document.getElementById('mpPlayPauseBtn').textContent = playIcon;
      document.getElementById('fsPlayPauseBtn').textContent = playIcon;

      const liked = isTrackLiked(track.id);
      ['mpLikeBtn', 'fsLikeBtn'].forEach(id => {
        const b = document.getElementById(id);
        if (b) { b.classList.toggle('liked', liked); b.textContent = liked ? '♥' : '♡'; }
      });

      document.getElementById('mainPlayBtn').innerHTML = isPlaying
        ? '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>'
        : '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"></polygon></svg>';

      renderFullscreenQueue();
      refreshAllTrackViews();
    }

    function openFullscreenPlayer() {
      if (!activeQueue[currentTrackIndex] && activeQueue.length) startTrackFromQueue(activeQueue, 0);
      requestAnimationFrame(() => fullscreenPlayer.classList.add('open'));
      youtubePlayerDock?.classList.toggle('is-fullscreen', activeQueue[currentTrackIndex]?.provider === 'youtube');
      soundcloudPlayerDock?.classList.toggle('is-fullscreen', activeQueue[currentTrackIndex]?.provider === 'soundcloud-embed');
      renderFullscreenQueue();
    }

    function closeFullscreenPlayer() {
      fullscreenPlayer.classList.remove('open');
      youtubePlayerDock?.classList.remove('is-fullscreen');
      soundcloudPlayerDock?.classList.remove('is-fullscreen');
    }

    miniPlayer.addEventListener('click', (e) => {
      if (e.target.closest('#mpControlsStop') || e.target.closest('#mpProgressStop')) return;
      openFullscreenPlayer();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && fullscreenPlayer.classList.contains('open')) {
        event.preventDefault();
        closeFullscreenPlayer();
      }
    });

    let fullscreenSwipeStart = null;
    fullscreenPlayer.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return;
      if (event.target.closest('button, input, .fs-queue-box')) return;
      fullscreenSwipeStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    });

    fullscreenPlayer.addEventListener('pointerup', (event) => {
      if (!fullscreenSwipeStart || fullscreenSwipeStart.id !== event.pointerId) return;
      const deltaY = event.clientY - fullscreenSwipeStart.y;
      const deltaX = event.clientX - fullscreenSwipeStart.x;
      fullscreenSwipeStart = null;
      if (deltaY > 90 && Math.abs(deltaX) < 90) closeFullscreenPlayer();
    });

    fullscreenPlayer.addEventListener('pointercancel', () => {
      fullscreenSwipeStart = null;
    });

    document.getElementById('closeFullscreenPlayerBtn').addEventListener('click', closeFullscreenPlayer);
    document.getElementById('fsShareTrackBtn').addEventListener('click', () => {
      const t = activeQueue[currentTrackIndex];
      if (!t) return;
      const shareText = `CyberSound: ${t.artist} — ${t.title}${t.sourceUrl ? `\n${t.sourceUrl}` : ''}`;
      navigator.clipboard?.writeText(shareText).catch(() => {});
      showToast('Информация о треке скопирована', '🔗');
    });

    function refreshAllTrackViews() {
      renderTracks(homeTracks.slice(0, 5), document.getElementById('homeTrackList'), homeTracks);
      renderTracks(searchTracks, document.getElementById('searchResultsList'), searchTracks);
      renderFavoritesView();
      renderHistoryView();
      renderTrendsModalList();
      if (activePlaylistId !== null) renderPlaylistViewModal();
    }

    function getNextIndex(direction = 1) {
      if (!activeQueue.length) return 0;
      if (isShuffle && activeQueue.length > 1) {
        let next = currentTrackIndex;
        while (next === currentTrackIndex) next = Math.floor(Math.random() * activeQueue.length);
        return next;
      }
      return (currentTrackIndex + direction + activeQueue.length) % activeQueue.length;
    }

    let currentSourceTryIndex = 0;
    let playbackAttemptToken = 0;
    let sourceLoadPending = false;
    let currentResolvedCandidates = [];

    function loadSoundCloudWidgetApi() {
      if (window.SC?.Widget) return Promise.resolve(window.SC);
      if (soundcloudApiPromise) return soundcloudApiPromise;
      soundcloudApiPromise = new Promise((resolve, reject) => {
        const existing = document.querySelector('script[src="https://w.soundcloud.com/player/api.js"]');
        const script = existing || document.createElement('script');
        const timeout = setTimeout(() => reject(new Error('SoundCloud Widget API timeout')), 12000);
        script.onload = () => {
          clearTimeout(timeout);
          if (window.SC?.Widget) resolve(window.SC); else reject(new Error('SoundCloud Widget API did not initialize'));
        };
        script.onerror = () => { clearTimeout(timeout); reject(new Error('SoundCloud Widget API could not be loaded')); };
        if (!existing) { script.src = 'https://w.soundcloud.com/player/api.js'; script.async = true; document.head.appendChild(script); }
        else if (window.SC?.Widget) { clearTimeout(timeout); resolve(window.SC); }
      });
      return soundcloudApiPromise;
    }

    function updateSoundCloudTrackMetadata(track) {
      if (!soundcloudWidget || !track) return;
      try {
        soundcloudWidget.getCurrentSound(sound => {
          if (!sound || activeQueue[currentTrackIndex]?.id !== track.id) return;
          track.title = sound.title || track.title;
          track.artist = sound.user?.username || sound.publisher_metadata?.artist || track.artist;
          track.durationSec = Math.round(Number(sound.duration || 0) / 1000);
          soundcloudCurrentDuration = track.durationSec;
          track.artwork = String(sound.artwork_url || sound.user?.avatar_url || track.artwork || '')
            .replace('-large', '-t500x500');
          track.sourceUrl = sound.permalink_url || track.sourceUrl;
          if (soundcloudPlayRecordPending) {
            recordTrackPlay(track);
            soundcloudPlayRecordPending = false;
          }
          updateMiniPlayerUI();
        });
      } catch (error) {}
    }

    async function startSoundCloudEmbedTrack(track, shouldRecordPlay = true) {
      playbackAttemptToken++;
      audioPlayer.pause();
      youtubePlayer?.pauseVideo?.();
      youtubePlayerDock?.classList.remove('visible');
      soundcloudPlayerDock?.classList.add('visible');
      soundcloudCurrentDuration = Number(track.durationSec || 0);
      soundcloudCurrentTime = 0;
      soundcloudPlayRecordPending = shouldRecordPlay;
      try {
        const SC = await loadSoundCloudWidgetApi();
        if (activeQueue[currentTrackIndex]?.id !== track.id) return;
        soundcloudPlayerDock.innerHTML = '';
        const iframe = document.createElement('iframe');
        iframe.title = `SoundCloud: ${track.title}`;
        iframe.allow = 'autoplay';
        iframe.loading = 'eager';
        iframe.src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(track.sourceUrl)}&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=true`;
        soundcloudPlayerDock.appendChild(iframe);
        const widget = SC.Widget(iframe);
        soundcloudWidget = widget;
        await new Promise((resolve, reject) => {
          let settled = false;
          const timeout = setTimeout(() => {
            if (!settled) { settled = true; reject(new Error('SoundCloud player ready timeout')); }
          }, 15000);
          widget.bind(SC.Widget.Events.READY, () => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            try {
              widget.bind(SC.Widget.Events.PLAY, () => {
                if (activeQueue[currentTrackIndex]?.id !== track.id) return;
                isPlaying = true;
                updateSoundCloudTrackMetadata(track);
                // Fallback recording if the widget omits current-sound metadata.
                setTimeout(() => {
                  if (soundcloudPlayRecordPending && activeQueue[currentTrackIndex]?.id === track.id) {
                    recordTrackPlay(track);
                    soundcloudPlayRecordPending = false;
                  }
                }, 1800);
                updateMiniPlayerUI();
              });
              widget.bind(SC.Widget.Events.PAUSE, () => {
                if (activeQueue[currentTrackIndex]?.id !== track.id) return;
                isPlaying = false; updateMiniPlayerUI();
              });
              widget.bind(SC.Widget.Events.FINISH, () => {
                if (activeQueue[currentTrackIndex]?.id === track.id) handleCurrentTrackEnded();
              });
              widget.bind(SC.Widget.Events.PLAY_PROGRESS, data => {
                if (activeQueue[currentTrackIndex]?.id !== track.id) return;
                soundcloudCurrentTime = Number(data?.currentPosition || 0) / 1000;
                if (data?.duration) soundcloudCurrentDuration = Number(data.duration) / 1000;
                const duration = soundcloudCurrentDuration || track.durationSec || 0;
                mpProgressSlider.max = fsProgressSlider.max = Math.floor(duration);
                mpProgressSlider.value = fsProgressSlider.value = Math.floor(soundcloudCurrentTime);
                const currentText = formatTime(soundcloudCurrentTime), durationText = formatTime(duration);
                document.getElementById('mpCurrentTime').textContent = document.getElementById('fsCurrentTime').textContent = currentText;
                document.getElementById('mpTotalTime').textContent = document.getElementById('fsTotalTime').textContent = durationText;
              });
              if (SC.Widget.Events.ERROR) {
                widget.bind(SC.Widget.Events.ERROR, () => {
                  if (activeQueue[currentTrackIndex]?.id !== track.id) return;
                  isPlaying = false;
                  updateMiniPlayerUI();
                  showToast('SoundCloud не может встроить этот трек. Откройте его в каталоге.', '⚠');
                });
              }
              widget.setVolume(Math.round((isMuted ? 0 : userVolume) * 100));
              widget.play();
              resolve();
            } catch (error) { reject(error); }
          });
        });
      } catch (error) {
        isPlaying = false;
        updateMiniPlayerUI();
        showToast('SoundCloud не разрешил встроенное воспроизведение этой ссылки', '⚠');
      }
    }

    function loadYouTubeApi() {
      if (window.YT?.Player) return Promise.resolve(window.YT);
      if (youtubeApiPromise) return youtubeApiPromise;
      youtubeApiPromise = new Promise((resolve, reject) => {
        const previous = window.onYouTubeIframeAPIReady;
        const timeout = setTimeout(() => reject(new Error('YouTube Player API timed out')), 12000);
        window.onYouTubeIframeAPIReady = () => {
          if (typeof previous === 'function') { try { previous(); } catch (error) {} }
          clearTimeout(timeout); resolve(window.YT);
        };
        if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
          const script = document.createElement('script');
          script.src = 'https://www.youtube.com/iframe_api'; script.async = true;
          script.onerror = () => { clearTimeout(timeout); reject(new Error('YouTube Player API failed to load')); };
          document.head.appendChild(script);
        }
      });
      return youtubeApiPromise;
    }

    function handleYouTubeStateChange(event) {
      const state = event?.data;
      const YTState = window.YT?.PlayerState || {};
      if (state === YTState.PLAYING) {
        soundcloudWidget?.pause?.();
        soundcloudPlayerDock?.classList.remove('visible');
        isPlaying = true;
        const track = activeQueue[currentTrackIndex];
        if (track && youtubePlayer?.getVideoData) {
          const data = youtubePlayer.getVideoData();
          if (data?.title) track.title = data.title;
          if (data?.author) track.artist = data.author;
          const duration = youtubePlayer.getDuration?.() || 0;
          if (duration) track.durationSec = duration;
        }
        if (track && pendingYoutubeRecord && lastRecordedYoutubeTrackId !== track.id) {
          recordTrackPlay(track); lastRecordedYoutubeTrackId = track.id; pendingYoutubeRecord = false;
        }
        applyAudioEffects(); updateMiniPlayerUI();
      } else if (state === YTState.PAUSED || state === YTState.ENDED || state === YTState.BUFFERING || state === YTState.CUED) {
        isPlaying = state === YTState.BUFFERING;
        updateMiniPlayerUI();
        if (state === YTState.ENDED) handleCurrentTrackEnded();
      }
    }

    async function ensureYouTubePlayer() {
      const YT = await loadYouTubeApi();
      if (youtubePlayer) return youtubePlayer;
      return new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => { if (!settled) { settled = true; reject(new Error('YouTube player initialization timed out')); } }, 12000);
        youtubePlayer = new YT.Player('youtubePlayer', {
          width: '100%', height: '100%',
          playerVars: { autoplay: 1, controls: 1, playsinline: 1, rel: 0, modestbranding: 1, origin: window.location.origin },
          events: {
            onReady: event => { settled = true; clearTimeout(timer); event.target.setVolume(Math.round(userVolume * 100)); if (isMuted) event.target.mute(); resolve(youtubePlayer); },
            onStateChange: handleYouTubeStateChange,
            onError: () => { isPlaying = false; updateMiniPlayerUI(); showToast('YouTube не разрешил воспроизведение этого видео', '⚠'); }
          }
        });
      });
    }

    async function startYouTubeTrack(track, shouldRecordPlay = true) {
      playbackAttemptToken++;
      audioPlayer.pause(); audioPlayer.removeAttribute('src'); audioPlayer.load();
      soundcloudWidget?.pause?.();
      soundcloudPlayerDock?.classList.remove('visible');
      youtubePlayerDock?.classList.add('visible');
      pendingYoutubeRecord = shouldRecordPlay;
      lastRecordedYoutubeTrackId = '';
      try {
        const player = await ensureYouTubePlayer();
        if (activeQueue[currentTrackIndex]?.id !== track.id) return;
        player.loadVideoById({ videoId: track.youtubeVideoId, startSeconds: 0 });
        player.setVolume(Math.round((isMuted ? 0 : userVolume) * 100));
        if (isMuted) player.mute(); else player.unMute();
      } catch (error) {
        isPlaying = false; updateMiniPlayerUI();
        showToast('Не удалось открыть официальный YouTube Player. Проверьте соединение.', '⚠');
      }
    }

    async function attemptTrackSource(track, index = 0, shouldRecordPlay = true) {
      if (track?.provider === 'youtube') { await startYouTubeTrack(track, shouldRecordPlay); return; }
      if (track?.provider === 'soundcloud-embed') { await startSoundCloudEmbedTrack(track, shouldRecordPlay); return; }
      if (track?.provider === 'piped' || track?.provider === 'invidious') { await startPipedTrack(track, shouldRecordPlay); return; }
      if (track?.provider === 'audius') { await startAudiusTrack(track, shouldRecordPlay); return; }
      isPlaying = false;
      updateMiniPlayerUI();
      showToast('Для этого трека пока нет доступного аудиопотока.', '⚠');
    }

    audioPlayer.addEventListener('error', () => {
      const track = activeQueue[currentTrackIndex];
      if (!track || !['audio', 'piped', 'invidious', 'audius'].includes(track.provider) || sourceLoadPending) return;
      isPlaying = false; sourceLoadPending = false; updateMiniPlayerUI();
      if (track.provider === 'piped' || track.provider === 'invidious') showToast('Аудиопоток недоступен или истёк. Нажмите «Играть» для повторного получения.', '⚠');
    });
    audioPlayer.addEventListener('loadedmetadata', () => {
      const track = activeQueue[currentTrackIndex];
      if (!track || !['piped', 'invidious', 'audius', 'audio'].includes(track.provider)) return;
      if (Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
        track.durationSec = audioPlayer.duration;
        track.duration = audioPlayer.duration;
        updateMiniPlayerUI();
      }
    });

    function startTrackFromQueue(queue, index) {
      if (!queue?.length) return;
      activeQueue = queue;
      currentTrackIndex = (index + activeQueue.length) % activeQueue.length;
      crossfadeTriggeredForTrack = false;
      currentSourceTryIndex = 0;
      currentResolvedCandidates = [];
      const track = activeQueue[currentTrackIndex];
      isPlaying = false;
      soundcloudCurrentTime = 0;
      if (['audio', 'piped', 'invidious', 'audius'].includes(track.provider)) setupAudioGraph();
      attemptTrackSource(track, 0, true);
      updateMiniPlayerUI();
    }

    function togglePlayPause() {
      if (!activeQueue.length) return;
      const track = activeQueue[currentTrackIndex];
      if (!track) { startTrackFromQueue(activeQueue, 0); return; }
      if (track.provider === 'youtube') {
        if (!youtubePlayer) { startYouTubeTrack(track, true); return; }
        if (isPlaying) youtubePlayer.pauseVideo(); else youtubePlayer.playVideo();
      } else if (track.provider === 'soundcloud-embed') {
        if (!soundcloudWidget) { startSoundCloudEmbedTrack(track, true); return; }
        if (isPlaying) soundcloudWidget.pause(); else soundcloudWidget.play();
      } else if (sourceLoadPending) {
        showToast('Подключаем аудиопоток…', '♪');
      } else if (isPlaying) {
        audioPlayer.pause(); isPlaying = false; updateMiniPlayerUI();
      } else if (!audioPlayer.src || audioPlayer.error) {
        attemptTrackSource(track, 0, false);
      } else {
        setupAudioGraph(); applyAudioEffects();
        audioPlayer.play().then(() => { isPlaying = true; updateMiniPlayerUI(); }).catch(error => {
          isPlaying = false; updateMiniPlayerUI();
          showToast(error?.name === 'NotAllowedError' ? 'Нажмите «Играть» ещё раз, чтобы разрешить запуск аудио.' : 'Не удалось продолжить воспроизведение.', '⚠');
        });
      }
    }

    function handleCurrentTrackEnded() {
      if (repeatMode === 'one') {
        const track = activeQueue[currentTrackIndex];
        if (track?.provider === 'youtube') { youtubePlayer?.seekTo?.(0, true); youtubePlayer?.playVideo?.(); }
        else if (track?.provider === 'soundcloud-embed') { soundcloudWidget?.seekTo?.(0); soundcloudWidget?.play?.(); }
        else { audioPlayer.currentTime = 0; audioPlayer.play().catch(() => {}); }
        return;
      }
      if (repeatMode === 'off' && !isShuffle && currentTrackIndex === activeQueue.length - 1) {
        isPlaying = false; updateMiniPlayerUI(); return;
      }
      setTimeout(() => startTrackFromQueue(activeQueue, getNextIndex(1)), audioSettings.gapless ? 0 : 320);
    }

    audioPlayer.addEventListener('timeupdate', () => {
      if (['youtube', 'soundcloud-embed'].includes(activeQueue[currentTrackIndex]?.provider)) return;
      const dur = Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0 ? audioPlayer.duration : (Number(activeQueue[currentTrackIndex]?.durationSec) || 0);
      const val = Math.floor(audioPlayer.currentTime || 0);
      mpProgressSlider.max = fsProgressSlider.max = Math.floor(dur);
      mpProgressSlider.value = fsProgressSlider.value = val;
      const curTxt = formatTime(audioPlayer.currentTime || 0);
      const durTxt = formatTime(dur);
      document.getElementById('mpCurrentTime').textContent = document.getElementById('fsCurrentTime').textContent = curTxt;
      document.getElementById('mpTotalTime').textContent = document.getElementById('fsTotalTime').textContent = durTxt;
    });

    audioPlayer.addEventListener('playing', () => {
      if (['youtube', 'soundcloud-embed'].includes(activeQueue[currentTrackIndex]?.provider)) return;
      sourceLoadPending = false;
      isPlaying = true;
      updateMiniPlayerUI();
    });
    audioPlayer.addEventListener('pause', () => {
      if (['youtube', 'soundcloud-embed'].includes(activeQueue[currentTrackIndex]?.provider)) return;
      if (!sourceLoadPending && !audioPlayer.ended) { isPlaying = false; updateMiniPlayerUI(); }
    });
    audioPlayer.addEventListener('ended', () => {
      if (['youtube', 'soundcloud-embed'].includes(activeQueue[currentTrackIndex]?.provider)) return;
      handleCurrentTrackEnded();
    });

    function seekCurrentTrack(seconds) {
      const track = activeQueue[currentTrackIndex];
      if (track?.provider === 'youtube') youtubePlayer?.seekTo?.(Number(seconds), true);
      else if (track?.provider === 'soundcloud-embed') soundcloudWidget?.seekTo?.(Number(seconds) * 1000);
      else audioPlayer.currentTime = Number(seconds);
    }
    mpProgressSlider.addEventListener('input', e => seekCurrentTrack(e.target.value));
    fsProgressSlider.addEventListener('input', e => seekCurrentTrack(e.target.value));

    setInterval(() => {
      const track = activeQueue[currentTrackIndex];
      if (!track) return;
      try {
        if (track.provider === 'soundcloud-embed') {
          const duration = soundcloudCurrentDuration || track.durationSec || 0;
          mpProgressSlider.max = fsProgressSlider.max = Math.floor(duration);
          mpProgressSlider.value = fsProgressSlider.value = Math.floor(soundcloudCurrentTime || 0);
          const currentText = formatTime(soundcloudCurrentTime || 0), durationText = formatTime(duration);
          document.getElementById('mpCurrentTime').textContent = document.getElementById('fsCurrentTime').textContent = currentText;
          document.getElementById('mpTotalTime').textContent = document.getElementById('fsTotalTime').textContent = durationText;
          return;
        }
        if (track.provider !== 'youtube' || !youtubePlayer?.getCurrentTime) return;
        const current = youtubePlayer.getCurrentTime() || 0;
        const duration = youtubePlayer.getDuration() || track.durationSec || 0;
        mpProgressSlider.max = fsProgressSlider.max = Math.floor(duration);
        mpProgressSlider.value = fsProgressSlider.value = Math.floor(current);
        const currentText = formatTime(current), durationText = formatTime(duration);
        document.getElementById('mpCurrentTime').textContent = document.getElementById('fsCurrentTime').textContent = currentText;
        document.getElementById('mpTotalTime').textContent = document.getElementById('fsTotalTime').textContent = durationText;
      } catch (error) {}
    }, 500);

    document.getElementById('mpVolumeSlider').addEventListener('input', e => {
      userVolume = Number(e.target.value) / 100; isMuted = userVolume === 0;
      localStorage.setItem('cybersound_volume', String(userVolume)); updateVolumeUI(); applyAudioEffects();
    });
    document.getElementById('mpMuteBtn').addEventListener('click', () => {
      isMuted = !isMuted; if (!isMuted && userVolume === 0) userVolume = 0.7; updateVolumeUI(); applyAudioEffects();
    });

    const toggleShuffle = () => { isShuffle = !isShuffle; localStorage.setItem('cybersound_shuffle', String(isShuffle)); updateModeButtonsUI(); showToast(isShuffle ? 'Перемешивание включено' : 'Перемешивание выключено', '🔀'); };
    const cycleRepeat = () => {
      const order = ['off', 'all', 'one']; repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
      localStorage.setItem('cybersound_repeat', repeatMode); updateModeButtonsUI();
      showToast(repeatMode === 'off' ? 'Повтор выключен' : (repeatMode === 'all' ? 'Повтор всего списка' : 'Повтор текущего трека'), '🔁');
    };
    const likeCurrent = () => { const t = activeQueue[currentTrackIndex]; if (t) toggleFavoriteTrack(t); };

    document.getElementById('mpShuffleBtn').onclick = document.getElementById('fsShuffleBtn').onclick = toggleShuffle;
    document.getElementById('mpRepeatBtn').onclick = document.getElementById('fsRepeatBtn').onclick = cycleRepeat;
    document.getElementById('mpLikeBtn').onclick = document.getElementById('fsLikeBtn').onclick = likeCurrent;
    document.getElementById('mainPlayBtn').onclick = document.getElementById('mpPlayPauseBtn').onclick = document.getElementById('fsPlayPauseBtn').onclick = togglePlayPause;
    document.getElementById('mpNextBtn').onclick = document.getElementById('fsNextBtn').onclick = () => startTrackFromQueue(activeQueue, getNextIndex(1));
    document.getElementById('mpPrevBtn').onclick = document.getElementById('fsPrevBtn').onclick = () => startTrackFromQueue(activeQueue, getNextIndex(-1));

    // Вайб-теги на главной
    document.querySelectorAll('.vibe-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.vibe-chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeVibeFilter = btn.dataset.vibe || 'all';
        rebuildSmartVibeQueue(true);
      });
    });

    // === РЕНДЕР ТРЕКОВ ===
    function renderTracks(list, container, queueRef, options = {}) {
      if (!container) return;
      container.innerHTML = '';
      if (!list?.length) {
        container.innerHTML = options.emptyStateHtml || `<p style="color: var(--text-muted); padding: 12px 0;">${escapeHtml(options.emptyText || 'Ничего не найдено')}</p>`;
        return;
      }
      const cur = activeQueue[currentTrackIndex];
      list.forEach((track, idx) => {
        const isCurrent = cur && cur.id === track.id;
        const active = isPlaying && isCurrent;
        const liked = isTrackLiked(track.id);
        const item = document.createElement('div');
        item.className = 'track-item stagger-item' + (isCurrent ? ' playing' : '');
        item.style.animationDelay = `${Math.min(idx * 35, 320)}ms`;

        const cover = document.createElement('div');
        cover.className = 'track-cover';
        if (track.artwork) cover.style.backgroundImage = `url("${track.artwork.replace(/"/g, '%22')}")`;
        const overlay = document.createElement('div');
        overlay.className = 'track-cover-overlay';
        overlay.innerHTML = isCurrent ? `<div class="eq-bars ${active ? '' : 'paused'}"><span></span><span></span><span></span></div>` : '▶';
        cover.appendChild(overlay);

        const info = document.createElement('div');
        info.className = 'track-info';
        const title = document.createElement('div');
        title.className = 'track-title';
        title.textContent = track.title;
        const artistRow = document.createElement('div');
        artistRow.className = 'track-artist';
        artistRow.textContent = track.artist;
        if (['soundcloud', 'soundcloud-embed', 'youtube', 'piped', 'invidious', 'audius'].includes(track.provider)) {
          const sourceBadge = document.createElement('span');
          sourceBadge.className = 'track-source-badge';
          sourceBadge.textContent = track.provider === 'audius' ? '[AUD]' : (track.searchEngine === 'invidious' ? '[INV]' : (track.provider === 'soundcloud' || track.provider === 'soundcloud-embed' ? '[SC]' : '[YT]'));
          sourceBadge.title = track.provider === 'audius' ? 'Найдено через Audius API' : (track.searchEngine === 'invidious' ? 'Найдено через Invidious API' : (track.provider === 'piped' ? 'Найдено через Piped API' : 'Источник трека'));
          artistRow.appendChild(sourceBadge);
        }
        info.append(title, artistRow);

        const dur = document.createElement('div');
        dur.className = 'track-duration';
        dur.textContent = formatTime(track.durationSec);

        const playBtn = document.createElement('button');
        playBtn.className = 'track-play-btn';
        playBtn.type = 'button';
        playBtn.title = isCurrent && isPlaying ? 'Пауза' : 'Играть';
        playBtn.innerHTML = `${isCurrent && isPlaying ? '⏸' : '▶'} <span class="track-play-label">Играть</span>`;
        playBtn.onclick = e => {
          e.stopPropagation();
          if (isCurrent) togglePlayPause();
          else startTrackFromQueue(queueRef, idx);
        };

        const likeBtn = document.createElement('button');
        likeBtn.className = 'track-like-btn' + (liked ? ' liked' : '');
        likeBtn.textContent = liked ? '♥' : '♡';
        likeBtn.title = liked ? 'Убрать из любимых' : 'В любимые';
        likeBtn.onclick = e => { e.stopPropagation(); toggleFavoriteTrack(track); };

        const addBtn = document.createElement('button');
        addBtn.className = 'track-add-btn';
        addBtn.textContent = '+';
        addBtn.title = 'Добавить в плейлист';
        addBtn.onclick = e => { e.stopPropagation(); openAddToPlaylistModal(track); };

        item.append(cover, info, dur, playBtn, likeBtn, addBtn);
        if (typeof options.onRemove === 'function') {
          const rmBtn = document.createElement('button');
          rmBtn.className = 'track-remove-btn';
          rmBtn.textContent = '✕';
          rmBtn.onclick = e => { e.stopPropagation(); options.onRemove(track.id); };
          item.appendChild(rmBtn);
        }
        item.onclick = () => isCurrent ? togglePlayPause() : startTrackFromQueue(queueRef, idx);
        container.appendChild(item);
      });
    }

    function renderFavoritesView() {
      const sub = document.getElementById('favoritesSubtitle');
      const btn = document.getElementById('playAllFavoritesBtn');
      if (sub) sub.textContent = favorites.length ? `${pluralTracks(favorites.length)} в вашем избранном` : 'Треки, которые вы отметили лайком';
      if (btn) { btn.disabled = !favorites.length; btn.style.opacity = favorites.length ? '1' : '0.45'; }
      renderTracks(favorites, document.getElementById('favoritesTrackList'), favorites, {
        emptyStateHtml: '<div class="empty-state"><h3>Пока пусто</h3><p>Нажмите на ♡ рядом с любым треком или в плеере.</p></div>'
      });
    }

    function renderHistoryView() {
      const sub = document.getElementById('historySubtitle');
      const btn = document.getElementById('clearHistoryBtn');
      if (sub) sub.textContent = historyList.length ? `Последних записей: ${historyList.length}` : 'Последние включенные вами треки';
      if (btn) { btn.disabled = !historyList.length; btn.style.opacity = historyList.length ? '1' : '0.45'; }
      renderTracks(historyList, document.getElementById('historyTrackList'), historyList, {
        emptyStateHtml: '<div class="empty-state"><h3>История пуста</h3><p>Запустите любой трек, и он появится здесь.</p></div>'
      });
    }

    document.getElementById('playAllFavoritesBtn').onclick = () => { if (favorites.length) startTrackFromQueue(favorites, 0); };
    document.getElementById('clearHistoryBtn').onclick = () => {
      if (!historyList.length) return;
      historyList = []; localStorage.setItem('cybersound_history', '[]');
      renderHistoryView(); showToast('История очищена', '✓');
    };

    const trendsFilterInput = document.getElementById('trendsFilterInput');
    function renderTrendsModalList() {
      const el = document.getElementById('trendsModalList');
      if (!el) return;
      const q = (trendsFilterInput.value || '').trim().toLowerCase();
      const filtered = q ? homeTracks.filter(t => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)) : homeTracks;
      renderTracks(filtered, el, filtered, { emptyText: 'Треки не найдены' });
    }
    trendsFilterInput.addEventListener('input', renderTrendsModalList);
    document.getElementById('openTrendsModalBtn').onclick = () => { trendsFilterInput.value = ''; renderTrendsModalList(); document.getElementById('trendsModal').classList.add('open'); };

    const searchInput = document.getElementById('searchInput');
    const searchClearBtn = document.getElementById('searchClearBtn');
    let searchDebounce = null;
    searchInput.addEventListener('input', e => {
      const val = e.target.value;
      searchClearBtn.style.display = val.trim() ? 'flex' : 'none';
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => searchCatalog(val), 420);
    });
    searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(searchDebounce); searchCatalog(searchInput.value); } });
    searchClearBtn.onclick = () => { searchInput.value = ''; searchClearBtn.style.display = 'none'; searchCatalog(''); searchInput.focus(); };
    function quickSearch(text) { switchTab('search'); searchInput.value = text; searchClearBtn.style.display = 'flex'; searchCatalog(text); }

    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.view-section');
    function switchTab(targetName) {
      navButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.target === targetName));
      sections.forEach(sec => sec.classList.toggle('active', sec.id === 'view-' + targetName));
      if (targetName === 'search') setTimeout(() => searchInput.focus(), 100);
      if (targetName === 'favorites') renderFavoritesView();
      if (targetName === 'history') renderHistoryView();
      if (targetName === 'library') renderPlaylists();
    }
    navButtons.forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.target)));

    // === ПЛЕЙЛИСТЫ + МЕНЮ «ТРИ ТОЧКИ» ===
    let playlists = readStoredJSON('cybersound_playlists', [{ id: 101, name: 'Любимое', tracks: [] }]);
    if (!Array.isArray(playlists)) playlists = [{ id: 101, name: 'Любимое', tracks: [] }];
    playlists = playlists.filter(pl => pl && typeof pl === 'object').map(pl => ({
      ...pl,
      tracks: (Array.isArray(pl.tracks) ? pl.tracks : []).filter(track => track && typeof track === 'object').map(normalizeLegacyMusicTrack)
    }));
    localStorage.setItem('cybersound_playlists', JSON.stringify(playlists));
    function savePlaylists() { localStorage.setItem('cybersound_playlists', JSON.stringify(Array.isArray(playlists) ? playlists : [])); }

    function pluralTracks(n) {
      const m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return `${n} трек`;
      if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return `${n} трека`;
      return `${n} треков`;
    }

    function closeAllTileDropdowns() {
      document.querySelectorAll('.tile-dropdown.open').forEach(d => d.classList.remove('open'));
    }
    document.addEventListener('click', e => {
      if (!e.target.closest('.tile-menu-btn') && !e.target.closest('.tile-dropdown')) closeAllTileDropdowns();
    });

    function getPlaylistShareLink(pl) {
      const base = `${location.origin}${location.pathname}`;
      return `${base}?playlist=${encodeURIComponent(pl.id)}&name=${encodeURIComponent(pl.name)}`;
    }

    function sharePlaylist(pl) {
      const link = getPlaylistShareLink(pl);
      navigator.clipboard?.writeText(link).catch(() => {});
      showToast(`Ссылка на «${pl.name}» скопирована`, '🔗');
    }

    function renderPlaylists() {
      const grid = document.getElementById('libraryTilesGrid');
      const addTile = document.getElementById('openCreatePlaylistBtn');
      grid.innerHTML = '';
      grid.appendChild(addTile);

      playlists.forEach(pl => {
        const tile = document.createElement('div');
        tile.className = 'square-tile';
        const subtitle = pl.tracks.length ? pluralTracks(pl.tracks.length) : 'Пусто';

        tile.innerHTML = `
          <div class="tile-dots-bg"></div>
          <div class="tile-top-row">
            <span class="tile-badge">Плейлист</span>
            <button type="button" class="tile-menu-btn" title="Действия с плейлистом">⋮</button>
          </div>
          <div class="tile-dropdown">
            <button type="button" class="act-edit">✎ Редактировать</button>
            <button type="button" class="act-share">🔗 Поделиться ссылкой</button>
            <button type="button" class="act-del danger">🗑 Удалить</button>
          </div>
          <div class="tile-footer">
            <h3>${escapeHtml(pl.name)}</h3>
            <p>${escapeHtml(subtitle)}</p>
          </div>
        `;

        const menuBtn = tile.querySelector('.tile-menu-btn');
        const dropdown = tile.querySelector('.tile-dropdown');

        menuBtn.addEventListener('click', e => {
          e.stopPropagation();
          const willOpen = !dropdown.classList.contains('open');
          closeAllTileDropdowns();
          if (willOpen) dropdown.classList.add('open');
        });

        dropdown.querySelector('.act-edit').addEventListener('click', e => {
          e.stopPropagation();
          closeAllTileDropdowns();
          openEditPlaylistModal(pl.id);
        });

        dropdown.querySelector('.act-share').addEventListener('click', e => {
          e.stopPropagation();
          closeAllTileDropdowns();
          sharePlaylist(pl);
        });

        dropdown.querySelector('.act-del').addEventListener('click', e => {
          e.stopPropagation();
          closeAllTileDropdowns();
          playlists = playlists.filter(item => item.id !== pl.id);
          savePlaylists();
          renderPlaylists();
          showToast(`Плейлист «${pl.name}» удалён`, '🗑');
        });

        tile.onclick = () => openPlaylistViewModal(pl.id);
        grid.appendChild(tile);
      });
    }

    function openCreatePlaylist(addPendingTrack = false) {
      editingPlaylistId = null;
      addTrackToNewPlaylistAfterCreate = Boolean(addPendingTrack);
      document.getElementById('playlistModalHeading').textContent = 'Новый плейлист';
      document.getElementById('confirmCreatePlaylistBtn').textContent = 'Создать плейлист';
      document.getElementById('playlistNameInput').value = '';
      document.getElementById('createPlaylistModal').classList.add('open');
      setTimeout(() => document.getElementById('playlistNameInput').focus(), 100);
    }

    function openEditPlaylistModal(id) {
      const pl = playlists.find(item => item.id === id);
      if (!pl) return;
      editingPlaylistId = id;
      document.getElementById('playlistModalHeading').textContent = 'Редактировать плейлист';
      document.getElementById('confirmCreatePlaylistBtn').textContent = 'Сохранить название';
      document.getElementById('playlistNameInput').value = pl.name;
      document.getElementById('createPlaylistModal').classList.add('open');
      setTimeout(() => document.getElementById('playlistNameInput').focus(), 100);
    }

    document.getElementById('openCreatePlaylistBtn').onclick = openCreatePlaylist;
    document.getElementById('confirmCreatePlaylistBtn').onclick = () => {
      const name = document.getElementById('playlistNameInput').value.trim();
      if (!name) return;
      if (editingPlaylistId !== null) {
        const pl = playlists.find(item => item.id === editingPlaylistId);
        if (pl) { pl.name = name; savePlaylists(); renderPlaylists(); showToast('Плейлист обновлён', '✓'); }
      } else {
        const newPlaylist = { id: Date.now(), name, tracks: [] };
        if (addTrackToNewPlaylistAfterCreate && pendingTrackToAdd) {
          newPlaylist.tracks.push(pendingTrackToAdd);
        }
        playlists.unshift(newPlaylist);
        savePlaylists(); renderPlaylists();
        showToast(addTrackToNewPlaylistAfterCreate ? `Трек добавлен в «${name}»` : `Плейлист «${name}» создан`, '✓');
      }
      addTrackToNewPlaylistAfterCreate = false;
      closeModal('createPlaylistModal');
    };

    function openPlaylistViewModal(playlistId) {
      activePlaylistId = playlistId;
      renderPlaylistViewModal();
      document.getElementById('playlistViewModal').classList.add('open');
    }

    function renderPlaylistViewModal() {
      const pl = playlists.find(item => item.id === activePlaylistId);
      if (!pl) return;
      document.getElementById('playlistViewTitle').textContent = pl.name;
      document.getElementById('playlistViewMeta').textContent = pluralTracks(pl.tracks.length);
      document.getElementById('playlistShareBtn').onclick = () => sharePlaylist(pl);
      const playBtn = document.getElementById('playlistPlayAllBtn');
      playBtn.disabled = !pl.tracks.length; playBtn.style.opacity = pl.tracks.length ? '1' : '0.45';
      playBtn.onclick = () => { if (pl.tracks.length) { startTrackFromQueue(pl.tracks, 0); closeModal('playlistViewModal'); } };
      renderTracks(pl.tracks, document.getElementById('playlistViewTracks'), pl.tracks, {
        emptyText: 'В этом плейлисте пока нет треков.',
        onRemove: trackId => { pl.tracks = pl.tracks.filter(t => t.id !== trackId); savePlaylists(); renderPlaylists(); renderPlaylistViewModal(); showToast('Трек удалён', '✕'); }
      });
    }

    function openAddToPlaylistModal(track) {
      pendingTrackToAdd = track;
      addTrackToNewPlaylistAfterCreate = false;
      document.getElementById('addToPlaylistTrackName').textContent = `${track.title} — ${track.artist}`;
      const createFromTrackBtn = document.getElementById('createPlaylistFromTrackBtn');
      if (createFromTrackBtn) createFromTrackBtn.onclick = () => {
        closeModal('addToPlaylistModal');
        openCreatePlaylist(true);
      };
      const listEl = document.getElementById('playlistPickList');
      listEl.innerHTML = '';
      playlists.forEach(pl => {
        const exists = pl.tracks.some(t => t.id === track.id);
        const btn = document.createElement('button');
        btn.className = 'pl-pick-item';
        btn.innerHTML = `${escapeHtml(pl.name)} <span>${exists ? 'Уже добавлен' : pluralTracks(pl.tracks.length)}</span>`;
        btn.onclick = () => {
          if (!exists) { pl.tracks.push(pendingTrackToAdd); savePlaylists(); renderPlaylists(); showToast(`Добавлено в «${pl.name}»`, '✓'); }
          closeModal('addToPlaylistModal');
        };
        listEl.appendChild(btn);
      });
      document.getElementById('addToPlaylistModal').classList.add('open');
    }

    // === ПРОФИЛЬ ВНУТРИ НАСТРОЕК ===
    function getTelegramAccount() {
      try {
        const saved = readStoredJSON('cybersound_telegram_account', null);
        return saved && typeof saved === 'object' ? saved : null;
      } catch (error) {
        console.warn('Не удалось прочитать привязанный Telegram-аккаунт:', error);
        return null;
      }
    }

    function getEffectiveUser() {
      const prefs = getProfilePrefs();
      const base = currentUser || { name: 'Wamer', email: '', picture: '', provider: 'Google' };
      const telegramAccount = getTelegramAccount();
      const linkedTelegram = telegramAccount?.username ? `@${telegramAccount.username}` : '';
      const telegramPicture = safeUrl(telegramAccount?.photo_url || '');
      return {
        name: prefs.name || base.name || telegramAccount?.first_name || 'Wamer',
        email: base.email || '',
        bio: prefs.bio !== undefined ? prefs.bio : 'Слушаю музыку в CyberSound',
        telegram: linkedTelegram || prefs.telegram || '',
        // Загруженная пользователем аватарка имеет приоритет; иначе фото Telegram
        // используется раньше исходной фотографии провайдера входа.
        picture: prefs.customAvatar !== undefined ? prefs.customAvatar : (telegramPicture || base.picture || ''),
        banner: prefs.banner || '',
        provider: base.provider || 'Google'
      };
    }

    function renderAvatarInto(el, picture, name) {
      if (!el) return;
      el.innerHTML = '';
      if (picture) {
        const img = document.createElement('img'); img.src = picture; img.alt = name; img.referrerPolicy = 'no-referrer';
        img.onerror = () => { el.textContent = (name || 'W').charAt(0).toUpperCase(); };
        el.appendChild(img);
      } else el.textContent = (name || 'W').charAt(0).toUpperCase();
    }

    function applyUserUI(userInput) {
      if (userInput) currentUser = userInput;
      const u = getEffectiveUser();
      document.getElementById('headerProfileName').textContent = u.name;
      renderAvatarInto(document.getElementById('headerProfileAvatar'), u.picture, u.name);
      document.getElementById('profileDisplayName').textContent = u.name;
      document.getElementById('profileDisplayEmail').textContent = u.email || '';
      renderAvatarInto(document.getElementById('profileModalAvatar'), u.picture, u.name);
      const tgEl = document.getElementById('profileDisplayTelegram');
      const tgUrl = normalizeTelegramUrl(u.telegram);
      if (tgUrl) { tgEl.href = tgUrl; tgEl.textContent = `Telegram: ${formatTelegramLabel(u.telegram)}`; tgEl.style.display = 'inline'; }
      else tgEl.style.display = 'none';
      const bannerEl = document.getElementById('profileBannerPreview');
      bannerEl.style.backgroundImage = u.banner ? `url("${u.banner.replace(/"/g, '%22')}")` : '';
      document.getElementById('securityAuthMethod').textContent = u.provider === 'Google' ? 'Google Identity Services (JWT)' : (u.provider || 'Гостевой вход');
      updateProfileStatsUI();
    }

    let telegramWidgetContext = 'login';

    function mountTelegramWidget(containerId, context) {
      const host = document.getElementById(containerId);
      if (!host) return;
      telegramWidgetContext = context;
      host.innerHTML = '';
      host.dataset.widgetReady = '1';

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.setAttribute('data-telegram-login', 'CyberSoundAuthBot');
      script.setAttribute('data-size', 'large');
      script.setAttribute('data-radius', '10');
      script.setAttribute('data-onauth', 'onTelegramAuth(user)');
      script.setAttribute('data-request-access', 'write');
      host.appendChild(script);
    }

    function renderTelegramBindingUI() {
      const host = document.getElementById('telegramSettingsWidget');
      const status = document.getElementById('telegramBindingStatus');
      const unlinkButton = document.getElementById('telegramUnlinkBtn');
      const note = document.getElementById('telegramBindingNote');
      if (!host || !status || !unlinkButton) return;

      const linkedAccount = getTelegramAccount();
      if (linkedAccount) {
        const label = linkedAccount.username
          ? `@${linkedAccount.username}`
          : `ID ${String(linkedAccount.id || '').slice(0, 18)}`;
        status.textContent = `Привязан: ${label}`;
        status.classList.add('connected');
        host.innerHTML = '';
        host.dataset.widgetReady = '0';
        host.style.display = 'none';
        unlinkButton.style.display = 'inline-flex';
        if (note) {
          note.textContent = linkedAccount.verification === 'server'
            ? 'Подпись Telegram подтверждена сервером.'
            : 'Привязка сохранена локально на этом устройстве. Для подтверждения подлинности профиля настройте серверную проверку подписи Telegram.';
        }
      } else {
        status.textContent = 'Telegram-аккаунт не привязан';
        status.classList.remove('connected');
        host.style.display = 'flex';
        unlinkButton.style.display = 'none';
        telegramWidgetContext = 'link';
        if (host.dataset.widgetReady !== '1') mountTelegramWidget('telegramSettingsWidget', 'link');
        if (note) {
          note.textContent = 'Войдите в Telegram, чтобы привязать аккаунт. Без серверной проверки подписи связь будет сохранена только локально на этом устройстве.';
        }
      }
    }

    function unlinkTelegramAccount() {
      const linkedAccount = getTelegramAccount();
      localStorage.removeItem('cybersound_telegram_account');

      const prefs = getProfilePrefs();
      const linkedLabel = linkedAccount?.username ? `@${linkedAccount.username}` : '';
      if (linkedLabel && formatTelegramLabel(prefs.telegram) === linkedLabel) {
        prefs.telegram = '';
        saveProfilePrefs(prefs);
      }

      if (currentUser?.provider === 'Telegram') {
        currentUser.telegram = '';
        currentUser.telegramUserId = '';
        localStorage.setItem('cybersound_user', JSON.stringify(currentUser));
      }

      applyUserUI(currentUser);
      renderTelegramBindingUI();
      showToast('Telegram отвязан от профиля', '↗');
    }

    document.getElementById('telegramUnlinkBtn')?.addEventListener('click', unlinkTelegramAccount);

    async function verifyTelegramAuthPayload(user) {
      if (!TELEGRAM_AUTH_VERIFY_ENDPOINT) {
        return { verified: false, user, localOnly: true };
      }

      const response = await fetch(TELEGRAM_AUTH_VERIFY_ENDPOINT, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      });

      if (!response.ok) throw new Error(`Telegram verification failed: HTTP ${response.status}`);
      const result = await response.json();
      if (result?.verified !== true) throw new Error('Сервер не подтвердил подпись Telegram.');
      return {
        verified: true,
        user: result.user && typeof result.user === 'object' ? result.user : user,
        localOnly: false
      };
    }

    window.onTelegramAuth = async function(user) {
      try {
        if (!user || user.id === undefined || !String(user.id) || !user.first_name) {
          throw new Error('Telegram вернул неполный профиль пользователя.');
        }

        const verification = await verifyTelegramAuthPayload(user);
        const verifiedUser = verification.user;
        const username = String(verifiedUser.username || user.username || '').replace(/^@/, '');
        const displayName = String(verifiedUser.first_name || user.first_name || 'Пользователь Telegram');
        const photoUrl = safeUrl(verifiedUser.photo_url || user.photo_url || '');
        const telegramAccount = {
          id: String(verifiedUser.id ?? user.id),
          first_name: displayName,
          last_name: String(verifiedUser.last_name || user.last_name || ''),
          username,
          photo_url: photoUrl,
          auth_date: Number(verifiedUser.auth_date || user.auth_date || 0),
          linkedAt: Date.now(),
          verification: verification.verified ? 'server' : 'local-only'
        };

        const settingsModalOpen = document.getElementById('settingsModal')?.classList.contains('open');
        const authModalOpen = document.getElementById('authModal')?.classList.contains('open');
        const isLinking = Boolean(settingsModalOpen && !authModalOpen);

        localStorage.setItem('cybersound_telegram_account', JSON.stringify(telegramAccount));

        const prefs = getProfilePrefs();
        if (!prefs.name) prefs.name = displayName;
        prefs.telegram = username ? `@${username}` : '';
        saveProfilePrefs(prefs);

        if (isLinking) {
          const telegramField = document.getElementById('editProfileTelegram');
          const nameField = document.getElementById('editProfileName');
          if (telegramField) telegramField.value = username ? `@${username}` : '';
          if (nameField && !nameField.value.trim()) nameField.value = displayName;
          applyUserUI(currentUser);
          renderTelegramBindingUI();
          const toastName = username ? `@${username}` : displayName;
          showToast(`Telegram привязан: ${toastName}`, '✓');
          return;
        }

        const userObj = {
          name: displayName,
          email: '',
          picture: photoUrl,
          provider: 'Telegram',
          telegram: username ? `@${username}` : '',
          telegramUserId: String(telegramAccount.id)
        };
        currentUser = userObj;
        localStorage.setItem('cybersound_user', JSON.stringify(userObj));
        applyUserUI(userObj);
        closeModal('authModal');
        const toastName = username ? `@${username}` : displayName;
        showToast(`Вход выполнен через Telegram (${toastName})`, '✦');
      } catch (error) {
        console.error('Ошибка входа через Telegram:', error);
        showToast(error?.message || 'Не удалось подтвердить Telegram-аккаунт', '!');
      }
    };

    function openSettingsTab(tabName) {
      document.querySelectorAll('.settings-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.stab === tabName));
      document.querySelectorAll('.settings-pane').forEach(p => p.classList.toggle('active', p.id === 'stab-' + tabName));
      if (tabName === 'profile') {
        const u = getEffectiveUser();
        draftAvatarDataUrl = draftBannerDataUrl = null;
        document.getElementById('editProfileName').value = u.name;
        document.getElementById('editProfileTelegram').value = u.telegram;
        document.getElementById('editProfileBio').value = u.bio;
        document.getElementById('editAvatarUrl').value = u.picture && !u.picture.startsWith('data:') ? u.picture : '';
        document.getElementById('editBannerUrl').value = u.banner && !u.banner.startsWith('data:') ? u.banner : '';
        applyUserUI();
        renderTelegramBindingUI();
      }
      renderAudioSettingsUI();
      document.getElementById('settingsModal').classList.add('open');
    }

    document.getElementById('openSettingsBtn').onclick = () => openSettingsTab('profile');
    document.getElementById('openProfileBtn').onclick = () => openSettingsTab('profile');
    document.querySelectorAll('.settings-tab-btn').forEach(btn => btn.addEventListener('click', () => openSettingsTab(btn.dataset.stab)));

    document.getElementById('avatarFileInput').addEventListener('change', async e => {
      const f = e.target.files?.[0]; if (!f) return;
      draftAvatarDataUrl = await compressImageFile(f, 260, 260, 0.84);
      renderAvatarInto(document.getElementById('profileModalAvatar'), draftAvatarDataUrl, document.getElementById('editProfileName').value || 'W');
      showToast('Аватарка готова — нажмите «Сохранить»', '✓'); e.target.value = '';
    });
    document.getElementById('bannerFileInput').addEventListener('change', async e => {
      const f = e.target.files?.[0]; if (!f) return;
      draftBannerDataUrl = await compressImageFile(f, 960, 360, 0.8);
      document.getElementById('profileBannerPreview').style.backgroundImage = `url("${draftBannerDataUrl}")`;
      showToast('Баннер готов — нажмите «Сохранить»', '✓'); e.target.value = '';
    });
    document.getElementById('resetAvatarBtn').onclick = () => { const p = getProfilePrefs(); delete p.customAvatar; saveProfilePrefs(p); draftAvatarDataUrl = null; applyUserUI(); showToast('Аватарка сброшена', '↺'); };
    document.getElementById('resetBannerBtn').onclick = () => { const p = getProfilePrefs(); delete p.banner; saveProfilePrefs(p); draftBannerDataUrl = null; applyUserUI(); showToast('Баннер сброшен', '↺'); };

    document.getElementById('saveProfileBtn').onclick = () => {
      const p = getProfilePrefs();
      const name = document.getElementById('editProfileName').value.trim();
      const bio = document.getElementById('editProfileBio').value.trim();
      const tg = document.getElementById('editProfileTelegram').value.trim();
      const avUrl = safeUrl(document.getElementById('editAvatarUrl').value.trim());
      const bnUrl = safeUrl(document.getElementById('editBannerUrl').value.trim());
      if (name) p.name = name;
      p.bio = bio; p.telegram = tg;
      if (draftAvatarDataUrl) p.customAvatar = draftAvatarDataUrl; else if (avUrl) p.customAvatar = avUrl;
      if (draftBannerDataUrl) p.banner = draftBannerDataUrl; else if (bnUrl) p.banner = bnUrl;
      saveProfilePrefs(p); draftAvatarDataUrl = draftBannerDataUrl = null;
      applyUserUI(); showToast('Профиль сохранён', '✓'); closeModal('settingsModal');
    };

    document.querySelectorAll('.accent-swatch').forEach(btn => btn.addEventListener('click', () => { applyAccentTheme(btn.dataset.accent); showToast('Акцент обновлён', '✦'); }));

    // === GOOGLE OAUTH (БЕЗ ИЗМЕНЕНИЙ) ===
    let googleInitDone = false;
    function handleGoogleCredentialResponse(response) {
      if (!response?.credential) return;
      try {
        const payload = parseJwtUtf8(response.credential);
        const userObj = { name: payload.name || 'Пользователь Google', email: payload.email || '', picture: safeUrl(payload.picture || ''), provider: 'Google' };
        currentUser = userObj; localStorage.setItem('cybersound_user', JSON.stringify(userObj));
        applyUserUI(userObj); closeModal('authModal'); showToast(`С возвращением, ${userObj.name}!`, '✦');
      } catch (err) { console.error(err); }
    }
    function initGoogleSignIn() {
      if (googleInitDone || !window.google?.accounts?.id) return;
      googleInitDone = true;
      google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleCredentialResponse, auto_select: false, cancel_on_tap_outside: true });
      const c = document.getElementById('googleBtnContainer');
      if (c) { c.innerHTML = ''; google.accounts.id.renderButton(c, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: 340, locale: 'ru' }); }
    }
    function waitForGoogleScript(attempt = 0) {
      if (window.google?.accounts?.id) { initGoogleSignIn(); return; }
      if (attempt < 40) setTimeout(() => waitForGoogleScript(attempt + 1), 150);
    }
    function checkAuth() {
      const saved = readStoredJSON('cybersound_user', null);
      mountTelegramWidget('telegramLoginWidget', 'login');
      if (!saved) {
        document.getElementById('authModal').classList.add('open');
        waitForGoogleScript();
      } else {
        currentUser = saved;
        applyUserUI(saved);
      }
      if (document.getElementById('settingsModal')?.classList.contains('open')) renderTelegramBindingUI();
    }
    function resetAccount() {
      if (window.google?.accounts?.id) google.accounts.id.disableAutoSelect();
      currentUser = null; localStorage.removeItem('cybersound_user');
      closeModal('settingsModal'); document.getElementById('authModal').classList.add('open'); waitForGoogleScript();
    }

    document.getElementById('toggleGaplessBtn').onclick = () => { audioSettings.gapless = !audioSettings.gapless; saveAudioSettings(); };
    document.getElementById('toggleCrossfadeBtn').onclick = () => { audioSettings.crossfade = !audioSettings.crossfade; saveAudioSettings(); };
    document.getElementById('toggleNormalizeBtn').onclick = () => { audioSettings.normalize = !audioSettings.normalize; saveAudioSettings(); };

    const notificationSheet = document.getElementById('notificationSheet');
    document.getElementById('openNotificationSheetBtn').onclick = () => { renderAudioSettingsUI(); notificationSheet.classList.add('open'); };
    document.getElementById('closeNotificationSheetBtn').onclick = () => notificationSheet.classList.remove('open');
    notificationSheet.onclick = e => { if (e.target === notificationSheet) notificationSheet.classList.remove('open'); };
    document.querySelectorAll('.sheet-option').forEach(opt => opt.addEventListener('click', () => {
      audioSettings.notificationBehavior = opt.dataset.notif; saveAudioSettings();
      if (audioSettings.notificationBehavior === 'none') handleResumeAfterInterruption();
      notificationSheet.classList.remove('open');
    }));

    document.querySelectorAll('.modal-overlay').forEach(ov => ov.addEventListener('click', e => { if (e.target === ov && ov.id !== 'authModal') ov.classList.remove('open'); }));
    function closeModal(id) { document.getElementById(id).classList.remove('open'); }

    // === МАТРИЦА + ВИЗУАЛИЗАТОР ПОЛНОГО ЭКРАНА ===
    const canvas = document.getElementById('dotMatrix');
    const ctx = canvas.getContext('2d');
    const fsCanvas = document.getElementById('fsVisualizer');
    const fsCtx = fsCanvas.getContext('2d');
    let time = 0;

    function resizeCanvases() {
      const dpr = window.devicePixelRatio || 1;
      [canvas, fsCanvas].forEach(c => {
        const r = c.getBoundingClientRect();
        if (!r.width || !r.height) return;
        c.width = r.width * dpr; c.height = r.height * dpr;
        c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
      });
    }
    window.addEventListener('resize', resizeCanvases);
    resizeCanvases();

    function drawMatrix() {
      const r = canvas.getBoundingClientRect();
      if (r.width && r.height) {
        ctx.clearRect(0, 0, r.width, r.height);
        const spacing = 10, cols = Math.floor(r.width / spacing), rows = Math.floor(r.height / spacing);
        const ox = (r.width - cols * spacing) / 2, oy = (r.height - rows * spacing) / 2;
        let bass = 0, mid = 0;
        if (isPlaying && analyser && freqData) {
          analyser.getByteFrequencyData(freqData);
          bass = (freqData[0] + freqData[1] + freqData[2] + freqData[3]) / 1020;
          mid = (freqData[4] + freqData[5] + freqData[6] + freqData[7]) / 1020;
        }
        const cx1 = r.width * 0.4 + Math.cos(time * 0.85) * (24 + bass * 18);
        const cy1 = r.height * 0.54 + Math.sin(time * 1.1) * (18 + mid * 14);
        const cx2 = r.width * 0.6 + Math.sin(time * 0.75) * (24 + mid * 18);
        const cy2 = r.height * 0.46 + Math.cos(time * 0.95) * (20 + bass * 14);
        const power = 1 + bass * 0.65;
        for (let i = 0; i < cols; i++) {
          for (let j = 0; j < rows; j++) {
            const x = ox + i * spacing + 5, y = oy + j * spacing + 5;
            const d1 = Math.hypot(x - cx1, y - cy1), d2 = Math.hypot(x - cx2, y - cy2);
            const field = (1800 * power) / (d1 * d1 + 120) + (2000 * power) / (d2 * d2 + 120);
            if (field > 0.22) {
              ctx.beginPath();
              ctx.arc(x, y, Math.max(0.7, Math.min(3.8, (field - 0.22) * 5.8)), 0, Math.PI * 2);
              ctx.fillStyle = field > 0.55 ? `rgba(${currentAccentRgb}, ${Math.min(1, (field - 0.22) * 2.2)})` : `rgba(255,255,255,${Math.min(1, (field - 0.22) * 2.2) * 0.78})`;
              ctx.fill();
            }
          }
        }
      }

      if (fullscreenPlayer.classList.contains('open')) {
        const fr = fsCanvas.getBoundingClientRect();
        if (fr.width && fr.height) {
          fsCtx.clearRect(0, 0, fr.width, fr.height);
          const bars = 32, gap = fr.width / bars;
          for (let i = 0; i < bars; i++) {
            const raw = (isPlaying && analyser && freqData) ? (freqData[i % freqData.length] / 255) : (0.18 + 0.14 * Math.sin(time * 2.4 + i * 0.45));
            const bh = Math.max(6, raw * (fr.height - 12));
            fsCtx.fillStyle = `rgba(${currentAccentRgb}, 0.9)`;
            fsCtx.beginPath();
            fsCtx.roundRect(i * gap + 2, (fr.height - bh) / 2, Math.max(3, gap - 4), bh, 6);
            fsCtx.fill();
          }
        }
      }

      time += isPlaying ? 0.048 : 0.013;
      requestAnimationFrame(drawMatrix);
    }

    // === СТАРТ ===
    applyAccentTheme(localStorage.getItem('cybersound_accent') || 'cyan');
    updateVolumeUI(); updateModeButtonsUI(); renderAudioSettingsUI();
    renderPlaylists(); renderFavoritesView(); renderHistoryView();
    checkAuth(); drawMatrix(); initMusicEngine();