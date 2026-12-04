"""Export the full-screen 2D rehearsal as one offline HTML file."""
import base64
import json
import mimetypes
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "二维试演"

def build():
    html = (GAME / "index.html").read_text(encoding="utf-8-sig")
    css = (GAME / "戏幕.css").read_text(encoding="utf-8-sig")
    html = html.replace('<link rel="preload" href="assets/渡口.jpg" as="image">', "")
    css = css.replace('url("assets/渡口.jpg")', "var(--river-image)")
    html = html.replace('<link rel="stylesheet" href="戏幕.css">', f"<style>{css}</style>")
    html = re.sub(r'src="assets/([^"]+)"', r'data-media-name="\1"', html)
    media = {}
    for file in sorted((GAME / "assets").iterdir()):
        if not file.is_file():
            continue
        mime = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
        encoded = base64.b64encode(file.read_bytes()).decode("ascii")
        media[file.name] = f"data:{mime};base64,{encoded}"
    init = (
        "window.ShadowMedia=" + json.dumps(media, ensure_ascii=False, separators=(",", ":")) +
        ";document.documentElement.style.setProperty('--river-image','url('+ShadowMedia['渡口.jpg']+')');"
        "document.querySelectorAll('[data-media-name]').forEach(el=>el.src=ShadowMedia[el.dataset.mediaName]);"
    )
    scripts = [init]
    for file in re.findall(r'<script defer src="([^"]+)"></script>', html):
        scripts.append((GAME / file).read_text(encoding="utf-8-sig"))
    html = re.sub(r'<script defer src="[^"]+"></script>', "", html)
    def tag(source):
        return "<script>\n" + source.replace("</script", "<\\/script") + "\n</script>"
    html = html.replace("</body>", "\n".join(tag(s) for s in scripts) + "\n</body>")
    output = ROOT / "output" / "借火渡-二维试玩.html"
    output.parent.mkdir(exist_ok=True)
    output.write_text(html, encoding="utf-8")
    print(output)

if __name__ == "__main__":
    build()

