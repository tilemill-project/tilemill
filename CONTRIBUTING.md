# Pull requests

- Fork the repo and branch off `master`.
- Keep a PR focused on one change; split unrelated fixes into separate PRs.
- Add or update tests for any behavior change, and run the test suite (below) before opening the PR.
- Update CHANGELOG.md for any user-facing change.
- Describe what changed and why in the PR description.

There is currently no CI running against PRs, so the test suite result you report is what reviewers go by.

# Running tests

Run the tests with

    npm test

Note: the tests require a running postgres server and a postgis enabled
database called `template_postgis`. 

If you do not have a template_postgis create one like:

    createdb -E UTF8 template_postgis
    psql -c "CREATE EXTENSION postgis" template_postgis

For more detailed info, see the [Using Open Street Map (OSM) Data in TileMill section of the installation guide](https://tilemill-project.github.io/tilemill/docs/install/#useosm).
For more info see: http://postgis.net/docs/manual-1.5/ch02.html

1. Debug the project data by running TileMill with

    ./index.js --files=./test/fixtures/files/

2. Try clearing the cache of test data:

    rm -rf ./test/fixtures/files/


# Documentation

TileMill documentation is kept in the gh-pages branch, which is independently managed and not merged with master.

TileMill's in-app reference available as the "Manual" (see below for syncing details) is a very small subset of docs for offline usage and is manually sync'ed from the gh-pages branch.

To checkout the g-pages branch, do the following:

    cd ~
    git clone -b gh-pages https://github.com/tilemill-project/tilemill.git tilemill-gh-pages

You can find more info about how to keep the documentation up to date in the CONTRIBUTING.md file within the tilemill-gh-pages directory.
