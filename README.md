# Latest Status - August 30, 2026

Lots of improvements with v1.2.0 to make map exports easier, visual aids for colors, and managing Postgres.

See [Change Log](https://tilemill-project.github.io/tilemill/CHANGELOG.md) for more details.

Next planned release v1.3.0 will update npm to a more recent version, as well as other dependecies.


# General Info
TileMill is a modern map design studio powered by [Node.js](https://nodejs.org) and [Mapnik](https://mapnik.org).

- TileMill is tested on Linux with Node 8.11.3 LTS, and on MacOS 10.14 with Node 8.15.0 lts/carbon
- TileMill currently only works in server mode, there is no standalone GUI.  Your browser is used for the interface.
- There are no native packages provided. Installation requires cloning this repo. See details below under *Installation*.
- Tilemill should theoretically work on the Windows platform, but it isn't tested.


# Dependencies

- Mapnik > v3.6.2 (but may work on earlier versions)
- Node.js:  (earlier Node.js versions may work, but are not tested)
	- Ubuntu: v8.11.x
	- OSX: v8.15.x lts/carbon
- Protobuf: Ubunto: these need to be installed: libprotobuf-lite and protoc


# Installation
### Quick installation instructions for OSX:

    git clone https://github.com/tilemill-project/tilemill.git
    cd tilemill
    nvm install lts/carbon
    nvm use v8.15.0
    npm install
    npm start

### Installation Scripts 
Scripts have been created that will do most everything for you. They were written for MacOS, but may still be usable for Ubunto and Windows with some modification.  (If you are successful with Ubunto and Windows, please post an Issue to let us know!)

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

### PostGIS, SQLite and PGRaster support

A plain `npm install` uses `mapnik`'s prebuilt native binaries. Those
prebuilt binaries crash on startup as soon as the `postgis`, `sqlite` or
`pgraster` datasource plugins are loaded (a libstdc++ ABI mismatch baked
into that specific build) -- `patches/mapnik+4.5.9.patch` works around it
by not registering those three plugins, so the rest of TileMill keeps
working out of the box.

If you need postgis, sqlite or pgraster support, build `mapnik` from
source against a real, current Mapnik install instead:

    brew install mapnik        # or another Mapnik >= 4.0 install
    ./scripts/build-mapnik-from-source.sh
    TILEMILL_MAPNIK_FROM_SOURCE=1 npm start

This has been validated against Mapnik 4.3.1 (the version Homebrew's
`mapnik` formula currently builds), against real PostgreSQL+PostGIS,
SQLite and raster data. A system Mapnik older than 4.0 will not work: the
patches assume the `std::optional`-based API Mapnik moved to in its 4.x
series.

# Build Status, Running Tests, Updating Documentation

See CONTRIBUTING.md
