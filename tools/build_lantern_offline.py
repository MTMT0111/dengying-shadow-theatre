"""Build output/灯影录-手绘游卷.html from web/ using the Python standard library."""
import base64
import html
from html.parser import HTMLParser
import json
import mimetypes
import os
from pathlib import Path
import re
import tempfile

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
OUTPUT = ROOT / "output" / "灯影录-手绘游卷.html"
BASE = "https://dengying.invalid/"
IMPORT = re.compile(r"""(\bfrom\s*|\bimport\s*(?:\(\s*)?)(["'])(\.\.?/[^"']+)\2""")
CSS_URL = re.compile(r"""url\(\s*(["']?)(\.\.?/[^)'"]+)\1\s*\)""")
JS_CSS_URL = re.compile(r"""'url\("(\.\.?/[^"\n]+)"\)'""")
MIME = {".js": "text/javascript", ".mp3": "audio/mpeg", ".webp": "image/webp", ".woff": "font/woff"}


def data_url(content, mime):
    return "data:" + mime + ";base64," + base64.b64encode(content).decode("ascii")


def asset_url(path):
    mime = MIME.get(path.suffix) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return data_url(path.read_bytes(), mime)


def relative(path):
    return path.resolve().relative_to(WEB.resolve()).as_posix()


def module_name(path):
    if not path.is_file():
        raise FileNotFoundError(f"Missing game module {path}")
    return "dengying/" + relative(path)


def pack_module(path):
    src = path.read_text(encoding="utf-8")
    src = IMPORT.sub(lambda m: m[1] + json.dumps(module_name(path.parent / m[3])), src)
    origin = json.dumps(BASE + relative(path))
    src = src.replace("import.meta.url", origin)
    # Normal module URLs and dynamically constructed CSS background URLs both
    # resolve against their owning module, including the art/ directory base.
    src = re.sub(r"\bnew\s+URL\s*\(", "offlineURL(", src)
    def background_url(match):
        # The captured JS can contain an expression such as './shadows/' + key + '.webp'.
        return f"""'url("' + offlineURL('{match[1]}', {origin}).href + '")'"""

    src = JS_CSS_URL.sub(background_url, src)
    if "offlineURL(" in src:
        src = 'import {offlineURL} from "dengying/offline-assets";\n' + src
    return data_url(src.encode("utf-8"), MIME[".js"])


class Tag(HTMLParser):
    def handle_starttag(self, tag, attrs):
        self.attrs = dict(attrs)


def attrs(tag):
    parsed = Tag()
    parsed.feed(tag)
    return parsed.attrs


def json_for_html(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def build():
    files = sorted(p for p in WEB.rglob("*") if p.is_file())
    modules = {module_name(p): pack_module(p) for p in files if p.suffix == ".js"}
    # Preserve the skin, artwork and audio's original credit and licence records in plain text.
    notes = [p for p in files if p.suffix.lower() in {".md", ".txt"}]
    credits = "\n\n".join(relative(p) + "\n" + p.read_text(encoding="utf-8") for p in notes)
    unused_art = {"assets/art/phoenix.webp", "assets/art/silk-curtain.webp", "assets/art/map-lantern.webp"}
    media = {relative(p): asset_url(p) for p in files
             if relative(p) not in unused_art and p.suffix.lower() not in {".js", ".css", ".html", ".md", ".txt"}}
    resolver = """
const assets = JSON.parse(document.getElementById('dengying-media').textContent);
export function offlineURL(value, base) {
  const url = new URL(value, base);
  if (url.origin !== 'https://dengying.invalid' || url.pathname.endsWith('/')) return url;
  const key = decodeURIComponent(url.pathname.slice(1));
  if (!Object.hasOwn(assets, key)) throw new Error('Missing embedded asset: ' + key);
  return new URL(assets[key]);
}
"""
    modules["dengying/offline-assets"] = data_url(resolver.encode(), MIME[".js"])

    def link(match):
        tag = attrs(match[0])
        href = tag["href"]
        path = WEB / href
        if tag.get("rel") == "preload":
            return ""
        if tag.get("rel") == "stylesheet":
            css = path.read_text(encoding="utf-8")
            css = CSS_URL.sub(lambda m: 'url("' + media[relative(path.parent / m[2])] + '")', css)
            return "<style>\n" + css + "\n</style>"
        return match[0].replace(href, media[relative(path)])

    def script(match):
        tag = attrs(match[1])
        if tag.get("type") != "module" or "src" not in tag:
            return match[0]
        return '<script type="module">import ' + json.dumps(module_name(WEB / tag["src"])) + ";</script>"

    page = (WEB / "index.html").read_text(encoding="utf-8")
    page = re.sub(r"<link\b[^>]*>", link, page, flags=re.I)
    page = re.sub(r"(<script\b[^>]*>)\s*</script>", script, page, flags=re.I)
    payload = (
        '<script id="dengying-media" type="application/json">' + json_for_html(media) + '</script>\n'
        '<script type="importmap">' + json_for_html({"imports": modules}) + '</script>\n'
        '<template id="dengying-credits"><pre>' + html.escape(credits) + '</pre></template>\n'
    )
    # Keep the charset first and install the import map before all module entry points.
    page = page.replace("</head>", payload + "</head>", 1)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    f = tempfile.NamedTemporaryFile(dir=OUTPUT.parent, delete=False, mode="w", encoding="utf-8", newline="\n")
    tmp = Path(f.name)
    try:
        with f:
            f.write(page)
        os.replace(tmp, OUTPUT)
    finally:
        tmp.unlink(missing_ok=True)
    print(f"{OUTPUT} ({OUTPUT.stat().st_size:,} bytes, {len(media)} media files)")


if __name__ == "__main__":
    build()
