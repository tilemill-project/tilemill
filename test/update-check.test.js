// Note: requiring ./support/start (even without calling .start()) redirects
// process.env.HOME to the test fixtures dir before update-check.js computes
// its config path, so this never touches the real ~/.tilemill/config.json.
require('./support/start');

var assert = require('assert');
var request = require('request');
var updateCheck = require('../lib/update-check');

describe('Testing Update Check (update-check.test.js)', function() {

var originalGet;
beforeEach(function() { originalGet = request.get; });
afterEach(function() { request.get = originalGet; });

function abilities(version, remote) {
    return {
        tilemill: { version: version },
        repo: { remote: remote || 'https://github.com/tilemill-project/tilemill' }
    };
}

it('does not check when disabled, and reports no update', function() {
    request.get = function() { throw new Error('should not make a network call'); };
    var a = abilities('2.0.0');
    updateCheck.check({updates: false}, a);
    assert.equal(a.updates.enabled, false);
    assert.equal(a.updates.available, false);
});

it('reports an available update from a fresh GitHub check', function() {
    request.get = function(opts, callback) {
        assert.ok(/releases\/latest$/.test(opts.url));
        callback(null, {statusCode: 200}, {tag_name: 'v2.1.0'});
    };
    var settings = {updates: true};
    var a = abilities('2.0.0');
    updateCheck.check(settings, a);
    assert.equal(a.updates.available, true);
    assert.equal(a.updates.latest, '2.1.0');
    assert.equal(a.updates.url, 'https://github.com/tilemill-project/tilemill/releases/tag/v2.1.0');
    assert.equal(settings.updatesVersion, '2.1.0');
});

it('reports no update when already current', function() {
    request.get = function(opts, callback) {
        callback(null, {statusCode: 200}, {tag_name: 'v2.0.0'});
    };
    var a = abilities('2.0.0');
    updateCheck.check({updates: true}, a);
    assert.equal(a.updates.available, false);
});

it('uses the cached version without a network call when checked recently', function() {
    request.get = function() { throw new Error('should not make a network call'); };
    var settings = {updates: true, updatesVersion: '2.1.0', updatesTime: Date.now()};
    var a = abilities('2.0.0');
    updateCheck.check(settings, a);
    assert.equal(a.updates.available, true);
    assert.equal(a.updates.latest, '2.1.0');
});

it('re-checks once the cache is older than 24h', function() {
    request.get = function(opts, callback) {
        callback(null, {statusCode: 200}, {tag_name: 'v2.2.0'});
    };
    var settings = {updates: true, updatesVersion: '2.1.0', updatesTime: Date.now() - (25 * 60 * 60 * 1000)};
    var a = abilities('2.0.0');
    updateCheck.check(settings, a);
    assert.equal(a.updates.latest, '2.2.0');
});

it('does nothing for an unknown git remote', function() {
    request.get = function() { throw new Error('should not make a network call'); };
    var a = abilities('2.0.0', 'unknown');
    updateCheck.check({updates: true}, a);
    assert.equal(a.updates.available, false);
});

it('tolerates a network error without throwing', function() {
    request.get = function(opts, callback) {
        var err = new Error('socket hang up');
        err.code = 'ECONNRESET';
        callback(err);
    };
    var a = abilities('2.0.0');
    assert.doesNotThrow(function() {
        updateCheck.check({updates: true}, a);
    });
    assert.equal(a.updates.available, false);
});

});
