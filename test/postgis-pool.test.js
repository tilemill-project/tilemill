var assert = require('assert');
require('./support/start');
var models = require('bones').plugin.models;

describe('Testing PostGIS Connection Pool Size (postgis-pool.test.js)', function() {

var threads;
beforeEach(function() { threads = process.env.UV_THREADPOOL_SIZE; });
afterEach(function() {
    if (threads === undefined) delete process.env.UV_THREADPOOL_SIZE;
    else process.env.UV_THREADPOOL_SIZE = threads;
});

// Localizes a project with a single layer, and passes on the original and the
// localized Datasource.
function localize(id, datasource, callback) {
    var mml = {
        srs: '+init=epsg:3857',
        Stylesheet: [{ id: 'style.mss', data: '#points { marker-width: 4; }' }],
        Layer: [{
            id: 'points',
            name: 'points',
            geometry: 'point',
            srs: '+init=epsg:4326',
            Datasource: datasource
        }],
        _updated: 0
    };
    var model = new models.Project({ id: 'postgis_pool_' + id });
    model.localize(mml, function(err) {
        if (err) return callback(err);
        callback(null, mml.Layer[0].Datasource, model.mml.Layer[0].Datasource, model.xml);
    });
}

function postgis(extra) {
    return Object.assign({ type: 'postgis', dbname: 'tilemill_test', table: 'points' }, extra);
}

it('should cover every render thread', function(done) {
    process.env.UV_THREADPOOL_SIZE = 12;
    localize('threads', postgis(), function(err, original, localized, xml) {
        if (err) return done(err);
        assert.equal(localized.max_size, 13);
        assert.ok(/<Parameter name="max_size">13<\/Parameter>/.test(xml), xml);
        // The project itself must stay as the user wrote it.
        assert.equal(original.max_size, undefined);
        done();
    });
});

it('should raise a max_size that is too small', function(done) {
    process.env.UV_THREADPOOL_SIZE = 12;
    localize('small', postgis({ max_size: '5' }), function(err, original, localized) {
        if (err) return done(err);
        assert.equal(localized.max_size, 13);
        done();
    });
});

it('should keep a larger max_size', function(done) {
    process.env.UV_THREADPOOL_SIZE = 12;
    localize('large', postgis({ max_size: '40' }), function(err, original, localized) {
        if (err) return done(err);
        assert.equal(localized.max_size, '40');
        done();
    });
});

it('should leave Mapnik\'s default alone when it is large enough', function(done) {
    process.env.UV_THREADPOOL_SIZE = 6;
    localize('default', postgis(), function(err, original, localized) {
        if (err) return done(err);
        assert.equal(localized.max_size, undefined);
        done();
    });
});

});
