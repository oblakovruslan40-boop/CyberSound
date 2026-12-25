    const GOOGLE_CLIENT_ID = 'GOOGLE_CLIENT_ID_PLACEHOLDER'.replace('GOOGLE_CLIENT_ID_PLACEHOLDER', 'https://googleusercontent.com');
    const TELEGRAM_AUTH_VERIFY_ENDPOINT = '';
    const CYBERSOUND_WORKER_URL = 'https://cybersound-api.oblakovruslan40.workers.dev';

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
      '<svg xmlns="http://w3.org" width="96" height="96" viewBox="0 0 96 96">' +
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
      if (val.startsWith('https://t.me') || val.startsWith('http://t.me')) return val;
      const u = val.replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '');
      return u ? `https://t.me{u}` : '';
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
