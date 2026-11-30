# osmkit

Dependency-free (Python 3 stdlib only) OpenStreetMap toolkit used for 3dShell16's map and points of interest.

- **Readers/writers**: PBF (streaming, dense nodes, ways, relations, optional edit metadata, header bbox), OSM XML read/write.
- **Loader**: multi-pass bbox / tag-filter extraction that returns complete ways.
- **Catalogue**: 1,420 feature types across 45 keys and 39 categories (amenity, shop, building, highway, landuse, natural, railway, leisure, tourism, historic, power, sport, cuisine, religion, surface, ...), with `classify`, `primary`, `search`.
- **Tag interpreters**: maxspeed (mph/km/h), lengths/heights (ft, in, m), lanes, oneway, road width, levels, colours, opening hours with `is_open`, addresses, phones, websites, wiki links, access flags and more.
- **Geometry**: haversine, bearing, destination, local/Mercator projection, tiles, area, centroid, point-in-polygon, RDP, resample, offset line, convex hull, min-area rectangle, clipping, ear-clipping triangulation, curvature, smoothing.
- **Structures**: grid spatial index (bbox/radius/nearest), multipolygon ring assembly, road graph (drive/walk/bike) with A*/Dijkstra, reachability, components, intersections.
- **Exporters**: GeoJSON, CSV, local-metre game JSON/JS (roads, paths, rails, buildings with heights, water, green areas, POIs), extruded building OBJ, OSM XML.
- **CLI**: `python3 -m osmkit {info,scan,extract,search,stats,geojson,csv,game,obj,xml,route,catalog} FILE [--around lat,lon,m | --bbox s,w,n,e] [--filter k=v] [--out F]`

Tests: `OSM_PBF=file.pbf python3 tests/test_osmkit.py`
Note: a bbox extract from a 100 MB state file takes about a minute (three passes in pure Python).
