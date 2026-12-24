# Latest Status - December 21, 2026: v2.0.0

TileMill v2.0.0 upgrades to modern Node.js (tested on Node 20, 22, and 24 LTS), replacing the long-unsupported Node 8 requirement. This also fixes postgis, sqlite, and pgraster support, which crashed on load under the old Mapnik binaries, and fixes installation on Apple Silicon Macs.

This also required some minor updates to Carto, TileLive and Bones, which all have forks under this TileMill project.

See [Change Log](https://tilemill-project.github.io/tilemill/CHANGELOG.md) for more details.


# General Info
TileMill is a modern map design studio powered by [Node.js](https://nodejs.org) and [Mapnik](https://mapnik.org).

- TileMill is tested on Linux and macOS (Intel and Apple Silicon) with Node.js 20, 22, and 24 LTS
- TileMill's GUI is through the browser, pointed at your local machine (server instance).
- It requires the backend running (server mode), which is started/stopped from the command line (CLI).
- There are no native packages provided. Installation requires cloning this repo. See details below under *Installation*.
- Tilemill should theoretically work on the Windows platform, but it isn't tested.
- Data layers can be referenced from https, local files, or from a Postgres database.


# Dependencies

- Mapnik: bundled via [`@mapnik/mapnik`](https://www.npmjs.com/package/@mapnik/mapnik) -- nothing to install separately
- Node.js >= 20 (tested on 20, 22, and 24 LTS)
- Postgres if pulling data from a local data source, such as [OpenStreetMap](https://www.openstreetmap.org) exports.


# Installation
### Quick installation instructions for OSX: (no Postgres database)

    git clone https://github.com/tilemill-project/tilemill.git
    cd tilemill
    nvm install 20 (or 22, 24)
    nvm use 20 (or 22, 24)
    npm install
    npm start

### Installation Scripts with Postgres Database
Scripts have been created that will do most everything for you. They were written for MacOS, but may still be usable for Ubunto and Windows with some modification.  (If you are successful with Ubunto or Windows, please post an Issue to let us know!)

[Installation Script Instructions](https://tilemill-project.github.io/tilemill/docs/mac-install/)


[Full Installation instructions can be found in the TileMill Documentation](https://tilemill-project.github.io/tilemill/docs/install/).

### Docker
It is also possible to run tilemill as a docker container:

    git clone https://github.com/tilemill-project/tilemill.git
    cd tilemill
    docker-compose up
    
This will host a docker container which uses the port 20008 and 20009 for tilemill, tilemill is then reachable under [http://localhost:20009](http://localhost:20009) .
Additionally, a postgis instance is started as well which is reachable under 

	host=localhost port=5432 user=docker password=docker dbname=gis

Docker hosted volumes are used for the containers, hence if you want to use sqlite dbs you have to interact with those to get the dbs into the docker container.

# Build Status, Running Tests, Updating Documentation

See CONTRIBUTING.md
