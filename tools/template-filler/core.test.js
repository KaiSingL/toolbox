'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./core.js');

function makeTemplate(overrides) {
    return Object.assign({
        id: 't_test',
        name: 'Test template',
        text: 'Hi {{Name}}, see you on {{Date}}. Bye {{Name}}',
        sections: [{ id: 's_when', name: 'When' }],
        placeholders: [
            { id: 'p_name', label: 'Name', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false, sectionId: null },
            { id: 'p_date', label: 'Date', type: 'date', format: 'ddd, MMM D, YYYY', textMode: 'free', options: [], allowEmpty: false, sectionId: 's_when' }
        ],
        createdAt: 1,
        updatedAt: 1
    }, overrides || {});
}

test('date, time, and datetime formatting', function () {
    assert.equal(C.formatTemporal('date', 'MMM D, YYYY', '2026-03-04'), 'Mar 4, 2026');
    assert.equal(C.formatTemporal('date', 'dddd, MMMM D, YYYY', '2026-03-04'), 'Wednesday, March 4, 2026');
    assert.equal(C.formatTemporal('date', 'DD/MM/YYYY', '2026-12-30'), '30/12/2026');
    assert.equal(C.formatTemporal('time', 'h:mm A', '14:30'), '2:30 PM');
    assert.equal(C.formatTemporal('time', 'hh:mm a', '00:05'), '12:05 am');
    assert.equal(C.formatTemporal('time', 'HH:mm', '09:05'), '09:05');
    assert.equal(C.formatTemporal('datetime', 'MMM D, YYYY [at] h:mm A', '2026-03-04T14:30'), 'Mar 4, 2026 at 2:30 PM');
    assert.equal(C.formatTemporal('datetime', 'YYYY-MM-DD HH:mm', '2026-12-30T00:00'), '2026-12-30 00:00');
});

test('formatting rejects invalid values and handles invalid patterns gracefully', function () {
    assert.equal(C.formatTemporal('date', 'YYYY-MM-DD', '2026-02-30'), null);
    assert.equal(C.formatTemporal('date', 'YYYY-MM-DD', '2025-02-29'), null);
    assert.equal(C.formatTemporal('date', 'YYYY-MM-DD', '2024-02-29'), '2024-02-29');
    assert.equal(C.formatTemporal('date', 'YYYY-MM-DD', 'not-a-date'), null);
    assert.equal(C.formatTemporal('time', 'HH:mm', '24:00'), null);
    assert.equal(C.formatTemporal('datetime', 'YYYY-MM-DD HH:mm', '2026-03-04'), null);
    assert.equal(C.formatTemporal('date', '', '2026-03-04'), null);
    assert.equal(C.formatTemporal('date', 'YYYY', '2026-03-04'), '2026');
});

test('format presets resolve to readable examples', function () {
    const datePresets = C.getFormatPresets('date');
    const timePresets = C.getFormatPresets('time');
    assert.ok(datePresets.length >= 5);
    assert.equal(datePresets[0].label, 'Mar 4, 2026');
    assert.equal(timePresets[0].label, '2:30 PM');
    assert.ok(C.getFormatPresets('datetime').some(function (p) { return p.label === 'Mar 4, 2026 at 2:30 PM'; }));
    assert.deepEqual(C.getFormatPresets('text'), []);
});

test('token parsing trims token whitespace, counts repeats, and leaves unknown tokens literal', function () {
    const template = makeTemplate({ text: 'Hi {{ Name }}, on {{Date}} and {{ Unknown }}. Bye {{Name}}' });
    const info = C.parseTemplate(template);
    assert.equal(info.occurrences.length, 3);
    assert.deepEqual(Array.from(info.counts.entries()), [['p_name', 2], ['p_date', 1]]);
    assert.deepEqual(Array.from(info.usedIds).sort(), ['p_date', 'p_name']);

    const filled = C.buildMessage(template, { p_name: '  Alex  ', p_date: '2026-03-04' });
    assert.equal(filled, 'Hi Alex, on Wed, Mar 4, 2026 and {{ Unknown }}. Bye Alex');
});

test('optional empty placeholders disappear from the copied message', function () {
    const template = makeTemplate({
        text: 'A{{Optional}}B {{Missing}} C',
        sections: [],
        placeholders: [
            { id: 'p_opt', label: 'Optional', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: true, sectionId: null },
            { id: 'p_missing', label: 'Missing', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false, sectionId: null }
        ]
    });
    assert.equal(C.buildMessage(template, {}), 'AB  C');
    assert.equal(C.buildMessage(template, { p_optional_typo: 'x', p_opt: 'X', p_missing: 'Y' }), 'AXB Y C');
});

