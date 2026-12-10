#!/bin/sh
# Downloads Reaching's artwork into hooks/, straight from its home: github.com/neverblinks/backdrops.
#
# The artwork (by @samdape) is not part of this repository. Its terms let anyone install and use it, but not copy
# it anywhere else, so this mod doesn't carry it: each person fetches it from the artist's own repository, which
# the terms allow. They're in ARTWORK-reaching.md.
#
# Pinned to one commit of neverblinks/backdrops, and every file is checked against its known SHA-256 fingerprint,
# so you get exactly the files this mod was built and tested with. Run it again any time: it skips what's there.
set -eu

cd "$(dirname "$0")"

REPO="neverblinks/backdrops"
COMMIT="e71b0ad139eb422bec3714cbd6cc149ed18febce"
BASE="https://raw.githubusercontent.com/$REPO/$COMMIT/plugins/reaching/hooks"

fingerprint() {
  if command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | cut -d ' ' -f 1
  elif command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | cut -d ' ' -f 1
  else
    echo unknown
  fi
}

fetch() { # file, expected SHA-256
  file="$1"
  want="$2"
  if [ -f "hooks/$file" ] && [ "$(fingerprint "hooks/$file")" = "$want" ]; then
    echo "  $file: already here"
    return
  fi
  echo "  $file: downloading"
  curl -fsSL "$BASE/$file" -o "hooks/$file.part"
  got="$(fingerprint "hooks/$file.part")"
  if [ "$got" = unknown ]; then
    echo "  $file: no shasum or sha256sum here, so the download couldn't be checked"
  elif [ "$got" != "$want" ]; then
    rm -f "hooks/$file.part"
    echo "  $file: the download isn't the expected file, so nothing was changed" >&2
    exit 1
  fi
  mv "hooks/$file.part" "hooks/$file"
}

echo "Getting Reaching's artwork (by @samdape) from github.com/$REPO"
fetch scene-reaching.js c4567db84dff129b76f46f8fc9786de3aa578a85635a876965588407f80e00e2
fetch scene-reaching-classic.js e5314e556110c981fb715f8f8b3c85570b323d4534f5e27cf8631c08e5dcf463
echo "Done. The artwork stays under the artist's terms (ARTWORK-reaching.md): use it, but don't share copies of it."
