# Set up Aech: instructions for an AI assistant

You are installing Aech, a theme for the Jellyfin web client, on the user's server. When you finish, Aech is the default theme for everyone on that server, including on the login page.

Work through the steps in order. Each has a check. If a check fails, go to [Fixes](#fixes) and do not continue.

## Rules

- Install with `install.sh`. Pasting `aech/theme.css` into **Custom CSS** does not work: the theme also needs its script, font and logo.
- Do not restart, recreate or update the container. The install does not need it, and recreating the container removes Aech.
- Do not touch Jellyfin's config, data or media folders. Aech only changes web files inside the container.
- Tell the user before you install that this changes the look for everyone on the server, unless they already said so.

## 1. Check the server

You need a shell on the machine that runs Docker, and permission to use `docker`.

```sh
docker ps --format '{{.Names}}\t{{.Image}}\t{{.Ports}}' | grep -i jellyfin
```

Take the container name from the first column. If there are several, ask the user which one. If there are none, see [Without Docker](#without-docker).

Set these two for the later steps. Use the port from the last column if it is not 8096.

```sh
CONTAINER=jellyfin
URL=http://localhost:8096
curl -fsS "$URL/System/Info/Public"
```

**Check:** the reply contains `"Version":"12.4`. Aech is only tested on 12.4. On another version, tell the user and ask before you continue.

## 2. Get the files

Skip this if you are already in the folder that holds `install.sh`.

```sh
git clone https://github.com/reivering/aech.git && cd aech
```

**Check:** `ls install.sh aech/theme.css aech/aech.js` lists all three.

## 3. Install

```sh
./install.sh "$CONTAINER"
```

**Check:** it prints `Aech is installed`. It is safe to run again. If it prints `Aech was not installed`, the reason is on the same line.

## 4. Verify

```sh
curl -fsS "$URL/web/config.json" | grep -c '"id": "aech".*"default": true'
curl -fsS "$URL/web/index.html" | grep -c 'themes/aech/aech.js'
for f in theme.css aech.js logo.css logo.svg archivo.woff2; do
    curl -s -o /dev/null -w "%{http_code} $f\n" "$URL/web/themes/aech/$f"
done
```

**Check:** the first two print `1`, and every file prints `200`.

## 5. Tell the user

- Hard-refresh Jellyfin: Ctrl+Shift+R, or Cmd+Shift+R on a Mac. The page should be black, with a white "H" logo.
- Jellyfin remembers the theme on each device. A device on Dark switches to Aech once, on its next visit. Any other saved theme stays, and so does Dark if someone picks it again. Change it in **Settings > Display > Theme**. The dashboard has its own setting on the same page.
- Run `./install.sh` again after every Jellyfin update, and any other time the container is recreated. Give them the full command, with the folder and container name filled in.
- Android TV, Roku and Samsung TV apps do not change, because they do not use the server's web files. TVs with a browser older than Chrome 87 show Jellyfin's Dark theme.

## Optional: posters on the login page

Without this, the login page shows a beam of light. With it, Jellyfin builds a wall of posters from the library. Ask the user first, because anyone who can open the login page will see those posters.

The user can do it in the browser: **Dashboard > Branding > Enable the splash screen image**, then **Scan All Libraries** on the dashboard.

**Check:** once the scan ends, `curl -s -o /dev/null -w '%{http_code}\n' "$URL/Branding/Splashscreen"` prints `200`.

## Fixes

| What you see | What to do |
|---|---|
| `there is no container named ...` | Use the exact name from `docker ps`. |
| `permission denied` from Docker | The user must be allowed to use Docker. Ask before you use `sudo`. |
| `could not find Jellyfin's web files` | The image keeps them somewhere new. Find them with `docker exec "$CONTAINER" find / -name config.json -path '*web*' 2>/dev/null`, then add that folder to the `for web in` line in `install.sh`. |
| `... has changed shape. Nothing was modified.` | This Jellyfin version is not supported yet. Do not force it. Tell the user which version they run. |
| `Docker could not write to ...` | The web folder is probably mounted read-only. Show the user the mount from `docker inspect "$CONTAINER"` and ask how to proceed. |
| Verify passes, but the browser shows the old look | Hard-refresh. On a phone or TV, close Jellyfin fully and open it again, twice if needed. Or try a private window. If the private window is right, that browser has another theme saved: change it in **Settings > Display**. |
| The login page has no faces to pick | Every user is hidden from login screens. The user can change that per person in **Dashboard > Users**. |
| Verify fails, but the install succeeded | `$URL` may point at another server, or a base URL is set. With base URL `/jellyfin`, use `http://localhost:8096/jellyfin`. |
| The console says `aech` does not exist in `theme.colorSchemes` | Harmless. Leave it. |

## Changing it

These go in **Dashboard > Branding > Custom CSS**, and survive updates. Do not edit the installed files.

```css
:root { --aech-accent: 90 200 250; }   /* accent colour, as red green blue. The default is white. */
:root { --aech-poster: 14rem; }        /* poster width on the home screen */
.aechTop { display: none; }            /* no Top 10 rows */
```

## Removing it

Recreate the container, which brings back Jellyfin's own web files. Ask the user first, because Jellyfin stops for a moment. With Docker Compose, run this in the folder that holds the compose file, using the service name from that file:

```sh
docker compose up -d --force-recreate jellyfin
```

## Without Docker

`install.sh` only works with Docker. For a normal install, make the same three changes by hand. The web folder is often `/usr/share/jellyfin/web` on Linux. Check that it holds `config.json` and `index.html`, and back up both files first.

1. Copy the `aech` folder to `themes/aech` inside the web folder.
2. In `index.html`, add `<script src="themes/aech/aech.js"></script>` just before `</head>`.
3. In `config.json`, add this as the **first** entry in `themes`:

   ```json
   { "name": "Aech", "id": "aech", "color": "#000000", "default": true },
   ```

Then do steps 4 and 5. A Jellyfin update undoes these changes too. To remove Aech, restore the two backups and delete `themes/aech`.
