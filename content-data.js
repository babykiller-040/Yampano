// Shared content storage and utilities for admin and front-end pages
const CSDREAM_ADMIN_KEY = 'cs_dream_admin_data_v1';

function getAdminDb() {
  const raw = localStorage.getItem(CSDREAM_ADMIN_KEY);
  if (!raw) return { videos: [], news: [] };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('bad');
    parsed.videos = Array.isArray(parsed.videos) ? parsed.videos : [];
    parsed.news = Array.isArray(parsed.news) ? parsed.news : [];
    return parsed;
  } catch (err) {
    console.warn('Invalid admin store, resetting', err);
    return { videos: [], news: [] };
  }
}

function saveAdminDb(db) {
  localStorage.setItem(CSDREAM_ADMIN_KEY, JSON.stringify(db));
}

function ensureVideoDefaults(v) {
  return {
    id: v.id || `video-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: (v.title || '').trim() || 'Untitled Video',
    description: (v.description || '').trim() || 'No description available',
    page: v.page || 'home',
    section: v.section || 'latest',
    videoUrl: v.videoUrl || '',
    thumbnailUrl: v.thumbnailUrl || 'https://via.placeholder.com/640x360?text=No+Thumbnail',
    uploadTimestamp: v.uploadTimestamp || Date.now(),
    views: Number(v.views || 0),
    likes: Number(v.likes || 0),
    comments: Array.isArray(v.comments) ? v.comments : [],
    shares: Number(v.shares || 0),
    status: v.status || 'Published',
    category: v.category || 'general',
  };
}

function ensureNewsDefaults(n) {
  const id = n.id || `news-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id: id,
    title: (n.title || '').trim() || 'Untitled News',
    description: (n.description || '').trim() || 'No description available',
    category: (n.category || 'other').trim(),
    page: (n.page || 'news').trim(),
    imageUrl: n.imageUrl || 'https://via.placeholder.com/640x360?text=No+Image',
    uploadTimestamp: n.uploadTimestamp || Date.now(),
    status: n.status || 'Published',
  };
}

function addVideoEntry(video) {
  const db = getAdminDb();
  const entry = ensureVideoDefaults(video);
  
  // Check for duplicate by ID
  if (db.videos.find(v => v.id === entry.id)) {
    console.warn(`Video with ID ${entry.id} already exists. Updating instead of adding duplicate.`);
    return updateVideoEntry(entry.id, entry);
  }
  
  // Check for duplicate by videoUrl to prevent same file being added twice
  if (entry.videoUrl && db.videos.find(v => v.videoUrl === entry.videoUrl)) {
    console.warn(`Video with URL ${entry.videoUrl} already exists. Skipping duplicate.`);
    return db.videos.find(v => v.videoUrl === entry.videoUrl) || entry;
  }
  
  // All checks passed - add new video to the front
  db.videos.unshift(entry);
  saveAdminDb(db);
  notifyContentChange();
  return entry;
}

function updateVideoEntry(id, updates) {
  const db = getAdminDb();
  const index = db.videos.findIndex((v) => v.id === id);
  if (index === -1) return null;
  db.videos[index] = ensureVideoDefaults({ ...db.videos[index], ...updates });
  saveAdminDb(db);
  notifyContentChange();
  return db.videos[index];
}

function deleteVideoEntry(id) {
  const db = getAdminDb();
  db.videos = db.videos.filter((v) => v.id !== id);
  saveAdminDb(db);
  notifyContentChange();
}

function addNewsEntry(news) {
  const db = getAdminDb();
  const entry = ensureNewsDefaults(news);
  db.news.unshift(entry);
  saveAdminDb(db);
  notifyContentChange();
  return entry;
}

function updateNewsEntry(id, updates) {
  const db = getAdminDb();
  const index = db.news.findIndex((n) => n.id === id);
  if (index === -1) return null;
  db.news[index] = ensureNewsDefaults({ ...db.news[index], ...updates });
  saveAdminDb(db);
  notifyContentChange();
  return db.news[index];
}

function deleteNewsEntry(id) {
  const db = getAdminDb();
  db.news = db.news.filter((n) => n.id !== id);
  saveAdminDb(db);
  notifyContentChange();
}

function formatUploadTime(ts) {
  const d = new Date(ts);
  const date = d.toLocaleDateString();
  const time = d.toLocaleTimeString();
  const day = d.toLocaleDateString(undefined, { weekday: 'long' });
  return `${date} • ${time} • ${day}`;
}

