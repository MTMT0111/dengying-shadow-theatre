"""Build the native travel edition ZIP. Historical distributions are left alongside it."""
from pathlib import Path
import os
import zipfile


def main():
    game = Path(__file__).resolve().parents[1]
    out = game.parent / "output"
    video = out / "灯影录·游卷-实机操演.mp4"
    final = out / "灯影录·万象戏匣-游卷试玩包.zip"
    files = [game / f for f in ("灯影录.exe","试玩说明.txt","AI与素材说明.txt")]
    files.extend(sorted((game / "源文件").glob("*.cs")))
    files.append(game / "源文件" / "构建.ps1")
    files += [game / "美术" / name for name in ("渡口幕.jpg","虹桥幕.jpg","渡娘.png","上臂.png","前臂.png","童子.png","篷船.png")]
    for folder in ("戏图","游卷画件","实录声场"):
        directory=game/folder
        if not directory.is_dir():
            raise FileNotFoundError(directory)
        allowed=(".png",".jpg",".jpeg",".pin",".json",".txt",".md",".csv") if folder!="实录声场" else (".wav",".flac",".ogg",".mp3",".json",".csv",".txt",".md")
        content=sorted(p for p in directory.rglob("*") if p.is_file() and p.suffix.lower() in allowed and
                       not any(token in p.name.lower() for token in ("contact","atlas","preview","联系表","试稿","验图")))
        if not content:
            raise ValueError("没有可发行文件 "+str(directory))
        files.extend(content)
    if not video.is_file():
        raise FileNotFoundError(video)
    for path in files:
        if not path.is_file():
            raise FileNotFoundError(path)
    out.mkdir(exist_ok=True)
    work=final.with_suffix(".zip.part")
    try:
        with zipfile.ZipFile(work,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as package:
            for file in files:
                package.write(file,file.relative_to(game).as_posix())
            package.write(video,video.name)
        with zipfile.ZipFile(work) as package:
            damaged=package.testzip()
            if damaged:raise OSError(damaged)
        os.replace(work,final)
    finally:
        if work.exists():work.unlink()
    print(final)


if __name__=="__main__":main()
