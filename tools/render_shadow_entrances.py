"""Bake seven transmissive leather entrances on a CUDA device from packed 224x224 RGBA.

Inputs and outputs use raw RGBA, so the render environment only requires PyTorch.
"""
import argparse
import json
from pathlib import Path
import torch
import torch.nn.functional as nn


def spread(layer, sigma):
    axis = torch.arange(-int(3*sigma), int(3*sigma)+1, device=layer.device)
    kernel = torch.exp(-.5*(axis/sigma)**2)
    kernel /= kernel.sum()
    radius = len(axis)//2
    x = nn.conv2d(layer, kernel[None,None,None,:], padding=(0,radius))
    return nn.conv2d(x, kernel[None,None,:,None], padding=(radius,0))


def render(path, output, device):
    data = torch.frombuffer(bytearray(path.read_bytes()), dtype=torch.uint8)
    source = data.to(device).reshape(224,224,4).float()/255
    alpha=source[:,:,3][None,None]
    density=1-(source[:,:,:3] * torch.tensor([.28,.58,.14],device=device)).sum(-1)
    ink=alpha*(.42+.58*density)
    images=[]
    for softness,amount in ((4.2,.74),(2.0,.85),(.72,.97)):
        shadow=spread(ink,softness)
        fringe=(spread(ink,softness+2.2)-shadow).clamp(0,1)
        color=(torch.tensor([71.,29.,21.],device=device)[None,:,None,None]+
               fringe*torch.tensor([120.,63.,14.],device=device)[None,:,None,None])
        rgba=torch.cat([color,255*(shadow*amount + fringe*.15).clamp(0,1)],dim=1)
        images.append(rgba[0].permute(1,2,0).round().byte())
    output.write_bytes(torch.cat(images,dim=1).contiguous().cpu().numpy().tobytes())


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("keys",nargs="+")
    args=parser.parse_args()
    if not torch.cuda.is_available():raise SystemExit("CUDA unavailable")
    folder=Path(__file__).resolve().parent
    for key in args.keys:
        if not key.isascii() or not key.isalpha():raise ValueError("Invalid key")
        render(folder/(key+".rgba"),folder/(key+".strip"),"cuda")
    torch.cuda.synchronize()
    print(json.dumps(dict(device=torch.cuda.get_device_name(),peak=torch.cuda.max_memory_allocated(),pieces=args.keys)))
