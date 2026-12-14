/**
 * Dual-Mode API Adapter (Supabase Online + Fallback Lokal)
 * - Jika window.SUPABASE_CONFIG.url & anonKey terisi -> Simpan & baca langsung dari Supabase (PostgreSQL + Storage).
 * - Jika belum diisi -> Otomatis fallback ke localStorage + IndexedDB agar tetap bisa dicoba.
 */
(() => {
  const cfg = window.SUPABASE_CONFIG || {};
  const SB_URL = String(cfg.url || '').trim().replace(/\/+$/, '');
  const SB_KEY = String(cfg.anonKey || '').trim();
  const SB_BUCKET = String(cfg.bucket || 'srt68-media').trim() || 'srt68-media';
  const IS_ONLINE = Boolean(SB_URL && SB_KEY);

  const LS_KEYS = {
    settings: 'srt68_gh_settings_v1',
    peserta: 'srt68_gh_peserta_v1',
    campaigns: 'srt68_gh_campaigns_v1',
    gallery: 'srt68_gh_gallery_v1',
  };
  const IDB_NAME = 'SRT68StaticMediaDB';
  const IDB_STORE = 'files';

  const nativeFetch = window.fetch.bind(window);

  // ==================== HELPERS UMUM ====================
  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || ('twibbon-' + Date.now());
  }

  function nowSqlDate() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function makeJsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  function extFromFile(file, fallback = 'png') {
    const name = String(file?.name || '');
    const m = name.match(/\.([a-zA-Z0-9]+)$/);
    if (m) return m[1].toLowerCase();
    const mime = String(file?.type || '');
    if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
    if (mime.includes('webp')) return 'webp';
    if (mime.includes('svg')) return 'svg';
    return fallback;
  }

  // ==================== SUPABASE REST & STORAGE ====================
  function sbHeaders(extra = {}) {
    return Object.assign({
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
    }, extra);
  }

  async function sbRest(path, options = {}) {
    const res = await nativeFetch(`${SB_URL}/rest/v1/${path}`, {
      method: options.method || 'GET',
      headers: sbHeaders(Object.assign(
        options.body ? { 'Content-Type': 'application/json' } : {},
        options.headers || {}
      )),
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
    if (!res.ok) {
      const msg = (data && (data.message || data.error_description || data.hint)) || `Supabase error (${res.status})`;
      throw new Error(msg);
    }
    const contentRange = res.headers.get('content-range') || '';
    let total = null;
    const rangeMatch = contentRange.match(/\/(\d+)$/);
    if (rangeMatch) total = Number(rangeMatch[1]);
    return { data, total };
  }

  async function sbUpload(folder, file) {
    const ext = extFromFile(file, 'png');
    const objectPath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const res = await nativeFetch(`${SB_URL}/storage/v1/object/${encodeURIComponent(SB_BUCKET)}/${objectPath}`, {
      method: 'POST',
      headers: sbHeaders({
        'Content-Type': file.type || 'application/octet-stream',
        'x-upsert': 'true',
      }),
      body: file,
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error('Gagal unggah file ke Supabase Storage: ' + txt);
    }
    return `${SB_URL}/storage/v1/object/public/${encodeURIComponent(SB_BUCKET)}/${objectPath}`;
  }

  async function sbDeleteStorageByUrl(publicUrl) {
    const marker = `/storage/v1/object/public/${SB_BUCKET}/`;
    const idx = String(publicUrl || '').indexOf(marker);
    if (idx === -1) return;
    const objectPath = publicUrl.slice(idx + marker.length);
    try {
      await nativeFetch(`${SB_URL}/storage/v1/object/${encodeURIComponent(SB_BUCKET)}/${objectPath}`, {
        method: 'DELETE',
        headers: sbHeaders(),
      });
    } catch (_) {}
  }

  // ==================== LOCAL FALLBACK (IDB + LS) ====================
  function openIDB() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  async function idbPut(key, val) {
    const db = await openIDB();
    if (!db) return false;
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async function idbGet(key) {
    const db = await openIDB();
    if (!db) return null;
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async function idbDelete(key) {
    const db = await openIDB();
    if (!db) return;
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Gagal membaca file.'));
      reader.readAsDataURL(file);
    });
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch (_) {
      return structuredClone(fallback);
    }
  }

  function saveJSON(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  async function resolveLocalMedia(path) {
    if (typeof path === 'string' && path.startsWith('idb://')) {
      return (await idbGet(path.slice(6))) || '';
    }
    return path || '';
  }

  // ==================== DATA ACCESSORS (UNIFIED) ====================
  async function getSettingsResolved() {
    if (IS_ONLINE) {
      const { data } = await sbRest('idcard_settings?id=eq.1&limit=1');
      const row = Array.isArray(data) && data[0] ? data[0] : window.DEFAULT_SETTINGS;
      return Object.assign({}, window.DEFAULT_SETTINGS || {}, row);
    }
    const s = Object.assign({}, window.DEFAULT_SETTINGS || {}, loadJSON(LS_KEYS.settings, window.DEFAULT_SETTINGS || {}));
    if (typeof s.logo_path === 'string' && s.logo_path.startsWith('idb://')) {
      s.logo_path = (await resolveLocalMedia(s.logo_path)) || 'assets/logo-sekolah-rakyat.png';
    }
    if (typeof s.custom_font_path === 'string' && s.custom_font_path.startsWith('idb://')) {
      s.custom_font_path = (await resolveLocalMedia(s.custom_font_path)) || '';
    }
    return s;
  }

  async function getPeserta() {
    if (IS_ONLINE) {
      const { data } = await sbRest('idcard_peserta?select=*&order=urutan.asc,id.asc&limit=1000');
      return Array.isArray(data) ? data : [];
    }
    const list = loadJSON(LS_KEYS.peserta, window.DEFAULT_PESERTA || []);
    return list.sort((a, b) => (Number(a.urutan || 0) - Number(b.urutan || 0)) || String(a.id).localeCompare(String(b.id)));
  }

  async function getCampaignsResolved(onlyActive = false) {
    if (IS_ONLINE) {
      const filter = onlyActive ? 'is_active=eq.1&' : '';
      const { data } = await sbRest(`twibbon_campaigns?${filter}select=*&order=id.desc`);
      return Array.isArray(data) ? data : [];
    }
    const raw = loadJSON(LS_KEYS.campaigns, window.DEFAULT_CAMPAIGNS || []);
    const filtered = onlyActive ? raw.filter((c) => Number(c.is_active) === 1) : raw;
    const out = [];
    for (const c of filtered) {
      const clone = Object.assign({}, c);
      if (typeof clone.frame_path === 'string' && clone.frame_path.startsWith('idb://')) {
        clone.frame_path = (await resolveLocalMedia(clone.frame_path)) || 'assets/twibbon-classmeeting-default.png';
      }
      out.push(clone);
    }
    return out;
  }

  async function getGalleryResolved(campaignId, limit = 24, offset = 0) {
    if (IS_ONLINE) {
      const { data, total } = await sbRest(
        `twibbon_submissions?campaign_id=eq.${encodeURIComponent(campaignId)}&select=*&order=created_at.desc,id.desc&limit=${limit}&offset=${offset}`,
        { headers: { Prefer: 'count=exact' } }
      );
      const items = Array.isArray(data) ? data : [];
      return { items, total: total ?? items.length };
    }
    const all = loadJSON(LS_KEYS.gallery, []).filter((g) => Number(g.campaign_id) === Number(campaignId));
    all.sort((a, b) => Number(b.id) - Number(a.id));
    const slice = all.slice(offset, offset + limit);
    const items = [];
    for (const g of slice) {
      const clone = Object.assign({}, g);
      if (typeof clone.image_path === 'string' && clone.image_path.startsWith('idb://')) {
        clone.image_path = (await resolveLocalMedia(clone.image_path)) || '';
      }
      if (clone.image_path) items.push(clone);
    }
    return { items, total: all.length };
  }

  // ==================== API ROUTER ====================
  async function handleApiRequest(urlStr, options = {}) {
    const url = new URL(urlStr, window.location.href);
    const action = url.searchParams.get('action') || '';
    let jsonBody = null;
    let formData = null;

    if (options.body instanceof FormData) {
      formData = options.body;
    } else if (typeof options.body === 'string' && options.body.trim().startsWith('{')) {
      try { jsonBody = JSON.parse(options.body); } catch (_) {}
    }

    try {
      switch (action) {
        case 'get_state': {
          const [settings, peserta] = await Promise.all([getSettingsResolved(), getPeserta()]);
          return makeJsonResponse({ ok: true, settings, peserta });
        }

        case 'save_settings': {
          if (!jsonBody || typeof jsonBody !== 'object') {
            return makeJsonResponse({ ok: false, message: 'Format JSON tidak valid.' }, 400);
          }
          if (IS_ONLINE) {
            const payload = Object.assign({ id: 1 }, jsonBody);
            delete payload.updated_at;
            await sbRest('idcard_settings?on_conflict=id', {
              method: 'POST',
              headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
              body: payload,
            });
            return makeJsonResponse({ ok: true, settings: await getSettingsResolved() });
          }
          const current = loadJSON(LS_KEYS.settings, window.DEFAULT_SETTINGS || {});
          const merged = Object.assign({}, current, jsonBody);
          if (typeof current.logo_path === 'string' && current.logo_path.startsWith('idb://') && typeof jsonBody.logo_path === 'string' && jsonBody.logo_path.startsWith('data:')) {
            merged.logo_path = current.logo_path;
          }
          if (typeof current.custom_font_path === 'string' && current.custom_font_path.startsWith('idb://') && typeof jsonBody.custom_font_path === 'string' && jsonBody.custom_font_path.startsWith('data:')) {
            merged.custom_font_path = current.custom_font_path;
          }
          saveJSON(LS_KEYS.settings, merged);
          return makeJsonResponse({ ok: true, settings: await getSettingsResolved() });
        }

        case 'save_peserta': {
          if (!jsonBody || typeof jsonBody !== 'object') {
            return makeJsonResponse({ ok: false, message: 'Format data tidak valid.' }, 400);
          }
          const nama = String(jsonBody.nama || '').trim();
          if (!nama) return makeJsonResponse({ ok: false, message: 'Nama peserta wajib diisi.' }, 422);

          const list = await getPeserta();
          const id = String(jsonBody.id || '').trim();
          const noPeserta = String(jsonBody.no_peserta || '').trim() || ('2026-SR-' + String(list.length + 1).padStart(3, '0'));
          const kelas = String(jsonBody.kelas || '-').trim() || '-';
          const lomba = String(jsonBody.lomba || 'Peserta Class Meeting').trim() || 'Peserta Class Meeting';

          if (IS_ONLINE) {
            if (id) {
              await sbRest(`idcard_peserta?id=eq.${encodeURIComponent(id)}`, {
                method: 'PATCH',
                headers: { Prefer: 'return=minimal' },
                body: { no_peserta: noPeserta, nama, kelas, lomba },
              });
            } else {
              const maxUrutan = list.reduce((m, p) => Math.max(m, Number(p.urutan || 0)), 0);
              const newId = 'SR68-' + String(maxUrutan + 1).padStart(3, '0') + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
              await sbRest('idcard_peserta', {
                method: 'POST',
                headers: { Prefer: 'return=minimal' },
                body: { id: newId, no_peserta: noPeserta, nama, kelas, lomba, urutan: maxUrutan + 1 },
              });
            }
            return makeJsonResponse({ ok: true, peserta: await getPeserta() });
          }

          if (id) {
            const idx = list.findIndex((p) => String(p.id) === id);
            if (idx === -1) return makeJsonResponse({ ok: false, message: 'Peserta tidak ditemukan.' }, 404);
            list[idx] = Object.assign({}, list[idx], { no_peserta: noPeserta, nama, kelas, lomba });
          } else {
            const maxUrutan = list.reduce((m, p) => Math.max(m, Number(p.urutan || 0)), 0);
            const newId = 'SR68-' + String(maxUrutan + 1).padStart(3, '0') + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
            list.push({ id: newId, no_peserta: noPeserta, nama, kelas, lomba, urutan: maxUrutan + 1 });
          }
          saveJSON(LS_KEYS.peserta, list);
          return makeJsonResponse({ ok: true, peserta: await getPeserta() });
        }

        case 'delete_peserta': {
          const id = String(jsonBody?.id || '').trim();
          if (!id) return makeJsonResponse({ ok: false, message: 'ID peserta kosong.' }, 422);
          if (IS_ONLINE) {
            await sbRest(`idcard_peserta?id=eq.${encodeURIComponent(id)}`, {
              method: 'DELETE',
              headers: { Prefer: 'return=minimal' },
            });
            return makeJsonResponse({ ok: true, peserta: await getPeserta() });
          }
          const list = (await getPeserta()).filter((p) => String(p.id) !== id);
          saveJSON(LS_KEYS.peserta, list);
          return makeJsonResponse({ ok: true, peserta: await getPeserta() });
        }

        case 'bulk_import': {
          const items = Array.isArray(jsonBody?.items)
            ? jsonBody.items
            : (Array.isArray(jsonBody?.rows) ? jsonBody.rows : []);
          if (items.length === 0) return makeJsonResponse({ ok: false, message: 'Data impor kosong.' }, 422);
          const mode = jsonBody?.mode === 'replace' ? 'replace' : 'append';
          const existing = mode === 'replace' ? [] : await getPeserta();
          let maxUrutan = existing.reduce((m, p) => Math.max(m, Number(p.urutan || 0)), 0);
          const toInsert = [];

          for (const row of items) {
            const nama = String(row.nama || '').trim();
            if (!nama) continue;
            maxUrutan++;
            const noPeserta = String(row.no_peserta || '').trim() || ('2026-SR-' + String(maxUrutan).padStart(3, '0'));
            const kelas = String(row.kelas || '-').trim() || '-';
            const lomba = String(row.lomba || 'Peserta Class Meeting').trim() || 'Peserta Class Meeting';
            toInsert.push({
              id: 'SR68-' + String(maxUrutan).padStart(3, '0') + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
              no_peserta: noPeserta,
              nama,
              kelas,
              lomba,
              urutan: maxUrutan,
            });
          }

          if (IS_ONLINE) {
            if (mode === 'replace') {
              await sbRest('idcard_peserta?id=neq.__none__', { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
            }
            if (toInsert.length > 0) {
              await sbRest('idcard_peserta', {
                method: 'POST',
                headers: { Prefer: 'return=minimal' },
                body: toInsert,
              });
            }
            const all = await getPeserta();
            return makeJsonResponse({ ok: true, peserta: all, total: all.length });
          }

          const combined = existing.concat(toInsert);
          saveJSON(LS_KEYS.peserta, combined);
          const all = await getPeserta();
          return makeJsonResponse({ ok: true, peserta: all, total: all.length });
        }

        case 'upload_logo': {
          const file = formData?.get('logo');
          if (!(file instanceof File)) return makeJsonResponse({ ok: false, message: 'File logo tidak valid.' }, 400);
          if (IS_ONLINE) {
            const publicUrl = await sbUpload('logos', file);
            await sbRest('idcard_settings?id=eq.1', {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: { logo_path: publicUrl },
            });
            const resolved = await getSettingsResolved();
            return makeJsonResponse({ ok: true, logo_path: resolved.logo_path, settings: resolved });
          }
          const dataUrl = await fileToDataURL(file);
          const mediaKey = 'logo_' + Date.now();
          await idbPut(mediaKey, dataUrl);
          const current = loadJSON(LS_KEYS.settings, window.DEFAULT_SETTINGS || {});
          current.logo_path = 'idb://' + mediaKey;
          saveJSON(LS_KEYS.settings, current);
          const resolved = await getSettingsResolved();
          return makeJsonResponse({ ok: true, logo_path: resolved.logo_path, settings: resolved });
        }

        case 'upload_font': {
          const file = formData?.get('font');
          if (!(file instanceof File)) return makeJsonResponse({ ok: false, message: 'File font tidak valid.' }, 400);
          const fontName = file.name.replace(/\.[^.]+$/, '');
          if (IS_ONLINE) {
            const publicUrl = await sbUpload('fonts', file);
            await sbRest('idcard_settings?id=eq.1', {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: { custom_font_path: publicUrl, custom_font_name: fontName, title_font: 'CustomUploadedFont' },
            });
            return makeJsonResponse({ ok: true, settings: await getSettingsResolved() });
          }
          const dataUrl = await fileToDataURL(file);
          const mediaKey = 'font_' + Date.now();
          await idbPut(mediaKey, dataUrl);
          const current = loadJSON(LS_KEYS.settings, window.DEFAULT_SETTINGS || {});
          current.custom_font_path = 'idb://' + mediaKey;
          current.custom_font_name = fontName;
          current.title_font = 'CustomUploadedFont';
          saveJSON(LS_KEYS.settings, current);
          return makeJsonResponse({ ok: true, settings: await getSettingsResolved() });
        }

        case 'twibbon_track_download': {
          const cid = Number(jsonBody?.campaign_id || jsonBody?.id || 0);
          if (cid <= 0) return makeJsonResponse({ ok: false, message: 'ID kampanye tidak valid.' }, 400);
          if (IS_ONLINE) {
            const { data } = await sbRest('rpc/increment_twibbon_download', {
              method: 'POST',
              body: { p_campaign_id: cid },
            });
            return makeJsonResponse({ ok: true, downloads_count: Number(data || 0) });
          }
          const list = loadJSON(LS_KEYS.campaigns, window.DEFAULT_CAMPAIGNS || []);
          const item = list.find((c) => Number(c.id) === cid);
          let count = 0;
          if (item) {
            item.downloads_count = Number(item.downloads_count || 0) + 1;
            count = item.downloads_count;
            saveJSON(LS_KEYS.campaigns, list);
          }
          return makeJsonResponse({ ok: true, downloads_count: count });
        }

        case 'twibbon_save': {
          const id = Number(formData?.get('id') || 0);
          const title = String(formData?.get('title') || '').trim();
          const slugInput = String(formData?.get('slug') || '').trim();
          const description = String(formData?.get('description') || '').trim();
          const caption = String(formData?.get('caption_template') || '').trim();
          const isActive = String(formData?.get('is_active') ?? '1') === '0' ? 0 : 1;
          const frameShape = ['boxed-circle', 'circle', 'square'].includes(String(formData?.get('frame_shape')))
            ? String(formData.get('frame_shape'))
            : 'boxed-circle';
          const frameFile = formData?.get('frame');

          if (!title) return makeJsonResponse({ ok: false, message: 'Judul kampanye Twibbon wajib diisi.' }, 422);

          if (IS_ONLINE) {
            let newFrameUrl = '';
            if (frameFile instanceof File && frameFile.size > 0) {
              newFrameUrl = await sbUpload('frames', frameFile);
            }
            if (id > 0) {
              const patch = {
                title,
                description,
                caption_template: caption,
                frame_shape: frameShape,
                is_active: isActive,
              };
              if (slugInput) patch.slug = slugify(slugInput);
              if (newFrameUrl) patch.frame_path = newFrameUrl;
              await sbRest(`twibbon_campaigns?id=eq.${id}`, {
                method: 'PATCH',
                headers: { Prefer: 'return=minimal' },
                body: patch,
              });
            } else {
              if (!newFrameUrl) {
                return makeJsonResponse({ ok: false, message: 'Unggah file bingkai Twibbon (PNG/WEBP transparan) terlebih dahulu.' }, 422);
              }
              const slug = slugify(slugInput || title);
              await sbRest('twibbon_campaigns', {
                method: 'POST',
                headers: { Prefer: 'return=minimal' },
                body: {
                  slug,
                  title,
                  description,
                  caption_template: caption,
                  frame_path: newFrameUrl,
                  frame_shape: frameShape,
                  downloads_count: 0,
                  is_active: isActive,
                },
              });
            }
            return makeJsonResponse({ ok: true, campaigns: await getCampaignsResolved(false) });
          }

          const list = loadJSON(LS_KEYS.campaigns, window.DEFAULT_CAMPAIGNS || []);
          let newFramePath = '';
          if (frameFile instanceof File && frameFile.size > 0) {
            const dataUrl = await fileToDataURL(frameFile);
            const mediaKey = 'frame_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
            await idbPut(mediaKey, dataUrl);
            newFramePath = 'idb://' + mediaKey;
          }
          if (id > 0) {
            const idx = list.findIndex((c) => Number(c.id) === id);
            if (idx === -1) return makeJsonResponse({ ok: false, message: 'Kampanye tidak ditemukan.' }, 404);
            const slug = slugify(slugInput || list[idx].slug || title);
            list[idx] = Object.assign({}, list[idx], {
              slug, title, description, caption_template: caption, frame_shape: frameShape, is_active: isActive,
              frame_path: newFramePath || list[idx].frame_path,
            });
          } else {
            if (!newFramePath) return makeJsonResponse({ ok: false, message: 'Unggah file bingkai Twibbon (PNG/WEBP transparan) terlebih dahulu.' }, 422);
            let baseSlug = slugify(slugInput || title);
            let slug = baseSlug, suffix = 2;
            while (list.some((c) => c.slug === slug)) slug = `${baseSlug}-${suffix++}`;
            const nextId = list.reduce((m, c) => Math.max(m, Number(c.id || 0)), 0) + 1;
            list.unshift({
              id: nextId, slug, title, description, caption_template: caption,
              frame_path: newFramePath, frame_shape: frameShape, downloads_count: 0, is_active: isActive,
            });
          }
          saveJSON(LS_KEYS.campaigns, list);
          return makeJsonResponse({ ok: true, campaigns: await getCampaignsResolved(false) });
        }

        case 'twibbon_delete': {
          const id = Number(jsonBody?.id || 0);
          if (id <= 0) return makeJsonResponse({ ok: false, message: 'ID tidak valid.' }, 422);
          if (IS_ONLINE) {
            const { data } = await sbRest(`twibbon_campaigns?id=eq.${id}&select=frame_path`);
            if (Array.isArray(data) && data[0]?.frame_path) {
              await sbDeleteStorageByUrl(data[0].frame_path);
            }
            await sbRest(`twibbon_campaigns?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
            return makeJsonResponse({ ok: true, campaigns: await getCampaignsResolved(false) });
          }
          const list = loadJSON(LS_KEYS.campaigns, window.DEFAULT_CAMPAIGNS || []);
          const target = list.find((c) => Number(c.id) === id);
          if (target && typeof target.frame_path === 'string' && target.frame_path.startsWith('idb://')) {
            await idbDelete(target.frame_path.slice(6));
          }
          saveJSON(LS_KEYS.campaigns, list.filter((c) => Number(c.id) !== id));
          return makeJsonResponse({ ok: true, campaigns: await getCampaignsResolved(false) });
        }

        case 'twibbon_get_gallery': {
          const cid = Number(url.searchParams.get('campaign_id') || 0);
          const limit = Number(url.searchParams.get('limit') || 24);
          const offset = Number(url.searchParams.get('offset') || 0);
          if (cid <= 0) return makeJsonResponse({ ok: false, message: 'campaign_id tidak valid.' }, 400);
          const res = await getGalleryResolved(cid, limit, offset);
          return makeJsonResponse({ ok: true, items: res.items, total: res.total });
        }

        case 'twibbon_submit_gallery': {
          const cid = Number(formData?.get('campaign_id') || 0);
          const name = String(formData?.get('supporter_name') || '').trim().slice(0, 100) || 'Peserta Class Meeting';
          const kelas = String(formData?.get('supporter_class') || '').trim().slice(0, 60);
          const imgFile = formData?.get('image');
          if (cid <= 0) return makeJsonResponse({ ok: false, message: 'Kampanye Twibbon tidak valid.' }, 400);
          if (!(imgFile instanceof File)) return makeJsonResponse({ ok: false, message: 'File hasil Twibbon tidak ditemukan.' }, 400);

          if (IS_ONLINE) {
            const publicUrl = await sbUpload(`gallery/${cid}`, imgFile);
            const { data } = await sbRest('twibbon_submissions', {
              method: 'POST',
              headers: { Prefer: 'return=representation' },
              body: { campaign_id: cid, supporter_name: name, supporter_class: kelas, image_path: publicUrl },
            });
            const item = Array.isArray(data) ? data[0] : data;
            const { total } = await getGalleryResolved(cid, 1, 0);
            return makeJsonResponse({ ok: true, item, total });
          }

          const dataUrl = await fileToDataURL(imgFile);
          const mediaKey = `gal_${cid}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          await idbPut(mediaKey, dataUrl);
          const all = loadJSON(LS_KEYS.gallery, []);
          const nextId = all.reduce((m, g) => Math.max(m, Number(g.id || 0)), 0) + 1;
          const record = {
            id: nextId, campaign_id: cid, supporter_name: name, supporter_class: kelas,
            image_path: 'idb://' + mediaKey, created_at: nowSqlDate(),
          };
          all.unshift(record);
          saveJSON(LS_KEYS.gallery, all);
          const total = all.filter((g) => Number(g.campaign_id) === cid).length;
          return makeJsonResponse({ ok: true, item: Object.assign({}, record, { image_path: dataUrl }), total });
        }

        case 'twibbon_delete_submission': {
          const id = Number(jsonBody?.id || 0);
          if (id <= 0) return makeJsonResponse({ ok: false, message: 'ID foto galeri tidak valid.' }, 422);
          if (IS_ONLINE) {
            const { data } = await sbRest(`twibbon_submissions?id=eq.${id}&select=campaign_id,image_path`);
            const row = Array.isArray(data) && data[0] ? data[0] : null;
            if (!row) return makeJsonResponse({ ok: false, message: 'Foto tidak ditemukan.' }, 404);
            await sbRest(`twibbon_submissions?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
            await sbDeleteStorageByUrl(row.image_path);
            const { total } = await getGalleryResolved(row.campaign_id, 1, 0);
            return makeJsonResponse({ ok: true, total });
          }
          const all = loadJSON(LS_KEYS.gallery, []);
          const target = all.find((g) => Number(g.id) === id);
          if (!target) return makeJsonResponse({ ok: false, message: 'Foto tidak ditemukan.' }, 404);
          if (typeof target.image_path === 'string' && target.image_path.startsWith('idb://')) {
            await idbDelete(target.image_path.slice(6));
          }
          const remaining = all.filter((g) => Number(g.id) !== id);
          saveJSON(LS_KEYS.gallery, remaining);
          const total = remaining.filter((g) => Number(g.campaign_id) === Number(target.campaign_id)).length;
          return makeJsonResponse({ ok: true, total });
        }

        default:
          return makeJsonResponse({ ok: false, message: 'Aksi tidak dikenali.' }, 404);
      }
    } catch (err) {
      return makeJsonResponse({ ok: false, message: err?.message || 'Terjadi kesalahan saat menyimpan data.' }, 500);
    }
  }

  window.fetch = function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    if (urlStr.startsWith('api.php') || urlStr.includes('/api.php?')) {
      return handleApiRequest(urlStr, init);
    }
    return nativeFetch(input, init);
  };

  window.StaticAPI = {
    isOnline: IS_ONLINE,
    getSettingsResolved,
    getPeserta,
    getCampaignsResolved,
    getGalleryResolved,
    updateStatusBadge() {
      const el = document.getElementById('storage-status-badge');
      if (!el) return;
      if (IS_ONLINE) {
        el.textContent = '● Online • Supabase';
        el.style.background = 'rgba(16,185,129,0.22)';
        el.style.color = '#a7f3d0';
        el.style.borderColor = 'rgba(16,185,129,0.45)';
      } else {
        el.textContent = '○ Mode Lokal (Belum konek Supabase)';
        el.style.background = 'rgba(245,158,11,0.2)';
        el.style.color = '#fde68a';
        el.style.borderColor = 'rgba(245,158,11,0.4)';
      }
    },
    getBaseUrl() {
      const u = new URL(window.location.href);
      const dir = u.pathname.substring(0, u.pathname.lastIndexOf('/'));
      return u.origin + dir;
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.StaticAPI.updateStatusBadge());
  } else {
    window.StaticAPI.updateStatusBadge();
  }
})();
