var assert = require('assert');
var path = require('path');
var core;
var tile;

describe('Testing Datasource Functions for GeoJSON (datasource-geojson-layer.test.js)', function() {

before(function(done) {
    require('./support/start').start(function(command) {
        core = command.servers['Core'];
        tile = command.servers['Tile'];
        done();
    });
});

after(function(done) {
    core.close();
    tile.close();
    done();
});

// Simulates editing+saving a layer whose Datasource still carries a `layer`
// name saved by an older install -- the client submits whatever is
// currently in its form, stale value included. See millstone's own fix to
// the same underlying issue (GDAL's default GeoJSON layer name changed
// across versions) for the full story.
it('GET geojson datasource with a stale `layer` option does not fail', function(done) {
    var file = path.join(__dirname, 'fixtures/files/project/geojson_layer_test/graticule.geojson');
    var qs = {
        file: file,
        type: 'ogr',
        layer: 'OGRGeoJSON',
        id: 'graticule',
        project: 'geojson_layer_test',
        srs: '+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs'
    };
    var url = '/datasource/graticule?' + Object.keys(qs).map(function(k) {
        return k + '=' + encodeURIComponent(qs[k]);
    }).join('&');

    assert.response(tile,
        { url: url },
        { status: 200 },
        function(res) {
            assert.equal(res.statusCode, 200, res.body);
            var body = JSON.parse(res.body);
            assert.equal(body.type, 'vector');
            assert.equal(body.geometry_type, 'point');
            done();
        }
    );
});

});
