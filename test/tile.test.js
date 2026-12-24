var assert = require('assert');
var core;
var tile;

describe('Testing Tile Enpoint (tile.test.js) tile endpoint', function() {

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

it('should 404 for missing project', function(done) {
    assert.response(tile,
        { url: '/tile/does_not_exist/0/0/0.png', encoding: 'binary' },
        { body: /Project does not exist/, status: 404 },
        function() { done(); }
    );
});
it ('should 200 (tile) for existing project', function(done) {
    assert.response(tile,
        { url: '/tile/demo_01/2/2/1.png', encoding: 'binary' },
        { status: 200 },
        function(res) {
            // The exact size depends on the platform. A blank tile is far smaller.
            assert.equal(res.body.slice(1, 4), 'PNG');
            assert.ok(res.body.length > 5000, 'tile looks blank: ' + res.body.length + ' bytes');
            done();
        }
    );
});
it ('should 200 (grid) for existing project', function(done) {
    assert.response(tile,
        { url: '/tile/demo_01/2/2/1.grid.json' },
        { status: 200 },
        function(res) {
            function grid(data) { return data; };
            var data = eval(res.body);
            assert.equal(data.grid.length, 64);
            assert.equal(data.keys.length, 90);
            assert.equal(Object.keys(data.data).length, 89);
            assert.equal(data.keys[1], '154');
            assert.equal(data.data['154'].NAME, 'Norway');
            done();
        }
    );
});

});
