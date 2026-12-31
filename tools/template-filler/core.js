(function (root, factory) {
    'use strict';
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.TemplateFillerCore = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // ==================== Constants ====================

    const SCHEMA_VERSION = 1;
    const MAX_TEMPLATE_NAME = 80;
    const MAX_SECTION_NAME = 50;
    const MAX_LABEL_LENGTH = 40;
    const MAX_OPTION_LENGTH = 60;
    const MAX_OPTIONS = 30;
    const MAX_IMPORT_TEMPLATES = 300;

    const DEFAULT_FORMATS = {
        date: 'MMM D, YYYY',
        time: 'h:mm A',
        datetime: 'MMM D, YYYY [at] h:mm A'
    };

    const SAMPLE_RAW = {
        date: '2026-03-04',
        time: '14:30',
        datetime: '2026-03-04T14:30'
    };

    const TYPE_LABELS = {
        text: 'Text',
        date: 'Date',
        time: 'Time',
        datetime: 'Date & time'
    };

    const FORMAT_PRESET_VALUES = {
        date: [
            'MMM D, YYYY',
            'MMMM D, YYYY',
            'D MMM YYYY',
            'YYYY-MM-DD',
            'MM/DD/YYYY',
            'DD/MM/YYYY',
            'ddd, MMM D, YYYY'
        ],
        time: [
            'h:mm A',
            'hh:mm A',
            'h:mm a',
            'HH:mm'
        ],
        datetime: [
            'MMM D, YYYY [at] h:mm A',
            'MMM D, YYYY, h:mm A',
            'YYYY-MM-DD HH:mm',
            'MM/DD/YYYY h:mm A',
            'ddd, MMM D, YYYY · h:mm A'
        ]
    };

    const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const FORMAT_TOKENS = ['YYYY', 'YY', 'MMMM', 'MMM', 'MM', 'M', 'DD', 'D', 'dddd', 'ddd', 'HH', 'H', 'hh', 'h', 'mm', 'm', 'A', 'a'];

    // ==================== IDs / small helpers ====================

    function genId(prefix) {
        const bytes = new Uint8Array(6);
        const cryptoObj = (typeof globalThis !== 'undefined' && globalThis.crypto) ? globalThis.crypto : null;
        if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
            cryptoObj.getRandomValues(bytes);
        } else {
            for (let i = 0; i < bytes.length; i++) {
                bytes[i] = Math.floor(Math.random() * 256);
            }
        }
        let hex = '';
        for (let i = 0; i < bytes.length; i++) {
            hex += bytes[i].toString(16).padStart(2, '0');
        }
        return String(prefix || 'id') + '_' + hex;
    }

    function isPlainObject(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    function isValidId(value) {
        return typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
    }

    function cleanSingleLine(value, maxLength) {
        return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, maxLength);
    }

    function finiteTimestamp(value, fallback) {
        return (typeof value === 'number' && Number.isFinite(value) && value > 0) ? value : fallback;
    }

    function escapeRegExp(value) {
        return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function tokenRegexForLabel(label) {
        return new RegExp('\\{\\{\\s*' + escapeRegExp(label) + '\\s*\\}\\}', 'g');
    }

    // ==================== Library shape ====================

    function createEmptyLibrary() {
        return {
            version: SCHEMA_VERSION,
            templates: [],
            activeTemplateId: null
        };
    }

    function isValidLabelFormat(label) {
        if (typeof label !== 'string') return false;
        const trimmed = label.trim();
        if (!trimmed || trimmed.length > MAX_LABEL_LENGTH) return false;
        if (/[{}]/.test(trimmed)) return false;
        if (/[\u0000-\u001f\u007f]/.test(trimmed)) return false;
        return true;
    }

    function sanitizePlaceholder(raw, sectionIds, seenLabels, seenIds) {
        if (!isPlainObject(raw)) return null;

        const label = typeof raw.label === 'string' ? raw.label.trim() : '';
        if (!isValidLabelFormat(label)) return null;
        const labelKey = label.toLowerCase();
        if (seenLabels.has(labelKey)) return null;

        const type = ['text', 'date', 'time', 'datetime'].indexOf(raw.type) !== -1 ? raw.type : 'text';

        let textMode = 'free';
        let options = [];
        if (type === 'text' && raw.textMode === 'choices' && Array.isArray(raw.options)) {
            const seenOptions = new Set();
            for (let i = 0; i < raw.options.length; i++) {
                if (typeof raw.options[i] !== 'string') continue;
                let option = raw.options[i].trim();
                if (!option) continue;
                if (option.length > MAX_OPTION_LENGTH) option = option.slice(0, MAX_OPTION_LENGTH).trim();
                const key = option.toLowerCase();
                if (!option || seenOptions.has(key)) continue;
                if (options.length >= MAX_OPTIONS) break;
                seenOptions.add(key);
                options.push(option);
            }
            if (options.length >= 2) {
                textMode = 'choices';
            } else {
                options = [];
            }
        }

        let format = '';
        if (type !== 'text') {
            format = typeof raw.format === 'string' ? raw.format.trim().slice(0, 100) : '';
            if (!format) format = DEFAULT_FORMATS[type];
        }

        let id = isValidId(raw.id) && !seenIds.has(raw.id) ? raw.id : genId('p');
        while (seenIds.has(id)) id = genId('p');
        seenIds.add(id);
        seenLabels.add(labelKey);

        const sectionId = (typeof raw.sectionId === 'string' && sectionIds.has(raw.sectionId)) ? raw.sectionId : null;

        return {
            id: id,
            label: label,
            type: type,
            format: format,
            textMode: textMode,
            options: options,
            allowEmpty: raw.allowEmpty === true,
            sectionId: sectionId
        };
    }

    function isValidScopedName(label) {
        if (typeof label !== 'string') return false;
        const trimmed = label.trim();
        if (!trimmed || trimmed.length > MAX_LABEL_LENGTH) return false;
        if (/[.{}]/.test(trimmed)) return false;
        if (/[\u0000-\u001f\u007f]/.test(trimmed)) return false;
        return true;
    }

    function sanitizeObjectColumn(raw) {
        if (!isPlainObject(raw)) return null;
        const label = typeof raw.label === 'string' ? raw.label.trim() : '';
        if (!isValidScopedName(label)) return null;

        const type = ['text', 'date', 'time', 'datetime'].indexOf(raw.type) !== -1 ? raw.type : 'text';
        let textMode = 'free';
        let options = [];
        if (type === 'text' && raw.textMode === 'choices' && Array.isArray(raw.options)) {
            const seenOptions = new Set();
            for (let i = 0; i < raw.options.length; i++) {
                if (typeof raw.options[i] !== 'string') continue;
                let option = raw.options[i].trim();
                if (!option) continue;
                if (option.length > MAX_OPTION_LENGTH) option = option.slice(0, MAX_OPTION_LENGTH).trim();
                const key = option.toLowerCase();
                if (!option || seenOptions.has(key)) continue;
                if (options.length >= MAX_OPTIONS) break;
                seenOptions.add(key);
                options.push(option);
            }
            if (options.length >= 2) textMode = 'choices';
            else options = [];
        }

        let format = '';
        if (type !== 'text') {
            format = typeof raw.format === 'string' ? raw.format.trim().slice(0, 100) : '';
            if (!format) format = DEFAULT_FORMATS[type];
        }

        return {
            label: label,
            type: type,
            format: format,
            textMode: textMode,
            options: options,
            allowEmpty: raw.allowEmpty === true
        };
    }

    function sanitizeObject(raw, sectionIds, seenFieldNames, seenIds) {
        if (!isPlainObject(raw)) return null;
        const name = typeof raw.name === 'string' ? raw.name.trim() : '';
        if (!isValidScopedName(name)) return null;
        const nameKey = name.toLowerCase();
        if (seenFieldNames.has(nameKey)) return null;

        const columns = [];
        const columnLabels = new Set();
        if (Array.isArray(raw.columns)) {
            const limit = Math.min(raw.columns.length, 40);
            for (let i = 0; i < limit; i++) {
                const column = sanitizeObjectColumn(raw.columns[i]);
                if (!column) continue;
                const key = column.label.toLowerCase();
                if (columnLabels.has(key)) continue;
                columnLabels.add(key);
                let id = isValidId(raw.columns[i].id) && !seenIds.has(raw.columns[i].id) ? raw.columns[i].id : genId('c');
                while (seenIds.has(id)) id = genId('c');
                seenIds.add(id);
                columns.push({
                    id: id,
                    label: column.label,
                    type: column.type,
                    format: column.format,
                    textMode: column.textMode,
                    options: column.options,
                    allowEmpty: column.allowEmpty
                });
            }
        }
        if (!columns.length) return null;

        const columnIds = new Set(columns.map(function (c) { return c.id; }));
        const labelColumnId = (typeof raw.labelColumnId === 'string' && columnIds.has(raw.labelColumnId)) ? raw.labelColumnId : columns[0].id;

        const rows = [];
        if (Array.isArray(raw.rows)) {
            const limit = Math.min(raw.rows.length, 300);
            for (let i = 0; i < limit; i++) {
                const rawRow = raw.rows[i];
                if (!isPlainObject(rawRow)) continue;
                let rowId = isValidId(rawRow.id) && !seenIds.has(rawRow.id) ? rawRow.id : genId('r');
                while (seenIds.has(rowId)) rowId = genId('r');
                seenIds.add(rowId);
                const rawCells = isPlainObject(rawRow.cells) ? rawRow.cells : {};
                const cells = {};
                for (let c = 0; c < columns.length; c++) {
                    const rawValue = rawCells[columns[c].id];
                    cells[columns[c].id] = typeof rawValue === 'string' ? rawValue : '';
                }
                rows.push({ id: rowId, cells: cells });
            }
        }
        if (!rows.length) return null;

        let objectIdValid = isValidId(raw.id) && !seenIds.has(raw.id) ? raw.id : genId('o');
        while (seenIds.has(objectIdValid)) objectIdValid = genId('o');
        seenIds.add(objectIdValid);
        seenFieldNames.add(nameKey);

        const sectionId = (typeof raw.sectionId === 'string' && sectionIds.has(raw.sectionId)) ? raw.sectionId : null;
        return {
            id: objectIdValid,
            name: name,
            sectionId: sectionId,
            allowEmpty: raw.allowEmpty === true,
            labelColumnId: labelColumnId,
            columns: columns,
            rows: rows
        };
    }
    function sanitizeTemplate(raw) {
        if (!isPlainObject(raw)) return null;

        const now = Date.now();
        const sections = [];
        const sectionIds = new Set();

        if (Array.isArray(raw.sections)) {
            const limit = Math.min(raw.sections.length, 80);
            for (let i = 0; i < limit; i++) {
                const section = raw.sections[i];
                if (!isPlainObject(section)) continue;
                let id = isValidId(section.id) && !sectionIds.has(section.id) ? section.id : genId('s');
                while (sectionIds.has(id)) id = genId('s');
                const name = cleanSingleLine(section.name, MAX_SECTION_NAME) || 'Section';
                sectionIds.add(id);
                sections.push({ id: id, name: name });
            }
        }

        const placeholders = [];
        const seenLabels = new Set();
        const seenIds = new Set();
        if (Array.isArray(raw.placeholders)) {
            const limit = Math.min(raw.placeholders.length, 300);
            for (let i = 0; i < limit; i++) {
                const placeholder = sanitizePlaceholder(raw.placeholders[i], sectionIds, seenLabels, seenIds);
                if (placeholder) placeholders.push(placeholder);
            }
        }

        const objects = [];
        const seenFieldNames = new Set(seenLabels);
        if (Array.isArray(raw.objects)) {
            const limit = Math.min(raw.objects.length, 50);
            for (let i = 0; i < limit; i++) {
                const object = sanitizeObject(raw.objects[i], sectionIds, seenFieldNames, seenIds);
                if (object) objects.push(object);
            }
        }

        let id = isValidId(raw.id) ? raw.id : genId('t');
        return {
            id: id,
            name: cleanSingleLine(raw.name, MAX_TEMPLATE_NAME) || 'Untitled template',
            text: typeof raw.text === 'string' ? raw.text : '',
            placeholders: placeholders,
            objects: objects,
            sections: sections,
            createdAt: finiteTimestamp(raw.createdAt, now),
            updatedAt: finiteTimestamp(raw.updatedAt, now)
        };
    }

    function sanitizeLibrary(raw) {
        const templates = [];
        const seenIds = new Set();

        if (isPlainObject(raw) && Array.isArray(raw.templates)) {
            const limit = Math.min(raw.templates.length, 500);
            for (let i = 0; i < limit; i++) {
                const template = sanitizeTemplate(raw.templates[i]);
                if (!template) continue;
                while (seenIds.has(template.id)) template.id = genId('t');
                seenIds.add(template.id);
                templates.push(template);
            }
        }

        let activeTemplateId = (isPlainObject(raw) && typeof raw.activeTemplateId === 'string') ? raw.activeTemplateId : null;
        if (!templates.some(function (t) { return t.id === activeTemplateId; })) {
            activeTemplateId = templates.length ? templates[0].id : null;
        }

        return {
            version: SCHEMA_VERSION,
            templates: templates,
            activeTemplateId: activeTemplateId
        };
    }

    // ==================== Tokens / ordering ====================

    function parseTemplate(template) {
        const text = (template && typeof template.text === 'string') ? template.text : '';
        const placeholders = (template && Array.isArray(template.placeholders)) ? template.placeholders : [];
        const byLabel = new Map();
        for (let i = 0; i < placeholders.length; i++) byLabel.set(placeholders[i].label, placeholders[i]);
        const objects = (template && Array.isArray(template.objects)) ? template.objects : [];
        const objectByName = new Map();
        for (let o = 0; o < objects.length; o++) objectByName.set(objects[o].name, objects[o]);

        function resolveFieldId(label) {
            const simple = byLabel.get(label);
            if (simple) return simple.id;
            const dot = label.indexOf('.');
            if (dot > 0) {
                const object = objectByName.get(label.slice(0, dot).trim());
                if (object) {
                    const columnLabel = label.slice(dot + 1).trim();
                    const columns = Array.isArray(object.columns) ? object.columns : [];
                    for (let c = 0; c < columns.length; c++) {
                        if (columns[c].label === columnLabel) return columns[c].id;
                    }
                }
            }
            return null;
        }

        const segments = [];
        const occurrences = [];
        const usedIds = new Set();
        const counts = new Map();
        const regex = /\{\{([^{}\r\n]+)\}\}/g;
        let lastIndex = 0;
        let match;

        while ((match = regex.exec(text)) !== null) {
            const label = match[1].trim();
            const fieldId = label ? resolveFieldId(label) : null;
            if (!fieldId) continue; // Unknown tokens stay as literal text.

            if (match.index > lastIndex) {
                segments.push({ type: 'text', text: text.slice(lastIndex, match.index) });
            }
            segments.push({ type: 'placeholder', placeholderId: fieldId });
            occurrences.push(fieldId);
            usedIds.add(fieldId);
            counts.set(fieldId, (counts.get(fieldId) || 0) + 1);
            lastIndex = match.index + match[0].length;
        }

        if (lastIndex < text.length) {
            segments.push({ type: 'text', text: text.slice(lastIndex) });
        }

        return { segments: segments, occurrences: occurrences, usedIds: usedIds, counts: counts };
    }

    function findUnknownTokens(text, placeholders, objects) {
        const source = typeof text === 'string' ? text : '';
        const known = new Set((placeholders || []).map(function (p) { return p.label; }));
        const objectList = Array.isArray(objects) ? objects : [];
        for (let o = 0; o < objectList.length; o++) {
            const object = objectList[o];
            const columns = Array.isArray(object.columns) ? object.columns : [];
            for (let c = 0; c < columns.length; c++) known.add(object.name + '.' + columns[c].label);
        }
        const seen = new Set();
        const unknown = [];
        const regex = /\{\{([^{}\r\n]+)\}\}/g;
        let match;
        while ((match = regex.exec(source)) !== null) {
            const label = match[1].trim();
            if (!label || known.has(label) || seen.has(label)) continue;
            seen.add(label);
            unknown.push(label);
        }
        return unknown;
    }

    function getOrderedPlaceholders(template, usedIds) {
        const placeholders = (template && Array.isArray(template.placeholders)) ? template.placeholders : [];
        const sections = (template && Array.isArray(template.sections)) ? template.sections : [];
        const validSectionIds = new Set(sections.map(function (s) { return s.id; }));
        const onlyUsed = usedIds instanceof Set;
        const groups = [];

        function keep(list) {
            return onlyUsed ? list.filter(function (p) { return usedIds.has(p.id); }) : list;
        }

        const ungrouped = keep(placeholders.filter(function (p) { return !p.sectionId || !validSectionIds.has(p.sectionId); }));
        if (ungrouped.length) {
            groups.push({ sectionId: null, name: null, placeholders: ungrouped });
        }

        for (let i = 0; i < sections.length; i++) {
            const section = sections[i];
            const items = keep(placeholders.filter(function (p) { return p.sectionId === section.id; }));
            if (onlyUsed && !items.length) continue;
            groups.push({ sectionId: section.id, name: section.name, placeholders: items });
        }

        return groups;
    }

    function getFillFields(template, usedIds) {
        const groups = getOrderedPlaceholders(template, usedIds);
        const fields = [];
        const numbers = new Map();
        for (let g = 0; g < groups.length; g++) {
            const items = groups[g].placeholders;
            for (let i = 0; i < items.length; i++) {
                fields.push(items[i]);
                numbers.set(items[i].id, fields.length);
            }
        }
        return { groups: groups, fields: fields, numbers: numbers };
    }

    // ==================== Objects / unified field helpers ====================

    function getObjectRowLabel(object, row) {
        if (!object || !row) return '';
        const labelColumn = (object.columns || []).find(function (c) { return c.id === object.labelColumnId; }) || (object.columns || [])[0];
        const value = labelColumn && row.cells ? row.cells[labelColumn.id] : '';
        const trimmed = typeof value === 'string' ? value.trim() : '';
        if (trimmed) return trimmed;
        const index = (object.rows || []).indexOf(row);
        return 'Row ' + (index >= 0 ? index + 1 : 1);
    }

    function getFieldToken(field) {
        if (!field) return '';
        if (field.kind === 'property') return '{{' + field.objectName + '.' + field.name + '}}';
        return '{{' + field.label + '}}';
    }

    function makePropertyField(object, column) {
        return {
            id: column.id,
            kind: 'property',
            label: object.name + '.' + column.label,
            name: column.label,
            type: column.type,
            format: column.format,
            textMode: column.textMode,
            options: column.options,
            allowEmpty: column.allowEmpty,
            sectionId: object.sectionId || null,
            objectId: object.id,
            objectName: object.name,
            columnId: column.id
        };
    }

    function getFieldCatalog(template) {
        const fields = [];
        const byId = new Map();
        const placeholders = (template && Array.isArray(template.placeholders)) ? template.placeholders : [];
        for (let i = 0; i < placeholders.length; i++) {
            const field = Object.assign({}, placeholders[i], { kind: 'placeholder' });
            fields.push(field);
            byId.set(field.id, field);
        }
        const objects = (template && Array.isArray(template.objects)) ? template.objects : [];
        for (let o = 0; o < objects.length; o++) {
            const object = objects[o];
            const columns = Array.isArray(object.columns) ? object.columns : [];
            for (let c = 0; c < columns.length; c++) {
                const field = makePropertyField(object, columns[c]);
                fields.push(field);
                byId.set(field.id, field);
            }
        }
        return { fields: fields, byId: byId };
    }

    function getFormLayout(template, usedIds) {
        const onlyUsed = usedIds instanceof Set;
        const placeholders = (template && Array.isArray(template.placeholders)) ? template.placeholders : [];
        const objects = (template && Array.isArray(template.objects)) ? template.objects : [];
        const sections = (template && Array.isArray(template.sections)) ? template.sections : [];
        const validSectionIds = new Set(sections.map(function (s) { return s.id; }));
        const groups = [];

        function belongsToSection(sectionId, sectionKey) {
            const normalized = (sectionId && validSectionIds.has(sectionId)) ? sectionId : null;
            return normalized === sectionKey;
        }

        function collectGroup(sectionKey, name, alwaysInclude) {
            const fields = [];
            for (let i = 0; i < placeholders.length; i++) {
                const p = placeholders[i];
                if (!belongsToSection(p.sectionId, sectionKey)) continue;
                if (onlyUsed && !usedIds.has(p.id)) continue;
                fields.push(Object.assign({}, p, { kind: 'placeholder' }));
            }

            const objectItems = [];
            for (let o = 0; o < objects.length; o++) {
                const object = objects[o];
                if (!belongsToSection(object.sectionId, sectionKey)) continue;
                const columns = (object.columns || [])
                    .filter(function (column) { return !onlyUsed || usedIds.has(column.id); })
                    .map(function (column) { return makePropertyField(object, column); });
                if (onlyUsed && !columns.length) continue;
                objectItems.push({ object: object, columns: columns });
            }

            if (fields.length || objectItems.length || alwaysInclude) {
                groups.push({ sectionId: sectionKey, name: name, fields: fields, objects: objectItems });
            }
        }

        collectGroup(null, null, false);
        for (let s = 0; s < sections.length; s++) {
            collectGroup(sections[s].id, sections[s].name, !onlyUsed);
        }

        const fieldsFlat = [];
        const numbers = new Map();
        groups.forEach(function (group) {
            group.fields.forEach(function (field) {
                fieldsFlat.push(field);
                numbers.set(field.id, fieldsFlat.length);
            });
            group.objects.forEach(function (item) {
                item.columns.forEach(function (field) {
                    fieldsFlat.push(field);
                    numbers.set(field.id, fieldsFlat.length);
                });
            });
        });

        return { groups: groups, fields: fieldsFlat, numbers: numbers };
    }

    function getRawFieldValue(template, field, values) {
        const vals = values || {};
        if (field && field.kind === 'property') {
            const objects = (template && Array.isArray(template.objects)) ? template.objects : [];
            const object = objects.find(function (o) { return o.id === field.objectId; });
            if (!object) return '';
            const rowId = vals[object.id];
            if (!rowId) return '';
            const row = (object.rows || []).find(function (r) { return r.id === rowId; });
            if (!row || !row.cells) return '';
            const value = row.cells[field.columnId];
            return typeof value === 'string' ? value : '';
        }
        const value = vals[field.id];
        return typeof value === 'string' ? value : '';
    }

    function scopedTokenRegex(objectName, columnLabel) {
        return new RegExp('\\{\\{\\s*' + escapeRegExp(objectName) + '\\s*\\.\\s*' + escapeRegExp(columnLabel) + '\\s*\\}\\}', 'g');
    }

    function replaceScopedTokenInText(text, objectName, columnLabel, newObjectName, newColumnLabel) {
        const source = typeof text === 'string' ? text : '';
        return source.replace(scopedTokenRegex(objectName, columnLabel), function () {
            return (newObjectName == null || newColumnLabel == null) ? '' : '{{' + newObjectName + '.' + newColumnLabel + '}}';
        });
    }

    function countScopedTokenOccurrences(text, objectName, columnLabel) {
        const source = typeof text === 'string' ? text : '';
        const matches = source.match(scopedTokenRegex(objectName, columnLabel));
        return matches ? matches.length : 0;
    }

    function getObjectNameError(rawName, template, excludeObjectId) {
        const name = typeof rawName === 'string' ? rawName.trim() : '';
        if (!name) return 'Enter an object name.';
        if (name.length > MAX_LABEL_LENGTH) return 'Keep the object name to ' + MAX_LABEL_LENGTH + ' characters or fewer.';
        if (/\./.test(name)) return 'Object names can\u2019t contain "." because it separates object and property tokens.';
        if (/[{}]/.test(name)) return 'Object names can\u2019t contain { or }.';
        if (/[\u0000-\u001f\u007f]/.test(name)) return 'Object names can\u2019t contain line breaks or control characters.';
        const lower = name.toLowerCase();
        const placeholders = (template && Array.isArray(template.placeholders)) ? template.placeholders : [];
        if (placeholders.some(function (p) { return String(p.label).toLowerCase() === lower; })) {
            return 'A placeholder named \u201c' + name + '\u201d already exists. Pick another object name.';
        }
        const objects = (template && Array.isArray(template.objects)) ? template.objects : [];
        if (objects.some(function (o) { return o.id !== excludeObjectId && String(o.name).toLowerCase() === lower; })) {
            return 'An object named \u201c' + name + '\u201d already exists.';
        }
        return '';
    }

    function getColumnLabelError(rawLabel, object, excludeColumnId) {
        const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
        if (!label) return 'Enter a column name.';
        if (label.length > MAX_LABEL_LENGTH) return 'Keep the column name to ' + MAX_LABEL_LENGTH + ' characters or fewer.';
        if (/\./.test(label)) return 'Column names can\u2019t contain "." because it separates object and property tokens.';
        if (/[{}]/.test(label)) return 'Column names can\u2019t contain { or }.';
        if (/[\u0000-\u001f\u007f]/.test(label)) return 'Column names can\u2019t contain line breaks or control characters.';
        const lower = label.toLowerCase();
        const columns = (object && Array.isArray(object.columns)) ? object.columns : [];
        if (columns.some(function (c) { return c.id !== excludeColumnId && String(c.label).toLowerCase() === lower; })) {
            return 'A column named \u201c' + label + '\u201d already exists in this object.';
        }
        return '';
    }

    function getObjectDataErrors(object) {
        const errors = [];
        if (!object) return ['Object is missing.'];
        const columns = Array.isArray(object.columns) ? object.columns : [];
        const rows = Array.isArray(object.rows) ? object.rows : [];
        if (!columns.length) errors.push('Add at least one column.');
        if (!rows.length) errors.push('Add at least one row.');
        if (!errors.length) {
            const labelColumn = columns.find(function (c) { return c.id === object.labelColumnId; }) || columns[0];
            const seenLabels = new Map();
            rows.forEach(function (row, rowIndex) {
                const rowName = 'Row ' + (rowIndex + 1);
                const labelValue = row && row.cells ? String(row.cells[labelColumn.id] || '').trim() : '';
                if (!labelValue) {
                    errors.push(rowName + ': fill the row label column \u201c' + labelColumn.label + '\u201d.');
                } else {
                    const key = labelValue.toLowerCase();
                    if (seenLabels.has(key)) errors.push(rowName + ': duplicate row label \u201c' + labelValue + '\u201d.');
                    else seenLabels.set(key, true);
                }
                columns.forEach(function (column) {
                    const value = row && row.cells && typeof row.cells[column.id] === 'string' ? row.cells[column.id].trim() : '';
                    const prefix = rowName + ' \u00b7 \u201c' + column.label + '\u201d';
                    if (!value) {
                        if (!column.allowEmpty) errors.push(prefix + ' is required.');
                        return;
                    }
                    if (column.type === 'text') {
                        if (column.textMode === 'choices' && (column.options || []).indexOf(value) === -1) {
                            errors.push(prefix + ' must be one of its choices.');
                        }
                    } else if (!parseTemporalParts(column.type, value)) {
                        errors.push(prefix + ' is not a valid ' + (column.type === 'datetime' ? 'date and time' : column.type) + '.');
                    }
                });
            });
        }
        return errors;
    }
    // ==================== Date / time formatting ====================

    function daysInMonth(year, month) {
        const leap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        return [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
    }

    function parseTemporalParts(type, raw) {
        if (typeof raw !== 'string' || !raw) return null;

        let year;
        let month;
        let day;
        let hours = 0;
        let minutes = 0;
        let match;

        if (type === 'date') {
            match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
            if (!match) return null;
            year = Number(match[1]);
            month = Number(match[2]);
            day = Number(match[3]);
        } else if (type === 'time') {
            match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(raw);
            if (!match) return null;
            year = 2026;
            month = 3;
            day = 4;
            hours = Number(match[1]);
            minutes = Number(match[2]);
        } else if (type === 'datetime') {
            match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?$/.exec(raw);
            if (!match) return null;
            year = Number(match[1]);
            month = Number(match[2]);
            day = Number(match[3]);
            hours = Number(match[4]);
            minutes = Number(match[5]);
        } else {
            return null;
        }

        if (year < 1 || year > 9999) return null;
        if (month < 1 || month > 12) return null;
        if (day < 1 || day > daysInMonth(year, month)) return null;
        if (hours < 0 || hours > 23) return null;
        if (minutes < 0 || minutes > 59) return null;

        const date = new Date(2000, 0, 1);
        date.setFullYear(year, month - 1, day);

        return {
            year: year,
            month: month,
            day: day,
            hours: hours,
            minutes: minutes,
            weekdayIndex: date.getDay()
        };
    }

    function formatTemporal(type, pattern, raw) {
        if (typeof pattern !== 'string' || !pattern.trim()) return null;
        const parts = parseTemporalParts(type, raw);
        if (!parts) return null;

        const pad2 = function (n) { return String(n).padStart(2, '0'); };
        const hour12 = parts.hours % 12 || 12;
        const tokenValues = {
            YYYY: String(parts.year).padStart(4, '0'),
            YY: pad2(parts.year % 100),
            MMMM: MONTHS_LONG[parts.month - 1],
            MMM: MONTHS_SHORT[parts.month - 1],
            MM: pad2(parts.month),
            M: String(parts.month),
            DD: pad2(parts.day),
            D: String(parts.day),
            dddd: WEEKDAYS_LONG[parts.weekdayIndex],
            ddd: WEEKDAYS_SHORT[parts.weekdayIndex],
            HH: pad2(parts.hours),
            H: String(parts.hours),
            hh: pad2(hour12),
            h: String(hour12),
            mm: pad2(parts.minutes),
            m: String(parts.minutes),
            A: parts.hours < 12 ? 'AM' : 'PM',
            a: parts.hours < 12 ? 'am' : 'pm'
        };

        let output = '';
        let index = 0;
        while (index < pattern.length) {
            const char = pattern[index];
            if (char === '[') {
                const close = pattern.indexOf(']', index + 1);
                if (close !== -1) {
                    output += pattern.slice(index + 1, close);
                    index = close + 1;
                    continue;
                }
            }
            let matched = false;
            for (let t = 0; t < FORMAT_TOKENS.length; t++) {
                const token = FORMAT_TOKENS[t];
                if (pattern.startsWith(token, index)) {
                    output += tokenValues[token];
                    index += token.length;
                    matched = true;
                    break;
                }
            }
            if (!matched) {
                output += char;
                index += 1;
            }
        }
        return output;
    }

    function getFormatPresets(type) {
        const values = FORMAT_PRESET_VALUES[type];
        if (!values) return [];
        return values.map(function (value) {
            return { value: value, label: formatTemporal(type, value, SAMPLE_RAW[type]) };
        });
    }

    function getFilledText(placeholder, rawValue) {
        if (!placeholder || typeof rawValue !== 'string' || rawValue === '') return null;

        if (placeholder.type === 'text') {
            if (placeholder.textMode === 'choices') {
                if (!Array.isArray(placeholder.options) || placeholder.options.indexOf(rawValue) === -1) return null;
                return rawValue;
            }
            const trimmed = rawValue.trim();
            return trimmed ? trimmed : null;
        }

        const formatted = formatTemporal(placeholder.type, placeholder.format, rawValue);
        return (formatted === null || formatted === '') ? null : formatted;
    }

    // ==================== Editing helpers ====================

    function replaceTokenInText(text, label, newLabel) {
        const source = typeof text === 'string' ? text : '';
        return source.replace(tokenRegexForLabel(label), function () {
            return newLabel == null ? '' : '{{' + newLabel + '}}';
        });
    }

    function countTokenOccurrences(text, label) {
        const source = typeof text === 'string' ? text : '';
        const matches = source.match(tokenRegexForLabel(label));
        return matches ? matches.length : 0;
    }

    function buildMessage(template, values) {
        const info = parseTemplate(template);
        const catalog = getFieldCatalog(template);
        const vals = values || {};
        let output = '';

        for (let i = 0; i < info.segments.length; i++) {
            const segment = info.segments[i];
            if (segment.type === 'text') {
                output += segment.text;
                continue;
            }
            const field = catalog.byId.get(segment.placeholderId);
            if (!field) continue;
            const raw = getRawFieldValue(template, field, vals);
            const value = getFilledText(field, raw);
            if (value !== null) output += value;
        }
        return output;
    }

    function getLabelError(rawLabel, template, excludeId) {
        const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
        if (!label) return 'Enter a label.';
        if (label.length > MAX_LABEL_LENGTH) return 'Keep the label to ' + MAX_LABEL_LENGTH + ' characters or fewer.';
        if (/[{}]/.test(label)) return 'Labels can\u2019t contain { or }.';
        if (/[\u0000-\u001f\u007f]/.test(label)) return 'Labels can\u2019t contain line breaks or control characters.';

        const lower = label.toLowerCase();
        const placeholders = (template && Array.isArray(template.placeholders)) ? template.placeholders : [];
        for (let i = 0; i < placeholders.length; i++) {
            const p = placeholders[i];
            if (p.id === excludeId) continue;
            if (String(p.label).toLowerCase() === lower) {
                return 'A placeholder named \u201c' + label + '\u201d already exists.';
            }
        }

        const objects = (template && Array.isArray(template.objects)) ? template.objects : [];
        for (let o = 0; o < objects.length; o++) {
            const object = objects[o];
            if (String(object.name).toLowerCase() === lower) {
                return 'An object named \u201c' + label + '\u201d already exists. Pick another label.';
            }
            const columns = Array.isArray(object.columns) ? object.columns : [];
            for (let c = 0; c < columns.length; c++) {
                if ((object.name + '.' + columns[c].label).toLowerCase() === lower) {
                    return 'That label is already used by the object token {{' + object.name + '.' + columns[c].label + '}}.';
                }
            }
        }
        return '';
    }

    function getChoicesError(options) {
        const list = Array.isArray(options) ? options.map(function (o) { return String(o == null ? '' : o).trim(); }) : [];
        if (list.length < 2) return 'Add at least two options.';
        if (list.some(function (o) { return !o; })) return 'Every option needs a label.';
        if (list.some(function (o) { return o.length > MAX_OPTION_LENGTH; })) {
            return 'Keep each option to ' + MAX_OPTION_LENGTH + ' characters or fewer.';
        }
        if (list.length > MAX_OPTIONS) return 'Use ' + MAX_OPTIONS + ' options or fewer.';
        const seen = new Set();
        for (let i = 0; i < list.length; i++) {
            const key = list[i].toLowerCase();
            if (seen.has(key)) return 'Option labels must be unique \u2014 \u201c' + list[i] + '\u201d appears twice.';
            seen.add(key);
        }
        return '';
    }

    // ==================== Template lifecycle helpers ====================

    function uniqueName(base, firstSuffix, templates) {
        const list = Array.isArray(templates) ? templates : [];
        const cleanBase = cleanSingleLine(base, MAX_TEMPLATE_NAME) || 'Untitled template';
        const suffixOne = firstSuffix || ' (copy)';
        const exists = function (name) {
            const lower = name.toLowerCase();
            return list.some(function (t) { return String(t.name).toLowerCase() === lower; });
        };
        if (!exists(cleanBase)) return cleanBase;

        for (let n = 1; n < 1000; n++) {
            const suffix = n === 1 ? suffixOne : suffixOne.replace(/\)$/, ' ' + n + ')');
            const room = Math.max(1, MAX_TEMPLATE_NAME - suffix.length);
            const candidate = (cleanBase.slice(0, room) + suffix).trim();
            if (!exists(candidate)) return candidate;
        }
        return (cleanBase.slice(0, 60) + ' (' + Date.now() + ')').trim();
    }

    function cloneTemplateWithNewIds(source) {
        const now = Date.now();
        const sections = source.sections.map(function (section) {
            return { id: genId('s'), name: section.name };
        });
        const sectionMap = new Map();
        for (let i = 0; i < source.sections.length; i++) {
            sectionMap.set(source.sections[i].id, sections[i].id);
        }
        const placeholders = source.placeholders.map(function (p) {
            return {
                id: genId('p'),
                label: p.label,
                type: p.type,
                format: p.format || '',
                textMode: p.textMode === 'choices' ? 'choices' : 'free',
                options: Array.isArray(p.options) ? p.options.slice() : [],
                allowEmpty: p.allowEmpty === true,
                sectionId: (p.sectionId && sectionMap.has(p.sectionId)) ? sectionMap.get(p.sectionId) : null
            };
        });
        const objects = (Array.isArray(source.objects) ? source.objects : []).map(function (object) {
            const columnMap = new Map();
            const columns = object.columns.map(function (column) {
                const id = genId('c');
                columnMap.set(column.id, id);
                return {
                    id: id,
                    label: column.label,
                    type: column.type,
                    format: column.format || '',
                    textMode: column.textMode === 'choices' ? 'choices' : 'free',
                    options: Array.isArray(column.options) ? column.options.slice() : [],
                    allowEmpty: column.allowEmpty === true
                };
            });
            const rows = object.rows.map(function (row) {
                const cells = {};
                object.columns.forEach(function (column) {
                    const value = row.cells && typeof row.cells[column.id] === 'string' ? row.cells[column.id] : '';
                    cells[columnMap.get(column.id)] = value;
                });
                return { id: genId('r'), cells: cells };
            });
            return {
                id: genId('o'),
                name: object.name,
                sectionId: (object.sectionId && sectionMap.has(object.sectionId)) ? sectionMap.get(object.sectionId) : null,
                allowEmpty: object.allowEmpty === true,
                labelColumnId: columnMap.get(object.labelColumnId) || (columns[0] ? columns[0].id : null),
                columns: columns,
                rows: rows
            };
        });

        return {
            id: genId('t'),
            name: source.name,
            text: source.text,
            placeholders: placeholders,
            objects: objects,
            sections: sections,
            createdAt: now,
            updatedAt: now
        };
    }

    function extractBackupTemplates(data) {
        let rawTemplates = null;
        if (Array.isArray(data)) {
            rawTemplates = data;
        } else if (isPlainObject(data) && data.app === 'template-filler' && Array.isArray(data.templates)) {
            rawTemplates = data.templates;
        }

        if (!rawTemplates) return { ok: false, error: 'That file isn\u2019t a Template Filler backup.' };
        if (!rawTemplates.length) return { ok: false, error: 'That backup doesn\u2019t contain any templates.' };
        if (rawTemplates.length > MAX_IMPORT_TEMPLATES) {
            return { ok: false, error: 'That backup has more than ' + MAX_IMPORT_TEMPLATES + ' templates. Import it in smaller parts.' };
        }

        const templates = [];
        let skipped = 0;
        for (let i = 0; i < rawTemplates.length; i++) {
            const item = rawTemplates[i];
            const looksLikeTemplate = isPlainObject(item) && (
                typeof item.text === 'string' ||
                typeof item.name === 'string' ||
                Array.isArray(item.placeholders) ||
                Array.isArray(item.sections)
            );
            const template = looksLikeTemplate ? sanitizeTemplate(item) : null;
            if (template) templates.push(template);
            else skipped += 1;
        }
        if (!templates.length) return { ok: false, error: 'No usable templates were found in that file.' };
        return { ok: true, templates: templates, skipped: skipped };
    }

    // ==================== Portable template files ====================

    function looksLikeTemplateObject(item) {
        return isPlainObject(item) && (
            typeof item.text === 'string' ||
            typeof item.name === 'string' ||
            Array.isArray(item.placeholders) ||
            Array.isArray(item.sections)
        );
    }

    function looksLikeLegacyTemplate(raw) {
        if (!isPlainObject(raw)) return false;
        if (typeof raw.id === 'string') return true;
        if (Array.isArray(raw.placeholders)) {
            return raw.placeholders.some(function (p) {
                return isPlainObject(p) && (typeof p.id === 'string' || Object.prototype.hasOwnProperty.call(p, 'sectionId'));
            });
        }
        return false;
    }

    function serializeTemplate(template) {
        const sections = [];
        const sectionNameByKey = new Map();
        const sectionNameById = new Map();

        const rawSections = (template && Array.isArray(template.sections)) ? template.sections : [];
        for (let i = 0; i < rawSections.length; i++) {
            const section = rawSections[i];
            if (!isPlainObject(section)) continue;
            const name = cleanSingleLine(section.name, MAX_SECTION_NAME) || 'Section';
            const key = name.toLowerCase();
            if (!sectionNameByKey.has(key)) {
                sectionNameByKey.set(key, name);
                sections.push(name);
            }
            sectionNameById.set(section.id, sectionNameByKey.get(key));
        }

        const placeholders = [];
        const rawPlaceholders = (template && Array.isArray(template.placeholders)) ? template.placeholders : [];
        for (let i = 0; i < rawPlaceholders.length; i++) {
            const p = rawPlaceholders[i];
            if (!isPlainObject(p)) continue;
            const out = { label: p.label, type: p.type };
            if (p.type === 'text') {
                if (p.textMode === 'choices' && Array.isArray(p.options) && p.options.length >= 2) {
                    out.options = p.options.slice();
                }
            } else if (p.type === 'date' || p.type === 'time' || p.type === 'datetime') {
                out.format = p.format || DEFAULT_FORMATS[p.type];
            }
            if (p.allowEmpty === true) out.allowEmpty = true;
            if (p.sectionId && sectionNameById.has(p.sectionId)) out.section = sectionNameById.get(p.sectionId);
            placeholders.push(out);
        }

        const serializedObjects = [];
        const rawObjects = (template && Array.isArray(template.objects)) ? template.objects : [];
        for (let o = 0; o < rawObjects.length; o++) {
            const object = rawObjects[o];
            if (!isPlainObject(object)) continue;
            const objectColumns = Array.isArray(object.columns) ? object.columns : [];
            const objectRows = Array.isArray(object.rows) ? object.rows : [];
            if (!objectColumns.length) continue;
            const columnLabels = [];
            const columnById = new Map();
            const columnsOut = [];
            for (let c = 0; c < objectColumns.length; c++) {
                const column = objectColumns[c];
                if (!isPlainObject(column)) continue;
                const columnOut = { label: column.label, type: column.type };
                if (column.type === 'text') {
                    if (column.textMode === 'choices' && Array.isArray(column.options) && column.options.length >= 2) columnOut.options = column.options.slice();
                } else if (column.type === 'date' || column.type === 'time' || column.type === 'datetime') {
                    columnOut.format = column.format || DEFAULT_FORMATS[column.type];
                }
                if (column.allowEmpty === true) columnOut.allowEmpty = true;
                columnsOut.push(columnOut);
                columnLabels.push(column.label);
                columnById.set(column.id, column);
            }
            const labelColumn = columnById.get(object.labelColumnId) || columnById.get(objectColumns[0].id) || null;
            const sourceColumns = columnsOut.map(function (columnOut) {
                return objectColumns.find(function (c) { return isPlainObject(c) && c.label === columnOut.label; }) || null;
            });
            const rowsOut = objectRows.map(function (row) {
                const rowOut = {};
                columnsOut.forEach(function (columnOut, index) {
                    const sourceColumn = sourceColumns[index];
                    const value = (row && row.cells && sourceColumn) ? row.cells[sourceColumn.id] : '';
                    rowOut[columnOut.label] = typeof value === 'string' ? value : '';
                });
                return rowOut;
            });
            const objectOut = { name: cleanSingleLine(object.name, MAX_LABEL_LENGTH) || 'Object' };
            if (object.sectionId && sectionNameById.has(object.sectionId)) objectOut.section = sectionNameById.get(object.sectionId);
            if (object.allowEmpty === true) objectOut.allowEmpty = true;
            objectOut.labelColumn = labelColumn ? labelColumn.label : columnLabels[0];
            objectOut.columns = columnsOut;
            objectOut.rows = rowsOut;
            serializedObjects.push(objectOut);
        }

        const document = {
            name: cleanSingleLine(template && template.name, MAX_TEMPLATE_NAME) || 'Untitled template',
            text: (template && typeof template.text === 'string') ? template.text : ''
        };
        if (sections.length) document.sections = sections;
        document.placeholders = placeholders;
        if (serializedObjects.length) document.objects = serializedObjects;
        return document;
    }

    function serializeExportDocument(templates) {
        const list = Array.isArray(templates) ? templates : [];
        if (list.length === 1) return serializeTemplate(list[0]);
        return list.map(function (template) { return serializeTemplate(template); });
    }

    function createBlankTemplateDocument() {
        return {
            name: '',
            text: '',
            sections: [],
            placeholders: [
                { label: '', type: 'text' }
            ]
        };
    }

    function parseImportDocument(data) {
        if (Array.isArray(data)) {
            if (!data.length) return { ok: false, error: 'That file doesn\u2019t contain any templates.' };
            if (data.length > MAX_IMPORT_TEMPLATES) {
                return { ok: false, error: 'That file has more than ' + MAX_IMPORT_TEMPLATES + ' templates. Import it in smaller parts.' };
            }
            return {
                ok: true,
                legacy: false,
                entries: data.map(function (raw) { return { raw: raw, legacy: looksLikeLegacyTemplate(raw) }; })
            };
        }

        if (isPlainObject(data) && data.app === 'template-filler' && Array.isArray(data.templates)) {
            if (!data.templates.length) return { ok: false, error: 'That file doesn\u2019t contain any templates.' };
            if (data.templates.length > MAX_IMPORT_TEMPLATES) {
                return { ok: false, error: 'That file has more than ' + MAX_IMPORT_TEMPLATES + ' templates. Import it in smaller parts.' };
            }
            return {
                ok: true,
                legacy: true,
                entries: data.templates.map(function (raw) { return { raw: raw, legacy: true }; })
            };
        }

        if (looksLikeTemplateObject(data)) {
            const legacy = looksLikeLegacyTemplate(data);
            return { ok: true, legacy: legacy, entries: [{ raw: data, legacy: legacy }] };
        }

        return { ok: false, error: 'That file isn\u2019t a Template Filler template or export.' };
    }

    function parseLegacyImportEntry(raw) {
        if (!looksLikeTemplateObject(raw)) {
            return { ok: false, errors: ['Entry isn\u2019t a template object.'], warnings: [], template: null };
        }
        const originalName = typeof raw.name === 'string' ? cleanSingleLine(raw.name, MAX_TEMPLATE_NAME) : '';
        const rawCount = Array.isArray(raw.placeholders) ? raw.placeholders.length : 0;
        const template = sanitizeTemplate(raw);
        const warnings = [];
        if (!originalName) warnings.push('Template had no name; it was named \u201cUntitled template\u201d.');
        if (rawCount > template.placeholders.length) {
            const skipped = rawCount - template.placeholders.length;
            warnings.push(skipped + ' invalid or duplicate placeholder' + (skipped === 1 ? ' was' : 's were') + ' skipped.');
        }
        return { ok: true, errors: [], warnings: warnings, template: template };
    }

    function readPortableColumnSettings(rp, display, errors, warnings) {
        const errorsBefore = errors.length;
        const type = typeof rp.type === 'string' ? rp.type.trim() : '';
        const typeOk = ['text', 'date', 'time', 'datetime'].indexOf(type) !== -1;
        if (!typeOk) {
            errors.push(display + ': type must be text, date, time, or datetime.');
            return null;
        }

        let format = '';
        let textMode = 'free';
        let options = [];
        let allowEmpty = false;

        if (type === 'text') {
            if (rp.options !== undefined && rp.options !== null) {
                if (!Array.isArray(rp.options)) {
                    errors.push(display + ': options must be a list of labels.');
                } else if (rp.options.length < 2) {
                    errors.push(display + ': needs at least two options, or omit options for free text.');
                } else {
                    const cleanOptions = [];
                    const seenOptions = new Set();
                    let optionsOk = true;
                    for (let o = 0; o < rp.options.length; o++) {
                        const option = rp.options[o];
                        if (typeof option !== 'string') {
                            errors.push(display + ': every option must be text.');
                            optionsOk = false;
                            continue;
                        }
                        const cleanOption = option.trim();
                        if (!cleanOption) {
                            errors.push(display + ': every option needs a label.');
                            optionsOk = false;
                            continue;
                        }
                        if (cleanOption.length > MAX_OPTION_LENGTH) {
                            errors.push(display + ': option \u201c' + cleanOption.slice(0, 20) + '\u2026\u201d must be ' + MAX_OPTION_LENGTH + ' characters or fewer.');
                            optionsOk = false;
                            continue;
                        }
                        const key = cleanOption.toLowerCase();
                        if (seenOptions.has(key)) {
                            errors.push(display + ': option \u201c' + cleanOption + '\u201d is duplicated.');
                            optionsOk = false;
                            continue;
                        }
                        seenOptions.add(key);
                        cleanOptions.push(cleanOption);
                    }
                    if (optionsOk && cleanOptions.length > MAX_OPTIONS) {
                        errors.push(display + ': use ' + MAX_OPTIONS + ' options or fewer.');
                        optionsOk = false;
                    }
                    if (optionsOk) {
                        textMode = 'choices';
                        options = cleanOptions;
                    }
                }
            }
        } else if (rp.format !== undefined && rp.format !== null) {
            if (typeof rp.format !== 'string') {
                errors.push(display + ': format must be text.');
            } else {
                const cleanFormat = rp.format.trim();
                if (!cleanFormat) {
                    format = DEFAULT_FORMATS[type];
                    warnings.push(display + ': empty format replaced with the default \u201c' + DEFAULT_FORMATS[type] + '\u201d.');
                } else if (cleanFormat.length > 100) {
                    format = cleanFormat.slice(0, 100);
                    warnings.push(display + ': format was shortened to 100 characters.');
                } else {
                    format = cleanFormat;
                }
            }
        } else {
            format = DEFAULT_FORMATS[type];
        }

        if (rp.allowEmpty !== undefined) {
            if (typeof rp.allowEmpty !== 'boolean') {
                errors.push(display + ': allowEmpty must be true or false.');
            } else {
                allowEmpty = rp.allowEmpty;
            }
        }

        if (errors.length !== errorsBefore) return null;
        return { type: type, format: format, textMode: textMode, options: options, allowEmpty: allowEmpty };
    }

    function parsePortableObject(rawObject, context) {
        const errors = context.errors;
        const warnings = context.warnings;
        const errorsBefore = errors.length;
        if (!isPlainObject(rawObject)) {
            errors.push('Object ' + (context.index + 1) + ' must be an object.');
            return null;
        }

        const name = typeof rawObject.name === 'string' ? rawObject.name.replace(/\s+/g, ' ').trim() : '';
        const display = name ? 'Object \u201c' + name + '\u201d' : 'Object ' + (context.index + 1);
        if (!name) {
            errors.push(display + ': name is required.');
        } else if (name.length > MAX_LABEL_LENGTH) {
            errors.push('Object \u201c' + name.slice(0, 24) + '\u2026\u201d: name must be ' + MAX_LABEL_LENGTH + ' characters or fewer.');
        } else if (/\./.test(name) || /[{}]/.test(name)) {
            errors.push('Object \u201c' + name + '\u201d: name can\u2019t contain "." or { } characters.');
        } else if (/[\u0000-\u001f\u007f]/.test(name)) {
            errors.push('Object \u201c' + name + '\u201d: name can\u2019t contain line breaks or control characters.');
        } else if (context.seenFieldNames.has(name.toLowerCase())) {
            errors.push('Object \u201c' + name + '\u201d: name is already used by another placeholder or object.');
        } else {
            context.seenFieldNames.add(name.toLowerCase());
        }

        let sectionId = null;
        if (rawObject.section !== undefined && rawObject.section !== null) {
            if (typeof rawObject.section !== 'string') {
                errors.push(display + ': section must be a section name.');
            } else {
                const cleanSection = cleanSingleLine(rawObject.section, MAX_SECTION_NAME);
                if (cleanSection) {
                    const section = context.findOrAddSection(cleanSection, true);
                    if (section) sectionId = section.id;
                }
            }
        }

        let allowEmpty = false;
        if (rawObject.allowEmpty !== undefined) {
            if (typeof rawObject.allowEmpty !== 'boolean') errors.push(display + ': allowEmpty must be true or false.');
            else allowEmpty = rawObject.allowEmpty;
        }

        const columns = [];
        const seenColumns = new Set();
        if (!Array.isArray(rawObject.columns) || !rawObject.columns.length) {
            errors.push(display + ': add at least one column.');
        } else {
            for (let i = 0; i < rawObject.columns.length; i++) {
                const rc = rawObject.columns[i];
                const colTag = display + ', column ' + (i + 1);
                if (!isPlainObject(rc)) {
                    errors.push(colTag + ' must be an object.');
                    continue;
                }
                const label = typeof rc.label === 'string' ? rc.label.trim() : '';
                let labelOk = true;
                if (!label) {
                    errors.push(display + ', column ' + (i + 1) + ': label is required.');
                    labelOk = false;
                } else if (label.length > MAX_LABEL_LENGTH) {
                    errors.push(display + ': column \u201c' + label.slice(0, 24) + '\u2026\u201d name must be ' + MAX_LABEL_LENGTH + ' characters or fewer.');
                    labelOk = false;
                } else if (/\./.test(label) || /[{}]/.test(label)) {
                    errors.push(display + ': column \u201c' + label + '\u201d can\u2019t contain "." or { } characters.');
                    labelOk = false;
                } else if (/[\u0000-\u001f\u007f]/.test(label)) {
                    errors.push(display + ': column \u201c' + label + '\u201d can\u2019t contain line breaks or control characters.');
                    labelOk = false;
                } else if (seenColumns.has(label.toLowerCase())) {
                    errors.push(display + ': column \u201c' + label + '\u201d is duplicated.');
                    labelOk = false;
                } else {
                    seenColumns.add(label.toLowerCase());
                }

                const colDisplay = labelOk && label ? 'Object \u201c' + (name || '') + '\u201d, column \u201c' + label + '\u201d' : colTag;
                const settings = readPortableColumnSettings(rc, colDisplay, errors, warnings);
                if (settings) {
                    columns.push({
                        id: genId('c'),
                        label: label,
                        type: settings.type,
                        format: settings.format,
                        textMode: settings.textMode,
                        options: settings.options,
                        allowEmpty: settings.allowEmpty
                    });
                }
            }
        }

        let labelColumnId = columns.length ? columns[0].id : null;
        if (rawObject.labelColumn !== undefined && rawObject.labelColumn !== null) {
            if (typeof rawObject.labelColumn !== 'string' || !rawObject.labelColumn.trim()) {
                errors.push(display + ': labelColumn must be a column name.');
            } else {
                const wanted = rawObject.labelColumn.trim().toLowerCase();
                const match = columns.find(function (c) { return c.label.toLowerCase() === wanted; });
                if (!match) errors.push(display + ': labelColumn \u201c' + rawObject.labelColumn.trim() + '\u201d doesn\u2019t match any column.');
                else labelColumnId = match.id;
            }
        }

        const rows = [];
        if (!Array.isArray(rawObject.rows) || !rawObject.rows.length) {
            errors.push(display + ': add at least one row.');
        } else if (columns.length) {
            const knownLabels = new Set(columns.map(function (c) { return c.label.toLowerCase(); }));
            const seenRowLabels = new Map();
            for (let r = 0; r < rawObject.rows.length; r++) {
                const rr = rawObject.rows[r];
                const rowTag = display + ', row ' + (r + 1);
                if (!isPlainObject(rr)) {
                    errors.push(rowTag + ' must be an object.');
                    continue;
                }
                const cells = {};
                columns.forEach(function (column) {
                    const key = Object.keys(rr).find(function (k) { return k.toLowerCase() === column.label.toLowerCase(); });
                    const rawValue = key === undefined ? undefined : rr[key];
                    if (rawValue !== undefined && typeof rawValue !== 'string') {
                        errors.push(rowTag + ': \u201c' + column.label + '\u201d must be text.');
                        cells[column.id] = '';
                        return;
                    }
                    const value = rawValue === undefined ? '' : rawValue.trim();
                    if (!value) {
                        if (!column.allowEmpty) errors.push(rowTag + ': \u201c' + column.label + '\u201d is required.');
                        cells[column.id] = '';
                        return;
                    }
                    if (column.type === 'text') {
                        if (column.textMode === 'choices' && column.options.indexOf(value) === -1) {
                            errors.push(rowTag + ': \u201c' + column.label + '\u201d must be one of its options.');
                            cells[column.id] = '';
                            return;
                        }
                    } else if (!parseTemporalParts(column.type, value)) {
                        errors.push(rowTag + ': \u201c' + column.label + '\u201d is not a valid ' + (column.type === 'datetime' ? 'date and time' : column.type) + '.');
                        cells[column.id] = '';
                        return;
                    }
                    cells[column.id] = value;
                });
                Object.keys(rr).forEach(function (k) {
                    if (!knownLabels.has(k.toLowerCase())) warnings.push(rowTag + ': unknown column \u201c' + k + '\u201d was ignored.');
                });
                rows.push({ id: genId('r'), cells: cells });
            }

            if (labelColumnId) {
                const seenLabels = new Map();
                rows.forEach(function (row, rowIndex) {
                    const value = String(row.cells[labelColumnId] || '').trim();
                    const labelColumn = columns.find(function (c) { return c.id === labelColumnId; });
                    const rowName = display + ', row ' + (rowIndex + 1);
                    if (!value) {
                        if (labelColumn && labelColumn.allowEmpty) errors.push(rowName + ': fill the row label column \u201c' + labelColumn.label + '\u201d.');
                    } else {
                        const key = value.toLowerCase();
                        if (seenLabels.has(key)) errors.push(rowName + ': duplicate row label \u201c' + value + '\u201d.');
                        else seenLabels.set(key, true);
                    }
                });
            }
        }

        if (errors.length !== errorsBefore) return null;
        return {
            id: genId('o'),
            name: name,
            sectionId: sectionId,
            allowEmpty: allowEmpty,
            labelColumnId: labelColumnId,
            columns: columns,
            rows: rows
        };
    }
    function parsePortableImportEntry(raw) {
        const errors = [];
        const warnings = [];

        if (!isPlainObject(raw)) {
            return { ok: false, errors: ['Template entry must be an object.'], warnings: warnings, template: null };
        }

        const rawName = typeof raw.name === 'string' ? raw.name.replace(/\s+/g, ' ').trim() : '';
        let name = rawName.slice(0, MAX_TEMPLATE_NAME);
        if (typeof raw.name !== 'string' || !rawName) {
            errors.push('Template name is required.');
        } else if (rawName.length > MAX_TEMPLATE_NAME) {
            warnings.push('Template name was shortened to ' + MAX_TEMPLATE_NAME + ' characters.');
        }

        let text = '';
        if (typeof raw.text !== 'string') {
            errors.push('Message text is required and must be text.');
        } else {
            text = raw.text;
            if (!text.trim()) warnings.push('Message text is empty.');
        }

        const sectionList = [];
        const sectionByKey = new Map();

        function findOrAddSection(rawSectionName, auto) {
            const clean = cleanSingleLine(rawSectionName, MAX_SECTION_NAME);
            if (!clean) return null;
            const key = clean.toLowerCase();
            if (sectionByKey.has(key)) return sectionByKey.get(key);
            const section = { id: genId('s'), name: clean };
            sectionByKey.set(key, section);
            sectionList.push(section);
            if (auto) warnings.push('Section \u201c' + clean + '\u201d wasn\u2019t listed in sections \u2014 added automatically.');
            return section;
        }

        if (raw.sections !== undefined) {
            if (!Array.isArray(raw.sections)) {
                errors.push('sections must be a list of section names.');
            } else {
                for (let i = 0; i < raw.sections.length; i++) {
                    const item = raw.sections[i];
                    if (typeof item !== 'string') {
                        warnings.push('Ignored a section entry that isn\u2019t text.');
                        continue;
                    }
                    const clean = cleanSingleLine(item, MAX_SECTION_NAME);
                    if (!clean) {
                        warnings.push('Ignored an empty section name.');
                        continue;
                    }
                    const key = clean.toLowerCase();
                    if (sectionByKey.has(key)) {
                        warnings.push('Section \u201c' + clean + '\u201d was listed more than once and was merged.');
                    } else {
                        findOrAddSection(clean, false);
                    }
                }
            }
        }

        const normalizedPlaceholders = [];
        const seenLabels = new Set();

        if (!Array.isArray(raw.placeholders)) {
            errors.push('placeholders must be a list of placeholder objects.');
        } else {
            for (let i = 0; i < raw.placeholders.length; i++) {
                const rp = raw.placeholders[i];
                const tag = 'Placeholder ' + (i + 1);
                const errorsBefore = errors.length;

                if (!isPlainObject(rp)) {
                    errors.push(tag + ' must be an object.');
                    continue;
                }

                const label = typeof rp.label === 'string' ? rp.label.trim() : '';
                let labelOk = true;
                if (!label) {
                    errors.push(tag + ': label is required.');
                    labelOk = false;
                } else if (label.length > MAX_LABEL_LENGTH) {
                    errors.push('Placeholder \u201c' + label.slice(0, 24) + '\u2026\u201d: label must be ' + MAX_LABEL_LENGTH + ' characters or fewer.');
                    labelOk = false;
                } else if (/[{}]/.test(label)) {
                    errors.push('Placeholder \u201c' + label + '\u201d: label can\u2019t contain { or }.');
                    labelOk = false;
                } else if (/[\u0000-\u001f\u007f]/.test(label)) {
                    errors.push('Placeholder \u201c' + label + '\u201d: label can\u2019t contain line breaks or control characters.');
                    labelOk = false;
                } else {
                    const key = label.toLowerCase();
                    if (seenLabels.has(key)) {
                        errors.push('Placeholder \u201c' + label + '\u201d: duplicate label.');
                        labelOk = false;
                    } else {
                        seenLabels.add(key);
                    }
                }

                const display = labelOk && label ? 'Placeholder \u201c' + label + '\u201d' : tag;
                const type = typeof rp.type === 'string' ? rp.type.trim() : '';
                const typeOk = ['text', 'date', 'time', 'datetime'].indexOf(type) !== -1;
                if (!typeOk) {
                    errors.push(display + ': type must be text, date, time, or datetime.');
                }

                let format = '';
                let textMode = 'free';
                let options = [];
                let allowEmpty = false;
                let sectionId = null;

                if (type === 'text') {
                    if (rp.options !== undefined && rp.options !== null) {
                        if (!Array.isArray(rp.options)) {
                            errors.push(display + ': options must be a list of labels.');
                        } else if (rp.options.length < 2) {
                            errors.push(display + ': needs at least two options, or omit options for free text.');
                        } else {
                            const cleanOptions = [];
                            const seenOptions = new Set();
                            let optionsOk = true;
                            for (let o = 0; o < rp.options.length; o++) {
                                const option = rp.options[o];
                                if (typeof option !== 'string') {
                                    errors.push(display + ': every option must be text.');
                                    optionsOk = false;
                                    continue;
                                }
                                const cleanOption = option.trim();
                                if (!cleanOption) {
                                    errors.push(display + ': every option needs a label.');
                                    optionsOk = false;
                                    continue;
                                }
                                if (cleanOption.length > MAX_OPTION_LENGTH) {
                                    errors.push(display + ': option \u201c' + cleanOption.slice(0, 20) + '\u2026\u201d must be ' + MAX_OPTION_LENGTH + ' characters or fewer.');
                                    optionsOk = false;
                                    continue;
                                }
                                const optionKey = cleanOption.toLowerCase();
                                if (seenOptions.has(optionKey)) {
                                    errors.push(display + ': option \u201c' + cleanOption + '\u201d is duplicated.');
                                    optionsOk = false;
                                    continue;
                                }
                                seenOptions.add(optionKey);
                                cleanOptions.push(cleanOption);
                            }
                            if (optionsOk && cleanOptions.length > MAX_OPTIONS) {
                                errors.push(display + ': use ' + MAX_OPTIONS + ' options or fewer.');
                                optionsOk = false;
                            }
                            if (optionsOk) {
                                textMode = 'choices';
                                options = cleanOptions;
                            }
                        }
                    }
                } else if (typeOk) {
                    if (rp.format !== undefined && rp.format !== null) {
                        if (typeof rp.format !== 'string') {
                            errors.push(display + ': format must be text.');
                        } else {
                            const cleanFormat = rp.format.trim();
                            if (!cleanFormat) {
                                format = DEFAULT_FORMATS[type];
                                warnings.push(display + ': empty format replaced with the default \u201c' + DEFAULT_FORMATS[type] + '\u201d.');
                            } else if (cleanFormat.length > 100) {
                                format = cleanFormat.slice(0, 100);
                                warnings.push(display + ': format was shortened to 100 characters.');
                            } else {
                                format = cleanFormat;
                            }
                        }
                    } else {
                        format = DEFAULT_FORMATS[type];
                    }
                }

                if (rp.allowEmpty !== undefined) {
                    if (typeof rp.allowEmpty !== 'boolean') {
                        errors.push(display + ': allowEmpty must be true or false.');
                    } else {
                        allowEmpty = rp.allowEmpty;
                    }
                }

                if (rp.section !== undefined && rp.section !== null) {
                    if (typeof rp.section !== 'string') {
                        errors.push(display + ': section must be a section name.');
                    } else {
                        const cleanSection = cleanSingleLine(rp.section, MAX_SECTION_NAME);
                        if (cleanSection) {
                            const section = findOrAddSection(cleanSection, true);
                            if (section) sectionId = section.id;
                        }
                    }
                }

                if (errors.length === errorsBefore && labelOk && typeOk) {
                    normalizedPlaceholders.push({
                        id: genId('p'),
                        label: label,
                        type: type,
                        format: format,
                        textMode: textMode,
                        options: options,
                        allowEmpty: allowEmpty,
                        sectionId: sectionId
                    });
                }
            }
        }

        const normalizedObjects = [];
        if (raw.objects !== undefined) {
            if (!Array.isArray(raw.objects)) {
                errors.push('objects must be a list of object definitions.');
            } else if (raw.objects.length > 50) {
                errors.push('Use 50 objects or fewer.');
            } else {
                const objectContext = {
                    errors: errors,
                    warnings: warnings,
                    findOrAddSection: findOrAddSection,
                    seenFieldNames: seenLabels,
                    index: 0
                };
                for (let i = 0; i < raw.objects.length; i++) {
                    objectContext.index = i;
                    const object = parsePortableObject(raw.objects[i], objectContext);
                    if (object) normalizedObjects.push(object);
                }
            }
        }

        if (errors.length) {
            return { ok: false, errors: errors, warnings: warnings, template: null };
        }

        const now = Date.now();
        const template = {
            id: genId('t'),
            name: name,
            text: text,
            placeholders: normalizedPlaceholders,
            objects: normalizedObjects,
            sections: sectionList,
            createdAt: now,
            updatedAt: now
        };

        const info = parseTemplate(template);
        const unknown = findUnknownTokens(text, normalizedPlaceholders, normalizedObjects);
        if (unknown.length) {
            const shown = unknown.slice(0, 3).map(function (label) { return '{{' + label + '}}'; }).join(', ');
            warnings.push('Unlinked token' + (unknown.length === 1 ? '' : 's') + ': ' + shown + (unknown.length > 3 ? ' and ' + (unknown.length - 3) + ' more' : '') + ' \u2014 left as literal text unless matching placeholders are added.');
        }
        const unused = normalizedPlaceholders.filter(function (p) { return !info.usedIds.has(p.id); });
        if (unused.length) {
            const labels = unused.slice(0, 3).map(function (p) { return '\u201c' + p.label + '\u201d'; }).join(', ');
            warnings.push(unused.length + ' placeholder' + (unused.length === 1 ? ' isn\u2019t' : 's aren\u2019t') + ' used in the message (' + labels + (unused.length > 3 ? ', \u2026' : '') + ') \u2014 hidden when filling.');
        }

        return { ok: true, errors: [], warnings: warnings, template: template };
    }

    function parseImportEntry(entry) {
        if (!isPlainObject(entry)) {
            return { ok: false, errors: ['Template entry must be an object.'], warnings: [], template: null };
        }
        return entry.legacy ? parseLegacyImportEntry(entry.raw) : parsePortableImportEntry(entry.raw);
    }
    return {
        SCHEMA_VERSION: SCHEMA_VERSION,
        MAX_TEMPLATE_NAME: MAX_TEMPLATE_NAME,
        MAX_SECTION_NAME: MAX_SECTION_NAME,
        MAX_LABEL_LENGTH: MAX_LABEL_LENGTH,
        MAX_OPTION_LENGTH: MAX_OPTION_LENGTH,
        MAX_OPTIONS: MAX_OPTIONS,
        DEFAULT_FORMATS: DEFAULT_FORMATS,
        SAMPLE_RAW: SAMPLE_RAW,
        TYPE_LABELS: TYPE_LABELS,
        FORMAT_PRESET_VALUES: FORMAT_PRESET_VALUES,

        genId: genId,
        createEmptyLibrary: createEmptyLibrary,
        sanitizeTemplate: sanitizeTemplate,
        sanitizeLibrary: sanitizeLibrary,
        parseTemplate: parseTemplate,
        findUnknownTokens: findUnknownTokens,
        getOrderedPlaceholders: getOrderedPlaceholders,
        getFillFields: getFillFields,
        getObjectRowLabel: getObjectRowLabel,
        getFieldToken: getFieldToken,
        getFieldCatalog: getFieldCatalog,
        getFormLayout: getFormLayout,
        getRawFieldValue: getRawFieldValue,
        replaceScopedTokenInText: replaceScopedTokenInText,
        countScopedTokenOccurrences: countScopedTokenOccurrences,
        getObjectNameError: getObjectNameError,
        getColumnLabelError: getColumnLabelError,
        getObjectDataErrors: getObjectDataErrors,
        formatTemporal: formatTemporal,
        getFormatPresets: getFormatPresets,
        getFilledText: getFilledText,
        replaceTokenInText: replaceTokenInText,
        countTokenOccurrences: countTokenOccurrences,
        buildMessage: buildMessage,
        getLabelError: getLabelError,
        getChoicesError: getChoicesError,
        uniqueName: uniqueName,
        cloneTemplateWithNewIds: cloneTemplateWithNewIds,
        extractBackupTemplates: extractBackupTemplates,
        serializeTemplate: serializeTemplate,
        serializeExportDocument: serializeExportDocument,
        createBlankTemplateDocument: createBlankTemplateDocument,
        parseImportDocument: parseImportDocument,
        parseImportEntry: parseImportEntry,

    };
});