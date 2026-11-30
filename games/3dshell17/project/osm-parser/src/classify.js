// Turns raw OSM tags into game-relevant categories and attributes.

const ROAD_DEFAULTS = {
  // class: [lanes, width m, speed km/h, drivable]
  motorway: [3, 12, 105, true], motorway_link: [1, 6, 70, true],
  trunk: [2, 10, 90, true], trunk_link: [1, 6, 60, true],
  primary: [2, 9, 72, true], primary_link: [1, 5, 50, true],
  secondary: [2, 8, 64, true], secondary_link: [1, 5, 45, true],
  tertiary: [2, 7, 56, true], tertiary_link: [1, 5, 40, true],
  unclassified: [2, 6, 48, true], residential: [2, 6, 40, true],
  living_street: [1, 5, 15, true], service: [1, 4, 25, true],
  road: [2, 6, 40, true], track: [1, 3, 25, true], busway: [1, 4, 40, false],
  pedestrian: [1, 5, 10, false], footway: [1, 2, 6, false], path: [1, 1.5, 6, false],
  cycleway: [1, 2, 20, false], bridleway: [1, 2, 10, false], steps: [1, 2, 3, false],
  corridor: [1, 2, 5, false], platform: [1, 3, 5, false], raceway: [2, 10, 150, true],
};

