# Aech for Jellyfin

A black, artwork-first theme that lives inside Jellyfin. Installing it makes it the default for everyone on the server, login page included. Dark, Light and the rest stay in **Settings > Display > Theme** for anyone who prefers them.

![Home screen with a Top 10 row and an open poster](docs/home.jpg)

- Rest on a poster on the home screen and it opens into its wide artwork, with the facts and description below. Keyboard focus does the same.
- Two Top 10 rows: the movies added to your server most recently, and its shows ranked by community rating.
- Liquid glass on the menu, buttons, tabs, dialogs, fields and player bars. In Chrome, Edge and other Chromium browsers it bends what is behind it. Other browsers get frosted glass.
- Its own logo in place of Jellyfin's, in the menu, on the loading screen and in the browser tab.
- A login page with a face for each person, on a wall of your own posters or in a beam of light.
- Details pages that use the artwork as the page.

![Login page](docs/login.jpg)

![Details page](docs/details.jpg)

## Install

**Using an AI assistant?** Tell it: *"Read SETUP.md in this folder and set Aech up on my Jellyfin."* [SETUP.md](SETUP.md) has every step, check and fix.

For Jellyfin 12.4 in Docker, with the official or the linuxserver image. On the machine that runs Docker, from this folder:

```sh
./install.sh jellyfin   # your container's name
```

Then hard-refresh Jellyfin (Ctrl+Shift+R, or Cmd+Shift+R on a Mac). Phones, TVs and browsers that were on Jellyfin's Dark theme switch to Aech once. Any other saved theme stays until you choose Aech in **Settings > Display**, and so does Dark if you pick it again. The dashboard has its own theme setting on the same page.

**Run `./install.sh` again after every Jellyfin update**, and any other time the container is recreated. Both bring back Jellyfin's own web files, and people see something close to Dark until you do.

To remove it, recreate the container, for example with `docker compose up -d --force-recreate jellyfin`.

## Posters on the login page

The login page shows a beam of light until you turn on Jellyfin's splash screen: **Dashboard > Branding > Enable the splash screen image**, then **Scan All Libraries** on the dashboard to build the picture. Anyone who can open the login page will see those posters.

To see faces to pick from, users must not be hidden from login screens (**Dashboard > Users**).

## Change it

Paste any of these in **Dashboard > Branding > Custom CSS**:

```css
:root { --aech-accent: 90 200 250; }   /* accent colour, as red green blue */
:root { --aech-poster: 14rem; }        /* poster width on the home screen */
.aechTop { display: none; }            /* no Top 10 rows */
```

## Limits

- Made for Jellyfin 12.4. Other versions are untested.
- Tested in Chromium, Firefox and WebKit (Safari's engine), at sizes from a 320px phone to a 2560px desktop, and in Jellyfin's TV layout. These were browser tests, not real phones and TVs.
- It needs a browser from about 2021 (Chrome 87 or later). Older ones, such as LG TVs from before 2022, show Jellyfin's Dark theme with the Aech logo.
- It themes the web client, and apps that load it from your server. Apps with their own screens or their own copy of the web client, such as Android TV, Roku and Samsung TVs, are not affected.
- Posters open with a mouse, a keyboard or a TV remote. Touch screens keep plain posters.
- In the TV layout the glass is nearly solid, because TV chips are too slow to blur.
- The Top 10 headings are in English.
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
| `SETUP.md` | Setup steps written for an AI assistant. |
| `test.sh` | Checks the installer against the official image. |
| `LICENSE` | MIT. The Archivo typeface keeps its own licence, linked above. |

The pictures show made-up films. Photos are from [Lorem Picsum](https://picsum.photos).
