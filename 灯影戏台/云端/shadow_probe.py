"""Render puppet-to-screen distance studies. Default mode requires PyTorch CUDA."""
import argparse
import binascii
import ctypes
import hashlib
import json
import math
from pathlib import Path
import struct
import time
import zipfile
import zlib


HERE = Path(__file__).resolve().parent
# Gap in mm, screen-space Gaussian sigma in pixels, offset cast by oblique lamp (x, y).
CASES = {"near": (2, .75, 0, 0), "mid": (18, 3.5, 4, 2), "far": (45, 8.2, 12, 6)}


def read_layers(path):
    with zipfile.ZipFile(path) as pack:
        meta = json.loads(pack.read("layers.json"))
        width, height = meta["canvas"]
        if meta["version"] != 1 or not (0 < width <= 2048 and 0 < height <= 2048):
            raise ValueError("Unsupported layer size or format")
        decoded = {}
        for name in ("body", "wrist"):
            x0, y0, x1, y1 = meta["layers"][name]["box"]
            info = pack.getinfo(name + ".rgba")
            if not (0 <= x0 < x1 <= width and 0 <= y0 < y1 <= height):
                raise ValueError("Invalid layer bounds")
            if info.file_size != (x1-x0)*(y1-y0)*4:
                raise ValueError("Invalid RGBA size")
            data = pack.read(info)
            if hashlib.sha256(data).hexdigest() != meta["layers"][name]["sha256"]:
                raise ValueError("Layer digest mismatch")
            decoded[name] = (data, (x0, y0, x1, y1))
    return width, height, decoded


