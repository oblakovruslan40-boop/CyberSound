const GOOGLE_CLIENT_ID = '';
const TELEGRAM_AUTH_VERIFY_ENDPOINT = '';
const CYBERSOUND_WORKER_URL = 'https://cybersound-api.oblakovruslan40.workers.dev';
const CACHE_STORAGE_NAME = 'cybersound-audio-cache-v1';
const SEARCH_CACHE_TTL_MS = 30 * 60 * 1000;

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
  }, 2400);
}

document.addEventListener('pointerdown', (e) => {
  const target = e.target.closest('.play-big-btn, .nav-btn, .logo-btn, .profile-chip, .trends-link-btn, .toggle-pill, .settings-tab-btn, .primary-btn, .secondary-btn, .logout-btn, .track-play-btn, .track-add-btn, .track-like-btn, .mp-btn, .oauth-btn, .sheet-option, .accent-swatch, .fs-pill-btn, .fs-big-play, .quick-card');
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
  const value = String(raw || '').trim();
  if (!value) return '';
  let username = value;
  try {
    if (/^(https?:\/\/)?(www\.)?t\.me\//i.test(value)) {
      const parsed = new URL(value.startsWith('http') ? value : `https://${value}`);
      if (!['t.me', 'www.t.me'].includes(parsed.hostname.toLowerCase())) return '';
      username = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    }
  } catch {
    return '';
  }
  username = username.replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '');
  return username ? `https://t.me/${username}` : '';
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

// === ХРАНИЛИЩЕ И ОФЛАЙН-КЭШ ===
function readStoredJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === '') return fallback;
    const value = JSON.parse(raw);
    return value == null ? fallback : value;
  } catch {
    return fallback;
  }
}

let currentUser = readStoredJSON('cybersound_user', null);
const normalizeLegacyMusicTrack = track => (track?.provider === 'soundcloud' && track.sourceUrl)
  ? { ...track, provider: 'soundcloud-embed', streamUrl: '', streamCandidates: [] }
  : track;

let favorites = (Array.isArray(readStoredJSON('cybersound_favorites', [])) ? readStoredJSON('cybersound_favorites', []) : [])
  .filter(track => track && typeof track === 'object').map(normalizeLegacyMusicTrack);
let historyList = (Array.isArray(readStoredJSON('cybersound_history', [])) ? readStoredJSON('cybersound_history', []) : [])
  .filter(track => track && typeof track === 'object').map(normalizeLegacyMusicTrack);
let offlineTracks = (Array.isArray(readStoredJSON('cybersound_offline_tracks', [])) ? readStoredJSON('cybersound_offline_tracks', []) : [])
  .filter(track => track && typeof track === 'object');
let downloadingTrackIds = new Set();

localStorage.setItem('cybersound_favorites', JSON.stringify(favorites));
localStorage.setItem('cybersound_history', JSON.stringify(historyList));
localStorage.setItem('cybersound_offline_tracks', JSON.stringify(offlineTracks));

let searchHistory = readStoredJSON('cybersound_search_queries', ['Noize MC', 'KAMZONER', 'Автоспорт']);
if (!Array.isArray(searchHistory)) searchHistory = ['Noize MC', 'KAMZONER', 'Автоспорт'];
searchHistory = searchHistory.filter(item => typeof item === 'string' && item.trim());
let totalPlaysCount = Number(localStorage.getItem('cybersound_total_plays')) || historyList.length;
let activeVibeFilter = 'all';

let draftAvatarDataUrl = null;
let draftBannerDataUrl = null;