/** "12", "12 m", "40 ft", "12'6\"" -> metres, or null. */
export function parseLength(value) {
  if (!value) return null;
  const s = value.trim().replace(',', '.');
  let m = s.match(/^(\d+(?:\.\d+)?)\s*(m|meters?|metres?)?$/i);
  if (m) return Number(m[1]);
  m = s.match(/^(\d+(?:\.\d+)?)\s*(ft|feet|foot)$/i);
  if (m) return Number(m[1]) * 0.3048;
  m = s.match(/^(\d+)'\s*(?:(\d+(?:\.\d+)?)")?$/);
  if (m) return Number(m[1]) * 0.3048 + Number(m[2] ?? 0) * 0.0254;
  return null;
}

/** "35 mph" / "50" -> km/h, or null. */
export function parseSpeed(value) {
  const m = value?.trim().match(/^(\d+(?:\.\d+)?)\s*(mph|km\/h|kmh|kph)?$/i);
  if (!m) return null;
  return Math.round(Number(m[1]) * (m[2]?.toLowerCase() === 'mph' ? 1.609344 : 1));
}

const positive = (v) => { const n = Number.parseFloat(v); return Number.isFinite(n) && n > 0 ? n : null; };
const flag = (v) => v !== undefined && v !== 'no';

export function road(tags) {
  const cls = tags.highway;
  const d = cls && Object.hasOwn(ROAD_DEFAULTS, cls) ? ROAD_DEFAULTS[cls] : null;
  if (!d) return null; // proposed, construction, abandoned, unknown ...
  let oneway = 0;
  if (['yes', 'true', '1'].includes(tags.oneway)) oneway = 1;
  else if (['-1', 'reverse'].includes(tags.oneway)) oneway = -1;
  else if (tags.oneway !== 'no' && (cls === 'motorway' || tags.junction === 'roundabout')) oneway = 1;
  const lanes = Math.min(positive(tags.lanes) ?? (oneway && d[0] === 2 ? 1 : d[0]), 12);
  const width = parseLength(tags.width) ?? (positive(tags.lanes) ? Math.max(lanes * 3.3, 2) : d[1]);
  const access = tags.motor_vehicle ?? tags.vehicle ?? tags.access;
  return {
    class: cls,
    name: tags.name ?? null,
    ref: tags.ref ?? null,
    oneway,
    lanes,
    width: Math.round(width * 10) / 10,
    speedKmh: parseSpeed(tags.maxspeed) ?? d[2],
    speedTagged: parseSpeed(tags.maxspeed) !== null,
    surface: tags.surface ?? null,
    bridge: flag(tags.bridge),
    tunnel: flag(tags.tunnel) && tags.tunnel !== 'building_passage',
    passage: tags.tunnel === 'building_passage',
    layer: Number.parseInt(tags.layer, 10) || 0,
    drivable: d[3] && access !== 'no',
    private: access === 'private',
    roundabout: tags.junction === 'roundabout',
  };
}

const BUILDING_HEIGHTS = {
  house: 7, detached: 7, residential: 7, semidetached_house: 7, terrace: 8, apartments: 12,
  garage: 3, garages: 3, shed: 3, carport: 3, roof: 4, hut: 3, static_caravan: 3,
  commercial: 8, retail: 5, supermarket: 7, office: 14, industrial: 8, warehouse: 9,
  school: 8, hospital: 16, church: 12, hotel: 15,
};

export function building(tags) {
  const kind = tags.building ?? tags['building:part'];
  if (!kind || kind === 'no') return null;
  const levels = positive(tags['building:levels']);
  let height = parseLength(tags.height);
  let heightSource = 'height';
  if (!height) {
    if (levels) { height = levels * 3.2; heightSource = 'levels'; }
    else { height = Object.hasOwn(BUILDING_HEIGHTS, kind) ? BUILDING_HEIGHTS[kind] : 6; heightSource = 'default'; }
  }
  return {
    kind,
    part: tags.building === undefined,
    name: tags.name ?? null,
    height: Math.round(height * 10) / 10,
    minHeight: parseLength(tags.min_height) ?? (positive(tags['building:min_level']) ?? 0) * 3.2,
    levels,
    heightSource,
    roofShape: tags['roof:shape'] ?? null,
    colour: tags['building:colour'] ?? null,
  };
}

/** Surface areas: water first, then land cover. */
export function area(tags) {
  const { natural, landuse, leisure, amenity, waterway } = tags;
  if (natural === 'water' || waterway === 'riverbank' || landuse === 'reservoir' || landuse === 'basin') {
    return { group: 'water', kind: tags.water ?? natural ?? landuse ?? waterway };
  }
  if (leisure === 'swimming_pool') return { group: 'water', kind: leisure };
  let kind = null;
  if (leisure && ['park', 'pitch', 'garden', 'playground', 'golf_course', 'stadium', 'track', 'nature_reserve'].includes(leisure)) kind = leisure;
  else if (amenity && ['parking', 'school', 'university', 'hospital', 'fuel'].includes(amenity)) kind = amenity;
  else if (natural && ['wood', 'scrub', 'grassland', 'wetland', 'sand', 'beach', 'bare_rock'].includes(natural)) kind = natural;
  else if (landuse) kind = landuse;
  else if (tags.aeroway && ['aerodrome', 'runway', 'apron', 'taxiway', 'helipad'].includes(tags.aeroway)) kind = tags.aeroway;
  else if (tags.area === 'yes' && tags.highway) kind = 'pavement';
  else if (tags['area:highway']) kind = 'pavement';
  return kind ? { group: 'areas', kind, name: tags.name ?? null } : null;
}

export function line(tags) {
  if (tags.waterway && ['river', 'stream', 'canal', 'drain', 'ditch'].includes(tags.waterway)) {
    return { group: 'waterways', kind: tags.waterway, name: tags.name ?? null, tunnel: flag(tags.tunnel) };
  }
  if (tags.natural === 'coastline') return { group: 'waterways', kind: 'coastline', name: null, tunnel: false };
  if (tags.railway && ['rail', 'light_rail', 'subway', 'tram', 'narrow_gauge', 'monorail'].includes(tags.railway)) {
    return { group: 'railways', kind: tags.railway, name: tags.name ?? null, bridge: flag(tags.bridge), tunnel: flag(tags.tunnel) };
  }
  if (tags.barrier) return { group: 'barriers', kind: tags.barrier };
  return null;
}

export function point(tags) {
  const hw = tags.highway;
  let kind = null;
  if (hw && ['traffic_signals', 'stop', 'give_way', 'crossing', 'street_lamp', 'bus_stop', 'turning_circle', 'motorway_junction'].includes(hw)) kind = hw;
  else if (tags.natural === 'tree') kind = 'tree';
  else if (tags.emergency === 'fire_hydrant') kind = 'fire_hydrant';
  else if (tags.amenity) kind = `amenity:${tags.amenity}`;
  else if (tags.shop) kind = `shop:${tags.shop}`;
  else if (tags.tourism) kind = `tourism:${tags.tourism}`;
  else if (tags.barrier) kind = `barrier:${tags.barrier}`;
  else if (tags.railway === 'station') kind = 'station';
  else if (tags.place) kind = `place:${tags.place}`;
  return kind ? { kind, name: tags.name ?? null } : null;
}
