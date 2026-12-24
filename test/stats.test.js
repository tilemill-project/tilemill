// Note: requiring ./support/start redirects process.env.HOME to the test
// fixtures dir before stats.js computes its config path.
require('./support/start');

var assert = require('assert');
var path = require('path');
var execFile = require('child_process').execFile;
var request = require('request');
var stats = require('../lib/stats');
var updateCheck = require('../lib/update-check');

describe('Testing Usage Report (stats.test.js)', function() {

var originalGet, originalPost;
beforeEach(function() {
    originalGet = request.get;
    originalPost = request.post;
});
afterEach(function() {
    request.get = originalGet;
    request.post = originalPost;
});

it('reduces GitHub remotes to owner/repo', function() {
    [
        'https://github.com/tilemill-project/tilemill',
        'https://github.com/tilemill-project/tilemill.git',
        'https://user:secret@github.com/tilemill-project/tilemill.git',
        'git://github.com/tilemill-project/tilemill.git',
        'git@github.com:tilemill-project/tilemill.git'
    ].forEach(function(remote) {
        assert.equal(stats.normalizeRepo(remote), 'tilemill-project/tilemill');
    });
});

var privateRemotes = [
    '/Users/someone/tilemill',
    'file:///home/someone/tilemill',
    'C:\\Users\\someone\\tilemill',
    'https://user:secret@git.example.com/team/tilemill.git'
];

it('does not report any other remote', function() {
    var reported = [];
    request.post = function(opts) { reported.push(opts.json.events[0].params.repo); };
    privateRemotes.forEach(function(remote) {
        stats.report({ profile: true, guid: 'test' }, { repo: { remote: remote } });
    });
    assert.deepEqual(reported, ['unknown', 'unknown', 'unknown', 'unknown']);
});

it('does not check for releases of any other remote', function() {
    request.get = function() { throw new Error('should not make a network call'); };
    privateRemotes.forEach(function(remote) {
        updateCheck.check({ updates: true }, {
            tilemill: { version: '2.0.0' },
            repo: { remote: remote }
        });
    });
});

// Runs a script with both guards active and an unrelated error thrown.
function crash(setup, callback) {
    var script = setup +
        "var request = require('request');" +
        "request.post = request.get = function() {};" +
        "var abilities = { tilemill: { version: '2.0.0' }, repo: { remote: 'https://github.com/a/b' } };" +
        "require('./lib/stats').report({ profile: true, guid: 'test' }, abilities);" +
        "require('./lib/update-check').check({ updates: true }, abilities);" +
        "setTimeout(function() { throw new Error('unrelated'); }, 1);" +
        "setTimeout(function() { console.log('still running'); process.exit(0); }, 100);";
    execFile(process.execPath, ['-e', script], { cwd: path.resolve(__dirname + '/..') }, callback);
}

it('leaves unrelated errors to another handler', function(done) {
    crash("process.on('uncaughtException', function(err) { console.log('handled ' + err.message); });",
        function(err, stdout) {
            if (err) return done(err);
            assert.equal(stdout, 'handled unrelated\nstill running\n');
            done();
        });
});

it('still crashes on unrelated errors without another handler', function(done) {
    crash('', function(err, stdout, stderr) {
        assert.ok(err && err.code);
        assert.ok(/unrelated/.test(stderr), stderr);
        assert.equal(stdout, '');
        done();
    });
});

});
