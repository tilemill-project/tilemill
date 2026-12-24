var fs = require('fs');
var path = require('path');
var request = require('request');
var semver = require('semver');
var normalizeRepo = require('./stats').normalizeRepo;

var configPath = path.join(process.env.HOME, '.tilemill/config.json');

// Re-check at most this often -- avoids hitting GitHub's API on every
// restart/reload once we already know the answer. Callers can poke check()
// more frequently than this (e.g. hourly, to tolerate sleep/wake cycles);
// it's a no-op network-wise until this much time has actually passed.
var CHECK_INTERVAL = 24 * 60 * 60 * 1000; // 24h

// Network-level errors this check can legitimately hit (offline, proxy
// blocks it, DNS hiccup, etc.) -- anything else is unrelated and shouldn't
// be silently swallowed. Mirrors lib/stats.js's same guard.
var SAFE_NETWORK_ERROR_CODES = ['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EPIPE', 'EHOSTUNREACH', 'ENETUNREACH', 'EAI_AGAIN'];

function releaseUrl(slug, version) {
    return 'https://github.com/' + slug + '/releases/tag/v' + version;
}

function persistCache(settings, version, time) {
    settings.updatesVersion = version;
    settings.updatesTime = time;
    try {
        var current = {};
        try { current = JSON.parse(fs.readFileSync(configPath, 'utf8')); }
        catch (e) {}
        current.updatesVersion = version;
        current.updatesTime = time;
        fs.writeFileSync(configPath, JSON.stringify(current, null, 2));
        fs.chmodSync(configPath, 0600);
    } catch (err) {
        console.warn('Unable to persist update-check cache: %s', err.message);
    }
}

function fetchLatestRelease(slug, currentVersion, callback) {
    function onFetchError(err) {
        if (err && SAFE_NETWORK_ERROR_CODES.indexOf(err.code) !== -1) {
            return callback(err);
        }
        process.removeListener('uncaughtException', onFetchError);
        // See lib/stats.js: leave the error to any other handler.
        if (process.listenerCount('uncaughtException')) return;
        throw err;
    }
    process.on('uncaughtException', onFetchError);
    var cleared = false;
    function clear() {
        if (cleared) return;
        cleared = true;
        process.removeListener('uncaughtException', onFetchError);
    }

    request.get({
        url: 'https://api.github.com/repos/' + slug + '/releases/latest',
        headers: {'User-Agent': 'TileMill/' + currentVersion},
        json: true,
        timeout: 8000
    }, function(err, res, body) {
        clear();
        if (err) return callback(err);
        if (!res || res.statusCode !== 200 || !body || !body.tag_name) {
            return callback(new Error('Unexpected response (status ' + (res && res.statusCode) + ')'));
        }
        callback(null, body.tag_name.replace(/^v/, ''));
    });
    setTimeout(clear, 9000).unref();
}

// Populates abilities.updates (immediately, from whatever's cached) and
// kicks off a fresh GitHub check in the background when the cache is stale
// or empty. `settings` is TileMill's live config object (Bones.plugin.config)
// -- mutated in place and persisted so the cache survives restarts.
// `onFreshResult`, if given, fires once a background GitHub check actually
// completes (it's a no-op when nothing was due, e.g. checked recently).
module.exports.check = function(settings, abilities, onFreshResult) {
    var current = (abilities.tilemill && abilities.tilemill.version) || '0.0.0';
    var slug = normalizeRepo(abilities.repo && abilities.repo.remote);

    // updatesTime (not updatesVersion) is the authoritative signal that a
    // real check has ever actually completed -- a fresh install still gets
    // a non-empty updatesVersion from a legacy command-line option default
    // (see command.options['updatesVersion'] in commands/core.bones) that
    // was never a genuine cached result.
    var hasRealCache = !!settings.updatesTime;

    abilities.updates = {
        enabled: !!settings.updates,
        available: false,
        current: current,
        latest: hasRealCache ? settings.updatesVersion : null,
        url: null,
        checkedAt: settings.updatesTime || 0
    };

    if (hasRealCache && semver.valid(settings.updatesVersion) && semver.valid(current)) {
        abilities.updates.available = semver.gt(settings.updatesVersion, current);
        abilities.updates.url = releaseUrl(slug, settings.updatesVersion);
    }

    if (!settings.updates) return;
    if (slug === 'unknown') return;

    var age = Date.now() - (settings.updatesTime || 0);
    if (settings.updatesTime && age < CHECK_INTERVAL) return;

    fetchLatestRelease(slug, current, function(err, latest) {
        if (err) {
            console.warn('Update check failed: %s', err.message);
            return;
        }

        persistCache(settings, latest, Date.now());
        abilities.updates.checkedAt = settings.updatesTime;

        if (!semver.valid(latest) || !semver.valid(current)) return;
        abilities.updates.latest = latest;
        abilities.updates.available = semver.gt(latest, current);
        abilities.updates.url = releaseUrl(slug, latest);
        onFreshResult && onFreshResult();
    });
};

// The Settings-page checkbox and the banner/badge only reach someone
// looking at the UI -- log this too so a headless/server-only run (no
// browser ever open) still surfaces it.
function logIfAvailable(abilities) {
    if (!abilities.updates || !abilities.updates.available) return;
    console.log(
        'A new TileMill release is available: v%s (you\'re running v%s). %s',
        abilities.updates.latest, abilities.updates.current, abilities.updates.url
    );
}

// Checks once immediately, then re-pokes every `pollInterval` (default 1h);
// each poke is a cheap no-op unless CHECK_INTERVAL has actually elapsed, so
// this tolerates sleep/wake cycles better than one long-lived 24h timer.
// Logs to the console once at boot (either from a cached result, or once a
// fresh check completes) -- not on every poke, to avoid repeating hourly.
module.exports.schedule = function(settings, abilities, pollInterval) {
    module.exports.check(settings, abilities, function() { logIfAvailable(abilities); });
    logIfAvailable(abilities);

    var timer = setInterval(function() {
        module.exports.check(settings, abilities);
    }, pollInterval || 60 * 60 * 1000);
    if (timer.unref) timer.unref();
    return timer;
};