test('choice placeholders only count as filled with a current option', function () {
    const p = { id: 'p_choice', label: 'Pick', type: 'text', format: '', textMode: 'choices', options: ['Yes', 'No'], allowEmpty: false, sectionId: null };
    assert.equal(C.getFilledText(p, 'Yes'), 'Yes');
    assert.equal(C.getFilledText(p, 'Maybe'), null);
    assert.equal(C.getFilledText(p, ''), null);
});

test('form order puts ungrouped fields first, follows section order, and hides unused fields', function () {
    const template = {
        sections: [{ id: 's_b', name: 'B' }, { id: 's_a', name: 'A' }],
        placeholders: [
            { id: 'p_a', label: 'A', sectionId: 's_a' },
            { id: 'p_b', label: 'B', sectionId: 's_b' },
            { id: 'p_u', label: 'U', sectionId: null },
            { id: 'p_u2', label: 'U2', sectionId: null }
        ]
    };
    const info = C.parseTemplate({ text: '{{A}} {{B}} {{U}}', placeholders: template.placeholders });
    const fill = C.getFillFields(template, info.usedIds);
    assert.deepEqual(fill.fields.map(function (p) { return p.label; }), ['U', 'B', 'A']);
    assert.deepEqual(fill.groups.map(function (g) { return g.name; }), [null, 'B', 'A']);
    assert.equal(fill.numbers.get('p_u'), 1);
    assert.equal(fill.numbers.get('p_b'), 2);
    assert.equal(fill.numbers.get('p_a'), 3);

    const allGroups = C.getOrderedPlaceholders(template, null);
    assert.equal(allGroups.length, 3);
    assert.equal(allGroups[0].placeholders.length, 2);

    const allUnused = C.parseTemplate({ text: 'no tokens', placeholders: template.placeholders });
    const emptyFill = C.getFillFields(template, allUnused.usedIds);
    assert.equal(emptyFill.fields.length, 0);
    assert.equal(emptyFill.groups.length, 0);
});

test('unknown token discovery is unique and ignores whitespace-only tokens', function () {
    const placeholders = [{ label: 'Name' }];
    assert.deepEqual(C.findUnknownTokens('{{Name}} {{Foo}} {{ Foo }} {{ }} {{Bar}}', placeholders), ['Foo', 'Bar']);
});

test('label validation', function () {
    const template = makeTemplate();
    assert.equal(C.getLabelError('', template), 'Enter a label.');
    assert.equal(C.getLabelError('Name', template), 'A placeholder named \u201cName\u201d already exists.');
    assert.equal(C.getLabelError('name', template), 'A placeholder named \u201cname\u201d already exists.');
    assert.equal(C.getLabelError('Name', template, 'p_name'), '');
    assert.match(C.getLabelError('Bad{Name', template), /\{ or \}/);
    assert.match(C.getLabelError('a'.repeat(C.MAX_LABEL_LENGTH + 1), template), /characters or fewer/);
    assert.match(C.getLabelError('Line\nBreak', template), /line breaks/);
    assert.equal(C.getLabelError('  Full name  ', template), '');
});

test('choice validation', function () {
    assert.equal(C.getChoicesError(['Yes', 'No']), '');
    assert.equal(C.getChoicesError(['Yes', 'yes']).includes('unique'), true);
    assert.equal(C.getChoicesError(['Yes', '']), 'Every option needs a label.');
    assert.equal(C.getChoicesError(['Only one']), 'Add at least two options.');
    assert.equal(C.getChoicesError(['a'.repeat(C.MAX_OPTION_LENGTH + 1), 'b']).includes('characters or fewer'), true);
});

test('rename and delete helpers match canonical and spaced tokens, including regex characters', function () {
    const text = 'Hi {{Name}}, {{ Name }}, {{A.B}}, {{A.B}} and {{Name}}';
    assert.equal(C.replaceTokenInText(text, 'Name', 'Full name'), 'Hi {{Full name}}, {{Full name}}, {{A.B}}, {{A.B}} and {{Full name}}');
    assert.equal(C.replaceTokenInText(text, 'A.B', 'C'), 'Hi {{Name}}, {{ Name }}, {{C}}, {{C}} and {{Name}}');
    assert.equal(C.replaceTokenInText(text, 'Name', null), 'Hi , , {{A.B}}, {{A.B}} and ');
    assert.equal(C.countTokenOccurrences(text, 'Name'), 3);
    assert.equal(C.countTokenOccurrences(text, 'A.B'), 2);
    assert.equal(C.countTokenOccurrences(text, '$&'), 0);
});

