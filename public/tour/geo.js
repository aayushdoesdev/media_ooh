// Pure geometry, astronomy and map-data helpers for the AD Media site tour.
// No rendering code and no dependencies, so the same functions run in the
// browser, in the administrator's context tool and in the Node test suite.
//
// Local frame: metres east (x) and metres north (n) of the site's map pin.
// Flat paths are [x0, n0, x1, n1, ...].

export const FT = 0.3048;
export const IST_OFFSET_MINUTES = 330;
const RAD = Math.PI / 180;
const EARTH_RADIUS = 6371008.8;

// ---------------------------------------------------------------------------
// Sun position (low-precision solar coordinates, good to a fraction of a degree
// for the years this product will be used). Returns radians; azimuth is
// measured clockwise from north.
// ---------------------------------------------------------------------------
export function sunPosition(utcMs, lat, lng) {
  const d = utcMs / 86400000 - 10957.5; // days since J2000.0 (2000-01-01 12:00 UTC)
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = 18.697374558 + 24.06570982441908 * d; // hours
  const hourAngle = (gmst * 15 + lng) * RAD - ra;
  const phi = lat * RAD;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hourAngle));
  const azimuth = Math.atan2(-Math.sin(hourAngle), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(hourAngle));
  return { altitude, azimuth: (azimuth + 2 * Math.PI) % (2 * Math.PI) };
}

/** UTC milliseconds for an Indian calendar date ("YYYY-MM-DD") and minutes after midnight IST. */
export function istToUtc(dateText, minutes) {
  return Date.parse(`${dateText}T00:00:00Z`) + (minutes - IST_OFFSET_MINUTES) * 60000;
}

/** Sunrise, solar noon and sunset as minutes after midnight IST, found by scanning the day. */
export function sunTimes(dateText, lat, lng) {
  const horizon = -0.833 * RAD; // refraction and the sun's radius
  let sunrise = null, sunset = null, noon = 720, best = -Infinity;
  let previous = sunPosition(istToUtc(dateText, 0), lat, lng).altitude;
  for (let minute = 1; minute <= 1440; minute++) {
    const altitude = sunPosition(istToUtc(dateText, minute), lat, lng).altitude;
    if (previous < horizon && altitude >= horizon && sunrise === null) sunrise = minute;
    if (previous >= horizon && altitude < horizon) sunset = minute;
    if (altitude > best) { best = altitude; noon = minute; }
    previous = altitude;
  }
  return { sunrise, sunset, noon, maxAltitude: best };
}

// ---------------------------------------------------------------------------
// Map projection for a few hundred metres around a pin.
// ---------------------------------------------------------------------------
export function projector(lat0, lng0) {
  const kx = Math.cos(lat0 * RAD) * EARTH_RADIUS * RAD, kn = EARTH_RADIUS * RAD;
  return {
    toLocal: (lat, lng) => [(lng - lng0) * kx, (lat - lat0) * kn],
    toGeo: (x, n) => [lat0 + n / kn, lng0 + x / kx],
  };
}

export function bearingToVector(degrees) { return [Math.sin(degrees * RAD), Math.cos(degrees * RAD)]; }
export function vectorToBearing(x, n) { return (Math.atan2(x, n) / RAD + 360) % 360; }
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
export function compassWord(degrees) { return COMPASS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]; }

// ---------------------------------------------------------------------------
// Path helpers
// ---------------------------------------------------------------------------
export function pathLength(points) {
  let total = 0;
  for (let i = 2; i < points.length; i += 2) total += Math.hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1]);
  return total;
}

/** Closest point on a flat path to (x, n), with the distance along the path and the local tangent. */
export function nearestOnPath(points, x, n) {
  let best = null, along = 0;
  for (let i = 0; i + 3 < points.length; i += 2) {
    const ax = points[i], an = points[i + 1], dx = points[i + 2] - ax, dn = points[i + 3] - an;
    const length = Math.hypot(dx, dn);
    if (length < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (n - an) * dn) / (length * length)));
    const px = ax + dx * t, pn = an + dn * t, distance = Math.hypot(x - px, n - pn);
    if (!best || distance < best.distance) best = { distance, x: px, n: pn, tx: dx / length, tn: dn / length, along: along + length * t, segment: i / 2 };
    along += length;
  }
  return best;
}

