#!/usr/bin/env bash
# Builds node-mapnik from source against a real system Mapnik install, so
# that postgis/sqlite/pgraster datasources work.
#
# Why this exists: node-mapnik@4.5.9's prebuilt binaries crash (heap
# corruption) as soon as the postgis, sqlite or pgraster plugins are
# loaded -- a libstdc++ ABI mismatch baked into that specific prebuilt
# binary. patches/mapnik+4.5.9.patch works around it by not registering
# those three plugins by default. Building against a real, current Mapnik
# instead avoids the bug entirely, because the whole native module gets
# compiled fresh against whatever's actually installed.
#
# Requires: a C++20 compiler, and a Mapnik >= 4.0 install -- e.g.
# `brew install mapnik` (macOS or Linux). A system Mapnik older than 4.0
# (e.g. Ubuntu/Debian's packaged libmapnik-dev, which tends to lag) will
# NOT work here: the patches in patches/mapnik+4.5.9.patch and
# patches/mapnik-vector-tile+3.0.1.patch assume the std::optional-based
# API Mapnik moved to in the 4.x series.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORKDIR="$ROOT/.mapnik-build"
mkdir -p "$WORKDIR/bin" "$WORKDIR/compat-lib"

echo "==> Looking for a Mapnik install..."

if command -v mapnik-config >/dev/null 2>&1; then
    echo "    found mapnik-config: $(command -v mapnik-config)"
elif command -v pkg-config >/dev/null 2>&1 && pkg-config --exists libmapnik 2>/dev/null; then
    echo "    no mapnik-config on PATH, but pkg-config knows about libmapnik -- generating a wrapper"
    # Not every Mapnik package ships the historical mapnik-config script
    # (node-mapnik's binding.gyp shells out to it by name), but Mapnik's
    # own CMake build always generates a correct pkg-config file. Wrap it.
    cat > "$WORKDIR/bin/mapnik-config" <<CONFIG_EOF
#!/usr/bin/env bash
set -e
PC_CFLAGS="\$(pkg-config --cflags libmapnik)"
PC_LIBS="\$(pkg-config --libs libmapnik)"
PREFIX="\$(pkg-config --variable=prefix libmapnik)"
DEFINES="\$(echo "\$PC_CFLAGS" | tr ' ' '\n' | grep '^-D' | tr '\n' ' ')"
INCLUDES="\$(echo "\$PC_CFLAGS" | tr ' ' '\n' | grep '^-I' | tr '\n' ' ')"
# node-mapnik's binding.gyp hardcodes -lmapnik-wkt/-lmapnik-json (the
# hyphenated names Mapnik's old scons build used to produce) on every
# non-Windows platform. A CMake-built Mapnik -- which includes Homebrew's
# -- names the same static libs libmapnikwkt.a/libmapnikjson.a instead
# (no hyphen), so the link fails looking for a file that doesn't exist
# under that name. Symlink around it rather than touching node-mapnik's
# own binding.gyp.
if [ -f "\$PREFIX/lib/libmapnikwkt.a" ] && [ ! -e "$WORKDIR/compat-lib/libmapnik-wkt.a" ]; then
    ln -sf "\$PREFIX/lib/libmapnikwkt.a" "$WORKDIR/compat-lib/libmapnik-wkt.a"
fi
if [ -f "\$PREFIX/lib/libmapnikjson.a" ] && [ ! -e "$WORKDIR/compat-lib/libmapnik-json.a" ]; then
    ln -sf "\$PREFIX/lib/libmapnikjson.a" "$WORKDIR/compat-lib/libmapnik-json.a"
