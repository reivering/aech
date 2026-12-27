#!/bin/sh
# Checks install.sh against a fresh copy of the official image. Needs Docker and python3.
set -eu
cd "$(dirname "$0")"
web=/jellyfin/jellyfin-web
name=aech-test-$$
tmp=$(mktemp -d)
trap 'docker rm -f "$name" >/dev/null 2>&1; rm -rf "$tmp"' EXIT
docker create --name "$name" "${1:-jellyfin/jellyfin:12.4}" >/dev/null

state() { for f in config.json index.html themes/aech; do docker cp "$name:$web/$f" - | tar xO | cksum; done; }
broken() { # file, sed script: a changed file must be refused and left alone
    docker cp "$name:$web/$1" "$tmp/good"
    sed "$2" "$tmp/good" > "$tmp/bad"
    docker cp "$tmp/bad" "$name:$web/$1"
    ! ./install.sh "$name" 2>/dev/null || { echo "FAIL: accepted a broken $1"; exit 1; }
    docker cp "$name:$web/$1" "$tmp/after"
    cmp "$tmp/bad" "$tmp/after"
    docker cp "$tmp/good" "$name:$web/$1"
}

broken config.json 's/"themes"/"skins"/'
broken index.html 's#</head>##'

./install.sh "$name" >/dev/null
once=$(state)
./install.sh "$name" >/dev/null
[ "$once" = "$(state)" ] || { echo "FAIL: installing twice changed something"; exit 1; }

# An install from before Aech was the default must end up the same.
docker cp "$name:$web/config.json" "$tmp/old.json"
docker cp "$name:$web/index.html" "$tmp/old.html"
sed 's/"#000000", "default": true }/"#000000" }/' "$tmp/old.json" > "$tmp/config.json"
sed -e 's#<script src="themes/aech/aech.js"></script>##' -e 's#</body>#<script defer src="themes/aech/aech.js"></script></body>#' "$tmp/old.html" > "$tmp/index.html"
docker cp "$tmp/config.json" "$name:$web/config.json"
docker cp "$tmp/index.html" "$name:$web/index.html"
[ "$once" != "$(state)" ] || { echo "FAIL: the old install was not set up"; exit 1; }
./install.sh "$name" >/dev/null
[ "$once" = "$(state)" ] || { echo "FAIL: upgrading an old install"; exit 1; }

docker cp "$name:$web/config.json" "$tmp/config.json"
docker cp "$name:$web/index.html" "$tmp/index.html"
python3 - "$tmp" <<'PY'
import json, sys
themes = json.load(open(sys.argv[1] + "/config.json"))["themes"]
assert [t["id"] for t in themes].count("aech") == 1, "Aech must be listed once"
assert next(t["id"] for t in themes if t.get("default")) == "aech", "Aech must be the default"
assert len(themes) > 1, "the other themes must stay"
assert open(sys.argv[1] + "/index.html").read().count("aech.js") == 1, "one script tag"
PY
! ./install.sh no-such-container 2>/dev/null || { echo "FAIL: accepted a missing container"; exit 1; }
echo "ok: installs as the default, repeats cleanly, upgrades, refuses files it does not recognise"
