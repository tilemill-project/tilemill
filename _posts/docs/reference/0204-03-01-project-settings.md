---
layout: docs
section: help
category: reference
tag: Reference
title: Project settings
permalink: /docs/manual/project-settings/
---
You can adjust project-wide settings by clicking the **Project settings** button in the top-right of the project view. The settings dialog lets you edit the project metadata, tile format, bounds, zoom levels and rendering options for the current project, then click **Save** to apply them.

The map preview at the top of the dialog can show the project itself or a background map (OpenStreetMap or OpenCycleMap) to help you position the project bounds and center.

## Project metadata

- **Project Name** — The display name of the project.
- **Project Description** — A short description of the map.
- **Attribution** — Attribution text for the data used in the map.
- **Version** — A version string for the project metadata.

These values are stored in the project and included in exports such as MBTiles.

## Format

Choose the image format used when rendering map tiles. The available presets are optimized PNG (256 colors), lossless PNG (full color), and JPEG at 80%, 85%, 90% or 95% quality. Selecting **Custom** lets you enter a custom [Mapnik image format string](https://github.com/mapnik/mapnik/wiki/Image-IO).

## Zoom and center

- **Zoom** — Sets the minimum and maximum zoom levels for the project. The dialog displays the number of tiles and an estimated total size for the selected range.
- **Center** — Sets the starting center point and zoom level of the map as comma-separated `longitude,latitude,zoom` values. You can also click on the map preview to move the center point.

## Bounds

The **Bounds** field sets the bounding box of the project as comma-separated `west,south,east,north` coordinates. You can type coordinates directly or adjust the box on the map preview: drag inside the box to move it, drag its edges to resize it, drag outside the box to move the map, or hold **Shift** and drag to draw a new box.

## Rendering

- **Scale factor** — A multiplier used to scale the map (1 to 5).
- **MetaTile size** — The number of tiles rendered together in each metatile (1 to 15). Rendering larger metatiles reduces edge artifacts between tiles, at the cost of rendering more tiles at once.

## Legend and tooltips

Legends and interactive tooltips are edited from the **Templates** panel in the project drawer. It has tabs for **Legend**, **Teaser**, **Full** and **Location**.

The **Teaser** and **Full** fields make your map interactive with dynamic tooltips that appear when you hover over or click on a feature (any point or polygon). The tooltips can contain HTML and are useful for revealing additional data or images about the data on the map.

Select the **Layer** to use for interaction data; TileMill supports one interactive layer at a time. After selecting a layer, the available data fields for the layer are listed as [Mustache](http://mustache.github.com/) tags. These tags can be used in the Teaser and Full fields and will be replaced with the appropriate value when you interact with the map. You can also use the full [Mustache template language](http://mustache.github.com/mustache.5.html) to customize tooltips.

By default, the **Teaser** content appears when you hover over a feature (or first tap on mobile) and the **Full** content appears when you click on the feature (or second tap on mobile).

You can use the **Location** field to define a URL to be loaded when a feature is clicked.

The **Legend** tab lets you create a legend for your map. Use it to explain what the colors and symbols used in your map mean. Plain text or HTML can be used.

### Allowed HTML

For security, unsafe HTML in tooltips and legends is sanitized and JavaScript code is removed. If you want to build sophisticated map interaction with JavaScript on your own website, you can write custom code using the [Wax](http://mapbox.com/wax/) library.
