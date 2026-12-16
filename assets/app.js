(() => {
  'use strict';

  const state = {
    settings: window.INITIAL_SETTINGS || {},
    peserta: window.INITIAL_PESERTA || [],
    selectedId: null,
    checkedIds: new Set(),
  };

  if (state.peserta.length > 0) {
    state.selectedId = state.peserta[0].id;
  }

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function applyCustomFontFace() {
    let styleTag = $('#dynamic-custom-font');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'dynamic-custom-font';
      document.head.appendChild(styleTag);
    }
    if (state.settings.custom_font_path) {
      styleTag.textContent = `
        @font-face {
          font-family: 'CustomUploadedFont';
          src: url('${state.settings.custom_font_path}?v=${Date.now()}');
          font-display: swap;
        }
      `;
    } else {
      styleTag.textContent = '';
    }
  }

  function getActivePeserta() {
    return (
      state.peserta.find((p) => p.id === state.selectedId) ||
      state.peserta[0] || {
        id: 'DEMO',
        no_peserta: '2026-SR-001',
        nama: 'NAMA PESERTA LOMBA',
        kelas: 'SMP Kelas 8A',
        lomba: 'Sepak Bola Mini, Bola Voli',
      }
    );
  }

  function renderQR(container, text) {
    if (!container) return;
    container.innerHTML = '';
    if (typeof QRCode !== 'undefined') {
      new QRCode(container, {
        text: text,
        width: 128,
        height: 128,
        colorDark: state.settings.primary_color || '#112447',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M,
      });
    } else {
      container.textContent = 'QR';
    }
  }

  function renderPreviewCard() {
    const s = state.settings;
    const p = getActivePeserta();
    const card = $('#preview-card');
    if (!card) return;

    // Theme & toggles
    card.className = `idcard-b3 theme-${s.theme || 'navy-coral'}`;
    if (!s.show_lanyard_hole) card.classList.add('hide-hole');
    if (!s.show_qr) card.classList.add('hide-qr');

    // CSS vars
    card.style.setProperty('--card-primary', s.primary_color || '#112447');
    card.style.setProperty('--card-accent-1', s.accent_color_1 || '#e91e63');
    card.style.setProperty('--card-accent-2', s.accent_color_2 || '#ff8a3d');
    const fontFamily =
      s.title_font === 'CustomUploadedFont' && s.custom_font_path
        ? "'CustomUploadedFont', 'Great Vibes', cursive"
        : `'${s.title_font || 'Great Vibes'}', cursive`;
    card.style.setProperty('--card-title-font', fontFamily);

    // Content
    $('#card-logo-img').src = s.logo_path || 'assets/logo-sekolah-rakyat.png';
    $('#card-school-name').textContent = s.school_name || '';
    $('#card-title-1').textContent = s.event_title_1 || 'Class';
    $('#card-title-2').textContent = s.event_title_2 || 'Meeting';
    $('#card-badge').textContent = s.badge_text || 'PESERTA LOMBA';
    $('#card-student-name').textContent = p.nama || '-';
    $('#card-no-peserta').textContent = p.no_peserta || '-';
    $('#card-kelas').textContent = p.kelas || '-';
    $('#card-lomba').textContent = p.lomba || '-';
    $('#card-tanggal').textContent = s.event_date || '-';
    $('#card-committee').textContent = s.committee_text || '';
    $('#card-footer').textContent = s.footer_text || '';

    const qrVal = `${s.qr_prefix || 'SRT68'}|${p.no_peserta}|${p.nama}|${p.kelas}`;
    renderQR($('#card-qr'), qrVal);

    $('#preview-active-label').textContent = `${p.nama} (${p.kelas})`;
  }

  function populateSettingsForm() {
    const s = state.settings;
    const map = {
      theme: '#set-theme',
      primary_color: '#set-primary',
      accent_color_1: '#set-accent1',
      accent_color_2: '#set-accent2',
      school_name: '#set-school',
      event_title_1: '#set-title1',
      event_title_2: '#set-title2',
      badge_text: '#set-badge',
      event_date: '#set-date',
      event_location: '#set-location',
      committee_text: '#set-committee',
      footer_text: '#set-footer',
      title_font: '#set-font',
      paper_size: '#set-paper',
      qr_prefix: '#set-qr-prefix',
    };
    Object.entries(map).forEach(([k, sel]) => {
      const el = $(sel);
      if (el && s[k] !== undefined) el.value = s[k];
    });
    if ($('#set-show-qr')) $('#set-show-qr').checked = !!s.show_qr;
    if ($('#set-show-hole')) $('#set-show-hole').checked = !!s.show_lanyard_hole;
    if ($('#set-show-crop')) $('#set-show-crop').checked = !!s.show_crop_marks;

    const customFontInfo = $('#custom-font-status');
    if (customFontInfo) {
      customFontInfo.textContent = s.custom_font_path
        ? `Font terunggah: ${s.custom_font_name} (${s.custom_font_path})`
        : 'Belum ada font kustom. Anda bisa unggah SilverGarden.ttf di sini.';
    }
  }

  function readSettingsFromForm() {
    state.settings.theme = $('#set-theme').value;
    state.settings.primary_color = $('#set-primary').value;
    state.settings.accent_color_1 = $('#set-accent1').value;
    state.settings.accent_color_2 = $('#set-accent2').value;
    state.settings.school_name = $('#set-school').value;
    state.settings.event_title_1 = $('#set-title1').value;
    state.settings.event_title_2 = $('#set-title2').value;
    state.settings.badge_text = $('#set-badge').value;
    state.settings.event_date = $('#set-date').value;
    state.settings.event_location = $('#set-location').value;
    state.settings.committee_text = $('#set-committee').value;
    state.settings.footer_text = $('#set-footer').value;
    state.settings.title_font = $('#set-font').value;
    state.settings.paper_size = $('#set-paper').value;
    state.settings.qr_prefix = $('#set-qr-prefix').value;
    state.settings.show_qr = $('#set-show-qr').checked;
    state.settings.show_lanyard_hole = $('#set-show-hole').checked;
    state.settings.show_crop_marks = $('#set-show-crop').checked;
  }

  function populateKelasFilter() {
    const sel = $('#filter-kelas');
    if (!sel) return;
    const prev = sel.value;
    const classes = [...new Set(state.peserta.map((p) => p.kelas).filter(Boolean))];
    sel.innerHTML = '<option value="">Semua Kelas (' + state.peserta.length + ')</option>';
    classes.forEach((k) => {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = k;
      sel.appendChild(opt);
    });
    if (classes.includes(prev)) sel.value = prev;
  }

  function getFilteredPeserta() {
    const q = ($('#search-peserta')?.value || '').trim().toLowerCase();
    const k = $('#filter-kelas')?.value || '';
    return state.peserta.filter((p) => {
      const matchKelas = !k || p.kelas === k;
      const matchQ =
        !q ||
        (p.nama || '').toLowerCase().includes(q) ||
        (p.no_peserta || '').toLowerCase().includes(q) ||
        (p.lomba || '').toLowerCase().includes(q) ||
        (p.kelas || '').toLowerCase().includes(q);
      return matchKelas && matchQ;
    });
  }

  function renderTable() {
    const tbody = $('#peserta-tbody');
    if (!tbody) return;
    const rows = getFilteredPeserta();
    $('#count-peserta').textContent = `${rows.length} / ${state.peserta.length} siswa`;
    $('#checked-count').textContent = state.checkedIds.size;

    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#64748b;padding:24px;">Tidak ada data peserta yang cocok.</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map((p) => {
        const isSelected = p.id === state.selectedId;
        const isChecked = state.checkedIds.has(p.id);
        return `
          <tr class="${isSelected ? 'selected-row' : ''}" data-id="${escapeHtml(p.id)}">
            <td><input type="checkbox" class="row-check" data-id="${escapeHtml(p.id)}" ${isChecked ? 'checked' : ''}></td>
            <td><strong>${escapeHtml(p.no_peserta)}</strong></td>
            <td>
              <a href="#" class="preview-link" data-id="${escapeHtml(p.id)}" style="color:#0f172a;font-weight:700;text-decoration:none;">
                ${escapeHtml(p.nama)}
              </a>
            </td>
            <td><span class="badge-kelas">${escapeHtml(p.kelas)}</span></td>
            <td style="max-width:220px;font-size:12px;color:#475569;">${escapeHtml(p.lomba)}</td>
            <td style="white-space:nowrap;">
              <button class="btn btn-outline btn-sm btn-edit" data-id="${escapeHtml(p.id)}">Edit</button>
              <button class="btn btn-danger btn-sm btn-del" data-id="${escapeHtml(p.id)}">Hapus</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function apiPost(action, payload) {
    const res = await fetch(`api.php?action=${encodeURIComponent(action)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.message || 'Permintaan gagal.');
    }
    return data;
  }

  // Tabs
  $$('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.tab-btn').forEach((b) => b.classList.remove('active'));
      $$('.tab-pane').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      $('#' + btn.dataset.tab).classList.add('active');
    });
  });

  // Live setting changes
  $$('.live-setting').forEach((el) => {
    el.addEventListener('input', () => {
      readSettingsFromForm();
      renderPreviewCard();
    });
    el.addEventListener('change', () => {
      readSettingsFromForm();
      renderPreviewCard();
    });
  });

  // Preset theme color shortcut
  $('#set-theme')?.addEventListener('change', (e) => {
    if (e.target.value === 'ocean-blue') {
      $('#set-primary').value = '#0b4f8c';
      $('#set-accent1').value = '#0ea5e9';
      $('#set-accent2').value = '#38bdf8';
    } else {
      $('#set-primary').value = '#112447';
      $('#set-accent1').value = '#e91e63';
      $('#set-accent2').value = '#ff8a3d';
    }
    readSettingsFromForm();
    renderPreviewCard();
  });

  // Save settings button
  $('#btn-save-settings')?.addEventListener('click', async () => {
    readSettingsFromForm();
    try {
      const res = await apiPost('save_settings', state.settings);
      state.settings = res.settings;
      toast('Pengaturan desain berhasil disimpan ke server!');
    } catch (err) {
      toast('Error: ' + err.message);
    }
  });

  // Upload logo
  $('#input-upload-logo')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('logo', file);
    try {
      const res = await fetch('api.php?action=upload_logo', { method: 'POST', body: fd });
      const data = await res.json();
      if (!data.ok) throw new Error(data.message);
      state.settings = data.settings;
      renderPreviewCard();
      toast('Logo sekolah berhasil diperbarui!');
    } catch (err) {
      toast('Gagal unggah logo: ' + err.message);
    }
    e.target.value = '';
  });

  // Upload custom font (e.g. Silver Garden.ttf)
  $('#input-upload-font')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('font', file);
    try {
      const res = await fetch('api.php?action=upload_font', { method: 'POST', body: fd });
      const data = await res.json();
      if (!data.ok) throw new Error(data.message);
      state.settings = data.settings;
      applyCustomFontFace();
      populateSettingsForm();
      renderPreviewCard();
      toast('Font kustom berhasil diunggah dan diterapkan!');
    } catch (err) {
      toast('Gagal unggah font: ' + err.message);
    }
    e.target.value = '';
  });

  // Table events
  $('#peserta-tbody')?.addEventListener('click', async (e) => {
    const target = e.target;
    const link = target.closest('.preview-link');
    if (link) {
      e.preventDefault();
      state.selectedId = link.dataset.id;
      renderPreviewCard();
      renderTable();
      return;
    }

    const editBtn = target.closest('.btn-edit');
    if (editBtn) {
      const p = state.peserta.find((x) => x.id === editBtn.dataset.id);
      if (p) openPesertaModal(p);
      return;
    }

    const delBtn = target.closest('.btn-del');
    if (delBtn) {
      const p = state.peserta.find((x) => x.id === delBtn.dataset.id);
      if (!p || !confirm(`Hapus peserta "${p.nama}"?`)) return;
      try {
        const res = await apiPost('delete_peserta', { id: p.id });
        state.peserta = res.peserta;
        state.checkedIds.delete(p.id);
        if (state.selectedId === p.id) {
          state.selectedId = state.peserta[0]?.id || null;
        }
        populateKelasFilter();
        renderTable();
        renderPreviewCard();
        toast('Peserta dihapus.');
      } catch (err) {
        toast('Error: ' + err.message);
      }
      return;
    }
  });

  $('#peserta-tbody')?.addEventListener('change', (e) => {
    if (e.target.classList.contains('row-check')) {
      const id = e.target.dataset.id;
      if (e.target.checked) state.checkedIds.add(id);
      else state.checkedIds.delete(id);
      $('#checked-count').textContent = state.checkedIds.size;
    }
  });

  $('#check-all')?.addEventListener('change', (e) => {
    const visible = getFilteredPeserta();
    visible.forEach((p) => {
      if (e.target.checked) state.checkedIds.add(p.id);
      else state.checkedIds.delete(p.id);
    });
    renderTable();
  });

  $('#search-peserta')?.addEventListener('input', renderTable);
  $('#filter-kelas')?.addEventListener('change', renderTable);

  // Modal Tambah/Edit Peserta
  function openPesertaModal(peserta = null) {
    $('#modal-peserta-title').textContent = peserta ? 'Edit Data Peserta' : 'Tambah Peserta Baru';
    $('#form-p-id').value = peserta?.id || '';
    $('#form-p-no').value = peserta?.no_peserta || '';
    $('#form-p-nama').value = peserta?.nama || '';
    $('#form-p-kelas').value = peserta?.kelas || '';
    $('#form-p-lomba').value = peserta?.lomba || '';
    $('#modal-peserta').classList.add('open');
  }

  $('#btn-add-peserta')?.addEventListener('click', () => openPesertaModal(null));
  $('#btn-close-modal')?.addEventListener('click', () => $('#modal-peserta').classList.remove('open'));
  $('#modal-peserta')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-peserta') $('#modal-peserta').classList.remove('open');
  });

  $('#form-peserta')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      id: $('#form-p-id').value.trim(),
      no_peserta: $('#form-p-no').value.trim(),
      nama: $('#form-p-nama').value.trim(),
      kelas: $('#form-p-kelas').value.trim(),
      lomba: $('#form-p-lomba').value.trim(),
    };
    try {
      const res = await apiPost('save_peserta', payload);
      state.peserta = res.peserta;
      if (!payload.id && state.peserta.length > 0) {
        state.selectedId = state.peserta[state.peserta.length - 1].id;
      }
      populateKelasFilter();
      renderTable();
      renderPreviewCard();
      $('#modal-peserta').classList.remove('open');
      toast('Data peserta disimpan!');
    } catch (err) {
      toast('Error: ' + err.message);
    }
  });

  // Import Excel (.xlsx) or CSV via SheetJS
  $('#input-import-excel')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (typeof XLSX === 'undefined') {
      toast('Library Excel (SheetJS) belum termuat. Cek koneksi internet.');
      return;
    }
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      const mapped = rawRows
        .map((r) => ({
          no_peserta: r['No Peserta'] || r['no_peserta'] || '',
          nama: r['Nama Lengkap Siswa'] || r['Nama'] || r['nama'] || '',
          kelas: r['Nama Kelas'] || r['Kelas'] || r['kelas'] || '-',
          lomba: r['Lomba'] || r['Cabang Lomba'] || r['lomba'] || 'Peserta Class Meeting',
        }))
        .filter((x) => String(x.nama).trim() !== '');

      if (mapped.length === 0) {
        toast('Tidak menemukan kolom Nama / Nama Lengkap Siswa di file tersebut.');
        return;
      }
      const replace = confirm(
        `Ditemukan ${mapped.length} siswa.\nKlik OK untuk MENGGANTI seluruh daftar lama, atau Cancel untuk MENAMBAHKAN ke daftar saat ini.`
      );
      const res = await apiPost('bulk_import', { rows: mapped, mode: replace ? 'replace' : 'append' });
      state.peserta = res.peserta;
      state.checkedIds.clear();
      populateKelasFilter();
      renderTable();
      renderPreviewCard();
      toast(`Berhasil mengimpor ${mapped.length} peserta!`);
    } catch (err) {
      toast('Gagal impor: ' + err.message);
    }
    e.target.value = '';
  });

  // Download single PNG
  $('#btn-download-png')?.addEventListener('click', async () => {
    if (typeof html2canvas === 'undefined') {
      toast('Library html2canvas belum termuat.');
      return;
    }
    const card = $('#preview-card');
    const p = getActivePeserta();
    toast('Menyiapkan gambar PNG resolusi tinggi...');
    try {
      const canvas = await html2canvas(card, { scale: 3, useCORS: true, backgroundColor: null });
      const link = document.createElement('a');
      link.download = `IDCard-${(p.no_peserta || 'peserta').replace(/[^a-zA-Z0-9_-]/g, '')}-${(p.nama || '').replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      toast('Gagal mengunduh PNG: ' + err.message);
    }
  });

  // Print helpers (auto-save settings first so print.php matches preview)
  async function openPrintPage(params) {
    readSettingsFromForm();
    try {
      await apiPost('save_settings', state.settings);
    } catch (_) {}
    const qs = new URLSearchParams(params);
    window.open('print.html?' + qs.toString(), '_blank');
  }

  $('#btn-print-single')?.addEventListener('click', () => {
    const p = getActivePeserta();
    openPrintPage({ ids: p.id });
  });

  $('#btn-print-checked')?.addEventListener('click', () => {
    if (state.checkedIds.size === 0) {
      toast('Centang minimal 1 peserta di tabel terlebih dahulu.');
      return;
    }
    openPrintPage({ ids: [...state.checkedIds].join(',') });
  });

  $('#btn-print-filtered')?.addEventListener('click', () => {
    const kelas = $('#filter-kelas')?.value || '';
    if (kelas) openPrintPage({ kelas });
    else openPrintPage({ all: '1' });
  });

  // Init
  applyCustomFontFace();
  populateSettingsForm();
  populateKelasFilter();
  renderTable();
  renderPreviewCard();
})();