function getProfilePrefs() {
  const value = readStoredJSON('cybersound_profile_prefs', {});
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
function saveProfilePrefs(prefs) { localStorage.setItem('cybersound_profile_prefs', JSON.stringify(prefs)); }

function getFavoritePlaylistTracks() {
  const favPl = (Array.isArray(playlists) ? playlists : []).find(
    p => String(p.name || '').trim().toLowerCase() === 'любимое' || p.id === 101
  );
  return Array.isArray(favPl?.tracks) ? favPl.tracks : [];
}

function isTrackInFavoritePool(id) {
  const sid = String(id);
  if (favorites.some(t => String(t.id) === sid)) return true;
  return getFavoritePlaylistTracks().some(t => String(t.id) === sid);
}

function isTrackLiked(id) { return favorites.some(t => String(t.id) === String(id)); }
function isTrackOffline(id) { return offlineTracks.some(t => String(t.id) === String(id)); }

function toggleFavoriteTrack(track) {
  if (!track) return;
  const idx = favorites.findIndex(t => String(t.id) === String(track.id));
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

function getOfflineCacheKey(trackId) {
  return `https://cybersound.offline/${encodeURIComponent(String(trackId))}`;
}


const STORAGE_KEYS = {
  playlists: 'cybersound_playlists',
  audioSettings: 'cybersound_audio_settings',
  currentAccent: 'cybersound_accent'
};

let playlists = readStoredJSON(STORAGE_KEYS.playlists, []);
if (!Array.isArray(playlists)) playlists = [];
playlists = playlists.filter(item => item && typeof item === 'object' && Array.isArray(item.tracks));

let audioSettings = readStoredJSON(STORAGE_KEYS.audioSettings, {});
if (!audioSettings || typeof audioSettings !== 'object' || Array.isArray(audioSettings)) audioSettings = {};
audioSettings = {
  volume: Number.isFinite(Number(audioSettings.volume)) ? Math.min(1, Math.max(0, Number(audioSettings.volume))) : 1,
  playbackRate: Number.isFinite(Number(audioSettings.playbackRate)) ? Math.min(2, Math.max(0.5, Number(audioSettings.playbackRate))) : 1,
  gapless: Boolean(audioSettings.gapless),
  crossfade: Boolean(audioSettings.crossfade),
  normalize: Boolean(audioSettings.normalize),
  equalizer: {
    low: Number(audioSettings.equalizer?.low) || 0,
    mid: Number(audioSettings.equalizer?.mid) || 0,
    high: Number(audioSettings.equalizer?.high) || 0
  },
  notificationBehavior: ['duck', 'pause', 'none'].includes(audioSettings.notificationBehavior)
    ? audioSettings.notificationBehavior : 'duck'
};

const audio = document.getElementById('audioPlayer') || new Audio();
audio.preload = 'metadata';
audio.crossOrigin = 'anonymous';
audio.playsInline = true;
audio.volume = audioSettings.volume;
audio.playbackRate = audioSettings.playbackRate;

let currentTrack = null;
let currentQueue = [];
let currentQueueIndex = -1;
let smartVibeQueue = [];
let homeCatalog = [];
let currentSearchResults = [];
let currentPlaylistId = null;
let pendingPlaylistTrackId = null;
let repeatMode = 'off';
let shuffleEnabled = false;
let shufflePlayedIds = new Set();
let isMuted = false;
let lastVolume = audio.volume || 1;
let searchDebounceTimer = null;
let sleepTimerId = null;
let sleepTimerTicker = null;
let sleepTimerEndsAt = 0;
let audioFallbackAttemptedFor = '';
let audioContext = null;
let mediaSourceNode = null;
let eqLowFilter = null;
let eqMidFilter = null;
let eqHighFilter = null;
let compressorNode = null;
let masterGainNode = null;
let visualizerFrameId = 0;
let visualizerLastFrame = 0;
let currentObjectUrl = '';
let preloaderAudio = null;
let preloaderTrackId = '';
let isSeeking = false;
const tracksById = new Map();
const objectUrlsByTrack = new Map();
const searchResultCache = new Map();

function safeJsonStringify(value) {
  try { return JSON.stringify(value); } catch { return '{}'; }
}

function persistArray(key, value) {
  try { localStorage.setItem(key, safeJsonStringify(value)); }
  catch (error) { console.warn(`CyberSound: не удалось сохранить ${key}`, error); }
}

function persistAudioSettings() {
  persistArray(STORAGE_KEYS.audioSettings, audioSettings);
}

function savePlaylists() {
  persistArray(STORAGE_KEYS.playlists, playlists);
}

function normalizeDurationSeconds(value) {
  if (value == null || value === '') return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  const text = String(value).trim();
  if (/^\d+(\.\d+)?$/.test(text)) return Math.max(0, Math.floor(Number(text)));
  const parts = text.split(':').map(part => Number(part));
  if (parts.length >= 2 && parts.every(Number.isFinite)) {
    return Math.max(0, Math.floor(parts.reduce((total, part) => total * 60 + part, 0)));
  }
  return 0;
}

function getTrackId(raw, index = 0) {
  const value = raw?.id ?? raw?.trackId ?? raw?.track_id ?? raw?.videoId ??
    raw?.video_id ?? raw?.key ?? raw?.permalink ?? raw?.url ?? raw?.sourceUrl;
  if (value != null && String(value).trim()) return String(value);
  const title = raw?.title ?? raw?.name ?? `Трек ${index + 1}`;
  const artist = raw?.artist ?? raw?.author ?? raw?.uploader ?? '';
  return `${String(title)}::${String(artist)}`.toLowerCase();
}

function normalizeTrack(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title ?? raw.name ?? raw.trackName ?? raw.track_name ?? 'Без названия').trim();
  const artistValue = raw.artist ?? raw.artists ?? raw.author ?? raw.uploader ?? raw.performer ?? raw.channel ?? 'Неизвестный исполнитель';
  const artist = Array.isArray(artistValue)
    ? artistValue.map(item => typeof item === 'string' ? item : (item?.name || '')).filter(Boolean).join(', ')
    : (typeof artistValue === 'object' ? String(artistValue?.name || 'Неизвестный исполнитель') : String(artistValue));
  const durationRaw = raw.durationSeconds ?? raw.duration_seconds ?? raw.duration ?? raw.length ?? raw.time ?? 0;
  const durationSeconds = normalizeDurationSeconds(durationRaw);
  const image = raw.thumbnail ?? raw.thumbnailUrl ?? raw.thumbnail_url ?? raw.cover ??
    raw.coverUrl ?? raw.cover_url ?? raw.artwork ?? raw.artwork_url ?? raw.image ?? raw.picture ?? raw.albumArt ?? '';
  const streamUrl = raw.streamUrl ?? raw.stream_url ?? raw.audioUrl ?? raw.audio_url ?? raw.audio ??
    raw.downloadUrl ?? raw.download_url ?? '';
  const sourceUrl = raw.sourceUrl ?? raw.source_url ?? raw.permalink_url ?? raw.permalink ?? raw.url ?? '';
  const id = getTrackId(raw, index);
  const track = {
    id,
    title,
    artist: artist || 'Неизвестный исполнитель',
    durationSeconds,
    duration: durationSeconds ? formatTime(durationSeconds) : (typeof durationRaw === 'string' ? durationRaw : '—'),
    thumbnail: safeUrl(String(image || '')),
    streamUrl: safeUrl(String(streamUrl || '')),
    sourceUrl: safeUrl(String(sourceUrl || '')),
    provider: String(raw.provider ?? raw.source ?? raw.platform ?? 'worker'),
    videoId: String(raw.videoId ?? raw.video_id ?? raw.youtubeId ?? raw.youtube_id ?? ''),
    album: String(raw.album ?? ''),
    addedAt: Number(raw.addedAt) || Date.now()
  };
  return track;
}

function normalizeTrackList(payload) {
  let value = payload;
  for (let depth = 0; depth < 4; depth++) {
    if (Array.isArray(value)) return value.map((item, i) => normalizeTrack(item, i)).filter(Boolean);
    if (!value || typeof value !== 'object') return [];
    const keys = ['tracks', 'results', 'items', 'songs', 'videos', 'data', 'music', 'list'];
    const key = keys.find(name => value[name] != null);
    if (!key) return [];
    value = value[key];
  }
  return [];
}

function rememberTracks(list) {
  list.forEach(track => {
    const normalized = normalizeTrack(track);
    if (normalized) tracksById.set(String(normalized.id), normalized);
  });
}

function dedupeTracks(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(track => {
    if (!track) return false;
    const key = String(track.id);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function workerEndpoint(path) {
  return `${CYBERSOUND_WORKER_URL.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 18000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      mode: 'cors',
      credentials: 'omit'
    });
  } finally {
    clearTimeout(timeout);
  }
}

function unwrapApiError(payload, fallback = 'Worker вернул неожиданный ответ.') {
  if (payload && typeof payload === 'object') {
    const message = payload.error ?? payload.message ?? payload.detail;
    if (message) return String(message);
  }
  return fallback;
}

async function fetchSearchPayload(query) {
  const urls = [
    workerEndpoint(`/api/search?q=${encodeURIComponent(query)}&limit=30`),
    workerEndpoint(`/api/search?query=${encodeURIComponent(query)}&limit=30`)
  ];
  let lastError = null;
  for (const url of urls) {
    try {
      const response = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } });
      const contentType = response.headers.get('content-type') || '';
      const text = await response.text();
      let payload;
      try { payload = text ? JSON.parse(text) : {}; }
      catch { throw new Error(`Ответ /api/search не является JSON (HTTP ${response.status}).`); }
      if (!response.ok) {
        lastError = new Error(unwrapApiError(payload, `Ошибка поиска: HTTP ${response.status}`));
        continue;
      }
      if (!contentType.includes('json') && typeof payload !== 'object') {
        throw new Error('Worker вернул неподдерживаемый формат ответа.');
      }
      if (payload?.success === false || payload?.ok === false) {
        lastError = new Error(unwrapApiError(payload));
        continue;
      }
      const list = normalizeTrackList(payload);
      if (list.length) return list;
      if (Array.isArray(payload)) return list;
      const message = unwrapApiError(payload, 'По запросу не найдено треков.');
      if (payload?.error) lastError = new Error(message);
      else return [];
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('Не удалось выполнить поиск через Cloudflare Worker.');
}

async function searchMusic(query, { force = false } = {}) {
  const cleaned = String(query || '').trim();
  if (!cleaned) return [];
  const cacheKey = cleaned.toLowerCase();
  const now = Date.now();
  const inMemory = searchResultCache.get(cacheKey);
  if (!force && inMemory && now - inMemory.timestamp < SEARCH_CACHE_TTL_MS) return inMemory.tracks;

  const storedKey = `cybersound_search_cache:${cacheKey}`;
  if (!force) {
    const stored = readStoredJSON(storedKey, null);
    if (stored && Array.isArray(stored.tracks) && now - Number(stored.timestamp) < SEARCH_CACHE_TTL_MS) {
      const normalized = stored.tracks.map((item, i) => normalizeTrack(item, i)).filter(Boolean);
      searchResultCache.set(cacheKey, { timestamp: stored.timestamp, tracks: normalized });
      rememberTracks(normalized);
      return normalized;
    }
  }

  const list = await fetchSearchPayload(cleaned);
  const tracks = dedupeTracks(list);
  rememberTracks(tracks);
  searchResultCache.set(cacheKey, { timestamp: now, tracks });
  try {
    persistArray(storedKey, { timestamp: now, tracks });
    const searchKeys = readStoredJSON('cybersound_search_cache_keys', []);
    const keys = [cacheKey, ...(Array.isArray(searchKeys) ? searchKeys.filter(key => key !== cacheKey) : [])].slice(0, 18);
    persistArray('cybersound_search_cache_keys', keys);
  } catch {}
  return tracks;
}

function buildWorkerStreamUrl(track) {
  const params = new URLSearchParams();
  const directWorkerUrl = track?.streamUrl && track.streamUrl.startsWith(CYBERSOUND_WORKER_URL);
  if (directWorkerUrl) return track.streamUrl;
  const candidateUrl = safeUrl(track?.streamUrl || track?.sourceUrl || '');
  if (candidateUrl) params.set('url', candidateUrl);
  if (track?.id) params.set('id', String(track.id));
  if (track?.videoId) params.set('videoId', String(track.videoId));
  if (track?.provider) params.set('provider', String(track.provider));
  if (track?.title) params.set('title', String(track.title));
  if (track?.artist) params.set('artist', String(track.artist));
  return `${workerEndpoint('/api/stream')}?${params.toString()}`;
}

function extractStreamUrl(payload) {
  if (!payload || typeof payload !== 'object') return '';
  const candidates = [
    payload.streamUrl, payload.stream_url, payload.audioUrl, payload.audio_url,
    payload.downloadUrl, payload.download_url, payload.url, payload.src,
    payload.data?.streamUrl, payload.data?.stream_url, payload.data?.audioUrl,
    payload.data?.url, payload.result?.url
  ];
  for (const value of candidates) {
    const url = safeUrl(String(value || ''));
    if (url) return url;
  }
  return '';
}

async function fetchResolvedAudioResponse(track) {
  const endpoint = buildWorkerStreamUrl(track);
  let response = await fetchWithTimeout(endpoint, {
    headers: { Accept: 'audio/*, application/octet-stream, application/json;q=0.9, */*;q=0.8' }
  }, 45000);
  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Не удалось получить аудиопоток (HTTP ${response.status}). ${errorText.slice(0, 180)}`);
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('json')) {
    let payload;
    try { payload = await response.json(); }
    catch { throw new Error('Worker вернул некорректный JSON для аудиопотока.'); }
    const resolvedUrl = extractStreamUrl(payload);
    if (!resolvedUrl) throw new Error(unwrapApiError(payload, 'В ответе /api/stream нет ссылки на аудио.'));
    response = await fetchWithTimeout(resolvedUrl, {
      headers: { Accept: 'audio/*, application/octet-stream, */*' }
    }, 45000);
    if (!response.ok) throw new Error(`Не удалось загрузить аудио по полученной ссылке (HTTP ${response.status}).`);
  }

  const finalType = (response.headers.get('content-type') || '').toLowerCase();
  if (response.type === 'opaque') throw new Error('Worker не разрешил CORS-доступ к аудиопотоку.');
  if (finalType.includes('text/html') || finalType.includes('application/json')) {
    const excerpt = (await response.clone().text().catch(() => '')).slice(0, 160);
    throw new Error(`Вместо аудио получен ответ ${finalType || 'неизвестного типа'}: ${excerpt}`);
  }
  return response;
}

async function getAudioCache() {
  if (!('caches' in window)) throw new Error('Этот браузер не поддерживает Cache API.');
  return caches.open(CACHE_STORAGE_NAME);
}

async function hasTrackInCache(trackId) {
  if (!('caches' in window)) return false;
  try {
    const cache = await caches.open(CACHE_STORAGE_NAME);
    return Boolean(await cache.match(getOfflineCacheKey(trackId)));
  } catch {
    return false;
  }
}

async function downloadTrackToCache(track) {
  const normalized = normalizeTrack(track);
  if (!normalized) throw new Error('Не удалось определить трек для загрузки.');
  const id = String(normalized.id);
  if (downloadingTrackIds.has(id)) return false;
  if (!('caches' in window)) throw new Error('Cache API недоступен. Откройте сайт по HTTPS или на localhost.');

  downloadingTrackIds.add(id);
  updateTrackButtons(id);
  showToast(`Загрузка в офлайн: ${normalized.title}`, '⇩');
  try {
    const cache = await getAudioCache();
    const response = await fetchResolvedAudioResponse(normalized);
    const contentLength = Number(response.headers.get('content-length')) || 0;
    if (contentLength > 180 * 1024 * 1024) {
      throw new Error('Файл слишком большой для локального офлайн-кэша (лимит приложения — 180 МБ).');
    }
    const storedResponse = new Response(response.clone().body, {
      status: response.status,
      statusText: response.statusText,
      headers: new Headers(response.headers)
    });
    storedResponse.headers.set('X-CyberSound-Track-Id', id);
    storedResponse.headers.set('X-CyberSound-Track-Title', normalized.title.slice(0, 180));
    await cache.put(getOfflineCacheKey(id), storedResponse);
    if (!offlineTracks.some(item => String(item.id) === id)) {
      offlineTracks.unshift(normalized);
    } else {
      offlineTracks = offlineTracks.map(item => String(item.id) === id ? normalized : item);
    }
    persistArray('cybersound_offline_tracks', offlineTracks);
    refreshOfflineView();
    refreshAllTrackViews();
    showToast(`Сохранено офлайн: ${normalized.title}`, '✓');
    return true;
  } catch (error) {
    showToast(error?.message || 'Не удалось сохранить трек.', '!');
    throw error;
  } finally {
    downloadingTrackIds.delete(id);
    updateTrackButtons(id);
  }
}

async function deleteTrackFromCache(trackId) {
  const id = String(trackId);
  try {
    if ('caches' in window) {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      await cache.delete(getOfflineCacheKey(id));
    }
    offlineTracks = offlineTracks.filter(track => String(track.id) !== id);
    persistArray('cybersound_offline_tracks', offlineTracks);
    refreshOfflineView();
    refreshAllTrackViews();
    showToast('Трек удалён из офлайн-кэша.', '✓');
  } catch (error) {
    showToast(error?.message || 'Не удалось удалить трек из кэша.', '!');
  }
}

async function clearOfflineCache() {
  if (!confirm('Удалить все скачанные треки из офлайн-кэша?')) return;
  try {
    if ('caches' in window) await caches.delete(CACHE_STORAGE_NAME);
    offlineTracks = [];
    persistArray('cybersound_offline_tracks', offlineTracks);
    refreshOfflineView();
    refreshAllTrackViews();
    showToast('Офлайн-кэш очищен.', '✓');
  } catch (error) {
    showToast(error?.message || 'Не удалось очистить кэш.', '!');
  }
}

async function getOfflineObjectUrl(track) {
  const id = String(track.id);
  const existing = objectUrlsByTrack.get(id);
  if (existing) return existing;
  const cache = await getAudioCache();
  const response = await cache.match(getOfflineCacheKey(id));
  if (!response) return '';
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  objectUrlsByTrack.set(id, url);
  return url;
}

function isCurrentTrack(track) {
  return Boolean(currentTrack && track && String(currentTrack.id) === String(track.id));
}

function updateTrackButtons(trackId) {
  const id = String(trackId);
  document.querySelectorAll('.track-item[data-track-id]').forEach(row => {
    if (row.dataset.trackId !== id) return;
    const like = row.querySelector('[data-action="like"]');
    const offline = row.querySelector('[data-action="offline"]');
    if (like) {
      const liked = isTrackLiked(id);
      like.classList.toggle('liked', liked);
      like.textContent = liked ? '♥' : '♡';
      like.title = liked ? 'Убрать из избранного' : 'В избранное';
    }
    if (offline) {
      const saved = isTrackOffline(id);
      offline.classList.toggle('saved', saved);
      offline.textContent = downloadingTrackIds.has(id) ? '…' : (saved ? '✓' : '⇩');
      offline.title = saved ? 'Удалить из офлайн-кэша' : 'Скачать для офлайн';
      offline.disabled = downloadingTrackIds.has(id);
    }
    row.classList.toggle('playing', isCurrentTrack(tracksById.get(id)));
  });
}

function renderTrackList(containerOrId, tracks, options = {}) {
  const container = typeof containerOrId === 'string'
    ? document.getElementById(containerOrId)
    : containerOrId;
  if (!container) return;
  const list = dedupeTracks((tracks || []).map((track, i) => normalizeTrack(track, i)).filter(Boolean));
  rememberTracks(list);
  if (!list.length) {
    container.innerHTML = `<div class="empty-state">${escapeHtml(options.emptyText || 'Здесь пока нет треков.')}</div>`;
    return;
  }

  container.innerHTML = list.map(track => {
    const id = String(track.id);
    const cover = safeUrl(track.thumbnail);
    const title = escapeHtml(track.title);
    const artist = escapeHtml(track.artist);
    const duration = escapeHtml(track.duration || '—');
    const liked = isTrackLiked(id);
    const saved = isTrackOffline(id);
    const isPlaying = isCurrentTrack(track);
    const coverMarkup = cover
      ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
      : `<span>${escapeHtml((track.title || '♪').slice(0, 2).toUpperCase())}</span>`;
    return `
      <article class="track-item${isPlaying ? ' playing' : ''}" data-track-id="${escapeHtml(id)}" tabindex="0" role="group">
        <div class="track-cover">${coverMarkup}<div class="track-cover-overlay">▶</div></div>
        <div class="track-info">
          <div class="track-title" title="${title}">${title}</div>
          <div class="track-artist" title="${artist}">${artist}</div>
        </div>
        <span class="track-duration">${duration}</span>
        <div class="track-actions">
          <button class="track-play-btn" type="button" data-action="play" title="Воспроизвести">▶</button>
          <button class="track-like-btn${liked ? ' liked' : ''}" type="button" data-action="like" title="${liked ? 'Убрать из избранного' : 'В избранное'}">${liked ? '♥' : '♡'}</button>
          <button class="track-add-btn" type="button" data-action="add" title="Добавить в плейлист">＋</button>
          <button class="track-offline-btn${saved ? ' saved' : ''}" type="button" data-action="offline" title="${saved ? 'Удалить из офлайн-кэша' : 'Скачать для офлайн'}">${downloadingTrackIds.has(id) ? '…' : (saved ? '✓' : '⇩')}</button>
        </div>
      </article>`;
  }).join('');
}

function refreshOfflineView() {
  const count = document.getElementById('offlineTrackCount');
  if (count) count.textContent = `${offlineTracks.length} ${getRussianTrackWord(offlineTracks.length)}`;
  renderTrackList('offlineTrackList', offlineTracks, {
    emptyText: 'Пока нет сохранённых треков. Нажмите кнопку загрузки рядом с треком.'
  });
}

function getRussianTrackWord(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'трек';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'трека';
  return 'треков';
}

function renderLibrary() {
  const grid = document.getElementById('libraryTilesGrid');
  const trackArea = document.getElementById('libraryPlaylistTracks');
  if (!grid || !trackArea) return;
  grid.querySelectorAll('.user-playlist-tile').forEach(node => node.remove());

  const cards = playlists.map(playlist => {
    const id = escapeHtml(String(playlist.id));
    const name = escapeHtml(playlist.name || 'Новый плейлист');
    const count = Array.isArray(playlist.tracks) ? playlist.tracks.length : 0;
    return `<div class="square-tile user-playlist-tile" data-playlist-id="${id}" role="button" tabindex="0">
      <div class="tile-top-row"><span class="tile-badge">${count} ${getRussianTrackWord(count)}</span>
      <button class="tile-menu-btn" type="button" data-playlist-action="delete" title="Удалить плейлист">⋯</button></div>
      <div class="tile-dots-bg"></div><div class="add-plus-circle">♫</div>
      <div><h3>${name}</h3><p style="font-size:13px;color:var(--text-muted);margin-top:4px;">Открыть подборку</p></div>
    </div>`;
  }).join('');
  grid.insertAdjacentHTML('beforeend', cards);
  if (playlists.length) {
    trackArea.innerHTML = playlists.map(playlist => {
      const name = escapeHtml(playlist.name || 'Плейлист');
      const size = Array.isArray(playlist.tracks) ? playlist.tracks.length : 0;
      return `<div class="track-item" data-playlist-id="${escapeHtml(String(playlist.id))}" role="button" tabindex="0">
        <div class="track-cover">♫</div><div class="track-info"><div class="track-title">${name}</div>
        <div class="track-artist">${size} ${getRussianTrackWord(size)}</div></div><span class="track-duration">Открыть ›</span>
      </div>`;
    }).join('');
  } else {
    trackArea.innerHTML = '<div class="empty-state">Создайте плейлист или добавьте в него треки из поиска.</div>';
  }
}

function refreshAllTrackViews() {
  renderTrackList('favoritesTrackList', favorites, { emptyText: 'Добавляйте понравившиеся композиции кнопкой ♡.' });
  renderTrackList('historyTrackList', historyList, { emptyText: 'История прослушиваний пока пуста.' });
  renderTrackList('homeTrackList', smartVibeQueue.length ? smartVibeQueue : homeCatalog, {
    emptyText: 'Выполните поиск, чтобы найти музыку.'
  });
  refreshOfflineView();
  renderLibrary();
  renderQueue();
}

function updateMiniPlayerUI() {
  const title = currentTrack?.title || 'Название трека';
  const artist = currentTrack?.artist || 'Исполнитель';
  const cover = safeUrl(currentTrack?.thumbnail || '');
  ['mpTitle', 'fsTitle'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = title;
  });
  ['mpArtist', 'fsArtist'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = artist;
  });
  const mini = document.getElementById('miniPlayer');
  if (mini) {
    mini.classList.toggle('visible', Boolean(currentTrack));
    mini.classList.toggle('is-playing', !audio.paused);
  }
  document.getElementById('fullscreenPlayer')?.classList.toggle('playing', !audio.paused);
  const eqBox = document.getElementById('mpEqBox');
  const fsArt = document.getElementById('fsArt');
  [eqBox, fsArt].forEach(el => {
    if (!el) return;
    if (cover) {
      el.style.backgroundImage = `url("${cover.replace(/["\\]/g, '')}")`;
      el.style.backgroundSize = 'cover';
      el.style.backgroundPosition = 'center';
    } else {
      el.style.backgroundImage = '';
    }
  });
  const liked = currentTrack ? isTrackLiked(currentTrack.id) : false;
  ['mpLikeBtn', 'fsLikeBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = liked ? '♥' : '♡';
      el.classList.toggle('liked', liked);
    }
  });
  const playing = !audio.paused;
  ['mpPlayPauseBtn', 'fsPlayPauseBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = playing ? '⏸' : '▶';
  });
  ['mpEqBars'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('paused', !playing);
  });
  updateRepeatShuffleUI();
  updateTrackButtons(currentTrack?.id || '');
}