test('sanitizeTemplate repairs malformed imported data', function () {
    const raw = {
        name: '  Imported   name  ',
        text: '{{Good}} {{Bad}}',
        sections: [{ id: 's1', name: ' Section  one ' }, { id: 's1', name: 'Duplicate id' }, 'junk'],
        placeholders: [
            { id: 'p1', label: ' Good ', type: 'text', textMode: 'choices', options: [' Yes ', 'yes', 'No', '  ', 42], allowEmpty: true, sectionId: 's1' },
            { id: 'p2', label: 'good', type: 'text' },
            { id: 'p1', label: 'Other', type: 'date', format: '' },
            { label: 'Bad{label', type: 'text' },
            { label: 'Bad', type: 'nonsense', textMode: 'choices', options: ['one'], sectionId: 'missing' },
            null
        ]
    };
    const clean = C.sanitizeTemplate(raw);
    assert.equal(clean.name, 'Imported name');
    assert.equal(clean.sections.length, 2);
    assert.notEqual(clean.sections[0].id, clean.sections[1].id);
    assert.equal(clean.sections[0].name, 'Section one');
    assert.equal(clean.placeholders.length, 3);

    const good = clean.placeholders[0];
    assert.equal(good.label, 'Good');
    assert.equal(good.textMode, 'choices');
    assert.deepEqual(good.options, ['Yes', 'No']);
    assert.equal(good.allowEmpty, true);
    assert.equal(good.sectionId, 's1');

    const other = clean.placeholders[1];
    assert.notEqual(other.id, good.id);
    assert.equal(other.type, 'date');
    assert.equal(other.format, C.DEFAULT_FORMATS.date);
    assert.equal(other.allowEmpty, false);

    const fallback = clean.placeholders[2];
    assert.equal(fallback.type, 'text');
    assert.equal(fallback.textMode, 'free');
    assert.deepEqual(fallback.options, []);
    assert.equal(fallback.sectionId, null);
});

test('sanitizeLibrary deduplicates template ids and fixes a missing active template', function () {
    const lib = C.sanitizeLibrary({
        activeTemplateId: 'missing',
        templates: [
            { id: 't1', name: 'One', text: '', placeholders: [], sections: [] },
            { id: 't1', name: 'Two', text: '', placeholders: [], sections: [] },
            null,
            { id: 't3', name: '', text: 42, placeholders: 'nope', sections: {} }
        ]
    });
    assert.equal(lib.templates.length, 3);
    assert.equal(new Set(lib.templates.map(function (t) { return t.id; })).size, 3);
    assert.equal(lib.activeTemplateId, 't1');
    assert.equal(lib.templates[2].name, 'Untitled template');
    assert.equal(lib.templates[2].text, '');
    assert.deepEqual(C.sanitizeLibrary(null), { version: C.SCHEMA_VERSION, templates: [], activeTemplateId: null });
});

test('uniqueName keeps names within the limit and adds numbered suffixes', function () {
    const existing = [{ name: 'Note' }, { name: 'Note (copy)' }, { name: 'Note (copy 2)' }];
    assert.equal(C.uniqueName('Note', ' (copy)', existing), 'Note (copy 3)');
    assert.equal(C.uniqueName('Fresh', ' (copy)', existing), 'Fresh');
    const long = 'x'.repeat(C.MAX_TEMPLATE_NAME);
    const name = C.uniqueName(long, ' (copy)', [{ name: long }]);
    assert.ok(name.length <= C.MAX_TEMPLATE_NAME);
    assert.ok(name.endsWith(' (copy)'));
});

