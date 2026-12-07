"""Build the 2026 WKU Game Lab Game Jam submission PDFs.

Renders the two HTML sources with headless Chrome, then merges the
three-page submission document and the one-page AI statement into a
single packet for the "one file" submission rule.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT = ROOT / "out"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")

MAIN_PDF = OUT / "Dengying_GameJam_Submission.pdf"
AI_PDF = OUT / "Dengying_AI_Use_Statement.pdf"
PACKET_PDF = ROOT / "Dengying_GameJam_Submission_Packet.pdf"


def render(html: Path, pdf: Path) -> None:
    """Render one local HTML file to PDF using headless Chrome."""
    if not CHROME.exists():
        raise SystemExit(f"Chrome not found: {CHROME}")
    cmd = [
        str(CHROME),
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--allow-file-access-from-files",
        "--no-pdf-header-footer",
        "--run-all-compositor-stages-before-draw",
        "--virtual-time-budget=8000",
        f"--print-to-pdf={pdf}",
        html.as_uri(),
    ]
    subprocess.run(cmd, check=True, capture_output=True)
    if not pdf.exists():
        raise SystemExit(f"PDF was not created: {pdf}")


def page_count(pdf: Path) -> int:
    """Return the number of pages in a PDF."""
    with fitz.open(pdf) as doc:
        return doc.page_count


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    render(SRC / "submission.html", MAIN_PDF)
    render(SRC / "ai_statement.html", AI_PDF)
    if page_count(MAIN_PDF) != 3:
        raise SystemExit("The submission document must be exactly 3 pages.")
    if page_count(AI_PDF) != 1:
        raise SystemExit("The AI-Use Statement must be exactly 1 page.")

    with fitz.open() as packet:
        packet.insert_pdf(fitz.open(MAIN_PDF))
        packet.insert_pdf(fitz.open(AI_PDF))
        packet.save(PACKET_PDF, garbage=4, deflate=True)
    print(f"main   : {MAIN_PDF.name} ({page_count(MAIN_PDF)} pages)")
    print(f"ai     : {AI_PDF.name} ({page_count(AI_PDF)} pages)")
    print(f"packet : {PACKET_PDF.name} ({page_count(PACKET_PDF)} pages)")
    for pdf in (MAIN_PDF, AI_PDF, PACKET_PDF):
        print(f"  {pdf.name}: {pdf.stat().st_size / 1024 / 1024:.2f} MB")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        sys.stderr.write(exc.stderr.decode("utf-8", "replace"))
        raise
