"""从实地／棚录演奏剪辑舞台音轨。传入本地原录音目录，文件来源见实录声场/录音与授权.md。"""
from argparse import ArgumentParser
import ast
from pathlib import Path
import subprocess
import wave
import numpy as np

RATE = 44100
HERE = Path(__file__).resolve().parent


def recording(path, start=0, seconds=None, filters=None):
    args = ["ffmpeg", "-nostdin", "-v", "error", "-ss", str(start), "-i", str(path)]
    if seconds is not None:
        args += ["-t", str(seconds)]
    if filters:
        args += ["-af", filters]
    raw = subprocess.check_output(args + ["-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"])
    return np.frombuffer(raw, "<f4").copy()


def level(x, rms=.16, ceiling=.83):
    power = np.sqrt(np.mean(x * x))
    return x * min(rms / max(power, .0001), ceiling / max(float(np.max(abs(x))), .0001))


def edges(x, attack=.015, release=.065):
    x = x.copy()
    for t, head in ((attack, True), (release, False)):
        n = min(len(x), int(t * RATE))
        if n:
            ramp = np.linspace(0, 1, n, dtype=np.float32)
            if head:
                x[:n] *= ramp
            else:
                x[-n:] *= ramp[::-1]
    return x


class Stage:
    def __init__(self, seconds):
        self.samples = np.zeros((round(seconds * RATE), 2), np.float32)

    def add(self, at, take, gain=1, pan=0):
        start = round(at * RATE)
        take = take[:min(len(take), len(self.samples) - start)]
        if len(take) and start < len(self.samples):
            self.samples[start:start+len(take)] += take[:, None] * np.array([1-pan, 1+pan]) * gain

    def save(self, path, ceiling=.88):
        x = self.samples
        peak = np.max(abs(x))
        if peak >= ceiling:
            x *= ceiling / peak
        for channel in range(2):
            x[:, channel] = edges(x[:, channel], .006, .045)
        with wave.open(str(path), "wb") as file:
            file.setparams((2, 2, RATE, 0, "NONE", ""))
            file.writeframes((x * 32767).round().astype("<i2").tobytes())


def score_data(file, *names):
    result = {}
    for node in ast.parse((HERE / file).read_text("utf-8-sig")).body:
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name) and node.targets[0].id in names:
            # The old charts use R for rests. Read chart data only.
            class Rests(ast.NodeTransformer):
                def visit_Name(self, n):
                    return ast.Constant(None) if n.id == "R" else n
            result[node.targets[0].id] = ast.literal_eval(Rests().visit(node.value))
    return result


