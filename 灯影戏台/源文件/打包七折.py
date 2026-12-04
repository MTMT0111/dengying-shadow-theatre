"""Create an offline Windows ZIP from the current native build, assets and demonstration."""
import argparse
import os
from pathlib import Path
import zipfile


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    parser.add_argument("--video", type=Path)
    args = parser.parse_args()
    game = Path(__file__).resolve().parents[1]
    output = args.output or game.parent / "output" / "灯影录·万象戏匣-七折试玩包.zip"
    demonstration = args.video or game.parent / "output" / "灯影录·七折戏图-实机操演.mp4"
    files = [game / "灯影录.exe", game / "试玩说明.txt", game / "AI与素材说明.txt"]
    files += [game / "美术" / s for s in ("渡口幕.jpg","虹桥幕.jpg","渡娘.png","上臂.png","前臂.png","童子.png","篷船.png")]
    plays = ("nezha","wukong","liangzhu","xixiang","wjiapo","baishe")
    tracks = ["river","bridge","map","wood","light","water","coin","gong","finish"] + list(plays)
    tracks += [k+"-accent" for k in plays] + ["qin"+str(i) for i in range(4)]
    files += [game / "声音" / (track+".wav") for track in tracks]
    files += sorted(p for p in (game / "声音").rglob("*") if p.is_file() and p not in files and p.suffix.lower() in (".wav",".txt",".md"))
    files += [game / "戏图" / "map.jpg"]
    for key in plays:
        files += [game / "戏图" / (key + suffix) for suffix in ("-bg.jpg","-hero.png","-partner.png")]
    # Include registered pivots and detached costume pieces, while keeping contact sheets out of the game.
    for key in plays:
        for part in sorted((game/"戏图").glob(key+"-*")):
            if part in files or not part.is_file():
                continue
            role_part = part.stem[len(key)+1:]
            roles = {"arm","upper","core","partner-arm","partner-upper","partner-core"}
            if part.suffix.lower()==".pin" or (part.suffix.lower()==".png" and role_part in roles):
                files.append(part)
    if not demonstration.is_file():
        raise FileNotFoundError(demonstration)
    for path in files:
        if not path.is_file():
            raise FileNotFoundError(path)
    output.parent.mkdir(exist_ok=True, parents=True)
    temp = output.with_suffix(".zip.part")
    try:
        with zipfile.ZipFile(temp, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            for path in files:
                archive.write(path, path.relative_to(game).as_posix())
            archive.write(demonstration, demonstration.name)
        with zipfile.ZipFile(temp) as archive:
            damaged = archive.testzip()
            if damaged:
                raise OSError(damaged)
        os.replace(temp, output)
    finally:
        if temp.exists():
            temp.unlink()
    print(output)


if __name__ == "__main__":
    main()
