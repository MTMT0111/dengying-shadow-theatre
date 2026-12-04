"""Rebuild the browser's portable shadow-puppet plates and cutouts from the native art."""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / "灯影戏台"
CAST = NATIVE / "戏图"
NEW = NATIVE / "游卷画件"
FERRY = NATIVE / "美术"
DEST = ROOT / "web/assets/art"
KEYS = ("nezha", "wukong", "liangzhu", "xixiang", "wjiapo", "baishe", "jiehuodu")
NPC = ("npc-scholar", "npc-porter", "npc-fisher", "npc-vendor", "npc-carrier", "npc-donkey")
MONSTERS = ("sea-crab", "sea-shrimp", "sea-turtle", "fire-moth", "fire-fox", "fire-bull")
# Seven points give the intended edge of the downstage wing, left to right. The cutter
# follows changes in pigment around those points, keeping original flowers and rocks.
EDGES = {
    "nezha": ((81,89,92,91,92,87,74),(79,86,91,93,92,87,80),(80,88,93,94,92,87,79)),
    "wukong": ((84,90,93,92,91,87,83),(79,88,92,93,91,88,81),(80,86,89,92,88,86,80)),
    "liangzhu": ((87,91,95,94,94,93,87),(85,90,94,94,94,89,82),(71,85,90,91,88,83,72)),
    "xixiang": ((83,90,95,96,93,88,80),(84,92,94,93,94,91,84),(87,92,95,94,94,90,83)),
    "wjiapo": ((82,89,91,92,91,87,78),(88,92,94,96,91,90,88),(88,94,96,96,94,92,85)),
    "baishe": ((77,85,88,89,89,85,78),(85,89,88,91,91,89,85),(81,89,93,93,92,89,80)),
    "jiehuodu": ((80,90,92,94,93,89,84),(84,89,93,94,94,88,84),(86,90,94,95,93,88,83)),
}


def pin(path):
    if not path.is_file():
        return None
    values = list(map(float, path.read_text(encoding="utf-8-sig").split()))
    return [values[n:n + 2] for n in range(0, len(values), 2)]


def layer_edge(rgb, guides):
    w, h = rgb.size
    # Work at half size. Dynamic programming keeps the traced contour continuous.
    sw, sh = w // 4, h // 4
    pixels = np.asarray(rgb.resize((sw, sh), Image.Resampling.BILINEAR), dtype=float)
    center = np.interp(np.arange(sw), np.linspace(0, sw - 1, len(guides)), guides) * sh / 100
    offset = np.arange(-7, 8)
    ys = np.clip(np.round(center).astype(int)[:, None] + offset, 3, sh - 4)
    xs = np.arange(sw)[:, None]
    above, below = pixels[ys - 2, xs], pixels[ys + 2, xs]
    local = np.linalg.norm(above - below, axis=2) * .12 - abs(offset) * .35
    scores = local[0]
    parents = np.zeros((sw, len(offset)), dtype=int)
    for x in range(1, sw):
        delta = abs(ys[x, :, None] - ys[x - 1, None, :])
        options = scores[None, :] - delta * 1.35 - np.maximum(0, delta - 3) * 8
        parents[x] = options.argmax(axis=1)
        scores = local[x] + options[np.arange(len(offset)), parents[x]]
    path = np.empty(sw, dtype=float)
    k = scores.argmax()
    for x in range(sw - 1, -1, -1):
        path[x] = ys[x, k]
        k = parents[x, k]
    return np.round(np.interp(np.arange(w), np.linspace(0, w - 1, sw), path * h / sh)).astype(int)