function updateRepeatShuffleUI() {
  const repeatText = repeatMode === 'one' ? '🔂' : '🔁';
  ['mpRepeatBtn', 'fsRepeatBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = repeatText;
    el.classList.toggle('active', repeatMode !== 'off');
    el.title = repeatMode === 'off' ? 'Повтор выключен' : (repeatMode === 'one' ? 'Повтор одного трека' : 'Повтор очереди');
  });
  ['mpShuffleBtn', 'fsShuffleBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('active', shuffleEnabled);
    el.setAttribute('aria-pressed', String(shuffleEnabled));
  });
}

let crossfadeStartedFor = '';
function updatePlaybackProgress() {
  const duration = Number.isFinite(audio.duration) ? audio.duration : (currentTrack?.durationSeconds || 0);
  const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
  if (audioSettings.crossfade && !audio.paused && duration > 0 &&
      duration - current <= 3.5 && crossfadeStartedFor !== String(currentTrack?.id || '')) {
    crossfadeStartedFor = String(currentTrack?.id || '');
    const startedAt = performance.now();
    const startingVolume = audio.volume;
    const fade = now => {
      if (audio.paused || !audioSettings.crossfade || !currentTrack) return;
      const progress = Math.min(1, (now - startedAt) / 3500);
      audio.volume = startingVolume * (1 - progress);
      if (progress < 1) requestAnimationFrame(fade);
    };
    requestAnimationFrame(fade);
  }
  const percent = duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
  ['mpCurrentTime', 'fsCurrentTime'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = formatTime(current);
  });
  ['mpTotalTime', 'fsTotalTime'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = formatTime(duration);
  });
  ['mpProgressSlider', 'fsProgressSlider'].forEach(id => {
    const el = document.getElementById(id);
    if (el && !isSeeking) el.value = String(percent);
    if (el) el.setAttribute('aria-valuetext', `${formatTime(current)} из ${formatTime(duration)}`);
  });
}

function renderQueue() {
  const container = document.getElementById('fsQueueList');
  if (!container) return;
  const items = currentQueue.length ? currentQueue : (currentTrack ? [currentTrack] : []);
  if (!items.length) {
    container.innerHTML = '<div class="empty-state">Очередь пока пуста.</div>';
    return;
  }
  container.innerHTML = items.slice(0, 40).map((track, index) =>
    `<div class="fs-queue-item${isCurrentTrack(track) ? ' active' : ''}" data-queue-index="${index}">
      <span>${index + 1}.</span><span>${escapeHtml(track.title)}</span><span>${escapeHtml(track.artist)}</span>
    </div>`
  ).join('');
}

function openFullscreenPlayer() {
  document.getElementById('fullscreenPlayer')?.classList.add('open');
  renderQueue();
  startVisualizers();
}

function closeFullscreenPlayer() {
  document.getElementById('fullscreenPlayer')?.classList.remove('open');
  stopVisualizersIfIdle();
}

function setNavView(target) {
  const allowed = ['home', 'search', 'favorites', 'history', 'library', 'offline'];
  const view = allowed.includes(target) ? target : 'home';
  document.querySelectorAll('.view-section').forEach(section => {
    section.classList.toggle('active', section.id === `view-${view}`);
  });
  document.querySelectorAll('.nav-btn[data-target]').forEach(button => {
    button.classList.toggle('active', button.dataset.target === view);
  });
  if (view === 'offline') refreshOfflineView();
  if (view === 'library') renderLibrary();
  if (view === 'home') startVisualizers();
  else stopVisualizersIfIdle();
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('open');
    document.body.classList.add('modal-open');
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('open');
  if (!document.querySelector('.modal-overlay.open, .sheet-overlay.open')) {
    document.body.classList.remove('modal-open');
  }
}

function openSettings(tab = 'profile') {
  document.querySelectorAll('.settings-tab-btn').forEach(button => {
    const active = button.dataset.stab === tab;
    button.classList.toggle('active', active);
  });
  document.querySelectorAll('.settings-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `stab-${tab}`);
  });
  openModal('settingsModal');
}

function quickSearch(query) {
  const input = document.getElementById('searchInput');
  if (input) input.value = query;
  setNavView('search');
  runSearch(query);
}

function setSearchStatus(message, state = 'idle') {
  const text = document.getElementById('apiSearchStatusText');
  const root = document.getElementById('apiSearchStatus');
  const pulse = document.getElementById('apiSearchPulse');
  if (text) text.textContent = message;
  if (root) root.dataset.state = state;
  if (pulse) pulse.style.opacity = state === 'loading' ? '1' : (state === 'error' ? '0.4' : '0.75');
}