fi
LIBS="-L$WORKDIR/compat-lib \$(echo "\$PC_LIBS" | tr ' ' '\n' | grep -E '^-L|mapnik' | tr '\n' ' ')"
DEP_LIBS="\$(echo "\$PC_LIBS" | tr ' ' '\n' | grep -v 'mapnik' | tr '\n' ' ')"
FONTS="\$(pkg-config --variable=fonts_dir libmapnik 2>/dev/null || true)"
PLUGINS="\$(pkg-config --variable=plugins_dir libmapnik 2>/dev/null || true)"
[ -n "\$FONTS" ] || FONTS="\$PREFIX/lib/mapnik/fonts"
[ -n "\$PLUGINS" ] || PLUGINS="\$PREFIX/lib/mapnik/input"
case "\$1" in
  --version) pkg-config --modversion libmapnik ;;
  --version-number) pkg-config --modversion libmapnik | tr -d '.' ;;
  --git-describe) echo "v\$(pkg-config --modversion libmapnik)" ;;
  --git-revision) echo "N/A" ;;
  --fonts) echo "\$FONTS" ;;
  --input-plugins) echo "\$PLUGINS" ;;
  --defines) echo "\$DEFINES" ;;
  --prefix) echo "\$PREFIX" ;;
  --lib-name) echo "mapnik" ;;
  --libs) echo "\$LIBS" ;;
  --dep-libs) echo "\$DEP_LIBS" ;;
  --ldflags) echo "-Wl,-rpath,\$PREFIX/lib" ;;
  --includes) echo "\$INCLUDES" ;;
  --dep-includes) echo "" ;;
  --cxxflags) echo "-std=c++20" ;;
  --cflags) echo "\$INCLUDES \$DEFINES -std=c++20" ;;
  --cxx) echo "\${CXX:-c++}" ;;
  --gdal-data) echo "" ;;
  --proj-lib) echo "" ;;
  --icu-data) echo "" ;;
  *) echo "unknown option \$1" >&2 ;;
esac
CONFIG_EOF
    chmod +x "$WORKDIR/bin/mapnik-config"
elif command -v brew >/dev/null 2>&1; then
    echo "    no Mapnik found, but Homebrew is available -- running 'brew install mapnik'"
    brew install mapnik
    exec "$0" "$@"
else
    echo "error: no Mapnik installation found, and Homebrew isn't available to install one." >&2
    echo "  Install a Mapnik >= 4.0 first, e.g.:" >&2
    echo "    macOS or Linux (Homebrew): brew install mapnik" >&2
    echo "    Debian/Ubuntu: apt-get install libmapnik-dev (only if it's >= 4.0)" >&2
    exit 1
fi

export PATH="$WORKDIR/bin:$PATH"
echo "==> mapnik-config --version: $(mapnik-config --version)"

cd "$ROOT"

# mapnik@4.5.9 declares node-addon-api@~3.1.x, whose compatibility headers
# predate changes in Node's own N-API headers and won't compile against a
# current Node. A package.json "overrides" entry is the normal fix for
# this, but doesn't reliably take effect across this project's full
# dependency tree (confirmed empirically: mapnik still resolved
# node-addon-api@3.1.0 after an override to 8.9.2). Installing the right
# version directly sidesteps that -- except npm's own dependency-graph
# logic then nests a compliant ~3.1.x copy under node_modules/mapnik/ to
# keep mapnik's declared range satisfied, which is exactly the copy
# node-gyp's header search finds first. Delete that nested copy so
# resolution falls back to the top-level 8.9.2 one instead.
npm install node-addon-api@8.9.2 --no-save
rm -rf node_modules/mapnik/node_modules/node-addon-api

# That install also regenerates node_modules/mapnik/node_modules/ from
# scratch, which wipes out the mapnik-vector-tile compatibility symlink
# (see lib/link-mapnik-vector-tile.js) if it was already there. Recreate
# it now that no further dependency-resolution step should touch that
# directory before the actual build runs.
node "$ROOT/lib/link-mapnik-vector-tile.js"

npm rebuild mapnik --build-from-source --foreground-scripts

echo
echo "==> Build complete. Start TileMill with postgis/sqlite/pgraster enabled:"
echo "      TILEMILL_MAPNIK_FROM_SOURCE=1 npm start"
