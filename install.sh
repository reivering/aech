#!/bin/sh
# Installs Aech into a running Jellyfin container. Run it again after every Jellyfin update.
# Usage: ./install.sh [container name, default "jellyfin"]
set -eu

container=${1:-jellyfin}
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

fail() { echo "Aech was not installed: $1" >&2; exit 1; }

docker inspect "$container" >/dev/null 2>&1 || fail "there is no container named \"$container\". Run \"docker ps\" to find yours, then: $0 <name>"

# The official image, then the linuxserver image.
for web in /jellyfin/jellyfin-web /usr/share/jellyfin/web ''; do
    [ -n "$web" ] || fail "could not find Jellyfin's web files in \"$container\"."
    docker cp "$container:$web/config.json" "$tmp/config.json" 2>/dev/null && break
done
docker cp "$container:$web/index.html" "$tmp/index.html"

# Prepare and check both files before the container is touched.
grep -q '"id": "aech"' "$tmp/config.json" ||
    sed 's/"themes": \[[[:space:]]*$/&{ "name": "Aech", "id": "aech", "color": "#000000" },/' "$tmp/config.json" > "$tmp/config.new"
grep -q 'themes/aech/aech.js' "$tmp/index.html" ||
    sed 's#</body>#<script defer src="themes/aech/aech.js"></script></body>#' "$tmp/index.html" > "$tmp/index.new"
for file in config.json index.html; do
    new="$tmp/${file%.*}.new"
    [ ! -f "$new" ] || cat "$new" > "$tmp/$file"
    grep -q aech "$tmp/$file" || fail "Jellyfin's $file has changed shape. Nothing was modified."
done

chmod -R u=rwX,go=rX "$here/aech"
# config.json goes last: the theme is only offered once everything else is in place.
{
    docker cp "$here/aech" "$container:$web/themes/" &&
    docker cp "$tmp/index.html" "$container:$web/index.html" &&
    docker cp "$tmp/config.json" "$container:$web/config.json"
} || fail "Docker could not write to $web. Is it mounted read-only?"

echo "Aech is installed. Reload Jellyfin, then pick it in Settings > Display > Theme."
