var assert = require('assert');
var carto = require('carto');
var mapnik = require('mapnik');

describe('Testing carto XML generation (carto-xml.test.js)', function() {

// A real shapefile .prj's WKT, which is riddled with double quotes
// (standard, unavoidable WKT syntax) -- this is what millstone resolves a
// layer's srs to when it reads one off disk. carto's own XML writer builds
// attribute values with plain string concatenation, so an unescaped value
// like this used to corrupt the generated Layer tag and make Mapnik's XML
// parser fail with "expected = at line N".
var wkt = 'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",' +
    '6378137,298.257223563]],PRIMEM["Greenwich",0],' +
    'UNIT["Degree",0.017453292519943295]]';

function renderXML(srs) {
    var mml = {
        srs: '+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs',
        Stylesheet: [{ id: 'style.mss', data: '#test { polygon-fill: #f00; }' }],
        Layer: [{ id: 'test', name: 'test', srs: srs, geometry: 'polygon', Datasource: {} }]
    };
    var env = { validationData: { fonts: {} }, returnErrors: true, effects: [] };
    return new carto.Renderer(env, { mapnik_version: mapnik.versions.mapnik }).render(mml);
}

it('produces a Layer srs attribute Mapnik can actually parse back out of a WKT definition', function() {
    var xml = renderXML(wkt);
    assert.ok(xml && xml.data != null, 'carto failed to compile: ' + JSON.stringify(xml && xml.msg));

    var map = new mapnik.Map(256, 256);
    // This threw "expected = at line N" before carto's attribute values
    // were escaped -- see patches/carto+1.0.1.patch.
    assert.doesNotThrow(function() {
        map.fromStringSync(xml.data);
    });

    assert.equal(map.layers()[0].srs, wkt, 'srs should round-trip through the XML unchanged');
});

it('still produces clean XML for a plain proj4 srs with no special characters', function() {
    var proj4 = '+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs';
    var xml = renderXML(proj4);
    assert.ok(xml && xml.data != null, 'carto failed to compile: ' + JSON.stringify(xml && xml.msg));

    var map = new mapnik.Map(256, 256);
    map.fromStringSync(xml.data);
    assert.equal(map.layers()[0].srs, proj4);
});

});
