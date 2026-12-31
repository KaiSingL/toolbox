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
    const RAIL_PREF_KEY = 'template-filler:rail-collapsed';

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
        chevronRight: '<path d="m9 18 6-6-6-6"/>',
        table: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M3 9h18M3 15h18M9 3v18"/>'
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
    let railCollapsed = loadRailPref();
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
    let omState = null;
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

    function isDesktopRail() {
        return window.innerWidth > 1024;
    }

    function loadRailPref() {
        try {
            return window.localStorage.getItem(RAIL_PREF_KEY) === '1';
        } catch (err) {
            return false;
        }
    }

    function saveRailPref() {
        try {
            window.localStorage.setItem(RAIL_PREF_KEY, railCollapsed ? '1' : '0');
        } catch (err) {
            // Preference is best-effort only.
        }
    }

    function syncRailUi() {
        if (!els.app || !els.rail || !els.railToggle) return;
        const desktop = isDesktopRail();
        els.app.classList.toggle('rail-collapsed', desktop && railCollapsed);
        if (desktop) {
            els.app.classList.remove('rail-open');
            els.railScrim.hidden = true;
            els.rail.toggleAttribute('inert', railCollapsed);
            els.railToggle.setAttribute('aria-expanded', String(!railCollapsed));
            els.railToggle.setAttribute('aria-label', railCollapsed ? 'Expand template library' : 'Collapse template library');
            els.railToggle.title = railCollapsed ? 'Expand template list' : 'Collapse template list';
        } else {
            els.rail.removeAttribute('inert');
            els.railToggle.setAttribute('aria-expanded', String(els.app.classList.contains('rail-open')));
            els.railToggle.setAttribute('aria-label', 'Open template list');
            els.railToggle.title = 'Open template list';
        }
    }

    function onRailToggleClick() {
        if (isDesktopRail()) {
            railCollapsed = !railCollapsed;
            saveRailPref();
            syncRailUi();
            return;
        }
        openRail();
    }

    function openRail() {
        if (!els.app) return;
        els.app.classList.add('rail-open');
        els.railScrim.hidden = false;
        syncRailUi();
        window.setTimeout(function () {
            if (els.railClose && els.app.classList.contains('rail-open')) els.railClose.focus({ preventScroll: true });
        }, 30);
    }

    function closeRail() {
        if (!els.app) return;
        els.app.classList.remove('rail-open');
        els.railScrim.hidden = true;
        syncRailUi();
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

    function getSelectedRow(object, values) {
        if (!object || !object.rows) return null;
        const rowId = values ? values[object.id] : '';
        if (!rowId) return null;
        return object.rows.find(function (row) { return row.id === rowId; }) || null;
    }

    function computeMissing(template, layout, values) {
        const missingFields = [];
        const missingObjects = [];

        layout.fields.forEach(function (field) {
            if (field.kind === 'property') {
                const object = (template.objects || []).find(function (o) { return o.id === field.objectId; });
                const row = getSelectedRow(object, values);
                if (!row) return; // An unselected object is reported once below.
                const cell = row.cells && typeof row.cells[field.columnId] === 'string' ? row.cells[field.columnId] : '';
                if (!field.allowEmpty && C.getFilledText(field, cell) === null) missingFields.push(field);
            } else if (!field.allowEmpty && C.getFilledText(field, values[field.id] || '') === null) {
                missingFields.push(field);
            }
        });

        layout.groups.forEach(function (group) {
            group.objects.forEach(function (item) {
                if (!getSelectedRow(item.object, values) && !item.object.allowEmpty) missingObjects.push(item.object);
            });
        });

        return { missingFields: missingFields, missingObjects: missingObjects };
    }

    function countGroupMissing(group, values) {
        let count = 0;
        group.fields.forEach(function (field) {
            if (!field.allowEmpty && C.getFilledText(field, values[field.id] || '') === null) count += 1;
        });
        group.objects.forEach(function (item) {
            const row = getSelectedRow(item.object, values);
            if (row) {
                item.columns.forEach(function (field) {
                    const cell = row.cells && typeof row.cells[field.columnId] === 'string' ? row.cells[field.columnId] : '';
                    if (!field.allowEmpty && C.getFilledText(field, cell) === null) count += 1;
                });
            } else if (!item.object.allowEmpty) {
                count += 1;
            }
        });
        return count;
    }

    function buildObjectField(template, item, layout, values) {
        const object = item.object;
        const columns = item.columns;
        const block = createEl('div', 'tf-object-field');
        block.dataset.objectId = object.id;
        const firstFieldId = columns.length ? columns[0].id : '';
        const selectedRow = getSelectedRow(object, values);
        const selectedId = selectedRow ? selectedRow.id : '';

        const head = createEl('div', 'tf-object-field__head');
        head.appendChild(createEl('span', 'tf-object-field__title', object.name));
        head.appendChild(createEl('span', 'tf-field__flag' + (object.allowEmpty ? '' : ' tf-field__flag--required'), object.allowEmpty ? 'Optional object' : 'Required object'));
        block.appendChild(head);

        const rowWrap = createEl('div', 'field-control-row');
        if (!object.rows.length) {
            rowWrap.appendChild(createEl('div', 'tf-object-empty', 'No options in this object yet.'));
        } else if (object.rows.length <= 2) {
            const seg = createEl('div', 'segmented tf-object-picker');
            seg.setAttribute('role', 'radiogroup');
            seg.setAttribute('aria-label', object.name + ' options');
            object.rows.forEach(function (row) {
                const optionLabel = createEl('label', 'segmented__opt');
                const radio = createEl('input');
                radio.type = 'radio';
                radio.name = 'object-' + object.id;
                radio.value = row.id;
                radio.dataset.objectId = object.id;
                radio.dataset.firstField = firstFieldId;
                radio.checked = selectedId === row.id;
                optionLabel.append(radio, createEl('span', null, C.getObjectRowLabel(object, row)));
                seg.appendChild(optionLabel);
            });
            rowWrap.appendChild(seg);
        } else {
            const select = createEl('select', 'tf-select tf-object-picker');
            select.dataset.objectId = object.id;
            select.dataset.firstField = firstFieldId;
            select.setAttribute('aria-label', object.name + ' options');
            const placeholderOption = createEl('option', null, object.allowEmpty ? 'Select (optional)\u2026' : 'Select\u2026');
            placeholderOption.value = '';
            if (!object.allowEmpty) placeholderOption.disabled = true;
            placeholderOption.selected = !selectedId;
            select.appendChild(placeholderOption);
            object.rows.forEach(function (row) {
                const option = createEl('option', null, C.getObjectRowLabel(object, row));
                option.value = row.id;
                if (selectedId === row.id) option.selected = true;
                select.appendChild(option);
            });
            rowWrap.appendChild(select);
        }

        if (object.rows.length && object.allowEmpty) {
            const clear = createEl('button', 'tf-clear-btn tf-object-clear');
            clear.type = 'button';
            clear.dataset.action = 'clear-object';
            clear.dataset.objectId = object.id;
            clear.setAttribute('aria-label', 'Clear ' + object.name + ' selection');
            clear.title = 'Clear ' + object.name + ' selection';
            clear.innerHTML = svgMarkup('x', 12);
            clear.appendChild(createEl('span', null, 'Clear'));
            clear.hidden = !selectedId;
            rowWrap.appendChild(clear);
        }
        block.appendChild(rowWrap);

        const propsWrap = createEl('div', 'tf-object-props');
        columns.forEach(function (field) {
            const prop = createEl('div', 'tf-object-prop');
            prop.dataset.fieldId = field.id;
            prop.dataset.objectId = object.id;
            const number = createEl('span', 'tf-field__num', String(layout.numbers.get(field.id) || ''));
            number.setAttribute('aria-hidden', 'true');
            const label = createEl('span', 'tf-object-prop__label', field.name);
            const value = createEl('span', 'tf-object-prop__value is-empty', '\u2014');
            prop.append(number, label, value);
            propsWrap.appendChild(prop);
        });
        block.appendChild(propsWrap);
        return block;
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

        function fillGroupItems(parent, group) {
            group.fields.forEach(function (field) {
                parent.appendChild(buildField(field, fill.numbers.get(field.id), values[field.id] || ''));
            });
            group.objects.forEach(function (item) {
                parent.appendChild(buildObjectField(template, item, fill, values));
            });
        }

        fill.groups.forEach(function (group) {
            if (group.sectionId === null) {
                if (hasSections) container.appendChild(createEl('p', 'form-plain-label', 'Details'));
                const wrap = createEl('div', 'ungrouped-fields');
                fillGroupItems(wrap, group);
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
            const numberedCount = group.fields.length + group.objects.reduce(function (sum, item) { return sum + item.columns.length; }, 0);
            const count = createEl('span', 'tf-section__count', String(numberedCount));
            head.append(chevron, name, missing, count);

            const body = createEl('div', 'tf-section__body');
            body.id = 'fill-section-' + group.sectionId;
            body.hidden = collapsed;
            fillGroupItems(body, group);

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
        const fill = C.getFormLayout(template, info.usedIds);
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

    function updateObjectValue(objectId, rowId) {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const values = getValues(template.id);
        values[objectId] = typeof rowId === 'string' ? rowId : '';
        refreshFillOutputs();
    }

    function clearObjectSelection(objectId) {
        const template = getActiveTemplate();
        if (!template) return;
        const values = getValues(template.id);
        values[objectId] = '';
        const block = els.viewRoot.querySelector('.tf-object-field[data-object-id="' + cssEscape(objectId) + '"]');
        if (block) {
            block.querySelectorAll('input[type="radio"]').forEach(function (radio) { radio.checked = false; });
            const select = block.querySelector('select');
            if (select) select.value = '';
            const clear = block.querySelector('.tf-object-clear');
            if (clear) clear.hidden = true;
        }
        refreshFillOutputs();
        focusObjectSelector(objectId);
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
        const fill = C.getFormLayout(template, info.usedIds);
        const values = getValues(template.id);

        let required = 0;
        let requiredFilled = 0;
        fill.groups.forEach(function (group) {
            group.fields.forEach(function (field) {
                if (field.allowEmpty) return;
                required += 1;
                if (C.getFilledText(field, values[field.id] || '') !== null) requiredFilled += 1;
            });
            group.objects.forEach(function (item) {
                if (item.object.allowEmpty) return;
                required += 1;
                if (getSelectedRow(item.object, values)) requiredFilled += 1;
            });
        });

        const progress = els.viewRoot.querySelector('#form-progress');
        if (progress) {
            if (!fill.fields.length) progress.textContent = '';
            else if (required) progress.textContent = requiredFilled + ' of ' + required + ' required filled';
            else progress.textContent = fill.fields.length + ' optional field' + (fill.fields.length === 1 ? '' : 's');
        }

        const sections = els.viewRoot.querySelectorAll('.tf-section');
        sections.forEach(function (section) {
            const sectionId = section.dataset.sectionId;
            const group = fill.groups.find(function (g) { return g.sectionId === sectionId; });
            const missingCount = group ? countGroupMissing(group, values) : 0;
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
        const catalog = C.getFieldCatalog(template);

        els.viewRoot.querySelectorAll('.tf-field').forEach(function (fieldEl) {
            const field = catalog.byId.get(fieldEl.dataset.fieldId);
            if (!field) return;
            const formatted = C.getFilledText(field, values[field.id] || '');

            const clearBtn = fieldEl.querySelector('.tf-clear-btn');
            if (clearBtn) clearBtn.hidden = formatted === null;

            if (field.type !== 'text') {
                const trigger = fieldEl.querySelector('.tf-picker-trigger');
                if (!trigger) return;
                trigger.classList.toggle('has-value', formatted !== null);
                const valueNode = trigger.querySelector('.tf-picker__value');
                if (valueNode) valueNode.textContent = formatted !== null ? formatted : pickerPlaceholderLabel(field.type);
                trigger.setAttribute('aria-label', pickerTriggerAriaLabel(field, formatted));
            }
        });

        els.viewRoot.querySelectorAll('.tf-object-prop').forEach(function (propEl) {
            const field = catalog.byId.get(propEl.dataset.fieldId);
            if (!field) return;
            const object = (template.objects || []).find(function (o) { return o.id === field.objectId; });
            const row = getSelectedRow(object, values);
            const value = row && row.cells && typeof row.cells[field.columnId] === 'string' ? row.cells[field.columnId] : '';
            const formatted = row ? C.getFilledText(field, value) : null;
            const valueNode = propEl.querySelector('.tf-object-prop__value');
            if (valueNode) {
                valueNode.textContent = formatted !== null ? formatted : (row ? 'Empty' : '\u2014');
                valueNode.classList.toggle('has-value', formatted !== null);
                valueNode.classList.toggle('is-empty', formatted === null);
            }
        });

        els.viewRoot.querySelectorAll('.tf-object-field').forEach(function (block) {
            const object = (template.objects || []).find(function (o) { return o.id === block.dataset.objectId; });
            const clear = block.querySelector('.tf-object-clear');
            if (object && clear) clear.hidden = !getSelectedRow(object, values);
        });
    }

    function updateCopyUI() {
        const template = getActiveTemplate();
        if (!template) return;
        clearCopyFeedback();

        const info = C.parseTemplate(template);
        const fill = C.getFormLayout(template, info.usedIds);
        const values = getValues(template.id);
        const missing = computeMissing(template, fill, values);
        const missingCount = missing.missingFields.length + missing.missingObjects.length;
        const text = C.buildMessage(template, values);
        const disabled = missingCount > 0 || text.length === 0;

        if (els.copyBtn) {
            els.copyBtn.disabled = disabled;
            els.copyBtn.title = missingCount ? 'Fill required fields first' : (text.length === 0 ? 'Nothing to copy yet' : 'Copy the finished message');
        }

        const notice = els.viewRoot.querySelector('#preview-notice');
        if (!notice) return;
        notice.replaceChildren();
        notice.className = 'preview-notice';

        if (missingCount > 0) {
            notice.classList.add('preview-notice--error');
            notice.appendChild(createEl('strong', null, missingCount + ' required field' + (missingCount === 1 ? ' needs' : 's need') + ' a value'));
            missing.missingFields.forEach(function (field) {
                const btn = createEl('button', 'preview-notice__btn');
                btn.type = 'button';
                btn.dataset.action = 'jump-field';
                btn.dataset.fieldId = field.id;
                btn.textContent = fill.numbers.get(field.id) + '. ' + field.label;
                btn.title = 'Go to ' + field.label;
                notice.appendChild(btn);
            });
            missing.missingObjects.forEach(function (object) {
                const btn = createEl('button', 'preview-notice__btn');
                btn.type = 'button';
                btn.dataset.action = 'jump-object';
                btn.dataset.objectId = object.id;
                btn.textContent = object.name + ' \u2014 choose an option';
                btn.title = 'Go to ' + object.name;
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
        const optionalEmpty = fill.fields.filter(function (field) {
            if (!field.allowEmpty) return false;
            return C.getFilledText(field, C.getRawFieldValue(template, field, values)) === null;
        }).length;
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
        const fill = C.getFormLayout(template, info.usedIds);
        const catalog = C.getFieldCatalog(template);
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

        const pinDescriptors = [];
        let occurrenceIndex = 0;

        info.segments.forEach(function (segment) {
            if (segment.type === 'text') {
                message.appendChild(document.createTextNode(segment.text));
                return;
            }

            const field = catalog.byId.get(segment.placeholderId);
            if (!field) return;
            const raw = C.getRawFieldValue(template, field, values);
            const formatted = C.getFilledText(field, raw);
            const number = fill.numbers.get(field.id) || '';

            let kind;
            if (formatted !== null) kind = 'filled';
            else if (field.allowEmpty) kind = 'empty-optional';
            else kind = 'missing';

            const span = createEl('span', 'preview-token preview-token--' + kind);
            span.dataset.phId = field.id;
            span.dataset.occ = String(occurrenceIndex);

            if (kind === 'filled') {
                span.textContent = formatted;
                span.title = number + '. ' + field.label;
            } else {
                span.title = number + '. ' + field.label + (kind === 'empty-optional' ? ' (optional, left empty)' : ' (required, empty)');
                span.setAttribute('role', 'img');
                span.setAttribute('aria-label', field.label + (kind === 'empty-optional' ? ', optional, empty' : ', required, empty'));
            }
            if (activeFieldId === field.id) span.classList.add('is-active');
            message.appendChild(span);

            if (usePins) {
                let stateText;
                if (kind === 'filled') stateText = field.label + ': ' + formatted;
                else if (kind === 'empty-optional') stateText = field.label + ': empty, optional';
                else stateText = field.label + ': empty, required';
                pinDescriptors.push({ phId: field.id, occ: occurrenceIndex, num: number || '?', kind: kind, stateText: stateText });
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
        const template = getActiveTemplate();
        const catalog = template ? C.getFieldCatalog(template) : null;
        const activeField = (catalog && activeFieldId) ? catalog.byId.get(activeFieldId) : null;
        const activeObjectId = activeField && activeField.kind === 'property' ? activeField.objectId : null;

        els.viewRoot.querySelectorAll('.tf-field.is-active').forEach(function (el) {
            if (el.dataset.fieldId !== activeFieldId) el.classList.remove('is-active');
        });
        els.viewRoot.querySelectorAll('.tf-object-field.is-active, .tf-object-prop.is-active').forEach(function (el) {
            el.classList.remove('is-active');
        });

        if (activeFieldId) {
            const safe = cssEscape(activeFieldId);
            const fieldEl = els.viewRoot.querySelector('.tf-field[data-field-id="' + safe + '"]');
            if (fieldEl) fieldEl.classList.add('is-active');
            if (activeObjectId) {
                const objectEl = els.viewRoot.querySelector('.tf-object-field[data-object-id="' + cssEscape(activeObjectId) + '"]');
                if (objectEl) objectEl.classList.add('is-active');
            }
            const propEl = els.viewRoot.querySelector('.tf-object-prop[data-field-id="' + safe + '"]');
            if (propEl) propEl.classList.add('is-active');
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

    function ensureFillSectionExpanded(template, sectionId) {
        if (!sectionId) return;
        const key = template.id + ':' + sectionId;
        if (!fillCollapsed.has(key)) return;
        fillCollapsed.delete(key);
        const section = Array.from(els.viewRoot.querySelectorAll('.tf-section')).find(function (el) { return el.dataset.sectionId === sectionId; });
        if (!section) return;
        const head = section.querySelector('.tf-section__head');
        const body = section.querySelector('.tf-section__body');
        if (head) head.setAttribute('aria-expanded', 'true');
        if (body) body.hidden = false;
    }

    function scrollFillElementIntoCenter(element) {
        const behavior = reducedMotion() ? 'auto' : 'smooth';
        if (window.innerWidth <= 820) {
            // On mobile the page scrolls as one column.
            element.scrollIntoView({ block: 'center', behavior: behavior });
            return;
        }
        // Scroll only the form pane; scrollIntoView would also shift the page and hide the top bar.
        const formPane = els.viewRoot.querySelector('.fill-form-pane');
        if (!formPane) return;
        const paneRect = formPane.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        const targetTop = formPane.scrollTop + (elementRect.top - paneRect.top) - (formPane.clientHeight - elementRect.height) / 2;
        formPane.scrollTo({ top: Math.max(0, targetTop), behavior: behavior });
    }

    function getObjectPickerControl(block) {
        const picker = block ? block.querySelector('.tf-object-picker') : null;
        if (!picker) return null;
        if (picker.tagName === 'SELECT') return picker;
        return picker.querySelector('input[type="radio"]:checked') || picker.querySelector('input[type="radio"]');
    }

    function focusObjectSelector(objectId) {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const layout = els.viewRoot.querySelector('.fill-layout');
        if (layout && layout.dataset.mobilePane !== 'form') setMobilePane('form');

        const block = els.viewRoot.querySelector('.tf-object-field[data-object-id="' + cssEscape(objectId) + '"]');
        if (!block) return;
        const control = getObjectPickerControl(block);
        const firstFieldId = control && control.dataset.firstField ? control.dataset.firstField : null;
        if (firstFieldId) setActiveField(firstFieldId);
        requestAnimationFrame(function () {
            if (control) control.focus({ preventScroll: true });
            scrollFillElementIntoCenter(block);
        });
    }

    function focusField(fieldId) {
        const template = getActiveTemplate();
        if (!template || viewMode !== 'fill') return;
        const catalog = C.getFieldCatalog(template);
        const field = catalog.byId.get(fieldId);
        if (!field) return;

        const layout = els.viewRoot.querySelector('.fill-layout');
        if (layout && layout.dataset.mobilePane !== 'form') setMobilePane('form');
        ensureFillSectionExpanded(template, field.sectionId);

        if (field.kind === 'property') {
            setActiveField(fieldId);
            const block = els.viewRoot.querySelector('.tf-object-field[data-object-id="' + cssEscape(field.objectId) + '"]');
            if (!block) return;
            const control = getObjectPickerControl(block);
            requestAnimationFrame(function () {
                if (control) control.focus({ preventScroll: true });
                scrollFillElementIntoCenter(block);
            });
            return;
        }

        setActiveField(fieldId);
        const fieldEl = els.viewRoot.querySelector('.tf-field[data-field-id="' + cssEscape(fieldId) + '"]');
        if (!fieldEl) return;
        const control = fieldEl.querySelector('.tf-picker-trigger, .segmented input, select, input, textarea');
        requestAnimationFrame(function () {
            if (control) control.focus({ preventScroll: true });
            scrollFillElementIntoCenter(fieldEl);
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
        const fill = C.getFormLayout(template, info.usedIds);
        const values = getValues(template.id);
        const missing = computeMissing(template, fill, values);
        const missingCount = missing.missingFields.length + missing.missingObjects.length;
        const text = C.buildMessage(template, values);
        if (missingCount || !text.length) {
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
        const unknown = C.findUnknownTokens(template.text, template.placeholders, template.objects);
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
        if (cfg.objectId) btn.dataset.objectId = cfg.objectId;
        btn.setAttribute('aria-label', label);
        btn.title = label;
        btn.innerHTML = svgMarkup(iconName, 14);
        btn.disabled = cfg.disabled === true;
        return btn;
    }

    function buildPhItem(template, field, info) {
        const usedCount = info.counts.get(field.id) || 0;
        const unused = usedCount === 0;
        const isProperty = field.kind === 'property';
        const token = C.getFieldToken(field);
        const item = createEl('div', 'ph-item' + (unused ? ' is-unused' : '') + (isProperty ? ' ph-item--property' : ''));
        item.dataset.phId = field.id;

        const row = createEl('div', 'ph-row');
        const badge = createEl('button', 'ph-badge');
        badge.type = 'button';
        badge.draggable = true;
        badge.dataset.action = 'insert-placeholder';
        badge.dataset.phId = field.id;
        badge.dataset.fieldId = field.id;
        badge.dataset.token = token;
        badge.title = 'Drag into the message, or click to insert ' + token + ' at the cursor';
        badge.setAttribute('aria-label', 'Insert ' + token + '. Drag into the message, or press to insert at the cursor.');
        const grip = createEl('span', 'ph-badge__grip');
        grip.innerHTML = svgMarkup('grip', 14);
        const labelSpan = createEl('span', 'ph-badge__label', token);
        badge.append(grip, labelSpan);

        const editBtn = isProperty
            ? makeOutlineIconButton('edit', 'Edit object ' + field.objectName, { action: 'edit-object', objectId: field.objectId })
            : makeOutlineIconButton('edit', 'Edit placeholder ' + field.name, { action: 'edit-placeholder', phId: field.id });
        row.append(badge, editBtn);

        const sub = createEl('div', 'ph-sub');
        let typeText = C.TYPE_LABELS[field.type] || 'Text';
        if (field.type === 'text') {
            typeText = field.textMode === 'choices' ? 'Text \u00b7 ' + field.options.length + ' choices' : 'Text \u00b7 free entry';
        }
        sub.appendChild(createEl('span', null, typeText));
        sub.appendChild(createEl('span', 'ph-sub__dot', '\u00b7'));
        sub.appendChild(createEl('span', null, field.allowEmpty ? 'Optional' : 'Required'));
        if (unused) {
            sub.appendChild(createEl('span', 'ph-unused-tag', 'Not in text'));
        } else {
            sub.appendChild(createEl('span', 'ph-sub__dot', '\u00b7'));
            sub.appendChild(createEl('span', 'ph-used-tag', '\u00d7' + usedCount));
        }

        item.append(row, sub);
        return item;
    }

    function buildObjectCard(template, objectItem, info) {
        const object = objectItem.object;
        const card = createEl('div', 'outline-object');
        card.dataset.objectId = object.id;

        const head = createEl('div', 'outline-object__head');
        const icon = createEl('span', 'outline-object__icon');
        icon.innerHTML = svgMarkup('table', 14);
        const name = createEl('span', 'outline-object__name', object.name);
        const meta = createEl('span', 'outline-object__meta', object.columns.length + ' column' + (object.columns.length === 1 ? '' : 's') + ' \u00b7 ' + object.rows.length + ' option' + (object.rows.length === 1 ? '' : 's'));
        const editBtn = makeOutlineIconButton('edit', 'Edit object ' + object.name, { action: 'edit-object', objectId: object.id });
        head.append(icon, name, meta, editBtn);
        card.appendChild(head);

        const props = createEl('div', 'outline-object__props');
        objectItem.columns.forEach(function (field) {
            props.appendChild(buildPhItem(template, field, info));
        });
        card.appendChild(props);
        return card;
    }

    function renderOutline() {
        const template = getActiveTemplate();
        const body = els.viewRoot.querySelector('#outline-body');
        const summary = els.viewRoot.querySelector('#outline-summary');
        if (!template || viewMode !== 'edit' || !body) return;

        const info = C.parseTemplate(template);
        const catalog = C.getFieldCatalog(template);
        const objects = Array.isArray(template.objects) ? template.objects : [];
        const totalFields = catalog.fields.length;
        const unused = catalog.fields.filter(function (field) { return !info.usedIds.has(field.id); }).length;
        if (summary) {
            if (totalFields || objects.length) {
                let summaryText = totalFields + ' placeholder' + (totalFields === 1 ? '' : 's');
                if (objects.length) summaryText += ' \u00b7 ' + objects.length + ' object' + (objects.length === 1 ? '' : 's');
                summaryText += ' \u00b7 ' + info.usedIds.size + ' in message' + (unused ? ' \u00b7 ' + unused + ' unused' : '');
                summary.textContent = summaryText;
            } else {
                summary.textContent = 'No placeholders yet';
            }
        }

        body.replaceChildren();

        if (!totalFields && !objects.length && !template.sections.length) {
            const empty = createEl('div', 'outline-empty');
            empty.appendChild(createEl('span', null, 'No placeholders or objects yet. Add one, then drag its badge into your message or click it to insert at the cursor.'));
            const emptyActions = createEl('div', 'outline-empty__actions');
            const addBtn = createEl('button', 'tf-mini-btn tf-mini-btn--accent');
            addBtn.type = 'button';
            addBtn.dataset.action = 'add-placeholder';
            addBtn.innerHTML = svgMarkup('plus', 14);
            addBtn.appendChild(createEl('span', null, 'Add placeholder'));
            const addObjectBtn = createEl('button', 'tf-mini-btn');
            addObjectBtn.type = 'button';
            addObjectBtn.dataset.action = 'add-object';
            addObjectBtn.innerHTML = svgMarkup('plus', 14);
            addObjectBtn.appendChild(createEl('span', null, 'Add object'));
            emptyActions.append(addBtn, addObjectBtn);
            empty.appendChild(emptyActions);
            body.appendChild(empty);
            return;
        }

        const layout = C.getFormLayout(template, null);
        layout.groups.forEach(function (group) {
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
            const count = createEl('span', 'outline-count', String(group.fields.length + group.objects.length));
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
            if (!group.fields.length && !group.objects.length) {
                groupBody.appendChild(createEl('p', 'outline-group__empty', 'No placeholders or objects in this section yet.'));
            } else {
                group.fields.forEach(function (field) {
                    groupBody.appendChild(buildPhItem(template, field, info));
                });
                group.objects.forEach(function (objectItem) {
                    groupBody.appendChild(buildObjectCard(template, objectItem, info));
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
        const addObjectBtn = createEl('button', 'tf-mini-btn');
        addObjectBtn.type = 'button';
        addObjectBtn.dataset.action = 'add-object';
        addObjectBtn.title = 'Add an object with rows of reusable values';
        addObjectBtn.innerHTML = svgMarkup('plus', 13);
        addObjectBtn.appendChild(createEl('span', null, 'Object'));
        headActions.append(addSectionBtn, addPhBtn, addObjectBtn);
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

    function insertTokenText(token, range) {
        const editor = getEditor();
        const template = getActiveTemplate();
        if (!editor || !template || !token) return null;
        const r = range || getInsertRange();
        const length = editor.value.length;
        const start = Math.max(0, Math.min(r.start, length));
        const end = Math.max(start, Math.min(r.end, length));

        editor.focus({ preventScroll: true });
        editor.setRangeText(token, start, end, 'end');
        editorTouched = true;
        const caret = start + token.length;
        handleEditorInput();
        try { editor.setSelectionRange(caret, caret); } catch (err) { /* ignore */ }
        return caret;
    }

    function insertPlaceholderToken(placeholder, range) {
        return insertTokenText('{{' + placeholder.label + '}}', range);
    }
    // ==================== Object editor ====================

    function cloneObjectData(object) {
        return {
            id: object.id,
            name: object.name,
            sectionId: object.sectionId || null,
            allowEmpty: object.allowEmpty === true,
            labelColumnId: object.labelColumnId || null,
            columns: (object.columns || []).map(function (c) {
                return { id: c.id, label: c.label, type: c.type, format: c.format || '', textMode: c.textMode === 'choices' ? 'choices' : 'free', options: (c.options || []).slice(), allowEmpty: c.allowEmpty === true };
            }),
            rows: (object.rows || []).map(function (r) {
                const cells = {};
                (object.columns || []).forEach(function (c) { cells[c.id] = (r.cells && typeof r.cells[c.id] === 'string') ? r.cells[c.id] : ''; });
                return { id: r.id, cells: cells };
            })
        };
    }

    function objectColumnSummary(column) {
        if (column.type === 'text') return column.textMode === 'choices' ? 'Text \u00b7 ' + column.options.length + ' choices' : 'Text';
        return C.TYPE_LABELS[column.type] + (column.format ? ' \u00b7 ' + column.format : '');
    }

    function makeObjectErrorBox(id) {
        const box = createEl('div', 'object-error-box');
        box.id = id;
        box.setAttribute('role', 'alert');
        box.hidden = true;
        return box;
    }

    function showObjectErrors(box, issues) {
        if (!box) return;
        box.replaceChildren();
        const list = createEl('ul', 'object-error-list');
        issues.forEach(function (issue) { list.appendChild(createEl('li', null, issue)); });
        box.appendChild(list);
        box.hidden = false;
    }

    function hideObjectErrorBox(id) {
        const box = document.getElementById(id);
        if (box) { box.hidden = true; box.replaceChildren(); }
    }

    function closeObjectModal() {
        closePicker(false);
        omState = null;
        closeModal();
    }

    function openObjectModal(options) {
        const opts = options || {};
        const template = getActiveTemplate();
        if (!template || viewMode !== 'edit') return;
        closeMenu(false);
        closeTokenSuggestions();
        closePicker(false);
        clearDragState();

        const editing = opts.mode === 'edit' ? (template.objects || []).find(function (o) { return o.id === opts.id; }) : null;
        if (opts.mode === 'edit' && !editing) return;

        omState = {
            mode: editing ? 'edit' : 'add',
            editingId: editing ? editing.id : null,
            original: editing ? cloneObjectData(editing) : null,
            draft: editing ? cloneObjectData(editing) : { id: C.genId('o'), name: '', sectionId: null, allowEmpty: false, labelColumnId: null, columns: [], rows: [] },
            step: 'table',
            colDraft: null,
            colEditingId: null
        };

        renderObjectModal();
        openModal(els.objectModal, {
            initialFocus: els.omBody.querySelector('.object-name-input') || els.omClose,
            onRequestClose: closeObjectModal
        });
        if (window.innerWidth > 820 && omState) {
            if (omState.draft.columns.length) {
                startColumnEditor(omState.draft.columns[0].id);
            } else {
                // A new object opens straight into the Add column panel while keeping focus on the name.
                startColumnEditor(null, { focus: false });
                const nameInput = els.omBody.querySelector('.object-name-input');
                if (nameInput) nameInput.focus({ preventScroll: true });
            }
        }
    }

    function renderObjectModal() {
        if (!omState) return;
        if (omState.step === 'column') {
            renderObjectColumnStep();
            return;
        }
        renderObjectTableStep();
    }

    function renderObjectTableStep() {
        const template = getActiveTemplate();
        if (!template || !omState) return;
        const draft = omState.draft;
        closePicker(false);
        omState.desktopSplit = false;
        clearColumnSplitClasses();
        els.omEyebrow.textContent = omState.mode === 'edit' ? 'Edit object' : 'New object';
        els.omTitle.textContent = omState.mode === 'edit' ? 'Edit object' : 'Add object';
        els.omBody.replaceChildren();
        els.omFoot.replaceChildren();

        const settings = createEl('div', 'object-settings');

        const nameGroup = createEl('div', 'object-setting');
        const nameLabel = createEl('label', 'label-brutal', 'Object name');
        nameLabel.htmlFor = 'om-name';
        const nameInput = createEl('input', 'input-brutal object-name-input');
        nameInput.type = 'text'; nameInput.id = 'om-name'; nameInput.maxLength = 40; nameInput.autocomplete = 'off'; nameInput.spellcheck = false;
        nameInput.placeholder = 'e.g. Person'; nameInput.value = draft.name;
        nameInput.addEventListener('input', function () { draft.name = nameInput.value; hideObjectErrorBox('object-form-error'); });
        nameGroup.append(nameLabel, nameInput);

        const sectionGroup = createEl('div', 'object-setting');
        const sectionLabel = createEl('label', 'label-brutal', 'Section');
        sectionLabel.htmlFor = 'om-section';
        const sectionSelect = createEl('select', 'select-brutal tf-select');
        sectionSelect.id = 'om-section';
        const noSection = createEl('option', null, template.sections.length ? 'Ungrouped' : 'No sections yet'); noSection.value = '';
        sectionSelect.appendChild(noSection);
        template.sections.forEach(function (s) { const o = createEl('option', null, s.name); o.value = s.id; sectionSelect.appendChild(o); });
        sectionSelect.value = (draft.sectionId && template.sections.some(function (s) { return s.id === draft.sectionId; })) ? draft.sectionId : '';
        sectionSelect.addEventListener('change', function () { draft.sectionId = sectionSelect.value || null; });
        sectionGroup.append(sectionLabel, sectionSelect);

        const labelGroup = createEl('div', 'object-setting');
        const labelColLabel = createEl('label', 'label-brutal', 'Row label column');
        labelColLabel.htmlFor = 'om-label-col';
        const labelSelect = createEl('select', 'select-brutal tf-select');
        labelSelect.id = 'om-label-col';
        labelSelect.disabled = !draft.columns.length;
        draft.columns.forEach(function (c) { const o = createEl('option', null, c.label); o.value = c.id; labelSelect.appendChild(o); });
        if (!draft.columns.length) { const o = createEl('option', null, 'No columns yet'); o.value = ''; labelSelect.appendChild(o); }
        labelSelect.value = (draft.labelColumnId && draft.columns.some(function (c) { return c.id === draft.labelColumnId; })) ? draft.labelColumnId : (draft.columns[0] ? draft.columns[0].id : '');
        labelSelect.addEventListener('change', function () {
            draft.labelColumnId = labelSelect.value || null;
            renderObjectTableStep();
            const again = document.getElementById('om-label-col'); if (again) again.focus({ preventScroll: true });
        });
        labelGroup.append(labelColLabel, labelSelect);

        const allowGroup = createEl('div', 'object-setting object-setting--check');
        const allowLabel = createEl('label', 'tf-check');
        const allowInput = createEl('input'); allowInput.type = 'checkbox'; allowInput.checked = draft.allowEmpty;
        allowInput.addEventListener('change', function () { draft.allowEmpty = allowInput.checked; });
        const allowBox = createEl('span', 'tf-check__box'); allowBox.setAttribute('aria-hidden', 'true');
        const allowText = createEl('span', 'tf-check__text'); allowText.append(createEl('strong', null, 'Allow empty'), createEl('small', null, 'Object can be left unselected.'));
        allowLabel.append(allowInput, allowBox, allowText);
        allowGroup.appendChild(allowLabel);

        settings.append(nameGroup, labelGroup, sectionGroup, allowGroup);
        els.omBody.appendChild(settings);

        const errorBox = makeObjectErrorBox('object-form-error');
        els.omBody.appendChild(errorBox);

        const tableSection = createEl('div', 'object-table-section');
        if (!draft.columns.length) {
            const empty = createEl('div', 'object-table-empty');
            empty.append(createEl('span', null, 'No columns yet. Add a column to define the first property placeholder.'));
            const addColumnBtn = createEl('button', 'tf-mini-btn tf-mini-btn--accent');
            addColumnBtn.type = 'button'; addColumnBtn.innerHTML = svgMarkup('plus', 13); addColumnBtn.appendChild(createEl('span', null, 'Add column'));
            addColumnBtn.addEventListener('click', function () { startColumnEditor(null); });
            empty.appendChild(addColumnBtn);
            tableSection.appendChild(empty);
        } else {
            const wrap = createEl('div', 'object-table-wrap');
            const table = createEl('table', 'object-table');

            const thead = createEl('thead');
            const headRow = createEl('tr');
            draft.columns.forEach(function (column) {
                const selected = !!omState.colDraft && omState.colEditingId === column.id;
                const th = createEl('th', selected ? 'is-selected' : '');
                const inner = createEl('div', 'object-th');
                const selectBtn = createEl('button', 'object-th__select');
                selectBtn.type = 'button';
                selectBtn.title = 'Select column ' + column.label;
                selectBtn.setAttribute('aria-pressed', String(selected));
                const title = createEl('span', 'object-th__title');
                title.appendChild(createEl('span', 'object-th__label', column.label));
                if (column.id === draft.labelColumnId || (!draft.labelColumnId && column === draft.columns[0])) title.appendChild(createEl('span', 'object-th__tag', 'Label'));
                const meta = createEl('span', 'object-th__meta', objectColumnSummary(column));
                const editIcon = createEl('span', 'object-th__editicon');
                editIcon.innerHTML = svgMarkup('edit', 13);
                selectBtn.append(title, meta, editIcon);
                selectBtn.addEventListener('click', function () { startColumnEditor(column.id); });
                inner.appendChild(selectBtn);
                th.appendChild(inner);
                headRow.appendChild(th);
            });
            const addTh = createEl('th');
            addTh.className = 'object-th--add';
            const addColumnBtn = createEl('button', 'tf-mini-btn');
            addColumnBtn.type = 'button'; addColumnBtn.innerHTML = svgMarkup('plus', 13); addColumnBtn.appendChild(createEl('span', null, 'Add column'));
            addColumnBtn.addEventListener('click', function () { startColumnEditor(null); });
            addTh.appendChild(addColumnBtn);
            headRow.appendChild(addTh);
            const actionTh = createEl('th'); actionTh.className = 'object-th--actions'; actionTh.setAttribute('aria-hidden', 'true');
            headRow.appendChild(actionTh);
            thead.appendChild(headRow); table.appendChild(thead);

            const tbody = createEl('tbody');
            draft.rows.forEach(function (row, rowIndex) {
                const tr = createEl('tr');
                draft.columns.forEach(function (column) {
                    const td = createEl('td'); td.dataset.colId = column.id;
                    if (omState.colDraft && omState.colEditingId === column.id) td.classList.add('is-selected-col');
                    td.appendChild(buildObjectCell(row, column));
                    tr.appendChild(td);
                });
                const actionTd = createEl('td'); actionTd.className = 'object-td--actions';
                const delBtn = createEl('button', 'tf-iconbtn tf-iconbtn--xs');
                delBtn.type = 'button'; delBtn.innerHTML = svgMarkup('trash', 13); delBtn.title = 'Delete row ' + (rowIndex + 1); delBtn.setAttribute('aria-label', 'Delete row ' + (rowIndex + 1));
                delBtn.addEventListener('click', function () { draft.rows.splice(rowIndex, 1); renderObjectTableStep(); });
                actionTd.appendChild(delBtn);
                tr.appendChild(actionTd);
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            wrap.appendChild(table);
            tableSection.appendChild(wrap);

            const rowActions = createEl('div', 'object-row-actions');
            const addRowBtn = createEl('button', 'tf-mini-btn');
            addRowBtn.type = 'button'; addRowBtn.innerHTML = svgMarkup('plus', 13); addRowBtn.appendChild(createEl('span', null, 'Add row'));
            addRowBtn.addEventListener('click', function () {
                closePicker(false);
                const row = { id: C.genId('r'), cells: {} };
                draft.columns.forEach(function (c) { row.cells[c.id] = ''; });
                draft.rows.push(row);
                renderObjectTableStep();
                const rows = els.omBody.querySelectorAll('.object-table tbody tr');
                const last = rows[rows.length - 1];
                const firstInput = last && last.querySelector('input, select, .tf-picker-trigger');
                if (firstInput) firstInput.focus({ preventScroll: true });
            });
            rowActions.appendChild(addRowBtn);
            tableSection.appendChild(rowActions);
        }
        els.omBody.appendChild(tableSection);

        if (omState.mode === 'edit') {
            const deleteBtn = createEl('button', 'tf-btn--danger-ghost');
            deleteBtn.type = 'button';
            deleteBtn.innerHTML = svgMarkup('trash', 14) + '<span>Delete object</span>';
            deleteBtn.addEventListener('click', function () { requestDeleteObject(); });
            els.omFoot.appendChild(deleteBtn);
        }
        const footRight = createEl('div', 'tf-modal__foot-right');
        const cancelBtn = createEl('button', 'btn-secondary tf-btn tf-btn--sm', 'Cancel'); cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', closeObjectModal);
        const doneBtn = createEl('button', 'btn-primary tf-btn tf-btn--sm', 'Done'); doneBtn.type = 'button';
        doneBtn.addEventListener('click', saveObjectModal);
        footRight.append(cancelBtn, doneBtn);
        els.omFoot.appendChild(footRight);

        if (window.innerWidth > 820) attachDesktopColumnPanel();
    }

    function attachDesktopColumnPanel() {
        if (!omState) return;
        const body = els.omBody;
        const panelEl = els.objectModal.querySelector('.tf-modal__panel');
        body.classList.add('object-body--split');
        if (panelEl) panelEl.classList.add('object-panel--split');

        const main = createEl('div', 'object-column-main');
        while (body.firstChild) main.appendChild(body.firstChild);

        const panel = createEl('aside', 'object-column-panel');
        panel.setAttribute('aria-label', 'Column settings');

        // The panel is always a column form: with no selected column it defaults to Add column.
        if (!omState.colDraft) {
            omState.colDraft = createEmptyColumnDraft();
            omState.colEditingId = null;
        }
        const panelHead = createEl('div', 'object-column-panel__head');
        panelHead.append(createEl('p', 'tf-eyebrow', 'Column settings'), createEl('h3', null, omState.colEditingId ? 'Edit column' : 'Add column'));
        panel.appendChild(panelHead);
        renderObjectColumnPanelBody(panel);
        panel.appendChild(buildColumnPanelActions());

        body.append(main, panel);
    }

    function createEmptyColumnDraft() {
        return { id: C.genId('c'), label: '', type: 'text', format: C.DEFAULT_FORMATS.date, textMode: 'free', options: ['Yes', 'No'], allowEmpty: false };
    }

    function buildColumnPanelActions() {
        const actions = createEl('div', 'object-column-panel__actions');
        if (omState.colEditingId) {
            const removeBtn = createEl('button', 'tf-btn--danger-ghost');
            removeBtn.type = 'button';
            removeBtn.innerHTML = svgMarkup('trash', 13) + '<span>Remove</span>';
            removeBtn.title = 'Remove this column';
            removeBtn.addEventListener('click', function () {
                const draft = omState.draft;
                const id = omState.colEditingId;
                draft.columns = draft.columns.filter(function (c) { return c.id !== id; });
                draft.rows.forEach(function (row) { delete row.cells[id]; });
                if (draft.labelColumnId === id) draft.labelColumnId = draft.columns[0] ? draft.columns[0].id : null;
                if (omState.colDraft && omState.colDraft.id === id) { omState.colDraft = null; omState.colEditingId = null; }
                closePicker(false);
                renderObjectTableStep();
            });
            actions.appendChild(removeBtn);
        }
        const closeBtn = createEl('button', 'tf-mini-btn', 'Close');
        closeBtn.type = 'button';
        closeBtn.title = 'Close column settings without saving changes';
        closeBtn.addEventListener('click', function () {
            closePicker(false);
            omState.colDraft = null;
            omState.colEditingId = null;
            renderObjectTableStep();
        });
        actions.appendChild(closeBtn);
        const saveBtn = createEl('button', 'btn-primary tf-btn tf-btn--sm', 'Save column');
        saveBtn.type = 'button';
        saveBtn.addEventListener('click', saveObjectColumn);
        actions.appendChild(saveBtn);
        return actions;
    }

    function buildObjectCell(row, column) {
        if (column.type === 'text' && column.textMode === 'choices') {
            const select = createEl('select', 'object-cell object-cell-select');
            const placeholder = createEl('option', null, column.allowEmpty ? '\u2014' : 'Select\u2026');
            placeholder.value = '';
            if (!column.allowEmpty) placeholder.disabled = true;
            placeholder.selected = !row.cells[column.id];
            select.appendChild(placeholder);
            column.options.forEach(function (opt) { const o = createEl('option', null, opt); o.value = opt; if (row.cells[column.id] === opt) o.selected = true; select.appendChild(o); });
            select.addEventListener('change', function () { row.cells[column.id] = select.value; hideObjectErrorBox('object-form-error'); });
            return select;
        }
        if (column.type === 'text') {
            const input = createEl('input', 'object-cell');
            input.type = 'text'; input.value = row.cells[column.id] || ''; input.placeholder = column.allowEmpty ? 'Optional value' : 'Value'; input.autocomplete = 'off';
            input.addEventListener('input', function () { row.cells[column.id] = input.value; hideObjectErrorBox('object-form-error'); });
            return input;
        }

        // Temporal cells reuse the custom date/time pickers.
        const config = { label: column.label, type: column.type, format: column.format, textMode: 'free', options: [], allowEmpty: column.allowEmpty };
        const wrap = createEl('div', 'object-cell-picker-wrap');
        const trigger = createEl('button', 'tf-picker-trigger object-cell-picker');
        trigger.type = 'button';
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', column.label + ': open picker');
        const icon = createEl('span', 'tf-picker__icon'); icon.innerHTML = svgMarkup(column.type === 'date' ? 'calendar' : column.type === 'time' ? 'clock' : 'calendarClock', 14);
        const initial = C.getFilledText(config, row.cells[column.id] || '');
        const valueSpan = createEl('span', 'tf-picker__value', initial !== null ? initial : 'Select\u2026');
        const chevron = createEl('span', 'tf-picker__chevron'); chevron.innerHTML = svgMarkup('chevron', 13);
        trigger.classList.toggle('has-value', initial !== null);
        trigger.append(icon, valueSpan, chevron);
        trigger.addEventListener('click', function (event) {
            event.stopPropagation();
            openPicker(null, {
                placeholder: config,
                trigger: trigger,
                raw: row.cells[column.id] || '',
                onCommit: function (raw) {
                    row.cells[column.id] = raw;
                    const formatted = C.getFilledText(config, raw);
                    valueSpan.textContent = formatted !== null ? formatted : 'Select\u2026';
                    trigger.classList.toggle('has-value', formatted !== null);
                    if (clearBtn) clearBtn.hidden = formatted === null;
                    hideObjectErrorBox('object-form-error');
                }
            });
        });
        wrap.appendChild(trigger);
        let clearBtn = null;
        if (column.allowEmpty) {
            clearBtn = createEl('button', 'tf-iconbtn tf-iconbtn--xs object-cell-clear');
            clearBtn.type = 'button'; clearBtn.innerHTML = svgMarkup('x', 12); clearBtn.title = 'Clear ' + column.label; clearBtn.setAttribute('aria-label', 'Clear ' + column.label);
            clearBtn.hidden = initial === null;
            clearBtn.addEventListener('click', function () {
                closePicker(false);
                row.cells[column.id] = '';
                valueSpan.textContent = 'Select\u2026';
                trigger.classList.remove('has-value');
                clearBtn.hidden = true;
            });
            wrap.appendChild(clearBtn);
        }
        return wrap;
    }

    function startColumnEditor(columnId, options) {
        if (!omState) return;
        const opts = options || {};
        const shouldFocus = opts.focus !== false;
        closePicker(false);
        const draft = omState.draft;
        const existing = columnId ? draft.columns.find(function (c) { return c.id === columnId; }) : null;
        let column;
        if (existing) {
            column = { id: existing.id, label: existing.label, type: existing.type, format: existing.format || C.DEFAULT_FORMATS.date, textMode: existing.textMode === 'choices' ? 'choices' : 'free', options: existing.options && existing.options.length >= 2 ? existing.options.slice() : ['Yes', 'No'], allowEmpty: existing.allowEmpty === true };
        } else {
            column = createEmptyColumnDraft();
        }
        omState.colDraft = column;
        omState.colEditingId = existing ? existing.id : null;
        if (window.innerWidth > 820) {
            omState.step = 'table';
            omState.desktopSplit = false;
            renderObjectTableStep();
            if (shouldFocus) {
                const labelInput = document.querySelector('.object-column-panel .object-col-label');
                if (labelInput) { labelInput.focus({ preventScroll: true }); labelInput.select(); }
            }
        } else {
            omState.step = 'column';
            omState.desktopSplit = false;
            renderObjectColumnStep();
            if (shouldFocus) {
                const labelInput = document.querySelector('.object-col-label');
                if (labelInput) { labelInput.focus({ preventScroll: true }); labelInput.select(); }
            }
        }
    }

    function buildObjectSegmented(options, current, onChange) {
        const seg = createEl('div', 'segmented');
        options.forEach(function (entry) {
            const label = createEl('label', 'segmented__opt');
            const radio = createEl('input'); radio.type = 'radio'; radio.name = 'om-seg-' + Math.random().toString(36).slice(2); radio.value = entry[0]; radio.checked = current === entry[0];
            radio.addEventListener('change', function () { if (radio.checked) onChange(entry[0]); });
            label.append(radio, createEl('span', null, entry[1]));
            seg.appendChild(label);
        });
        return seg;
    }

    function renderObjectColumnPanelBody(container) {
        const draft = omState.draft;
        const column = omState.colDraft;

        const errorBox = makeObjectErrorBox('object-column-error');
        container.appendChild(errorBox);

        const labelGroup = createEl('div', 'tf-form-group');
        const label = createEl('label', 'label-brutal', 'Column name'); label.htmlFor = 'om-col-label';
        const input = createEl('input', 'input-brutal object-col-label');
        input.type = 'text'; input.id = 'om-col-label'; input.maxLength = 40; input.autocomplete = 'off'; input.spellcheck = false; input.placeholder = 'e.g. Name'; input.value = column.label;
        input.addEventListener('input', function () { column.label = input.value; hideObjectErrorBox('object-column-error'); });
        const hint = createEl('p', 'tf-hint'); hint.append(document.createTextNode('Appears in tokens as ')); const code = createEl('code', null, '{{' + (draft.name.trim() || 'Object') + '.' + (column.label.trim() || 'Column') + '}}'); hint.appendChild(code); hint.append(document.createTextNode('. Avoid "." in column names.'));
        labelGroup.append(label, input, hint);
        container.appendChild(labelGroup);

        const typeGroup = createEl('div', 'tf-form-group');
        typeGroup.appendChild(createEl('span', 'label-brutal', 'Type'));
        typeGroup.appendChild(buildObjectSegmented([['text', 'Text'], ['date', 'Date'], ['time', 'Time'], ['datetime', 'Date & time']], column.type, function (value) {
            column.type = value;
            if (value !== 'text') { column.format = C.DEFAULT_FORMATS[value]; }
            refreshColumnEditorView();
            hideObjectErrorBox('object-column-error');
        }));
        container.appendChild(typeGroup);

        const config = createEl('div', 'tf-config');
        if (column.type === 'text') {
            const block = createEl('div', 'tf-config__block');
            const modeLabel = createEl('span', 'label-brutal', 'Input');
            block.appendChild(modeLabel);
            block.appendChild(buildObjectSegmented([['free', 'Free text'], ['choices', 'Fixed choices']], column.textMode, function (value) {
                column.textMode = value; if (value === 'choices' && column.options.length < 2) column.options = ['Yes', 'No']; refreshColumnEditorView(); hideObjectErrorBox('object-column-error');
            }));
            config.appendChild(block);
            if (column.textMode === 'choices') {
                const optsBlock = createEl('div', 'tf-config__block');
                const head = createEl('div', 'tf-choices-head');
                head.append(createEl('span', 'label-brutal', 'Options'), createEl('span', 'tf-tag', column.options.length <= 2 ? '2 options \u00b7 segmented control' : column.options.length + ' options \u00b7 dropdown'));
                const list = createEl('div');
                column.options.forEach(function (opt, index) {
                    const row = createEl('div', 'tf-option-row');
                    const optInput = createEl('input', 'input-brutal');
                    optInput.type = 'text'; optInput.value = opt; optInput.placeholder = 'Option ' + (index + 1); optInput.maxLength = 60; optInput.autocomplete = 'off'; optInput.setAttribute('aria-label', 'Option ' + (index + 1));
                    optInput.addEventListener('input', function () { column.options[index] = optInput.value; hideObjectErrorBox('object-column-error'); });
                    const remove = createEl('button', 'tf-iconbtn tf-iconbtn--xs'); remove.type = 'button'; remove.innerHTML = svgMarkup('x', 14); remove.disabled = column.options.length <= 2; remove.title = remove.disabled ? 'At least two options are required' : 'Remove option'; remove.setAttribute('aria-label', 'Remove option ' + (index + 1));
                    remove.addEventListener('click', function () { if (column.options.length <= 2) return; column.options.splice(index, 1); refreshColumnEditorView(); });
                    row.append(optInput, remove); list.appendChild(row);
                });
                const addBtn = createEl('button', 'tf-text-btn'); addBtn.type = 'button'; addBtn.innerHTML = svgMarkup('plus', 13) + '<span>Add option</span>'; addBtn.disabled = column.options.length >= C.MAX_OPTIONS;
                addBtn.addEventListener('click', function () { if (column.options.length >= C.MAX_OPTIONS) return; column.options.push(''); refreshColumnEditorView(); const inputs = els.omBody.querySelectorAll('.tf-option-row input'); if (inputs.length) inputs[inputs.length - 1].focus(); });
                optsBlock.append(head, list, addBtn, createEl('p', 'tf-hint', 'Two options show as a segmented control in the fill form; three or more as a dropdown. In this table, choices use a dropdown.'));
                config.appendChild(optsBlock);
            }
        } else {
            const presets = C.getFormatPresets(column.type);
            let pattern = column.format || C.DEFAULT_FORMATS[column.type];
            const isPreset = presets.some(function (p) { return p.value === pattern; });
            const block = createEl('div', 'tf-config__block');
            const formatLabel = createEl('label', 'label-brutal', 'Format'); formatLabel.htmlFor = 'om-format-select';
            const select = createEl('select', 'select-brutal tf-select'); select.id = 'om-format-select';
            presets.forEach(function (p) { const o = createEl('option', null, p.label); o.value = p.value; select.appendChild(o); });
            const customOpt = createEl('option', null, 'Custom format\u2026'); customOpt.value = '__custom'; select.appendChild(customOpt);
            select.value = isPreset ? pattern : '__custom';
            const customWrap = createEl('div', 'tf-config__block'); customWrap.id = 'om-format-custom-wrap'; customWrap.hidden = isPreset;
            const customLabel = createEl('label', 'label-brutal', 'Custom format'); customLabel.htmlFor = 'om-format-custom';
            const customInput = createEl('input', 'input-brutal'); customInput.type = 'text'; customInput.id = 'om-format-custom'; customInput.maxLength = 100; customInput.autocomplete = 'off'; customInput.spellcheck = false; customInput.value = pattern;
            const tokensHint = createEl('p', 'tf-hint', 'Wrap literal words in [brackets], e.g. [at]. Tokens: YYYY YY MMMM MMM MM M DD D dddd ddd HH H hh h mm m A a');
            customWrap.append(customLabel, customInput, tokensHint);
            const preview = createEl('div', 'tf-format-preview'); preview.id = 'om-format-preview';
            preview.appendChild(createEl('span', null, 'Preview'));
            const output = createEl('output'); output.id = 'om-format-output'; preview.appendChild(output);
            function refreshPreview() {
                const p = (column.format || '').trim();
                if (!p) { output.textContent = 'Enter a format'; preview.classList.add('tf-format-preview--invalid'); return; }
                const sample = C.formatTemporal(column.type, p, C.SAMPLE_RAW[column.type]);
                if (sample === null || sample === '') { output.textContent = 'Invalid format'; preview.classList.add('tf-format-preview--invalid'); return; }
                output.textContent = sample; preview.classList.remove('tf-format-preview--invalid');
            }
            select.addEventListener('change', function () {
                if (select.value === '__custom') { customWrap.hidden = false; customInput.value = column.format || pattern; customInput.focus(); }
                else { column.format = select.value; customWrap.hidden = true; customInput.value = select.value; }
                hideObjectErrorBox('object-column-error'); refreshPreview();
            });
            customInput.addEventListener('input', function () { column.format = customInput.value; hideObjectErrorBox('object-column-error'); refreshPreview(); });
            block.append(formatLabel, select);
            config.append(block, customWrap, preview);
            refreshPreview();
        }
        container.appendChild(config);

        const allowGroup = createEl('div', 'tf-form-group');
        const allowLabel = createEl('label', 'tf-check');
        const allowInput = createEl('input'); allowInput.type = 'checkbox'; allowInput.checked = column.allowEmpty;
        allowInput.addEventListener('change', function () { column.allowEmpty = allowInput.checked; });
        const allowBox = createEl('span', 'tf-check__box'); allowBox.setAttribute('aria-hidden', 'true');
        const allowText = createEl('span', 'tf-check__text'); allowText.append(createEl('strong', null, 'Allow empty'), createEl('small', null, 'Cells in this column may be left blank. They are omitted from the message.'));
        allowLabel.append(allowInput, allowBox, allowText);
        allowGroup.appendChild(allowLabel);
        container.appendChild(allowGroup);

        if (omState.colEditingId && omState.original) {
            const savedColumn = (omState.original.columns || []).find(function (c) { return c.id === omState.colEditingId; });
            if (savedColumn) {
                const used = C.countScopedTokenOccurrences(templateText(), omState.original.name, savedColumn.label);
                const note = createEl('p', 'tf-hint', used ? 'This column is used ' + used + ' time' + (used === 1 ? '' : 's') + ' in the message. Removing it removes those tokens when you click Done on the object.' : 'This column isn\u2019t used in the message yet.');
                container.appendChild(note);
            }
        }

    }

    function renderColumnFooter() {
        els.omFoot.replaceChildren();
        const backBtn = createEl('button', 'btn-secondary tf-btn tf-btn--sm');
        backBtn.type = 'button';
        backBtn.innerHTML = svgMarkup('chevronLeft', 14) + '<span>Back to table</span>';
        backBtn.addEventListener('click', function () { closePicker(false); closeColumnEditorToTable(); });
        els.omFoot.appendChild(backBtn);

        const right = createEl('div', 'tf-modal__foot-right');
        if (omState.colEditingId) {
            const removeBtn = createEl('button', 'tf-btn--danger-ghost');
            removeBtn.type = 'button';
            removeBtn.innerHTML = svgMarkup('trash', 13) + '<span>Remove column</span>';
            removeBtn.addEventListener('click', function () {
                const draft = omState.draft;
                const id = omState.colEditingId;
                draft.columns = draft.columns.filter(function (c) { return c.id !== id; });
                draft.rows.forEach(function (row) { delete row.cells[id]; });
                if (draft.labelColumnId === id) draft.labelColumnId = draft.columns[0] ? draft.columns[0].id : null;
                closePicker(false);
                closeColumnEditorToTable();
            });
            right.appendChild(removeBtn);
        }
        const saveBtn = createEl('button', 'btn-primary tf-btn tf-btn--sm', 'Save column');
        saveBtn.type = 'button';
        saveBtn.addEventListener('click', saveObjectColumn);
        right.appendChild(saveBtn);
        els.omFoot.appendChild(right);
    }

    function refreshColumnEditorView() {
        if (!omState) return;
        if (omState.step === 'column') renderObjectColumnStep();
        else renderObjectTableStep();
    }

    function clearColumnSplitClasses() {
        els.omBody.classList.remove('object-body--split');
        const panelEl = els.objectModal.querySelector('.tf-modal__panel');
        if (panelEl) panelEl.classList.remove('object-panel--split');
    }

    function renderObjectColumnStep() {
        const draft = omState.draft;
        omState.desktopSplit = false;
        els.omEyebrow.textContent = draft.name.trim() || 'Object';
        els.omTitle.textContent = omState.colEditingId ? 'Edit column' : 'Add column';
        els.omBody.replaceChildren();
        els.omFoot.replaceChildren();
        clearColumnSplitClasses();
        renderObjectColumnPanelBody(els.omBody);
        renderColumnFooter();
    }

    function closeColumnEditorToTable() {
        if (!omState) return;
        omState.step = 'table';
        omState.colDraft = null;
        omState.colEditingId = null;
        omState.desktopSplit = false;
        clearColumnSplitClasses();
        renderObjectModal();
    }

    function openDesktopColumnPanel() {
        const draft = omState.draft;
        const body = els.omBody;
        els.omEyebrow.textContent = draft.name.trim() || 'Object';
        els.omTitle.textContent = omState.colEditingId ? 'Edit column' : 'Add column';
        els.omFoot.replaceChildren();
        body.classList.add('object-body--split');
        const panelEl = els.objectModal.querySelector('.tf-modal__panel');
        if (panelEl) panelEl.classList.add('object-panel--split');

        const main = createEl('div', 'object-column-main');
        while (body.firstChild) main.appendChild(body.firstChild);
        main.inert = true;

        const columnPanel = createEl('aside', 'object-column-panel');
        columnPanel.setAttribute('aria-label', 'Column settings');
        const panelHead = createEl('div', 'object-column-panel__head');
        panelHead.append(createEl('p', 'tf-eyebrow', 'Column settings'), createEl('h3', null, omState.colEditingId ? 'Edit column' : 'Add column'));
        columnPanel.appendChild(panelHead);
        renderObjectColumnPanelBody(columnPanel);
        body.append(main, columnPanel);
        renderColumnFooter();

        const labelInput = columnPanel.querySelector('.object-col-label');
        if (labelInput) { labelInput.focus({ preventScroll: true }); labelInput.select(); }
    }

    function templateText() {
        const t = getActiveTemplate();
        return t ? t.text : '';
    }

    function saveObjectColumn() {
        if (!omState) return;
        closePicker(false);
        const draft = omState.draft;
        const column = omState.colDraft;
        const issues = [];
        const labelErr = C.getColumnLabelError(column.label, { columns: draft.columns }, omState.colEditingId);
        if (labelErr) issues.push(labelErr);
        let options = [];
        let format = '';
        if (column.type === 'text') {
            if (column.textMode === 'choices') {
                const optErr = C.getChoicesError(column.options);
                if (optErr) issues.push(optErr);
                else options = column.options.map(function (o) { return String(o).trim(); });
            }
        } else {
            format = (column.format || '').trim();
            if (!format) issues.push('Enter a ' + (column.type === 'datetime' ? 'date and time' : column.type) + ' format.');
        }
        if (issues.length) { showObjectErrors(document.getElementById('object-column-error'), issues); return; }

        const normalized = {
            id: column.id,
            label: column.label.trim(),
            type: column.type,
            format: column.type === 'text' ? '' : format,
            textMode: column.type === 'text' ? column.textMode : 'free',
            options: options,
            allowEmpty: column.allowEmpty === true
        };
        if (omState.colEditingId) {
            const index = draft.columns.findIndex(function (c) { return c.id === omState.colEditingId; });
            if (index >= 0) draft.columns[index] = normalized;
        } else {
            draft.columns.push(normalized);
            draft.rows.forEach(function (row) { if (!row.cells) row.cells = {}; if (row.cells[normalized.id] === undefined) row.cells[normalized.id] = ''; });
            if (!draft.labelColumnId) draft.labelColumnId = normalized.id;
            if (draft.columns.length === 1 && draft.rows.length === 0) {
                draft.rows.push({ id: C.genId('r'), cells: { [normalized.id]: '' } });
            }
        }
        if (omState.step === 'column') {
            closeColumnEditorToTable();
        } else {
            omState.colEditingId = normalized.id;
            omState.colDraft = {
                id: normalized.id,
                label: normalized.label,
                type: normalized.type,
                format: normalized.type === 'text' ? C.DEFAULT_FORMATS.date : (normalized.format || C.DEFAULT_FORMATS[normalized.type]),
                textMode: normalized.type === 'text' ? normalized.textMode : 'free',
                options: normalized.type === 'text' && normalized.textMode === 'choices' ? normalized.options.slice() : ['Yes', 'No'],
                allowEmpty: normalized.allowEmpty === true
            };
            renderObjectTableStep();
            const labelInput = document.querySelector('.object-column-panel .object-col-label');
            if (labelInput) { labelInput.focus({ preventScroll: true }); labelInput.select(); }
        }
    }

    function saveObjectModal() {
        if (!omState) return;
        closePicker(false);
        const template = getActiveTemplate();
        if (!template) return;
        const draft = omState.draft;
        const issues = [];
        const nameErr = C.getObjectNameError(draft.name, template, omState.mode === 'edit' ? omState.editingId : null);
        if (nameErr) issues.push(nameErr);
        const dataIssues = C.getObjectDataErrors(draft);
        dataIssues.forEach(function (issue) { if (issues.indexOf(issue) === -1) issues.push(issue); });
        if (issues.length) {
            showObjectErrors(document.getElementById('object-form-error'), issues);
            const errBox = document.getElementById('object-form-error');
            if (errBox) errBox.scrollIntoView({ block: 'nearest' });
            return;
        }

        const newName = draft.name.trim();
        const original = omState.original;
        const sectionId = (draft.sectionId && template.sections.some(function (s) { return s.id === draft.sectionId; })) ? draft.sectionId : null;
        const labelColumnId = (draft.labelColumnId && draft.columns.some(function (c) { return c.id === draft.labelColumnId; })) ? draft.labelColumnId : draft.columns[0].id;

        function cleanColumns() {
            return draft.columns.map(function (c) {
                return { id: c.id, label: c.label, type: c.type, format: c.type === 'text' ? '' : c.format, textMode: c.type === 'text' ? c.textMode : 'free', options: c.type === 'text' && c.textMode === 'choices' ? c.options.slice() : [], allowEmpty: c.allowEmpty === true };
            });
        }
        function cleanRows() {
            return draft.rows.map(function (row) {
                const cells = {};
                draft.columns.forEach(function (c) { cells[c.id] = (row.cells && typeof row.cells[c.id] === 'string') ? row.cells[c.id] : ''; });
                return { id: row.id, cells: cells };
            });
        }

        if (original) {
            (original.columns || []).forEach(function (oldColumn) {
                const newColumn = draft.columns.find(function (c) { return c.id === oldColumn.id; });
                if (newColumn) {
                    if (newColumn.label !== oldColumn.label || newName !== original.name) {
                        template.text = C.replaceScopedTokenInText(template.text, original.name, oldColumn.label, newName, newColumn.label);
                    }
                } else {
                    template.text = C.replaceScopedTokenInText(template.text, original.name, oldColumn.label, null, null);
                }
            });
            const saved = (template.objects || []).find(function (o) { return o.id === draft.id; });
            if (!saved) { closeObjectModal(); return; }
            saved.name = newName;
            saved.sectionId = sectionId;
            saved.allowEmpty = draft.allowEmpty === true;
            saved.labelColumnId = labelColumnId;
            saved.columns = cleanColumns();
            saved.rows = cleanRows();
        } else {
            template.objects = Array.isArray(template.objects) ? template.objects : [];
            template.objects.push({
                id: draft.id,
                name: newName,
                sectionId: sectionId,
                allowEmpty: draft.allowEmpty === true,
                labelColumnId: labelColumnId,
                columns: cleanColumns(),
                rows: cleanRows()
            });
        }

        touchTemplate(template);
        closeObjectModal();
        syncEditorAfterModelChange({ focus: true });
        scheduleSave();
    }

    function requestDeleteObject() {
        if (!omState || !omState.original) return;
        const template = getActiveTemplate();
        if (!template) return;
        const objectId = omState.original.id;
        let count = 0;
        (omState.original.columns || []).forEach(function (column) {
            count += C.countScopedTokenOccurrences(template.text, omState.original.name, column.label);
        });
        const title = 'Delete \u201c' + omState.original.name + '\u201d?';
        closeObjectModal();
        openConfirmDialog({
            eyebrow: 'Delete object',
            title: title,
            message: count > 0
                ? 'The object and its rows are removed. Its properties are used ' + count + ' time' + (count === 1 ? '' : 's') + ' in the message; those insertions will be removed too.'
                : 'The object and its rows are removed from this template.',
            confirmLabel: 'Delete object',
            danger: true,
            onConfirm: function () { deleteObjectFromTemplate(template.id, objectId); }
        });
    }

    function deleteObjectFromTemplate(templateId, objectId) {
        const template = getTemplateById(templateId);
        if (!template) return;
        const object = (template.objects || []).find(function (o) { return o.id === objectId; });
        if (!object) return;
        (object.columns || []).forEach(function (column) {
            template.text = C.replaceScopedTokenInText(template.text, object.name, column.label, null, null);
        });
        template.objects = (template.objects || []).filter(function (o) { return o.id !== objectId; });
        if (fillValues[templateId]) delete fillValues[templateId][objectId];
        touchTemplate(template);
        if (library.activeTemplateId === templateId && viewMode === 'edit') {
            syncEditorAfterModelChange({ focus: true });
            scheduleSave();
        } else {
            scheduleSave();
            renderApp();
        }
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
        const onCommit = pickerState.onCommit;
        closePicker(false);

        if (typeof onCommit === 'function') {
            onCommit(raw);
            if (trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
            return;
        }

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

    function openPicker(fieldId, virtualOptions) {
        let placeholder = null;
        let trigger = null;
        let raw = '';
        let onCommit = null;
        let fieldKey = fieldId;

        if (virtualOptions) {
            placeholder = virtualOptions.placeholder;
            trigger = virtualOptions.trigger;
            raw = typeof virtualOptions.raw === 'string' ? virtualOptions.raw : '';
            onCommit = typeof virtualOptions.onCommit === 'function' ? virtualOptions.onCommit : null;
            fieldKey = null;
        } else {
            const template = getActiveTemplate();
            if (!template || viewMode !== 'fill') return;
            placeholder = template.placeholders.find(function (p) { return p.id === fieldId; });
            if (!placeholder || placeholder.type === 'text') return;
            trigger = els.viewRoot.querySelector('.tf-picker-trigger[data-field-id="' + cssEscape(fieldId) + '"]');
            raw = getValues(template.id)[fieldId] || '';
        }
        if (!placeholder || !trigger || placeholder.type === 'text') return;

        closeTokenSuggestions();
        closeMenu(false);
        closePicker(false);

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
            fieldId: fieldKey,
            placeholder: placeholder,
            trigger: trigger,
            el: el,
            draft: draft,
            viewYear: viewYear,
            viewMonth: viewMonth,
            today: today,
            onCommit: onCommit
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
        const all = C.getFieldCatalog(template).fields;
        let items = all;

        if (lower) {
            items = all.filter(function (p) { return C.getFieldToken(p).slice(2, -2).toLowerCase().indexOf(lower) !== -1; });
            items.sort(function (a, b) {
                const aPrefix = C.getFieldToken(a).slice(2, -2).toLowerCase().startsWith(lower) ? 0 : 1;
                const bPrefix = C.getFieldToken(b).slice(2, -2).toLowerCase().startsWith(lower) ? 0 : 1;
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
                const fieldMeta = suggestionMeta(placeholder);
                const metaText = placeholder.kind === 'property' ? placeholder.objectName + ' · ' + fieldMeta : fieldMeta;
                option.append(
                    createEl('span', 'tf-suggest__token', C.getFieldToken(placeholder)),
                    createEl('span', 'tf-suggest__meta', metaText)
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
        const token = C.getFieldToken(placeholder);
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
            objects: [],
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

        if (!template.text.trim() && template.placeholders.length === 0 && (!template.objects || template.objects.length === 0)) {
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
        const contactSection = { id: C.genId('s'), name: 'Follow-up contact' };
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

        const contactNameId = C.genId('c');
        const contactPhoneId = C.genId('c');
        const contactRoleId = C.genId('c');
        const contact = {
            id: C.genId('o'),
            name: 'Contact',
            sectionId: contactSection.id,
            allowEmpty: false,
            labelColumnId: contactNameId,
            columns: [
                { id: contactNameId, label: 'Name', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false },
                { id: contactPhoneId, label: 'Phone', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false },
                { id: contactRoleId, label: 'Role', type: 'text', format: '', textMode: 'choices', options: ['Account manager', 'Support lead'], allowEmpty: false }
            ],
            rows: [
                { id: C.genId('r'), cells: { [contactNameId]: 'Alex Morgan', [contactPhoneId]: '555-0100', [contactRoleId]: 'Account manager' } },
                { id: C.genId('r'), cells: { [contactNameId]: 'Jamie Lee', [contactPhoneId]: '555-0101', [contactRoleId]: 'Support lead' } }
            ]
        };

        const text = 'Hi {{Name}},\n\nThanks for your time on {{Date}} at {{Time}}. Next step: {{Next step}}.\n\nFor follow-up, contact {{Contact.Name}} ({{Contact.Role}}) at {{Contact.Phone}}.\n\n{{Notes}}\n\nBest regards,\n{{Your name}}';
        const now = Date.now();
        const template = {
            id: C.genId('t'),
            name: C.uniqueName('Meeting follow-up', ' (example)', library.templates),
            text: text,
            placeholders: [name, date, time, nextStep, notes, sender],
            objects: [contact],
            sections: [meetingSection, contactSection, signoffSection],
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
        const objects = (template.objects || []).length;
        const sections = template.sections.length;
        const parts = [placeholders + ' placeholder' + (placeholders === 1 ? '' : 's')];
        if (objects) parts.push(objects + ' object' + (objects === 1 ? '' : 's'));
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

        const objectFields = createEl('p');
        objectFields.append(
            document.createTextNode('Objects (optional): '),
            createEl('code', null, 'name'),
            document.createTextNode(', optional '),
            createEl('code', null, 'section'),
            document.createTextNode(' and '),
            createEl('code', null, 'allowEmpty'),
            document.createTextNode(', '),
            createEl('code', null, 'labelColumn'),
            document.createTextNode(' (column used to name each row), '),
            createEl('code', null, 'columns'),
            document.createTextNode(' (same fields as placeholders, without section), and '),
            createEl('code', null, 'rows'),
            document.createTextNode(' (objects keyed by column name). Tokens use '),
            createEl('code', null, '{{Object.Column}}'),
            document.createTextNode('.')
        );
        wrap.appendChild(objectFields);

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

        const aiPrompt = [
            'You create template files for Template Filler. Return only valid JSON with no markdown fences or commentary.',
            '',
            'The file is one template object (or an array of them) in this shape:',
            '{',
            '  "name": "Template name",',
            '  "text": "Message text using {{Label}} and {{Object.Column}} tokens",',
            '  "sections": ["Section name"],',
            '  "placeholders": [',
            '    { "label": "Label", "type": "text", "section": "Section name" }',
            '  ],',
            '  "objects": [',
            '    {',
            '      "name": "Object name",',
            '      "section": "Section name",',
            '      "allowEmpty": false,',
            '      "labelColumn": "Column name",',
            '      "columns": [',
            '        { "label": "Column name", "type": "text" },',
            '        { "label": "Other column", "type": "text", "options": ["Option A", "Option B"] }',
            '      ],',
            '      "rows": [',
            '        { "Column name": "Row label", "Other column": "Option A" }',
            '      ]',
            '    }',
            '  ]',
            '}',
            '',
            'Rules:',
            '- Use {{Label}} in text for placeholders and {{Object.Column}} for object properties. Every token in text should match a defined placeholder, column, or object.',
            '- Placeholder and column types are "text", "date", "time", or "datetime". "type" is required.',
            '- For fixed choices on a text placeholder or column, add "options" with at least two labels.',
            '- For date/time fields, optional "format" uses tokens such as YYYY, MMM, D, ddd, h:mm A, HH:mm, mm.',
            '- "allowEmpty": true makes a placeholder or object optional.',
            '- Placeholder, object, and column labels must be unique. Placeholder labels cannot contain { or }; object names and column labels cannot contain ".", {, or }.',
            '- "sections" lists section names; placeholders and objects refer to them with "section". A referenced section is added automatically if omitted from "sections".',
            '- Objects need at least one column and one row. "labelColumn" names the column used as each row\'s label (defaults to the first column). Row keys must match column labels, required cells must be filled, row labels must be non-empty and unique, and choice cells must use one of the column\'s options.',
            '- Omit optional fields you do not need. Do not include ids or other metadata.',
            '',
            'Create this template: <describe the template you want here: purpose, message text, sections, fields, choices, date formats, and any reusable objects with example rows>.'
        ].join('\n');

        const aiDetails = createEl('details', 'import-guide');
        const aiSummary = createEl('summary', 'import-guide__ai-summary');
        const aiSummaryRow = createEl('span', 'import-guide__summary-row');
        aiSummaryRow.appendChild(createEl('span', 'import-guide__summary-label', 'Prompt for AI'));
        const promptButton = createEl('button', 'tf-mini-btn import-guide__copy', 'Copy prompt');
        promptButton.type = 'button';
        aiSummaryRow.appendChild(promptButton);
        aiSummary.appendChild(aiSummaryRow);
        aiDetails.appendChild(aiSummary);
        const aiWrap = createEl('div', 'import-guide__body');
        let promptResetTimer = 0;
        promptButton.addEventListener('click', async function (event) {
            event.preventDefault();
            event.stopPropagation();
            let copied = false;
            try {
                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
                    await navigator.clipboard.writeText(aiPrompt);
                } else {
                    legacyCopy(aiPrompt);
                }
                copied = true;
            } catch (err) {
                try { legacyCopy(aiPrompt); copied = true; } catch (err2) { copied = false; }
            }
            if (!copied) {
                showToast('Couldn\u2019t copy the prompt. Select it and copy manually.', 'error');
                return;
            }
            promptButton.textContent = 'Copied';
            promptButton.classList.add('is-copied');
            if (promptResetTimer) clearTimeout(promptResetTimer);
            promptResetTimer = setTimeout(function () {
                promptButton.textContent = 'Copy prompt';
                promptButton.classList.remove('is-copied');
                promptResetTimer = 0;
            }, COPY_RESET_MS);
        });
        aiWrap.append(
            createEl('p', null, 'Copy this into an AI chat, replace the final line with what you want, then upload the JSON it returns.'),
            createEl('pre', 'import-guide__prompt', aiPrompt)
        );
        aiDetails.appendChild(aiWrap);
        details.appendChild(wrap);

        const guides = createEl('div', 'import-guides');
        guides.append(details, aiDetails);
        return guides;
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
            const objectCount = (result.template.objects || []).length;
            const sectionCount = result.template.sections.length;
            metaParts.push(placeholderCount + ' placeholder' + (placeholderCount === 1 ? '' : 's'));
            if (objectCount) metaParts.push(objectCount + ' object' + (objectCount === 1 ? '' : 's'));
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

        if (result.ok && (result.template.placeholders.length || (result.template.objects || []).length)) {
            const chips = createEl('div', 'import-card__labels');
            result.template.placeholders.forEach(function (placeholder) {
                chips.appendChild(createEl('span', 'import-chip', '{{' + placeholder.label + '}}'));
            });
            (result.template.objects || []).forEach(function (object) {
                (object.columns || []).forEach(function (column) {
                    chips.appendChild(createEl('span', 'import-chip', '{{' + object.name + '.' + column.label + '}}'));
                });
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
        const objectCount = (template.objects || []).filter(function (o) { return o.sectionId === sectionId; }).length;
        const movedParts = [];
        if (count) movedParts.push(count + ' placeholder' + (count === 1 ? '' : 's'));
        if (objectCount) movedParts.push(objectCount + ' object' + (objectCount === 1 ? '' : 's'));
        openConfirmDialog({
            eyebrow: 'Delete section',
            title: 'Delete \u201c' + section.name + '\u201d?',
            message: movedParts.length > 0
                ? movedParts.join(' and ') + ' in this section will move to Ungrouped. The message text won\u2019t change.'
                : 'This section is empty. Deleting it only removes the group.',
            confirmLabel: 'Delete section',
            danger: true,
            onConfirm: function () {
                template.placeholders.forEach(function (p) {
                    if (p.sectionId === sectionId) p.sectionId = null;
                });
                (template.objects || []).forEach(function (o) {
                    if (o.sectionId === sectionId) o.sectionId = null;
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
        if (action === 'jump-object') {
            focusObjectSelector(actionEl.dataset.objectId);
            return;
        }
        if (action === 'clear-field') {
            clearField(actionEl.dataset.fieldId);
            return;
        }
        if (action === 'clear-object') {
            clearObjectSelection(actionEl.dataset.objectId);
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
        if (action === 'add-object') {
            openObjectModal({ mode: 'add' });
            return;
        }
        if (action === 'edit-object') {
            openObjectModal({ mode: 'edit', id: actionEl.dataset.objectId });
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
            const token = actionEl.dataset.token;
            if (token) insertTokenText(token);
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
        if (target.dataset.objectId) {
            updateObjectValue(target.dataset.objectId, target.value);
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
        if (target.matches('input[data-object-id], select[data-object-id]')) {
            if (target.dataset.firstField) setActiveField(target.dataset.firstField);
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
        const token = badge.dataset.token;
        if (!token) return;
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
        if (isDesktopRail() && els.app && els.app.classList.contains('rail-open')) {
            els.app.classList.remove('rail-open');
            els.railScrim.hidden = true;
        }
        syncRailUi();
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

        els.objectModal = document.getElementById('object-modal');
        els.omEyebrow = document.getElementById('om-eyebrow');
        els.omTitle = document.getElementById('om-title');
        els.omClose = document.getElementById('om-close');
        els.omBody = document.getElementById('om-body');
        els.omFoot = document.getElementById('om-foot');

        els.importModal = document.getElementById('import-modal');
        els.imBody = document.getElementById('im-body');
        els.imClose = document.getElementById('im-close');
        els.imCancel = document.getElementById('im-cancel');
        els.imImport = document.getElementById('im-import');
        els.imBlank = document.getElementById('im-blank');
    }

    function bindStaticEvents() {
        els.railToggle.addEventListener('click', onRailToggleClick);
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

        els.omClose.addEventListener('click', closeObjectModal);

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
        els.objectModal.querySelectorAll('[data-modal-dismiss]').forEach(function (backdrop) {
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
        syncRailUi();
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