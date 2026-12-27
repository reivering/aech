// Adds what CSS cannot: wide artwork on the focused home poster, and Top 10 rows.
// Does nothing unless the Aech theme is active.
(() => {
    const root = document.documentElement;
    const active = () => root.dataset.theme === 'aech';
    const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });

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

    /* Top 10 rows, ranked by this server's community ratings */
    async function rank(section, type, label) {
        const api = window.ApiClient;
        const { Items } = await api.getItems(api.getCurrentUserId(), {
            IncludeItemTypes: type,
            Recursive: true,
            SortBy: 'CommunityRating,SortName',
            SortOrder: 'Descending,Ascending',
            MinCommunityRating: 0.1,
            ImageTypes: 'Primary',
            Limit: 10
        });
        if (Items.length < 3) return;

        const title = el('h2', 'sectionTitle sectionTitle-cards padded-left', `Top ${Items.length} ${label}`);
        title.append(el('small', '', 'by rating'));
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

    function sync() {
        if (!active()) {
            document.querySelectorAll('.aechTop, .aechWide, .aechFacts').forEach(node => node.remove());
            show(null);
            return;
        }
        for (const home of document.querySelectorAll('.homeSectionsContainer')) {
            if (home.querySelector('.aechTop')) continue;
            // Below Continue Watching and Next Up in Jellyfin's default order.
            for (const [after, type, label] of [['.section1', 'Movie', 'Movies'], ['.section5', 'Series', 'Shows']]) {
                const above = home.querySelector(after);
                if (!above) continue;
                const section = el('div', 'verticalSection aechTop');
                above.after(section);
                rank(section, type, label).catch(err => console.warn('[Aech] could not load the Top 10 row', err));
            }
        }
    }

    new MutationObserver(sync).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-theme'] });
})();
