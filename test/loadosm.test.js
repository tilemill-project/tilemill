var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var execFile = require('child_process').execFile;

// Runs utils/loadosm.sh with stand-ins for curl and the database tools, so
// nothing is downloaded and no database is touched.
describe('Testing OSM Fetch (loadosm.test.js)', function() {

var dir, calls;

beforeEach(function() {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tilemill-osm-'));
    calls = path.join(dir, 'calls');
    fs.writeFileSync(calls, '');
    fs.mkdirSync(path.join(dir, 'bin'));
    fs.mkdirSync(path.join(dir, 'Documents/MapBox'), { recursive: true });
});

afterEach(function() {
    fs.rmSync(dir, { recursive: true, force: true });
});

function stub(name, script) {
    fs.writeFileSync(path.join(dir, 'bin', name),
        '#!/bin/sh\necho "' + name + ' $*" >> "' + calls + '"\n' + script + '\n', { mode: 0o755 });
}

function fetch(curl, callback) {
    stub('curl', curl);
    ['osm2pgsql', 'psql', 'pg_isready', 'brew'].forEach(function(name) { stub(name, 'exit 0'); });
    var utils = path.resolve(__dirname + '/../utils');
    execFile('bash', [path.join(utils, 'loadosm.sh'), '-a', 'test', '-b', '47.2,-121.0,47.3,-120.8'], {
        cwd: utils,
        env: Object.assign({}, process.env, {
            HOME: dir,
            PATH: path.join(dir, 'bin') + path.delimiter + process.env.PATH
        })
    }, function(err, stdout) {
        callback(err, fs.readFileSync(calls, 'utf8'), stdout);
    });
}

it('should identify itself and load the downloaded data', function(done) {
    fetch('echo \'<osm><node id="1" lat="47.25" lon="-120.9"/></osm>\'', function(err, calls) {
        if (err) return done(err);
        assert.ok(/^curl .*--user-agent TileMill/m.test(calls), calls);
        assert.ok(/^osm2pgsql .*--create/m.test(calls), calls);
        done();
    });
});

it('should leave the database alone when the download is refused', function(done) {
    fetch('case "$*" in *--fail*) exit 22;; esac; echo "<html>406 Not Acceptable</html>"', function(err, calls) {
        assert.ok(err && err.code === 1);
        assert.ok(!/^osm2pgsql/m.test(calls), calls);
        done();
    });
});

it('should leave the database alone when the download has no data', function(done) {
    fetch('echo "<osm><remark>runtime error: Query timed out</remark></osm>"', function(err, calls, stdout) {
        assert.ok(err && err.code === 1);
        assert.ok(/No OSM data/.test(stdout), stdout);
        assert.ok(!/^osm2pgsql/m.test(calls), calls);
        done();
    });
});

});
