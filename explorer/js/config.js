// Exact GPS coordinates, ENU projection helpers, and shared visual constants.
// Origin (0,0,0) = exact center of Audambar Survey No. 77 corridor.

export const ORIGIN = {
  lat: 18.56918765,
  lng: 73.728920925,
};

const M_PER_DEG_LAT = 110687.0;
const M_PER_DEG_LNG = 111319.49 * Math.cos((ORIGIN.lat * Math.PI) / 180);

// Convert WGS84 lat/lng to Three.js world (X = East, Z = South / -Z = North)
export function latLngToXZ(lat, lng) {
  return {
    x: (lng - ORIGIN.lng) * M_PER_DEG_LNG,
    z: -(lat - ORIGIN.lat) * M_PER_DEG_LAT,
  };
}

export function xzToLatLng(x, z) {
  return {
    lat: ORIGIN.lat - z / M_PER_DEG_LAT,
    lng: ORIGIN.lng + x / M_PER_DEG_LNG,
  };
}

export const GPS_CORNERS = {
  c1: { lat: 18.5710329, lng: 73.7281507, label: "Corner 1 (NW)" },
  c2: { lat: 18.5710844, lng: 73.7284565, label: "Corner 2 (NE)" },
  c3: { lat: 18.5672868, lng: 73.7294177, label: "Corner 3 (SW)" },
  c4: { lat: 18.5673465, lng: 73.7296588, label: "Corner 4 (SE)" },
  temple: { lat: 18.5672683, lng: 73.7296725, label: "Shri Datta Mandir" },
};

export const CORNERS_XZ = {
  c1: latLngToXZ(GPS_CORNERS.c1.lat, GPS_CORNERS.c1.lng),
  c2: latLngToXZ(GPS_CORNERS.c2.lat, GPS_CORNERS.c2.lng),
  c3: latLngToXZ(GPS_CORNERS.c3.lat, GPS_CORNERS.c3.lng),
  c4: latLngToXZ(GPS_CORNERS.c4.lat, GPS_CORNERS.c4.lng),
  temple: latLngToXZ(GPS_CORNERS.temple.lat, GPS_CORNERS.temple.lng),
};

// Corridor centerline (Gate -> River)
export const GATE_CENTER = {
  x: (CORNERS_XZ.c1.x + CORNERS_XZ.c2.x) * 0.5,
  z: (CORNERS_XZ.c1.z + CORNERS_XZ.c2.z) * 0.5,
};

export const RIVER_CENTER = {
  x: (CORNERS_XZ.c3.x + CORNERS_XZ.c4.x) * 0.5,
  z: (CORNERS_XZ.c3.z + CORNERS_XZ.c4.z) * 0.5,
};

const dxSpine = RIVER_CENTER.x - GATE_CENTER.x;
const dzSpine = RIVER_CENTER.z - GATE_CENTER.z;
export const SPINE_LENGTH = Math.hypot(dxSpine, dzSpine); // ~434.2 m

// Unit vector along road (Gate -> River)
export const U_ALONG = { x: dxSpine / SPINE_LENGTH, z: dzSpine / SPINE_LENGTH };
// Unit vector pointing East across the road (right side when facing river)
// Since U_ALONG is (~+0.30, +0.95), perpendicular pointing East-ish is (+dz, -dx)
export const U_EAST = { x: U_ALONG.z, z: -U_ALONG.x };
// Rotation around Y to align local +Z with U_ALONG and +X with U_EAST
export const CORRIDOR_YAW = Math.atan2(U_ALONG.x, U_ALONG.z);

// Convert corridor-local (s = meters from gate toward river, t = meters East from centerline)
export function corridorToXZ(s, t) {
  return {
    x: GATE_CENTER.x + U_ALONG.x * s + U_EAST.x * t,
    z: GATE_CENTER.z + U_ALONG.z * s + U_EAST.z * t,
  };
}

// Survey dimensions (meters)
export const DIMENSIONS = {
  internalRoadWidth: 6.1, // 20 ft concrete road
  drainWidth: 0.65,
  joggingPathWidth: 1.25,
  plotOffsetFromCenter: 5.0, // center -> drain -> jogging verge -> plot front
  plotDepth: 16.5, // ~17m depth gives realistic survey proportion
  mainRoadWidth: 18.0, // 18 m black road (Thakar Nagar Rd)
  arterialRoadWidth: 24.0, // Mhalunge-Maan Rd
  riverWidth: 74.0, // Mula River corridor
};

