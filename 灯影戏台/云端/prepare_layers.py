"""Local asset preparation only. Requires Pillow and the sibling 美术 directory."""
from pathlib import Path
import hashlib
import io
import json
import math
import zipfile
from PIL import Image

HERE = Path(__file__).resolve().parent
ART = HERE.parent / "美术"
SIZE = (768, 640)
LANCZOS = Image.Resampling.LANCZOS


def joint_piece(canvas, filename, near, far, joint, tip):
    image = Image.open(ART / filename).convert("RGBA")
    sx, sy = far[0] - near[0], far[1] - near[1]
    dx, dy = tip[0] - joint[0], tip[1] - joint[1]
    scale = math.hypot(dx, dy) / math.hypot(sx, sy)
    theta = math.atan2(dy, dx) - math.atan2(sy, sx)
    c, s = math.cos(theta) / scale, math.sin(theta) / scale
    x, y = joint
    inverse = (c, s, near[0] - c*x - s*y, -s, c, near[1] + s*x - c*y)
    layer = image.transform(SIZE, Image.Transform.AFFINE, inverse,
                            resample=Image.Resampling.BICUBIC)
    canvas.alpha_composite(layer)


def main():
    body = Image.new("RGBA", SIZE)
    wrist = Image.new("RGBA", SIZE)
    figure = Image.open(ART / "渡娘.png").convert("RGBA")
    figure = figure.resize((165, 584), LANCZOS)
    body.alpha_composite(figure, (243, 27))
    shoulder, elbow, fingertip = (333, 171), (416, 234), (546, 176)
    joint_piece(body, "上臂.png", (70, 155), (1336, 169), shoulder, elbow)
    joint_piece(wrist, "前臂.png", (58, 153), (1375, 56), elbow, fingertip)
    manifest = {"version": 1, "canvas": list(SIZE), "layers": {}}
    with zipfile.ZipFile(HERE / "puppet.rgba.zip", "w", zipfile.ZIP_DEFLATED) as pack:
        for name, layer in (("body", body), ("wrist", wrist)):
            box = layer.getchannel("A").getbbox()
            rgba = layer.crop(box).tobytes()
            manifest["layers"][name] = {"box":list(box),
                "sha256":hashlib.sha256(rgba).hexdigest()}
            pack.writestr(name+".rgba", rgba)
        pack.writestr("layers.json", json.dumps(manifest, sort_keys=True))
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
