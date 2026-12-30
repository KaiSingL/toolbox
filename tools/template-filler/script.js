(function () {
    'use strict';

    const C = window.TemplateFillerCore;
    if (!C) {
        throw new Error('Template Filler could not load its core module.');
    }

    // ==================== Constants ====================

    const DB_NAME = 'template-filler';
    const DB_VERSION = 1;
    const STORE_NAME = 'vault';
    const LIBRARY_RECORD_ID = 'library';
    const KEY_RECORD_ID = 'cryptoKey';
    const SAVE_DEBOUNCE_MS = 400;
    const PIN_W = 22;
    const PIN_H = 28;
    const PIN_GAP = 3;
    const COPY_RESET_MS = 1800;

    const ICONS = {
        plus: '<path d="M12 5v14M5 12h14"/>',
        x: '<path d="M18 6 6 18M6 6l12 12"/>',
        edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6M14 11v6"/>',
        copy: '<rect width="14" height="14" x="8" y="8" rx="1" ry="1"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
        upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
        chevron: '<path d="m6 9 6 6 6-6"/>',
        lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
        alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
        info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
        file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8M8 17h5"/>',
        folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
        arrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
        arrowDown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
        more: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
        grip: '<circle cx="9" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
        sparkle: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
        calendar: '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
        clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
        calendarClock: '<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4M8 2v4M3 10h5"/><path d="M17.5 17.5 16 16.3V14"/><circle cx="16" cy="16" r="6"/>',
        chevronLeft: '<path d="m15 18-6-6 6-6"/>',
        chevronRight: '<path d="m9 18 6-6-6-6"/>'
    };

    // ==================== DOM refs / state ====================

    const els = {};

    let db = null;
    let cryptoKey = null;
    let storageMode = 'memory'; // 'encrypted' | 'plain' | 'memory' | 'error'
    let storageBroken = false;
    let storageReady = false;

    let library = C.createEmptyLibrary();
    let viewMode = 'fill'; // 'fill' | 'edit'
    let railSearch = '';
    let fillValues = Object.create(null);
    let fillCollapsed = new Set();
    let editCollapsed = new Set();
    let activeFieldId = null;
    let mobilePane = 'form';
    let showPins = true;
    let editorTouched = false;
    let suppressBadgeClick = false;

    let activeModal = null;
    let modalReturnFocus = null;
    let pmState = null;
    let dialogState = null;
    let activeMenu = null;
    let tokenSuggest = null;
    let pickerState = null;
    let importState = null;
    let importLoadSeq = 0;
    let dragDropToken = null;
    let dragDropOffset = null;
    let dropCaretEl = null;

    let toastTimer = null;
    let copyResetTimer = null;
    let copyFeedbackActive = false;

    let saveTimer = null;
    let saveQueue = Promise.resolve();
    let saveDirty = false;
    let saveSeq = 0;
    let saveStatus = 'saved';

    let previewResizeObserver = null;
    let layoutPinsRaf = 0;

    // ==================== Generic helpers ====================

    function createEl(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined && text !== null) el.textContent = String(text);
        return el;
    }

    function svgMarkup(name, size) {
        const body = ICONS[name];
        if (!body) return '';
        const s = size || 16;
        return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
    }

    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function cssEscape(value) {
        if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(String(value));
        return String(value).replace(/[^A-Za-z0-9_-]/g, '\\$&');
    }

    function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function getCrypto() {
        return (typeof globalThis !== 'undefined' && globalThis.crypto) ? globalThis.crypto : null;
    }

    function bytesToUint8(value) {
        if (value instanceof Uint8Array) return value;
        if (value instanceof ArrayBuffer) return new Uint8Array(value);
        if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
        return new Uint8Array(value || []);
    }

    // ==================== Toast ====================

    function showToast(message, type) {
        if (!els.toast) return;
        if (toastTimer) clearTimeout(toastTimer);
        els.toast.textContent = message;
        els.toast.className = 'tf-toast' + (type === 'error' ? ' tf-toast--error' : type === 'success' ? ' tf-toast--success' : '');
        els.toast.hidden = false;
        toastTimer = setTimeout(function () {
            els.toast.hidden = true;
            toastTimer = null;
        }, type === 'error' ? 5200 : 3200);
    }

    // ==================== Modal core ====================

    function getFocusable(root) {
        if (!root) return [];
        const selector = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
        return Array.from(root.querySelectorAll(selector)).filter(function (el) {
            return el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== 'hidden';
        });
    }

    function openModal(modal, options) {
        const opts = options || {};
        closeTokenSuggestions();
        closePicker(false);
        if (activeModal && activeModal !== modal) {
            activeModal.hidden = true;
            activeModal._requestClose = null;
        } else {
            modalReturnFocus = (document.activeElement instanceof HTMLElement) ? document.activeElement : null;
        }
        activeModal = modal;
        modal._requestClose = typeof opts.onRequestClose === 'function' ? opts.onRequestClose : null;
        modal.hidden = false;
        document.body.classList.add('modal-open');

        const focusTarget = opts.initialFocus || getFocusable(modal)[0] || modal.querySelector('.tf-modal__panel');
        if (focusTarget && typeof focusTarget.focus === 'function') {
            focusTarget.focus({ preventScroll: true });
        }
    }

    function closeModal() {
        if (!activeModal) return;
        const modal = activeModal;
        activeModal = null;
        modal.hidden = true;
        modal._requestClose = null;
        if (!document.querySelector('.tf-modal:not([hidden])')) {
            document.body.classList.remove('modal-open');
        }
        const target = modalReturnFocus;
        modalReturnFocus = null;
        if (target && document.contains(target) && typeof target.focus === 'function') {
            target.focus({ preventScroll: true });
        }
    }

    function requestCloseModal() {
        if (!activeModal) return;
        const handler = activeModal._requestClose;
        if (typeof handler === 'function') handler();
        else closeModal();
    }

    // ==================== Storage (IndexedDB + AES-GCM) ====================

    function openDatabase() {
        return new Promise(function (resolve, reject) {
            if (!('indexedDB' in window) || !window.indexedDB) {
                reject(new Error('IndexedDB is unavailable'));
                return;
            }
            let request;
            try {
                request = window.indexedDB.open(DB_NAME, DB_VERSION);
            } catch (err) {
                reject(err);
                return;
            }
            request.onupgradeneeded = function () {
                const database = request.result;
                if (!database.objectStoreNames.contains(STORE_NAME)) {
                    database.createObjectStore(STORE_NAME, { keyPath: 'id' });
                }
            };
            request.onsuccess = function () { resolve(request.result); };
            request.onerror = function () { reject(request.error || new Error('Could not open browser storage')); };
            request.onblocked = function () { reject(new Error('Browser storage is blocked by another tab')); };
        });
    }

    function idbGet(database, key) {
        return new Promise(function (resolve, reject) {
            let tx;
            try { tx = database.transaction(STORE_NAME, 'readonly'); } catch (err) { reject(err); return; }
            const request = tx.objectStore(STORE_NAME).get(key);
            request.onsuccess = function () { resolve(request.result || null); };
            request.onerror = function () { reject(request.error || new Error('Storage read failed')); };
        });
    }

    function idbPut(database, record) {
        return new Promise(function (resolve, reject) {
            let tx;
            try { tx = database.transaction(STORE_NAME, 'readwrite'); } catch (err) { reject(err); return; }
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { reject(tx.error || new Error('Storage write failed')); };
            tx.onabort = function () { reject(tx.error || new Error('Storage write was aborted')); };
            tx.objectStore(STORE_NAME).put(record);
        });
    }

    function idbDelete(database, key) {
        return new Promise(function (resolve, reject) {
            let tx;
            try { tx = database.transaction(STORE_NAME, 'readwrite'); } catch (err) { reject(err); return; }
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { reject(tx.error || new Error('Storage delete failed')); };
            tx.onabort = function () { reject(tx.error || new Error('Storage delete was aborted')); };
            tx.objectStore(STORE_NAME).delete(key);
        });
    }

    function deleteDatabase() {
        return new Promise(function (resolve) {
            if (!('indexedDB' in window) || !window.indexedDB) { resolve(); return; }
            let request;
            try { request = window.indexedDB.deleteDatabase(DB_NAME); } catch (err) { resolve(); return; }
            request.onsuccess = function () { resolve(); };
            request.onerror = function () { resolve(); };
            request.onblocked = function () { resolve(); };
        });
    }

    async function encryptSnapshot(key, json) {
        const cryptoObj = getCrypto();
        const iv = cryptoObj.getRandomValues(new Uint8Array(12));
        const ciphertext = await cryptoObj.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(json));
        return { id: LIBRARY_RECORD_ID, encrypted: true, version: C.SCHEMA_VERSION, iv: iv, ciphertext: ciphertext, updatedAt: Date.now() };
    }

    async function decryptRecord(key, record) {
        const cryptoObj = getCrypto();
        const iv = bytesToUint8(record.iv);
        const plain = await cryptoObj.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, record.ciphertext);
        return new TextDecoder().decode(plain);
    }

    async function tryInitEncryptedVault(database) {
        const cryptoObj = getCrypto();
        if (!cryptoObj || !cryptoObj.subtle) return false;

        try {
            const key = await cryptoObj.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
            if (key.extractable) throw new Error('Generated key was extractable');

            const json = JSON.stringify(C.createEmptyLibrary());
            const record = await encryptSnapshot(key, json);
            await idbPut(database, { id: KEY_RECORD_ID, key: key });
            await idbPut(database, record);

            // Round-trip check: only claim encryption if this browser can persist and use the key.
            const keyBack = await idbGet(database, KEY_RECORD_ID);
            const dataBack = await idbGet(database, LIBRARY_RECORD_ID);
            if (!keyBack || !keyBack.key || !dataBack || !dataBack.ciphertext) throw new Error('Key round-trip failed');
            const decrypted = await decryptRecord(keyBack.key, dataBack);
            const parsed = JSON.parse(decrypted);
            if (!parsed || !Array.isArray(parsed.templates)) throw new Error('Data round-trip failed');

            cryptoKey = keyBack.key;
            return true;
        } catch (err) {
            console.warn('Template Filler: encrypted storage is unavailable, falling back to plain storage.', err);
            cryptoKey = null;
            try { await idbDelete(database, KEY_RECORD_ID); } catch (e1) { /* ignore cleanup failure */ }
            try { await idbDelete(database, LIBRARY_RECORD_ID); } catch (e2) { /* ignore cleanup failure */ }
            return false;
        }
    }

    async function initStorage() {
        try {
            db = await openDatabase();
        } catch (err) {
            console.warn('Template Filler: browser storage is unavailable.', err);
            return { ok: true, mode: 'memory', library: C.createEmptyLibrary() };
        }

        try {
            const keyRecord = await idbGet(db, KEY_RECORD_ID);
            const dataRecord = await idbGet(db, LIBRARY_RECORD_ID);

            if (!dataRecord) {
                const initialized = await tryInitEncryptedVault(db);
                if (initialized) {
                    return { ok: true, mode: 'encrypted', library: C.createEmptyLibrary() };
                }
                const empty = C.createEmptyLibrary();
                await idbPut(db, { id: LIBRARY_RECORD_ID, encrypted: false, version: C.SCHEMA_VERSION, json: JSON.stringify(empty), updatedAt: Date.now() });
                return { ok: true, mode: 'plain', library: empty };
            }

            if (dataRecord.encrypted === true) {
                const cryptoObj = getCrypto();
                if (!cryptoObj || !cryptoObj.subtle || !keyRecord || !keyRecord.key) {
                    throw new Error('Encrypted data exists but its key is missing');
                }
                let json;
                try {
                    json = await decryptRecord(keyRecord.key, dataRecord);
                } catch (err) {
                    throw new Error('Stored templates could not be decrypted');
                }
                let parsed;
                try { parsed = JSON.parse(json); } catch (err) { throw new Error('Stored templates are not valid JSON'); }
                cryptoKey = keyRecord.key;
                return { ok: true, mode: 'encrypted', library: C.sanitizeLibrary(parsed) };
            }

            if (typeof dataRecord.json !== 'string') throw new Error('Stored templates are missing');
            let parsed;
            try { parsed = JSON.parse(dataRecord.json); } catch (err) { throw new Error('Stored templates are not valid JSON'); }
            return { ok: true, mode: 'plain', library: C.sanitizeLibrary(parsed) };
        } catch (err) {
            console.error('Template Filler: could not load saved templates.', err);
            return { ok: false, mode: 'error', library: C.createEmptyLibrary(), error: err };
        }
    }

    function setSaveStatus(status) {
        saveStatus = status;
        const nodes = document.querySelectorAll('.tf-save-state');
        nodes.forEach(function (node) {
            node.classList.remove('tf-save-state--saving', 'tf-save-state--error', 'tf-save-state--unsaved');
            if (status === 'saving') {
                node.textContent = 'Saving\u2026';
                node.classList.add('tf-save-state--saving');
            } else if (status === 'saved') {
                node.textContent = 'Saved';
            } else if (status === 'unsaved') {
                node.textContent = 'Not saved';
                node.classList.add('tf-save-state--unsaved');
            } else if (status === 'error') {
                node.textContent = 'Save failed';
                node.classList.add('tf-save-state--error');
            } else {
                node.textContent = '';
            }
        });
    }

    function scheduleSave(options) {
        const opts = options || {};
        if (storageBroken) return;
        if (storageMode === 'memory') {
            setSaveStatus('unsaved');
            return;
        }
        saveDirty = true;
        setSaveStatus('saving');
        if (saveTimer) {
            clearTimeout(saveTimer);
            saveTimer = null;
        }
        if (opts.immediate) {
            flushSave();
            return;
        }
        saveTimer = setTimeout(function () {
            saveTimer = null;
            flushSave();
        }, SAVE_DEBOUNCE_MS);
    }

    function flushSave() {
        if (saveTimer) {
            clearTimeout(saveTimer);
            saveTimer = null;
        }
        if (!saveDirty || storageBroken || storageMode === 'memory') return saveQueue;

        saveDirty = false;
        const snapshot = JSON.stringify(library);
        const mode = storageMode;
        const seq = ++saveSeq;

        saveQueue = saveQueue.then(async function () {
            if (!db) throw new Error('No database connection');
            let record;
            if (mode === 'encrypted') {
                if (!cryptoKey) throw new Error('Missing encryption key');
                record = await encryptSnapshot(cryptoKey, snapshot);
            } else {
                record = { id: LIBRARY_RECORD_ID, encrypted: false, version: C.SCHEMA_VERSION, json: snapshot, updatedAt: Date.now() };
            }
            await idbPut(db, record);
            if (seq === saveSeq) setSaveStatus('saved');
        }).catch(function (err) {
            console.error('Template Filler: could not save changes.', err);
            saveDirty = true;
            if (seq === saveSeq) {
                setSaveStatus('error');
                showToast('Could not save changes to this browser. Your latest edits may be lost on reload.', 'error');
            }
        });

        return saveQueue;
    }

    // ==================== App state helpers ====================

    function getActiveTemplate() {
        for (let i = 0; i < library.templates.length; i++) {
            if (library.templates[i].id === library.activeTemplateId) return library.templates[i];
        }
        return null;
    }

    function getTemplateById(id) {
        for (let i = 0; i < library.templates.length; i++) {
            if (library.templates[i].id === id) return library.templates[i];
        }
        return null;
    }

    function getValues(templateId) {
        if (!fillValues[templateId]) fillValues[templateId] = Object.create(null);
        return fillValues[templateId];
    }

    function getSortedTemplates() {
        return library.templates.slice().sort(function (a, b) {
            return (b.updatedAt || 0) - (a.updatedAt || 0) || (b.createdAt || 0) - (a.createdAt || 0);
        });
    }

    function touchTemplate(template) {
        template.updatedAt = Date.now();
    }

    function getMobilePaneForTemplate(template) {
        const info = C.parseTemplate(template);
        return info.usedIds.size ? 'form' : 'preview';
    }

    function displayName(template) {
        return (template && template.name) ? template.name : 'Untitled template';
    }


    // ==================== Rail rendering ====================

    function buildRailItem(template) {
        const li = createEl('li', 'tf-rail-item' + (template.id === library.activeTemplateId ? ' is-active' : ''));
        li.dataset.templateId = template.id;

        const main = createEl('button', 'tf-rail-item__main');
        main.type = 'button';
        main.dataset.action = 'open-template';
        main.dataset.templateId = template.id;
        if (template.id === library.activeTemplateId) main.setAttribute('aria-current', 'page');

        const iconBox = createEl('span', 'tf-rail-item__icon');
        iconBox.innerHTML = svgMarkup('file', 15);

        const text = createEl('span', 'tf-rail-item__text');
        text.appendChild(createEl('span', 'tf-rail-item__name', displayName(template)));
        const count = template.placeholders.length;
        text.appendChild(createEl('span', 'tf-rail-item__meta', count ? count + ' placeholder' + (count === 1 ? '' : 's') : 'No placeholders'));

        main.append(iconBox, text);

        const more = createEl('button', 'tf-rail-item__more');
        more.type = 'button';
        more.dataset.action = 'template-menu';
        more.dataset.templateId = template.id;
        more.setAttribute('aria-label', 'Actions for ' + displayName(template));
        more.setAttribute('aria-haspopup', 'menu');
        more.setAttribute('aria-expanded', 'false');
        more.title = 'Template actions';
        more.innerHTML = svgMarkup('more', 18);

        li.append(main, more);
        return li;
    }

    function renderTemplateList() {
        if (!els.railList) return;
        const query = railSearch.trim().toLowerCase();
        const sorted = getSortedTemplates();
        const filtered = query ? sorted.filter(function (t) { return t.name.toLowerCase().indexOf(query) !== -1; }) : sorted;

        els.railList.replaceChildren();
        els.railNoResults.hidden = true;

        if (!library.templates.length) {
            const hint = createEl('li', 'tf-rail__hint', 'No templates yet. Create one, or import a backup.');
            els.railList.appendChild(hint);
            return;
        }

        if (!filtered.length) {
            els.railNoResults.textContent = 'No templates match \u201c' + railSearch.trim() + '\u201d.';
            els.railNoResults.hidden = false;
            return;
        }

        filtered.forEach(function (template) {
            els.railList.appendChild(buildRailItem(template));
        });
    }

    function updateRailItemName(template) {
        const items = els.railList.querySelectorAll('.tf-rail-item');
        items.forEach(function (li) {
            if (li.dataset.templateId !== template.id) return;
            const nameNode = li.querySelector('.tf-rail-item__name');
            if (nameNode) nameNode.textContent = displayName(template);
            const more = li.querySelector('.tf-rail-item__more');
            if (more) more.setAttribute('aria-label', 'Actions for ' + displayName(template));
        });
    }

    function updateStorageNote() {
        if (!els.storageNote) return;
        let cls = 'tf-storage-note';
        let icon = 'lock';
        let text = 'Opening local vault\u2026';
        let title = '';

        if (storageReady) {
            if (storageMode === 'encrypted') {
                icon = 'shield';
                text = 'Encrypted in this browser';
                title = 'Stored with AES-GCM using a key held by this browser profile. Click to learn what this protects.';
            } else if (storageMode === 'plain') {
                cls += ' tf-storage-note--plain';
                icon = 'alert';
                text = 'Stored unencrypted in this browser';
                title = 'This browser could not hold an encryption key here, so templates are saved as plain text locally. Click for details.';
            } else if (storageMode === 'memory') {
                cls += ' tf-storage-note--memory';
                icon = 'alert';
                text = 'Not saved \u2014 storage unavailable';
                title = 'Templates will be lost when this tab closes. Click for details.';
            } else {
                cls += ' tf-storage-note--error';
                icon = 'alert';
                text = 'Storage error \u2014 data not loaded';
                title = 'Stored templates could not be read. Click for details.';
            }
        }

        els.storageNote.className = cls;
        els.storageNote.title = title;
        els.storageNoteIcon.innerHTML = svgMarkup(icon, 14);
        els.storageNoteText.textContent = text;
    }

    function renderRail() {
        if (!els.railList) return;
        els.railSearch.value = railSearch;
        renderTemplateList();
        updateStorageNote();
        const ready = storageReady && !storageBroken;
        els.railNew.disabled = !ready;
        els.railImport.disabled = !ready;
        els.railExport.disabled = !ready || library.templates.length === 0;
    }

    function openRail() {
        if (!els.app) return;
        els.app.classList.add('rail-open');
        els.railScrim.hidden = false;
        els.railToggle.setAttribute('aria-expanded', 'true');
        window.setTimeout(function () {
            if (els.railClose && els.app.classList.contains('rail-open')) els.railClose.focus({ preventScroll: true });
        }, 30);
    }

    function closeRail() {
        if (!els.app) return;
        els.app.classList.remove('rail-open');
        els.railScrim.hidden = true;
        els.railToggle.setAttribute('aria-expanded', 'false');
    }

    // ==================== Template action menu ====================

    function makeMenuItem(label, iconName, action, options) {
        const opts = options || {};
        const btn = createEl('button', 'tf-menu__item' + (opts.danger ? ' tf-menu__item--danger' : ''));
        btn.type = 'button';
        btn.dataset.menuAction = action;
        btn.setAttribute('role', 'menuitem');
        btn.innerHTML = svgMarkup(iconName, 15);
        btn.appendChild(createEl('span', null, label));
        return btn;
    }

    function openTemplateMenu(trigger, templateId) {
        if (activeMenu && activeMenu.trigger === trigger) {
            closeMenu(true);
            return;
        }
        closeMenu(false);
        const template = getTemplateById(templateId);
        if (!template) return;

        const menu = els.templateMenu;
        menu.replaceChildren();
        menu.append(
            makeMenuItem('Rename', 'edit', 'rename'),
            makeMenuItem('Duplicate', 'copy', 'duplicate'),
            makeMenuItem('Export', 'download', 'export')
        );
        const sep = createEl('div', 'tf-menu__sep');
        sep.setAttribute('role', 'separator');
        menu.append(sep, makeMenuItem('Delete', 'trash', 'delete', { danger: true }));

        menu.hidden = false;
        menu.style.visibility = 'hidden';
        menu.style.left = '0px';
        menu.style.top = '0px';
        const rect = trigger.getBoundingClientRect();
        const menuRect = menu.getBoundingClientRect();
        let left = rect.right - menuRect.width;
        left = Math.min(Math.max(8, left), window.innerWidth - menuRect.width - 8);
        let top = rect.bottom + 4;
        if (top + menuRect.height > window.innerHeight - 8) {
            top = Math.max(8, rect.top - menuRect.height - 4);
        }
        menu.style.left = Math.round(left) + 'px';
        menu.style.top = Math.round(top) + 'px';
        menu.style.visibility = 'visible';

        trigger.setAttribute('aria-expanded', 'true');
        activeMenu = { templateId: templateId, trigger: trigger };
        const firstItem = menu.querySelector('.tf-menu__item');
        if (firstItem) firstItem.focus({ preventScroll: true });
    }

    function closeMenu(returnFocus) {
        if (!activeMenu) return;
        const trigger = activeMenu.trigger;
        activeMenu = null;
        els.templateMenu.hidden = true;
        els.templateMenu.replaceChildren();
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
        if (returnFocus && trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
    }

    // ==================== Topbar ====================

    function clearCopyFeedback() {
        if (copyResetTimer) {
            clearTimeout(copyResetTimer);
            copyResetTimer = null;
        }
        copyFeedbackActive = false;
        if (els.copyBtn) els.copyBtn.classList.remove('is-copied');
        if (els.copyBtnLabel) els.copyBtnLabel.textContent = 'Copy';
        if (els.copyBtnIcon) els.copyBtnIcon.innerHTML = svgMarkup('copy', 15);
    }

    function renderTopbar() {
        clearCopyFeedback();
        els.copyBtn = null;
        els.copyBtnLabel = null;
        els.copyBtnIcon = null;
        els.topbarTitle.replaceChildren();
        els.topbarActions.replaceChildren();

        if (!storageReady) {
            els.topbarTitle.append(createEl('p', 'tf-eyebrow', 'Local message templates'), createEl('h1', 'tf-title', 'Template Filler'));
            return;
        }

        if (storageBroken) {
            els.topbarTitle.append(createEl('p', 'tf-eyebrow', 'Storage'), createEl('h1', 'tf-title', 'Template Filler'));
            return;
        }

        const active = getActiveTemplate();
        if (!active) {
            els.topbarTitle.append(createEl('p', 'tf-eyebrow', 'Local message templates'), createEl('h1', 'tf-title', 'Template Filler'));
            return;
        }

        if (viewMode === 'edit') {
            els.topbarTitle.appendChild(createEl('p', 'tf-eyebrow', 'Editing template'));

            const input = createEl('input', 'tf-name-input');
            input.type = 'text';
            input.value = active.name || '';
            input.placeholder = 'Template name';
            input.maxLength = C.MAX_TEMPLATE_NAME;
            input.autocomplete = 'off';
            input.spellcheck = false;
            input.setAttribute('aria-label', 'Template name');
            input.addEventListener('input', function () {
                const t = getActiveTemplate();
                if (!t) return;
                t.name = input.value;
                touchTemplate(t);
                updateRailItemName(t);
                scheduleSave();
            });
            input.addEventListener('blur', function () {
                const t = getActiveTemplate();
                if (!t) return;
                let name = input.value.replace(/\s+/g, ' ').trim().slice(0, C.MAX_TEMPLATE_NAME);
                if (!name) name = 'Untitled template';
                if (input.value !== name) input.value = name;
                if (t.name !== name) {
                    t.name = name;
                    touchTemplate(t);
                    updateRailItemName(t);
                    scheduleSave();
                }
            });
            input.addEventListener('keydown', function (event) {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    input.blur();
                }
            });
            els.topbarTitle.appendChild(input);

            const saveState = createEl('span', 'tf-save-state');
            saveState.setAttribute('aria-live', 'polite');
            els.topbarActions.appendChild(saveState);

            const doneBtn = createEl('button', 'btn-primary tf-btn');
            doneBtn.type = 'button';
            doneBtn.innerHTML = svgMarkup('check', 15);
            doneBtn.appendChild(createEl('span', null, 'Done'));
            doneBtn.addEventListener('click', finishEditing);
            els.topbarActions.appendChild(doneBtn);
        } else {
            els.topbarTitle.appendChild(createEl('p', 'tf-eyebrow', 'Fill template'));
            els.topbarTitle.appendChild(createEl('h1', 'tf-title', displayName(active)));

            const editBtn = createEl('button', 'btn-secondary tf-btn');
            editBtn.type = 'button';
            editBtn.innerHTML = svgMarkup('edit', 15);
            editBtn.appendChild(createEl('span', null, 'Edit'));
            editBtn.title = 'Edit template text and placeholders';
            editBtn.addEventListener('click', startEditing);

            const copyBtn = createEl('button', 'btn-primary tf-btn');
            copyBtn.type = 'button';
            copyBtn.id = 'copy-btn';
            const copyIcon = createEl('span', 'tf-btn__icon');
            copyIcon.style.display = 'inline-flex';
            copyIcon.innerHTML = svgMarkup('copy', 15);
            const copyLabel = createEl('span', 'tf-btn__label', 'Copy');
            copyBtn.append(copyIcon, copyLabel);
            copyBtn.addEventListener('click', copyMessage);

            els.topbarActions.append(editBtn, copyBtn);
            els.copyBtn = copyBtn;
            els.copyBtnLabel = copyLabel;
            els.copyBtnIcon = copyIcon;
        }

        setSaveStatus(saveStatus);
    }

    function renderApp() {
        if (!storageReady) return;
        closeMenu(false);
        closeTokenSuggestions();
        closePicker(false);

        let active = getActiveTemplate();
        if (!active && library.templates.length) {
            const sorted = getSortedTemplates();
            library.activeTemplateId = sorted.length ? sorted[0].id : null;
            active = getActiveTemplate();
        }
        if (!active) viewMode = 'fill';

        els.railSearch.value = railSearch;
        renderRail();
        renderTopbar();

        if (storageBroken) {
            renderStorageError();
            return;
        }
        if (!active) {
            renderEmptyHome();
            return;
        }
        if (viewMode === 'edit') renderEditView(active);
        else renderFillView(active);
    }

    // ==================== Storage info / empty / error states ====================

    function buildEmptyHome() {
        const root = createEl('div', 'empty-home');
        const art = createEl('div', 'empty-art');
        art.setAttribute('aria-hidden', 'true');
        art.innerHTML = '<div class="empty-art__paper"><span></span><span></span><span></span></div><span class="empty-art__pin empty-art__pin--one"><span>1</span></span><span class="empty-art__pin empty-art__pin--two"><span>2</span></span><span class="empty-art__pin empty-art__pin--three"><span>3</span></span>';

        const title = createEl('h2', 'empty-home__title');
        title.append(document.createTextNode('Write once.\u00a0'));
        title.appendChild(createEl('em', null, 'Fill in the blanks.'));
        title.append(document.createTextNode('\u00a0Copy.'));

        const desc = createEl('p', 'empty-home__desc', 'Build reusable messages with dates, times, fixed choices, and free-text fields. Numbered pins point at every placeholder, and the finished text copies in one click.');

        const actions = createEl('div', 'empty-home__actions');
        const newBtn = createEl('button', 'btn-primary tf-btn tf-btn--lg');
        newBtn.type = 'button';
        newBtn.dataset.action = 'empty-new';
        newBtn.innerHTML = svgMarkup('plus', 16);
        newBtn.appendChild(createEl('span', null, 'New template'));
        const exampleBtn = createEl('button', 'btn-secondary tf-btn tf-btn--lg');
        exampleBtn.type = 'button';
        exampleBtn.dataset.action = 'empty-example';
        exampleBtn.innerHTML = svgMarkup('sparkle', 16);
        exampleBtn.appendChild(createEl('span', null, 'Load example'));
        actions.append(newBtn, exampleBtn);

        const meta = createEl('div', 'empty-home__meta');
        [['copy', 'Date, time & choice fields'], ['shield', 'Numbered pins on the preview'], ['lock', 'Encrypted in this browser']].forEach(function (item) {
            const span = createEl('span');
            span.innerHTML = svgMarkup(item[0], 13);
            span.appendChild(createEl('span', null, item[1]));
            meta.appendChild(span);
        });

        root.append(art, title, desc, actions, meta);
        return root;
    }

    function renderEmptyHome() {
        els.viewRoot.replaceChildren(buildEmptyHome());
        els.copyBtn = null;
    }

    function buildStorageError() {
        const root = createEl('div', 'error-state');
        const iconBox = createEl('div', 'error-state__icon');
        iconBox.innerHTML = svgMarkup('alert', 26);
        const title = createEl('h2', 'error-state__title', 'Saved templates couldn\u2019t be read');
        const desc = createEl('p', 'error-state__desc', 'Encrypted template data exists in this browser, but its key is missing or the data is damaged. It wasn\u2019t loaded, and the saved data can\u2019t be recovered here. To start fresh, reset the local data below.');
        const btn = createEl('button', 'btn-primary tf-btn tf-btn--danger tf-btn--lg');
        btn.type = 'button';
        btn.dataset.action = 'reset-storage';
        btn.innerHTML = svgMarkup('trash', 15);
        btn.appendChild(createEl('span', null, 'Reset local data'));
        root.append(iconBox, title, desc, btn);
        return root;
    }

    function renderStorageError() {
        els.viewRoot.replaceChildren(buildStorageError());
        els.copyBtn = null;
    }

    function openStorageInfoDialog() {
        const paragraphs = [];
        const bullets = [];

        if (!storageReady) {
            paragraphs.push('The local vault is still opening.');
        } else if (storageMode === 'encrypted') {
            paragraphs.push('Your templates are encrypted in this browser with AES-GCM. The encryption key was generated automatically and is held by this browser profile as a non-extractable key. It is never stored as readable text, and page scripts cannot export it.');
            paragraphs.push('There is no password. Anyone who can use this browser profile can open Template Filler and read your templates. This protects stored data, not an unlocked browser session.');
            bullets.push('Filled-in values and copied messages are never saved.');
            bullets.push('Clearing this site\u2019s data removes the key and the templates together. Export a backup if you want to keep them.');
            bullets.push('Browser extensions, scripts running in the page, and your clipboard are outside this protection.');
            bullets.push('Exported JSON backups are not encrypted.');
        } else if (storageMode === 'plain') {
            paragraphs.push('This browser could not hold an encryption key here, so templates are stored as plain text in this browser\u2019s IndexedDB. They never leave your device, but anyone with access to this browser profile can read them.');
            bullets.push('Filled-in values and copied messages are never saved.');
            bullets.push('Clearing this site\u2019s data removes the templates.');
            bullets.push('Exported JSON backups are not encrypted.');
        } else if (storageMode === 'memory') {
            paragraphs.push('Browser storage is unavailable, so templates only exist in this tab. They will be lost when the tab closes.');
            bullets.push('Use Export before closing the tab if you want to keep your templates.');
        } else {
            paragraphs.push('Stored templates could not be read because the encryption key is missing or the data is damaged. Reset local data from the main screen to start fresh.');
        }

        const body = paragraphs.map(function (text) { return createEl('p', 'tf-dialog-text', text); });
        if (bullets.length) {
            const list = createEl('ul', 'tf-dialog-list');
            bullets.forEach(function (text) { list.appendChild(createEl('li', null, text)); });
            body.push(list);
        }

        openDialog({
            eyebrow: 'Storage',
            title: 'How your templates are stored',
            body: body,
            actions: [{ label: 'Close', kind: 'primary', role: 'confirm' }],
            initialFocus: els.dialogClose
        });
    }

    // ==================== Fill view ====================

    function isSegmentedChoice(placeholder) {
        return placeholder.type === 'text' && placeholder.textMode === 'choices' && Array.isArray(placeholder.options) && placeholder.options.length === 2;
    }

    function buildField(placeholder, number, rawValue) {
        const p = placeholder;
        const field = createEl('div', 'tf-field');
        field.dataset.fieldId = p.id;

        const head = createEl('div', 'tf-field__head');
        const num = createEl('span', 'tf-field__num', String(number));
        num.setAttribute('aria-hidden', 'true');

        const labelId = 'field-label-' + p.id;
        const controlId = 'field-' + p.id;
        const value = typeof rawValue === 'string' ? rawValue : '';
        let labelEl;

        if (isSegmentedChoice(p)) {
            labelEl = createEl('span', 'tf-field__label', p.label);
            labelEl.id = labelId;
        } else {
            labelEl = createEl('label', 'tf-field__label', p.label);
            labelEl.htmlFor = controlId;
            labelEl.id = labelId;
        }

        const flag = createEl('span', 'tf-field__flag' + (p.allowEmpty ? '' : ' tf-field__flag--required'), p.allowEmpty ? 'Optional' : 'Required');
        head.append(num, labelEl, flag);
        field.appendChild(head);

        if (p.type === 'text') {
            if (p.textMode === 'free') {
                const input = createEl('input', 'tf-input');
                input.type = 'text';
                input.id = controlId;
                input.value = value;
                input.dataset.fieldId = p.id;
                input.placeholder = 'Enter value';
                input.autocomplete = 'off';
                if (!p.allowEmpty) input.setAttribute('aria-required', 'true');
                field.appendChild(input);
            } else if (isSegmentedChoice(p)) {
                const row = createEl('div', 'field-control-row');
                const seg = createEl('div', 'segmented');
                seg.setAttribute('role', 'radiogroup');
                seg.setAttribute('aria-labelledby', labelId);

                p.options.forEach(function (option, index) {
                    const optLabel = createEl('label', 'segmented__opt');
                    const radio = createEl('input');
                    radio.type = 'radio';
                    radio.name = 'field-' + p.id;
                    radio.value = option;
                    radio.id = controlId + '-' + index;
                    radio.dataset.fieldId = p.id;
                    if (value === option) radio.checked = true;
                    if (!p.allowEmpty) radio.setAttribute('aria-required', 'true');
                    const span = createEl('span', null, option);
                    optLabel.append(radio, span);
                    seg.appendChild(optLabel);
                });
                row.appendChild(seg);

                if (p.allowEmpty) {
                    const clear = createEl('button', 'tf-clear-btn');
                    clear.type = 'button';
                    clear.dataset.action = 'clear-field';
                    clear.dataset.fieldId = p.id;
                    clear.setAttribute('aria-label', 'Clear ' + p.label);
                    clear.title = 'Clear ' + p.label;
                    clear.innerHTML = svgMarkup('x', 12);
                    clear.appendChild(createEl('span', null, 'Clear'));
                    clear.hidden = C.getFilledText(p, value) === null;
                    row.appendChild(clear);
                }
                field.appendChild(row);
            } else {
                const select = createEl('select', 'tf-select');
                select.id = controlId;
                select.dataset.fieldId = p.id;
                if (!p.allowEmpty) select.setAttribute('aria-required', 'true');
                const placeholderOption = createEl('option', null, p.allowEmpty ? 'Select (optional)\u2026' : 'Select\u2026');
                placeholderOption.value = '';
                select.appendChild(placeholderOption);
                p.options.forEach(function (option) {
                    const opt = createEl('option', null, option);
                    opt.value = option;
                    if (value === option) opt.selected = true;
                    select.appendChild(opt);
                });
                field.appendChild(select);
            }
        } else {
            const row = createEl('div', 'field-control-row');
            const formatted = C.getFilledText(p, value);
            const trigger = createEl('button', 'tf-picker-trigger' + (formatted !== null ? ' has-value' : ''));
            trigger.type = 'button';
            trigger.id = controlId;
            trigger.dataset.picker = p.type;
            trigger.dataset.fieldId = p.id;
            trigger.setAttribute('aria-haspopup', 'dialog');
            trigger.setAttribute('aria-expanded', 'false');
            trigger.setAttribute('aria-label', pickerTriggerAriaLabel(p, formatted));

            const iconWrap = createEl('span', 'tf-picker__icon');
            iconWrap.innerHTML = svgMarkup(p.type === 'date' ? 'calendar' : p.type === 'time' ? 'clock' : 'calendarClock', 15);
            const valueSpan = createEl('span', 'tf-picker__value', formatted !== null ? formatted : pickerPlaceholderLabel(p.type));
            const chevron = createEl('span', 'tf-picker__chevron');
            chevron.innerHTML = svgMarkup('chevron', 14);
            trigger.append(iconWrap, valueSpan, chevron);
            row.appendChild(trigger);

            if (p.allowEmpty) {
                const clear = createEl('button', 'tf-clear-btn');
                clear.type = 'button';
                clear.dataset.action = 'clear-field';
                clear.dataset.fieldId = p.id;
                clear.setAttribute('aria-label', 'Clear ' + p.label);
                clear.title = 'Clear ' + p.label;
                clear.innerHTML = svgMarkup('x', 12);
                clear.appendChild(createEl('span', null, 'Clear'));
                clear.hidden = formatted === null;
                row.appendChild(clear);
            }
            field.appendChild(row);
        }

        return field;
    }

    function buildFillFormBody(template, fill, container) {
        if (!fill.fields.length) {
            const empty = createEl('div', 'form-empty');
            empty.append(document.createTextNode('This message has no placeholders yet. '));
            const link = createEl('button', 'tf-link-btn', 'Edit template');
            link.type = 'button';
            link.dataset.action = 'go-edit';
            empty.append(link, document.createTextNode(' to add some.'));
            container.appendChild(empty);
            return;
        }

        const values = getValues(template.id);
        const hasSections = fill.groups.some(function (g) { return g.sectionId !== null; });
        let number = 0;

        fill.groups.forEach(function (group) {
            if (group.sectionId === null) {
                if (hasSections) container.appendChild(createEl('p', 'form-plain-label', 'Details'));
                const wrap = createEl('div', 'ungrouped-fields');
                group.placeholders.forEach(function (p) {
                    number += 1;
                    wrap.appendChild(buildField(p, number, values[p.id] || ''));
                });
                container.appendChild(wrap);
                return;
            }

            const sectionKey = template.id + ':' + group.sectionId;
            const collapsed = fillCollapsed.has(sectionKey);
            const section = createEl('section', 'tf-section');
            section.dataset.sectionId = group.sectionId;

            const head = createEl('button', 'tf-section__head');
            head.type = 'button';
            head.dataset.action = 'toggle-fill-section';
            head.dataset.sectionId = group.sectionId;
            head.setAttribute('aria-expanded', String(!collapsed));
            head.setAttribute('aria-controls', 'fill-section-' + group.sectionId);

            const chevron = createEl('span', 'tf-chevron');
            chevron.innerHTML = svgMarkup('chevron', 15);
            const name = createEl('span', 'tf-section__name', group.name || 'Section');
            const missing = createEl('span', 'missing-badge');
            missing.dataset.missingBadge = '';
            missing.hidden = true;
            const count = createEl('span', 'tf-section__count', String(group.placeholders.length));
            head.append(chevron, name, missing, count);

            const body = createEl('div', 'tf-section__body');
            body.id = 'fill-section-' + group.sectionId;
            body.hidden = collapsed;
            group.placeholders.forEach(function (p) {
                number += 1;
                body.appendChild(buildField(p, number, values[p.id] || ''));
            });

            section.append(head, body);
            container.appendChild(section);
        });
    }

    function renderFillView(template) {
        closeMenu(false);
        closePicker(false);
        closeTokenSuggestions();
        clearCopyFeedback();
        activeFieldId = null;

        const info = C.parseTemplate(template);
        const fill = C.getFillFields(template, info.usedIds);
        if (!fill.fields.length) mobilePane = 'preview';
        else if (mobilePane !== 'form' && mobilePane !== 'preview') mobilePane = 'form';

        const layout = createEl('div', 'fill-layout');
        layout.dataset.mobilePane = mobilePane;

        const tabs = createEl('div', 'mobile-tabs');
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', 'Fill view');
        const formTab = createEl('button', 'mobile-tab');
        formTab.type = 'button';
        formTab.dataset.action = 'mobile-pane';
        formTab.dataset.pane = 'form';
        formTab.setAttribute('role', 'tab');
        formTab.setAttribute('aria-controls', 'fill-form-pane');
        formTab.setAttribute('aria-selected', String(mobilePane === 'form'));
        formTab.append(document.createTextNode('Fields'));
        formTab.appendChild(createEl('span', 'mobile-tab__count', String(fill.fields.length)));
        const previewTab = createEl('button', 'mobile-tab');
        previewTab.type = 'button';
        previewTab.dataset.action = 'mobile-pane';
        previewTab.dataset.pane = 'preview';
        previewTab.setAttribute('role', 'tab');
        previewTab.setAttribute('aria-controls', 'fill-preview-pane');
        previewTab.setAttribute('aria-selected', String(mobilePane === 'preview'));
        previewTab.append(document.createTextNode('Preview'));
        tabs.append(formTab, previewTab);

        const formPane = createEl('section', 'fill-form-pane');
        formPane.id = 'fill-form-pane';
        formPane.setAttribute('aria-label', 'Placeholder fields');
        const formHead = createEl('div', 'pane-head');
        const formHeadText = createEl('div');
        formHeadText.append(createEl('p', 'tf-eyebrow', 'Fields'), createEl('h2', 'pane-title', 'Fill in the blanks'));
        const progress = createEl('span', 'pane-meta');
        progress.id = 'form-progress';
        formHead.append(formHeadText, progress);
        const formBody = createEl('div', 'fill-form-body');
        buildFillFormBody(template, fill, formBody);
        formPane.append(formHead, formBody);

        const previewPane = createEl('section', 'fill-preview-pane');
        previewPane.id = 'fill-preview-pane';
        previewPane.setAttribute('aria-label', 'Message preview');
        const previewHead = createEl('div', 'pane-head');
        const previewHeadText = createEl('div');
        previewHeadText.append(createEl('p', 'tf-eyebrow', 'Preview'), createEl('h2', 'pane-title', 'Your message'));

        const switchLabel = createEl('label', 'tf-switch');
        switchLabel.title = 'Show numbered pins that point to each placeholder';
        const switchInput = createEl('input');
        switchInput.type = 'checkbox';
        switchInput.id = 'pins-toggle';
        switchInput.checked = showPins;
        const switchTrack = createEl('span', 'tf-switch__track');
        switchTrack.setAttribute('aria-hidden', 'true');
        switchLabel.append(switchInput, switchTrack, createEl('span', null, 'Pins'));
        previewHead.append(previewHeadText, switchLabel);

        const previewBody = createEl('div', 'preview-body');
        const mount = createEl('div', 'preview-mount');
        mount.id = 'preview-mount';
        const notice = createEl('div', 'preview-notice');
        notice.id = 'preview-notice';
        const pinHint = createEl('p', 'preview-notice__hint');
        previewBody.append(mount, notice);
        previewPane.append(previewHead, previewBody);

        formPane.addEventListener('scroll', function () {
            if (pickerState) closePicker(false);
        }, { passive: true });

        layout.append(tabs, formPane, previewPane);
        els.viewRoot.replaceChildren(layout);

        refreshFillOutputs();
        if (mobilePane === 'preview') scheduleLayoutPins();
    }

    function updateFieldValue(fieldId, value) {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const values = getValues(template.id);
        values[fieldId] = typeof value === 'string' ? value : '';
        refreshFillOutputs();
    }

    function refreshFillOutputs() {
        if (viewMode !== 'fill') return;
        renderPreview();
        updateCopyUI();
        updateFormStatus();
        updateFieldHints();
    }

    function updateFormStatus() {
        const template = getActiveTemplate();
        if (!template) return;
        const info = C.parseTemplate(template);
        const fill = C.getFillFields(template, info.usedIds);
        const values = getValues(template.id);

        const required = fill.fields.filter(function (p) { return !p.allowEmpty; });
        const requiredFilled = required.filter(function (p) { return C.getFilledText(p, values[p.id] || '') !== null; }).length;

        const progress = els.viewRoot.querySelector('#form-progress');
        if (progress) {
            if (!fill.fields.length) progress.textContent = '';
            else if (required.length) progress.textContent = requiredFilled + ' of ' + required.length + ' required filled';
            else progress.textContent = fill.fields.length + ' optional field' + (fill.fields.length === 1 ? '' : 's');
        }

        const sections = els.viewRoot.querySelectorAll('.tf-section');
        sections.forEach(function (section) {
            const sectionId = section.dataset.sectionId;
            const group = fill.groups.find(function (g) { return g.sectionId === sectionId; });
            const missingCount = group ? group.placeholders.filter(function (p) {
                return !p.allowEmpty && C.getFilledText(p, values[p.id] || '') === null;
            }).length : 0;
            const badge = section.querySelector('[data-missing-badge]');
            if (badge) {
                badge.hidden = missingCount === 0;
                badge.textContent = missingCount + ' missing';
            }
        });
    }

    function updateFieldHints() {
        const template = getActiveTemplate();
        if (!template) return;
        const values = getValues(template.id);
        const fields = els.viewRoot.querySelectorAll('.tf-field');

        fields.forEach(function (fieldEl) {
            const placeholder = template.placeholders.find(function (p) { return p.id === fieldEl.dataset.fieldId; });
            if (!placeholder) return;
            const raw = values[placeholder.id] || '';
            const formatted = C.getFilledText(placeholder, raw);

            const clearBtn = fieldEl.querySelector('.tf-clear-btn');
            if (clearBtn) clearBtn.hidden = formatted === null;

            if (placeholder.type !== 'text') {
                const trigger = fieldEl.querySelector('.tf-picker-trigger');
                if (!trigger) return;
                trigger.classList.toggle('has-value', formatted !== null);
                const valueNode = trigger.querySelector('.tf-picker__value');
                if (valueNode) valueNode.textContent = formatted !== null ? formatted : pickerPlaceholderLabel(placeholder.type);
                trigger.setAttribute('aria-label', pickerTriggerAriaLabel(placeholder, formatted));
            }
        });
    }

    function updateCopyUI() {
        const template = getActiveTemplate();
        if (!template) return;
        clearCopyFeedback();

        const info = C.parseTemplate(template);
        const fill = C.getFillFields(template, info.usedIds);
        const values = getValues(template.id);
        const missing = fill.fields.filter(function (p) {
            return !p.allowEmpty && C.getFilledText(p, values[p.id] || '') === null;
        });
        const text = C.buildMessage(template, values);
        const disabled = missing.length > 0 || text.length === 0;

        if (els.copyBtn) {
            els.copyBtn.disabled = disabled;
            els.copyBtn.title = missing.length ? 'Fill required placeholders first' : (text.length === 0 ? 'Nothing to copy yet' : 'Copy the finished message');
        }

        const notice = els.viewRoot.querySelector('#preview-notice');
        if (!notice) return;
        notice.replaceChildren();
        notice.className = 'preview-notice';

        if (missing.length > 0) {
            notice.classList.add('preview-notice--error');
            notice.appendChild(createEl('strong', null, missing.length + ' required placeholder' + (missing.length === 1 ? '' : 's') + ' still empty'));
            missing.forEach(function (p) {
                const btn = createEl('button', 'preview-notice__btn');
                btn.type = 'button';
                btn.dataset.action = 'jump-field';
                btn.dataset.fieldId = p.id;
                btn.textContent = fill.numbers.get(p.id) + '. ' + p.label;
                btn.title = 'Go to ' + p.label;
                notice.appendChild(btn);
            });
            notice.appendChild(createEl('span', 'preview-notice__hint', 'Fill to enable copy'));
            return;
        }

        if (text.length === 0) {
            notice.classList.add('preview-notice--quiet');
            notice.appendChild(document.createTextNode('Nothing to copy yet \u2014 add some message text first.'));
            return;
        }

        notice.classList.add('preview-notice--ready');
        notice.appendChild(document.createTextNode('Ready to copy.'));
        const optionalEmpty = fill.fields.filter(function (p) { return p.allowEmpty && C.getFilledText(p, values[p.id] || '') === null; }).length;
        if (optionalEmpty > 0) {
            notice.appendChild(createEl('span', 'preview-notice__hint', optionalEmpty + ' optional placeholder' + (optionalEmpty === 1 ? '' : 's') + ' left out'));
        } else {
            notice.appendChild(createEl('span', 'preview-notice__hint', 'Plain text \u2014 pins aren\u2019t copied'));
        }
    }

    function observePreviewStage(stage) {
        if (previewResizeObserver) previewResizeObserver.disconnect();
        if ('ResizeObserver' in window) {
            if (!previewResizeObserver) {
                previewResizeObserver = new ResizeObserver(function () { scheduleLayoutPins(); });
            }
            previewResizeObserver.observe(stage);
        }
    }

    function scheduleLayoutPins() {
        if (layoutPinsRaf) cancelAnimationFrame(layoutPinsRaf);
        layoutPinsRaf = requestAnimationFrame(function () {
            layoutPinsRaf = 0;
            layoutPins();
        });
    }

    function renderPreview() {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const mount = els.viewRoot.querySelector('#preview-mount');
        if (!mount) return;

        if (layoutPinsRaf) {
            cancelAnimationFrame(layoutPinsRaf);
            layoutPinsRaf = 0;
        }

        const info = C.parseTemplate(template);
        const fill = C.getFillFields(template, info.usedIds);
        const values = getValues(template.id);

        const stage = createEl('div', 'preview-stage');
        const message = createEl('div', 'preview-message');

        if (!template.text) {
            message.classList.add('preview-message--empty');
            message.textContent = 'Nothing to preview yet. Edit the template to add your message.';
            stage.appendChild(message);
            mount.replaceChildren(stage);
            observePreviewStage(stage);
            scheduleLayoutPins();
            return;
        }

        const usePins = showPins && info.occurrences.length > 0;
        if (usePins) message.classList.add('preview-message--pins');

        const byId = new Map();
        template.placeholders.forEach(function (p) { byId.set(p.id, p); });

        const pinDescriptors = [];
        let occurrenceIndex = 0;

        info.segments.forEach(function (segment) {
            if (segment.type === 'text') {
                message.appendChild(document.createTextNode(segment.text));
                return;
            }

            const placeholder = byId.get(segment.placeholderId);
            if (!placeholder) return;
            const raw = values[placeholder.id] || '';
            const formatted = C.getFilledText(placeholder, raw);
            const number = fill.numbers.get(placeholder.id) || '';

            let kind;
            if (formatted !== null) kind = 'filled';
            else if (placeholder.allowEmpty) kind = 'empty-optional';
            else kind = 'missing';

            const span = createEl('span', 'preview-token preview-token--' + kind);
            span.dataset.phId = placeholder.id;
            span.dataset.occ = String(occurrenceIndex);

            if (kind === 'filled') {
                span.textContent = formatted;
                span.title = number + '. ' + placeholder.label;
            } else {
                span.title = number + '. ' + placeholder.label + (kind === 'empty-optional' ? ' (optional, left empty)' : ' (required, empty)');
                span.setAttribute('role', 'img');
                span.setAttribute('aria-label', placeholder.label + (kind === 'empty-optional' ? ', optional, empty' : ', required, empty'));
            }
            if (activeFieldId === placeholder.id) span.classList.add('is-active');
            message.appendChild(span);

            if (usePins) {
                let stateText;
                if (kind === 'filled') stateText = placeholder.label + ': ' + formatted;
                else if (kind === 'empty-optional') stateText = placeholder.label + ': empty, optional';
                else stateText = placeholder.label + ': empty, required';
                pinDescriptors.push({ phId: placeholder.id, occ: occurrenceIndex, num: number || '?', kind: kind, stateText: stateText });
            }
            occurrenceIndex += 1;
        });

        stage.appendChild(message);

        if (usePins) {
            pinDescriptors.forEach(function (desc) {
                const pin = createEl('button', 'pin pin--' + desc.kind);
                pin.type = 'button';
                pin.dataset.fieldId = desc.phId;
                pin.dataset.occ = String(desc.occ);
                pin.setAttribute('aria-label', 'Placeholder ' + desc.num + ', ' + desc.stateText + '. Go to field.');
                pin.title = desc.num + ' \u00b7 ' + desc.stateText;
                if (activeFieldId === desc.phId) pin.classList.add('is-active');

                const digitCount = String(desc.num).length;
                const fontSize = digitCount >= 3 ? 7.5 : digitCount === 2 ? 9 : 10.5;
                const numText = escapeHtml(String(desc.num));
                pin.innerHTML = '<svg viewBox="0 0 ' + PIN_W + ' ' + PIN_H + '" width="' + PIN_W + '" height="' + PIN_H + '" aria-hidden="true" focusable="false"><path class="pin__shape" d="M11 27.2C11 27.2 20 18.4 20 10.8a9 9 0 1 0-18 0c0 7.6 9 16.4 9 16.4Z"/><text class="pin__num" x="11" y="14.4" text-anchor="middle" font-size="' + fontSize + '">' + numText + '</text></svg>';
                stage.appendChild(pin);
            });
        }

        mount.replaceChildren(stage);
        observePreviewStage(stage);
        scheduleLayoutPins();
    }

    function layoutPins() {
        const stage = els.viewRoot.querySelector('.preview-stage');
        if (!stage) return;
        const pins = Array.from(stage.querySelectorAll('.pin'));
        if (!pins.length) return;

        const stageRect = stage.getBoundingClientRect();
        if (stageRect.width < 1) return;

        const halfW = PIN_W / 2;
        const minX = halfW + 2;
        const maxX = stage.clientWidth - halfW - 2;
        const items = [];

        pins.forEach(function (pin) {
            const span = stage.querySelector('.preview-token[data-occ="' + pin.dataset.occ + '"]');
            if (!span) return;
            const rects = Array.from(span.getClientRects()).filter(function (rect) { return rect.width > 0 || rect.height > 0; });
            if (!rects.length) return;

            // Anchor filled values at the center of their first line. For wrapped values this
            // keeps the pin over the value itself instead of over the gap between lines.
            rects.sort(function (a, b) { return (a.top - b.top) || (a.left - b.left); });
            const firstRect = rects[0];
            const anchorX = (firstRect.left + firstRect.right) / 2 - stageRect.left;
            const anchorY = firstRect.top - stageRect.top;
            items.push({
                pin: pin,
                x: Math.min(maxX, Math.max(minX, anchorX)),
                top: anchorY - PIN_GAP - PIN_H,
                order: Number(pin.dataset.occ)
            });
        });

        items.sort(function (a, b) { return (a.top - b.top) || (a.x - b.x) || (a.order - b.order); });

        const placed = [];
        const offsets = [0, 24, -24, 48, -48, 72, -72, 96, -96];
        const levelStep = PIN_H - 3;

        function collides(x, top) {
            for (let i = 0; i < placed.length; i++) {
                const r = placed[i];
                const separate = (x + halfW + 2 <= r.left) || (x - halfW - 2 >= r.right) || (top + PIN_H + 2 <= r.top) || (top - 2 >= r.bottom);
                if (!separate) return true;
            }
            return false;
        }

        items.forEach(function (item) {
            let chosen = null;
            for (let level = 0; level <= 3 && !chosen; level++) {
                const top = item.top - level * levelStep;
                if (top < 2) break;
                for (let o = 0; o < offsets.length; o++) {
                    const x = Math.min(maxX, Math.max(minX, item.x + offsets[o]));
                    if (!collides(x, top)) {
                        chosen = { x: x, top: top };
                        break;
                    }
                }
            }
            if (!chosen) {
                chosen = { x: item.x, top: Math.max(2, item.top - 4 * levelStep) };
            }
            item.pin.style.left = chosen.x.toFixed(2) + 'px';
            item.pin.style.top = chosen.top.toFixed(2) + 'px';
            placed.push({ left: chosen.x - halfW, right: chosen.x + halfW, top: chosen.top, bottom: chosen.top + PIN_H });
        });
    }

    function setActiveField(fieldId) {
        activeFieldId = fieldId || null;

        els.viewRoot.querySelectorAll('.tf-field.is-active').forEach(function (el) {
            if (el.dataset.fieldId !== activeFieldId) el.classList.remove('is-active');
        });
        if (activeFieldId) {
            const fieldEl = els.viewRoot.querySelector('.tf-field[data-field-id="' + cssEscape(activeFieldId) + '"]');
            if (fieldEl) fieldEl.classList.add('is-active');
        }

        els.viewRoot.querySelectorAll('.preview-token.is-active').forEach(function (el) { el.classList.remove('is-active'); });
        els.viewRoot.querySelectorAll('.pin.is-active').forEach(function (el) { el.classList.remove('is-active'); });

        if (activeFieldId) {
            const safe = cssEscape(activeFieldId);
            els.viewRoot.querySelectorAll('.preview-token[data-ph-id="' + safe + '"]').forEach(function (el) { el.classList.add('is-active'); });
            els.viewRoot.querySelectorAll('.pin[data-field-id="' + safe + '"]').forEach(function (el) { el.classList.add('is-active'); });
        }
    }

    function setMobilePane(pane) {
        if (pane !== 'form' && pane !== 'preview') return;
        mobilePane = pane;
        const layout = els.viewRoot.querySelector('.fill-layout');
        if (layout) layout.dataset.mobilePane = pane;
        els.viewRoot.querySelectorAll('.mobile-tab').forEach(function (tab) {
            tab.setAttribute('aria-selected', String(tab.dataset.pane === pane));
        });
        if (pane === 'preview') scheduleLayoutPins();
    }

    function focusField(fieldId) {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const placeholder = template.placeholders.find(function (p) { return p.id === fieldId; });
        if (!placeholder) return;

        const layout = els.viewRoot.querySelector('.fill-layout');
        if (layout && layout.dataset.mobilePane !== 'form') setMobilePane('form');

        if (placeholder.sectionId) {
            const key = template.id + ':' + placeholder.sectionId;
            if (fillCollapsed.has(key)) {
                fillCollapsed.delete(key);
                const section = Array.from(els.viewRoot.querySelectorAll('.tf-section')).find(function (el) { return el.dataset.sectionId === placeholder.sectionId; });
                if (section) {
                    const head = section.querySelector('.tf-section__head');
                    const body = section.querySelector('.tf-section__body');
                    if (head) head.setAttribute('aria-expanded', 'true');
                    if (body) body.hidden = false;
                }
            }
        }

        setActiveField(fieldId);
        const fieldEl = els.viewRoot.querySelector('.tf-field[data-field-id="' + cssEscape(fieldId) + '"]');
        if (!fieldEl) return;
        const control = fieldEl.querySelector('.tf-picker-trigger, .segmented input, select, input, textarea');
        requestAnimationFrame(function () {
            if (control) control.focus({ preventScroll: true });
            const behavior = reducedMotion() ? 'auto' : 'smooth';
            if (window.innerWidth <= 820) {
                // On mobile the page scrolls as one column.
                fieldEl.scrollIntoView({ block: 'center', behavior: behavior });
                return;
            }
            // Scroll only the form pane; scrollIntoView would also shift the page and hide the top bar.
            const formPane = els.viewRoot.querySelector('.fill-form-pane');
            if (!formPane) return;
            const paneRect = formPane.getBoundingClientRect();
            const fieldRect = fieldEl.getBoundingClientRect();
            const targetTop = formPane.scrollTop + (fieldRect.top - paneRect.top) - (formPane.clientHeight - fieldRect.height) / 2;
            formPane.scrollTo({ top: Math.max(0, targetTop), behavior: behavior });
        });
    }

    function clearField(fieldId) {
        const template = getActiveTemplate();
        if (!template) return;
        closePicker(false);
        const values = getValues(template.id);
        values[fieldId] = '';
        const fieldEl = els.viewRoot.querySelector('.tf-field[data-field-id="' + cssEscape(fieldId) + '"]');
        if (fieldEl) {
            fieldEl.querySelectorAll('input[type="radio"]').forEach(function (radio) { radio.checked = false; });
            const select = fieldEl.querySelector('select');
            if (select) select.value = '';
            const input = fieldEl.querySelector('input.tf-input');
            if (input) input.value = '';
        }
        refreshFillOutputs();
        focusField(fieldId);
    }

    function legacyCopy(text) {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '0';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        area.remove();
        if (!ok) throw new Error('Copy command was rejected');
    }

    async function copyMessage() {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const info = C.parseTemplate(template);
        const fill = C.getFillFields(template, info.usedIds);
        const values = getValues(template.id);
        const missing = fill.fields.filter(function (p) {
            return !p.allowEmpty && C.getFilledText(p, values[p.id] || '') === null;
        });
        const text = C.buildMessage(template, values);
        if (missing.length || !text.length) {
            updateCopyUI();
            return;
        }

        let copied = false;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                legacyCopy(text);
            }
            copied = true;
        } catch (err) {
            try { legacyCopy(text); copied = true; } catch (err2) { copied = false; }
        }

        if (!copied) {
            showToast('Couldn\u2019t copy automatically. Select the message in the preview and copy it manually.', 'error');
            return;
        }

        if (copyResetTimer) clearTimeout(copyResetTimer);
        copyFeedbackActive = true;
        if (els.copyBtn) {
            els.copyBtn.classList.add('is-copied');
            els.copyBtnLabel.textContent = 'Copied';
            els.copyBtnIcon.innerHTML = svgMarkup('check', 15);
        }
        copyResetTimer = setTimeout(function () {
            copyResetTimer = null;
            clearCopyFeedback();
        }, COPY_RESET_MS);
    }

    // ==================== Edit view ====================

    const PM_TOKEN_HELP = {
        date: ['YYYY', 'YY', 'MMMM', 'MMM', 'MM', 'M', 'DD', 'D', 'dddd', 'ddd'],
        time: ['HH', 'H', 'hh', 'h', 'mm', 'm', 'A', 'a'],
        datetime: ['YYYY', 'YY', 'MMMM', 'MMM', 'MM', 'M', 'DD', 'D', 'dddd', 'ddd', 'HH', 'H', 'hh', 'h', 'mm', 'm', 'A', 'a']
    };

    function getEditor() {
        return els.viewRoot.querySelector('#template-text');
    }

    function appendMetaDot(parent) {
        parent.appendChild(createEl('span', 'editor-meta__dot', '\u00b7'));
    }

    function updateEditorMeta() {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'edit') return;
        const metaRow = els.viewRoot.querySelector('#editor-meta-row');
        const unknownRow = els.viewRoot.querySelector('#editor-unknown');
        if (!metaRow) return;

        const info = C.parseTemplate(template);
        const unused = template.placeholders.filter(function (p) { return !info.usedIds.has(p.id); }).length;

        metaRow.replaceChildren();
        metaRow.appendChild(document.createTextNode(template.text.length + ' character' + (template.text.length === 1 ? '' : 's')));
        appendMetaDot(metaRow);
        metaRow.appendChild(document.createTextNode(info.occurrences.length + ' placeholder insertion' + (info.occurrences.length === 1 ? '' : 's')));
        if (unused > 0) {
            appendMetaDot(metaRow);
            metaRow.appendChild(document.createTextNode(unused + ' not in message'));
        }

        if (!unknownRow) return;
        const unknown = C.findUnknownTokens(template.text, template.placeholders);
        unknownRow.replaceChildren();
        unknownRow.hidden = unknown.length === 0;
        if (!unknown.length) return;

        unknownRow.appendChild(createEl('span', null, unknown.length === 1 ? 'Unlinked token:' : 'Unlinked tokens:'));
        unknown.forEach(function (label) {
            const btn = createEl('button', 'editor-unknown__btn', '{{' + label + '}}');
            btn.type = 'button';
            btn.dataset.action = 'create-from-token';
            btn.dataset.label = label;
            btn.title = 'Create a placeholder named \u201c' + label + '\u201d to link this token';
            unknownRow.appendChild(btn);
        });
    }

    function makeOutlineIconButton(iconName, label, config) {
        const cfg = config || {};
        const btn = createEl('button', 'tf-iconbtn tf-iconbtn--xs');
        btn.type = 'button';
        btn.dataset.action = cfg.action;
        if (cfg.sectionId) btn.dataset.sectionId = cfg.sectionId;
        if (cfg.phId) btn.dataset.phId = cfg.phId;
        btn.setAttribute('aria-label', label);
        btn.title = label;
        btn.innerHTML = svgMarkup(iconName, 14);
        btn.disabled = cfg.disabled === true;
        return btn;
    }

    function buildPhItem(template, placeholder, info) {
        const usedCount = info.counts.get(placeholder.id) || 0;
        const unused = usedCount === 0;
        const item = createEl('div', 'ph-item' + (unused ? ' is-unused' : ''));
        item.dataset.phId = placeholder.id;

        const row = createEl('div', 'ph-row');
        const badge = createEl('button', 'ph-badge');
        badge.type = 'button';
        badge.draggable = true;
        badge.dataset.action = 'insert-placeholder';
        badge.dataset.phId = placeholder.id;
        badge.title = 'Drag into the message, or click to insert {{' + placeholder.label + '}} at the cursor';
        badge.setAttribute('aria-label', 'Insert placeholder ' + placeholder.label + '. Drag into the message, or press to insert at the cursor.');
        const grip = createEl('span', 'ph-badge__grip');
        grip.innerHTML = svgMarkup('grip', 14);
        const labelSpan = createEl('span', 'ph-badge__label', '{{' + placeholder.label + '}}');
        badge.append(grip, labelSpan);

        const editBtn = makeOutlineIconButton('edit', 'Edit placeholder ' + placeholder.label, { action: 'edit-placeholder', phId: placeholder.id });
        row.append(badge, editBtn);

        const sub = createEl('div', 'ph-sub');
        let typeText = C.TYPE_LABELS[placeholder.type] || 'Text';
        if (placeholder.type === 'text') {
            typeText = placeholder.textMode === 'choices' ? 'Text \u00b7 ' + placeholder.options.length + ' choices' : 'Text \u00b7 free entry';
        }
        sub.appendChild(createEl('span', null, typeText));
        sub.appendChild(createEl('span', 'ph-sub__dot', '\u00b7'));
        sub.appendChild(createEl('span', null, placeholder.allowEmpty ? 'Optional' : 'Required'));
        if (unused) {
            sub.appendChild(createEl('span', 'ph-unused-tag', 'Not in text'));
        } else {
            sub.appendChild(createEl('span', 'ph-sub__dot', '\u00b7'));
            sub.appendChild(createEl('span', 'ph-used-tag', '\u00d7' + usedCount));
        }

        item.append(row, sub);
        return item;
    }

    function renderOutline() {
        const template = getActiveTemplate();
        const body = els.viewRoot.querySelector('#outline-body');
        const summary = els.viewRoot.querySelector('#outline-summary');
        if (!template || viewMode !== 'edit' || !body) return;

        const info = C.parseTemplate(template);
        const total = template.placeholders.length;
        const unused = template.placeholders.filter(function (p) { return !info.usedIds.has(p.id); }).length;
        if (summary) {
            summary.textContent = total
                ? total + ' placeholder' + (total === 1 ? '' : 's') + ' \u00b7 ' + info.usedIds.size + ' in message' + (unused ? ' \u00b7 ' + unused + ' unused' : '')
                : 'No placeholders yet';
        }

        body.replaceChildren();

        if (!total && !template.sections.length) {
            const empty = createEl('div', 'outline-empty');
            empty.appendChild(createEl('span', null, 'No placeholders yet. Add one, then drag its badge into your message or click it to insert at the cursor.'));
            const addBtn = createEl('button', 'tf-mini-btn tf-mini-btn--accent');
            addBtn.type = 'button';
            addBtn.dataset.action = 'add-placeholder';
            addBtn.innerHTML = svgMarkup('plus', 14);
            addBtn.appendChild(createEl('span', null, 'Add placeholder'));
            empty.appendChild(addBtn);
            body.appendChild(empty);
            return;
        }

        const groups = C.getOrderedPlaceholders(template, null);
        groups.forEach(function (group) {
            const isUngrouped = group.sectionId === null;
            const key = isUngrouped ? 'ungrouped' : group.sectionId;
            const sectionIndex = isUngrouped ? -1 : template.sections.findIndex(function (s) { return s.id === group.sectionId; });
            const collapsed = editCollapsed.has(key);

            const groupEl = createEl('section', 'outline-group');
            groupEl.dataset.sectionKey = key;

            const head = createEl('div', 'outline-group__head' + (isUngrouped ? ' outline-group__head--plain' : ''));
            const toggle = createEl('button', 'outline-toggle');
            toggle.type = 'button';
            toggle.dataset.action = 'toggle-outline-section';
            toggle.dataset.sectionKey = key;
            toggle.setAttribute('aria-expanded', String(!collapsed));
            toggle.setAttribute('aria-controls', 'outline-group-' + key);
            toggle.title = collapsed ? 'Expand section' : 'Collapse section';
            const chevron = createEl('span', 'tf-chevron');
            chevron.innerHTML = svgMarkup('chevron', 14);
            const name = createEl('span', 'outline-section-name', group.name || (isUngrouped ? 'Ungrouped' : 'Section'));
            const count = createEl('span', 'outline-count', String(group.placeholders.length));
            toggle.append(chevron, name, count);
            head.appendChild(toggle);

            if (!isUngrouped) {
                const actions = createEl('div', 'outline-group__actions');
                actions.append(
                    makeOutlineIconButton('edit', 'Rename section ' + group.name, { action: 'rename-section', sectionId: group.sectionId }),
                    makeOutlineIconButton('plus', 'Add placeholder to ' + group.name, { action: 'add-to-section', sectionId: group.sectionId }),
                    makeOutlineIconButton('arrowUp', 'Move section ' + group.name + ' up', { action: 'move-section-up', sectionId: group.sectionId, disabled: sectionIndex <= 0 }),
                    makeOutlineIconButton('arrowDown', 'Move section ' + group.name + ' down', { action: 'move-section-down', sectionId: group.sectionId, disabled: sectionIndex >= template.sections.length - 1 }),
                    makeOutlineIconButton('trash', 'Delete section ' + group.name, { action: 'delete-section', sectionId: group.sectionId })
                );
                head.appendChild(actions);
            }
            groupEl.appendChild(head);

            const groupBody = createEl('div', 'outline-group__body');
            groupBody.id = 'outline-group-' + key;
            groupBody.hidden = collapsed;
            if (!group.placeholders.length) {
                groupBody.appendChild(createEl('p', 'outline-group__empty', 'No placeholders in this section yet.'));
            } else {
                group.placeholders.forEach(function (placeholder) {
                    groupBody.appendChild(buildPhItem(template, placeholder, info));
                });
            }
            groupEl.appendChild(groupBody);
            body.appendChild(groupEl);
        });
    }

    function renderEditView(template) {
        closeMenu(false);
        closeTokenSuggestions();
        clearDragState();
        clearCopyFeedback();
        els.copyBtn = null;
        els.copyBtnLabel = null;
        els.copyBtnIcon = null;
        activeFieldId = null;

        const layout = createEl('div', 'edit-layout');

        const editorPane = createEl('section', 'editor-pane');
        editorPane.setAttribute('aria-label', 'Template text');
        const editorHead = createEl('div', 'editor-head');
        editorHead.append(createEl('p', 'tf-eyebrow', 'Message'), createEl('h2', 'pane-title', 'Template text'));
        const hint = createEl('p', 'editor-hint');
        hint.append(document.createTextNode('Type your message. Drag a badge from the Placeholders panel into the message, or click one to insert '));
        hint.appendChild(createEl('code', null, '{{Token}}'));
        hint.append(document.createTextNode(' at the cursor.'));

        const textarea = createEl('textarea', 'tf-editor');
        textarea.id = 'template-text';
        textarea.value = template.text;
        textarea.spellcheck = true;
        textarea.placeholder = 'Write your message here\u2026\n\nExample:\nHi {{Name}},\n\nThanks for your time on {{Date}}.';
        textarea.setAttribute('aria-label', 'Template text');
        textarea.setAttribute('aria-autocomplete', 'list');
        textarea.addEventListener('scroll', function () {
            if (tokenSuggest) positionTokenSuggestions();
        });

        const meta = createEl('div', 'editor-meta');
        const metaRow = createEl('div', 'editor-meta__row');
        metaRow.id = 'editor-meta-row';
        metaRow.setAttribute('aria-live', 'polite');
        const unknownRow = createEl('div', 'editor-unknown');
        unknownRow.id = 'editor-unknown';
        unknownRow.hidden = true;
        meta.append(metaRow, unknownRow);
        editorPane.append(editorHead, hint, textarea, meta);

        const outlinePane = createEl('aside', 'outline-pane');
        outlinePane.setAttribute('aria-label', 'Placeholders');
        const outlineHead = createEl('div', 'outline-head');
        const headTop = createEl('div', 'outline-head__top');
        const titleWrap = createEl('div');
        titleWrap.appendChild(createEl('p', 'tf-eyebrow', 'Placeholders'));
        const summary = createEl('p', 'outline-summary');
        summary.id = 'outline-summary';
        titleWrap.appendChild(summary);

        const headActions = createEl('div', 'outline-head__actions');
        const addSectionBtn = createEl('button', 'tf-mini-btn');
        addSectionBtn.type = 'button';
        addSectionBtn.dataset.action = 'add-section';
        addSectionBtn.title = 'Add a section to group placeholders';
        addSectionBtn.innerHTML = svgMarkup('plus', 13);
        addSectionBtn.appendChild(createEl('span', null, 'Section'));
        const addPhBtn = createEl('button', 'tf-mini-btn tf-mini-btn--accent');
        addPhBtn.type = 'button';
        addPhBtn.dataset.action = 'add-placeholder';
        addPhBtn.title = 'Add a placeholder';
        addPhBtn.innerHTML = svgMarkup('plus', 13);
        addPhBtn.appendChild(createEl('span', null, 'Placeholder'));
        headActions.append(addSectionBtn, addPhBtn);
        headTop.appendChild(titleWrap);
        outlineHead.append(headTop, headActions);

        const outlineBody = createEl('div', 'outline-scroll');
        outlineBody.id = 'outline-body';
        const outlineFoot = createEl('div', 'outline-foot');
        outlineFoot.innerHTML = svgMarkup('info', 13);
        outlineFoot.appendChild(createEl('span', null, 'Drag a badge into the message, or click it to insert at the cursor. Placeholders not in the message are hidden when filling.'));

        outlinePane.append(outlineHead, outlineBody, outlineFoot);
        layout.append(outlinePane, editorPane);
        els.viewRoot.replaceChildren(layout);

        editorTouched = false;
        updateEditorMeta();
        renderOutline();
    }

    function handleEditorInput() {
        const template = getActiveTemplate();
        const editor = getEditor();
        if (!template || !editor || viewMode !== 'edit') return;
        closeTokenSuggestions();
        if (template.text !== editor.value) template.text = editor.value;
        editorTouched = true;
        touchTemplate(template);
        updateEditorMeta();
        renderOutline();
        scheduleSave();
    }

    function syncEditorAfterModelChange(options) {
        const opts = options || {};
        const template = getActiveTemplate();
        const editor = getEditor();
        if (!template || !editor) return;
        closeTokenSuggestions();
        editor.value = template.text;
        updateEditorMeta();
        renderOutline();
        if (opts.focus) {
            editor.focus({ preventScroll: true });
            const position = typeof opts.caret === 'number' ? opts.caret : editor.value.length;
            try { editor.setSelectionRange(position, position); } catch (err) { /* ignore */ }
            editorTouched = true;
        }
    }

    function getInsertRange() {
        const editor = getEditor();
        if (!editor) return { start: 0, end: 0 };
        const length = editor.value.length;
        if (!editorTouched) return { start: length, end: length };
        const start = Math.max(0, Math.min(editor.selectionStart == null ? length : editor.selectionStart, length));
        const end = Math.max(start, Math.min(editor.selectionEnd == null ? start : editor.selectionEnd, length));
        return { start: start, end: end };
    }

    function insertPlaceholderToken(placeholder, range) {
        const editor = getEditor();
        const template = getActiveTemplate();
        if (!editor || !template || !placeholder) return null;
        const r = range || getInsertRange();
        const length = editor.value.length;
        const start = Math.max(0, Math.min(r.start, length));
        const end = Math.max(start, Math.min(r.end, length));
        const token = '{{' + placeholder.label + '}}';

        editor.focus({ preventScroll: true });
        editor.setRangeText(token, start, end, 'end');
        editorTouched = true;
        const caret = start + token.length;
        handleEditorInput();
        try { editor.setSelectionRange(caret, caret); } catch (err) { /* ignore */ }
        return caret;
    }

    // ==================== Custom date / time pickers ====================

    const PICKER_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const PICKER_WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    function pickerPad2(value) {
        return String(value).padStart(2, '0');
    }

    function pickerPlaceholderLabel(type) {
        if (type === 'date') return 'Select date\u2026';
        if (type === 'time') return 'Select time\u2026';
        return 'Select date & time\u2026';
    }

    function pickerTypeName(type) {
        return type === 'date' ? 'date' : type === 'time' ? 'time' : 'date and time';
    }

    function pickerTriggerAriaLabel(placeholder, formatted) {
        return placeholder.label + ': ' + (formatted !== null && formatted !== undefined ? formatted : 'no value') + '. Open ' + pickerTypeName(placeholder.type) + ' picker.';
    }

    function formatIsoDateParts(year, month, day) {
        return String(year).padStart(4, '0') + '-' + pickerPad2(month + 1) + '-' + pickerPad2(day);
    }

    function formatIsoTimeParts(hour, minute) {
        return pickerPad2(hour) + ':' + pickerPad2(minute);
    }

    function parsePickerDate(raw) {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw || '');
        if (!match) return null;
        const year = Number(match[1]);
        const month = Number(match[2]) - 1;
        const day = Number(match[3]);
        if (month < 0 || month > 11 || day < 1 || day > new Date(year, month + 1, 0).getDate()) return null;
        return { year: year, month: month, day: day };
    }

    function parsePickerTime(raw) {
        const match = /^(\d{2}):(\d{2})/.exec(raw || '');
        if (!match) return null;
        const hour = Number(match[1]);
        const minute = Number(match[2]);
        if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
        return { hour: hour, minute: minute };
    }

    function parsePickerDateTime(raw) {
        const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(raw || '');
        if (!match) return null;
        const date = parsePickerDate(match[1] + '-' + match[2] + '-' + match[3]);
        const hour = Number(match[4]);
        const minute = Number(match[5]);
        if (!date || hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
        return { year: date.year, month: date.month, day: date.day, hour: hour, minute: minute };
    }

    function pickerDraftRaw(draft, type) {
        if (type === 'date') return draft.dateSelected ? formatIsoDateParts(draft.year, draft.month, draft.day) : '';
        if (type === 'time') return formatIsoTimeParts(draft.hour, draft.minute);
        return formatIsoDateParts(draft.year, draft.month, draft.day) + 'T' + formatIsoTimeParts(draft.hour, draft.minute);
    }

    function pickerDraftFormatted() {
        if (!pickerState) return '';
        const raw = pickerDraftRaw(pickerState.draft, pickerState.type);
        const formatted = C.getFilledText(pickerState.placeholder, raw);
        return formatted !== null ? formatted : '\u2014';
    }

    function closePicker(returnFocus) {
        if (!pickerState) return;
        const state = pickerState;
        pickerState = null;
        if (state.el && state.el.parentNode) state.el.remove();
        if (state.trigger) {
            state.trigger.setAttribute('aria-expanded', 'false');
            state.trigger.classList.remove('is-open');
            if (returnFocus && document.contains(state.trigger)) state.trigger.focus({ preventScroll: true });
        }
    }

    function positionPicker() {
        if (!pickerState) return;
        const el = pickerState.el;
        const triggerRect = pickerState.trigger.getBoundingClientRect();
        const popRect = el.getBoundingClientRect();
        const margin = 8;
        const gap = 6;

        let left = triggerRect.left;
        if (left + popRect.width > window.innerWidth - margin) left = window.innerWidth - margin - popRect.width;
        left = Math.max(margin, left);

        let top = triggerRect.bottom + gap;
        if (top + popRect.height > window.innerHeight - margin) {
            const above = triggerRect.top - gap - popRect.height;
            top = above >= margin ? above : Math.max(margin, window.innerHeight - margin - popRect.height);
        }

        el.style.left = Math.round(left) + 'px';
        el.style.top = Math.round(top) + 'px';
    }

    function createPickerNavButton(direction, label) {
        const btn = createEl('button', 'tf-iconbtn tf-iconbtn--xs tf-picker__nav');
        btn.type = 'button';
        btn.dataset.pickerNav = direction;
        btn.setAttribute('aria-label', label);
        btn.title = label;
        btn.innerHTML = svgMarkup(direction === 'prev' ? 'chevronLeft' : 'chevronRight', 15);
        return btn;
    }

    function createPickerButton(label, action, accent) {
        const btn = createEl('button', 'tf-picker__btn' + (accent ? ' tf-picker__btn--accent' : ''));
        btn.type = 'button';
        btn.dataset.pickerAction = action;
        btn.textContent = label;
        return btn;
    }

    function buildPickerCalendar() {
        const state = pickerState;
        const draft = state.draft;
        const wrap = createEl('div', 'tf-cal');

        const weekdays = createEl('div', 'tf-cal__weekdays');
        weekdays.setAttribute('aria-hidden', 'true');
        PICKER_WEEKDAYS.forEach(function (day) { weekdays.appendChild(createEl('span', null, day)); });
        wrap.appendChild(weekdays);

        const grid = createEl('div', 'tf-cal__grid');
        grid.setAttribute('role', 'group');
        grid.setAttribute('aria-label', PICKER_MONTHS[state.viewMonth] + ' ' + state.viewYear);

        const firstWeekday = new Date(state.viewYear, state.viewMonth, 1).getDay();
        const totalDays = new Date(state.viewYear, state.viewMonth + 1, 0).getDate();
        for (let i = 0; i < firstWeekday; i++) {
            const blank = createEl('span', 'tf-cal__blank');
            blank.setAttribute('aria-hidden', 'true');
            grid.appendChild(blank);
        }

        for (let day = 1; day <= totalDays; day++) {
            const isSelected = draft.dateSelected && draft.year === state.viewYear && draft.month === state.viewMonth && draft.day === day;
            const isToday = state.today.year === state.viewYear && state.today.month === state.viewMonth && state.today.day === day;
            const btn = createEl('button', 'tf-cal__day' + (isSelected ? ' is-selected' : '') + (isToday ? ' is-today' : ''));
            btn.type = 'button';
            btn.dataset.pickerDay = String(day);
            btn.textContent = String(day);
            btn.setAttribute('aria-pressed', String(isSelected));
            btn.setAttribute('aria-label', PICKER_MONTHS[state.viewMonth] + ' ' + day + ', ' + state.viewYear + (isToday ? ' (today)' : ''));
            grid.appendChild(btn);
        }

        wrap.appendChild(grid);
        return wrap;
    }

    function buildPickerTimeColumn(unit, label, count, selected) {
        const col = createEl('div', 'tf-time__col');
        col.dataset.timeList = unit;
        col.setAttribute('role', 'listbox');
        col.setAttribute('aria-label', label);
        col.tabIndex = 0;

        for (let value = 0; value < count; value++) {
            const isSelected = value === selected;
            const option = createEl('button', 'tf-time__opt' + (isSelected ? ' is-selected' : ''));
            option.type = 'button';
            option.id = 'tp-' + unit + '-' + value;
            option.dataset.timeUnit = unit;
            option.dataset.timeValue = String(value);
            option.tabIndex = -1;
            option.setAttribute('role', 'option');
            option.setAttribute('aria-selected', String(isSelected));
            option.textContent = pickerPad2(value);
            col.appendChild(option);
        }

        col.setAttribute('aria-activedescendant', 'tp-' + unit + '-' + selected);
        return col;
    }

    function buildPickerTime() {
        const draft = pickerState.draft;
        const wrap = createEl('div', 'tf-time');

        const labels = createEl('div', 'tf-time__labels');
        labels.setAttribute('aria-hidden', 'true');
        labels.append(createEl('span', null, 'Hour'), createEl('span'), createEl('span', null, 'Minute'));

        const cols = createEl('div', 'tf-time__cols');
        const separator = createEl('span', 'tf-time__sep', ':');
        separator.setAttribute('aria-hidden', 'true');
        cols.append(
            buildPickerTimeColumn('hour', 'Hour', 24, draft.hour),
            separator,
            buildPickerTimeColumn('minute', 'Minute', 60, draft.minute)
        );

        wrap.append(labels, cols);
        return wrap;
    }

    function scrollPickerTimeColumns() {
        if (!pickerState || pickerState.type === 'date') return;
        pickerState.el.querySelectorAll('.tf-time__col').forEach(function (col) {
            const selected = col.querySelector('.tf-time__opt.is-selected');
            if (!selected) return;
            const top = selected.offsetTop - (col.clientHeight - selected.offsetHeight) / 2;
            col.scrollTop = Math.max(0, top);
        });
    }

    function updatePickerPreview() {
        if (!pickerState) return;
        const output = pickerState.el.querySelector('#tf-picker-preview');
        if (output) output.textContent = pickerDraftFormatted();
    }

    function updateTimeSelectionUI() {
        if (!pickerState) return;
        const el = pickerState.el;
        const draft = pickerState.draft;

        ['hour', 'minute'].forEach(function (unit) {
            const col = el.querySelector('[data-time-list="' + unit + '"]');
            if (!col) return;
            const value = draft[unit];
            col.setAttribute('aria-activedescendant', 'tp-' + unit + '-' + value);
            col.querySelectorAll('.tf-time__opt').forEach(function (option) {
                const selected = Number(option.dataset.timeValue) === value;
                option.classList.toggle('is-selected', selected);
                option.setAttribute('aria-selected', String(selected));
            });
        });

        scrollPickerTimeColumns();
        updatePickerPreview();
    }

    function setPickerTime(unit, value, focusColumn) {
        if (!pickerState) return;
        const max = unit === 'hour' ? 23 : 59;
        if (!Number.isInteger(value)) return;
        pickerState.draft[unit] = Math.max(0, Math.min(max, value));
        updateTimeSelectionUI();
        if (focusColumn) {
            const col = pickerState.el.querySelector('[data-time-list="' + unit + '"]');
            if (col) col.focus({ preventScroll: true });
        }
    }

    function commitPickerValue(raw) {
        if (!pickerState) return;
        const fieldId = pickerState.fieldId;
        const trigger = pickerState.trigger;
        closePicker(false);

        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const values = getValues(template.id);
        values[fieldId] = raw;
        refreshFillOutputs();
        if (trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
    }

    function renderPicker(options) {
        const opts = options || {};
        if (!pickerState) return;
        const state = pickerState;
        const el = state.el;
        const type = state.type;
        const fragment = document.createDocumentFragment();

        const head = createEl('div', 'tf-picker__head');
        if (type === 'time') {
            head.appendChild(createEl('span', 'tf-picker__title', 'Select time'));
        } else {
            head.append(
                createPickerNavButton('prev', 'Previous month'),
                createEl('span', 'tf-picker__title', PICKER_MONTHS[state.viewMonth] + ' ' + state.viewYear),
                createPickerNavButton('next', 'Next month')
            );
        }
        const closeBtn = createEl('button', 'tf-iconbtn tf-iconbtn--xs tf-picker__close');
        closeBtn.type = 'button';
        closeBtn.dataset.pickerAction = 'close';
        closeBtn.setAttribute('aria-label', 'Close picker');
        closeBtn.title = 'Close';
        closeBtn.innerHTML = svgMarkup('x', 14);
        head.appendChild(closeBtn);
        fragment.appendChild(head);

        if (type === 'date' || type === 'datetime') fragment.appendChild(buildPickerCalendar());
        if (type === 'time' || type === 'datetime') fragment.appendChild(buildPickerTime());

        const foot = createEl('div', 'tf-picker__foot');
        if (type === 'date') {
            foot.appendChild(createPickerButton('Today', 'today', false));
        } else {
            foot.appendChild(createPickerButton('Now', 'now', false));
            const preview = createEl('span', 'tf-picker__preview');
            preview.appendChild(createEl('span', 'tf-picker__preview-label', 'Output'));
            const output = createEl('output', null, pickerDraftFormatted());
            output.id = 'tf-picker-preview';
            preview.appendChild(output);
            foot.appendChild(preview);
            foot.appendChild(createPickerButton('Done', 'apply', true));
        }
        fragment.appendChild(foot);

        el.replaceChildren(fragment);
        if (!el.hidden) {
            positionPicker();
            scrollPickerTimeColumns();
        }
        if (opts.focusSelector) {
            const target = el.querySelector(opts.focusSelector);
            if (target) target.focus({ preventScroll: true });
        }
    }

    function openPicker(fieldId) {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const placeholder = template.placeholders.find(function (p) { return p.id === fieldId; });
        if (!placeholder || placeholder.type === 'text') return;
        const trigger = els.viewRoot.querySelector('.tf-picker-trigger[data-field-id="' + cssEscape(fieldId) + '"]');
        if (!trigger) return;

        closeTokenSuggestions();
        closeMenu(false);
        closePicker(false);

        const raw = getValues(template.id)[fieldId] || '';
        const now = new Date();
        const today = {
            year: now.getFullYear(),
            month: now.getMonth(),
            day: now.getDate(),
            hour: now.getHours(),
            minute: now.getMinutes()
        };
        const draft = {
            year: today.year,
            month: today.month,
            day: today.day,
            hour: today.hour,
            minute: today.minute,
            dateSelected: false
        };
        let viewYear = today.year;
        let viewMonth = today.month;

        if (placeholder.type === 'date') {
            const parsed = parsePickerDate(raw);
            if (parsed) {
                draft.year = parsed.year;
                draft.month = parsed.month;
                draft.day = parsed.day;
                draft.dateSelected = true;
                viewYear = parsed.year;
                viewMonth = parsed.month;
            }
        } else if (placeholder.type === 'time') {
            const parsed = parsePickerTime(raw);
            if (parsed) {
                draft.hour = parsed.hour;
                draft.minute = parsed.minute;
            }
        } else {
            draft.dateSelected = true;
            const parsed = parsePickerDateTime(raw);
            if (parsed) {
                draft.year = parsed.year;
                draft.month = parsed.month;
                draft.day = parsed.day;
                draft.hour = parsed.hour;
                draft.minute = parsed.minute;
                viewYear = parsed.year;
                viewMonth = parsed.month;
            }
        }

        const el = createEl('div', 'tf-picker-pop tf-picker-pop--' + placeholder.type);
        el.id = 'tf-picker-pop';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', 'Choose ' + pickerTypeName(placeholder.type) + ' for ' + placeholder.label);
        el.hidden = true;
        el.style.left = '0px';
        el.style.top = '0px';
        el.addEventListener('click', onPickerClick);
        el.addEventListener('keydown', onPickerKeyDown);
        document.body.appendChild(el);

        pickerState = {
            type: placeholder.type,
            fieldId: fieldId,
            placeholder: placeholder,
            trigger: trigger,
            el: el,
            draft: draft,
            viewYear: viewYear,
            viewMonth: viewMonth,
            today: today
        };

        trigger.setAttribute('aria-expanded', 'true');
        trigger.classList.add('is-open');
        renderPicker();
        el.hidden = false;
        positionPicker();
        scrollPickerTimeColumns();

        let initial = null;
        if (placeholder.type === 'time') initial = el.querySelector('[data-time-list="hour"]');
        else initial = el.querySelector('.tf-cal__day.is-selected') || el.querySelector('.tf-cal__day.is-today') || el.querySelector('.tf-cal__day');
        if (!initial) initial = el.querySelector('button:not([disabled]), [tabindex="0"]');
        if (initial) initial.focus({ preventScroll: true });
    }

    function shiftPickerMonth(direction) {
        if (!pickerState) return;
        let month = pickerState.viewMonth + direction;
        let year = pickerState.viewYear;
        if (month < 0) {
            month = 11;
            year -= 1;
        } else if (month > 11) {
            month = 0;
            year += 1;
        }
        pickerState.viewMonth = month;
        pickerState.viewYear = year;
        renderPicker({ focusSelector: '[data-picker-nav="' + (direction < 0 ? 'prev' : 'next') + '"]' });
    }

    function selectPickerDay(day) {
        if (!pickerState) return;
        const state = pickerState;
        if (state.type === 'date') {
            commitPickerValue(formatIsoDateParts(state.viewYear, state.viewMonth, day));
            return;
        }
        state.draft.year = state.viewYear;
        state.draft.month = state.viewMonth;
        state.draft.day = day;
        state.draft.dateSelected = true;
        renderPicker({ focusSelector: '[data-picker-day="' + day + '"]' });
    }

    function handlePickerAction(action) {
        if (!pickerState) return;
        const state = pickerState;

        if (action === 'close') {
            closePicker(true);
            return;
        }
        if (action === 'today') {
            if (state.type === 'date') {
                const today = state.today;
                commitPickerValue(formatIsoDateParts(today.year, today.month, today.day));
            }
            return;
        }
        if (action === 'now') {
            const now = new Date();
            if (state.type === 'time') {
                state.draft.hour = now.getHours();
                state.draft.minute = now.getMinutes();
                updateTimeSelectionUI();
            } else if (state.type === 'datetime') {
                state.draft.year = now.getFullYear();
                state.draft.month = now.getMonth();
                state.draft.day = now.getDate();
                state.draft.hour = now.getHours();
                state.draft.minute = now.getMinutes();
                state.draft.dateSelected = true;
                state.viewYear = now.getFullYear();
                state.viewMonth = now.getMonth();
                state.today = {
                    year: now.getFullYear(),
                    month: now.getMonth(),
                    day: now.getDate(),
                    hour: now.getHours(),
                    minute: now.getMinutes()
                };
                renderPicker({ focusSelector: '[data-picker-action="now"]' });
            }
            return;
        }
        if (action === 'apply') {
            if (state.type !== 'date') commitPickerValue(pickerDraftRaw(state.draft, state.type));
        }
    }

    function onPickerClick(event) {
        if (!pickerState) return;
        const target = event.target;
        if (!(target instanceof Element)) return;
        // Stop the document click handler from treating a re-rendered option as an outside click.
        event.stopPropagation();

        const nav = target.closest('[data-picker-nav]');
        if (nav) {
            event.preventDefault();
            shiftPickerMonth(nav.dataset.pickerNav === 'prev' ? -1 : 1);
            return;
        }

        const action = target.closest('[data-picker-action]');
        if (action) {
            event.preventDefault();
            handlePickerAction(action.dataset.pickerAction);
            return;
        }

        const timeOption = target.closest('.tf-time__opt');
        if (timeOption) {
            event.preventDefault();
            setPickerTime(timeOption.dataset.timeUnit, Number(timeOption.dataset.timeValue), true);
            return;
        }

        const dayButton = target.closest('[data-picker-day]');
        if (dayButton) {
            event.preventDefault();
            selectPickerDay(Number(dayButton.dataset.pickerDay));
        }
    }

    function getPickerFocusable() {
        if (!pickerState) return [];
        return Array.from(pickerState.el.querySelectorAll('button:not([disabled]), [tabindex]')).filter(function (el) {
            return el.tabIndex >= 0 && el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== 'hidden';
        });
    }

    function onPickerKeyDown(event) {
        if (!pickerState) return;
        const key = event.key;

        if (key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closePicker(true);
            return;
        }

        if (key === 'Tab') {
            const focusable = getPickerFocusable();
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!pickerState.el.contains(document.activeElement)) {
                event.preventDefault();
                first.focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
            return;
        }

        const target = event.target;
        const col = target instanceof Element ? target.closest('.tf-time__col') : null;
        if (!col) return;

        const unit = col.dataset.timeList;
        const max = unit === 'hour' ? 23 : 59;
        let value = pickerState.draft[unit];
        let handled = true;

        if (key === 'ArrowDown') value = Math.min(max, value + 1);
        else if (key === 'ArrowUp') value = Math.max(0, value - 1);
        else if (key === 'Home') value = 0;
        else if (key === 'End') value = max;
        else if (key === 'PageDown') value = Math.min(max, value + 5);
        else if (key === 'PageUp') value = Math.max(0, value - 5);
        else handled = false;

        if (handled) {
            event.preventDefault();
            event.stopPropagation();
            setPickerTime(unit, value, false);
        }
    }
    // ==================== {{ placeholder suggestions ====================

    function getCaretViewportRect(textarea, offset) {
        const rect = textarea.getBoundingClientRect();
        const computed = window.getComputedStyle(textarea);
        const mirror = document.createElement('div');
        mirror.setAttribute('aria-hidden', 'true');
        mirror.style.cssText = [
            'position: fixed',
            'left: ' + (rect.left + textarea.clientLeft) + 'px',
            'top: ' + (rect.top + textarea.clientTop) + 'px',
            'width: ' + textarea.clientWidth + 'px',
            'height: ' + textarea.clientHeight + 'px',
            'box-sizing: border-box',
            'margin: 0',
            'border: 0',
            'padding: ' + computed.padding,
            'font-family: ' + computed.fontFamily,
            'font-size: ' + computed.fontSize,
            'font-weight: ' + computed.fontWeight,
            'font-style: ' + computed.fontStyle,
            'line-height: ' + computed.lineHeight,
            'letter-spacing: ' + computed.letterSpacing,
            'text-align: ' + computed.textAlign,
            'text-transform: none',
            'text-indent: 0',
            'white-space: pre-wrap',
            'overflow-wrap: break-word',
            'word-break: ' + computed.wordBreak,
            'tab-size: ' + computed.tabSize,
            'overflow: hidden',
            'visibility: hidden',
            'pointer-events: none',
            'z-index: -1'
        ].join(';') + ';';

        const length = textarea.value.length;
        const rawCaret = typeof offset === 'number' ? offset : (textarea.selectionStart == null ? length : textarea.selectionStart);
        const caret = Math.max(0, Math.min(rawCaret, length));
        mirror.appendChild(document.createTextNode(textarea.value.slice(0, caret)));
        const marker = document.createElement('span');
        marker.textContent = '\u200b';
        mirror.appendChild(marker);
        document.body.appendChild(mirror);
        mirror.scrollTop = textarea.scrollTop;
        const markerRect = marker.getBoundingClientRect();
        mirror.remove();

        if (markerRect.width === 0 && markerRect.height === 0 && markerRect.top === 0 && markerRect.left === 0) {
            const fallbackLeft = rect.left + textarea.clientLeft + 12;
            const fallbackTop = rect.top + textarea.clientTop + 12;
            return { left: fallbackLeft, right: fallbackLeft, top: fallbackTop, bottom: fallbackTop + 20 };
        }
        return { left: markerRect.left, right: markerRect.right, top: markerRect.top, bottom: markerRect.bottom };
    }

    function showDropCaretIndicator(textarea, offset) {
        const pos = getCaretViewportRect(textarea, offset);
        if (!dropCaretEl) {
            dropCaretEl = createEl('div', 'tf-drop-caret');
            dropCaretEl.setAttribute('aria-hidden', 'true');
            document.body.appendChild(dropCaretEl);
        }
        const fontHeight = Math.max(16, Math.round(pos.bottom - pos.top));
        dropCaretEl.style.left = Math.round(pos.left) + 'px';
        dropCaretEl.style.top = Math.round(pos.top) + 'px';
        dropCaretEl.style.height = fontHeight + 'px';
    }

    function hideDropCaretIndicator() {
        if (dropCaretEl && dropCaretEl.parentNode) dropCaretEl.remove();
        dropCaretEl = null;
    }

    function clearDragState() {
        hideDropCaretIndicator();
        dragDropToken = null;
        dragDropOffset = null;
        els.viewRoot.querySelectorAll('.tf-editor.is-dragover').forEach(function (el) { el.classList.remove('is-dragover'); });
    }

    function suggestionMeta(placeholder) {
        let text;
        if (placeholder.type === 'text') {
            text = placeholder.textMode === 'choices' ? 'Text \u00b7 ' + placeholder.options.length + ' choices' : 'Text';
        } else {
            text = C.TYPE_LABELS[placeholder.type] || 'Date';
        }
        if (placeholder.allowEmpty) text += ' \u00b7 optional';
        return text;
    }

    function closeTokenSuggestions() {
        if (!tokenSuggest) return;
        if (tokenSuggest.el && tokenSuggest.el.parentNode) tokenSuggest.el.remove();
        tokenSuggest = null;
        const editor = getEditor();
        if (editor) {
            editor.setAttribute('aria-expanded', 'false');
            editor.removeAttribute('aria-activedescendant');
            editor.removeAttribute('aria-controls');
        }
    }

    function positionTokenSuggestions() {
        if (!tokenSuggest) return;
        const editor = getEditor();
        if (!editor) return;
        const pos = getCaretViewportRect(editor);
        const el = tokenSuggest.el;
        const rect = el.getBoundingClientRect();
        const margin = 8;
        const gap = 6;
        let left = pos.left;
        let top = pos.bottom + gap;

        if (left + rect.width > window.innerWidth - margin) left = window.innerWidth - margin - rect.width;
        left = Math.max(margin, left);

        if (top + rect.height > window.innerHeight - margin) {
            const above = pos.top - gap - rect.height;
            top = above >= margin ? above : Math.max(margin, window.innerHeight - margin - rect.height);
        }

        el.style.left = Math.round(left) + 'px';
        el.style.top = Math.round(top) + 'px';
    }

    function setTokenSuggestIndex(index) {
        if (!tokenSuggest) return;
        const count = tokenSuggest.items.length;
        if (!count) return;
        const next = ((index % count) + count) % count;
        tokenSuggest.index = next;

        const options = tokenSuggest.el.querySelectorAll('.tf-suggest__item');
        options.forEach(function (option, i) {
            option.classList.toggle('is-active', i === next);
            option.setAttribute('aria-selected', String(i === next));
        });

        const active = options[next];
        const editor = getEditor();
        if (active && editor) editor.setAttribute('aria-activedescendant', active.id);

        const list = tokenSuggest.el.querySelector('.tf-suggest__list');
        if (list && active) {
            const listRect = list.getBoundingClientRect();
            const optionRect = active.getBoundingClientRect();
            if (optionRect.top < listRect.top) list.scrollTop -= (listRect.top - optionRect.top);
            else if (optionRect.bottom > listRect.bottom) list.scrollTop += (optionRect.bottom - listRect.bottom);
        }
    }

    function updateTokenSuggestions() {
        const editor = getEditor();
        const template = getActiveTemplate();
        if (!editor || !template || viewMode !== 'edit') {
            closeTokenSuggestions();
            return;
        }

        const caret = editor.selectionStart == null ? editor.value.length : editor.selectionStart;
        const selectionEnd = editor.selectionEnd == null ? caret : editor.selectionEnd;
        if (caret !== selectionEnd) {
            closeTokenSuggestions();
            return;
        }

        const afterCaret = editor.value.slice(caret);
        if (editor.value[caret] === '}' || /^[^{}\r\n]*\}\}/.test(afterCaret)) {
            // The caret is inside an already-closed token; don't suggest while editing it.
            closeTokenSuggestions();
            return;
        }

        const before = editor.value.slice(0, caret);
        const match = /\{\{([^{}\r\n}]*)$/.exec(before);
        if (!match) {
            closeTokenSuggestions();
            return;
        }

        const triggerStart = caret - match[0].length;
        const query = match[1].trim();
        const lower = query.toLowerCase();
        const all = template.placeholders.slice();
        let items = all;

        if (lower) {
            items = all.filter(function (p) { return p.label.toLowerCase().indexOf(lower) !== -1; });
            items.sort(function (a, b) {
                const aPrefix = a.label.toLowerCase().startsWith(lower) ? 0 : 1;
                const bPrefix = b.label.toLowerCase().startsWith(lower) ? 0 : 1;
                return aPrefix - bPrefix;
            });
        }

        closeTokenSuggestions();

        const popover = createEl('div', 'tf-suggest');
        popover.id = 'token-suggest';
        popover.setAttribute('role', 'listbox');
        popover.setAttribute('aria-label', 'Placeholder suggestions');

        const head = createEl('div', 'tf-suggest__head');
        head.appendChild(createEl('span', null, 'Placeholders'));
        head.appendChild(createEl('span', 'tf-suggest__hint', items.length ? 'Enter to insert' : ''));
        popover.appendChild(head);

        if (items.length) {
            const list = createEl('div', 'tf-suggest__list');
            items.forEach(function (placeholder, index) {
                const option = createEl('button', 'tf-suggest__item' + (index === 0 ? ' is-active' : ''));
                option.type = 'button';
                option.id = 'token-suggest-option-' + index;
                option.dataset.index = String(index);
                option.tabIndex = -1;
                option.setAttribute('role', 'option');
                option.setAttribute('aria-selected', String(index === 0));
                option.append(
                    createEl('span', 'tf-suggest__token', '{{' + placeholder.label + '}}'),
                    createEl('span', 'tf-suggest__meta', suggestionMeta(placeholder))
                );
                list.appendChild(option);
            });
            popover.appendChild(list);
        } else {
            const message = all.length
                ? 'No placeholders match \u201c' + query + '\u201d.'
                : 'No placeholders yet. Add one with + Placeholder first.';
            popover.appendChild(createEl('div', 'tf-suggest__empty', message));
        }

        popover.hidden = false;
        popover.style.left = '0px';
        popover.style.top = '0px';
        const pane = els.viewRoot.querySelector('.editor-pane') || editor.parentNode;
        pane.appendChild(popover);

        tokenSuggest = {
            el: popover,
            items: items,
            index: 0,
            start: triggerStart,
            end: caret,
            query: query
        };

        editor.setAttribute('aria-expanded', 'true');
        editor.setAttribute('aria-controls', 'token-suggest');
        if (items.length) editor.setAttribute('aria-activedescendant', 'token-suggest-option-0');
        positionTokenSuggestions();
    }

    function acceptTokenSuggestion(index) {
        const editor = getEditor();
        if (!editor || !tokenSuggest) return;
        const placeholder = tokenSuggest.items[index];
        if (!placeholder) return;

        const start = tokenSuggest.start;
        const end = tokenSuggest.end;
        const token = '{{' + placeholder.label + '}}';
        closeTokenSuggestions();

        const length = editor.value.length;
        const safeStart = Math.max(0, Math.min(start, length));
        const safeEnd = Math.max(safeStart, Math.min(end, length));

        editor.focus({ preventScroll: true });
        editor.setRangeText(token, safeStart, safeEnd, 'end');
        editorTouched = true;
        const caret = safeStart + token.length;
        handleEditorInput();
        try { editor.setSelectionRange(caret, caret); } catch (err) { /* ignore */ }
    }

    function handleEditorTypingInput(event) {
        handleEditorInput();
        if (event && event.isComposing) {
            closeTokenSuggestions();
            return;
        }
        updateTokenSuggestions();
    }

    function onViewKeyDown(event) {
        const target = event.target;
        if (!(target instanceof HTMLElement) || target.id !== 'template-text' || !tokenSuggest) return;
        if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;

        const key = event.key;
        if (key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeTokenSuggestions();
            return;
        }

        if (!tokenSuggest.items.length) {
            if (key === 'Enter' || key === 'Tab' || key === 'ArrowUp' || key === 'ArrowDown') closeTokenSuggestions();
            return;
        }

        if (key === 'ArrowDown' || key === 'ArrowUp') {
            event.preventDefault();
            event.stopPropagation();
            setTokenSuggestIndex(tokenSuggest.index + (key === 'ArrowDown' ? 1 : -1));
            return;
        }

        if (key === 'Enter' || (key === 'Tab' && !event.shiftKey)) {
            event.preventDefault();
            event.stopPropagation();
            acceptTokenSuggestion(tokenSuggest.index);
            return;
        }

        if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End' || key === 'Tab') {
            closeTokenSuggestions();
        }
    }

    function onViewFocusOut(event) {
        const target = event.target;
        if (!(target instanceof HTMLElement) || target.id !== 'template-text' || !tokenSuggest) return;
        const next = event.relatedTarget;
        if (next instanceof Node && tokenSuggest.el && tokenSuggest.el.contains(next)) return;
        closeTokenSuggestions();
    }

    function onViewMouseDown(event) {
        const target = event.target;
        if (!(target instanceof Element)) return;
        if (target.closest('.tf-suggest__item')) event.preventDefault();
    }

    // ==================== Placeholder modal ====================

    function showPmLabelError(message) {
        els.pmLabelError.textContent = message;
        els.pmLabelError.hidden = !message;
    }

    function showPmOptionsError(message) {
        const el = document.getElementById('pm-options-error');
        if (!el) return;
        el.textContent = message;
        el.hidden = !message;
    }

    function showPmFormError(message) {
        els.pmFormError.textContent = message;
        els.pmFormError.hidden = !message;
    }

    function clearPmErrors() {
        if (!els.pmLabelError) return;
        showPmLabelError('');
        showPmFormError('');
        showPmOptionsError('');
    }

    function closePlaceholderModal() {
        pmState = null;
        closeModal();
    }

    function openPlaceholderModal(options) {
        const opts = options || {};
        const template = getActiveTemplate();
        if (!template || viewMode !== 'edit') return;
        closeMenu(false);

        const editing = opts.mode === 'edit' ? template.placeholders.find(function (p) { return p.id === opts.id; }) : null;
        if (opts.mode === 'edit' && !editing) return;

        const type = editing && ['text', 'date', 'time', 'datetime'].indexOf(editing.type) !== -1 ? editing.type : 'text';
        const formats = {
            date: C.DEFAULT_FORMATS.date,
            time: C.DEFAULT_FORMATS.time,
            datetime: C.DEFAULT_FORMATS.datetime
        };
        if (editing && editing.type !== 'text') formats[editing.type] = editing.format || C.DEFAULT_FORMATS[editing.type];

        let optionsList = ['Yes', 'No'];
        if (editing && editing.type === 'text' && editing.textMode === 'choices') optionsList = editing.options.slice();
        if (optionsList.length < 2) optionsList = ['Yes', 'No'];

        pmState = {
            mode: opts.mode || 'add',
            editingId: editing ? editing.id : null,
            sectionId: editing ? (editing.sectionId || '') : (opts.sectionId || ''),
            type: type,
            textMode: editing && editing.type === 'text' && editing.textMode === 'choices' ? 'choices' : 'free',
            options: optionsList,
            formats: formats,
            pendingRange: opts.mode === 'add' ? getInsertRange() : null,
            sourceLabel: opts.mode === 'newFromToken' ? (opts.label || '') : ''
        };

        els.pmLabel.value = editing ? editing.label : (opts.label || '');
        els.pmTokenPreview.textContent = '{{' + (els.pmLabel.value.trim() || 'Label') + '}}';
        els.pmAllowEmpty.checked = editing ? editing.allowEmpty === true : false;
        clearPmErrors();

        els.pmSection.replaceChildren();
        const noneOpt = createEl('option', null, template.sections.length ? 'No section (Ungrouped)' : 'No sections yet \u2014 fields stay ungrouped');
        noneOpt.value = '';
        els.pmSection.appendChild(noneOpt);
        template.sections.forEach(function (section) {
            const opt = createEl('option', null, section.name);
            opt.value = section.id;
            els.pmSection.appendChild(opt);
        });
        let sectionValue = pmState.sectionId;
        if (!template.sections.some(function (s) { return s.id === sectionValue; })) sectionValue = '';
        els.pmSection.value = sectionValue;
        pmState.sectionId = sectionValue;

        els.pmType.querySelectorAll('input[name="pm-type"]').forEach(function (radio) {
            radio.checked = radio.value === type;
        });

        if (pmState.mode === 'edit') {
            els.pmEyebrow.textContent = 'Placeholder';
            els.pmTitle.textContent = 'Edit placeholder';
            els.pmSave.textContent = 'Save changes';
            els.pmDelete.hidden = false;
        } else if (pmState.mode === 'newFromToken') {
            els.pmEyebrow.textContent = 'New placeholder';
            els.pmTitle.textContent = 'Create placeholder';
            els.pmSave.textContent = 'Create placeholder';
            els.pmDelete.hidden = true;
        } else {
            els.pmEyebrow.textContent = 'New placeholder';
            els.pmTitle.textContent = 'Add placeholder';
            els.pmSave.textContent = 'Save & insert';
            els.pmDelete.hidden = true;
        }

        renderPmConfig();
        openModal(els.placeholderModal, { initialFocus: els.pmLabel, onRequestClose: closePlaceholderModal });
    }

    function onPmLabelInput() {
        const value = els.pmLabel.value.trim();
        els.pmTokenPreview.textContent = '{{' + (value || 'Label') + '}}';
        showPmLabelError('');
        showPmFormError('');
    }

    function onPmTypeChange(event) {
        const target = event.target;
        if (!pmState || !target || target.name !== 'pm-type' || !target.checked) return;
        pmState.type = target.value;
        showPmFormError('');
        renderPmConfig();
    }

    function buildPmTextConfig() {
        const fragment = document.createDocumentFragment();

        const block = createEl('div', 'tf-config__block');
        const legend = createEl('span', 'label-brutal', 'Input');
        legend.id = 'pm-text-mode-label';
        const seg = createEl('div', 'segmented tf-segmented');
        seg.id = 'pm-text-mode';
        seg.setAttribute('role', 'radiogroup');
        seg.setAttribute('aria-labelledby', 'pm-text-mode-label');
        [['free', 'Free text'], ['choices', 'Fixed choices']].forEach(function (entry) {
            const optLabel = createEl('label', 'segmented__opt');
            const radio = createEl('input');
            radio.type = 'radio';
            radio.name = 'pm-text-mode';
            radio.value = entry[0];
            radio.checked = pmState.textMode === entry[0];
            optLabel.append(radio, createEl('span', null, entry[1]));
            seg.appendChild(optLabel);
        });
        block.append(legend, seg);

        const choicesWrap = createEl('div', 'tf-config__block');
        choicesWrap.id = 'pm-choices-wrap';
        choicesWrap.hidden = pmState.textMode !== 'choices';

        const head = createEl('div', 'tf-choices-head');
        const optsLabel = createEl('span', 'label-brutal', 'Options');
        optsLabel.id = 'pm-options-label';
        const tag = createEl('span', 'tf-tag');
        tag.id = 'pm-choice-tag';
        head.append(optsLabel, tag);

        const list = createEl('div');
        list.id = 'pm-options-list';
        list.setAttribute('role', 'group');
        list.setAttribute('aria-labelledby', 'pm-options-label');

        const addBtn = createEl('button', 'tf-text-btn');
        addBtn.type = 'button';
        addBtn.id = 'pm-add-option';
        addBtn.innerHTML = svgMarkup('plus', 13);
        addBtn.appendChild(createEl('span', null, 'Add option'));

        const hint = createEl('p', 'tf-hint', 'Two options show as a segmented control. Three or more show as a dropdown in the form.');
        const error = createEl('p', 'tf-error');
        error.id = 'pm-options-error';
        error.setAttribute('role', 'alert');
        error.hidden = true;

        choicesWrap.append(head, list, addBtn, hint, error);
        fragment.append(block, choicesWrap);
        return fragment;
    }

    function buildPmFormatConfig() {
        const type = pmState.type;
        const pattern = pmState.formats[type] || C.DEFAULT_FORMATS[type];
        const presets = C.getFormatPresets(type);
        const isPreset = presets.some(function (p) { return p.value === pattern; });
        const fragment = document.createDocumentFragment();

        const block = createEl('div', 'tf-config__block');
        const selectLabel = createEl('label', 'label-brutal', 'Format');
        selectLabel.htmlFor = 'pm-format-select';
        const select = createEl('select', 'select-brutal tf-select');
        select.id = 'pm-format-select';
        presets.forEach(function (preset) {
            const option = createEl('option', null, preset.label);
            option.value = preset.value;
            select.appendChild(option);
        });
        const customOption = createEl('option', null, 'Custom format\u2026');
        customOption.value = '__custom';
        select.appendChild(customOption);
        select.value = isPreset ? pattern : '__custom';
        block.append(selectLabel, select);

        const customWrap = createEl('div', 'tf-config__block');
        customWrap.id = 'pm-format-custom-wrap';
        customWrap.hidden = isPreset;
        const customLabel = createEl('label', 'label-brutal', 'Custom format');
        customLabel.htmlFor = 'pm-format-custom';
        const customInput = createEl('input', 'input-brutal');
        customInput.type = 'text';
        customInput.id = 'pm-format-custom';
        customInput.value = pattern;
        customInput.maxLength = 100;
        customInput.autocomplete = 'off';
        customInput.spellcheck = false;
        customInput.placeholder = 'MMM D, YYYY [at] h:mm A';

        const tokenHint = createEl('p', 'tf-hint', 'Wrap literal words in [brackets], e.g. [at]. Format tokens:');
        const tokenList = createEl('div', 'tf-token-list');
        PM_TOKEN_HELP[type].forEach(function (token) {
            const code = createEl('code');
            const strong = createEl('b', null, token);
            code.appendChild(strong);
            tokenList.appendChild(code);
        });
        customWrap.append(customLabel, customInput, tokenHint, tokenList);

        const preview = createEl('div', 'tf-format-preview');
        preview.id = 'pm-format-preview';
        preview.append(createEl('span', null, 'Preview'));
        const output = createEl('output');
        output.id = 'pm-format-output';
        preview.appendChild(output);

        fragment.append(block, customWrap, preview);
        return fragment;
    }

    function renderPmConfig() {
        if (!pmState) return;
        els.pmConfig.replaceChildren();
        if (pmState.type === 'text') {
            els.pmConfig.appendChild(buildPmTextConfig());
            renderPmOptions();
            updatePmChoiceMeta();
        } else {
            els.pmConfig.appendChild(buildPmFormatConfig());
            updatePmFormatPreview();
        }
    }

    function updatePmChoiceMeta() {
        const tag = document.getElementById('pm-choice-tag');
        if (!tag || !pmState) return;
        const count = pmState.options.length;
        tag.textContent = count <= 2 ? '2 options \u00b7 segmented control' : count + ' options \u00b7 dropdown';
    }

    function renderPmOptions() {
        const list = document.getElementById('pm-options-list');
        if (!list || !pmState) return;
        list.replaceChildren();
        pmState.options.forEach(function (optionValue, index) {
            const row = createEl('div', 'tf-option-row');
            const input = createEl('input', 'input-brutal');
            input.type = 'text';
            input.value = optionValue;
            input.placeholder = 'Option ' + (index + 1);
            input.maxLength = C.MAX_OPTION_LENGTH;
            input.autocomplete = 'off';
            input.dataset.optionIndex = String(index);
            input.setAttribute('aria-label', 'Option ' + (index + 1));

            const remove = createEl('button', 'tf-iconbtn tf-iconbtn--xs');
            remove.type = 'button';
            remove.dataset.action = 'pm-remove-option';
            remove.dataset.index = String(index);
            remove.setAttribute('aria-label', 'Remove option ' + (index + 1));
            remove.innerHTML = svgMarkup('x', 14);
            remove.disabled = pmState.options.length <= 2;
            remove.title = remove.disabled ? 'At least two options are required' : 'Remove option';
            row.append(input, remove);
            list.appendChild(row);
        });
        const addBtn = document.getElementById('pm-add-option');
        if (addBtn) addBtn.disabled = pmState.options.length >= C.MAX_OPTIONS;
        updatePmChoiceMeta();
    }

    function updatePmFormatPreview() {
        if (!pmState) return;
        const output = document.getElementById('pm-format-output');
        const preview = document.getElementById('pm-format-preview');
        if (!output || !preview) return;
        const pattern = (pmState.formats[pmState.type] || '').trim();
        if (!pattern) {
            output.textContent = 'Enter a format';
            preview.classList.add('tf-format-preview--invalid');
            return;
        }
        const sample = C.formatTemporal(pmState.type, pattern, C.SAMPLE_RAW[pmState.type]);
        if (sample === null || sample === '') {
            output.textContent = 'Invalid format';
            preview.classList.add('tf-format-preview--invalid');
            return;
        }
        output.textContent = sample;
        preview.classList.remove('tf-format-preview--invalid');
    }

    function onPmConfigClick(event) {
        if (!pmState) return;
        const target = event.target;
        const addBtn = target.closest ? target.closest('#pm-add-option') : null;
        if (addBtn) {
            if (pmState.options.length >= C.MAX_OPTIONS) return;
            pmState.options.push('');
            renderPmOptions();
            const inputs = els.pmConfig.querySelectorAll('#pm-options-list input');
            if (inputs.length) inputs[inputs.length - 1].focus();
            return;
        }
        const removeBtn = target.closest ? target.closest('[data-action="pm-remove-option"]') : null;
        if (removeBtn) {
            if (pmState.options.length <= 2) return;
            const index = Number(removeBtn.dataset.index);
            if (!Number.isInteger(index) || index < 0 || index >= pmState.options.length) return;
            pmState.options.splice(index, 1);
            showPmOptionsError('');
            renderPmOptions();
            const inputs = els.pmConfig.querySelectorAll('#pm-options-list input');
            const focusIndex = Math.min(index, inputs.length - 1);
            if (inputs[focusIndex]) inputs[focusIndex].focus();
        }
    }

    function onPmConfigInput(event) {
        if (!pmState) return;
        const target = event.target;
        if (target.id === 'pm-format-custom') {
            pmState.formats[pmState.type] = target.value;
            showPmFormError('');
            updatePmFormatPreview();
            return;
        }
        if (target.dataset && target.dataset.optionIndex !== undefined) {
            const index = Number(target.dataset.optionIndex);
            if (Number.isInteger(index) && index >= 0 && index < pmState.options.length) {
                pmState.options[index] = target.value;
                showPmOptionsError('');
            }
        }
    }

    function onPmConfigChange(event) {
        if (!pmState) return;
        const target = event.target;

        if (target.name === 'pm-text-mode') {
            pmState.textMode = target.value === 'choices' ? 'choices' : 'free';
            const wrap = document.getElementById('pm-choices-wrap');
            if (wrap) wrap.hidden = pmState.textMode !== 'choices';
            showPmOptionsError('');
            if (pmState.textMode === 'choices') {
                if (pmState.options.length < 2) pmState.options = ['Yes', 'No'];
                renderPmOptions();
            }
            return;
        }

        if (target.id === 'pm-format-select') {
            const customWrap = document.getElementById('pm-format-custom-wrap');
            const customInput = document.getElementById('pm-format-custom');
            if (target.value === '__custom') {
                if (customWrap) customWrap.hidden = false;
                if (customInput) {
                    customInput.value = pmState.formats[pmState.type] || '';
                    customInput.focus({ preventScroll: true });
                    customInput.select();
                }
            } else {
                pmState.formats[pmState.type] = target.value;
                if (customWrap) customWrap.hidden = true;
                if (customInput) customInput.value = target.value;
            }
            showPmFormError('');
            updatePmFormatPreview();
        }
    }

    function collectPmData() {
        const type = pmState.type;
        const label = els.pmLabel.value.trim();
        let textMode = 'free';
        let options = [];
        let format = '';

        if (type === 'text') {
            textMode = pmState.textMode === 'choices' ? 'choices' : 'free';
            if (textMode === 'choices') options = pmState.options.map(function (o) { return String(o).trim(); });
        } else {
            format = (pmState.formats[type] || '').trim();
        }

        return {
            label: label,
            type: type,
            textMode: textMode,
            options: options,
            format: format,
            allowEmpty: els.pmAllowEmpty.checked === true,
            sectionId: els.pmSection.value || null
        };
    }

    function onPmSubmit(event) {
        event.preventDefault();
        if (!pmState) return;
        const template = getActiveTemplate();
        if (!template) return;
        clearPmErrors();

        const data = collectPmData();
        let firstError = null;

        const labelError = C.getLabelError(data.label, template, pmState.mode === 'edit' ? pmState.editingId : null);
        if (labelError) {
            showPmLabelError(labelError);
            firstError = 'label';
        }

        if (data.type !== 'text') {
            if (!data.format) {
                showPmFormError('Enter a ' + (data.type === 'datetime' ? 'date and time' : data.type) + ' format.');
                if (!firstError) firstError = 'format';
            }
        } else if (data.textMode === 'choices') {
            const choiceError = C.getChoicesError(data.options);
            if (choiceError) {
                showPmOptionsError(choiceError);
                if (!firstError) firstError = 'options';
            }
        }

        if (firstError) {
            if (firstError === 'label') {
                els.pmLabel.focus();
                els.pmLabel.select();
            } else if (firstError === 'format') {
                const custom = document.getElementById('pm-format-custom');
                if (custom && custom.getClientRects().length) custom.focus();
                else {
                    const select = document.getElementById('pm-format-select');
                    if (select) select.focus();
                }
            } else {
                const firstOption = els.pmConfig.querySelector('#pm-options-list input');
                if (firstOption) firstOption.focus();
            }
            return;
        }

        applyPmSave(data);
    }

    function applyPmSave(data) {
        const template = getActiveTemplate();
        if (!template || !pmState) return;

        const mode = pmState.mode;
        const editingId = pmState.editingId;
        const pendingRange = pmState.pendingRange;
        const sourceLabel = pmState.sourceLabel || '';
        const allowEmpty = data.allowEmpty === true;
        const sectionId = (data.sectionId && template.sections.some(function (s) { return s.id === data.sectionId; })) ? data.sectionId : null;
        const format = data.type === 'text' ? '' : data.format;
        const textMode = data.type === 'text' ? data.textMode : 'free';
        const options = (data.type === 'text' && textMode === 'choices') ? data.options.slice() : [];

        // Reveal the group that receives the placeholder, so the new or edited badge is visible.
        if (sectionId) editCollapsed.delete(sectionId);
        else editCollapsed.delete('ungrouped');

        if (mode === 'edit') {
            const placeholder = template.placeholders.find(function (p) { return p.id === editingId; });
            if (!placeholder) {
                closePlaceholderModal();
                return;
            }
            if (placeholder.label !== data.label) {
                template.text = C.replaceTokenInText(template.text, placeholder.label, data.label);
            }
            placeholder.label = data.label;
            placeholder.type = data.type;
            placeholder.format = format;
            placeholder.textMode = textMode;
            placeholder.options = options;
            placeholder.allowEmpty = allowEmpty;
            placeholder.sectionId = sectionId;
            touchTemplate(template);
            closePlaceholderModal();
            syncEditorAfterModelChange({ focus: true });
            scheduleSave();
            return;
        }

        const placeholder = {
            id: C.genId('p'),
            label: data.label,
            type: data.type,
            format: format,
            textMode: textMode,
            options: options,
            allowEmpty: allowEmpty,
            sectionId: sectionId
        };
        if (mode === 'newFromToken' && sourceLabel && sourceLabel !== data.label) {
            // Keep tokens linked if the user adjusted the label while creating it from an unknown token.
            template.text = C.replaceTokenInText(template.text, sourceLabel, data.label);
        }
        template.placeholders.push(placeholder);

        if (mode === 'add') {
            closePlaceholderModal();
            insertPlaceholderToken(placeholder, pendingRange);
        } else {
            // Created from an existing token in the text; it links automatically.
            touchTemplate(template);
            closePlaceholderModal();
            syncEditorAfterModelChange({ focus: true });
            scheduleSave();
        }
    }

    function deletePlaceholder(templateId, placeholderId) {
        const template = getTemplateById(templateId);
        if (!template) return;
        const placeholder = template.placeholders.find(function (p) { return p.id === placeholderId; });
        if (!placeholder) return;

        template.text = C.replaceTokenInText(template.text, placeholder.label, null);
        template.placeholders = template.placeholders.filter(function (p) { return p.id !== placeholderId; });
        if (fillValues[templateId]) delete fillValues[templateId][placeholderId];
        touchTemplate(template);
        if (library.activeTemplateId === templateId && viewMode === 'edit') {
            syncEditorAfterModelChange({ focus: true });
            scheduleSave();
        } else {
            scheduleSave();
            renderApp();
        }
    }

    function onPmDelete() {
        if (!pmState || pmState.mode !== 'edit') return;
        const template = getActiveTemplate();
        if (!template) return;
        const placeholder = template.placeholders.find(function (p) { return p.id === pmState.editingId; });
        if (!placeholder) {
            closePlaceholderModal();
            return;
        }
        const templateId = template.id;
        const placeholderId = placeholder.id;
        const label = placeholder.label;
        const count = C.countTokenOccurrences(template.text, label);

        closePlaceholderModal();
        openConfirmDialog({
            eyebrow: 'Delete placeholder',
            title: 'Delete \u201c' + label + '\u201d?',
            message: count > 0
                ? '\u201c' + label + '\u201d is used ' + count + ' time' + (count === 1 ? '' : 's') + ' in the message. Deleting it removes ' + (count === 1 ? 'that insertion' : 'those insertions') + ' from the text.'
                : '\u201c' + label + '\u201d isn\u2019t used in the message. Deleting it removes its configuration.',
            confirmLabel: 'Delete placeholder',
            danger: true,
            onConfirm: function () { deletePlaceholder(templateId, placeholderId); }
        });
    }

    // ==================== Generic dialogs ====================

    function closeDialog() {
        closeModal();
        dialogState = null;
    }

    function requestCloseDialog() {
        if (!dialogState) {
            closeModal();
            return;
        }
        const cancel = dialogState.onCancel;
        dialogState = null;
        closeModal();
        if (typeof cancel === 'function') cancel();
    }

    function openDialog(options) {
        const opts = options || {};
        closeMenu(false);
        dialogState = { onCancel: typeof opts.onCancel === 'function' ? opts.onCancel : null };

        els.dialogEyebrow.hidden = !opts.eyebrow;
        els.dialogEyebrow.textContent = opts.eyebrow || '';
        els.dialogTitle.textContent = opts.title || '';

        els.dialogBody.replaceChildren();
        (opts.body || []).forEach(function (node) {
            if (node === null || node === undefined) return;
            els.dialogBody.appendChild(typeof node === 'string' ? createEl('p', 'tf-dialog-text', node) : node);
        });

        els.dialogFoot.replaceChildren();
        const buttons = {};
        (opts.actions || []).forEach(function (action) {
            const kindClass = action.kind === 'secondary' ? 'btn-secondary tf-btn' : action.kind === 'danger' ? 'btn-primary tf-btn tf-btn--danger' : 'btn-primary tf-btn';
            const btn = createEl('button', kindClass);
            btn.type = 'button';
            btn.textContent = action.label;
            if (action.role) {
                btn.dataset.role = action.role;
                buttons[action.role] = btn;
            }
            btn.addEventListener('click', function () {
                let result;
                if (typeof action.onClick === 'function') result = action.onClick(btn);
                if (result === false) return;
                if (result && typeof result.then === 'function') {
                    btn.disabled = true;
                    result.then(function (value) {
                        btn.disabled = false;
                        if (value !== false) closeDialog();
                    }, function () {
                        btn.disabled = false;
                    });
                    return;
                }
                closeDialog();
            });
            els.dialogFoot.appendChild(btn);
        });

        let focusTarget = null;
        if (opts.initialFocus instanceof HTMLElement) focusTarget = opts.initialFocus;
        else if (typeof opts.initialFocus === 'string' && buttons[opts.initialFocus]) focusTarget = buttons[opts.initialFocus];
        else if (els.dialogFoot.firstElementChild) focusTarget = els.dialogFoot.firstElementChild;
        else focusTarget = els.dialogClose;

        openModal(els.dialogModal, { initialFocus: focusTarget, onRequestClose: requestCloseDialog });
    }

    function openConfirmDialog(config) {
        const cfg = config || {};
        const messageBody = Array.isArray(cfg.message) ? cfg.message.slice() : [cfg.message || ''];
        openDialog({
            eyebrow: cfg.eyebrow || 'Confirm',
            title: cfg.title || 'Are you sure?',
            body: messageBody,
            actions: [
                {
                    label: cfg.cancelLabel || 'Cancel',
                    kind: 'secondary',
                    role: 'cancel',
                    onClick: function () { if (typeof cfg.onCancel === 'function') cfg.onCancel(); }
                },
                {
                    label: cfg.confirmLabel || 'Confirm',
                    kind: cfg.danger ? 'danger' : 'primary',
                    role: 'confirm',
                    onClick: function () { if (typeof cfg.onConfirm === 'function') cfg.onConfirm(); }
                }
            ],
            initialFocus: cfg.danger ? 'cancel' : 'confirm',
            onCancel: cfg.onCancel
        });
    }

    function openTextDialog(config) {
        const cfg = config || {};
        const body = [];
        if (cfg.message) body.push(createEl('p', 'tf-dialog-text', cfg.message));

        const group = createEl('div', 'tf-form-group');
        const label = createEl('label', 'label-brutal', cfg.label || 'Name');
        label.htmlFor = 'dialog-text-input';
        const input = createEl('input', 'input-brutal tf-dialog-input');
        input.type = 'text';
        input.id = 'dialog-text-input';
        input.maxLength = cfg.maxlength || 80;
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.value = cfg.value || '';
        input.placeholder = cfg.placeholder || '';
        const error = createEl('p', 'tf-error');
        error.id = 'dialog-text-error';
        error.setAttribute('role', 'alert');
        error.hidden = true;
        group.append(label, input, error);
        body.push(group);

        let submitted = false;
        function submit() {
            if (submitted) return false;
            const raw = input.value.trim();
            const message = typeof cfg.validate === 'function' ? cfg.validate(raw) : (!raw ? 'This field can\u2019t be empty.' : '');
            if (message) {
                error.textContent = message;
                error.hidden = false;
                input.focus({ preventScroll: true });
                return false;
            }
            error.hidden = true;
            submitted = true;
            if (typeof cfg.onSave === 'function') cfg.onSave(raw);
            return true;
        }

        input.addEventListener('input', function () { error.hidden = true; });
        input.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                if (submit()) closeDialog();
            }
        });

        openDialog({
            eyebrow: cfg.eyebrow || '',
            title: cfg.title || '',
            body: body,
            actions: [
                { label: 'Cancel', kind: 'secondary', role: 'cancel' },
                {
                    label: cfg.confirmLabel || 'Save',
                    kind: 'primary',
                    role: 'confirm',
                    onClick: function () { return submit() ? undefined : false; }
                }
            ],
            initialFocus: input,
            onCancel: cfg.onCancel
        });

        input.focus({ preventScroll: true });
        input.select();
    }

    // ==================== Template lifecycle ====================

    function resetPageScrollIfMobile() {
        if (window.innerWidth <= 820) window.scrollTo(0, 0);
    }

    function clearRailSearch() {
        railSearch = '';
        if (els.railSearch) els.railSearch.value = '';
    }

    function openTemplate(templateId) {
        if (!storageReady || storageBroken) return;
        const template = getTemplateById(templateId);
        if (!template) return;

        closeMenu(false);
        closeRail({ silent: true });
        flushSave();
        library.activeTemplateId = templateId;
        viewMode = 'fill';
        activeFieldId = null;
        editCollapsed.clear();
        mobilePane = getMobilePaneForTemplate(template);
        scheduleSave();
        renderApp();
        resetPageScrollIfMobile();
    }

    function createNewTemplate() {
        if (!storageReady || storageBroken) return;
        closeMenu(false);
        const now = Date.now();
        const template = {
            id: C.genId('t'),
            name: 'Untitled template',
            text: '',
            placeholders: [],
            sections: [],
            createdAt: now,
            updatedAt: now
        };
        library.templates.push(template);
        library.activeTemplateId = template.id;
        viewMode = 'edit';
        editCollapsed.clear();
        activeFieldId = null;
        mobilePane = 'form';
        clearRailSearch();
        closeRail({ silent: true });
        scheduleSave();
        renderApp();
        resetPageScrollIfMobile();

        const nameInput = els.topbarTitle.querySelector('.tf-name-input');
        if (nameInput) {
            nameInput.focus({ preventScroll: true });
            nameInput.select();
        }
    }

    function startEditing() {
        const template = getActiveTemplate();
        if (!template || storageBroken) return;
        flushSave();
        closeMenu(false);
        viewMode = 'edit';
        editCollapsed.clear();
        activeFieldId = null;
        editorTouched = false;
        mobilePane = 'form';
        renderApp();
        resetPageScrollIfMobile();
    }

    function finishEditing() {
        const template = getActiveTemplate();
        if (!template) return;

        if (!template.text.trim() && template.placeholders.length === 0) {
            openConfirmDialog({
                eyebrow: 'Blank template',
                title: 'Discard this blank template?',
                message: '\u201c' + displayName(template) + '\u201d has no message text yet. Discard it, or keep editing to write something first.',
                confirmLabel: 'Discard template',
                cancelLabel: 'Keep editing',
                danger: true,
                onConfirm: function () { discardBlankTemplate(template.id); }
            });
            return;
        }

        const editor = getEditor();
        if (editor && template.text !== editor.value) template.text = editor.value;

        let name = template.name.replace(/\s+/g, ' ').trim().slice(0, C.MAX_TEMPLATE_NAME);
        if (!name) name = 'Untitled template';
        template.name = name;
        touchTemplate(template);
        flushSave();

        viewMode = 'fill';
        activeFieldId = null;
        editCollapsed.clear();
        mobilePane = getMobilePaneForTemplate(template);
        renderApp();
        resetPageScrollIfMobile();
    }

    function discardBlankTemplate(templateId) {
        const template = getTemplateById(templateId);
        if (!template) return;
        flushSave();
        library.templates = library.templates.filter(function (t) { return t.id !== templateId; });
        delete fillValues[templateId];
        if (library.activeTemplateId === templateId) {
            const sorted = getSortedTemplates();
            library.activeTemplateId = sorted.length ? sorted[0].id : null;
        }
        viewMode = 'fill';
        activeFieldId = null;
        editCollapsed.clear();
        const active = getActiveTemplate();
        mobilePane = active ? getMobilePaneForTemplate(active) : 'form';
        scheduleSave();
        renderApp();
        resetPageScrollIfMobile();
    }

    function loadExample() {
        if (!storageReady || storageBroken) return;
        closeMenu(false);
        flushSave();

        const meetingSection = { id: C.genId('s'), name: 'Meeting details' };
        const signoffSection = { id: C.genId('s'), name: 'Sign-off' };
        const makePlaceholder = function (label, type, extra) {
            const merged = extra || {};
            return {
                id: C.genId('p'),
                label: label,
                type: type,
                format: type === 'text' ? '' : (merged.format || C.DEFAULT_FORMATS[type]),
                textMode: merged.textMode === 'choices' ? 'choices' : 'free',
                options: Array.isArray(merged.options) ? merged.options.slice() : [],
                allowEmpty: merged.allowEmpty === true,
                sectionId: merged.sectionId || null
            };
        };

        const name = makePlaceholder('Name', 'text');
        const date = makePlaceholder('Date', 'date', { format: 'ddd, MMM D, YYYY', sectionId: meetingSection.id });
        const time = makePlaceholder('Time', 'time', { format: 'h:mm A', sectionId: meetingSection.id });
        const nextStep = makePlaceholder('Next step', 'text', {
            textMode: 'choices',
            options: ['Send the proposal', 'Schedule a follow-up', 'Share the draft'],
            sectionId: meetingSection.id
        });
        const notes = makePlaceholder('Notes', 'text', { allowEmpty: true, sectionId: meetingSection.id });
        const sender = makePlaceholder('Your name', 'text', { sectionId: signoffSection.id });

        const text = 'Hi {{Name}},\n\nThanks for your time on {{Date}} at {{Time}}. Next step: {{Next step}}.\n\n{{Notes}}\n\nBest regards,\n{{Your name}}';
        const now = Date.now();
        const template = {
            id: C.genId('t'),
            name: C.uniqueName('Meeting follow-up', ' (example)', library.templates),
            text: text,
            placeholders: [name, date, time, nextStep, notes, sender],
            sections: [meetingSection, signoffSection],
            createdAt: now,
            updatedAt: now
        };

        library.templates.push(template);
        library.activeTemplateId = template.id;
        viewMode = 'fill';
        activeFieldId = null;
        editCollapsed.clear();
        mobilePane = 'form';
        clearRailSearch();
        closeRail({ silent: true });
        scheduleSave();
        renderApp();
        resetPageScrollIfMobile();
        showToast('Example template added. Fill in the fields to try it.', 'success');
    }

    function renameTemplateDialog(templateId) {
        const template = getTemplateById(templateId);
        if (!template) return;
        openTextDialog({
            eyebrow: 'Template',
            title: 'Rename template',
            label: 'Template name',
            value: template.name,
            confirmLabel: 'Save name',
            maxlength: C.MAX_TEMPLATE_NAME,
            validate: function (raw) { return raw ? '' : 'Enter a template name.'; },
            onSave: function (raw) {
                const name = raw.slice(0, C.MAX_TEMPLATE_NAME);
                if (template.name === name) return;
                template.name = name;
                touchTemplate(template);
                scheduleSave();
                updateRailItemName(template);
                const active = getActiveTemplate();
                if (active && active.id === template.id) {
                    if (viewMode === 'edit') {
                        const input = els.topbarTitle.querySelector('.tf-name-input');
                        if (input) input.value = name;
                    } else {
                        renderTopbar();
                        updateCopyUI();
                    }
                }
            }
        });
    }

    function duplicateTemplate(templateId) {
        const source = getTemplateById(templateId);
        if (!source || storageBroken) return;
        flushSave();
        const copy = C.cloneTemplateWithNewIds(source);
        copy.name = C.uniqueName(source.name, ' (copy)', library.templates);
        const now = Date.now();
        copy.createdAt = now;
        copy.updatedAt = now;
        library.templates.push(copy);
        library.activeTemplateId = copy.id;
        viewMode = 'fill';
        activeFieldId = null;
        editCollapsed.clear();
        mobilePane = getMobilePaneForTemplate(copy);
        clearRailSearch();
        closeRail({ silent: true });
        scheduleSave();
        renderApp();
        resetPageScrollIfMobile();
        showToast('Duplicated as \u201c' + copy.name + '\u201d.', 'success');
    }

    function deleteTemplateById(templateId) {
        const template = getTemplateById(templateId);
        if (!template) return;
        flushSave();
        const wasActive = library.activeTemplateId === templateId;
        library.templates = library.templates.filter(function (t) { return t.id !== templateId; });
        delete fillValues[templateId];
        if (wasActive) {
            const sorted = getSortedTemplates();
            library.activeTemplateId = sorted.length ? sorted[0].id : null;
            viewMode = 'fill';
            activeFieldId = null;
            editCollapsed.clear();
            const active = getActiveTemplate();
            mobilePane = active ? getMobilePaneForTemplate(active) : 'form';
        }
        closeRail({ silent: true });
        scheduleSave();
        renderApp();
        resetPageScrollIfMobile();
        showToast('Template deleted.');
    }

    function confirmDeleteTemplate(templateId) {
        const template = getTemplateById(templateId);
        if (!template) return;
        const count = template.placeholders.length;
        openConfirmDialog({
            eyebrow: 'Delete template',
            title: 'Delete \u201c' + displayName(template) + '\u201d?',
            message: 'The message text, ' + count + ' placeholder' + (count === 1 ? '' : 's') + ', and all sections will be removed from this browser. This can\u2019t be undone.',
            confirmLabel: 'Delete template',
            danger: true,
            onConfirm: function () { deleteTemplateById(templateId); }
        });
    }

    function exportTemplateMeta(template) {
        const placeholders = template.placeholders.length;
        const sections = template.sections.length;
        const parts = [placeholders + ' placeholder' + (placeholders === 1 ? '' : 's')];
        if (sections) parts.push(sections + ' section' + (sections === 1 ? '' : 's'));
        return parts.join(' \u00b7 ');
    }

    function confirmExportTemplate(template) {
        if (!template) return;
        openConfirmDialog({
            eyebrow: 'Export template',
            title: 'Export \u201c' + displayName(template) + '\u201d?',
            message: 'This downloads only this template as an unencrypted JSON file. Anyone who can open it can read its message text and placeholder settings.',
            confirmLabel: 'Export template',
            danger: false,
            onConfirm: function () { downloadBackup([template]); }
        });
    }

    function openExportPicker() {
        if (!storageReady || storageBroken || !library.templates.length) return;
        closeMenu(false);
        closePicker(false);
        closeTokenSuggestions();

        const sorted = getSortedTemplates();
        const selectedIds = new Set(sorted.map(function (template) { return template.id; }));
        const body = [];

        body.push(createEl('p', 'tf-dialog-text', 'Choose the templates to include. The downloaded JSON file is not encrypted \u2014 anyone who can open it can read the selected templates.'));

        const toolbar = createEl('div', 'export-toolbar');
        const countLabel = createEl('span', 'export-count');
        countLabel.setAttribute('aria-live', 'polite');
        const toolbarActions = createEl('div', 'export-toolbar__actions');
        const allBtn = createEl('button', 'tf-text-btn', 'Select all');
        allBtn.type = 'button';
        const noneBtn = createEl('button', 'tf-text-btn', 'Clear');
        noneBtn.type = 'button';
        toolbarActions.append(allBtn, noneBtn);
        toolbar.append(countLabel, toolbarActions);
        body.push(toolbar);

        const list = createEl('div', 'export-list');
        const inputs = new Map();
        sorted.forEach(function (template) {
            const row = createEl('label', 'tf-check export-row');
            const input = createEl('input');
            input.type = 'checkbox';
            input.checked = true;
            input.dataset.exportTemplateId = template.id;
            const box = createEl('span', 'tf-check__box');
            box.setAttribute('aria-hidden', 'true');
            const text = createEl('span', 'tf-check__text export-row__text');
            text.append(
                createEl('strong', 'export-row__name', displayName(template)),
                createEl('small', 'export-row__meta', exportTemplateMeta(template))
            );
            row.append(input, box, text);
            input.addEventListener('change', function () {
                if (input.checked) selectedIds.add(template.id);
                else selectedIds.delete(template.id);
                refresh();
            });
            list.appendChild(row);
            inputs.set(template.id, input);
        });
        body.push(list);

        let confirmBtn = null;
        function refresh() {
            sorted.forEach(function (template) {
                const input = inputs.get(template.id);
                if (input && input.parentElement) input.parentElement.classList.toggle('is-selected', input.checked);
            });
            countLabel.textContent = selectedIds.size + ' of ' + sorted.length + ' selected';
            if (confirmBtn) {
                confirmBtn.disabled = selectedIds.size === 0;
                confirmBtn.textContent = selectedIds.size ? 'Export (' + selectedIds.size + ')' : 'Export';
            }
        }

        allBtn.addEventListener('click', function () {
            inputs.forEach(function (input) { input.checked = true; });
            sorted.forEach(function (template) { selectedIds.add(template.id); });
            refresh();
        });
        noneBtn.addEventListener('click', function () {
            inputs.forEach(function (input) { input.checked = false; });
            selectedIds.clear();
            refresh();
        });

        openDialog({
            eyebrow: 'Backup',
            title: 'Export templates',
            body: body,
            actions: [
                { label: 'Cancel', kind: 'secondary', role: 'cancel' },
                {
                    label: 'Export',
                    kind: 'primary',
                    role: 'confirm',
                    onClick: function () {
                        const selected = library.templates.filter(function (template) { return selectedIds.has(template.id); });
                        if (!selected.length) return false;
                        downloadBackup(selected);
                    }
                }
            ],
            initialFocus: inputs.get(sorted[0].id) || 'cancel'
        });

        confirmBtn = els.dialogFoot.querySelector('[data-role="confirm"]');
        refresh();
    }

    function templateSlug(name) {
        return String(name || 'template').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'template';
    }

    function triggerJsonDownload(data, filename) {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function downloadBackup(templates) {
        const list = Array.isArray(templates) ? templates : [];
        if (!list.length) return;
        const documentData = C.serializeExportDocument(list);
        const filename = list.length === 1
            ? 'template-filler-' + templateSlug(list[0].name) + '.json'
            : 'template-filler-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        triggerJsonDownload(documentData, filename);
        const message = list.length === 1
            ? 'Exported 1 template. The file isn\u2019t encrypted.'
            : 'Exported ' + list.length + ' templates. The file isn\u2019t encrypted.';
        showToast(message, 'success');
    }

    function downloadBlankTemplate() {
        triggerJsonDownload(C.createBlankTemplateDocument(), 'template-filler-blank-template.json');
        showToast('Blank template downloaded. Fill it in, then upload it here.', 'success');
    }
    function makeImportExcerpt(text) {
        const trimmed = String(text || '').trim();
        if (!trimmed) return 'No message text.';
        const normalized = trimmed.replace(/\r\n/g, '\n');
        if (normalized.length <= 180) return normalized;
        return normalized.slice(0, 180).replace(/\s+$/, '') + '\u2026';
    }

    function buildImportDropZone() {
        const drop = createEl('button', 'import-drop');
        drop.type = 'button';
        drop.setAttribute('aria-label', 'Upload a template JSON file');

        const icon = createEl('span', 'import-drop__icon');
        icon.innerHTML = svgMarkup('upload', 18);
        drop.append(
            icon,
            createEl('span', 'import-drop__title', 'Drop a template JSON file here, or click to choose one'),
            createEl('span', 'import-drop__hint', 'Accepts one template object or an array. Old export files still work.')
        );

        drop.addEventListener('click', pickImportFile);
        drop.addEventListener('dragover', function (event) {
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
            drop.classList.add('is-dragover');
        });
        drop.addEventListener('dragleave', function () {
            drop.classList.remove('is-dragover');
        });
        drop.addEventListener('drop', function (event) {
            event.preventDefault();
            event.stopPropagation();
            drop.classList.remove('is-dragover');
            const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
            if (file) loadImportFile(file);
        });
        return drop;
    }

    function buildImportGuide() {
        const details = createEl('details', 'import-guide');
        details.appendChild(createEl('summary', null, 'File format reference'));

        const wrap = createEl('div', 'import-guide__body');
        wrap.appendChild(createEl('p', null, 'A file can be one template object or an array of them.'));

        const fields = createEl('p');
        fields.append(
            document.createTextNode('Template fields: '),
            createEl('code', null, 'name'),
            document.createTextNode(', '),
            createEl('code', null, 'text'),
            document.createTextNode(', optional '),
            createEl('code', null, 'sections'),
            document.createTextNode(' (section names), and '),
            createEl('code', null, 'placeholders'),
            document.createTextNode(' (a list).')
        );
        wrap.appendChild(fields);

        const placeholderFields = createEl('p');
        placeholderFields.append(
            document.createTextNode('Placeholder fields: '),
            createEl('code', null, 'label'),
            document.createTextNode(', '),
            createEl('code', null, 'type'),
            document.createTextNode(' ('),
            createEl('code', null, 'text'),
            document.createTextNode(', '),
            createEl('code', null, 'date'),
            document.createTextNode(', '),
            createEl('code', null, 'time'),
            document.createTextNode(', '),
            createEl('code', null, 'datetime'),
            document.createTextNode('). Optional: '),
            createEl('code', null, 'format'),
            document.createTextNode(' for date/time fields, '),
            createEl('code', null, 'options'),
            document.createTextNode(' (two or more labels for fixed choices), '),
            createEl('code', null, 'allowEmpty'),
            document.createTextNode(' (true/false), and '),
            createEl('code', null, 'section'),
            document.createTextNode(' (a section name).')
        );
        wrap.appendChild(placeholderFields);

        const example =
            '{\n' +
            '  "name": "My template",\n' +
            '  "text": "Hello {{Name}},",\n' +
            '  "sections": ["Details"],\n' +
            '  "placeholders": [\n' +
            '    { "label": "Name", "type": "text", "section": "Details" }\n' +
            '  ]\n' +
            '}';
        wrap.appendChild(createEl('pre', null, example));
        details.appendChild(wrap);
        return details;
    }

    function buildImportFileBar() {
        const bar = createEl('div', 'import-filebar');
        const icon = createEl('span', 'import-filebar__icon');
        icon.innerHTML = svgMarkup('file', 15);
        const name = createEl('span', 'import-filebar__name', importState && importState.fileName ? importState.fileName : 'Selected file');
        name.title = name.textContent;
        const change = createEl('button', 'tf-mini-btn', 'Change file');
        change.type = 'button';
        change.addEventListener('click', pickImportFile);
        bar.append(icon, name, change);
        return bar;
    }

    function buildImportCard(entry) {
        const result = entry.result;
        const raw = (entry.raw && typeof entry.raw === 'object') ? entry.raw : {};
        const nameText = (result.template && result.template.name) || entry.displayName || 'Untitled template';
        const isSelected = !!(result.ok && entry.selected);

        const card = createEl('div', 'import-card' + (result.ok ? '' : ' is-invalid') + (isSelected ? ' is-selected' : ''));
        card.dataset.importIndex = String(entry.index);

        const check = createEl('label', 'tf-check import-card__check');
        const input = createEl('input');
        input.type = 'checkbox';
        input.checked = isSelected;
        input.disabled = !result.ok;
        input.dataset.importIndex = String(entry.index);
        input.setAttribute('aria-label', 'Import ' + nameText);
        const box = createEl('span', 'tf-check__box');
        box.setAttribute('aria-hidden', 'true');
        const title = createEl('span', 'tf-check__text import-card__title');
        title.appendChild(createEl('strong', 'import-card__name', nameText));

        const metaParts = [];
        if (result.ok) {
            const placeholderCount = result.template.placeholders.length;
            const sectionCount = result.template.sections.length;
            metaParts.push(placeholderCount + ' placeholder' + (placeholderCount === 1 ? '' : 's'));
            if (sectionCount) metaParts.push(sectionCount + ' section' + (sectionCount === 1 ? '' : 's'));
        } else {
            metaParts.push('Needs fixing');
        }
        title.appendChild(createEl('small', 'import-card__meta', metaParts.join(' \u00b7 ')));
        check.append(input, box, title);
        card.appendChild(check);

        const rawText = typeof raw.text === 'string' ? raw.text : '';
        const preview = createEl('p', 'import-card__preview' + (rawText.trim() ? '' : ' is-empty'), makeImportExcerpt(rawText));
        card.appendChild(preview);

        if (result.ok && result.template.placeholders.length) {
            const chips = createEl('div', 'import-card__labels');
            result.template.placeholders.forEach(function (placeholder) {
                chips.appendChild(createEl('span', 'import-chip', '{{' + placeholder.label + '}}'));
            });
            card.appendChild(chips);
        }

        if (result.errors.length || result.warnings.length) {
            const notes = createEl('ul', 'import-notes');
            result.errors.forEach(function (message) {
                notes.appendChild(createEl('li', 'import-note import-note--error', message));
            });
            result.warnings.forEach(function (message) {
                notes.appendChild(createEl('li', 'import-note import-note--warning', message));
            });
            card.appendChild(notes);
        }

        return card;
    }

    function updateImportFooter() {
        if (!els.imImport) return;
        const state = importState;
        const canImport = !!(state && !state.loading && !state.fatalError && Array.isArray(state.entries) && state.entries.length);
        if (!canImport) {
            els.imImport.hidden = true;
            els.imImport.disabled = true;
            return;
        }
        const count = state.entries.filter(function (entry) { return entry.result.ok && entry.selected; }).length;
        els.imImport.hidden = false;
        els.imImport.disabled = count === 0;
        els.imImport.textContent = 'Import selected (' + count + ')';
    }

    function renderImportModal() {
        if (!els.imBody) return;
        els.imBody.replaceChildren();
        const state = importState;

        if (!state) {
            els.imBody.append(buildImportDropZone(), buildImportGuide());
            updateImportFooter();
            return;
        }

        els.imBody.appendChild(buildImportFileBar());

        if (state.loading) {
            els.imBody.appendChild(createEl('p', 'import-loading', 'Reading file\u2026'));
            updateImportFooter();
            return;
        }

        if (state.fatalError) {
            els.imBody.appendChild(createEl('div', 'import-error-box', state.fatalError));
            els.imBody.appendChild(createEl('p', 'tf-hint', 'Check the file, or download the blank template below and fill it in.'));
            els.imBody.appendChild(buildImportDropZone());
            updateImportFooter();
            return;
        }

        const entries = state.entries;
        const validCount = entries.filter(function (entry) { return entry.result.ok; }).length;
        const invalidCount = entries.length - validCount;

        const summary = createEl('p', 'import-summary');
        summary.append(
            createEl('strong', null, entries.length + ' template' + (entries.length === 1 ? '' : 's') + ' found'),
            document.createTextNode(' \u00b7 ' + validCount + ' ready to import' + (invalidCount ? ' \u00b7 ' + invalidCount + ' need' + (invalidCount === 1 ? 's' : '') + ' fixing' : ''))
        );
        els.imBody.appendChild(summary);

        if (state.legacy) {
            els.imBody.appendChild(createEl('p', 'import-summary import-summary--legacy', 'Old export format detected \u2014 these templates can still be imported.'));
        }

        const list = createEl('div', 'import-list');
        entries.forEach(function (entry) {
            list.appendChild(buildImportCard(entry));
        });
        els.imBody.appendChild(list);
        els.imBody.appendChild(buildImportGuide());
        updateImportFooter();
    }

    function openImportModal() {
        if (!storageReady || storageBroken) return;
        closeMenu(false);
        closePicker(false);
        closeTokenSuggestions();
        importLoadSeq += 1;
        importState = null;
        renderImportModal();
        openModal(els.importModal, {
            initialFocus: els.imBody.querySelector('.import-drop') || els.imClose,
            onRequestClose: closeImportModal
        });
    }

    function closeImportModal() {
        importState = null;
        importLoadSeq += 1;
        closeModal();
    }

    function pickImportFile() {
        if (!storageReady || storageBroken) return;
        els.importFile.value = '';
        els.importFile.click();
    }

    async function loadImportFile(file) {
        if (!file || !storageReady || storageBroken) return;
        const loadId = ++importLoadSeq;

        if (file.size > 6 * 1024 * 1024) {
            importState = { fileName: file.name, loading: false, fatalError: 'That file is too large to import (limit 6 MB).', entries: [], legacy: false };
            renderImportModal();
            return;
        }

        importState = { fileName: file.name, loading: true, fatalError: null, entries: [], legacy: false };
        renderImportModal();

        let text;
        try {
            text = await file.text();
        } catch (err) {
            console.error(err);
            if (loadId !== importLoadSeq) return;
            importState = { fileName: file.name, loading: false, fatalError: 'Couldn\u2019t read that file.', entries: [], legacy: false };
            renderImportModal();
            return;
        }
        if (loadId !== importLoadSeq) return;

        let data;
        try {
            data = JSON.parse(text);
        } catch (err) {
            importState = { fileName: file.name, loading: false, fatalError: 'That file isn\u2019t valid JSON.', entries: [], legacy: false };
            renderImportModal();
            return;
        }

        const documentResult = C.parseImportDocument(data);
        if (!documentResult.ok) {
            importState = { fileName: file.name, loading: false, fatalError: documentResult.error, entries: [], legacy: false };
            renderImportModal();
            return;
        }

        const entries = documentResult.entries.map(function (entry, index) {
            const result = C.parseImportEntry(entry);
            const raw = (entry.raw && typeof entry.raw === 'object') ? entry.raw : null;
            const displayName = (raw && typeof raw.name === 'string' && raw.name.trim()) ? raw.name.trim() : 'Untitled template';
            return {
                index: index,
                raw: entry.raw,
                legacy: entry.legacy,
                result: result,
                selected: result.ok,
                displayName: displayName
            };
        });

        importState = {
            fileName: file.name,
            loading: false,
            fatalError: null,
            legacy: documentResult.legacy || entries.some(function (entry) { return entry.legacy; }),
            entries: entries
        };
        renderImportModal();
    }

    function onImportFileChange(event) {
        const input = event.target;
        const file = input.files && input.files[0];
        input.value = '';
        if (!file || !storageReady || storageBroken) return;
        if (activeModal !== els.importModal) openImportModal();
        loadImportFile(file);
    }

    function onImportBodyChange(event) {
        const input = event.target;
        if (!(input instanceof HTMLInputElement) || input.dataset.importIndex === undefined || !importState || !importState.entries) return;
        const index = Number(input.dataset.importIndex);
        const entry = importState.entries[index];
        if (!entry || !entry.result.ok) return;
        entry.selected = input.checked === true;
        const card = input.closest('.import-card');
        if (card) card.classList.toggle('is-selected', entry.selected);
        updateImportFooter();
    }

    function importSelectedFromModal() {
        if (!importState || importState.loading || importState.fatalError || !importState.entries) return;
        const chosen = importState.entries.filter(function (entry) { return entry.result.ok && entry.selected; });
        if (!chosen.length) {
            updateImportFooter();
            return;
        }
        const invalidCount = importState.entries.filter(function (entry) { return !entry.result.ok; }).length;

        closeImportModal();
        flushSave();

        const imported = [];
        chosen.forEach(function (entry) {
            const source = entry.result.template;
            const copy = C.cloneTemplateWithNewIds(source);
            copy.name = C.uniqueName(source.name, ' (imported)', library.templates.concat(imported));
            const now = Date.now();
            copy.createdAt = now;
            copy.updatedAt = now;
            imported.push(copy);
            library.templates.push(copy);
        });

        library.activeTemplateId = imported[0].id;
        viewMode = 'fill';
        activeFieldId = null;
        editCollapsed.clear();
        mobilePane = getMobilePaneForTemplate(imported[0]);
        clearRailSearch();
        closeRail({ silent: true });
        scheduleSave();
        renderApp();
        resetPageScrollIfMobile();

        let message = 'Imported ' + imported.length + ' template' + (imported.length === 1 ? '' : 's') + '.';
        if (invalidCount) message += ' ' + invalidCount + ' entr' + (invalidCount === 1 ? 'y was' : 'ies were') + ' skipped.';
        showToast(message, 'success');
    }
    function confirmResetStorage() {
        openConfirmDialog({
            eyebrow: 'Storage',
            title: 'Reset local data?',
            message: 'This permanently deletes the encrypted templates stored in this browser. It can\u2019t be undone.',
            confirmLabel: 'Reset local data',
            danger: true,
            onConfirm: function () { resetLocalData(); }
        });
    }

    async function resetLocalData() {
        try {
            if (db) {
                db.close();
                db = null;
            }
        } catch (err) { /* ignore */ }
        await deleteDatabase();
        window.location.reload();
    }

    // ==================== Section actions ====================

    const MAX_SECTIONS_UI = 60;

    function promptNewSection() {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'edit') return;
        if (template.sections.length >= MAX_SECTIONS_UI) {
            showToast('You\u2019ve reached the limit of ' + MAX_SECTIONS_UI + ' sections.', 'error');
            return;
        }
        openTextDialog({
            eyebrow: 'Placeholders',
            title: 'Add section',
            message: 'Sections group placeholders in the fill form. They don\u2019t change the message text.',
            label: 'Section name',
            value: '',
            placeholder: 'e.g. Meeting details',
            confirmLabel: 'Add section',
            maxlength: C.MAX_SECTION_NAME,
            validate: function (raw) {
                if (!raw) return 'Enter a section name.';
                const lower = raw.toLowerCase();
                if (template.sections.some(function (s) { return s.name.toLowerCase() === lower; })) return 'A section with that name already exists.';
                return '';
            },
            onSave: function (raw) {
                const section = { id: C.genId('s'), name: raw.slice(0, C.MAX_SECTION_NAME) };
                template.sections.push(section);
                editCollapsed.delete(section.id);
                touchTemplate(template);
                renderOutline();
                scheduleSave();
                const body = els.viewRoot.querySelector('#outline-body');
                if (body) body.scrollTop = body.scrollHeight;
            }
        });
    }

    function renameSectionDialog(sectionId) {
        const template = getActiveTemplate();
        if (!template) return;
        const section = template.sections.find(function (s) { return s.id === sectionId; });
        if (!section) return;
        openTextDialog({
            eyebrow: 'Section',
            title: 'Rename section',
            label: 'Section name',
            value: section.name,
            confirmLabel: 'Save name',
            maxlength: C.MAX_SECTION_NAME,
            validate: function (raw) {
                if (!raw) return 'Enter a section name.';
                const lower = raw.toLowerCase();
                if (template.sections.some(function (s) { return s.id !== sectionId && s.name.toLowerCase() === lower; })) return 'A section with that name already exists.';
                return '';
            },
            onSave: function (raw) {
                const name = raw.slice(0, C.MAX_SECTION_NAME);
                if (section.name === name) return;
                section.name = name;
                touchTemplate(template);
                renderOutline();
                scheduleSave();
            }
        });
    }

    function deleteSectionConfirm(sectionId) {
        const template = getActiveTemplate();
        if (!template) return;
        const section = template.sections.find(function (s) { return s.id === sectionId; });
        if (!section) return;
        const count = template.placeholders.filter(function (p) { return p.sectionId === sectionId; }).length;
        openConfirmDialog({
            eyebrow: 'Delete section',
            title: 'Delete \u201c' + section.name + '\u201d?',
            message: count > 0
                ? count + ' placeholder' + (count === 1 ? '' : 's') + ' in this section will move to Ungrouped. The message text won\u2019t change.'
                : 'This section is empty. Deleting it only removes the group.',
            confirmLabel: 'Delete section',
            danger: true,
            onConfirm: function () {
                template.placeholders.forEach(function (p) {
                    if (p.sectionId === sectionId) p.sectionId = null;
                });
                template.sections = template.sections.filter(function (s) { return s.id !== sectionId; });
                editCollapsed.delete(sectionId);
                touchTemplate(template);
                renderOutline();
                scheduleSave();
            }
        });
    }

    function focusOutlineToggle(key) {
        const toggles = els.viewRoot.querySelectorAll('.outline-toggle');
        for (let i = 0; i < toggles.length; i++) {
            if (toggles[i].dataset.sectionKey === key) {
                toggles[i].focus({ preventScroll: true });
                return;
            }
        }
    }

    function moveSection(sectionId, direction) {
        const template = getActiveTemplate();
        if (!template) return;
        const index = template.sections.findIndex(function (s) { return s.id === sectionId; });
        const target = index + direction;
        if (index < 0 || target < 0 || target >= template.sections.length) return;
        const temp = template.sections[index];
        template.sections[index] = template.sections[target];
        template.sections[target] = temp;
        touchTemplate(template);
        renderOutline();
        scheduleSave();
        focusOutlineToggle(sectionId);
    }

    function toggleOutlineSection(key) {
        if (editCollapsed.has(key)) editCollapsed.delete(key);
        else editCollapsed.add(key);
        renderOutline();
        focusOutlineToggle(key);
    }

    function toggleFillSection(sectionId) {
        const template = getActiveTemplate();
        if (!template) return;
        const key = template.id + ':' + sectionId;
        const collapsed = !fillCollapsed.has(key);
        if (collapsed) fillCollapsed.add(key);
        else fillCollapsed.delete(key);

        const sections = els.viewRoot.querySelectorAll('.tf-section');
        for (let i = 0; i < sections.length; i++) {
            const section = sections[i];
            if (section.dataset.sectionId !== sectionId) continue;
            const head = section.querySelector('.tf-section__head');
            const body = section.querySelector('.tf-section__body');
            if (head) head.setAttribute('aria-expanded', String(!collapsed));
            if (body) body.hidden = collapsed;
            break;
        }
    }

    // ==================== View events ====================

    function onViewClick(event) {
        const target = event.target;
        if (!(target instanceof Element)) return;

        const suggestion = target.closest('.tf-suggest__item');
        if (suggestion) {
            if (tokenSuggest) acceptTokenSuggestion(Number(suggestion.dataset.index));
            return;
        }

        const pickerTrigger = target.closest('.tf-picker-trigger');
        if (pickerTrigger) {
            const fieldId = pickerTrigger.dataset.fieldId;
            if (pickerState && pickerState.fieldId === fieldId) closePicker(true);
            else openPicker(fieldId);
            return;
        }

        const pin = target.closest('.pin');
        if (pin) {
            focusField(pin.dataset.fieldId);
            return;
        }

        const actionEl = target.closest('[data-action]');
        if (!actionEl) return;
        const action = actionEl.dataset.action;

        if (action === 'toggle-fill-section') {
            toggleFillSection(actionEl.dataset.sectionId);
            return;
        }
        if (action === 'mobile-pane') {
            setMobilePane(actionEl.dataset.pane);
            return;
        }
        if (action === 'jump-field') {
            focusField(actionEl.dataset.fieldId);
            return;
        }
        if (action === 'clear-field') {
            clearField(actionEl.dataset.fieldId);
            return;
        }
        if (action === 'go-edit') {
            startEditing();
            return;
        }
        if (action === 'empty-new') {
            createNewTemplate();
            return;
        }
        if (action === 'empty-example') {
            loadExample();
            return;
        }
        if (action === 'reset-storage') {
            confirmResetStorage();
            return;
        }

        // Edit view actions.
        if (action === 'add-section') {
            promptNewSection();
            return;
        }
        if (action === 'add-placeholder') {
            openPlaceholderModal({ mode: 'add', sectionId: '' });
            return;
        }
        if (action === 'add-to-section') {
            openPlaceholderModal({ mode: 'add', sectionId: actionEl.dataset.sectionId || '' });
            return;
        }
        if (action === 'rename-section') {
            renameSectionDialog(actionEl.dataset.sectionId);
            return;
        }
        if (action === 'delete-section') {
            deleteSectionConfirm(actionEl.dataset.sectionId);
            return;
        }
        if (action === 'move-section-up') {
            moveSection(actionEl.dataset.sectionId, -1);
            return;
        }
        if (action === 'move-section-down') {
            moveSection(actionEl.dataset.sectionId, 1);
            return;
        }
        if (action === 'toggle-outline-section') {
            toggleOutlineSection(actionEl.dataset.sectionKey);
            return;
        }
        if (action === 'edit-placeholder') {
            openPlaceholderModal({ mode: 'edit', id: actionEl.dataset.phId });
            return;
        }
        if (action === 'insert-placeholder') {
            if (suppressBadgeClick) {
                suppressBadgeClick = false;
                return;
            }
            const template = getActiveTemplate();
            if (!template) return;
            const placeholder = template.placeholders.find(function (p) { return p.id === actionEl.dataset.phId; });
            if (placeholder) insertPlaceholderToken(placeholder);
            return;
        }
        if (action === 'create-from-token') {
            openPlaceholderModal({ mode: 'newFromToken', label: actionEl.dataset.label || '' });
        }
    }

    function onViewInput(event) {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;

        if (target.id === 'template-text') {
            handleEditorTypingInput(event);
            return;
        }
        if (target.classList.contains('tf-input') && target.dataset.fieldId) {
            updateFieldValue(target.dataset.fieldId, target.value);
        }
    }

    function onViewChange(event) {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;

        if (target.id === 'pins-toggle') {
            showPins = target.checked === true;
            renderPreview();
            return;
        }
        if (target.dataset.fieldId && (target.tagName === 'SELECT' || target.type === 'radio' || target.classList.contains('tf-input'))) {
            updateFieldValue(target.dataset.fieldId, target.value);
        }
    }

    function onViewFocusIn(event) {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;

        if (target.id === 'template-text') {
            editorTouched = true;
            return;
        }
        if (target.matches('input[data-field-id], select[data-field-id], textarea[data-field-id], button.tf-picker-trigger[data-field-id]')) {
            const field = target.closest('.tf-field');
            if (field) setActiveField(field.dataset.fieldId);
        }
    }

    // ==================== Badge drag and drop ====================

    function onViewDragStart(event) {
        if (viewMode !== 'edit') return;
        const target = event.target;
        const badge = target instanceof Element ? target.closest('.ph-badge') : null;
        if (!badge) return;
        const template = getActiveTemplate();
        if (!template) return;
        const placeholder = template.placeholders.find(function (p) { return p.id === badge.dataset.phId; });
        if (!placeholder) return;

        const token = '{{' + placeholder.label + '}}';
        dragDropToken = token;
        dragDropOffset = null;
        hideDropCaretIndicator();
        if (event.dataTransfer) {
            event.dataTransfer.setData('text/plain', token);
            event.dataTransfer.effectAllowed = 'copy';
        }
        badge.classList.add('is-dragging');
    }

    function onViewDragEnd(event) {
        const target = event.target;
        const badge = target instanceof Element ? target.closest('.ph-badge') : null;
        if (badge) badge.classList.remove('is-dragging');
        els.viewRoot.querySelectorAll('.ph-badge.is-dragging').forEach(function (b) { b.classList.remove('is-dragging'); });
        clearDragState();
        suppressBadgeClick = true;
        setTimeout(function () { suppressBadgeClick = false; }, 140);
    }

    function onViewDragOver(event) {
        if (viewMode !== 'edit') return;
        const target = event.target;
        if (!(target instanceof HTMLElement) || target.id !== 'template-text') return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
        target.classList.add('is-dragover');

        if (dragDropToken) {
            const offset = getTextareaCaretFromPoint(target, event.clientX, event.clientY);
            if (offset === null) {
                dragDropOffset = null;
                hideDropCaretIndicator();
            } else {
                dragDropOffset = offset;
                showDropCaretIndicator(target, offset);
            }
        }
    }

    function onViewDragLeave(event) {
        const target = event.target;
        if (target instanceof HTMLElement && target.id === 'template-text') {
            target.classList.remove('is-dragover');
            dragDropOffset = null;
            hideDropCaretIndicator();
        }
    }

    function getTextareaCaretFromPoint(textarea, clientX, clientY) {
        const doc = document;
        const hasCaretPosition = typeof doc.caretPositionFromPoint === 'function';
        const hasCaretRange = typeof doc.caretRangeFromPoint === 'function';
        if (!hasCaretPosition && !hasCaretRange) return null;

        const rect = textarea.getBoundingClientRect();
        const computed = window.getComputedStyle(textarea);
        const mirror = document.createElement('div');
        mirror.setAttribute('aria-hidden', 'true');
        mirror.style.cssText = [
            'position: fixed',
            'left: ' + (rect.left + textarea.clientLeft) + 'px',
            'top: ' + (rect.top + textarea.clientTop) + 'px',
            'width: ' + textarea.clientWidth + 'px',
            'height: ' + textarea.clientHeight + 'px',
            'box-sizing: border-box',
            'margin: 0',
            'border: 0',
            'padding: ' + computed.padding,
            'font-family: ' + computed.fontFamily,
            'font-size: ' + computed.fontSize,
            'font-weight: ' + computed.fontWeight,
            'font-style: ' + computed.fontStyle,
            'line-height: ' + computed.lineHeight,
            'letter-spacing: ' + computed.letterSpacing,
            'text-align: ' + computed.textAlign,
            'text-transform: none',
            'text-indent: 0',
            'white-space: pre-wrap',
            'overflow-wrap: break-word',
            'word-break: ' + computed.wordBreak,
            'tab-size: ' + computed.tabSize,
            'overflow: hidden',
            'opacity: 0',
            'pointer-events: auto',
            'z-index: 2147483647',
            'color: #000',
            'background: #fff'
        ].join(';') + ';';
        const textNode = document.createTextNode(textarea.value);
        mirror.appendChild(textNode);
        document.body.appendChild(mirror);
        mirror.scrollTop = textarea.scrollTop;

        let offset = null;
        try {
            if (hasCaretPosition) {
                const pos = doc.caretPositionFromPoint(clientX, clientY);
                if (pos && (pos.offsetNode === textNode || mirror.contains(pos.offsetNode))) {
                    offset = pos.offsetNode === textNode ? pos.offset : (pos.offset === 0 ? 0 : textarea.value.length);
                }
            } else {
                const range = doc.caretRangeFromPoint(clientX, clientY);
                if (range && (range.startContainer === textNode || mirror.contains(range.startContainer))) {
                    offset = range.startContainer === textNode ? range.startOffset : (range.startOffset === 0 ? 0 : textarea.value.length);
                }
            }
        } catch (err) {
            offset = null;
        }
        mirror.remove();

        if (offset === null || !Number.isFinite(offset)) return null;
        return Math.max(0, Math.min(offset, textarea.value.length));
    }

    function onViewDrop(event) {
        const target = event.target;
        if (viewMode !== 'edit' || !(target instanceof HTMLElement) || target.id !== 'template-text') return;
        target.classList.remove('is-dragover');

        const transfer = event.dataTransfer;
        if (!transfer) {
            clearDragState();
            return;
        }
        const droppedText = transfer.getData('text/plain');
        if (!droppedText) {
            clearDragState();
            return;
        }

        // Insert the dropped text ourselves so dropping works consistently across browsers.
        event.preventDefault();
        const indicatorOffset = dragDropOffset;
        hideDropCaretIndicator();
        const start = indicatorOffset !== null ? indicatorOffset : getTextareaCaretFromPoint(target, event.clientX, event.clientY);
        const length = target.value.length;
        const offset = start === null ? Math.max(0, Math.min(target.selectionStart == null ? length : target.selectionStart, length)) : start;
        target.focus({ preventScroll: true });
        target.setRangeText(droppedText, offset, offset, 'end');
        editorTouched = true;
        const caret = offset + droppedText.length;
        handleEditorInput();
        try { target.setSelectionRange(caret, caret); } catch (err) { /* ignore */ }
        clearDragState();
    }

    // ==================== Rail / menu / global events ====================

    function onRailListClick(event) {
        const target = event.target;
        if (!(target instanceof Element)) return;

        const menuTrigger = target.closest('[data-action="template-menu"]');
        if (menuTrigger) {
            event.stopPropagation();
            openTemplateMenu(menuTrigger, menuTrigger.dataset.templateId);
            return;
        }
        const openBtn = target.closest('[data-action="open-template"]');
        if (openBtn) {
            closeMenu(false);
            openTemplate(openBtn.dataset.templateId);
        }
    }

    function onTemplateMenuClick(event) {
        const target = event.target;
        if (!(target instanceof Element) || !activeMenu) return;
        const item = target.closest('[data-menu-action]');
        if (!item) return;
        const action = item.dataset.menuAction;
        const templateId = activeMenu.templateId;
        closeMenu(true);

        if (action === 'rename') renameTemplateDialog(templateId);
        else if (action === 'duplicate') duplicateTemplate(templateId);
        else if (action === 'export') {
            const template = getTemplateById(templateId);
            if (template) confirmExportTemplate(template);
        } else if (action === 'delete') confirmDeleteTemplate(templateId);
    }

    function onTemplateMenuKeyDown(event) {
        if (!activeMenu) return;
        const items = Array.from(els.templateMenu.querySelectorAll('.tf-menu__item'));
        if (!items.length) return;
        const index = items.indexOf(document.activeElement);

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            items[(index + 1 + items.length) % items.length].focus();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            items[(index - 1 + items.length) % items.length].focus();
        } else if (event.key === 'Home') {
            event.preventDefault();
            items[0].focus();
        } else if (event.key === 'End') {
            event.preventDefault();
            items[items.length - 1].focus();
        } else if (event.key === 'Tab') {
            event.preventDefault();
            closeMenu(true);
        }
    }

    function onDocumentClick(event) {
        const target = event.target;

        if (pickerState) {
            const insidePicker = target instanceof Element && (pickerState.el.contains(target) || target.closest('.tf-picker-trigger'));
            if (!insidePicker) closePicker(false);
        }

        if (!activeMenu) return;
        if (target instanceof Element && (els.templateMenu.contains(target) || target.closest('[data-action="template-menu"]'))) return;
        closeMenu(false);
    }

    function onDocumentKeyDown(event) {
        if (activeModal) {
            if (event.key === 'Escape') {
                event.preventDefault();
                requestCloseModal();
                return;
            }
            if (event.key === 'Tab') {
                const focusable = getFocusable(activeModal);
                if (!focusable.length) {
                    event.preventDefault();
                    return;
                }
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (!activeModal.contains(document.activeElement)) {
                    event.preventDefault();
                    first.focus();
                } else if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
            return;
        }

        if (activeMenu) {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeMenu(true);
            }
            return;
        }

        if (els.app && els.app.classList.contains('rail-open') && event.key === 'Escape') {
            closeRail({ silent: true });
            if (els.railToggle) els.railToggle.focus({ preventScroll: true });
        }
    }

    function onWindowResize() {
        if (window.innerWidth > 1024 && els.app && els.app.classList.contains('rail-open')) {
            closeRail({ silent: true });
        }
        closeMenu(false);
        closeTokenSuggestions();
        closePicker(false);
        scheduleLayoutPins();
    }

    // ==================== Setup ====================

    function cacheEls() {
        els.app = document.getElementById('app');
        els.rail = document.getElementById('rail');
        els.railToggle = document.getElementById('rail-toggle');
        els.railClose = document.getElementById('rail-close');
        els.railScrim = document.getElementById('rail-scrim');
        els.railNew = document.getElementById('rail-new');
        els.railSearch = document.getElementById('rail-search');
        els.railList = document.getElementById('template-list');
        els.railNoResults = document.getElementById('rail-no-results');
        els.railImport = document.getElementById('rail-import');
        els.railExport = document.getElementById('rail-export');
        els.storageNote = document.getElementById('storage-note');
        els.storageNoteIcon = document.getElementById('storage-note-icon');
        els.storageNoteText = document.getElementById('storage-note-text');
        els.topbarTitle = document.getElementById('topbar-title');
        els.topbarActions = document.getElementById('topbar-actions');
        els.viewRoot = document.getElementById('view-root');
        els.importFile = document.getElementById('import-file');
        els.templateMenu = document.getElementById('template-menu');
        els.toast = document.getElementById('toast');

        els.placeholderModal = document.getElementById('placeholder-modal');
        els.pmForm = document.getElementById('placeholder-form');
        els.pmTitle = document.getElementById('pm-title');
        els.pmEyebrow = document.getElementById('pm-eyebrow');
        els.pmClose = document.getElementById('pm-close');
        els.pmLabel = document.getElementById('pm-label');
        els.pmTokenPreview = document.getElementById('pm-token-preview');
        els.pmLabelError = document.getElementById('pm-label-error');
        els.pmType = document.getElementById('pm-type');
        els.pmConfig = document.getElementById('pm-config');
        els.pmAllowEmpty = document.getElementById('pm-allow-empty');
        els.pmSection = document.getElementById('pm-section');
        els.pmFormError = document.getElementById('pm-form-error');
        els.pmDelete = document.getElementById('pm-delete');
        els.pmCancel = document.getElementById('pm-cancel');
        els.pmSave = document.getElementById('pm-save');

        els.dialogModal = document.getElementById('dialog-modal');
        els.dialogClose = document.getElementById('dialog-close');
        els.dialogEyebrow = document.getElementById('dialog-eyebrow');
        els.dialogTitle = document.getElementById('dialog-title');
        els.dialogBody = document.getElementById('dialog-body');
        els.dialogFoot = document.getElementById('dialog-foot');

        els.importModal = document.getElementById('import-modal');
        els.imBody = document.getElementById('im-body');
        els.imClose = document.getElementById('im-close');
        els.imCancel = document.getElementById('im-cancel');
        els.imImport = document.getElementById('im-import');
        els.imBlank = document.getElementById('im-blank');
    }

    function bindStaticEvents() {
        els.railToggle.addEventListener('click', openRail);
        els.railClose.addEventListener('click', function () {
            closeRail({ silent: true });
            els.railToggle.focus({ preventScroll: true });
        });
        els.railScrim.addEventListener('click', function () {
            closeRail({ silent: true });
            els.railToggle.focus({ preventScroll: true });
        });
        els.railNew.addEventListener('click', function () {
            closeRail({ silent: true });
            createNewTemplate();
        });
        els.railSearch.addEventListener('input', function () {
            railSearch = els.railSearch.value;
            renderTemplateList();
        });
        els.railList.addEventListener('click', onRailListClick);
        els.templateMenu.addEventListener('click', onTemplateMenuClick);
        els.templateMenu.addEventListener('keydown', onTemplateMenuKeyDown);
        els.railImport.addEventListener('click', openImportModal);
        els.importFile.addEventListener('change', onImportFileChange);
        els.railExport.addEventListener('click', openExportPicker);

        els.imClose.addEventListener('click', closeImportModal);
        els.imCancel.addEventListener('click', closeImportModal);
        els.imImport.addEventListener('click', importSelectedFromModal);
        els.imBlank.addEventListener('click', downloadBlankTemplate);
        els.imBody.addEventListener('change', onImportBodyChange);
        els.storageNote.addEventListener('click', openStorageInfoDialog);

        els.viewRoot.addEventListener('click', onViewClick);
        els.viewRoot.addEventListener('input', onViewInput);
        els.viewRoot.addEventListener('change', onViewChange);
        els.viewRoot.addEventListener('focusin', onViewFocusIn);
        els.viewRoot.addEventListener('dragstart', onViewDragStart);
        els.viewRoot.addEventListener('dragend', onViewDragEnd);
        els.viewRoot.addEventListener('dragover', onViewDragOver);
        els.viewRoot.addEventListener('dragleave', onViewDragLeave);
        els.viewRoot.addEventListener('drop', onViewDrop);
        els.viewRoot.addEventListener('keydown', onViewKeyDown);
        els.viewRoot.addEventListener('focusout', onViewFocusOut);
        els.viewRoot.addEventListener('mousedown', onViewMouseDown);

        els.pmForm.addEventListener('submit', onPmSubmit);
        els.pmClose.addEventListener('click', closePlaceholderModal);
        els.pmCancel.addEventListener('click', closePlaceholderModal);
        els.pmDelete.addEventListener('click', onPmDelete);
        els.pmLabel.addEventListener('input', onPmLabelInput);
        els.pmType.addEventListener('change', onPmTypeChange);
        els.pmConfig.addEventListener('click', onPmConfigClick);
        els.pmConfig.addEventListener('input', onPmConfigInput);
        els.pmConfig.addEventListener('change', onPmConfigChange);

        els.dialogClose.addEventListener('click', function () { requestCloseModal(); });

        els.placeholderModal.querySelectorAll('[data-modal-dismiss]').forEach(function (backdrop) {
            backdrop.addEventListener('click', requestCloseModal);
        });
        els.dialogModal.querySelectorAll('[data-modal-dismiss]').forEach(function (backdrop) {
            backdrop.addEventListener('click', requestCloseModal);
        });
        els.importModal.querySelectorAll('[data-modal-dismiss]').forEach(function (backdrop) {
            backdrop.addEventListener('click', requestCloseModal);
        });

        document.addEventListener('click', onDocumentClick);
        document.addEventListener('keydown', onDocumentKeyDown);
        window.addEventListener('resize', onWindowResize);
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'hidden') flushSave();
        });
        window.addEventListener('pagehide', function () { flushSave(); });
        window.addEventListener('scroll', function () {
            if (tokenSuggest) closeTokenSuggestions();
            if (pickerState) closePicker(false);
        }, { passive: true });

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(function () { scheduleLayoutPins(); }).catch(function () { /* ignore */ });
        }
    }

    async function init() {
        cacheEls();
        bindStaticEvents();

        const result = await initStorage();
        storageReady = true;

        if (!result.ok) {
            storageBroken = true;
            storageMode = 'error';
            cryptoKey = null;
            library = C.createEmptyLibrary();
        } else {
            storageBroken = false;
            storageMode = result.mode;
            library = result.library;
        }

        viewMode = 'fill';
        saveStatus = storageMode === 'memory' ? 'unsaved' : 'saved';
        const active = getActiveTemplate();
        mobilePane = active ? getMobilePaneForTemplate(active) : 'form';
        renderApp();
    }

    init().catch(function (err) {
        console.error('Template Filler failed to start.', err);
        storageReady = true;
        storageMode = 'memory';
        storageBroken = false;
        library = C.createEmptyLibrary();
        try { renderApp(); } catch (renderErr) { console.error(renderErr); }
        showToast('Something went wrong while starting Template Filler. Reload the page to try again.', 'error');
    });
})();