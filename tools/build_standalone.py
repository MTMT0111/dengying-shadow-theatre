"""Pack the local rehearsal into a single HTML file for offline sharing."""
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "game"


def build():
    page = (ROOT / "长亭递伞-早期试作.html").read_text(encoding="utf-8")
    css = (GAME / "style.css").read_text(encoding="utf-8")
    grain = base64.b64encode((GAME / "paper-grain.png").read_bytes()).decode("ascii")
    css = css.replace('url("paper-grain.png")', f'url("data:image/png;base64,{grain}")')
    page = page.replace('<link rel="stylesheet" href="game/style.css">', f"<style>{css}</style>")
    parts = []
    for name in ("art", "audio", "engine", "ui"):
        tag = f'<script defer src="game/{name}.js"></script>'
        if page.count(tag) != 1:
            raise ValueError(f"Cannot locate the {name} entry point")
        page = page.replace(tag, "")
        script = (GAME / f"{name}.js").read_text(encoding="utf-8").replace("</script", "<\\/script")
        parts.append(f"<script>\n{script}\n</script>")
    page = page.replace("</body>", "\n".join(parts) + "\n</body>")
    output = ROOT / "output" / "灯影录-长亭递伞.html"
    output.parent.mkdir(exist_ok=True)
    output.write_text(page, encoding="utf-8")
    print(output)


if __name__ == "__main__":
    build()