test('cloning a template regenerates ids while keeping labels, text, and section links', function () {
    const source = makeTemplate({
        sections: [{ id: 's_a', name: 'A' }, { id: 's_b', name: 'B' }],
        placeholders: [
            { id: 'p_1', label: 'Name', type: 'text', format: '', textMode: 'choices', options: ['Yes', 'No'], allowEmpty: true, sectionId: 's_b' },
            { id: 'p_2', label: 'Date', type: 'date', format: 'YYYY-MM-DD', textMode: 'free', options: [], allowEmpty: false, sectionId: 's_a' }
        ]
    });
    const copy = C.cloneTemplateWithNewIds(source);
    assert.notEqual(copy.id, source.id);
    assert.equal(copy.text, source.text);
    assert.deepEqual(copy.sections.map(function (s) { return s.name; }), ['A', 'B']);
    assert.ok(copy.sections.every(function (s) { return s.id !== 's_a' && s.id !== 's_b'; }));
    assert.deepEqual(copy.placeholders.map(function (p) { return p.label; }), ['Name', 'Date']);
    assert.notEqual(copy.placeholders[0].id, 'p_1');
    assert.notEqual(copy.placeholders[0].options, source.placeholders[0].options);
    assert.equal(copy.placeholders[0].sectionId, copy.sections[1].id);
    assert.equal(copy.placeholders[1].sectionId, copy.sections[0].id);
    assert.equal(C.parseTemplate({ text: copy.text, placeholders: copy.placeholders }).occurrences.length, 3);
});

test('backup extraction accepts exported files and raw template arrays, and rejects junk', function () {
    const template = makeTemplate();
    const wrapped = C.extractBackupTemplates({ app: 'template-filler', version: 1, templates: [template] });
    assert.equal(wrapped.ok, true);
    assert.equal(wrapped.templates.length, 1);
    assert.equal(wrapped.skipped, 0);

    const mixed = C.extractBackupTemplates([template, { nonsense: true }, null]);
    assert.equal(mixed.ok, true);
    assert.equal(mixed.templates.length, 1);
    assert.equal(mixed.skipped, 2);

    assert.equal(C.extractBackupTemplates({ app: 'other', templates: [template] }).ok, false);
    assert.equal(C.extractBackupTemplates([]).ok, false);
    assert.equal(C.extractBackupTemplates({ app: 'template-filler', templates: [] }).ok, false);
    assert.equal(C.extractBackupTemplates('nope').ok, false);
});

test('template with no message text parses to no segments and an empty message', function () {
    const template = makeTemplate({ text: '', placeholders: [] });
    const info = C.parseTemplate(template);
    assert.deepEqual(info.segments, []);
    assert.equal(C.buildMessage(template, {}), '');
});
test('portable export strips internal fields and references sections by name', function () {
    const template = {
        id: 't_1',
        name: '  Meeting   follow-up  ',
        text: 'Hi {{Name}} on {{Date}}',
        sections: [{ id: 's_1', name: 'When' }, { id: 's_2', name: 'Extra' }],
        placeholders: [
            { id: 'p_1', label: 'Name', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false, sectionId: null },
            { id: 'p_2', label: 'Date', type: 'date', format: 'YYYY-MM-DD', textMode: 'free', options: [], allowEmpty: true, sectionId: 's_1' },
            { id: 'p_3', label: 'Pick', type: 'text', format: '', textMode: 'choices', options: ['A', 'B'], allowEmpty: false, sectionId: 's_1' },
            { id: 'p_4', label: 'When', type: 'time', format: 'HH:mm', textMode: 'free', options: [], allowEmpty: false, sectionId: 's_2' }
        ]
    };
    const doc = C.serializeTemplate(template);
    assert.deepEqual(Object.keys(doc), ['name', 'text', 'sections', 'placeholders']);
    assert.equal(doc.app, undefined);
    assert.equal(doc.version, undefined);
    assert.equal(doc.exportedAt, undefined);
    assert.equal(doc.id, undefined);
    assert.equal(doc.name, 'Meeting follow-up');
    assert.deepEqual(doc.sections, ['When', 'Extra']);
    assert.deepEqual(doc.placeholders, [
        { label: 'Name', type: 'text' },
        { label: 'Date', type: 'date', format: 'YYYY-MM-DD', allowEmpty: true, section: 'When' },
        { label: 'Pick', type: 'text', options: ['A', 'B'], section: 'When' },
        { label: 'When', type: 'time', format: 'HH:mm', section: 'Extra' }
    ]);
    assert.equal(JSON.stringify(doc).includes('"id"'), false);
    assert.equal(JSON.stringify(doc).includes('sectionId'), false);
    assert.equal(JSON.stringify(doc).includes('format": "', doc.placeholders[0]) === false, true);

    const noSections = C.serializeTemplate({ id: 't_2', name: 'Plain', text: 'Hello', sections: [], placeholders: [] });
    assert.deepEqual(noSections, { name: 'Plain', text: 'Hello', placeholders: [] });
    assert.equal('sections' in noSections, false);
});