def scene(job):
    key, act = job
    stem = f"{key}-bg-{act}"
    source = NEW / (stem + ".jpg")
    if not source.exists():
        source = CAST / (key + "-bg.jpg")
    photo = Image.open(source).convert("RGB")
    photo = ImageOps.fit(photo, (1696, 954), Image.Resampling.LANCZOS)
    # The older screens predate the common 711-pixel footline. Register their floor.
    floor = {"wukong-bg-1":.816,"baishe-bg-3":.838,"liangzhu-bg-2":.815,
             "nezha-bg-1":.812,"xixiang-bg-2":.804}.get(stem)
    w, h = photo.size
    if floor:
        start, end = round(h * floor), round(h * .79)
        registered = Image.new("RGB", photo.size)
        registered.paste(photo.crop((0,0,w,start)).resize((w,end),Image.Resampling.LANCZOS))
        registered.paste(photo.crop((0,start,w,h)).resize((w,h-end),Image.Resampling.LANCZOS),(0,end))
        photo = registered
    edge = layer_edge(photo, EDGES[key][act - 1])
    rgb = np.asarray(photo)
    y = np.arange(h)[:, None]
    cut = y - edge
    alpha = np.clip((cut + 2) / 5, 0, 1)
    # The underpaint only becomes visible in a narrow gap as the near piece moves.
    # Reflected local pigment retains the scene's palette and stone/water texture.
    col = np.arange(w)[None, :]
    sample = np.maximum(0, edge[None,:] - 4 - np.minimum(40, np.maximum(0,cut)//3))
    under = rgb[sample,col]
    mix = np.minimum(1, np.maximum(0, cut - 2) / 4)[:,:,None]
    base = Image.fromarray((rgb * (1-mix) + under * mix).astype("uint8"))
    base.save(DEST/(stem+".webp"),quality=84,method=5)
    front = photo.copy(); front.putalpha(Image.fromarray(np.uint8(alpha*255)))
    top = int(edge.min()) - 3
    front.crop((0,top,w,h)).save(DEST/(stem+"-near.webp"),quality=85,method=5)
    return stem, top/h


def piece(job):
    name, file, longest = job
    im = Image.open(file)
    size = im.size
    im.thumbnail((longest,longest),Image.Resampling.LANCZOS)
    im.save(DEST/(name+".webp"),quality=89,method=5)
    return name,size


def main():
    DEST.mkdir(parents=True,exist_ok=True)
    Image.open(CAST/"map.jpg").save(DEST/"map.webp",quality=87,method=6)
    pieces, rigs = [], {}
    for id in NPC + MONSTERS:
        pieces.append((id,NEW/(id+".png"),620 if id in MONSTERS else 400))
    for key in KEYS[:-1]:
        for label in ("hero","partner"):
            partner = label == "partner"
            name = key + ("-partner" if partner else "")
            body = name + "-core"
            if not (CAST/(body+".png")).is_file():
                body = key+"-"+label
            model = {"body":body}
            pieces.append((body,CAST/(body+".png"),840))
            registration = pin(CAST/(key+"-"+label+".pin"))
            rig = pin(CAST/(name+"-rig.pin"))
            hands = pin(CAST/(name+"-hands.pin"))
            if registration:
                model["sole"],model["elbow"],model["armRoot"],model["armTip"]=registration
                model["arm"]=name+"-arm"
                pieces.append((model["arm"],CAST/(model["arm"]+".png"),620))
            if rig:
                model["shoulder"],model["upperRoot"],model["upperTip"]=rig[:3]
                if len(rig)==4:
                    model["other"]=rig[3]
                model["upper"]=name+"-upper"
                pieces.append((model["upper"],CAST/(model["upper"]+".png"),480))
            if hands:
                model["rest"],model["other"]=hands
            legs=pin(NEW/(name+"-legs.pin"))
            if legs:
                model["legs"]=legs
                for suffix in ("-stride-core","-leg-a","-leg-b"):
                    pieces.append((name+suffix,NEW/(name+suffix+".png"),840))
            rigs[key+"-"+label]=model
    for name,file,longest in (("jiehuodu-core","渡娘.png",900),("jiehuodu-upper","上臂.png",560),
                              ("jiehuodu-arm","前臂.png",540),("jiehuodu-child","童子.png",700),
                              ("jiehuodu-boat","篷船.png",1180)):
        pieces.append((name,FERRY/file,longest))
    ferry = {"body":"jiehuodu-core","upper":"jiehuodu-upper","arm":"jiehuodu-arm",
             "sole":[350/598,2110/2117],"shoulder":[332/598,525/2117],
             "upperRoot":[70/1381,164/323],"upperTip":[1334/1381,179/323],
             "armRoot":[58/1384,150/303],"armTip":[1090/1384,120/303],
             "elbow":[.8,.45],"twoArms":True}
    rigs["jiehuodu-hero"]=ferry
    rigs["jiehuodu-partner"]={"body":"jiehuodu-child","sole":[532/874,1400/1411],
                              "rest":[126/874,436/1411],"other":[.522,.482]}
    with ThreadPoolExecutor(max_workers=5) as pool:
        near=dict(pool.map(scene,[(key,n) for key in KEYS for n in (1,2,3)]))
        sizes=dict(pool.map(piece,pieces))
    data={"near":near,"rigs":rigs,"sizes":sizes,"residents":NPC,"monsters":MONSTERS}
    (DEST/"catalog.js").write_text("// Generated by tools/export_web_art.py.\nexport default "+
                                   json.dumps(data,ensure_ascii=True,separators=(",",":"))+";\n",encoding="utf-8")


if __name__=="__main__":
    main()
