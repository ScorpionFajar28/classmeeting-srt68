(() => {
  'use strict';

  const FALLBACK_FRAME = 'assets/twibbon-classmeeting-default.png';
  const validShapes = ['boxed-circle', 'circle', 'square'];

  function initTwibbonStudio() {
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => Array.from(document.querySelectorAll(s));

    const canvas = $('#twb-canvas');
    const stage = $('#twb-stage');
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d');
    const hint = $('#twb-stage-hint');

    const EXPORT_SIZE = 1080;
    canvas.width = EXPORT_SIZE;
    canvas.height = EXPORT_SIZE;

    const defaultCampaign = (Array.isArray(window.DEFAULT_CAMPAIGNS) && window.DEFAULT_CAMPAIGNS[0]) || {
      id: 1,
      slug: 'class-meeting-srt68-2026',
      title: 'Class Meeting 2026 — Sekolah Rakyat Terintegrasi 68 Luwu Utara',
      description: 'Pasang foto terbaikmu untuk memeriahkan kegiatan Class Meeting Sekolah Rakyat Terintegrasi 68 Luwu Utara (14–16 Desember 2026). Gratis, HD, dan tanpa watermark!',
      caption_template: 'Saya siap menyukseskan Class Meeting 2026 Sekolah Rakyat Terintegrasi 68 Luwu Utara! #ClassMeeting2026 #SRT68LuwuUtara',
      frame_path: FALLBACK_FRAME,
      frame_shape: 'boxed-circle',
      downloads_count: 0,
      is_active: 1,
    };

    const state = {
      campaigns: [defaultCampaign],
      cfg: defaultCampaign,
      frameImg: null,
      userImg: null,
      shape: validShapes.includes(defaultCampaign.frame_shape) ? defaultCampaign.frame_shape : 'boxed-circle',
      x: EXPORT_SIZE / 2,
      y: Math.round(EXPORT_SIZE * 0.461),
      scale: 1,
      baseScale: 1,
      rotation: 0,
      flipX: false,
      filter: 'none',
      dragging: false,
      lastX: 0,
      lastY: 0,
      pinchDist: 0,
      pinchStartScale: 1,
      gallerySubmittedForCurrentEdit: false,
    };

    const galleryState = {
      items: [],
      total: 0,
      activeItem: null,
    };

    function toast(msg) {
      const el = $('#toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => el.classList.remove('show'), 3200);
    }

    function escHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function getPhotoCenter(W, H) {
      if (state.shape === 'boxed-circle') {
        return { cx: W * 0.495, cy: H * 0.462, r: Math.min(W, H) * 0.34 };
      }
      return { cx: W / 2, cy: H / 2, r: Math.min(W, H) * 0.484 };
    }

    function syncShapeButtons() {
      $$('.twb-shape-chip').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.shape === state.shape);
      });
    }

    function enablePhotoControls(enabled) {
      ['#btn-download-twb', '#btn-zoom-in', '#btn-zoom-out', '#btn-direct-ig', '#btn-direct-fb'].forEach((sel) => {
        const el = $(sel);
        if (el) el.disabled = !enabled;
      });
    }

    function getCssFilter(name) {
      switch (name) {
        case 'bright': return 'brightness(1.12) contrast(1.05)';
        case 'warm': return 'sepia(0.18) saturate(1.18) brightness(1.04)';
        case 'bw': return 'grayscale(1) contrast(1.1)';
        default: return 'none';
      }
    }

    function draw() {
      const W = canvas.width;
      const H = canvas.height;
      const c = getPhotoCenter(W, H);
      ctx.clearRect(0, 0, W, H);

      // 1. Foto pengguna / placeholder di belakang bingkai
      ctx.save();
      if (state.shape === 'boxed-circle' || state.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(c.cx, c.cy, c.r, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      }

      if (state.userImg) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        ctx.translate(state.x, state.y);
        ctx.rotate((state.rotation * Math.PI) / 180);
        const finalScale = state.baseScale * state.scale;
        ctx.scale(state.flipX ? -finalScale : finalScale, finalScale);
        ctx.filter = getCssFilter(state.filter);
        ctx.drawImage(
          state.userImg,
          -state.userImg.naturalWidth / 2,
          -state.userImg.naturalHeight / 2
        );
      } else {
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#475569';
        ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Klik di sini untuk', c.cx, c.cy - 12);
        ctx.fillText('Upload Foto Anda', c.cx, c.cy + 26);
      }
      ctx.restore();

      // 2. Bingkai Twibbon PNG transparan di atas foto
      if (state.frameImg) {
        ctx.save();
        if (state.shape === 'circle') {
          const rOuter = Math.min(W, H) * 0.492;
          ctx.beginPath();
          ctx.arc(W / 2, H / 2, rOuter, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
        }
        ctx.drawImage(state.frameImg, 0, 0, W, H);
        ctx.restore();
      }
    }

    function loadFrame(srcUrl, triedFallback = false) {
      const targetSrc = srcUrl || FALLBACK_FRAME;
      const img = new Image();
      if (/^https?:\/\//i.test(targetSrc)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        state.frameImg = img;
        const target = Math.min(Math.max(img.naturalWidth || 1080, 1080), 1600);
        canvas.width = target;
        canvas.height = Math.round(target * ((img.naturalHeight || target) / (img.naturalWidth || target)));
        if (state.userImg) {
          fitPhotoToTarget();
        } else {
          const c = getPhotoCenter(canvas.width, canvas.height);
          state.x = c.cx;
          state.y = c.cy;
        }
        draw();
      };
      img.onerror = () => {
        if (!triedFallback && targetSrc !== FALLBACK_FRAME) {
          loadFrame(FALLBACK_FRAME, true);
        } else {
          toast('Gagal memuat file bingkai Twibbon (' + targetSrc + ').');
          draw();
        }
      };
      img.src = targetSrc;
    }

    function syncSliders() {
      const zoomEl = $('#twb-zoom');
      const zoomValEl = $('#twb-zoom-val');
      const rotEl = $('#twb-rotate');
      const rotValEl = $('#twb-rotate-val');
      if (zoomEl) zoomEl.value = state.scale.toFixed(2);
      if (zoomValEl) zoomValEl.textContent = Math.round(state.scale * 100) + '%';
      if (rotEl) rotEl.value = state.rotation;
      if (rotValEl) rotValEl.textContent = state.rotation + '°';
    }

    function fitPhotoToTarget() {
      if (!state.userImg) return;
      const c = getPhotoCenter(canvas.width, canvas.height);
      const targetDiameter = state.shape === 'boxed-circle' ? c.r * 2.04 : canvas.width;
      const scaleX = targetDiameter / state.userImg.naturalWidth;
      const scaleY = targetDiameter / state.userImg.naturalHeight;
      state.baseScale = Math.max(scaleX, scaleY);
      state.scale = 1;
      state.rotation = 0;
      state.flipX = false;
      state.x = c.cx;
      state.y = c.cy;
      syncSliders();
    }

    function setZoom(newScale) {
      state.scale = Math.min(3, Math.max(0.3, Math.round(newScale * 100) / 100));
      syncSliders();
      draw();
    }

    function handlePhotoFile(file) {
      if (!file || !file.type.startsWith('image/')) {
        toast('Pilih file gambar (JPG, PNG, WEBP).');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          state.userImg = img;
          state.gallerySubmittedForCurrentEdit = false;
          fitPhotoToTarget();
          if (hint) hint.textContent = 'Geser foto atau gunakan Zoom (+) / (−) untuk menyesuaikan';
          enablePhotoControls(true);
          draw();
          toast('Foto berhasil dimuat! Silakan atur posisi & zoom.');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }

    // ==================== KAMPANYE & NAVIGASI BINGKAI ====================
    function renderCampaignNav() {
      const navWrap = $('#twb-campaign-nav');
      const pillsWrap = $('#twb-campaign-pills');
      const otherSection = $('#twb-other-section');
      const otherGrid = $('#twb-other-grid');

      if (!navWrap || !pillsWrap) return;

      if (state.campaigns.length <= 1) {
        navWrap.style.display = 'none';
        if (otherSection) otherSection.style.display = 'none';
        return;
      }

      navWrap.style.display = 'flex';
      pillsWrap.innerHTML = state.campaigns
        .map((c) => {
          const isActive = Number(c.id) === Number(state.cfg.id);
          return `<button type="button" class="twb-campaign-pill ${isActive ? 'active' : ''}" data-cid="${c.id}">${escHtml(c.title)}</button>`;
        })
        .join('');

      if (otherSection && otherGrid) {
        otherSection.style.display = 'block';
        otherGrid.innerHTML = state.campaigns
          .map((c) => `
            <a href="?c=${encodeURIComponent(c.slug)}" class="twb-campaign-card" data-cid="${c.id}">
              <div class="twb-campaign-thumb">
                <img src="${escHtml(c.frame_path || FALLBACK_FRAME)}" alt="${escHtml(c.title)}" loading="lazy">
              </div>
              <div class="twb-campaign-meta">
                <h4>${escHtml(c.title)}</h4>
                <small>${Number(c.downloads_count || 0)} unduhan</small>
              </div>
            </a>
          `)
          .join('');
      }
    }

    async function applyCampaign(campaign, updateUrl = false) {
      if (!campaign) return;
      state.cfg = campaign;
      window.TWIBBON_CAMPAIGN = campaign;
      state.shape = validShapes.includes(campaign.frame_shape) ? campaign.frame_shape : 'boxed-circle';
      state.gallerySubmittedForCurrentEdit = false;

      if ($('#twb-title')) $('#twb-title').textContent = campaign.title || 'Twibbon Class Meeting';
      if ($('#twb-desc')) $('#twb-desc').textContent = campaign.description || '';
      if ($('#twb-downloads-count')) $('#twb-downloads-count').textContent = Number(campaign.downloads_count || 0);
      if ($('#twb-caption-text')) $('#twb-caption-text').value = campaign.caption_template || '';

      const base = window.StaticAPI ? window.StaticAPI.getBaseUrl() : window.location.origin;
      window.TWIBBON_SHARE_URL = `${base}/index.html?c=${encodeURIComponent(campaign.slug || '')}`;

      if (updateUrl && campaign.slug) {
        const u = new URL(window.location.href);
        u.searchParams.set('c', campaign.slug);
        window.history.replaceState({}, '', u.toString());
      }

      syncShapeButtons();
      syncHashtagChips();
      renderCampaignNav();
      loadFrame(campaign.frame_path || FALLBACK_FRAME);
      await loadGallery(true);
    }

    function stepCampaign(delta) {
      if (state.campaigns.length <= 1) return;
      const idx = state.campaigns.findIndex((c) => Number(c.id) === Number(state.cfg.id));
      const nextIdx = (idx + delta + state.campaigns.length) % state.campaigns.length;
      applyCampaign(state.campaigns[nextIdx], true);
    }

    $('#twb-campaign-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.twb-campaign-pill');
      if (!btn) return;
      const found = state.campaigns.find((c) => Number(c.id) === Number(btn.dataset.cid));
      if (found) applyCampaign(found, true);
    });

    $('#twb-other-grid')?.addEventListener('click', (e) => {
      const card = e.target.closest('.twb-campaign-card');
      if (!card) return;
      e.preventDefault();
      const found = state.campaigns.find((c) => Number(c.id) === Number(card.dataset.cid));
      if (found) {
        applyCampaign(found, true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    $('#btn-prev-campaign')?.addEventListener('click', () => stepCampaign(-1));
    $('#btn-next-campaign')?.addEventListener('click', () => stepCampaign(1));

    // ==================== UNGGAH FOTO & INTERAKSI KANVAS ====================
    $('#btn-upload-photo')?.addEventListener('click', () => {
      $('#twb-photo-input')?.click();
    });

    $('#twb-photo-input')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) handlePhotoFile(f);
      e.target.value = '';
    });

    // Klik kanvas saat belum ada foto -> langsung buka pemilih file
    stage.addEventListener('click', () => {
      if (!state.userImg) {
        $('#twb-photo-input')?.click();
      }
    });

    stage.addEventListener('dragover', (e) => {
      e.preventDefault();
      stage.classList.add('twb-drop-active');
    });
    stage.addEventListener('dragleave', () => stage.classList.remove('twb-drop-active'));
    stage.addEventListener('drop', (e) => {
      e.preventDefault();
      stage.classList.remove('twb-drop-active');
      const f = e.dataTransfer?.files?.[0];
      if (f) handlePhotoFile(f);
    });

    function canvasRatio() {
      const rect = canvas.getBoundingClientRect();
      return canvas.width / (rect.width || 1);
    }

    stage.addEventListener('mousedown', (e) => {
      if (!state.userImg) return;
      state.dragging = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!state.dragging) return;
      const ratio = canvasRatio();
      state.x += (e.clientX - state.lastX) * ratio;
      state.y += (e.clientY - state.lastY) * ratio;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      draw();
    });

    window.addEventListener('mouseup', () => {
      state.dragging = false;
    });

    stage.addEventListener('wheel', (e) => {
      if (!state.userImg) return;
      e.preventDefault();
      setZoom(state.scale + (e.deltaY < 0 ? 0.08 : -0.08));
    }, { passive: false });

    stage.addEventListener('touchstart', (e) => {
      if (!state.userImg) return;
      if (e.touches.length === 1) {
        state.dragging = true;
        state.lastX = e.touches[0].clientX;
        state.lastY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        state.dragging = false;
        state.pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        state.pinchStartScale = state.scale;
      }
    }, { passive: true });

    stage.addEventListener('touchmove', (e) => {
      if (!state.userImg) return;
      e.preventDefault();
      if (e.touches.length === 1 && state.dragging) {
        const ratio = canvasRatio();
        state.x += (e.touches[0].clientX - state.lastX) * ratio;
        state.y += (e.touches[0].clientY - state.lastY) * ratio;
        state.lastX = e.touches[0].clientX;
        state.lastY = e.touches[0].clientY;
        draw();
      } else if (e.touches.length === 2 && state.pinchDist > 0) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        setZoom(state.pinchStartScale * (dist / state.pinchDist));
      }
    }, { passive: false });

    stage.addEventListener('touchend', () => {
      state.dragging = false;
      state.pinchDist = 0;
    });

    function bindRepeatZoom(btn, step) {
      if (!btn) return;
      let timer = null;
      const trigger = () => {
        if (!state.userImg) return;
        setZoom(state.scale + step);
      };
      const stop = () => {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      };
      btn.addEventListener('click', trigger);
      btn.addEventListener('mousedown', () => {
        stop();
        timer = setInterval(trigger, 120);
      });
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        trigger();
        stop();
        timer = setInterval(trigger, 120);
      }, { passive: false });
      window.addEventListener('mouseup', stop);
      btn.addEventListener('mouseleave', stop);
      btn.addEventListener('touchend', stop);
      btn.addEventListener('touchcancel', stop);
    }

    bindRepeatZoom($('#btn-zoom-in'), 0.1);
    bindRepeatZoom($('#btn-zoom-out'), -0.1);

    $('#twb-zoom')?.addEventListener('input', (e) => {
      setZoom(parseFloat(e.target.value) || 1);
    });

    $('#twb-rotate')?.addEventListener('input', (e) => {
      state.rotation = parseInt(e.target.value, 10) || 0;
      const rotValEl = $('#twb-rotate-val');
      if (rotValEl) rotValEl.textContent = state.rotation + '°';
      draw();
    });

    $('#btn-flip-x')?.addEventListener('click', () => {
      if (!state.userImg) return;
      state.flipX = !state.flipX;
      draw();
    });

    $('#btn-reset-photo')?.addEventListener('click', () => {
      if (!state.userImg) return;
      state.filter = 'none';
      $$('.twb-filter-chip:not(.twb-shape-chip)').forEach((c) =>
        c.classList.toggle('active', c.dataset.filter === 'none')
      );
      fitPhotoToTarget();
      draw();
    });

    $$('.twb-filter-chip:not(.twb-shape-chip)').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.filter = chip.dataset.filter || 'none';
        $$('.twb-filter-chip:not(.twb-shape-chip)').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        draw();
      });
    });

    $$('.twb-shape-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.shape = validShapes.includes(chip.dataset.shape) ? chip.dataset.shape : 'boxed-circle';
        syncShapeButtons();
        if (state.userImg) fitPhotoToTarget();
        draw();
      });
    });

    // ==================== HASHTAG & CAPTION ====================
    function syncHashtagChips() {
      const val = $('#twb-caption-text')?.value || '';
      $$('.twb-hashtag-chip').forEach((chip) => {
        const tag = chip.dataset.tag || '';
        chip.classList.toggle('selected', tag !== '' && val.toLowerCase().includes(tag.toLowerCase()));
      });
    }

    function toggleHashtag(tag) {
      const box = $('#twb-caption-text');
      if (!box || !tag) return;
      const cleanTag = tag.startsWith('#') ? tag : '#' + tag;
      const regex = new RegExp(`(^|\\s)${cleanTag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\s|$)`, 'i');
      if (regex.test(box.value)) {
        box.value = box.value.replace(regex, '').replace(/[ \t]{2,}/g, ' ').trim();
      } else {
        const sep = box.value.trim().endsWith('\n') || box.value.trim() === '' ? '' : ' ';
        box.value = box.value.trimEnd() + sep + cleanTag;
      }
      syncHashtagChips();
    }

    $('#twb-hashtag-list')?.addEventListener('click', (e) => {
      const chip = e.target.closest('.twb-hashtag-chip');
      if (chip) toggleHashtag(chip.dataset.tag);
    });

    $('#btn-add-hashtag')?.addEventListener('click', () => {
      const inp = $('#twb-custom-hashtag');
      if (!inp) return;
      const raw = inp.value.trim().replace(/^#+/, '').replace(/\s+/g, '');
      if (!raw) return;
      const tag = '#' + raw;
      toggleHashtag(tag);
      inp.value = '';
      toast(`Hashtag ${tag} ditambahkan ke caption!`);
    });

    $('#twb-custom-hashtag')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('#btn-add-hashtag')?.click();
      }
    });

    $('#twb-caption-text')?.addEventListener('input', syncHashtagChips);

    // ==================== UNDUH & BAGIKAN ====================
    async function copyCaptionQuietly() {
      const text = ($('#twb-caption-text')?.value || '').trim();
      if (!text) return '';
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {
        const box = $('#twb-caption-text');
        if (box) {
          box.select();
          document.execCommand('copy');
        }
      }
      return text;
    }

    async function trackDownload() {
      try {
        const res = await fetch('api.php?action=twibbon_track_download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: state.cfg.id, campaign_id: state.cfg.id }),
        });
        const data = await res.json();
        if (data.ok && $('#twb-downloads-count')) {
          $('#twb-downloads-count').textContent = data.downloads_count;
        }
      } catch (_) {}
    }

    function triggerDownloadPng() {
      draw();
      const link = document.createElement('a');
      link.download = `Twibbon-${state.cfg.slug || 'srt68'}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    }

    function canvasToPngFile() {
      return new Promise((resolve, reject) => {
        draw();
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('Gagal membuat file PNG.'));
          resolve(new File([blob], `Twibbon-${state.cfg.slug || 'srt68'}.png`, { type: 'image/png' }));
        }, 'image/png', 1.0);
      });
    }

    $('#btn-download-twb')?.addEventListener('click', async () => {
      if (!state.userImg) {
        toast('Upload foto terlebih dahulu!');
        return;
      }
      try {
        triggerDownloadPng();
        toast('Twibbon HD (tanpa watermark) berhasil diunduh!');
        await Promise.all([trackDownload(), submitToGalleryIfEnabled()]);
      } catch (err) {
        toast('Gagal mengunduh gambar: ' + err.message);
      }
    });

    async function handleDirectSocialUpload(platform) {
      if (!state.userImg) {
        toast('Upload foto terlebih dahulu!');
        return;
      }
      const caption = await copyCaptionQuietly();
      const shareUrl = window.TWIBBON_SHARE_URL || window.location.href;
      const fullText = `${caption}\n\n${shareUrl}`.trim();

      try {
        const pngFile = await canvasToPngFile();

        if (navigator.canShare && navigator.canShare({ files: [pngFile] })) {
          toast(`Caption disalin! Pilih ${platform === 'instagram' ? 'Instagram' : 'Facebook'} di menu bagikan.`);
          await navigator.share({
            files: [pngFile],
            title: state.cfg.title || 'Twibbon Class Meeting',
            text: fullText,
          });
          await Promise.all([trackDownload(), submitToGalleryIfEnabled()]);
          return;
        }

        triggerDownloadPng();
        await Promise.all([trackDownload(), submitToGalleryIfEnabled()]);

        if (platform === 'instagram') {
          toast('Foto terunduh & Caption tersalin! Membuka Instagram...');
          window.open('https://www.instagram.com/', '_blank');
        } else {
          toast('Foto terunduh & Caption tersalin! Membuka Facebook...');
          const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(caption)}`;
          window.open(fbUrl, '_blank', 'width=680,height=600');
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        toast('Gagal membuka menu bagikan: ' + err.message);
      }
    }

    $('#btn-direct-ig')?.addEventListener('click', () => handleDirectSocialUpload('instagram'));
    $('#btn-direct-fb')?.addEventListener('click', () => handleDirectSocialUpload('facebook'));

    $('#btn-copy-caption')?.addEventListener('click', async () => {
      await copyCaptionQuietly();
      toast('Caption & Hashtag berhasil disalin!');
    });

    $('#btn-copy-link')?.addEventListener('click', async () => {
      const url = window.TWIBBON_SHARE_URL || window.location.href;
      try {
        await navigator.clipboard.writeText(url);
        toast('Link Twibbon disalin! Siap dibagikan.');
      } catch (_) {
        prompt('Salin link Twibbon berikut:', url);
      }
    });

    $('#btn-share-wa')?.addEventListener('click', () => {
      const caption = ($('#twb-caption-text')?.value || '').trim();
      const url = window.TWIBBON_SHARE_URL || window.location.href;
      const msg = `${caption}\n\nPasang Twibbon di sini:\n${url}`;
      window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
    });

    // ==================== GALERI PENDUKUNG ====================
    function formatRelativeTime(dateStr) {
      if (!dateStr) return 'Baru saja';
      const parsed = new Date(String(dateStr).replace(' ', 'T'));
      if (Number.isNaN(parsed.getTime())) return dateStr;
      const diffSec = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000));
      if (diffSec < 60) return 'Baru saja';
      if (diffSec < 3600) return Math.floor(diffSec / 60) + ' menit lalu';
      if (diffSec < 86400) return Math.floor(diffSec / 3600) + ' jam lalu';
      return Math.floor(diffSec / 86400) + ' hari lalu';
    }

    function renderGallery() {
      const grid = $('#twb-gallery-grid');
      const emptyEl = $('#twb-gallery-empty');
      const countEl = $('#twb-gallery-count');
      const moreBtn = $('#btn-load-more-gallery');
      if (!grid) return;

      if (countEl) countEl.textContent = `${galleryState.total} Foto`;

      if (galleryState.items.length === 0) {
        grid.innerHTML = '';
        if (emptyEl) emptyEl.style.display = 'block';
        if (moreBtn) moreBtn.style.display = 'none';
        return;
      }

      if (emptyEl) emptyEl.style.display = 'none';
      grid.innerHTML = galleryState.items
        .map((item) => {
          const subtitle = item.supporter_class
            ? `${item.supporter_class} • ${formatRelativeTime(item.created_at)}`
            : formatRelativeTime(item.created_at);
          return `
            <div class="twb-gallery-item" data-gal-id="${item.id}" title="${escHtml(item.supporter_name)}">
              <img src="${escHtml(item.image_path)}" alt="${escHtml(item.supporter_name)}" loading="lazy">
              <div class="twb-gallery-overlay">
                <strong>${escHtml(item.supporter_name)}</strong>
                <span>${escHtml(subtitle)}</span>
              </div>
            </div>
          `;
        })
        .join('');

      if (moreBtn) {
        moreBtn.style.display = galleryState.items.length < galleryState.total ? 'inline-flex' : 'none';
      }
    }

    async function loadGallery(reset = true) {
      try {
        const offset = reset ? 0 : galleryState.items.length;
        const res = await fetch(
          `api.php?action=twibbon_get_gallery&campaign_id=${encodeURIComponent(state.cfg.id)}&limit=24&offset=${offset}`
        );
        const data = await res.json();
        if (data.ok && Array.isArray(data.items)) {
          if (reset) {
            galleryState.items = data.items;
          } else {
            const existingIds = new Set(galleryState.items.map((x) => Number(x.id)));
            data.items.forEach((it) => {
              if (!existingIds.has(Number(it.id))) galleryState.items.push(it);
            });
          }
          galleryState.total = Number(data.total ?? galleryState.items.length);
          renderGallery();
        }
      } catch (_) {}
    }

    function makeGalleryThumbBlob() {
      return new Promise((resolve, reject) => {
        draw();
        const thumbSize = 600;
        const off = document.createElement('canvas');
        off.width = thumbSize;
        off.height = thumbSize;
        const octx = off.getContext('2d');
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, thumbSize, thumbSize);
        octx.drawImage(canvas, 0, 0, thumbSize, thumbSize);
        off.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Gagal membuat thumbnail galeri.'))),
          'image/jpeg',
          0.84
        );
      });
    }

    async function submitToGalleryIfEnabled() {
      const chk = $('#twb-save-to-gallery');
      if (!chk || !chk.checked || !state.userImg || state.gallerySubmittedForCurrentEdit) {
        return;
      }
      state.gallerySubmittedForCurrentEdit = true;
      try {
        const blob = await makeGalleryThumbBlob();
        const fd = new FormData();
        fd.append('campaign_id', String(state.cfg.id));
        fd.append('supporter_name', ($('#twb-supporter-name')?.value || '').trim() || 'Peserta Class Meeting');
        fd.append('supporter_class', ($('#twb-supporter-class')?.value || '').trim());
        fd.append('image', blob, `twibbon-${state.cfg.slug || 'srt68'}.jpg`);

        const res = await fetch('api.php?action=twibbon_submit_gallery', {
          method: 'POST',
          body: fd,
        });
        const data = await res.json();
        if (data.ok && data.item) {
          galleryState.items.unshift(data.item);
          galleryState.total = Number(data.total || galleryState.items.length);
          renderGallery();
        } else {
          state.gallerySubmittedForCurrentEdit = false;
        }
      } catch (_) {
        state.gallerySubmittedForCurrentEdit = false;
      }
    }

    $('#btn-load-more-gallery')?.addEventListener('click', async () => {
      const btn = $('#btn-load-more-gallery');
      btn.disabled = true;
      await loadGallery(false);
      btn.disabled = false;
    });

    function openGalleryModal(item) {
      galleryState.activeItem = item;
      $('#modal-gal-name').textContent = item.supporter_name || 'Pendukung Twibbon';
      $('#modal-gal-img').src = item.image_path;
      $('#modal-gal-class').textContent = item.supporter_class || 'Peserta Class Meeting';
      $('#modal-gal-time').textContent = formatRelativeTime(item.created_at);
      $('#modal-gal-download').href = item.image_path;
      $('#modal-gallery').classList.add('open');
    }

    $('#twb-gallery-grid')?.addEventListener('click', (e) => {
      const card = e.target.closest('.twb-gallery-item');
      if (!card) return;
      const item = galleryState.items.find((x) => String(x.id) === String(card.dataset.galId));
      if (item) openGalleryModal(item);
    });

    $('#btn-close-gal-modal')?.addEventListener('click', () => {
      $('#modal-gallery').classList.remove('open');
    });

    $('#modal-gallery')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-gallery') $('#modal-gallery').classList.remove('open');
    });

    $('#btn-delete-gal-item')?.addEventListener('click', async () => {
      const item = galleryState.activeItem;
      if (!item || !confirm(`Hapus foto "${item.supporter_name}" dari galeri?`)) return;
      try {
        const res = await fetch('api.php?action=twibbon_delete_submission', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id }),
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.message || 'Gagal menghapus.');
        galleryState.items = galleryState.items.filter((x) => Number(x.id) !== Number(item.id));
        galleryState.total = Number(data.total ?? galleryState.items.length);
        renderGallery();
        $('#modal-gallery').classList.remove('open');
        toast('Foto dihapus dari galeri.');
      } catch (err) {
        toast('Error: ' + err.message);
      }
    });

    // ==================== BOOTSTRAP AWAL ====================
    enablePhotoControls(false);
    // 1. Langsung tampilkan bingkai bawaan seketika (anti layar kosong)
    applyCampaign(defaultCampaign, false);

    // 2. Sinkronkan daftar kampanye terbaru dari Supabase / LocalStorage
    (async () => {
      try {
        if (window.StaticAPI && typeof window.StaticAPI.getCampaignsResolved === 'function') {
          const list = await window.StaticAPI.getCampaignsResolved(true);
          if (Array.isArray(list) && list.length > 0) {
            state.campaigns = list;
            const params = new URLSearchParams(window.location.search);
            const slug = params.get('c') || params.get('slug') || '';
            const selected = (slug && list.find((x) => x.slug === slug)) || list[0];
            await applyCampaign(selected, false);
          }
        }
      } catch (_) {}
    })();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTwibbonStudio);
  } else {
    initTwibbonStudio();
  }
})();