test('export document is a single object for one template and an array for several', function () {
    const a = { id: 't_a', name: 'A', text: 'Hi', sections: [], placeholders: [] };
    const b = { id: 't_b', name: 'B', text: 'Bye', sections: [], placeholders: [] };
    assert.equal(C.serializeExportDocument([a]).name, 'A');
    const many = C.serializeExportDocument([a, b]);
    assert.ok(Array.isArray(many));
    assert.deepEqual(many.map(function (t) { return t.name; }), ['A', 'B']);
    assert.deepEqual(many, [C.serializeTemplate(a), C.serializeTemplate(b)]);
});

test('portable import resolves sections by name and round-trips exported data', function () {
    const template = {
        id: 't_1',
        name: 'Meeting follow-up',
        text: 'Hi {{Name}}, meet on {{Date}} at {{Time}} — {{Next step}}. {{Notes}}\n\n{{Your name}}',
        sections: [{ id: 's_1', name: 'Meeting details' }, { id: 's_2', name: 'Sign-off' }],
        placeholders: [
            { id: 'p_1', label: 'Name', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false, sectionId: null },
            { id: 'p_2', label: 'Date', type: 'date', format: 'ddd, MMM D, YYYY', textMode: 'free', options: [], allowEmpty: false, sectionId: 's_1' },
            { id: 'p_3', label: 'Time', type: 'time', format: 'h:mm A', textMode: 'free', options: [], allowEmpty: false, sectionId: 's_1' },
            { id: 'p_4', label: 'Next step', type: 'text', format: '', textMode: 'choices', options: ['A', 'B', 'C'], allowEmpty: false, sectionId: 's_1' },
            { id: 'p_5', label: 'Notes', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: true, sectionId: 's_1' },
            { id: 'p_6', label: 'Your name', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false, sectionId: 's_2' }
        ]
    };
    const doc = C.serializeTemplate(template);
    const parsedDoc = C.parseImportDocument(doc);
    assert.equal(parsedDoc.ok, true);
    assert.equal(parsedDoc.entries.length, 1);
    const parsed = C.parseImportEntry(parsedDoc.entries[0]);
    assert.equal(parsed.ok, true);
    assert.deepEqual(parsed.errors, []);
    assert.deepEqual(parsed.warnings, []);

    const imported = parsed.template;
    assert.equal(imported.name, 'Meeting follow-up');
    assert.deepEqual(imported.sections.map(function (s) { return s.name; }), ['Meeting details', 'Sign-off']);
    assert.equal(imported.placeholders[0].sectionId, null);
    assert.equal(imported.placeholders[1].sectionId, imported.sections[0].id);
    assert.equal(imported.placeholders[5].sectionId, imported.sections[1].id);
    assert.equal(imported.placeholders[3].textMode, 'choices');
    assert.deepEqual(imported.placeholders[3].options, ['A', 'B', 'C']);
    assert.equal(imported.placeholders[4].allowEmpty, true);
    assert.equal(imported.placeholders[0].allowEmpty, false);
    assert.notEqual(imported.id, 't_1');
    assert.notEqual(imported.placeholders[0].id, 'p_1');

    // Round-trip: importing an export and exporting it again gives the same document.
    assert.deepEqual(C.serializeTemplate(imported), doc);
});

test('portable import applies defaults and adds missing sections with notices', function () {
    const parsedDoc = C.parseImportDocument({
        name: '  Hello  ',
        text: 'Hi {{A}} and {{B}} and {{Missing}}',
        placeholders: [
            { label: 'A', type: 'date', section: 'When' },
            { label: 'B', type: 'text', allowEmpty: false, options: ['Yes', 'No'] }
        ]
    });
    assert.equal(parsedDoc.ok, true);
    const parsed = C.parseImportEntry(parsedDoc.entries[0]);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.template.placeholders[0].format, C.DEFAULT_FORMATS.date);
    assert.equal(parsed.template.placeholders[0].sectionId, parsed.template.sections[0].id);
    assert.equal(parsed.template.sections[0].name, 'When');
    assert.equal(parsed.template.placeholders[1].textMode, 'choices');
    assert.ok(parsed.warnings.some(function (w) { return w.includes('When') && w.includes('added automatically'); }));
    assert.ok(parsed.warnings.some(function (w) { return w.includes('Unlinked token') && w.includes('{{Missing}}'); }));
});