function getAgo(ts) {
  const distance = Date.now() - ts;
  const days = Math.floor(distance / (1000 * 60 * 60 * 24));
  const hours = Math.floor((distance / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((distance / (1000 * 60)) % 60);
  if (days > 0) return `${days} day${days === 1 ? '' : 's'} ago`;
  if (hours > 0) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  if (minutes > 0) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  return 'just now';
}

const CSDREAM_FILE_DB = 'cs_dream_files_db';
const CSDREAM_FILE_STORE = 'files';

function openFileDb() {
  if (window._csDreamFileDbPromise) return window._csDreamFileDbPromise;
  window._csDreamFileDbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      console.warn('IndexedDB is not supported. File storage will be limited to in-memory object URLs.');
      resolve(null);
      return;
    }
    const request = indexedDB.open(CSDREAM_FILE_DB, 1);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(CSDREAM_FILE_STORE)) {
        db.createObjectStore(CSDREAM_FILE_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return window._csDreamFileDbPromise;
}

async function saveFileBlob(filename, fileBlob) {
  const db = await openFileDb();
  const path = filename;
  if (!db) {
    console.warn('IndexedDB unavailable, cannot persist file');
    return path;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CSDREAM_FILE_STORE, 'readwrite');
    const store = tx.objectStore(CSDREAM_FILE_STORE);
    const req = store.put(fileBlob, path);
    req.onsuccess = () => resolve(path);
    req.onerror = () => reject(req.error);
  });
}

async function getFileUrl(filename) {
  const db = await openFileDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(CSDREAM_FILE_STORE, 'readonly');
    const store = tx.objectStore(CSDREAM_FILE_STORE);
    const req = store.get(filename);
    req.onsuccess = () => {
      const blob = req.result;
      if (!blob) {
        resolve(null);
        return;
      }
      const url = URL.createObjectURL(blob);
      resolve(url);
    };
    req.onerror = () => resolve(null);
  });
}

async function removeFile(filename) {
  const db = await openFileDb();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(CSDREAM_FILE_STORE, 'readwrite');
    const store = tx.objectStore(CSDREAM_FILE_STORE);
    const req = store.delete(filename);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
  });
}

function markVideoView(id) {
  const db = getAdminDb();
  const index = db.videos.findIndex((item) => item.id === id);
  if (index === -1) return;
  db.videos[index].views = Number(db.videos[index].views || 0) + 1;
  saveAdminDb(db);
  return db.videos[index];
}

function markVideoLike(id) {
  const db = getAdminDb();
  const index = db.videos.findIndex((item) => item.id === id);
  if (index === -1) return;
  db.videos[index].likes = Number(db.videos[index].likes || 0) + 1;
  saveAdminDb(db);
  return db.videos[index];
}

function addVideoComment(id, commentText) {
  const db = getAdminDb();
  const index = db.videos.findIndex((item) => item.id === id);
  if (index === -1) return;
  const comment = {
    id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text: commentText,
    when: Date.now(),
  };
  db.videos[index].comments = db.videos[index].comments || [];
  db.videos[index].comments.push(comment);
  saveAdminDb(db);
  return db.videos[index];
}

function markVideoShare(id) {
  const db = getAdminDb();
  const index = db.videos.findIndex((item) => item.id === id);
  if (index === -1) return;
  db.videos[index].shares = Number(db.videos[index].shares || 0) + 1;
  saveAdminDb(db);
  return db.videos[index];
}

/* ==================== CARD UPDATE SYSTEM ==================== */
const CSDREAM_CARD_SUBSCRIBERS = [];

function onContentChange(callback) {
  CSDREAM_CARD_SUBSCRIBERS.push(callback);
  return () => {
    const idx = CSDREAM_CARD_SUBSCRIBERS.indexOf(callback);
    if (idx > -1) CSDREAM_CARD_SUBSCRIBERS.splice(idx, 1);
  };
}

function notifyContentChange() {
  CSDREAM_CARD_SUBSCRIBERS.forEach(cb => {
    try { cb(); } catch (e) { console.error('Card update error:', e); }
  });
}

function getLatestNews(limit = 1) {
  const db = getAdminDb();
  return db.news
    .filter(n => n.status === 'Published' && (n.page === 'news' || !n.page))
    .sort((a, b) => b.uploadTimestamp - a.uploadTimestamp)
    .slice(0, limit);
}

function getLatestHackVideos(limit = 4) {
  const db = getAdminDb();
  return db.videos
    .filter(v => {
      const isHack = v.status === 'Published' && (
        v.page === 'hack' || 
        (v.category && (v.category.toLowerCase().includes('hack') || 
                       v.category.toLowerCase().includes('security') || 
                       v.category.toLowerCase().includes('cyber') ||
                       v.category.toLowerCase().includes('hacking')))
      );
      return isHack;
    })
    .sort((a, b) => b.uploadTimestamp - a.uploadTimestamp)
    .slice(0, limit);
}

function getLatestCodingVideos(limit = 1) {
  const db = getAdminDb();
  return db.videos
    .filter(v => {
      const isCoding = v.status === 'Published' && (
        v.page === 'coding' || 
        (v.category && (v.category.toLowerCase().includes('coding') || 
                       v.category.toLowerCase().includes('programming') || 
                       v.category.toLowerCase().includes('tutorial') ||
                       v.category.toLowerCase().includes('code')))
      );
      return isCoding;
    })
    .sort((a, b) => b.uploadTimestamp - a.uploadTimestamp)
    .slice(0, limit);
}

function getAllLatestContent() {
  return {
    news: getLatestNews(1),
    hack: getLatestHackVideos(4),
    coding: getLatestCodingVideos(1)
  };
}
