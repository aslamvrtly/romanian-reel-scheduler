"""Validate a reel.json before pushing. Usage: python scripts/check_reel.py reels/<dir>"""
import json, re, sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_check import check_map  # noqa: E402

# map scenes: countries that must never be highlighted (disputed borders or banned topics)
MAP_BLOCKED = {"UKR", "RUS", "MDA", "SRB", "KOS", "CYP", "CYN", "GEO", "ARM", "AZE", "ISR", "PSX", "CHN", "TWN", "IND", "PAK",
               "MAR", "SAH", "SOL", "SOM", "KOR", "PRK", "HUN", "BLR", "TUR"}

KINDS = {"hook", "fact", "number", "list", "outro"}


def check(d):
    errs = []
    try:
        r = json.loads((Path(d) / "reel.json").read_text(encoding="utf-8"))
    except Exception as e:
        return [f"reel.json unreadable: {e}"]
    for k in ("title", "publish_at", "scenes", "caption", "hashtags", "thumbnail"):
        if k not in r: errs.append(f"missing '{k}'")
    try:
        if datetime.fromisoformat(r.get("publish_at", "")).utcoffset() is None:
            errs.append("publish_at needs a timezone offset")
    except ValueError:
        errs.append("publish_at is not ISO 8601")
    sc = r.get("scenes", [])
    if not 4 <= len(sc) <= 8: errs.append(f"{len(sc)} scenes (want 5-7)")
    BGS = {"city", "village", "mountains", "forest", "snow", "desert", "sea", "room", "space", "plain", "map"}
    CAMS = {"zoom-in", "zoom-out", "pan-left", "pan-right", "pan-up", "pan-down", "static"}
    story = (r.get("template") or "story") == "story"
    if story:
        for i, s in enumerate(sc):
            if s.get("bg", "plain") not in BGS: errs.append(f"scene {i}: bg must be one of {sorted(BGS)}")
            if s.get("camera", "zoom-in") not in CAMS: errs.append(f"scene {i}: camera must be one of {sorted(CAMS)}")
            if not s.get("art"): errs.append(f"scene {i}: story scenes need art")
            if s.get("bg") == "map": errs += check_map(i, s, MAP_BLOCKED)
            elif s.get("map"): errs.append(f"scene {i}: 'map' only works with bg \"map\"")
        if not sc or not sc[0].get("title"): errs.append("scene 0 needs a 'title' (the hook text)")
    else:
        if sc and sc[0].get("kind") != "hook": errs.append("first scene must be 'hook'")
        if sc and sc[-1].get("kind") != "outro": errs.append("last scene must be 'outro'")
    quizzes = [i for i, s in enumerate(sc) if s.get("quiz")]
    if story and len(quizzes) != 1: errs.append("add exactly one 'quiz' (the GHICEȘTE! moment) in a middle scene")
    for i in quizzes:
        q = sc[i]["quiz"]; o = q.get("options", [])
        if i == 0 or i >= len(sc) - 1: errs.append(f"scene {i}: quiz can't be in the first or last scene (the next scene reveals it)")
        if len(o) != 2 or any(len(x) > 18 for x in o): errs.append(f"scene {i}: quiz needs 2 short options (max 18 chars)")
        if q.get("answer") not in (0, 1): errs.append(f"scene {i}: quiz answer must be 0 or 1")
        if sc[i].get("big"): errs.append(f"scene {i}: don't use 'big' in the quiz scene")
        if not sc[i].get("voiceover", "").rstrip().endswith("?"): errs.append(f"scene {i}: quiz scene voiceover should end with the question")
    words = 0
    for i, s in enumerate(sc):
        if not story and s.get("kind", "fact") not in KINDS: errs.append(f"scene {i}: bad kind {s.get('kind')}")
        if not s.get("voiceover", "").strip(): errs.append(f"scene {i}: empty voiceover")
        if re.search(r"\d", s.get("voiceover", "")): errs.append(f"scene {i}: write numbers as words in voiceover")
        if s.get("kind") == "number" and not isinstance(s.get("value"), (int, float)):
            errs.append(f"scene {i}: number scene needs numeric 'value'")
        if s.get("kind") == "list" and not 2 <= len(s.get("items", [])) <= 4:
            errs.append(f"scene {i}: list needs 2-4 items")
        words += len(s.get("voiceover", "").split())
    if not 55 <= words <= 90: errs.append(f"voiceover is {words} words (want ~65-85 so the reel stays around 30-40 s)")
    if not 3 <= len(r.get("hashtags", [])) <= 10: errs.append("use 5-8 hashtags")
    for k in ("title_en", "summary_en"):
        if not str(r.get(k, "")).strip(): errs.append(f"missing '{k}' (English title / topic summary for Aslam)")
    for i, s in enumerate(sc):
        if not s.get("voiceover_en", "").strip(): errs.append(f"scene {i}: missing 'voiceover_en' (English translation of the line)")
    for k in ("explain_en", "fact_check", "sources", "compliance"):
        if not r.get(k): errs.append(f"missing '{k}' (research, fact-check and compliance are required)")
    urls = {u for u in r.get("sources", []) if str(u).startswith("http")}
    if len(urls) < 2: errs.append("need at least 2 source URLs")
    for i, fc in enumerate(r.get("fact_check", [])):
        if len({u for u in fc.get("sources", []) if str(u).startswith("http")}) < 2:
            errs.append(f"fact_check {i}: each claim needs 2 source URLs")
    if not (r.get("compliance") or {}).get("checked"): errs.append("compliance.checked must be true")
    if re.search(r"[şţŞŢ]", json.dumps(r, ensure_ascii=False)):
        errs.append("use Romanian comma-below letters ș ț (not cedilla ş ţ)")
    for i, s in enumerate(sc):
        art = s.get("art", "")
        if story and art and 'viewBox="0 0 1080 1920"' not in art: errs.append(f"scene {i}: story art must use viewBox 0 0 1080 1920")
        if art and (not art.strip().startswith("<svg") or re.search(r"<script|<image|href=|<text|<foreignObject", art, re.I)):
            errs.append(f"scene {i}: art must be a plain <svg> without script/image/links/text")
    return errs


if __name__ == "__main__":
    e = check(sys.argv[1])
    print("\n".join(e) if e else "OK")
    sys.exit(1 if e else 0)
