// Adds what CSS cannot: wide artwork on the focused home poster, Top 10 rows, and glass that bends light.
// Does nothing for people who use another theme.
(() => {
    const root = document.documentElement;
    const able = window.CSS?.supports('inset: 0'); // the same test as theme.css
    const active = () => able && root.dataset.theme === 'aech';
    const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });

    // Jellyfin remembers the theme on each device, so one that saved Dark before Aech was installed never sees the new default.
    // Clear that once. Picking Dark after this sticks.
    if (!localStorage.aechSeen) {
        for (const key of Object.keys(localStorage)) {
            if (key.endsWith('-appTheme') && localStorage[key] === 'dark') localStorage.removeItem(key);
        }
        localStorage.aechSeen = '1';
    }

    // Phones cannot hard-refresh. Recheck our files so an update shows on the next visit.
    for (const file of ['theme.css', 'logo.css', 'aech.js']) fetch(`themes/aech/${file}`, { cache: 'no-cache' }).catch(() => {});

    /* Focused poster opens into its backdrop */
    const POSTER = '.homeSectionsContainer .overflowPortraitCard';
    let target = null;
    let open = null;
    let timer;

    const image = (id, type, tag, maxWidth) => window.ApiClient.getScaledImageUrl(id, { type, tag, maxWidth, quality: 90 });

    function facts(item) {
        const minutes = Math.round((item.RunTimeTicks || 0) / 6e8);
        const seasons = item.Type === 'Series' && item.ChildCount;
        return [
            item.Genres?.[0],
            item.Type === 'Episode' ? `S${item.ParentIndexNumber}:E${item.IndexNumber}` : item.ProductionYear,
            seasons ? `${seasons} season${seasons > 1 ? 's' : ''}` : minutes && (minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`),
            item.OfficialRating
        ].filter(Boolean).join('  •  ');
    }

    async function fill(card) {
        const api = window.ApiClient;
        const item = await api.getItem(api.getCurrentUserId(), card.dataset.id);
        const own = item.BackdropImageTags?.[0];
        const tag = own || item.ParentBackdropImageTags?.[0];
        if (!tag) return false;

        const wide = el('div', 'aechWide');
        const art = new Image();
        art.src = image(own ? item.Id : item.ParentBackdropItemId, 'Backdrop', tag, 1280);
        await art.decode();
        wide.style.backgroundImage = `url("${art.src}")`;

        const logo = item.ImageTags?.Logo || item.ParentLogoImageTag;
        const name = el(logo ? 'img' : 'div', 'aechLogo', item.SeriesName || item.Name);
        if (logo) {
            name.alt = '';
            name.src = image(item.ImageTags?.Logo ? item.Id : item.ParentLogoItemId, 'Logo', logo, 500);
        }
        wide.append(name);

        const info = el('div', 'aechFacts');
        info.append(el('b', '', facts(item)), el('p', '', item.Overview));

        if (card.querySelector('.aechWide')) return true;
        card.querySelector('.cardImageContainer').after(wide);
        card.querySelector('.cardBox').append(info);
        wide.offsetWidth; // start the fade from transparent
        return true;
    }

    // Rows cache how far they can scroll, so tell them when a poster changes width.
    function settle(card) {
        const row = card.closest('.emby-scroller');
        if (!row?.scroller) return;
        row.scroller.reload();
        const hidden = card.getBoundingClientRect().right - innerWidth;
        if (card === open && hidden > 0) row.scrollToPosition(row.getScrollPosition() + hidden);
    }

    function show(card) {
        if (open === card) return;
        const changed = [open, card].filter(Boolean);
        open?.classList.remove('aechOpen');
        card?.classList.add('aechOpen');
        open = card;
        setTimeout(() => changed.forEach(settle), 340); // after the width transition
    }

    function aim(card, delay) {
        if (card === target) return;
        target = card;
        clearTimeout(timer);
        timer = setTimeout(async () => {
            const ready = card && (card.querySelector('.aechWide') || await fill(card).catch(() => false));
            if (target === card) show(ready ? card : null);
        }, delay);
    }

    document.addEventListener('pointerover', e => {
        if (active() && e.pointerType === 'mouse') aim(e.target.closest(POSTER), 220);
    });
    document.addEventListener('focusin', e => {
        if (active() && e.target.matches(':focus-visible')) aim(e.target.closest(POSTER), 120);
    });

    /* Top 10 rows: the newest movies, and the shows this server rates highest */
    async function rank(section, type, label, note, order) {
        const api = window.ApiClient;
        const { Items } = await api.getItems(api.getCurrentUserId(), {
            IncludeItemTypes: type,
            Recursive: true,
            SortOrder: 'Descending,Ascending',
            ...order,
            ImageTypes: 'Primary',
            Limit: 10
        });
        if (Items.length < 3) return;

        const title = el('h2', 'sectionTitle sectionTitle-cards padded-left', `Top ${Items.length} ${label}`);
        title.append(el('small', '', note));
        const row = el('div', 'scrollSlider aechRanks');
        row.append(...Items.map((item, i) => {
            const link = el('a', 'aechRank');
            link.href = `#/details?id=${item.Id}&serverId=${item.ServerId}`;
            const poster = Object.assign(new Image(), { alt: item.Name, loading: 'lazy', src: image(item.Id, 'Primary', item.ImageTags.Primary, 400) });
            link.append(el('b', '', i + 1), poster);
            return link;
        }));
        const shell = el('div');
        shell.innerHTML = '<div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale" data-centerfocus="true"></div>';
        shell.firstChild.append(row);
        section.append(title, shell.firstChild);
    }

    /* Glass. Only Chromium can run a displacement filter on what is behind an element; others keep the blur. */
    const ramp = (id, colour, end) => `<linearGradient id="${id}" ${end}><stop stop-color="rgb(${colour(255)})"/><stop offset=".2" stop-color="rgb(${colour(128)})"/><stop offset=".8" stop-color="rgb(${colour(128)})"/><stop offset="1" stop-color="rgb(${colour(0)})"/></linearGradient>`;
    const map = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">${ramp('x', v => `${v},0,0`, 'x2="1"')}${ramp('y', v => `0,${v},0`, 'x2="0" y2="1"')}<rect width="200" height="200" fill="url(#x)"/><rect width="200" height="200" fill="url(#y)" style="mix-blend-mode:screen"/></svg>`;
    const lens = el('div');
    lens.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="aechLens" primitiveUnits="objectBoundingBox" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feImage href="data:image/svg+xml,${encodeURIComponent(map)}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale=".3" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;

    function bend(on) {
        on = on && !root.classList.contains('layout-tv');
        if (!window.chrome || !document.body || lens.isConnected === on) return;
        on ? document.body.append(lens) : lens.remove();
        root.style.setProperty('--aech-lens', on ? 'url("#aechLens")' : null);
    }

    /* Logo. The splash comes before the theme, so go by the saved choice. No saved choice means the default, Aech. */
    const logo = Object.assign(el('link'), { rel: 'stylesheet', href: 'themes/aech/logo.css' });
    const icon = document.querySelector('link[rel="shortcut icon"]');
    const jellyfinIcon = icon?.href;

    function brand() {
        const saved = Object.keys(localStorage).filter(key => key.endsWith('-appTheme')).map(key => localStorage[key]);
        const on = active() || !saved.length || saved.includes('aech');
        if (logo.isConnected === on) return;
        on ? document.head.append(logo) : logo.remove();
        if (icon) icon.href = on ? 'themes/aech/logo.svg' : jellyfinIcon;
    }

    function sync() {
        brand();
        bend(active());
        if (!active()) {
            document.querySelectorAll('.aechTop, .aechWide, .aechFacts').forEach(node => node.remove());
            show(null);
            return;
        }
        for (const home of document.querySelectorAll('.homeSectionsContainer')) {
            if (home.querySelector('.aechTop')) continue;
            // Below Continue Watching and Next Up in Jellyfin's default order.
            for (const [after, ...row] of [
                ['.section1', 'Movie', 'New Movies', 'by date added', { SortBy: 'DateCreated,SortName' }],
                ['.section5', 'Series', 'Shows', 'by rating', { SortBy: 'CommunityRating,SortName', MinCommunityRating: 0.1 }]
            ]) {
                const above = home.querySelector(after);
                if (!above) continue;
                const section = el('div', 'verticalSection aechTop');
                above.after(section);
                rank(section, ...row).catch(err => console.warn('[Aech] could not load the Top 10 row', err));
            }
        }
    }

    new MutationObserver(sync).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-theme'] });
})();