export const STATUS_COLORS = {
  available: {
    fill: 0x10b981,
    emissive: 0x059669,
    border: 0x34d399,
    hex: "#10b981",
    label: "Available",
  },
  sold: {
    fill: 0xdc2626,
    emissive: 0x991b1b,
    border: 0xff4d5e,
    hex: "#ef4444",
    label: "Sold",
  },
  on_hold: {
    fill: 0xd97706,
    emissive: 0x92400e,
    border: 0xfbbf24,
    hex: "#f59e0b",
    label: "On Hold",
  },
};

export const CONTACT = {
  phone: "+917219331137",
  phoneDisplay: "+91 72193 31137",
  whatsapp: "917219331137",
};

// High-level regional landmark pins (world coords approximate direction/distance
// matching Hinjawadi-Maan-Mhalunge real geography around Audambar).
export const REGIONAL_PINS = [
  {
    id: "vtp_monarque",
    type: "vtp",
    priority: 98,
    title: "VTP Monarque",
    subtitle: "Luxury High-Rise Township · ~450 m NE",
    x: 245,
    z: -330,
    y: 96,
    minDist: 160,
    maxDist: 4500,
  },
  {
    id: "krushnaseema",
    type: "landmark",
    text: "KrushnaSeema Villa",
    x: 195,
    z: 95,
    y: 16,
    minDist: 180,
    maxDist: 1800,
  },
  {
    id: "time_square_bridge",
    type: "road",
    text: "Time Square Bridge · Mula River Crossing",
    x: 330,
    z: 255,
    y: 14,
    minDist: 120,
    maxDist: 2800,
  },
  {
    id: "symbiosis",
    type: "landmark",
    text: "Symbiosis SIIB · ~1.0 km W",
    x: -760,
    z: -240,
    y: 28,
    minDist: 550,
    maxDist: 4600,
  },
  {
    id: "ruby_hall",
    type: "landmark",
    text: "Ruby Hall Clinic · ~1.5 km NW",
    x: -690,
    z: -900,
    y: 34,
    minDist: 750,
    maxDist: 4600,
  },
  {
    id: "metro_phase3",
    type: "landmark",
    text: "Pune Metro Phase 3 · ~1.5–3.2 km N",
    x: -140,
    z: -1150,
    y: 36,
    minDist: 850,
    maxDist: 4600,
  },
  {
    id: "dmart",
    type: "landmark",
    text: "DMart Hinjawadi · ~2.4 km NW",
    x: -980,
    z: -1180,
    y: 36,
    minDist: 1100,
    maxDist: 4600,
  },
  {
    id: "blue_ridge",
    type: "landmark",
    text: "Blue Ridge Township · 2.8 km N",
    x: 320,
    z: -1350,
    y: 44,
    minDist: 1000,
    maxDist: 4800,
  },
  {
    id: "bliss_school",
    type: "landmark",
    text: "Bliss Intl. School · 3.0 km W",
    x: -1380,
    z: -180,
    y: 42,
    minDist: 1100,
    maxDist: 4800,
  },
  {
    id: "wipro_circle",
    type: "landmark",
    text: "Wipro Circle (IT Park Ph 2) · 3.7 km NW",
    x: -1420,
    z: -1320,
    y: 52,
    minDist: 1200,
    maxDist: 5000,
  },
  {
    id: "shivaji_chowk",
    type: "landmark",
    text: "Shivaji Chowk (Hinjawadi) · 4.0 km N",
    x: -420,
    z: -1620,
    y: 52,
    minDist: 1200,
    maxDist: 5000,
  },
  {
    id: "expressway",
    type: "landmark",
    text: "Mumbai–Pune Expressway · ~4.1 km NE",
    x: 1120,
    z: -1240,
    y: 48,
    minDist: 1250,
    maxDist: 5000,
  },
  {
    id: "lifepoint",
    type: "landmark",
    text: "Lifepoint Hospital · ~4.7 km NE",
    x: 1380,
    z: -980,
    y: 46,
    minDist: 1400,
    maxDist: 5000,
  },
  {
    id: "orchid_hotel",
    type: "landmark",
    text: "The Orchid Hotel · 5.0 km E",
    x: 1580,
    z: -280,
    y: 48,
    minDist: 1300,
    maxDist: 5000,
  },
  {
    id: "balewadi_hs",
    type: "landmark",
    text: "Balewadi High Street · ~7.0 km E",
    x: 1750,
    z: 260,
    y: 48,
    minDist: 1600,
    maxDist: 5000,
  },
];