test('portable import reports clear errors for invalid templates', function () {
    const parsedDoc = C.parseImportDocument({
        name: '',
        text: 42,
        sections: 'Details',
        placeholders: [
            null,
            { label: 'Bad{Label', type: 'text' },
            { label: 'A', type: 'nonsense' },
            { label: 'Choice', type: 'text', options: ['Yes'] },
            { label: 'Dup', type: 'text', options: ['Yes', 'yes'] },
            { label: 'A', type: 'text' },
            { label: 'Flag', type: 'text', allowEmpty: 'yes' },
            { label: 'Sect', type: 'text', section: 5 }
        ]
    });
    assert.equal(parsedDoc.ok, true);
    const parsed = C.parseImportEntry(parsedDoc.entries[0]);
    assert.equal(parsed.ok, false);
    assert.equal(parsed.template, null);
    const all = parsed.errors.join(' | ');
    assert.match(all, /name is required/i);
    assert.match(all, /message text is required/i);
    assert.match(all, /sections must be a list/i);
    assert.match(all, /must be an object/);
    assert.match(all, /can.t contain \{ or \}/i);
    assert.match(all, /type must be text, date, time, or datetime/i);
    assert.match(all, /at least two options/i);
    assert.match(all, /duplicated/i);
    assert.match(all, /duplicate label/i);
    assert.match(all, /allowEmpty must be true or false/i);
    assert.match(all, /section must be a section name/i);
});

test('import document detection accepts single objects, arrays, and legacy exports', function () {
    const portable = { name: 'One', text: 'Hi {{Name}}', placeholders: [{ label: 'Name', type: 'text' }] };
    const single = C.parseImportDocument(portable);
    assert.equal(single.ok, true);
    assert.equal(single.entries.length, 1);
    assert.equal(single.entries[0].legacy, false);

    const array = C.parseImportDocument([portable, portable]);
    assert.equal(array.ok, true);
    assert.equal(array.entries.length, 2);

    const legacyTemplate = {
        id: 't_legacy',
        name: 'Legacy',
        text: 'Hi {{Name}}',
        sections: [{ id: 's_legacy', name: 'Details' }],
        placeholders: [{ id: 'p_legacy', label: 'Name', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false, sectionId: 's_legacy' }]
    };
    const legacy = C.parseImportDocument({ app: 'template-filler', version: 1, exportedAt: '2026-01-01', templates: [legacyTemplate] });
    assert.equal(legacy.ok, true);
    assert.equal(legacy.legacy, true);
    assert.equal(legacy.entries[0].legacy, true);
    const legacyParsed = C.parseImportEntry(legacy.entries[0]);
    assert.equal(legacyParsed.ok, true);
    assert.equal(legacyParsed.template.name, 'Legacy');
    assert.equal(legacyParsed.template.placeholders[0].sectionId, legacyParsed.template.sections[0].id);

    // Raw arrays of old internal-shaped templates are detected per entry.
    const rawLegacyArray = C.parseImportDocument([legacyTemplate, portable]);
    assert.equal(rawLegacyArray.ok, true);
    assert.equal(rawLegacyArray.entries[0].legacy, true);
    assert.equal(rawLegacyArray.entries[1].legacy, false);

    assert.equal(C.parseImportDocument([]).ok, false);
    assert.equal(C.parseImportDocument({}).ok, false);
    assert.equal(C.parseImportDocument('text').ok, false);
    assert.equal(C.parseImportDocument({ app: 'template-filler', templates: [] }).ok, false);
});