async function runSearch(query, { force = false } = {}) {
  const input = document.getElementById('searchInput');
  const cleaned = String(query || input?.value || '').trim();
  if (!cleaned) {
    setSearchStatus('Введите название трека или исполнителя.', 'idle');
    renderTrackList('searchResultsList', [], { emptyText: 'Начните с названия трека или исполнителя.' });
    return [];
  }
  if (input && input.value !== cleaned) input.value = cleaned;
  setSearchStatus(`Ищем «${cleaned}»…`, 'loading');
  const title = document.getElementById('searchResultsTitle');
  if (title) title.textContent = `Результаты: ${cleaned}`;
  try {
    const tracks = await searchMusic(cleaned, { force });
    currentSearchResults = tracks;
    if (!searchHistory.some(item => item.toLowerCase() === cleaned.toLowerCase())) {
      searchHistory.unshift(cleaned);
      searchHistory = searchHistory.slice(0, 12);
      persistArray('cybersound_search_queries', searchHistory);
    }
    renderTrackList('searchResultsList', tracks, {
      emptyText: `По запросу «${cleaned}» ничего не найдено. Попробуйте другое название.`
    });
    setSearchStatus(tracks.length ? `Найдено треков: ${tracks.length}` : 'Поиск завершён — совпадений нет.', 'success');
    return tracks;
  } catch (error) {
    console.error('CyberSound search error:', error);
    setSearchStatus(error?.message || 'Ошибка соединения с музыкальным сервисом.', 'error');
    renderTrackList('searchResultsList', [], { emptyText: 'Не удалось получить результаты. Проверьте Worker API и CORS-настройки.' });
    return [];
  }
}

async function loadHomeCatalog(force = false) {
  const seeds = searchHistory.filter(Boolean);
  const query = seeds[0] || 'новая музыка';
  const listEl = document.getElementById('homeTrackList');
  if (listEl && !homeCatalog.length) listEl.innerHTML = '<div class="empty-state">Загружаем рекомендации каталога…</div>';
  try {
    let tracks = await searchMusic(query, { force });
    if (!tracks.length && query !== 'trending') tracks = await searchMusic('trending', { force });
    homeCatalog = dedupeTracks(tracks);
    rememberTracks(homeCatalog);
    if (!smartVibeQueue.length) refreshAllTrackViews();
  } catch (error) {
    console.warn('CyberSound: не удалось загрузить домашнюю подборку', error);
    if (listEl && !homeCatalog.length) {
      listEl.innerHTML = `<div class="empty-state">${escapeHtml(error.message || 'Каталог пока недоступен. Используйте поиск.')}</div>`;
    }
  }
}

async function rebuildSmartVibeQueue(force = false) {
  const subtitle = document.getElementById('heroSubtitle');
  if (subtitle) subtitle.textContent = 'Подбираем музыку по лайкам и истории…';
  const liked = [...favorites];
  const recent = historyList.slice(0, 10);
  const seeds = dedupeTracks([...liked, ...recent]);
  const excluded = new Set(seeds.map(track => String(track.id)));
  const results = [];
  const querySet = new Set();
  seeds.slice(0, 5).forEach(track => {
    const query = track.artist && track.artist !== 'Неизвестный исполнитель' ? track.artist : track.title;
    if (query) querySet.add(query);
  });
  if (!querySet.size) {
    const defaultQuery = searchHistory.find(Boolean) || 'андеграунд музыка';
    querySet.add(defaultQuery);
  }

  try {
    for (const query of [...querySet].slice(0, 4)) {
      const found = await searchMusic(query, { force });
      found.forEach(track => {
        if (!excluded.has(String(track.id)) && !results.some(item => String(item.id) === String(track.id))) {
          results.push(track);
        }
      });
      if (results.length >= 24) break;
    }
    smartVibeQueue = dedupeTracks(results).slice(0, 24);
    rememberTracks(smartVibeQueue);
    if (subtitle) {
      subtitle.textContent = seeds.length
        ? `Подборка на основе ${liked.length} лайков и ${recent.length} недавних прослушиваний`
        : 'Умный подбор появится после лайков и прослушиваний';
    }
    if (!smartVibeQueue.length && homeCatalog.length) smartVibeQueue = homeCatalog.slice(0, 20);
    refreshAllTrackViews();
    if (force) showToast('Умный вайб обновлён.', '✦');
    return smartVibeQueue;
  } catch (error) {
    if (subtitle) subtitle.textContent = 'Не удалось обновить рекомендации. Попробуйте позже.';
    console.warn('CyberSound smart vibe:', error);
    if (force) showToast(error.message || 'Не удалось обновить рекомендации.', '!');
    if (!smartVibeQueue.length) smartVibeQueue = homeCatalog.slice(0, 20);
    refreshAllTrackViews();
    return smartVibeQueue;
  }
}

function addToHistory(track) {
  if (!track) return;
  historyList = [track, ...historyList.filter(item => String(item.id) !== String(track.id))].slice(0, 100);
  totalPlaysCount += 1;
  persistArray('cybersound_history', historyList);
  try { localStorage.setItem('cybersound_total_plays', String(totalPlaysCount)); } catch {}
  updateProfileStatsUI();
  renderTrackList('historyTrackList', historyList, { emptyText: 'История прослушиваний пока пуста.' });
  if (historyList.length === 1 || historyList.length % 3 === 0) {
    rebuildSmartVibeQueue(false);
  }
}

async function playTrack(trackOrId, queue = null, options = {}) {
  let track = typeof trackOrId === 'object'
    ? normalizeTrack(trackOrId)
    : (tracksById.get(String(trackOrId)) || [...favorites, ...historyList, ...offlineTracks].find(item => String(item.id) === String(trackOrId)));
  if (!track) {
    showToast('Не удалось найти данные трека.', '!');
    return;
  }
  track = normalizeTrack(track);
  tracksById.set(String(track.id), track);

  if (Array.isArray(queue) && queue.length) {
    const nextQueue = dedupeTracks(queue.map(item => normalizeTrack(item)).filter(Boolean));
    const queueChanged = nextQueue.length !== currentQueue.length ||
      nextQueue.some((item, index) => String(item.id) !== String(currentQueue[index]?.id));
    if (queueChanged) shufflePlayedIds = new Set();
    currentQueue = nextQueue;
    currentQueueIndex = currentQueue.findIndex(item => String(item.id) === String(track.id));
    if (currentQueueIndex < 0) {
      currentQueue.unshift(track);
      currentQueueIndex = 0;
    }
  } else if (!currentQueue.some(item => String(item.id) === String(track.id))) {
    currentQueue = [track];
    currentQueueIndex = 0;
  } else {
    currentQueueIndex = currentQueue.findIndex(item => String(item.id) === String(track.id));
  }

  currentTrack = track;
  if (shuffleEnabled) shufflePlayedIds.add(String(track.id));
  audioFallbackAttemptedFor = '';
  crossfadeStartedFor = '';
  audio.volume = isMuted ? 0 : (audioSettings.crossfade ? 0 : audioSettings.volume);
  updateMiniPlayerUI();
  updatePlaybackProgress();

  try {
    let source = '';
    const offline = await hasTrackInCache(track.id);
    if (offline) {
      source = await getOfflineObjectUrl(track);
    }
    if (!source) source = buildWorkerStreamUrl(track);
    if (!source) throw new Error('Не удалось получить URL аудиопотока.');

    if (currentObjectUrl && currentObjectUrl !== source && !objectUrlsByTrack.has(String(track.id))) {
      URL.revokeObjectURL(currentObjectUrl);
    }
    currentObjectUrl = source.startsWith('blob:') ? source : '';
    audio.src = source;
    audio.load();
    audio.playbackRate = audioSettings.playbackRate;
    audio.volume = isMuted ? 0 : audioSettings.volume;
    audio.loop = repeatMode === 'one';
    await audio.play();
    if (audioSettings.crossfade && !isMuted) {
      const fadeStart = performance.now();
      const fadeIn = now => {
        if (audio.paused || !currentTrack || String(currentTrack.id) !== String(track.id)) return;
        const progress = Math.min(1, (now - fadeStart) / 800);
        audio.volume = audioSettings.volume * progress;
        if (progress < 1) requestAnimationFrame(fadeIn);
      };
      requestAnimationFrame(fadeIn);
    } else {
      audio.volume = isMuted ? 0 : audioSettings.volume;
    }
    addToHistory(track);
    updateMiniPlayerUI();
    renderQueue();
    updateTrackButtons(track.id);
    preloadNextTrack();
  } catch (error) {
    console.warn('CyberSound playback error:', error);
    updateMiniPlayerUI();
    showToast(error?.message || 'Не удалось запустить воспроизведение.', '!');
  }
}

async function fallbackAudioLoad(track) {
  if (!track || audioFallbackAttemptedFor === String(track.id)) return;
  audioFallbackAttemptedFor = String(track.id);
  try {
    showToast('Подготавливаем аудиопоток…', '♪');
    const response = await fetchResolvedAudioResponse(track);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const previous = currentObjectUrl;
    currentObjectUrl = url;
    audio.src = url;
    audio.load();
    await audio.play();
    if (audioSettings.crossfade && !isMuted) {
      const fadeStart = performance.now();
      const fadeIn = now => {
        if (audio.paused || !currentTrack || String(currentTrack.id) !== String(track.id)) return;
        const progress = Math.min(1, (now - fadeStart) / 800);
        audio.volume = audioSettings.volume * progress;
        if (progress < 1) requestAnimationFrame(fadeIn);
      };
      requestAnimationFrame(fadeIn);
    } else {
      audio.volume = isMuted ? 0 : audioSettings.volume;
    }
    if (previous && previous.startsWith('blob:') && ![...objectUrlsByTrack.values()].includes(previous)) {
      URL.revokeObjectURL(previous);
    }
    preloadNextTrack();
  } catch (error) {
    showToast(error?.message || 'Worker не смог подготовить аудиопоток.', '!');
  }
}

function playPause() {
  if (!currentTrack) {
    const first = smartVibeQueue[0] || homeCatalog[0] || favorites[0] || historyList[0];
    if (first) playTrack(first, smartVibeQueue.length ? smartVibeQueue : [first]);
    else quickSearch('Noize MC');
    return;
  }
  if (audio.paused) {
    audio.play().then(updateMiniPlayerUI).catch(error => showToast(error.message || 'Не удалось продолжить воспроизведение.', '!'));
  } else {
    audio.pause();
  }
  updateMiniPlayerUI();
}

function playAllTracks(tracks) {
  const list = dedupeTracks((tracks || []).map(item => normalizeTrack(item)).filter(Boolean));
  if (!list.length) {
    showToast('В этом разделе пока нет треков.', '!');
    return;
  }
  currentQueue = list;
  currentQueueIndex = 0;
  playTrack(list[0], list);
}

function getNextQueueTrack() {
  if (!currentQueue.length) return null;
  if (shuffleEnabled && currentQueue.length > 1) {
    let available = currentQueue.filter(track => !shufflePlayedIds.has(String(track.id)));
    if (!available.length) {
      if (repeatMode !== 'all') return null;
      shufflePlayedIds = new Set(currentTrack ? [String(currentTrack.id)] : []);
      available = currentQueue.filter(track => !shufflePlayedIds.has(String(track.id)));
    }
    return available[Math.floor(Math.random() * available.length)];
  }
  if (currentQueueIndex + 1 < currentQueue.length) return currentQueue[currentQueueIndex + 1];
  return repeatMode === 'all' ? currentQueue[0] : null;
}

