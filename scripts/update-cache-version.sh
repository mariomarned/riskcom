#!/bin/sh
set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="${1:-$(date -u +%Y%m%d%H%M%S)}"

cat > "$ROOT_DIR/version.json" <<EOF
{
  "version": "$VERSION"
}
EOF

VERSION="$VERSION" /usr/bin/perl -i -pe '
  my $v = $ENV{VERSION};
  s/(<meta\s+name="app-version"\s+content=")[^"]*(")/${1}$v${2}/g;
  s/(href="styles\.css)(?:\?v=[^"]*)?(")/${1}?v=$v${2}/g;
  s/(href="assets\/logo\/RKMfav\.png)(?:\?v=[^"]*)?(")/${1}?v=$v${2}/g;
  s/(src="main\.js)(?:\?v=[^"]*)?(")/${1}?v=$v${2}/g;
' "$ROOT_DIR/index.html"

echo "Cache version updated to $VERSION"