test('blank template document is an empty, fillable scaffold', function () {
    const blank = C.createBlankTemplateDocument();
    assert.deepEqual(blank, {
        name: '',
        text: '',
        sections: [],
        placeholders: [{ label: '', type: 'text' }]
    });
    assert.notEqual(C.createBlankTemplateDocument(), blank);
    const parsed = C.parseImportEntry(C.parseImportDocument(blank).entries[0]);
    assert.equal(parsed.ok, false);
    assert.ok(parsed.errors.some(function (e) { return /name is required/i.test(e); }));
    assert.ok(parsed.errors.some(function (e) { return /label is required/i.test(e); }));
});
test('object export/import round-trips without internal ids', function () {
    const template = {
        id: 't_obj', name: 'Intro', text: 'Hi {{Person.Name}} ({{Person.Role}}) — {{Person.Phone}} {{Note}}', sections: [{ id: 's1', name: 'People' }],
        placeholders: [{ id: 'p1', label: 'Note', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: true, sectionId: null }],
        objects: [{
            id: 'o1', name: 'Person', sectionId: 's1', allowEmpty: false, labelColumnId: 'c1',
            columns: [
                { id: 'c1', label: 'Name', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false },
                { id: 'c2', label: 'Phone', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false },
                { id: 'c3', label: 'Role', type: 'text', format: '', textMode: 'choices', options: ['Manager', 'Developer'], allowEmpty: false },
                { id: 'c4', label: 'Since', type: 'date', format: 'YYYY-MM-DD', textMode: 'free', options: [], allowEmpty: true }
            ],
            rows: [
                { id: 'r1', cells: { c1: 'Alice', c2: '555-0100', c3: 'Manager', c4: '2024-01-15' } },
                { id: 'r2', cells: { c1: 'Bob', c2: '555-0101', c3: 'Developer', c4: '' } }
            ]
        }]
    };
    const doc = C.serializeTemplate(template);
    assert.deepEqual(doc.objects[0], {
        name: 'Person',
        section: 'People',
        labelColumn: 'Name',
        columns: [
            { label: 'Name', type: 'text' },
            { label: 'Phone', type: 'text' },
            { label: 'Role', type: 'text', options: ['Manager', 'Developer'] },
            { label: 'Since', type: 'date', format: 'YYYY-MM-DD', allowEmpty: true }
        ],
        rows: [
            { Name: 'Alice', Phone: '555-0100', Role: 'Manager', Since: '2024-01-15' },
            { Name: 'Bob', Phone: '555-0101', Role: 'Developer', Since: '' }
        ]
    });
    assert.equal(JSON.stringify(doc).includes('"id"'), false);
    assert.equal(JSON.stringify(doc).includes('sectionId'), false);

    const parsedDoc = C.parseImportDocument(doc);
    const parsed = C.parseImportEntry(parsedDoc.entries[0]);
    assert.equal(parsed.ok, true, JSON.stringify(parsed.errors));
    assert.deepEqual(parsed.warnings, []);
    const object = parsed.template.objects[0];
    assert.equal(object.name, 'Person');
    assert.equal(object.sectionId, parsed.template.sections[0].id);
    assert.equal(object.columns.length, 4);
    assert.equal(object.rows.length, 2);
    assert.equal(object.rows[0].cells[object.columns[3].id], '2024-01-15');
    assert.equal(object.rows[1].cells[object.columns[3].id], '');
    assert.deepEqual(C.serializeTemplate(parsed.template), doc);
});

test('object tokens parse, select rows, and drive copy output', function () {
    const template = {
        id: 't', name: 'T', text: 'Hi {{Person.Name}} ({{Person.Role}}), call {{Person.Phone}} or {{ Person.Name }}.', sections: [], placeholders: [],
        objects: [{
            id: 'o1', name: 'Person', sectionId: null, allowEmpty: false, labelColumnId: 'c1',
            columns: [
                { id: 'c1', label: 'Name', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false },
                { id: 'c2', label: 'Phone', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false },
                { id: 'c3', label: 'Role', type: 'text', format: '', textMode: 'free', options: [], allowEmpty: false }
            ],
            rows: [{ id: 'r1', cells: { c1: 'Alice', c2: '555-0100', c3: 'Manager' } }, { id: 'r2', cells: { c1: 'Bob', c2: '555-0101', c3: 'Developer' } }]
        }]
    };
    const info = C.parseTemplate(template);
    assert.equal(info.occurrences.length, 4);
    assert.equal(info.counts.get('c1'), 2);
    const layout = C.getFormLayout(template, info.usedIds);
    assert.deepEqual(layout.fields.map(function (f) { return f.label; }), ['Person.Name', 'Person.Phone', 'Person.Role']);
    assert.equal(C.buildMessage(template, {}), 'Hi  (), call  or .');
    assert.equal(C.buildMessage(template, { o1: 'r1' }), 'Hi Alice (Manager), call 555-0100 or Alice.');
    assert.equal(C.buildMessage(template, { o1: 'r2' }), 'Hi Bob (Developer), call 555-0101 or Bob.');
    assert.equal(C.getObjectRowLabel(template.objects[0], template.objects[0].rows[1]), 'Bob');
});

