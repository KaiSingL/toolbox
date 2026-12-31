(function () {
    'use strict';

    var script = document.currentScript;
    if (!script) return;

    var base = new URL('../icons/', script.src);
    var icons = [
        { rel: 'icon', type: 'image/png', sizes: '60x60', href: 'icon-60x60.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: 'icon-180x180.png' },
        { rel: 'apple-touch-icon', sizes: '192x192', href: 'icon-192x192.png' },
        { rel: 'apple-touch-icon', sizes: '512x512', href: 'icon-512x512.png' },
        { rel: 'icon', href: 'icon-180x180.png', sizes: 'any' }
    ];

    icons.forEach(function (spec) {
        var link = document.createElement('link');
        Object.keys(spec).forEach(function (key) {
            link.setAttribute(key, key === 'href' ? new URL(spec.href, base).href : spec[key]);
        });
        document.head.appendChild(link);
    });
})();
