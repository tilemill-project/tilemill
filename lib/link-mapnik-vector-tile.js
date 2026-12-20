// node-mapnik's binding.gyp references mapnik-vector-tile's sources via a
// path relative to node_modules/mapnik/ (../mapnik-vector-tile/src/...),
// which only resolves when npm nests a copy under
// node_modules/mapnik/node_modules/. Modern npm hoists mapnik-vector-tile
// to the top level instead, leaving that nested path missing and a
// from-source build of mapnik failing with "No rule to make target ...
// mapnik-vector-tile/src/...". Recreate it as a symlink to the (identical,
// single) top-level copy so a from-source build (see
// scripts/build-mapnik-from-source.sh) finds it either way.
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var mapnikDir = path.join(root, 'node_modules', 'mapnik');
var target = path.join(root, 'node_modules', 'mapnik-vector-tile');

if (fs.existsSync(mapnikDir) && fs.existsSync(target)) {
    var linkDir = path.join(mapnikDir, 'node_modules');
    var link = path.join(linkDir, 'mapnik-vector-tile');
    var linkExists = true;
    try {
        // lstat rather than existsSync so an existing (even dangling)
        // symlink is treated as "already there" instead of recreated.
        fs.lstatSync(link);
    } catch (e) {
        linkExists = false;
    }
    if (!linkExists) {
        fs.mkdirSync(linkDir, { recursive: true });
        fs.symlinkSync(path.join('..', '..', 'mapnik-vector-tile'), link, 'dir');
    }
}