function playNextTrack() {
  const next = getNextQueueTrack();
  if (!next) {
    audio.pause();
    updateMiniPlayerUI();
    return;
  }
  if (!shuffleEnabled) currentQueueIndex = currentQueue.findIndex(item => String(item.id) === String(next.id));
  playTrack(next, currentQueue);
}

function playPreviousTrack() {
  if (!currentTrack) return;
  if (audio.currentTime > 4) {
    audio.currentTime = 0;
    return;
  }
  if (shuffleEnabled) {
    const prev = historyList.find(track => String(track.id) !== String(currentTrack.id));
    if (prev) playTrack(prev, currentQueue);
    else audio.currentTime = 0;
    return;
  }
  const index = currentQueueIndex - 1;
  if (index >= 0 && currentQueue[index]) {
    currentQueueIndex = index;
    playTrack(currentQueue[index], currentQueue);
  } else {
    audio.currentTime = 0;
  }
}

function preloadNextTrack() {
  const next = getNextQueueTrack();
  if (!next || preloaderTrackId === String(next.id)) return;
  if (preloaderAudio) {
    preloaderAudio.pause();
    preloaderAudio.removeAttribute('src');
    preloaderAudio.load();
  }
  preloaderAudio = new Audio();
  preloaderAudio.preload = 'auto';
  preloaderAudio.crossOrigin = 'anonymous';
  preloaderAudio.src = buildWorkerStreamUrl(next);
  preloaderTrackId = String(next.id);
  preloaderAudio.load();
}

function setSeekFromSlider(slider) {
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  if (duration <= 0) return;
  isSeeking = true;
  const percent = Math.min(100, Math.max(0, Number(slider.value) || 0));
  audio.currentTime = duration * percent / 100;
  updatePlaybackProgress();
  isSeeking = false;
}

function toggleShuffle() {
  shuffleEnabled = !shuffleEnabled;
  shufflePlayedIds = new Set(currentTrack ? [String(currentTrack.id)] : []);
  updateRepeatShuffleUI();
  showToast(shuffleEnabled ? 'Перемешивание включено.' : 'Перемешивание выключено.', '🔀');
}

function toggleRepeat() {
  repeatMode = repeatMode === 'off' ? 'all' : (repeatMode === 'all' ? 'one' : 'off');
  audio.loop = repeatMode === 'one';
  updateRepeatShuffleUI();
  showToast(repeatMode === 'off' ? 'Повтор выключен.' : (repeatMode === 'one' ? 'Повтор трека.' : 'Повтор очереди.'), '🔁');
}

function openAddToPlaylistModal(trackId) {
  pendingPlaylistTrackId = String(trackId);
  const track = tracksById.get(pendingPlaylistTrackId) || [...favorites, ...historyList, ...homeCatalog, ...currentSearchResults].find(item => String(item.id) === pendingPlaylistTrackId);
  const name = document.getElementById('addToPlaylistTrackName');
  if (name) name.textContent = track ? `${track.title} — ${track.artist}` : 'Выберите плейлист';
  const list = document.getElementById('playlistPickList');
  if (list) {
    list.innerHTML = playlists.length ? playlists.map(playlist =>
      `<button class="sheet-option" type="button" data-pick-playlist="${escapeHtml(String(playlist.id))}">
        <div><strong>${escapeHtml(playlist.name)}</strong><span>${playlist.tracks.length} ${getRussianTrackWord(playlist.tracks.length)}</span></div><span class="sheet-check">＋</span>
      </button>`
    ).join('') : '<div class="empty-state">Плейлистов пока нет. Создайте первый.</div>';
  }
  openModal('addToPlaylistModal');
}

function addTrackToPlaylist(playlistId, trackId) {
  const playlist = playlists.find(item => String(item.id) === String(playlistId));
  const track = tracksById.get(String(trackId)) ||
    [...favorites, ...historyList, ...offlineTracks, ...homeCatalog, ...currentSearchResults].find(item => String(item.id) === String(trackId));
  if (!playlist || !track) return false;
  if (!playlist.tracks.some(item => String(item.id) === String(track.id))) {
    playlist.tracks.push(normalizeTrack(track));
    savePlaylists();
    renderLibrary();
    showToast(`Добавлено в «${playlist.name}».`, '＋');
  } else {
    showToast('Этот трек уже есть в плейлисте.', '!');
  }
  closeModal('addToPlaylistModal');
  return true;
}

function createPlaylist(name, withTrackId = '') {
  const cleaned = String(name || '').trim().slice(0, 40);
  if (!cleaned) {
    showToast('Введите название плейлиста.', '!');
    return null;
  }
  if (playlists.some(item => item.name.toLowerCase() === cleaned.toLowerCase())) {
    showToast('Плейлист с таким названием уже существует.', '!');
    return null;
  }
  const playlist = { id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: cleaned, tracks: [], createdAt: Date.now() };
  if (withTrackId) {
    const track = tracksById.get(String(withTrackId));
    if (track) playlist.tracks.push(normalizeTrack(track));
  }
  playlists.unshift(playlist);
  savePlaylists();
  renderLibrary();
  closeModal('createPlaylistModal');
  closeModal('addToPlaylistModal');
  const input = document.getElementById('playlistNameInput');
  if (input) input.value = '';
  showToast(`Плейлист «${cleaned}» создан.`, '✓');
  return playlist;
}

function openPlaylist(playlistId) {
  const playlist = playlists.find(item => String(item.id) === String(playlistId));
  if (!playlist) return;
  currentPlaylistId = String(playlist.id);
  const title = document.getElementById('playlistViewTitle');
  const meta = document.getElementById('playlistViewMeta');
  if (title) title.textContent = playlist.name;
  if (meta) meta.textContent = `${playlist.tracks.length} ${getRussianTrackWord(playlist.tracks.length)}`;
  renderTrackList('playlistViewTracks', playlist.tracks, { emptyText: 'Добавьте треки в этот плейлист.' });
  openModal('playlistViewModal');
}

async function shareCurrentTrack() {
  if (!currentTrack) return;
  const url = new URL(location.href);
  url.searchParams.set('track', String(currentTrack.id));
  const shareData = { title: currentTrack.title, text: `${currentTrack.title} — ${currentTrack.artist}`, url: url.href };
  try {
    if (navigator.share) await navigator.share(shareData);
    else {
      await navigator.clipboard.writeText(url.href);
      showToast('Ссылка скопирована.', '🔗');
    }
  } catch (error) {
    if (error?.name !== 'AbortError') showToast('Не удалось поделиться ссылкой.', '!');
  }
}

async function sharePlaylist() {
  const playlist = playlists.find(item => String(item.id) === String(currentPlaylistId));
  if (!playlist) return;
  const url = new URL(location.href);
  url.searchParams.set('playlist', String(playlist.id));
  try {
    await navigator.clipboard.writeText(url.href);
    showToast('Ссылка на плейлист скопирована.', '🔗');
  } catch {
    showToast('Браузер не разрешил скопировать ссылку.', '!');
  }
}

function updateProfileStatsUI() {
  const plays = document.getElementById('statPlaysCount');
  const likes = document.getElementById('statLikesCount');
  if (plays) plays.textContent = String(totalPlaysCount);
  if (likes) likes.textContent = String(favorites.length);
  const profile = getProfilePrefs();
  const name = profile.name || currentUser?.name || 'Wamer';
  const headerName = document.getElementById('headerProfileName');
  const modalName = document.getElementById('profileDisplayName');
  if (headerName) headerName.textContent = name;
  if (modalName) modalName.textContent = name;
  const headerAvatar = document.getElementById('headerProfileAvatar');
  const modalAvatar = document.getElementById('profileModalAvatar');
  const avatarUrl = safeUrl(profile.avatar || '');
  [headerAvatar, modalAvatar].forEach(el => {
    if (!el) return;
    if (avatarUrl) {
      el.style.backgroundImage = `url("${avatarUrl.replace(/["\\]/g, '')}")`;
      el.textContent = '';
    } else {
      el.style.backgroundImage = '';
      el.textContent = name.slice(0, 1).toUpperCase();
    }
  });
  const banner = document.getElementById('profileBannerPreview');
  if (banner) {
    const bannerUrl = safeUrl(profile.banner || '');
    banner.style.backgroundImage = bannerUrl ? `url("${bannerUrl.replace(/["\\]/g, '')}")` : '';
  }
  const bio = document.getElementById('editProfileBio');
  if (bio && document.activeElement !== bio) bio.value = profile.bio || '';
}

function saveProfile() {
  const profile = {
    ...getProfilePrefs(),
    name: document.getElementById('editProfileName')?.value.trim().slice(0, 32) || 'Wamer',
    telegram: document.getElementById('editProfileTelegram')?.value.trim() || '',
    bio: document.getElementById('editProfileBio')?.value.trim().slice(0, 140) || '',
    avatar: safeUrl(document.getElementById('editAvatarUrl')?.value.trim() || '') || draftAvatarDataUrl || '',
    banner: safeUrl(document.getElementById('editBannerUrl')?.value.trim() || '') || draftBannerDataUrl || ''
  };
  saveProfilePrefs(profile);
  updateProfileStatsUI();
  const telegramLink = document.getElementById('profileDisplayTelegram');
  const telegramUrl = normalizeTelegramUrl(profile.telegram);
  if (telegramLink) {
    telegramLink.href = telegramUrl || '#';
    telegramLink.textContent = formatTelegramLabel(profile.telegram);
    telegramLink.style.display = telegramUrl ? 'inline-block' : 'none';
  }
  closeModal('settingsModal');
  showToast('Профиль сохранён на этом устройстве.', '✓');
}

function resetAccount() {
  if (!confirm('Сбросить локальный профиль CyberSound? Лайки, история и плейлисты останутся.')) return;
  currentUser = null;
  try { localStorage.removeItem('cybersound_user'); } catch {}
  updateProfileStatsUI();
  closeModal('settingsModal');
  showToast('Локальный профиль сброшен.', '✓');
}

async function switchMusicNode() {
  const status = document.getElementById('apiStatusText');
  const dot = document.getElementById('serverDot');
  const node = document.getElementById('settingsNodeInfo');
  if (status) status.textContent = 'Проверяем Cloudflare Worker…';
  if (node) node.textContent = `${CYBERSOUND_WORKER_URL} • проверка`;
  try {
    const response = await fetchWithTimeout(CYBERSOUND_WORKER_URL, { headers: { Accept: 'application/json' } }, 9000);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (status) status.textContent = 'CyberSound API • Подключено';
    if (node) node.textContent = 'Cloudflare Workers • /api/search и /api/stream';
    if (dot) dot.style.background = '#10b981';
    showToast('Worker API доступен.', '✓');
    return true;
  } catch (error) {
    if (status) status.textContent = 'CyberSound API • Нет связи';
    if (node) node.textContent = `Ошибка: ${error.message}`;
    if (dot) dot.style.background = '#ff5f6d';
    showToast('Не удалось связаться с Worker API.', '!');
    return false;
  }
}

function openNotificationSheet() {
  document.getElementById('notificationSheet')?.classList.add('open');
}

