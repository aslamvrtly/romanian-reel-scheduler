"""Checks for map scenes (bg "map"). Used by check_reel.py.

HIGHLIGHT: None = country highlights are not allowed on this page; otherwise a set of
blocked ADM0_A3 codes (countries with disputed borders or that touch the page's banned topics).
"""
import json
from pathlib import Path

ICONS = {"ship", "plane", "caravan", "dot", "arrow", "none"}
SIDES = {"top", "bottom", "left", "right"}
COUNTRIES = None


def _countries():
    global COUNTRIES
    if COUNTRIES is None:
        f = Path(__file__).resolve().parent.parent / "template" / "map" / "world.js"
        txt = f.read_text(encoding="utf-8")
        COUNTRIES = set(json.loads(txt[txt.index("=") + 1:].rstrip().rstrip(";"))["countries"])
    return COUNTRIES


def _ll(p):
    return isinstance(p, (list, tuple)) and len(p) == 2 and all(isinstance(v, (int, float)) for v in p) \
        and -180 <= p[0] <= 180 and -85 <= p[1] <= 85


def _box(b):
    return isinstance(b, (list, tuple)) and len(b) == 4 and all(isinstance(v, (int, float)) for v in b) \
        and -180 <= b[0] < b[2] <= 180 and -85 <= b[1] < b[3] <= 85


def check_map(i, s, highlight_blocked):
    errs, m = [], s.get("map")
    if not isinstance(m, dict):
        return [f"scene {i}: bg 'map' needs a 'map' object with at least 'view'"]
    unknown = set(m) - {"view", "to", "fly_time", "highlight", "rivers", "routes", "pins", "glow"}
    if unknown: errs.append(f"scene {i}: unknown map keys {sorted(unknown)}")
    if not _box(m.get("view")): errs.append(f"scene {i}: map.view must be [west, south, east, north] in degrees")
    if "to" in m and not _box(m["to"]): errs.append(f"scene {i}: map.to must be [west, south, east, north]")
    if m.get("rivers") not in (None, True, False, "bold"): errs.append(f"scene {i}: map.rivers is true, false or \"bold\"")
    hl = m.get("highlight") or []
    if hl:
        if highlight_blocked is None:
            errs.append(f"scene {i}: country highlights are not allowed on this page (use pins/glow instead)")
        else:
            for h in hl:
                code = h if isinstance(h, str) else (h or {}).get("code")
                if code not in _countries(): errs.append(f"scene {i}: unknown country code {code!r} (ADM0_A3, e.g. ROU)")
                elif code in highlight_blocked: errs.append(f"scene {i}: don't highlight {code} (disputed borders / banned topic)")
    routes, pins, glow = m.get("routes") or [], m.get("pins") or [], m.get("glow") or []
    if len(routes) > 3: errs.append(f"scene {i}: max 3 routes per scene")
    for k, r in enumerate(routes):
        pts = r.get("points") or []
        if len(pts) < 2 or not all(_ll(p) for p in pts): errs.append(f"scene {i}: route {k} needs 2+ [lon, lat] points")
        if r.get("icon", "dot") not in ICONS: errs.append(f"scene {i}: route {k} icon must be one of {sorted(ICONS)}")
    if len(pins) > 6: errs.append(f"scene {i}: max 6 pins per scene")
    for k, p in enumerate(pins):
        if not _ll(p.get("at")): errs.append(f"scene {i}: pin {k} needs 'at': [lon, lat]")
        if len(p.get("label", "")) > 20: errs.append(f"scene {i}: pin {k} label max 20 characters")
        if p.get("side", "top") not in SIDES: errs.append(f"scene {i}: pin {k} side must be one of {sorted(SIDES)}")
    for k, g in enumerate(glow):
        if not _ll(g.get("at")): errs.append(f"scene {i}: glow {k} needs 'at': [lon, lat]")
    return errs
