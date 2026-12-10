(() => {
  'use strict';

  const store = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
      catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; }
      catch (_) { return false; }
    }
  };

  function makeButton(text, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = text;
    return button;
  }

  function setupLinkInBioSave() {
    const form = document.querySelector('#v-link-in-bio .form');
    if (!form || form.querySelector('.link-save-row')) return;

    const saved = store.get('myself.linkInBio', null);
    if (saved) {
      [['b-name', 'name'], ['b-1', 'link1'], ['b-2', 'link2'], ['b-3', 'link3']].forEach(([id, key]) => {
        const input = document.getElementById(id);
        if (input && typeof saved[key] === 'string') {
          input.value = saved[key];
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    }

    const row = document.createElement('div');
    row.className = 'link-save-row';
    const save = makeButton('Save link in bio', 'btn save-btn');
    const status = document.createElement('span');
    status.className = 'note';
    status.setAttribute('role', 'status');

    save.addEventListener('click', () => {
      const value = {
        name: document.getElementById('b-name')?.value.trim() || '',
        link1: document.getElementById('b-1')?.value.trim() || '',
        link2: document.getElementById('b-2')?.value.trim() || '',
        link3: document.getElementById('b-3')?.value.trim() || ''
      };
      status.textContent = store.set('myself.linkInBio', value)
        ? 'Saved link in bio.'
        : 'Could not save link in bio.';
    });

    row.append(save, status);
    form.append(row);
  }

  function openMediaDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('myself-media', 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'id', autoIncrement: true });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveMediaFiles(files) {
    const db = await openMediaDb();
    const transaction = db.transaction('files', 'readwrite');
    const storeDb = transaction.objectStore('files');
    Array.from(files).forEach(file => storeDb.add({ name: file.name, type: file.type, blob: file, created: Date.now() }));
    await new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async function deleteMediaId(id) {
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction('files', 'readwrite');
      transaction.objectStore('files').delete(id);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async function renderSavedMedia() {
    const grid = document.getElementById('m-grid');
    if (!grid) return;

    const db = await openMediaDb();
    const transaction = db.transaction('files', 'readonly');
    const request = transaction.objectStore('files').getAll();
    request.onsuccess = () => {
      const empty = document.getElementById('m-empty');
      request.result.forEach(item => {
        const card = document.createElement('div');
        card.dataset.mediaId = item.id;
        const url = URL.createObjectURL(item.blob);
        const media = item.blob.type.startsWith('video/')
          ? document.createElement('video')
          : document.createElement('img');
        media.src = url;
        media.alt = item.name;
        if (media.tagName === 'VIDEO') { media.muted = true; media.preload = 'metadata'; }
        const remove = makeButton('×', 'delete-btn');
        remove.setAttribute('aria-label', `Delete ${item.name}`);
        remove.addEventListener('click', async () => {
          await deleteMediaId(item.id);
          URL.revokeObjectURL(url);
          card.remove();
          if (!grid.children.length) if (empty) empty.style.display = 'block';
        });
        card.append(media, remove);
        grid.append(card);
      });
      if (empty) empty.style.display = grid.children.length ? 'none' : 'block';
    };
  }

  function setupMediaDeleteAndSave() {
    const input = document.getElementById('m-file');
    const grid = document.getElementById('m-grid');
    if (!input || !grid || input.dataset.modularized) return;
    input.dataset.modularized = 'true';

    let saveRow = document.querySelector('.media-save-row');
    if (!saveRow) {
      saveRow = document.createElement('div');
      saveRow.className = 'media-save-row';
      const save = makeButton('Save media', 'btn save-btn');
      const status = document.createElement('span');
      status.className = 'note';
      status.setAttribute('role', 'status');
      save.dataset.saveStatus = 'true';
      saveRow.append(save, status);
      grid.after(saveRow);
    }

    const save = saveRow.querySelector('.save-btn');
    const status = saveRow.querySelector('.note');

    input.addEventListener('change', async () => {
      if (!input.files?.length) return;
      try {
        await saveMediaFiles(input.files);
        await renderSavedMedia();
        status.textContent = 'Media saved.';
      } catch (_) {
        status.textContent = 'Could not save media. Your browser blocked local storage.';
      }
    });

    save.addEventListener('click', () => {
      status.textContent = 'Media is saved locally on this device.';
    });

    renderSavedMedia().catch(() => {});

    const observer = new MutationObserver(() => {
      grid.querySelectorAll(':scope > div').forEach(card => {
        if (!card.classList.contains('saved-media-card') && !card.querySelector('.delete-btn')) {
          const remove = makeButton('×', 'delete-btn');
          remove.setAttribute('aria-label', 'Delete uploaded media');
          remove.addEventListener('click', () => {
            card.remove();
            const empty = document.getElementById('m-empty');
            if (empty) empty.style.display = grid.children.length ? 'none' : 'block';
          });
          card.append(remove);
        }
      });
    });
    observer.observe(grid, { childList: true });
  }

  function applyTheme() {
    const theme = localStorage.getItem('myself.theme') || 'gold';
    document.documentElement.dataset.theme = theme;
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    setupLinkInBioSave();
    setupMediaDeleteAndSave();
  });
})();
