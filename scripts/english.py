"""Write reels/<dir>/english.md: Aslam's English version of the reel (topic summary, English script, visuals, sources).
Usage: python scripts/english.py reels/<dir>   (no args = every reel)"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def write(d):
    r = json.loads((d / "reel.json").read_text(encoding="utf-8"))
    sc = r.get("scenes", [])
    out = [f"# {r.get('title_en') or r.get('title','')}", "",
           f"*Original title:* {r.get('title','')}  ", f"*Publishes:* {r.get('publish_at','')}  ",
           f"*Pillar:* {r.get('pillar','')}", "",
           "## Topic summary", "", r.get("summary_en", "(missing)"), "",
           "## Script in English (scene by scene)", ""]
    for i, s in enumerate(sc, 1):
        line = s.get("voiceover_en") or "(no English line)"
        out.append(f"**{i}.** {line}  ")
        if s.get("quiz"):
            q = s["quiz"]; o = q.get("options_en") or q.get("options", [])
            out.append(f"   GUESS: A) {o[0]}  /  B) {o[1]}  → answer **{'AB'[q.get('answer', 0)]}**  ")
        if s.get("big"):
            out.append(f"   On screen: {s['big'].replace('**','')}  ")
        out.append(f"   <sub>{s.get('voiceover','')}</sub>")
        out.append("")
    th = r.get("thumbnail", {})
    out += [f"**Cover text:** {th.get('text_en') or th.get('text','').replace('**','')}", "",
            "## What you'll see", "", r.get("explain_en", ""), "",
            "## Why this topic", "", r.get("why_this_topic", ""), "",
            "## Caption", "", r.get("caption", ""), "", " ".join(r.get("hashtags", [])), "",
            "## Fact check", ""] + [f"- {c['claim']}" for c in r.get("fact_check", [])] + \
           ["", "## Sources", ""] + [f"- {u}" for u in r.get("sources", [])] + \
           ["", f"**Compliance:** {(r.get('compliance') or {}).get('notes','')}", ""]
    (d / "english.md").write_text("\n".join(out), encoding="utf-8")


if __name__ == "__main__":
    dirs = [Path(a) for a in sys.argv[1:]] or sorted(p.parent for p in (ROOT / "reels").glob("*/reel.json"))
    for d in dirs:
        write(d); print("wrote", d / "english.md")