/** Point and tangent at a distance along a flat path (clamped to its ends). */
export function pointAlong(points, distance) {
  let remaining = Math.max(0, distance);
  for (let i = 0; i + 3 < points.length; i += 2) {
    const dx = points[i + 2] - points[i], dn = points[i + 3] - points[i + 1], length = Math.hypot(dx, dn);
    if (length < 1e-6) continue;
    if (remaining <= length || i + 5 >= points.length) {
      const t = Math.min(1, remaining / length);
      return { x: points[i] + dx * t, n: points[i + 1] + dn * t, tx: dx / length, tn: dn / length };
    }
    remaining -= length;
  }
  return { x: points[0] ?? 0, n: points[1] ?? 0, tx: 0, tn: 1 };
}

export function reversePath(points) {
  const reversed = [];
  for (let i = points.length - 2; i >= 0; i -= 2) reversed.push(points[i], points[i + 1]);
  return reversed;
}

export function pointInPolygon(points, x, n) {
  let inside = false;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const xi = points[i], ni = points[i + 1], xj = points[j], nj = points[j + 1];
    if ((ni > n) !== (nj > n) && x < (xj - xi) * (n - ni) / (nj - ni) + xi) inside = !inside;
  }
  return inside;
}

function simplify(points, tolerance) {
  const count = points.length / 2;
  if (count <= 2) return points.slice();
  const keep = new Uint8Array(count); keep[0] = keep[count - 1] = 1;
  const stack = [[0, count - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    const ax = points[first * 2], an = points[first * 2 + 1], dx = points[last * 2] - ax, dn = points[last * 2 + 1] - an;
    const length = Math.hypot(dx, dn) || 1e-9;
    let worst = 0, index = -1;
    for (let i = first + 1; i < last; i++) {
      const distance = Math.abs((points[i * 2] - ax) * dn - (points[i * 2 + 1] - an) * dx) / length;
      if (distance > worst) { worst = distance; index = i; }
    }
    if (worst > tolerance && index > 0) { keep[index] = 1; stack.push([first, index], [index, last]); }
  }
  const result = [];
  for (let i = 0; i < count; i++) if (keep[i]) result.push(points[i * 2], points[i * 2 + 1]);
  return result;
}
const round1 = value => Math.round(value * 10) / 10;

// ---------------------------------------------------------------------------
// OpenStreetMap (Overpass API) -> compact context
// ---------------------------------------------------------------------------
const VEHICLE_ROADS = {
  motorway: 14, trunk: 13, primary: 11, secondary: 9.5, tertiary: 8, unclassified: 6.5, residential: 6, living_street: 5, service: 4.5,
  motorway_link: 6.5, trunk_link: 6.5, primary_link: 6, secondary_link: 6, tertiary_link: 5.5,
};
const ROAD_PATTERN = Object.keys(VEHICLE_ROADS).join("|");

export function overpassQuery(lat, lng, radius = 320) {
  const around = `(around:${Math.round(radius)},${lat.toFixed(6)},${lng.toFixed(6)})`;
  return `[out:json][timeout:25];(`
    + `way["highway"~"^(${ROAD_PATTERN})$"]${around};`
    + `way["building"]${around};`
    + `way["railway"~"^(rail|subway|light_rail|monorail)$"]${around};`
    + `way["natural"="water"]${around};way["leisure"~"^(park|garden)$"]${around};way["landuse"~"^(grass|forest|recreation_ground|basin|reservoir)$"]${around};`
    + `);out tags geom;`;
}

function metresTag(value) {
  if (typeof value !== "string") return null;
  const match = /^\s*(\d+(?:\.\d+)?)\s*(m|metres?|meters?|ft|feet|')?\s*$/i.exec(value);
  if (!match) return null;
  const number = Number(match[1]);
  return /^(ft|feet|')$/i.test(match[2] || "") ? number * FT : number;
}
const truthy = value => value === "yes" || value === "true" || value === "1";

/**
 * Reduce an Overpass response to the compact context the tour renders and the server stores.
 * Nothing is added that is not in the response. Heights without a tag are flagged as estimates.
 */
export function simplifyOverpass(response, lat, lng, radius = 320, fetchedAt = new Date().toISOString(), maxBytes = 560000) {
  const { toLocal } = projector(lat, lng);
  const limit = radius + 60;
  const roads = [], buildings = [], rails = [], areas = [];
  for (const element of response?.elements ?? []) {
    if (element?.type !== "way" || !Array.isArray(element.geometry) || element.geometry.length < 2) continue;
    const tags = element.tags ?? {};
    let points = [];
    let nearest = Infinity;
    for (const node of element.geometry) {
      if (!node || !Number.isFinite(node.lat) || !Number.isFinite(node.lon)) continue;
      const [x, n] = toLocal(node.lat, node.lon);
      points.push(x, n); nearest = Math.min(nearest, Math.hypot(x, n));
    }
    if (points.length < 4 || nearest > limit) continue;
    for (let i = 0; i < points.length; i++) points[i] = Math.max(-2900, Math.min(2900, points[i]));

    if (tags.highway && VEHICLE_ROADS[tags.highway] && tags.area !== "yes") {
      if (tags.tunnel && tags.tunnel !== "no") continue; // not visible from the street
      const oneway = truthy(tags.oneway) || tags.oneway === "-1" || tags.highway === "motorway" || tags.junction === "roundabout";
      if (tags.oneway === "-1") points = reversePath(points); // stored in the direction of travel
      const lanes = Number.parseInt(tags.lanes, 10);
      const tagged = metresTag(tags.width);
      let width = tagged ?? (Number.isFinite(lanes) && lanes > 0 ? lanes * 3.3 : VEHICLE_ROADS[tags.highway] * (oneway && !tags.highway.endsWith("_link") ? 0.7 : 1));
      width = Math.max(3, Math.min(40, width));
      const road = { k: tags.highway, w: round1(width), p: simplify(points, 0.35).map(round1) };
      if (typeof tags.name === "string" && tags.name.trim()) road.n = tags.name.trim().slice(0, 120);
      if (oneway) road.o = true;
      if (tags.bridge && tags.bridge !== "no") road.b = true;
      roads.push([nearest, road]);
    } else if (tags.building && tags.building !== "no") {
      if (points.length < 8) continue; // a closed ring needs at least three corners plus the repeat
      const closed = Math.hypot(points[0] - points[points.length - 2], points[1] - points[points.length - 1]) < 0.5;
      if (!closed) continue;
      points = points.slice(0, -2);
      const tagged = metresTag(tags.height), levels = Number.parseFloat(tags["building:levels"]);
      const height = tagged ?? (Number.isFinite(levels) && levels > 0 ? levels * 3.2 : 9.6);
      const ring = simplify(points, 0.25).map(round1);
      if (ring.length < 6) continue;
      buildings.push([nearest, { h: round1(Math.max(2.5, Math.min(400, height))), e: tagged === null && !(Number.isFinite(levels) && levels > 0), p: ring }]);
    } else if (tags.railway) {
      if (tags.tunnel && tags.tunnel !== "no") continue;
      rails.push([nearest, { p: simplify(points, 0.5).map(round1) }]);
    } else if (tags.natural === "water" || tags.landuse === "basin" || tags.landuse === "reservoir" || tags.leisure || tags.landuse) {
      const closed = Math.hypot(points[0] - points[points.length - 2], points[1] - points[points.length - 1]) < 0.5;
      if (!closed || points.length < 8) continue;
      const kind = tags.natural === "water" || tags.landuse === "basin" || tags.landuse === "reservoir" ? "water" : "green";
      areas.push([nearest, { k: kind, p: simplify(points.slice(0, -2), 0.6).map(round1) }]);
    }
  }
  const byDistance = list => list.sort((a, b) => a[0] - b[0]).map(item => item[1]);
  const context = {
    v: 1, origin: { lat, lng }, radius: Math.round(radius), fetchedAt, source: "openstreetmap",
    roads: byDistance(roads).slice(0, 700), buildings: byDistance(buildings).slice(0, 1600), rails: byDistance(rails).slice(0, 120),
    areas: byDistance(areas).slice(0, 200),
  };
  // Stay within the server's storage limit by dropping the farthest buildings first.
  while (JSON.stringify(context).length > maxBytes && context.buildings.length > 50) context.buildings.length = Math.floor(context.buildings.length * 0.85);
  return context;
}

// ---------------------------------------------------------------------------
// Hoarding placement.
//
// The inventory supplies a map pin and a size, but no facing direction and no
// mounting height. When the administrator has entered a heading we use it.
// Otherwise the direction is ESTIMATED from the nearest road and the result
// says so, so the interface can label it.
// ---------------------------------------------------------------------------
const PLACEMENT_ROADS = new Set(["motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "motorway_link", "trunk_link", "primary_link", "secondary_link", "tertiary_link"]);

/** A straight stand-in road, used only when no map context could be loaded. Always labelled as schematic. */
export function schematicContext(lat, lng) {
  return {
    v: 1, origin: { lat, lng }, radius: 300, fetchedAt: null, source: "schematic", schematic: true,
    roads: [{ k: "primary", w: 14, p: [0, -320, 0, 120] }], buildings: [], rails: [], areas: [],
  };
}

function extendAlong(roads, path, direction, like, exclude, wanted) {
  // Follow a path outwards (away from the hoarding) through the straightest connected way.
  // `direction` seeds the heading when the path is a single point.
  const used = new Set(exclude);
  let current = path.slice();
  let total = pathLength(current);
  for (let guard = 0; total < wanted && guard < 40; guard++) {
    const ex = current[current.length - 2], en = current[current.length - 1];
    const dx = current.length >= 4 ? ex - current[current.length - 4] : direction[0];
    const dn = current.length >= 4 ? en - current[current.length - 3] : direction[1];
    const dl = Math.hypot(dx, dn) || 1;
    let best = null;
    for (const road of roads) {
      if (used.has(road) || !PLACEMENT_ROADS.has(road.k)) continue;
      for (const atStart of [true, false]) {
        const i = atStart ? 0 : road.p.length - 2;
        if (Math.hypot(road.p[i] - ex, road.p[i + 1] - en) > 2.5) continue;
        const candidate = atStart ? road.p : reversePath(road.p);
        const cx = candidate[2] - candidate[0], cn = candidate[3] - candidate[1], cl = Math.hypot(cx, cn) || 1;
        const straightness = (dx * cx + dn * cn) / (dl * cl);
        const score = straightness + (road.n && road.n === like.n ? 0.25 : 0) + (road.k === like.k ? 0.1 : 0);
        if (straightness > 0.5 && (!best || score > best.score)) best = { score, road, candidate };
      }
    }
    if (!best) break;
    used.add(best.road);
    current = current.concat(best.candidate.slice(2));
    total = pathLength(current);
  }
  return current;
}

/** Continue a path in a straight line when the mapped road stops short. */
function straighten(path, direction, minimum) {
  const length = pathLength(path);
  if (length >= minimum) return { path, extended: false };
  const ex = path[path.length - 2], en = path[path.length - 1];
  const dx = path.length >= 4 ? ex - path[path.length - 4] : direction[0], dn = path.length >= 4 ? en - path[path.length - 3] : direction[1];
  const dl = Math.hypot(dx, dn) || 1, extra = minimum - length;
  return { path: path.concat([ex + dx / dl * extra, en + dn / dl * extra]), extended: true };
}

export function estimatePlacement(context, site) {
  const notes = [];
  const widthM = (site.width ?? 20) * FT;
  const candidates = (context.roads ?? []).filter(road => PLACEMENT_ROADS.has(road.k));
  const pool = candidates.length ? candidates : context.roads ?? [];
  let road = null, hit = null;
  for (const candidate of pool) {
    const nearest = nearestOnPath(candidate.p, 0, 0);
    // Prefer a through road over a marginally closer lane.
    if (nearest && (!hit || nearest.distance + (candidate.k === "service" ? 12 : 0) < hit.distance + (road.k === "service" ? 12 : 0))) { hit = nearest; road = candidate; }
  }
  const hasHeading = typeof site.headingDeg === "number" && Number.isFinite(site.headingDeg);
  if (!road || !hit || hit.distance > 150) {
    // No usable road: stand at the pin and face the supplied heading, or south towards the stand-in road.
    const bearing = hasHeading ? site.headingDeg : 180;
    const [fx, fn] = bearingToVector(bearing);
    const approach = [fx * 320, fn * 320, 0, 0, -fx * 80, -fn * 80];
    return { x: 0, n: 0, bearing, headingSource: hasHeading ? "admin" : "none", positionSource: "pin", approach, approachRoad: null, besideAlong: 320, laneOffset: 0, roadWidth: 12, onBuilding: null,
      notes: [hasHeading ? "Direction set by AD Media." : "No road data near this pin, so the direction is a placeholder."] };
  }

  // Which way does traffic approach? With a supplied heading the face looks at the approach.
  let sign; // +1: approach comes from the end of the way, -1: from its start
  if (hasHeading) {
    const [fx, fn] = bearingToVector(site.headingDeg);
    sign = fx * hit.tx + fn * hit.tn >= 0 ? 1 : -1;
  } else if (road.o) {
    sign = -1; // one-way ways are stored in the direction of travel, so vehicles arrive from the start
    notes.push("One-way road: the face is turned towards oncoming traffic.");
  } else {
    const total = pathLength(road.p);
    sign = total - hit.along >= hit.along ? 1 : -1;
    notes.push("Two-way road: the face is turned towards the longer approach.");
  }
  const bearing = hasHeading ? site.headingDeg : vectorToBearing(sign * hit.tx, sign * hit.tn);

  // Position: trust a pin that is clear of the carriageway; move a pin on the carriageway to the roadside.
  let x = 0, n = 0, positionSource = "pin";
  const half = road.w / 2;
  if (hit.distance < half + 1.5) {
    // Left of approaching traffic (India drives on the left) unless the pin itself leans to one side.
    const travelX = -sign * hit.tx, travelN = -sign * hit.tn; // direction vehicles move as they approach
    let leftX = -travelN, leftN = travelX;
    const lean = (0 - hit.x) * leftX + (0 - hit.n) * leftN;
    if (lean < -1) { leftX = -leftX; leftN = -leftN; }
    const setback = half + 3 + Math.min(4, widthM * 0.15);
    x = hit.x + leftX * setback; n = hit.n + leftN * setback; positionSource = "roadside";
    notes.push("The pin sits on the carriageway, so the structure is shown at the roadside.");
  }
  let onBuilding = null;
  for (const building of context.buildings ?? []) if (pointInPolygon(building.p, x, n)) { onBuilding = building; break; }
  if (onBuilding) notes.push("The pin falls on a mapped building, so the display is shown above its roofline.");

  // Approach path: from far away to the point beside the hoarding, then a little beyond it.
  const beside = nearestOnPath(road.p, x, n) ?? hit;
  const split = (points, along) => {
    const before = [], after = [];
    let travelled = 0;
    for (let i = 0; i + 3 < points.length; i += 2) {
      const length = Math.hypot(points[i + 2] - points[i], points[i + 3] - points[i + 1]);
      if (travelled + length <= along) before.push(points[i], points[i + 1]);
      else if (travelled >= along) after.push(points[i + 2], points[i + 3]);
      else { before.push(points[i], points[i + 1]); after.push(points[i + 2], points[i + 3]); }
      travelled += length;
    }
    return { before: before.concat([beside.x, beside.n]), after: [beside.x, beside.n].concat(after) };
  };
  const parts = split(road.p, beside.along);
  // "towards" runs from the hoarding out to where vehicles come from; "beyond" continues past it.
  const outDirection = [sign * hit.tx, sign * hit.tn];
  const towards = sign > 0 ? parts.after : reversePath(parts.before);
  const beyond = sign > 0 ? reversePath(parts.before) : parts.after;
  const outward = straighten(extendAlong(context.roads, towards, outDirection, road, [road], 420), outDirection, 120);
  const onward = straighten(extendAlong(context.roads, beyond, [-outDirection[0], -outDirection[1]], road, [road], 90), [-outDirection[0], -outDirection[1]], 45);
  if (outward.extended) notes.push("The mapped road ends near the site, so the approach is continued in a straight line.");
  const approach = reversePath(outward.path).concat(onward.path.slice(2));
  return {
    x, n, bearing, headingSource: hasHeading ? "admin" : "estimated", positionSource, approach,
    approachRoad: road, besideAlong: pathLength(outward.path), laneOffset: road.o ? 0 : Math.min(road.w / 4, 3.5), roadWidth: road.w, onBuilding, notes,
  };
}

/** Assumed ground clearance in metres when the inventory supplies none. Always labelled as assumed. */
export function assumedClearance(site) {
  const width = (site.width ?? 20) * FT, height = (site.height ?? 10) * FT;
  if (site.format === "digital" && width <= 6) return 3.5;
  return height >= 9 ? 4 : 5;
}

// ---------------------------------------------------------------------------
// Creative fitting and viewing estimates
// ---------------------------------------------------------------------------
/** UV repeat/offset that makes media cover a face without distortion (centre crop). */
export function coverUv(mediaAspect, faceAspect) {
  if (!(mediaAspect > 0) || !(faceAspect > 0)) return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0, cropped: 0 };
  if (mediaAspect > faceAspect) { const r = faceAspect / mediaAspect; return { repeatX: r, repeatY: 1, offsetX: (1 - r) / 2, offsetY: 0, cropped: 1 - r }; }
  const r = mediaAspect / faceAspect;
  return { repeatX: 1, repeatY: r, offsetX: 0, offsetY: (1 - r) / 2, cropped: 1 - r };
}
/** Fraction of the face the media occupies when it is shown whole (letterboxed). */
export function containScale(mediaAspect, faceAspect) {
  if (!(mediaAspect > 0) || !(faceAspect > 0)) return { x: 1, y: 1 };
  return mediaAspect > faceAspect ? { x: 1, y: faceAspect / mediaAspect } : { x: mediaAspect / faceAspect, y: 1 };
}

/**
 * Letter-height rule of thumb used by sign makers: about 1 inch of letter height per 10 ft for
 * comfortable reading and per 30 ft at the limit. These are planning estimates, never measurements.
 */
export function legibility(letterHeightM) {
  return { comfortableM: letterHeightM * 120, maximumM: letterHeightM * 360 };
}
export function letterHeightFor(distanceM) {
  return { comfortableM: distanceM / 120, minimumM: distanceM / 360 };
}

/** Longest unbroken run of true values, as inclusive indexes; null when nothing is visible. */
export function longestRun(flags) {
  let best = null, start = -1;
  for (let i = 0; i <= flags.length; i++) {
    if (i < flags.length && flags[i]) { if (start < 0) start = i; continue; }
    if (start >= 0 && (!best || i - start > best.end - best.start + 1)) best = { start, end: i - 1 };
    start = -1;
  }
  return best;
}

export function formatClock(minutes) {
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440, hours = Math.floor(total / 60), mins = total % 60;
  return `${((hours + 11) % 12) + 1}:${String(mins).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
}