def mix_library(source, dest):
    dest.mkdir(exist_ok=True, parents=True)
    qin = recording(source/"qin.mp3")
    starts = [.097, .953, 1.864, 2.683, 3.615, 4.558, 5.64, len(qin)/RATE]
    keys = [36, 38, 41, 43, 45, 48, 50]
    strings = [edges(level(qin[round(a*RATE):round((b-.018)*RATE)], .185), .003, .10)
               for a,b in zip(starts,starts[1:])]
    def pluck(pitch):
        index = min(range(len(keys)), key=lambda i:abs(keys[i]-pitch))
        take = strings[index]
        if pitch == keys[index]:
            return take
        positions = np.arange(0, len(take)-1, 2**((pitch-keys[index])/12))
        return np.interp(positions, np.arange(len(take)), take).astype(np.float32)
    def chart(stage, notes, at, sec, tonic, gain, side, degrees=False):
        step = at
        scale = [0,2,4,5,7,9,11]
        for row in notes:
            for pitch, ticks in row:
                if pitch is not None:
                    semis = (scale[abs(pitch)-1] + (-12 if pitch < 0 else 0)) if degrees else pitch
                    stage.add(step, pluck(tonic+semis), gain, side)
                step += ticks*sec
        return step
    perc = {k:edges(level(recording(source/(k+".mp3")), .23, .85),.001,.040)
            for k in ("luo","da","dr","cy","pattern")}
    water = edges(level(recording(source/"water.mp3"),.15), .008, .12)
    def solo(key, take):
        stage = Stage(len(take)/RATE)
        stage.add(0,take)
        stage.save(dest/(key+".wav"))

    for i,p in enumerate([36,38,43,45]):
        solo("qin"+str(i), pluck(p))
    for k,p,g in [("wood","dr",.71),("coin","luo",.45),("gong","da",.76)]:
        solo(k,perc[p]*g)
    solo("water",water)
    solo("light",strings[6]*.80)
    end = Stage(3.65)
    for t,k,g in [(0,"dr",.61),(.19,"dr",.49),(.42,"cy",.28),(.45,"da",.82)]:
        end.add(t,perc[k],g)
    end.save(dest/"finish.wav")

    solo("map",level(recording(source/"map-guzheng-meihua-31p20-75p36.wav"),.145))
    duihua = score_data("生成戏台器乐.py","OPENING","EXCHANGE")
    for key,part,beat,stanzas,tonic in (
        ("river","OPENING",.86,2,43), ("bridge","EXCHANGE",.56,2,45)):
        line = duihua[part]
        length = sum(ticks for bar in line for _,ticks in bar)
        measures = length+3
        stage = Stage((measures*stanzas)*beat)
        for repeat in range(stanzas):
            start = repeat*measures*beat
            chart(stage,line,start+.45*beat,beat,tonic,.84,(-1 if repeat else 1)*.08,True)
            for i in range(0,int(length),4):
                stage.add(start+(i+.12)*beat,pluck(tonic-5 if i%8==0 else tonic-3),.26,-.22)
                if key=="bridge":
                    stage.add(start+(i+1)*beat,perc["dr"],.24,.15)
            stage.add(start+(length+.1)*beat,perc["luo"] if key=="bridge" else water,.24,.17)
        stage.save(dest/(key+".wav"))

    charts=score_data("七折配器.py","SEA","FAN","QIN")
    reed=edges(level(recording(source/"archsuona.mp3",1.4,14,
                 "highpass=f=155,afftdn=nr=9:nf=-27,lowpass=f=3750"),.14),.14,.60)
    for key,pattern,sec in (("nezha","SEA",.56),("wukong","FAN",.46)):
        loop,acc=Stage(64*sec),Stage(64*sec)
        if key=="nezha":
            loop.add(.12,reed,.83,.04)
            chart(loop,charts[pattern],32*sec,sec,41,.87,-.16)
        else:
            chart(loop,charts[pattern],.04,sec,45,.91,-.13)
            chart(loop,charts[pattern],32*sec,sec,43,.67,.14)
        for beat in range(64):
            t=beat*sec
            if key=="nezha":
                if beat%16 in (0,4,8,12):loop.add(t,perc["da"],.35,-.11)
                if beat%4 in (1,3):loop.add(t,perc["cy"],.29,.17)
                if beat%2==0:acc.add(t,perc["dr"],.58,-.04)
                if beat%8==7:acc.add(t+.29*sec,perc["luo"],.41,.21)
            else:
                if beat%16 in (0,9):loop.add(t,perc["pattern"],.68)
                if beat%8 in (1,3,4,6):loop.add(t,perc["dr"],.55,-.10)
                if beat%8 in (3,6):acc.add(t+.5*sec,perc["dr"],.65,.13)
                if beat%16 in (6,14):acc.add(t,perc["da"],.56,.08)
        loop.save(dest/(key+".wav")); acc.save(dest/(key+"-accent.wav"))

    flute=level(recording(source/"liangzhu-dizi-carty-10p80-42p90.wav"),.15)
    solo("liangzhu",flute)
    stage=Stage(len(flute)/RATE)
    for at in (5.70,13.7,21.7,29.7):
        stage.add(at,perc["luo"],.20,.2)
    stage.save(dest/"liangzhu-accent.wav")

    sec=.92
    stage,accent=Stage(40*sec),Stage(40*sec)
    chart(stage,charts["QIN"],.35,sec,36,.51,-.11)
    for at,pitch in ((4,36),(12,38),(20,36),(28,43),(34,38),(37,36)):
        accent.add(at*sec,pluck(pitch),.30,.19)
    stage.save(dest/"xixiang.wav");accent.save(dest/"xixiang-accent.wav")

    # Matched voice and fiddle stems share sample zero in the studio recording.
    # Give each dramatic entrance its own playable cue; it always starts at a breath.
    for key,stem,start,seconds in (("wjiapo","token1",.0,48.0),("baishe","snake",.0,30.25)):
        stage,acc=Stage(seconds),Stage(seconds)
        bow=edges(level(recording(source/(stem+"-jh.wav"),start,seconds),.14),.10,.48)
        stage.add(0,bow,.89,-.09)
        if key=="wjiapo":
            lead=edges(level(recording(source/"token1.wav",15.7,28.7),.20),.12,.38)
            stage.add(15.7,lead,.93,.08)
        else:
            for t in (2.0,18.35):
                stage.add(t,water,.13,.23)
        for t in (seconds*.24,seconds*.52,seconds*.78):
            acc.add(t,perc["dr"] if key=="wjiapo" else water,.33,.17)
        stage.save(dest/(key+".wav"));acc.save(dest/(key+"-accent.wav"))
    solo("wjiapo-voice",edges(level(recording(source/"token2.wav",44.25,13.50),.20),.09,.28))
    solo("baishe-voice",edges(level(recording(source/"snake.wav",4.33,17.6),.19),.06,.30))


if __name__ == "__main__":
    parser=ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("--out",type=Path,default=HERE.parent/"实录声场")
    args=parser.parse_args()
    mix_library(args.source,args.out)
