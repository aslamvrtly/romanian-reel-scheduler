"""Build template/map/world.js (map scenes) from Natural Earth 1:50m GeoJSON (public domain).

One-time / maintenance script. Download the source files first:
  base=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
  for f in ne_50m_land ne_50m_admin_0_countries ne_50m_rivers_lake_centerlines ne_50m_lakes; do
    curl -sSL -o /tmp/ne/$f.geojson $base/$f.geojson; done
Usage: python3 scripts/build_map_data.py /tmp/ne

Geometry is pre-projected to Web Mercator "world pixels" (W = 8192 px for 360°), so the
template only has to translate/scale it. Every ring/line keeps its bounding box so a scene
only draws what is near its view (keeps rendering fast). The same projection lives in template/map.js.
"""
import json, math, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = 8192.0


def proj(lon, lat):
    lat = max(-85.0, min(85.0, lat))
    x = (lon + 180.0) / 360.0 * W
    y = (math.pi - math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))) / (2 * math.pi) * W
    return x, y


def ring_pts(coords, tol=0.35):
    out, last = [], None
    for lon, lat in ((c[0], c[1]) for c in coords):
        x, y = proj(lon, lat)
        if last and abs(x - last[0]) < tol and abs(y - last[1]) < tol:
            continue
        out.append((x, y)); last = (x, y)
    return out


def pieces(g, closed=True):
    """[[minx, miny, maxx, maxy, d], ...] one entry per ring/line, so the template can skip what is off screen."""
    t, c = g["type"], g["coordinates"]
    rings = ([r for p in ([c] if t == "Polygon" else c) for r in p] if "Polygon" in t
             else ([c] if t == "LineString" else c))
    out = []
    for r in rings:
        pts = ring_pts(r)
        if len(pts) < (3 if closed else 2): continue
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        d = "M" + f"{pts[0][0]:.1f} {pts[0][1]:.1f}" + "L" + " ".join(f"{x:.1f} {y:.1f}" for x, y in pts[1:]) + ("Z" if closed else "")
        out.append([round(min(xs), 1), round(min(ys), 1), round(max(xs), 1), round(max(ys), 1), d])
    return out


def load(src, name):
    return json.loads((Path(src) / f"{name}.geojson").read_text(encoding="utf-8"))["features"]


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "/tmp/ne"
    land = [x for f in load(src, "ne_50m_land") for x in pieces(f["geometry"])]
    countries = {}
    for f in load(src, "ne_50m_admin_0_countries"):
        p = f["properties"]; code = p["ADM0_A3"]
        countries[code] = {"name": p["NAME"], "parts": pieces(f["geometry"])}
    rivers = []
    for f in load(src, "ne_50m_rivers_lake_centerlines"):
        p = f["properties"]
        if p.get("featurecla", "").startswith("River") and (p.get("scalerank") or 9) <= 6:
            rivers += pieces(f["geometry"], False)
    lakes = [x for f in load(src, "ne_50m_lakes") if (f["properties"].get("scalerank") or 9) <= 4 for x in pieces(f["geometry"])]
    data = {"W": W, "land": land, "lakes": lakes, "rivers": rivers, "countries": countries,
            "credit": "Made with Natural Earth (public domain), 1:50m"}
    out = ROOT / "template" / "map" / "world.js"
    out.parent.mkdir(exist_ok=True)
    out.write_text("window.WORLD=" + json.dumps(data, separators=(",", ":"), ensure_ascii=False) + ";\n", encoding="utf-8")
    print("wrote", out, round(out.stat().st_size / 1e6, 2), "MB")


if __name__ == "__main__":
    main()