def png_bytes(width, height, rgb):
    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data
                + struct.pack(">I", binascii.crc32(tag + data) & 0xffffffff))
    stride = width*3
    scanlines = b"".join(b"\0"+rgb[pos:pos+stride] for pos in range(0, len(rgb), stride))
    ihdr = struct.pack(">2I5B", width, height, 8, 2, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", zlib.compress(scanlines, 7)) + chunk(b"IEND", b""))


def weights(sigma):
    radius = math.ceil(3*sigma)
    taps = [math.exp(-.5*(x/sigma)**2) for x in range(-radius, radius+1)]
    return [v/sum(taps) for v in taps]


class CPUReference:
    """Independent local float32 reference. Not invoked on a failed CUDA run."""
    def __init__(self):
        import numpy as np
        self.np = np
        self.device = {"backend":"numpy-reference", "device":"CPU"}

    def layer(self, source, width, height):
        np = self.np
        data, (x0, y0, x1, y1) = source
        layer = np.zeros((4, height, width), dtype=np.float32)
        part = np.frombuffer(data, dtype=np.uint8).reshape(y1-y0, x1-x0, 4)
        layer[:, y0:y1, x0:x1] = part.transpose(2,0,1) / np.float32(255)
        layer[:3] *= layer[3:4]
        return layer

    def blur(self, data, sigma):
        np = self.np
        taps = weights(sigma)
        radius = len(taps)//2
        for axis in (2,1):
            pad = [(0,0)]*3
            pad[axis] = (radius,radius)
            padded = np.pad(data, pad)
            result = np.zeros_like(data)
            for index, value in enumerate(taps):
                slices = [slice(None)]*3
                slices[axis] = slice(index,index+data.shape[axis])
                result += np.float32(value)*padded[tuple(slices)]
            data = result
        return data

    def grid(self, width, height):
        np = self.np
        return (np.linspace(-1,1,width,dtype=np.float32)[None,:],
                np.linspace(-1,1,height,dtype=np.float32)[:,None])

    def stack(self, items): return self.np.stack(items)
    def shift(self, layer, dx, dy): return self.np.roll(layer, (dy,dx), axis=(1,2))
    def start(self): pass
    def end(self): return None
    def pack(self, img):
        np = self.np
        return np.rint(img.clip(0,1)*255).astype(np.uint8).transpose(1,2,0).tobytes()


class GPU:
    def __init__(self):
        import torch
        if not torch.cuda.is_available():
            raise RuntimeError("CUDA not available; no automatic CPU fallback.")
        self.th = torch
        self.dev = torch.device("cuda:0")
        torch.backends.cudnn.allow_tf32 = False
        p = torch.cuda.get_device_properties(self.dev)
        self.device = {"backend":"torch-cuda", "device":p.name,
            "compute_capability":list(torch.cuda.get_device_capability(self.dev)),
            "device_total_bytes":p.total_memory, "torch_version":str(torch.__version__),
            "cuda_version":str(torch.version.cuda)}

    def layer(self, source, width, height):
        t = self.th
        data, (x0, y0, x1, y1) = source
        part = t.frombuffer(bytearray(data),dtype=t.uint8).reshape(y1-y0, x1-x0, 4)
        layer = t.zeros((4, height, width),dtype=t.float32,device=self.dev)
        layer[:, y0:y1, x0:x1] = part.to(self.dev).permute(2,0,1) / 255.
        layer[:3].mul_(layer[3:4])
        return layer

    def blur(self, data, sigma):
        t = self.th
        count = data.shape[0]
        taps = t.tensor(weights(sigma),dtype=t.float32,device=self.dev)
        radius = taps.numel()//2
        fn = t.nn.functional.conv2d
        x = fn(data[None],taps.view(1,1,1,-1).repeat(count,1,1,1),
               padding=(0,radius),groups=count)
        return fn(x,taps.view(1,1,-1,1).repeat(count,1,1,1),
                  padding=(radius,0),groups=count)[0]

    def grid(self, width, height):
        return (self.th.linspace(-1,1,width,device=self.dev)[None,:],
                self.th.linspace(-1,1,height,device=self.dev)[:,None])

    def stack(self, items): return self.th.stack(items)
    def shift(self, layer, dx, dy): return self.th.roll(layer, (dy,dx), dims=(1,2))
    def start(self):
        self.th.cuda.synchronize()
        self.th.cuda.reset_peak_memory_stats(self.dev)
    def end(self):
        self.th.cuda.synchronize()
        return self.th.cuda.max_memory_allocated(self.dev)
    def pack(self, img):
        buf = (img.clamp(0,1)*255).round().to(self.th.uint8).permute(1,2,0).contiguous().cpu()
        return ctypes.string_at(buf.data_ptr(), buf.numel())


def paper(ops, width, height):
    x, y = ops.grid(width, height)
    # A warm point of illumination on a gently darkening paper screen.
    falloff = ((x+.08)**2*.52 + (y+.18)**2*.32)
    return ops.stack([(.996-.098*falloff),(.881-.186*falloff),(.674-.234*falloff)])


def over(ink, back):
    # Ink channels were premultiplied before blurring; transparent cuts admit light.
    return back*(1-ink[3:4]*.975) + ink[:3]*.81


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cases", choices=CASES.keys(), nargs="+", required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--input", type=Path, default=HERE/"puppet.rgba.zip")
    p.add_argument("--cpu-reference", action="store_true", help="explicit local NumPy reference")
    args = p.parse_args()
    if len(set(args.cases)) != len(args.cases):
        p.error("Duplicate cases")
    try:
        ops = CPUReference() if args.cpu_reference else GPU()
    except (ImportError, RuntimeError) as exc:
        raise SystemExit("Cannot start requested backend: " + str(exc))
    w, h, layers = read_layers(args.input)
    input_hash = hashlib.sha256(args.input.read_bytes()).hexdigest()
    body = ops.layer(layers["body"],w,h)
    wrist = ops.layer(layers["wrist"],w,h)
    base = over(ops.blur(body,.65), paper(ops,w,h))
    args.out.mkdir(parents=True,exist_ok=True)
    for case in args.cases:
        gap,sigma,dx,dy = CASES[case]
        ops.start()
        start = time.perf_counter()
        forearm = ops.shift(ops.blur(wrist,sigma),dx,dy)
        result = over(forearm,base)
        peak = ops.end()
        elapsed = time.perf_counter() - start
        rgb = ops.pack(result)
        png = png_bytes(w,h,rgb)
        png_path = args.out / (case+".png")
        png_path.write_bytes(png)
        report = dict(ops.device, case=case, canvas=[w,h], distance_mm=gap,
            sigma_px=sigma, offset_px=[dx,dy], gpu_peak_allocated_bytes=peak,
            projection_seconds=round(elapsed,6), input_sha256=input_hash,
            rgb_sha256=hashlib.sha256(rgb).hexdigest(),
            png_sha256=hashlib.sha256(png).hexdigest())
        payload = json.dumps(report,indent=2,sort_keys=True)
        (args.out / (case+".json")).write_text(payload+"\n",encoding="utf-8")
        print(json.dumps(report,sort_keys=True),flush=True)


if __name__ == "__main__":
    main()