function closeNotificationSheet() {
  document.getElementById('notificationSheet')?.classList.remove('open');
  if (!document.querySelector('.modal-overlay.open, .sheet-overlay.open')) {
    document.body.classList.remove('modal-open');
  }
}

function setNotificationBehavior(value) {
  audioSettings.notificationBehavior = ['duck', 'pause', 'none'].includes(value) ? value : 'duck';
  persistAudioSettings();
  const label = document.getElementById('notificationBehaviorLabel');
  if (label) label.textContent = ({ duck: 'Заглушать', pause: 'Останавливать', none: 'Ничего не делать' })[audioSettings.notificationBehavior];
  document.querySelectorAll('.sheet-option').forEach(button => {
    button.classList.toggle('active', button.dataset.notif === audioSettings.notificationBehavior);
  });
  closeNotificationSheet();
}

function setToggleButton(id, enabled) {
  const button = document.getElementById(id);
  if (!button) return;
  button.classList.toggle('on', Boolean(enabled));
  button.textContent = enabled ? 'Вкл' : 'Выкл';
}

function initAudioSettingsUI() {
  setToggleButton('toggleGaplessBtn', audioSettings.gapless);
  setToggleButton('toggleCrossfadeBtn', audioSettings.crossfade);
  setToggleButton('toggleNormalizeBtn', audioSettings.normalize);
  const rate = document.getElementById('playbackRateSelect');
  if (rate) rate.value = String(audioSettings.playbackRate);
  const volume = document.getElementById('mpVolumeSlider');
  if (volume) volume.value = String(Math.round(audioSettings.volume * 100));
  const notifLabel = document.getElementById('notificationBehaviorLabel');
  if (notifLabel) notifLabel.textContent = ({ duck: 'Заглушать', pause: 'Останавливать', none: 'Ничего не делать' })[audioSettings.notificationBehavior];
  const eq = audioSettings.equalizer || {};
  [['eqLowSlider', 'eqLowValue', 'low'], ['eqMidSlider', 'eqMidValue', 'mid'], ['eqHighSlider', 'eqHighValue', 'high']].forEach(([inputId, valueId, key]) => {
    const input = document.getElementById(inputId);
    const value = document.getElementById(valueId);
    if (input) input.value = String(eq[key] || 0);
    if (value) value.textContent = `${Number(eq[key]) || 0} dB`;
  });
  document.querySelectorAll('.sheet-option').forEach(button => {
    button.classList.toggle('active', button.dataset.notif === audioSettings.notificationBehavior);
  });
}

function toggleAudioSetting(key, buttonId) {
  audioSettings[key] = !audioSettings[key];
  setToggleButton(buttonId, audioSettings[key]);
  if (key === 'crossfade' && !audioSettings.crossfade) audio.volume = isMuted ? 0 : audioSettings.volume;
  persistAudioSettings();
  if (key === 'normalize') {
    if (audioSettings.normalize) ensureAudioContext();
    updateAudioGraph();
  }
  showToast(`${key === 'gapless' ? 'Бесшовное воспроизведение' : key === 'crossfade' ? 'Кроссфейд' : 'Нормализация'} ${audioSettings[key] ? 'включена' : 'выключена'}.`, '♪');
}

function ensureAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  }
  try {
    audioContext = new AudioContextClass();
    mediaSourceNode = audioContext.createMediaElementSource(audio);
    eqLowFilter = audioContext.createBiquadFilter();
    eqLowFilter.type = 'lowshelf';
    eqLowFilter.frequency.value = 120;
    eqMidFilter = audioContext.createBiquadFilter();
    eqMidFilter.type = 'peaking';
    eqMidFilter.frequency.value = 1000;
    eqMidFilter.Q.value = 0.8;
    eqHighFilter = audioContext.createBiquadFilter();
    eqHighFilter.type = 'highshelf';
    eqHighFilter.frequency.value = 8000;
    compressorNode = audioContext.createDynamicsCompressor();
    compressorNode.threshold.value = -18;
    compressorNode.knee.value = 18;
    compressorNode.ratio.value = 3;
    compressorNode.attack.value = 0.004;
    compressorNode.release.value = 0.22;
    masterGainNode = audioContext.createGain();
    mediaSourceNode.connect(eqLowFilter);
    eqLowFilter.connect(eqMidFilter);
    eqMidFilter.connect(eqHighFilter);
    eqHighFilter.connect(compressorNode);
    compressorNode.connect(masterGainNode);
    masterGainNode.connect(audioContext.destination);
    updateAudioGraph();
    return audioContext;
  } catch (error) {
    console.warn('CyberSound Web Audio API:', error);
    showToast('Эквалайзер недоступен для этого аудиопотока.', '!');
    return null;
  }
}

function updateAudioGraph() {
  if (!audioContext || !eqLowFilter || !eqMidFilter || !eqHighFilter) return;
  const eq = audioSettings.equalizer || {};
  eqLowFilter.gain.setTargetAtTime(Number(eq.low) || 0, audioContext.currentTime, 0.03);
  eqMidFilter.gain.setTargetAtTime(Number(eq.mid) || 0, audioContext.currentTime, 0.03);
  eqHighFilter.gain.setTargetAtTime(Number(eq.high) || 0, audioContext.currentTime, 0.03);
  if (compressorNode) {
    compressorNode.threshold.setTargetAtTime(audioSettings.normalize ? -24 : 0, audioContext.currentTime, 0.05);
    compressorNode.ratio.setTargetAtTime(audioSettings.normalize ? 4 : 1, audioContext.currentTime, 0.05);
  }
  if (masterGainNode) masterGainNode.gain.setTargetAtTime(1, audioContext.currentTime, 0.03);
}

function updateEqualizer(key, value) {
  const amount = Math.min(12, Math.max(-12, Number(value) || 0));
  audioSettings.equalizer[key] = amount;
  const valueIds = { low: 'eqLowValue', mid: 'eqMidValue', high: 'eqHighValue' };
  const valueEl = document.getElementById(valueIds[key]);
  if (valueEl) valueEl.textContent = `${amount} dB`;
  ensureAudioContext();
  updateAudioGraph();
  persistAudioSettings();
}

function resetEqualizer() {
  audioSettings.equalizer = { low: 0, mid: 0, high: 0 };
  initAudioSettingsUI();
  ensureAudioContext();
  updateAudioGraph();
  persistAudioSettings();
  showToast('Настройки эквалайзера сброшены.', '✓');
}

function setPlaybackRate(value) {
  const rate = Math.min(2, Math.max(0.5, Number(value) || 1));
  audioSettings.playbackRate = rate;
  audio.playbackRate = rate;
  persistAudioSettings();
}

function setVolume(value) {
  const volume = Math.min(1, Math.max(0, Number(value) / 100));
  audioSettings.volume = volume;
  lastVolume = volume || lastVolume;
  audio.volume = isMuted ? 0 : volume;
  if (masterGainNode) masterGainNode.gain.setTargetAtTime(1, audioContext.currentTime, 0.03);
  const slider = document.getElementById('mpVolumeSlider');
  if (slider) slider.value = String(Math.round(volume * 100));
  const mute = document.getElementById('mpMuteBtn');
  if (mute) mute.textContent = isMuted || volume === 0 ? '🔇' : '🔊';
  persistAudioSettings();
}

function toggleMute() {
  isMuted = !isMuted;
  audio.volume = isMuted ? 0 : audioSettings.volume;
  const button = document.getElementById('mpMuteBtn');
  if (button) button.textContent = isMuted ? '🔇' : '🔊';
}

function startSleepTimer() {
  cancelSleepTimer(false);
  const minutes = Math.min(240, Math.max(1, Number(document.getElementById('sleepTimerSelect')?.value) || 30));
  sleepTimerEndsAt = Date.now() + minutes * 60 * 1000;
  const status = document.getElementById('sleepTimerStatus');
  const update = () => {
    const remaining = Math.max(0, sleepTimerEndsAt - Date.now());
    if (status) status.textContent = remaining > 0
      ? `Остановка через ${Math.ceil(remaining / 60000)} мин.`
      : 'Таймер завершён';
    if (remaining <= 0) {
      audio.pause();
      audio.currentTime = 0;
      cancelSleepTimer(false);
      if (status) status.textContent = 'Музыка остановлена таймером сна.';
      showToast('Таймер сна остановил воспроизведение.', '🌙');
    }
  };
  update();
  sleepTimerTicker = setInterval(update, 1000);
  sleepTimerId = setTimeout(() => {
    audio.pause();
    audio.currentTime = 0;
    cancelSleepTimer(false);
    if (status) status.textContent = 'Музыка остановлена таймером сна.';
    showToast('Таймер сна остановил воспроизведение.', '🌙');
  }, minutes * 60 * 1000);
  showToast(`Таймер сна: ${minutes} мин.`, '🌙');
}

function cancelSleepTimer(showMessage = true) {
  if (sleepTimerId) clearTimeout(sleepTimerId);
  if (sleepTimerTicker) clearInterval(sleepTimerTicker);
  sleepTimerId = null;
  sleepTimerTicker = null;
  sleepTimerEndsAt = 0;
  const status = document.getElementById('sleepTimerStatus');
  if (status) status.textContent = 'Таймер не запущен';
  if (showMessage) showToast('Таймер сна отменён.', '✓');
}

