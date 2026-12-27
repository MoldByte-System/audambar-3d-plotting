"""Exact Survey No. 77 (Mauje Maan, Taluka Mulshi, Pune) data extracted from official survey map."""

from typing import TypedDict


class RawPlot(TypedDict):
    plot_no: int
    gross_sqm: float
    road_sqm: float
    net_sqm: float
    status: str  # "sold" | "available" | "on_hold"
    rate_per_sqft: int
    notes: str | None


SQM_TO_SQFT = 10.7639
SQM_TO_GUNTHA = 1.0 / 101.1714

PROJECT_META = {
    "name": "AUDAMBAR",
    "tagline": "Beyond Land. A Legacy.",
    "survey_no": "77",
    "village": "Mauje Maan",
    "taluka": "Mulshi",
    "district": "Pune",
    "state": "Maharashtra",
    "plus_code": "HPCH+98W Man, Maharashtra",
    "google_maps_url": "https://www.google.com/maps/search/?api=1&query=HPCH%2B98W+Man,+Maharashtra",
    "google_maps_pin_url": "https://www.google.com/maps?q=18.571058,73.728303",
    "total_plots": 84,
    "internal_road_width_ft": 20.0,
    "internal_road_width_m": 6.10,
    "main_road_width_m": 18.0,
    "main_road_width_ft": 59.1,
    "survey_total_gross_sqm": 14408.27,
    "survey_total_road_sqm": 3075.73,
    "survey_total_net_sqm": 17484.0,
    "survey_18m_road_sqm": 150.0,
    "survey_grand_total_sqm": 17634.0,
    "price_band_sqft": "₹3,300 – ₹4,500",
    "brochure_price_band": "₹3,500 – ₹4,500",
    "coordinates": {
        "corner_1_nw": {"lat": 18.5710329, "lng": 73.7281507, "label": "Corner 1 (NW / Gate)"},
        "corner_2_ne": {"lat": 18.5710844, "lng": 73.7284565, "label": "Corner 2 (NE / Gate)"},
        "corner_3_sw": {"lat": 18.5672868, "lng": 73.7294177, "label": "Corner 3 (SW / River)"},
        "corner_4_se": {"lat": 18.5673465, "lng": 73.7296588, "label": "Corner 4 (SE / River)"},
        "temple": {
            "lat": 18.5672683,
            "lng": 73.7296725,
            "label": "Shri Datta Mandir",
        },
        "center": {"lat": 18.56918765, "lng": 73.728920925},
        "gate_center": {"lat": 18.57105865, "lng": 73.7283036},
    },
    "pmrda_certificate": {
        "doc_id": "ZC-PU-03A-62B",
        "date": "2026-12-07",
        "zone_note": "Survey No. 77 corridor between 18m Thakar Nagar Rd and Mula River",
    },
    "highlights": [
        "Prime location near VTP Monarque luxury township",
        "Direct entry via 18m Thakar Nagar Rd connecting to Mhalunge–Maan Rd",
        "Closest serene plotted pocket to Hinjawadi IT Park Phase 1, 2 & 3",
        "Away from city pollution with open green hills & Mula River frontage",
        "Rapidly developing Maan–Mhalunge growth corridor",
        "Private Survey No. 77 with individual plot demarcations & internal 20 ft concrete road",
    ],
    "amenities": [
        {
            "name": "Grand Entrance Gate",
            "detail": "Audambar branded stone & warm-lit monolith arch",
        },
        {
            "name": "Shri Datta Mandir",
            "detail": "Riverside traditional sandstone temple at SE corner",
        },
        {
            "name": "20 ft Concrete Road",
            "detail": "6.1m RCC spine connecting directly to 18m black road",
        },
        {
            "name": "Solar Street Lights",
            "detail": "Warm LED poles along the full ~434m stretch",
        },
        {
            "name": "Drinking Water Supply",
            "detail": "Well-fed overhead distribution & plot connection pillars",
        },
        {
            "name": "Water Supply Well",
            "detail": "On-site masonry well near the river/temple end (Plots 41–42)",
        },
        {
            "name": "Drainage System",
            "detail": "Covered stormwater RCC drain grates along road edge",
        },
        {
            "name": "Jogging & Walking Path",
            "detail": "Shaded landscaped verge path along internal avenue",
        },
        {
            "name": "Underground Electricity",
            "detail": "Concealed power cabling with dedicated transformer box",
        },
        {
            "name": "CCTV Security",
            "detail": "Monitoring poles at entrance gate, midpoint & temple corner",
        },
        {
            "name": "Tree Plantation",
            "detail": "Avenue trees & green riverfront edge buffer",
        },
    ],
    "landmarks": [
        {
            "name": "VTP Monarque",
            "category": "township",
            "distance_km": 0.45,
            "label": "Adjacent Township (~450 m NE)",
            "details": (
                "Major luxury high-rise township on Mhalunge–Maan Road "
                "(2 & 3 BHK towers, ~400 m NE)"
            ),
            "source": "satellite_map",
            "bearing_hint": "NE",
        },
        {
            "name": "Time Square Bridge (Mula River)",
            "category": "connectivity",
            "distance_km": 0.5,
            "label": "~0.5 km SE",
            "details": "River crossing connecting Mhalunge–Maan Road across Mula River",
            "source": "satellite_map",
            "bearing_hint": "SE",
        },
        {
            "name": "Symbiosis SIIB (Hinjawadi)",
            "category": "education",
            "distance_km": 1.0,
            "label": "~1.0 km",
            "details": "Premier management & institutional campus near Phase 1",
            "source": "approximate",
            "bearing_hint": "W",
        },
        {
            "name": "Ruby Hall Clinic, Hinjawadi",
            "category": "healthcare",
            "distance_km": 1.5,
            "label": "~1.5 km",
            "details": "Multi-specialty hospital serving Hinjawadi Phase 1 & Maan",
            "source": "approximate",
            "bearing_hint": "NW",
        },
        {
            "name": "Pune Metro Phase 3 (Nearest Station)",
            "category": "transit",
            "distance_km": 2.2,
            "label": "~1.5 – 3.2 km",
            "details": "Upcoming Hinjawadi–Shivajinagar Metro Line 3 corridor",
            "source": "approximate",
            "bearing_hint": "N",
        },
        {
            "name": "DMart Hinjawadi",
            "category": "shopping",
            "distance_km": 2.4,
            "label": "~2.4 km",
            "details": "Daily essentials & supermarket access",
            "source": "approximate",
            "bearing_hint": "NW",
        },
        {
            "name": "Blue Ridge Township",
            "category": "landmark",
            "distance_km": 2.8,
            "label": "2.8 km",
            "details": "IT hub, public school, golf & riverfront township",
            "source": "owner_provided",
            "bearing_hint": "N",
        },
        {
            "name": "Bliss International School",
            "category": "education",
            "distance_km": 3.0,
            "label": "3.0 km",
            "details": "International CBSE/ICSE school nearby",
            "source": "owner_provided",
            "bearing_hint": "W",
        },
        {
            "name": "Wipro Circle (IT Park Phase 2)",
            "category": "it_park",
            "distance_km": 3.7,
            "label": "3.7 km",
            "details": "Central gateway to Hinjawadi IT Park Phase 1, 2 & 3",
            "source": "owner_provided",
            "bearing_hint": "NW",
        },
        {
            "name": "Shivaji Chowk (Hinjawadi)",
            "category": "connectivity",
            "distance_km": 4.0,
            "label": "4.0 km",
            "details": "Major Hinjawadi Phase 1 arterial junction",
            "source": "owner_provided",
            "bearing_hint": "N",
        },
        {
            "name": "Mumbai–Pune Expressway (NH 48)",
            "category": "connectivity",
            "distance_km": 4.1,
            "label": "~3.8 – 4.3 km",
            "details": "Direct highway access toward Mumbai & Pune city bypass",
            "source": "approximate",
            "bearing_hint": "NE",
        },
        {
            "name": "Lifepoint Multispecialty Hospital",
            "category": "healthcare",
            "distance_km": 4.7,
            "label": "~4.7 km",
            "details": "24×7 tertiary care hospital in Wakad",
            "source": "approximate",
            "bearing_hint": "NE",
        },
        {
            "name": "The Orchid Hotel (Balewadi)",
            "category": "hospitality",
            "distance_km": 5.0,
            "label": "5.0 km",
            "details": "Five-star hotel near Balewadi Sports Complex",
            "source": "owner_provided",
            "bearing_hint": "E",
        },
        {
            "name": "Balewadi High Street",
            "category": "lifestyle",
            "distance_km": 7.0,
            "label": "~7.0 km",
            "details": "Dining, offices & entertainment boulevard",
            "source": "approximate",
            "bearing_hint": "E",
        },
    ],
    "roads": [
        {"name": "Thakar Nagar Road", "width_label": "18.0 m (59 ft) Black Road", "type": "main"},
        {"name": "Mhalunge–Maan Road", "width_label": "24 m Arterial Road", "type": "arterial"},
        {
            "name": "Audambar Internal Road",
            "width_label": "20 ft (6.1 m) Concrete Road · ~434 m",
            "type": "internal",
        },
    ],
    "river": {
        "name": "Mula River",
        "width_label": "~75 m Wide River Corridor",
        "note": "Scenic south boundary flowing toward Time Square Bridge",
    },
}

