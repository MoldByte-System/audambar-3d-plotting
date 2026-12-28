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
  phone: "+919850335848",
  phoneDisplay: "+91 98503 35848",
  whatsapp: "919850335848",
};

// Real-world WGS84 GPS coordinates projected onto Three.js ENU meters (exact match to Google Maps / OSM).
const pinXZ = (lat, lng) => latLngToXZ(lat, lng);

export const LANDMARK_COORDS = {
  vtpMonarque: pinXZ(18.574815, 73.732151),
  vtpBelAir: pinXZ(18.570821, 73.738656),
  timeSquareBridge: { x: 470, z: 35 }, // exact center of Maan - Mhalunge Connector Bridge
  symbiosisSiib: pinXZ(18.581330, 73.733900),
  blueRidge: pinXZ(18.583144, 73.737015),
  blissSchool: pinXZ(18.582520, 73.737652),
  radissonBlu: pinXZ(18.583856, 73.739828),
  policeStation: pinXZ(18.586074, 73.735704),
  rubyHall: pinXZ(18.592524, 73.734145),
  shivajiChowk: pinXZ(18.592393, 73.737349),
  wiproCircle: pinXZ(18.596239, 73.720236),
  dmartHinjawadi: pinXZ(18.591049, 73.744377),
  orchidHotel: pinXZ(18.570693, 73.763780),
};

// Exact real-world landmark pins (distances for Blue Ridge 2.8 km & Bliss 3.0 km kept per owner).
export const REGIONAL_PINS = [
  {
    id: "vtp_monarque",
    type: "vtp",
    priority: 99,
    title: "VTP Monarque",
    subtitle: "850 m (3 min) via Thakar Chowk Maan Rd",
    x: LANDMARK_COORDS.vtpMonarque.x - 108,
    z: LANDMARK_COORDS.vtpMonarque.z,
    y: 96,
    minDist: 160,
    maxDist: 5600,
  },
  {
    id: "vtp_belair",
    type: "landmark",
    priority: 72,
    text: "VTP BelAir (Across River)",
    x: LANDMARK_COORDS.vtpBelAir.x,
    z: LANDMARK_COORDS.vtpBelAir.z,
    y: 52,
    minDist: 420,
    maxDist: 4200,
  },
  {
    id: "time_square_bridge",
    type: "road",
    priority: 87,
    text: "Time Square Bridge · Mula River",
    x: LANDMARK_COORDS.timeSquareBridge.x,
    z: LANDMARK_COORDS.timeSquareBridge.z,
    y: 16,
    minDist: 120,
    maxDist: 3800,
  },
  {
    id: "symbiosis",
    type: "landmark",
    priority: 81,
    text: "Symbiosis SIIB · NE (Near Phase 1)",
    x: LANDMARK_COORDS.symbiosisSiib.x,
    z: LANDMARK_COORDS.symbiosisSiib.z,
    y: 34,
    minDist: 650,
    maxDist: 5600,
  },
  {
    id: "bliss_school",
    type: "landmark",
    priority: 85,
    text: "Bliss Intl. School · 3.0 km",
    x: LANDMARK_COORDS.blissSchool.x + 190,
    z: LANDMARK_COORDS.blissSchool.z + 180,
    y: 44,
    minDist: 750,
    maxDist: 5600,
  },
  {
    id: "blue_ridge",
    type: "landmark",
    priority: 86,
    text: "Blue Ridge Township · 2.8 km",
    x: LANDMARK_COORDS.blueRidge.x,
    z: LANDMARK_COORDS.blueRidge.z - 60,
    y: 82,
    minDist: 750,
    maxDist: 5800,
  },
  {
    id: "police_station",
    type: "landmark",
    priority: 74,
    text: "Hinjawadi Police Station · 3.5 km",
    x: LANDMARK_COORDS.policeStation.x,
    z: LANDMARK_COORDS.policeStation.z,
    y: 36,
    minDist: 1050,
    maxDist: 5600,
  },
  {
    id: "ruby_hall",
    type: "landmark",
    priority: 79,
    text: "Ruby Hall Clinic · 3.8 km",
    x: LANDMARK_COORDS.rubyHall.x,
    z: LANDMARK_COORDS.rubyHall.z,
    y: 42,
    minDist: 1200,
    maxDist: 5800,
  },
  {
    id: "shivaji_chowk",
    type: "landmark",
    priority: 78,
    text: "Shivaji Chowk · 4.0 km",
    x: LANDMARK_COORDS.shivajiChowk.x,
    z: LANDMARK_COORDS.shivajiChowk.z,
    y: 48,
    minDist: 1300,
    maxDist: 5800,
  },
  {
    id: "wipro_circle",
    type: "landmark",
    priority: 82,
    text: "Wipro Circle (Ph 2) · 3.7 km",
    x: LANDMARK_COORDS.wiproCircle.x,
    z: LANDMARK_COORDS.wiproCircle.z,
    y: 52,
    minDist: 1300,
    maxDist: 5800,
  },
  {
    id: "dmart",
    type: "landmark",
    priority: 70,
    text: "DMart Hinjawadi",
    x: LANDMARK_COORDS.dmartHinjawadi.x,
    z: LANDMARK_COORDS.dmartHinjawadi.z,
    y: 36,
    minDist: 1500,
    maxDist: 5800,
  },
  {
    id: "orchid_hotel",
    type: "landmark",
    priority: 76,
    text: "The Orchid Hotel · 5.0 km",
    x: LANDMARK_COORDS.orchidHotel.x,
    z: LANDMARK_COORDS.orchidHotel.z,
    y: 48,
    minDist: 1650,
    maxDist: 6200,
  },
];