function exportBackup() {
  const backup = {
    app: 'CyberSound',
    version: 1,
    exportedAt: new Date().toISOString(),
    favorites,
    playlists,
    settings: {
      profile: getProfilePrefs(),
      audio: audioSettings,
      accent: readStoredJSON('cybersound_accent', 'cyan')
    },
    history: historyList,
    searchHistory
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cybersound-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Резервная копия экспортирована.', '✓');
}

async function importBackupFile(file) {
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    showToast('Файл резервной копии слишком большой.', '!');
    return;
  }
  try {
    const backup = JSON.parse(await file.text());
    if (!backup || typeof backup !== 'object') throw new Error('Неверный формат резервной копии.');
    const importedFavorites = Array.isArray(backup.favorites) ? backup.favorites.map((item, i) => normalizeTrack(item, i)).filter(Boolean) : null;
    const importedPlaylists = Array.isArray(backup.playlists)
      ? backup.playlists.filter(item => item && typeof item === 'object').map(item => ({
        id: String(item.id || `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
        name: String(item.name || 'Импортированный плейлист').slice(0, 40),
        tracks: Array.isArray(item.tracks) ? item.tracks.map((track, i) => normalizeTrack(track, i)).filter(Boolean) : []
      })) : null;
    if (!importedFavorites && !importedPlaylists && !backup.settings) {
      throw new Error('В файле нет поддерживаемых данных CyberSound.');
    }
    if (!confirm('Импортировать резервную копию? Текущие лайки, плейлисты и настройки будут заменены данными из файла.')) return;
    if (importedFavorites) {
      favorites = dedupeTracks(importedFavorites);
      persistArray('cybersound_favorites', favorites);
    }
    if (importedPlaylists) {
      playlists = importedPlaylists;
      savePlaylists();
    }
    if (backup.settings?.profile && typeof backup.settings.profile === 'object') {
      saveProfilePrefs(backup.settings.profile);
    }
    if (backup.settings?.audio && typeof backup.settings.audio === 'object') {
      audioSettings = { ...audioSettings, ...backup.settings.audio };
      persistAudioSettings();
    }
    if (backup.settings?.accent) applyAccentTheme(String(backup.settings.accent));
    if (Array.isArray(backup.history)) {
      historyList = backup.history.map((item, i) => normalizeTrack(item, i)).filter(Boolean).slice(0, 100);
      persistArray('cybersound_history', historyList);
    }
    if (Array.isArray(backup.searchHistory)) {
      searchHistory = backup.searchHistory.filter(item => typeof item === 'string').slice(0, 12);
      persistArray('cybersound_search_queries', searchHistory);
    }
    rememberTracks([...favorites, ...historyList, ...offlineTracks, ...playlists.flatMap(item => item.tracks)]);
    updateProfileStatsUI();
    initAudioSettingsUI();
    refreshAllTrackViews();
    rebuildSmartVibeQueue(false);
    showToast('Резервная копия успешно импортирована.', '✓');
  } catch (error) {
    showToast(error.message || 'Не удалось импортировать JSON.', '!');
  }
}

function renderTrendsModal() {
  const filter = document.getElementById('trendsFilterInput')?.value.trim().toLowerCase() || '';
  const items = homeCatalog.filter(track => !filter ||
    track.title.toLowerCase().includes(filter) || track.artist.toLowerCase().includes(filter));
  renderTrackList('trendsModalList', items, { emptyText: 'Нет совпадений в текущей подборке.' });
}

function bindTrackActions() {
  document.addEventListener('click', event => {
    const actionButton = event.target.closest('[data-action]');
    if (actionButton) {
      const row = actionButton.closest('.track-item');
      if (!row) return;
      const id = row.dataset.trackId;
      const track = tracksById.get(String(id));
      if (!track) return;
      event.preventDefault();
      event.stopPropagation();
      const action = actionButton.dataset.action;
      if (action === 'play') {
        const sourceList = row.closest('#favoritesTrackList') ? favorites
          : row.closest('#historyTrackList') ? historyList
          : row.closest('#offlineTrackList') ? offlineTracks
          : row.closest('#playlistViewTracks')
            ? (playlists.find(item => String(item.id) === currentPlaylistId)?.tracks || [track])
            : row.closest('#trendsModalList') ? homeCatalog
            : row.closest('#homeTrackList') ? (smartVibeQueue.length ? smartVibeQueue : homeCatalog)
            : row.closest('#searchResultsList') ? currentSearchResults
            : [track];
        playTrack(track, sourceList);
      } else if (action === 'like') {
        toggleFavoriteTrack(track);
      } else if (action === 'add') {
        openAddToPlaylistModal(id);
      } else if (action === 'offline') {
        if (isTrackOffline(id)) deleteTrackFromCache(id);
        else downloadTrackToCache(track).catch(() => {});
      }
      return;
    }

    const playlistTile = event.target.closest('[data-playlist-id]');
    if (playlistTile) {
      const playlistId = playlistTile.dataset.playlistId;
      if (event.target.closest('[data-playlist-action="delete"]')) {
        event.stopPropagation();
        if (confirm('Удалить этот плейлист? Сами треки и лайки останутся.')) {
          playlists = playlists.filter(item => String(item.id) !== String(playlistId));
          savePlaylists();
          renderLibrary();
          showToast('Плейлист удалён.', '✓');
        }
      } else {
        openPlaylist(playlistId);
      }
      return;
    }

    const pick = event.target.closest('[data-pick-playlist]');
    if (pick) {
      addTrackToPlaylist(pick.dataset.pickPlaylist, pendingPlaylistTrackId);
      return;
    }

    const queueItem = event.target.closest('[data-queue-index]');
    if (queueItem) {
      const index = Number(queueItem.dataset.queueIndex);
      const track = currentQueue[index];
      if (track) {
        currentQueueIndex = index;
        playTrack(track, currentQueue);
      }
    }
  });

  document.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.track-item[data-track-id]')) {
      event.preventDefault();
      const id = event.target.dataset.trackId;
      const track = tracksById.get(String(id));
      if (track) playTrack(track, [track]);
    }
  });
}

function bindUIEvents() {
  document.querySelectorAll('.nav-btn[data-target]').forEach(button => {
    button.addEventListener('click', () => setNavView(button.dataset.target));
  });

  document.getElementById('openSettingsBtn')?.addEventListener('click', () => openSettings('profile'));
  document.getElementById('openProfileBtn')?.addEventListener('click', () => openSettings('profile'));
  document.getElementById('serverBadgePill')?.addEventListener('click', switchMusicNode);
  document.getElementById('searchInput')?.addEventListener('input', event => {
    clearTimeout(searchDebounceTimer);
    const value = event.target.value.trim();
    searchDebounceTimer = setTimeout(() => {
      if (value) runSearch(value);
      else {
        currentSearchResults = [];
        setSearchStatus('Введите название трека или исполнителя — результаты появятся здесь.', 'idle');
        renderTrackList('searchResultsList', []);
      }
    }, 380);
  });
  document.getElementById('searchInput')?.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      clearTimeout(searchDebounceTimer);
      runSearch(event.target.value, { force: true });
    }
  });
  document.getElementById('searchClearBtn')?.addEventListener('click', () => {
    const input = document.getElementById('searchInput');
    if (input) { input.value = ''; input.focus(); }
    currentSearchResults = [];
    renderTrackList('searchResultsList', []);
    setSearchStatus('Введите название трека или исполнителя — результаты появятся здесь.', 'idle');
  });

  document.getElementById('mainPlayBtn')?.addEventListener('click', () => {
    const queue = smartVibeQueue.length ? smartVibeQueue : homeCatalog;
    if (queue.length) playAllTracks(queue);
    else loadHomeCatalog().then(() => playAllTracks(smartVibeQueue.length ? smartVibeQueue : homeCatalog));
  });
  document.getElementById('openTrendsModalBtn')?.addEventListener('click', () => {
    renderTrendsModal();
    openModal('trendsModal');
  });
  document.getElementById('trendsFilterInput')?.addEventListener('input', renderTrendsModal);

  document.querySelectorAll('.vibe-chip').forEach(button => {
    button.addEventListener('click', async () => {
      document.querySelectorAll('.vibe-chip').forEach(item => item.classList.toggle('active', item === button));
      activeVibeFilter = button.dataset.vibe || 'all';
      const queryMap = { all: '', alt: 'альтернативный рок', phonk: 'phonk drift', electronic: 'synthwave electronic', lofi: 'lo-fi chill' };
      if (activeVibeFilter === 'all') {
        if (!homeCatalog.length) await loadHomeCatalog();
        rebuildSmartVibeQueue(false);
      } else {
        const query = queryMap[activeVibeFilter];
        try {
          homeCatalog = await searchMusic(query);
          renderTrendsModal();
          refreshAllTrackViews();
        } catch (error) {
          showToast(error.message || 'Не удалось загрузить подборку.', '!');
        }
      }
    });
  });

  document.getElementById('playAllFavoritesBtn')?.addEventListener('click', () => playAllTracks(favorites));
  document.getElementById('clearHistoryBtn')?.addEventListener('click', () => {
    if (!confirm('Очистить историю прослушиваний?')) return;
    historyList = [];
    persistArray('cybersound_history', historyList);
    refreshAllTrackViews();
    rebuildSmartVibeQueue(false);
  });

  document.getElementById('mpPlayPauseBtn')?.addEventListener('click', playPause);
  document.getElementById('fsPlayPauseBtn')?.addEventListener('click', playPause);
  document.getElementById('mpNextBtn')?.addEventListener('click', playNextTrack);
  document.getElementById('fsNextBtn')?.addEventListener('click', playNextTrack);
  document.getElementById('mpPrevBtn')?.addEventListener('click', playPreviousTrack);
  document.getElementById('fsPrevBtn')?.addEventListener('click', playPreviousTrack);
  document.getElementById('mpShuffleBtn')?.addEventListener('click', toggleShuffle);
  document.getElementById('fsShuffleBtn')?.addEventListener('click', toggleShuffle);
  document.getElementById('mpRepeatBtn')?.addEventListener('click', toggleRepeat);
  document.getElementById('fsRepeatBtn')?.addEventListener('click', toggleRepeat);
  document.getElementById('mpLikeBtn')?.addEventListener('click', () => currentTrack && toggleFavoriteTrack(currentTrack));
  document.getElementById('fsLikeBtn')?.addEventListener('click', () => currentTrack && toggleFavoriteTrack(currentTrack));
  document.getElementById('mpMuteBtn')?.addEventListener('click', toggleMute);
  document.getElementById('mpVolumeSlider')?.addEventListener('input', event => setVolume(event.target.value));
  ['mpProgressSlider', 'fsProgressSlider'].forEach(id => {
    const slider = document.getElementById(id);
    slider?.addEventListener('input', () => {
      isSeeking = true;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (duration > 0) {
        audio.currentTime = duration * Number(slider.value) / 100;
        updatePlaybackProgress();
      }
    });
    slider?.addEventListener('change', () => { isSeeking = false; updatePlaybackProgress(); });
  });

  document.getElementById('miniPlayer')?.addEventListener('click', event => {
    if (event.target.closest('button,input')) return;
    openFullscreenPlayer();
  });
  document.getElementById('closeFullscreenPlayerBtn')?.addEventListener('click', closeFullscreenPlayer);
  document.getElementById('fsShareTrackBtn')?.addEventListener('click', shareCurrentTrack);

  document.getElementById('openCreatePlaylistBtn')?.addEventListener('click', () => {
    pendingPlaylistTrackId = '';
    const heading = document.getElementById('playlistModalHeading');
    if (heading) heading.textContent = 'Новый плейлист';
    openModal('createPlaylistModal');
  });
  document.getElementById('confirmCreatePlaylistBtn')?.addEventListener('click', () => {
    createPlaylist(document.getElementById('playlistNameInput')?.value || '', pendingPlaylistTrackId);
  });
  document.getElementById('playlistNameInput')?.addEventListener('keydown', event => {
    if (event.key === 'Enter') createPlaylist(event.target.value, pendingPlaylistTrackId);
  });
  document.getElementById('createPlaylistFromTrackBtn')?.addEventListener('click', () => {
    closeModal('addToPlaylistModal');
    const heading = document.getElementById('playlistModalHeading');
    if (heading) heading.textContent = 'Новый плейлист';
    openModal('createPlaylistModal');
  });
  document.getElementById('playlistPlayAllBtn')?.addEventListener('click', () => {
    const playlist = playlists.find(item => String(item.id) === String(currentPlaylistId));
    if (playlist) {
      closeModal('playlistViewModal');
      playAllTracks(playlist.tracks);
    }
  });
  document.getElementById('playlistShareBtn')?.addEventListener('click', sharePlaylist);

  document.getElementById('toggleGaplessBtn')?.addEventListener('click', () => toggleAudioSetting('gapless', 'toggleGaplessBtn'));
  document.getElementById('toggleCrossfadeBtn')?.addEventListener('click', () => toggleAudioSetting('crossfade', 'toggleCrossfadeBtn'));
  document.getElementById('toggleNormalizeBtn')?.addEventListener('click', () => toggleAudioSetting('normalize', 'toggleNormalizeBtn'));
  document.getElementById('openNotificationSheetBtn')?.addEventListener('click', openNotificationSheet);
  document.getElementById('closeNotificationSheetBtn')?.addEventListener('click', closeNotificationSheet);
  document.querySelectorAll('.sheet-option[data-notif]').forEach(button => button.addEventListener('click', () => setNotificationBehavior(button.dataset.notif)));
  document.getElementById('startSleepTimerBtn')?.addEventListener('click', startSleepTimer);
  document.getElementById('cancelSleepTimerBtn')?.addEventListener('click', () => cancelSleepTimer(true));
  document.getElementById('resetEqualizerBtn')?.addEventListener('click', resetEqualizer);
  document.getElementById('playbackRateSelect')?.addEventListener('change', event => setPlaybackRate(event.target.value));
  [['eqLowSlider', 'low'], ['eqMidSlider', 'mid'], ['eqHighSlider', 'high']].forEach(([id, key]) => {
    document.getElementById(id)?.addEventListener('input', event => updateEqualizer(key, event.target.value));
    document.getElementById(id)?.addEventListener('pointerdown', () => ensureAudioContext());
  });

  document.querySelectorAll('.settings-tab-btn[data-stab]').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.settings-tab-btn').forEach(item => item.classList.toggle('active', item === button));
      document.querySelectorAll('.settings-pane').forEach(pane => pane.classList.toggle('active', pane.id === `stab-${button.dataset.stab}`));
    });
  });
  document.getElementById('saveProfileBtn')?.addEventListener('click', saveProfile);
  document.getElementById('exportBackupBtn')?.addEventListener('click', exportBackup);
  document.getElementById('importBackupBtn')?.addEventListener('click', () => document.getElementById('importBackupInput')?.click());
  document.getElementById('importBackupInput')?.addEventListener('change', event => {
    importBackupFile(event.target.files?.[0]);
    event.target.value = '';
  });
  document.getElementById('clearOfflineCacheBtn')?.addEventListener('click', clearOfflineCache);
  document.getElementById('avatarFileInput')?.addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      draftAvatarDataUrl = await compressImageFile(file, 512, 512, 0.82);
      document.getElementById('editAvatarUrl').value = '';
      showToast('Аватар подготовлен. Нажмите «Сохранить профиль».', '✓');
    } catch { showToast('Не удалось обработать изображение.', '!'); }
  });
  document.getElementById('bannerFileInput')?.addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      draftBannerDataUrl = await compressImageFile(file, 1600, 700, 0.78);
      document.getElementById('editBannerUrl').value = '';
      showToast('Баннер подготовлен. Нажмите «Сохранить профиль».', '✓');
    } catch { showToast('Не удалось обработать изображение.', '!'); }
  });
  document.getElementById('resetAvatarBtn')?.addEventListener('click', () => {
    draftAvatarDataUrl = null;
    const input = document.getElementById('editAvatarUrl');
    if (input) input.value = '';
    const prefs = getProfilePrefs(); delete prefs.avatar; saveProfilePrefs(prefs); updateProfileStatsUI();
  });
  document.getElementById('resetBannerBtn')?.addEventListener('click', () => {
    draftBannerDataUrl = null;
    const input = document.getElementById('editBannerUrl');
    if (input) input.value = '';
    const prefs = getProfilePrefs(); delete prefs.banner; saveProfilePrefs(prefs); updateProfileStatsUI();
  });
  document.querySelectorAll('.accent-swatch[data-accent]').forEach(button => button.addEventListener('click', () => applyAccentTheme(button.dataset.accent)));

  document.getElementById('telegramUnlinkBtn')?.addEventListener('click', () => {
    const prefs = getProfilePrefs();
    delete prefs.telegram;
    saveProfilePrefs(prefs);
    const input = document.getElementById('editProfileTelegram');
    if (input) input.value = '';
    showToast('Telegram-имя удалено из профиля. Серверная привязка не менялась.', '!');
  });

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', event => {
      if (event.target === overlay) closeModal(overlay.id);
    });
  });
  document.getElementById('notificationSheet')?.addEventListener('click', event => {
    if (event.target.id === 'notificationSheet') closeNotificationSheet();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(modal => closeModal(modal.id));
      closeNotificationSheet();
      closeFullscreenPlayer();
    }
    if (event.code === 'Space' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') &&
        !document.activeElement?.isContentEditable) {
      event.preventDefault();
      playPause();
    }
    if (event.key === 'ArrowRight' && event.altKey) playNextTrack();
    if (event.key === 'ArrowLeft' && event.altKey) playPreviousTrack();
  });
}

function resizeCanvas(canvas) {
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(rect.width * dpr);
  const height = Math.round(rect.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { context, width: rect.width, height: rect.height };
}

function drawVisualizerFrame(timestamp) {
  visualizerFrameId = 0;
  if (document.hidden) return;
  if (timestamp - visualizerLastFrame < 16) {
    visualizerFrameId = requestAnimationFrame(drawVisualizerFrame);
    return;
  }
  visualizerLastFrame = timestamp;
  const dotCanvas = document.getElementById('dotMatrix');
  const fullCanvas = document.getElementById('fsVisualizer');
  const draw = (canvas, density, alpha) => {
    const size = resizeCanvas(canvas);
    if (!size) return;
    const { context: ctx, width, height } = size;
    ctx.clearRect(0, 0, width, height);
    const spacing = Math.max(18, Math.min(30, width / density));
    const time = timestamp * 0.00035;
    const columns = Math.ceil(width / spacing);
    const rows = Math.ceil(height / spacing);
    for (let x = 0; x <= columns; x++) {
      for (let y = 0; y <= rows; y++) {
        const px = x * spacing;
        const py = y * spacing;
        const wave = Math.sin(x * 0.42 + time) * Math.cos(y * 0.34 - time * 0.9);
        const distance = Math.hypot(px - width / 2, py - height / 2);
        const pulse = Math.max(0.15, 1 - distance / (Math.max(width, height) * 0.82));
        const radius = 1.0 + (wave + 1) * 1.45 * pulse;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${currentAccentRgb},${Math.max(0.08, alpha * pulse * (0.48 + (wave + 1) * 0.17))})`;
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  const homeActive = document.getElementById('view-home')?.classList.contains('active');
  const fullActive = document.getElementById('fullscreenPlayer')?.classList.contains('open');
  if (homeActive) draw(dotCanvas, 28, 0.68);
  if (fullActive) draw(fullCanvas, 24, audio.paused ? 0.35 : 0.9);
  if (homeActive || fullActive) visualizerFrameId = requestAnimationFrame(drawVisualizerFrame);
}

function startVisualizers() {
  if (!document.hidden && !visualizerFrameId) visualizerFrameId = requestAnimationFrame(drawVisualizerFrame);
}

function stopVisualizersIfIdle() {
  const active = document.getElementById('view-home')?.classList.contains('active') ||
    document.getElementById('fullscreenPlayer')?.classList.contains('open');
  if (!active && visualizerFrameId) {
    cancelAnimationFrame(visualizerFrameId);
    visualizerFrameId = 0;
  } else if (active) {
    startVisualizers();
  }
}

function handleVisibilityChange() {
  document.body.classList.toggle('tab-hidden', document.hidden);
  if (document.hidden) {
    if (visualizerFrameId) cancelAnimationFrame(visualizerFrameId);
    visualizerFrameId = 0;
  } else {
    startVisualizers();
  }
}

function initializeProfileFields() {
  const prefs = getProfilePrefs();
  const fields = {
    editProfileName: prefs.name || currentUser?.name || 'Wamer',
    editProfileTelegram: prefs.telegram || '',
    editProfileBio: prefs.bio || '',
    editAvatarUrl: prefs.avatar?.startsWith('data:image/') ? '' : (prefs.avatar || ''),
    editBannerUrl: prefs.banner?.startsWith('data:image/') ? '' : (prefs.banner || '')
  };
  Object.entries(fields).forEach(([id, value]) => {
    const input = document.getElementById(id);
    if (input) input.value = value;
  });
  const telegramLink = document.getElementById('profileDisplayTelegram');
  const telegramUrl = normalizeTelegramUrl(prefs.telegram || '');
  if (telegramLink) {
    telegramLink.href = telegramUrl || '#';
    telegramLink.textContent = formatTelegramLabel(prefs.telegram || '');
    telegramLink.style.display = telegramUrl ? 'inline-block' : 'none';
  }
  updateProfileStatsUI();
}

async function verifyOfflineMetadata() {
  if (!('caches' in window) || !offlineTracks.length) return;
  const cache = await caches.open(CACHE_STORAGE_NAME).catch(() => null);
  if (!cache) return;
  const checks = await Promise.all(offlineTracks.map(async track => {
    const response = await cache.match(getOfflineCacheKey(track.id));
    return response ? track : null;
  }));
  const valid = checks.filter(Boolean);
  if (valid.length !== offlineTracks.length) {
    offlineTracks = valid;
    persistArray('cybersound_offline_tracks', offlineTracks);
  }
}

async function loadDeepLink() {
  const params = new URLSearchParams(location.search);
  const trackId = params.get('track');
  const playlistId = params.get('playlist');
  if (trackId) {
    const track = [...favorites, ...historyList, ...offlineTracks].find(item => String(item.id) === trackId) || tracksById.get(trackId);
    if (track) {
      setNavView('home');
      playTrack(track, [track]);
    }
  }
  if (playlistId) {
    const playlist = playlists.find(item => String(item.id) === playlistId);
    if (playlist) openPlaylist(playlistId);
  }
}

async function initApp() {
  try {
    if (!ACCENT_THEMES[readStoredJSON('cybersound_accent', 'cyan')]) applyAccentTheme('cyan');
    else applyAccentTheme(readStoredJSON('cybersound_accent', 'cyan'));
  } catch {}
  const localTrackGroups = [...favorites, ...historyList, ...offlineTracks, ...playlists.flatMap(item => item.tracks || [])];
  rememberTracks(localTrackGroups);
  await verifyOfflineMetadata().catch(error => console.warn('CyberSound offline metadata:', error));
  initializeProfileFields();
  initAudioSettingsUI();
  bindUIEvents();
  bindTrackActions();
  refreshAllTrackViews();

  audio.addEventListener('play', updateMiniPlayerUI);
  audio.addEventListener('pause', updateMiniPlayerUI);
  audio.addEventListener('timeupdate', updatePlaybackProgress);
  audio.addEventListener('loadedmetadata', () => {
    updatePlaybackProgress();
    if (currentTrack && audio.duration && !currentTrack.durationSeconds) {
      currentTrack.durationSeconds = Math.floor(audio.duration);
      currentTrack.duration = formatTime(audio.duration);
    }
  });
  audio.addEventListener('durationchange', updatePlaybackProgress);
  audio.addEventListener('ended', playNextTrack);
  audio.addEventListener('error', () => {
    if (currentTrack && !audioFallbackAttemptedFor) fallbackAudioLoad(currentTrack);
  });
  audio.addEventListener('playing', () => {
    updateMiniPlayerUI();
    preloadNextTrack();
  });

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('resize', () => {
    if (visualizerFrameId) {
      cancelAnimationFrame(visualizerFrameId);
      visualizerFrameId = 0;
    }
    startVisualizers();
  });

  const savedAccent = readStoredJSON('cybersound_accent', 'cyan');
  applyAccentTheme(ACCENT_THEMES[savedAccent] ? savedAccent : 'cyan');
  renderLibrary();
  refreshOfflineView();
  startVisualizers();
  switchMusicNode();
  await loadHomeCatalog();
  if (favorites.length || historyList.length) rebuildSmartVibeQueue(false);
  loadDeepLink();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
