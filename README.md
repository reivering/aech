# Aech for Jellyfin

A black, artwork-first theme that lives inside Jellyfin. It appears in **Settings > Display > Theme**, next to Dark and Light, and each user can choose it.

![Home screen with a Top 10 row and an open poster](docs/home.jpg)

- Rest on a poster on the home screen and it opens into its wide artwork, with the facts and description below. Keyboard focus does the same.
- Top 10 rows for movies and shows, ranked by the community ratings on your server.
- Liquid glass on the menu, buttons, tabs, dialogs, fields and player bars. In Chrome, Edge and other Chromium browsers it bends what is behind it. Other browsers get frosted glass.
- Its own logo in place of Jellyfin's, in the menu, on the loading screen and in the browser tab.
- Details pages that use the artwork as the page.

![Details page](docs/details.jpg)

## Install

For Jellyfin 12.4 in Docker, with the official or the linuxserver image. On the machine that runs Docker, from this folder:

```sh
./install.sh jellyfin   # your container's name
```

Reload Jellyfin, then choose Aech in **Settings > Display**. The same page has a separate theme setting for the dashboard.

**After a Jellyfin update, run `./install.sh` again.** An update replaces Jellyfin's web files. Until you run it, people who chose Aech see something close to Dark.

To remove it, recreate the container, for example with `docker compose up -d --force-recreate jellyfin`.

## Change it

Paste any of these in **Dashboard > Branding > Custom CSS**:

```css
:root { --aech-accent: 90 200 250; }   /* accent colour, as red green blue */
:root { --aech-poster: 14rem; }        /* poster width on the home screen */
.aechTop { display: none; }            /* no Top 10 rows */
```

## Limits

- Tested on Jellyfin 12.4 in Chromium. Other versions are untested.
- It themes the web client. Apps that draw their own screens, such as Android TV, are not affected.
- Posters open with a mouse or keyboard. Touch screens keep plain posters.
- The Top 10 headings are in English.
- The login page follows the server's default theme, which stays Dark. It shows the Aech logo in browsers where someone uses Aech, and Jellyfin's logo in others.
- The icon you get when you add Jellyfin to a phone's home screen is still Jellyfin's.
- The browser console says `aech` does not exist in `theme.colorSchemes`. Jellyfin prints this for any theme it was not built with, and it has no effect.

## Files

| File | What it does |
|---|---|
| `aech/theme.css` | The theme. It imports Jellyfin's Dark theme and changes it. |
| `aech/aech.js` | Opens posters, adds the Top 10 rows and bends light through the glass. Does nothing on other themes. |
| `aech/logo.svg`, `aech/logo.css` | The logo, and where it replaces Jellyfin's. |
| `aech/archivo.woff2` | The Archivo typeface ([licence](aech/archivo-OFL.txt)), so nothing loads from outside your server. |
| `install.sh` | Copies the folder into the container and adds Aech to `config.json` and `index.html`. |
| `test.sh` | Checks the installer against the official image. |

The pictures show made-up films. Photos are from [Lorem Picsum](https://picsum.photos).