test('object token rename, delete, and label collision validation', function () {
    const text = 'Hi {{Person.Name}} and {{ Person.Name }} and {{Person.Role}}';
    assert.equal(C.replaceScopedTokenInText(text, 'Person', 'Name', 'Contact', 'Full name'), 'Hi {{Contact.Full name}} and {{Contact.Full name}} and {{Person.Role}}');
    assert.equal(C.replaceScopedTokenInText(text, 'Person', 'Name', null, null), 'Hi  and  and {{Person.Role}}');
    assert.equal(C.countScopedTokenOccurrences(text, 'Person', 'Name'), 2);
    assert.equal(C.countScopedTokenOccurrences(text, 'Person', 'Role'), 1);
    const template = {
        placeholders: [{ label: 'Other', type: 'text' }],
        objects: [{ id: 'o1', name: 'Person', columns: [{ id: 'c1', label: 'Name' }] }]
    };
    assert.match(C.getLabelError('Person', template), /object named/i);
    assert.match(C.getLabelError('Person.Name', template), /object token/i);
    assert.match(C.getObjectNameError('Other', template), /placeholder named/i);
    assert.match(C.getObjectNameError('Person', template, 'o_other'), /already exists/i);
    assert.match(C.getObjectNameError('Bad.Name', template), /can.t contain/i);
    assert.equal(C.getColumnLabelError('Name', { columns: [{ id: 'c1', label: 'Name' }] }, 'c1'), '');
    assert.match(C.getColumnLabelError('Name', { columns: [{ id: 'c1', label: 'Name' }] }, 'c_other'), /already exists/i);
    assert.match(C.getColumnLabelError('Phone', { columns: [{ id: 'c1', label: 'Phone' }] }, 'c2'), /already exists/i);
    assert.match(C.getColumnLabelError('A.B', { columns: [] }), /can.t contain/i);
});

test('portable object import validates columns, rows, labels, and cell values', function () {
    const bad = {
        name: 'Bad object', text: '', placeholders: [],
        objects: [{
            name: 'Person', labelColumn: 'Missing', allowEmpty: 'no',
            columns: [
                { label: 'Name', type: 'text' },
                { label: 'Name', type: 'text' },
                { label: 'Phone', type: 'wat' },
                { label: 'Role', type: 'text', options: ['Yes'] },
                { label: 'Bad.Dot', type: 'text' },
                { label: 'Since', type: 'date' }
            ],
            rows: [
                { Name: 'Alice', Phone: '1', Role: 'Maybe', 'Bad.Dot': 'x', Since: '2026-99-99', Extra: 'ignored' },
                { Name: 'Alice', Since: '' },
                { Name: '' }
            ]
        }]
    };
    const parsed = C.parseImportEntry(C.parseImportDocument(bad).entries[0]);
    assert.equal(parsed.ok, false);
    const all = parsed.errors.join(' | ');
    assert.match(all, /labelColumn .*doesn.t match any column/i);
    assert.match(all, /allowEmpty must be true or false/i);
    assert.match(all, /column .*Name.* is duplicated/i);
    assert.match(all, /type must be text, date, time, or datetime/i);
    assert.match(all, /at least two options/i);
    assert.match(all, /"\.`|"\."|contain/i);
    assert.match(all, /not a valid date/i);
    assert.ok(parsed.warnings.some(function (w) { return w.includes('unknown column') && w.includes('Extra'); }));
});

test('object data validation reports missing labels and required cells', function () {
    const object = {
        name: 'Person', columns: [{ id: 'c1', label: 'Name', type: 'text', textMode: 'free', options: [], allowEmpty: false }, { id: 'c2', label: 'Phone', type: 'text', textMode: 'free', options: [], allowEmpty: false }],
        rows: [{ id: 'r1', cells: { c1: 'Alice', c2: '' } }, { id: 'r2', cells: { c1: 'Alice', c2: '555' } }, { id: 'r3', cells: { c1: '', c2: '555' } }]
    };
    const errors = C.getObjectDataErrors(object);
    assert.ok(errors.some(function (e) { return e.includes('Phone') && e.includes('required'); }));
    assert.ok(errors.some(function (e) { return e.includes('duplicate row label'); }));
    assert.ok(errors.some(function (e) { return e.includes('row label column'); }));
    assert.deepEqual(C.getObjectDataErrors({ columns: [], rows: [] }), ['Add at least one column.', 'Add at least one row.']);
});