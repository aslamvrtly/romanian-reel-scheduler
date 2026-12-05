"""Write reels/<dir>/english.md: an easy-to-read English summary of the reel for Aslam.
Usage: python scripts/english.py reels/<dir>   (or no args = all reels)"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def write(d):
    r = json.loads((d / "reel.json").read_text(encoding="utf-8"))
    out = [f"# {r.get('title','')}", "", f"**Publishes:** {r.get('publish_at','')}  ", f"**Pillar:** {r.get('pillar','')}", "",
           "## What the reel shows", "", r.get("explain_en", ""), "", "## Why this topic", "", r.get("why_this_topic", ""), "",
           "## Romanian script (scene by scene)", ""]
    for i, s in enumerate(r.get("scenes", []), 1):
        extra = f" — GHICEȘTE: A) {s['quiz']['options'][0]} / B) {s['quiz']['options'][1]} (answer: {'AB'[s['quiz']['answer']]})" if s.get("quiz") else ""
        out.append(f"{i}. {s.get('voiceover','')}{extra}")
    out += ["", f"**Cover text:** {r.get('thumbnail',{}).get('text','').replace('**','')}", "",
            "## Fact check", ""] + [f"- {c['claim']}" for c in r.get("fact_check", [])] + ["", "## Sources", ""] + \
           [f"- {u}" for u in r.get("sources", [])] + ["", f"**Compliance:** {r.get('compliance',{}).get('notes','')}", ""]
    (d / "english.md").write_text("\n".join(out), encoding="utf-8")


if __name__ == "__main__":
    dirs = [Path(a) for a in sys.argv[1:]] or sorted(p.parent for p in (ROOT / "reels").glob("*/reel.json"))
    for d in dirs: write(d); print("wrote", d / "english.md")