# Yellow-highlighted plots on the printed survey map are seeded as SOLD.
SOLD_PLOT_NUMBERS: set[int] = (
    set(range(1, 31))
    | {36}
    | set(range(65, 85))
    | set(range(58, 64))
    | set(range(46, 53))
)

CIRCLED_NOTES: dict[int, str] = {
    37: "Light hatch mark noted on printed survey sheet",
    38: "Circled / arrow mark noted on printed survey sheet",
    64: "Bold circle noted on printed survey sheet",
}


def _default_rate_for_plot(plot_no: int) -> int:
    """Map handwritten rate bands along the strip (₹4,500 gate → ₹3,300 river)."""
    row_index = (plot_no - 1) if plot_no <= 42 else (84 - plot_no)
    if row_index <= 5:
        return 4500
    if row_index <= 16:
        return 4000
    if row_index <= 24:
        return 3800
    if row_index <= 32:
        return 3500
    return 3300


# Exact (plot_no, gross_sqm, road_sqm, net_sqm) transcribed from Survey No. 77 table.
_RAW_TABLE: list[tuple[int, float, float, float]] = [
    (1, 425.57, 94.43, 520.0),
    (2, 165.19, 34.81, 200.0),
    (3, 165.25, 34.75, 200.0),
    (4, 165.46, 34.54, 200.0),
    (5, 165.49, 34.51, 200.0),
    (6, 165.66, 34.34, 200.0),
    (7, 165.53, 34.47, 200.0),
    (8, 165.48, 34.52, 200.0),
    (9, 166.18, 33.82, 200.0),
    (10, 166.10, 33.90, 200.0),
    (11, 165.25, 34.75, 200.0),
    (12, 165.12, 34.88, 200.0),
    (13, 165.26, 34.74, 200.0),
    (14, 165.63, 34.37, 200.0),
    (15, 165.71, 34.29, 200.0),
    (16, 165.84, 34.16, 200.0),
    (17, 164.86, 35.14, 200.0),
    (18, 163.96, 36.04, 200.0),
    (19, 165.96, 34.04, 200.0),
    (20, 165.49, 34.51, 200.0),
    (21, 164.15, 35.85, 200.0),
    (22, 164.45, 35.55, 200.0),
    (23, 164.83, 35.17, 200.0),
    (24, 164.90, 35.10, 200.0),
    (25, 164.87, 35.13, 200.0),
    (26, 165.06, 34.94, 200.0),
    (27, 164.30, 35.70, 200.0),
    (28, 164.59, 35.41, 200.0),
    (29, 163.44, 36.56, 200.0),
    (30, 162.88, 37.12, 200.0),
    (31, 163.19, 36.81, 200.0),
    (32, 163.24, 36.76, 200.0),
    (33, 163.30, 36.70, 200.0),
    (34, 163.62, 36.38, 200.0),
    (35, 164.34, 35.66, 200.0),
    (36, 164.12, 35.88, 200.0),
    (37, 164.09, 35.91, 200.0),
    (38, 164.78, 35.22, 200.0),
    (39, 165.00, 35.00, 200.0),
    (40, 165.19, 34.81, 200.0),
    (41, 165.03, 34.97, 200.0),
    (42, 165.27, 34.73, 200.0),
    (43, 165.29, 34.71, 200.0),
    (44, 165.20, 34.80, 200.0),
    (45, 164.41, 35.59, 200.0),
    (46, 164.03, 35.97, 200.0),
    (47, 159.03, 40.97, 200.0),
    (48, 163.21, 36.79, 200.0),
    (49, 163.02, 36.98, 200.0),
    (50, 163.05, 36.95, 200.0),
    (51, 162.00, 38.00, 200.0),
    (52, 162.00, 38.00, 200.0),
    (53, 161.20, 38.80, 200.0),
    (54, 161.20, 38.80, 200.0),
    (55, 160.75, 39.25, 200.0),
    (56, 160.71, 39.29, 200.0),
    (57, 160.71, 39.29, 200.0),
    (58, 161.62, 38.38, 200.0),
    (59, 162.58, 37.42, 200.0),
    (60, 163.85, 36.15, 200.0),
    (61, 165.23, 34.77, 200.0),
    (62, 166.43, 33.57, 200.0),
    (63, 167.11, 32.89, 200.0),
    (64, 167.50, 32.50, 200.0),
    (65, 169.00, 31.00, 200.0),
    (66, 169.33, 30.67, 200.0),
    (67, 169.34, 30.66, 200.0),
    (68, 169.13, 30.87, 200.0),
    (69, 168.39, 31.61, 200.0),
    (70, 168.04, 31.96, 200.0),
    (71, 167.81, 32.19, 200.0),
    (72, 167.79, 32.21, 200.0),
    (73, 166.28, 33.72, 200.0),
    (74, 165.52, 34.48, 200.0),
    (75, 165.45, 34.55, 200.0),
    (76, 165.46, 34.54, 200.0),
    (77, 165.27, 34.73, 200.0),
    (78, 165.53, 34.47, 200.0),
    (79, 165.33, 34.67, 200.0),
    (80, 165.17, 34.83, 200.0),
    (81, 164.95, 35.05, 200.0),
    (82, 165.09, 34.91, 200.0),
    (83, 164.79, 35.21, 200.0),
    (84, 466.84, 97.16, 564.0),
]


def build_seed_plots() -> list[dict]:
    """Return enriched initial plot dicts ready for DB insertion."""
    rows: list[dict] = []
    for plot_no, gross_sqm, road_sqm, net_sqm in _RAW_TABLE:
        is_east = plot_no <= 42
        row_index = (plot_no - 1) if is_east else (84 - plot_no)
        rows.append(
            {
                "plot_no": plot_no,
                "side": "east" if is_east else "west",
                "row_index": row_index,
                "gross_area_sqm": gross_sqm,
                "road_area_sqm": road_sqm,
                "net_area_sqm": net_sqm,
                "facing": "West (Road)" if is_east else "East (Road)",
                "status": "sold" if plot_no in SOLD_PLOT_NUMBERS else "available",
                "rate_per_sqft": _default_rate_for_plot(plot_no),
                "is_corner": plot_no in {1, 42, 43, 84},
                "notes": CIRCLED_NOTES.get(plot_no),
                "updated_by": "seed",
            }
        )
    return rows
