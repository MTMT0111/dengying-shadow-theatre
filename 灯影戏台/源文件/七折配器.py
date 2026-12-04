"""Render the atlas music, six scores, their phase-locked response parts, and four playable strings."""
from pathlib import Path
import importlib.util
import sys
import numpy as np

module = importlib.util.spec_from_file_location("stage_music", Path(__file__).with_name("生成戏台器乐.py"))
sound = importlib.util.module_from_spec(module)
module.loader.exec_module(sound)


def qin(midi, length):
    t = sound.clock(length)
    hz = 440 * 2 ** ((midi - 69) / 12)
    # Sliding stopped string and a longer, almost stationary open string resonance.
    pressure = t + .00065 * (1 - np.exp(-t / .055)) + .000023 * np.sin(28*t) * (1-np.exp(-t/.24))
    y = np.zeros(len(t))
    for k in range(1, 15):
        attack = (1 - np.exp(-t/(.0017+.0003*k)))
        decay = np.exp(-t * (1.45 + .41*k))
        weight = np.sin(.79*k)/(k**1.21)
        y += weight*attack*decay*np.sin(sound.PI2 * k*hz*pressure*(1+.000037*k*k))
    y += .17*np.sin(sound.PI2*hz/2*t)*np.exp(-3.6*t)
    return y * sound.env(t,.002,.08)


def voice(name, note, dur):
    if name == "qin": return qin(note, max(.5, dur + .62))
    if name == "plucked": return sound.lute(note, max(.34, dur + .13))
    if name == "flute": return sound.dizi(note, dur)
    bow = sound.bowed(note, dur, "lean" if dur > .54 else "turn" if dur > .25 else "dry")
    if name == "jinghu":
        # Light, bright bridge resonance; the melodic register is also placed higher.
        bow = .73*bow + 1.9*(bow - np.roll(bow,2))
    return bow


def phrase(stage, beat, sec, line, instrument, tonic, level, pan, breathing=.92):
    for degree, duration in line:
        if degree is not None:
            y = voice(instrument, tonic + degree, max(.075, sec*duration*breathing))
            stage.add(beat*sec,y,level,pan)
        beat += duration


def phrase8(notes):
    line = list(notes)
    assert abs(sum(n[1] for n in line)-8) < .0001, line
    return line


# Semitones relative to each cue's home note. The sleeve/answer voice uses the same clock.
R = None
MAP = [
    [(0,1),(7,1.5),(9,.5),(7,1),(2,1),(4,1),(0,2)],
    [(7,.5),(9,.5),(12,2),(7,1),(4,1.5),(2,.5),(0,2)],
    [(4,1),(2,.5),(0,.5),(-3,1),(2,1),(7,2),(4,1),(R,1)],
    [(9,1),(7,1),(4,.5),(2,.5),(0,1),(-5,1),(0,2),(R,1)]]
SEA = [
    [(7,.5),(7,.5),(12,1),(9,.5),(7,.5),(4,1),(7,1.5),(9,.5),(12,2)],
    [(14,.5),(12,.5),(9,.5),(7,.5),(9,1),(12,1),(7,2),(2,1),(R,1)],
    [(7,1),(9,.5),(12,.5),(14,1),(16,1),(14,.5),(12,.5),(9,1),(7,2)],
    [(12,.5),(9,.5),(7,1),(4,.5),(2,.5),(0,1),(2,1),(7,1),(R,2)]]
FAN = [
    [(0,.5),(4,.5),(7,.5),(12,.5),(R,1),(9,.5),(7,.5),(4,1),(7,1),(2,1),(R,1)],
    [(2,.5),(7,.5),(9,1),(R,.5),(7,.5),(4,1),(2,1),(0,.5),(-3,.5),(0,2)],
    [(4,.5),(7,.5),(9,.5),(12,.5),(14,1),(R,1),(9,.5),(12,.5),(7,1),(4,2)],
    [(7,1),(4,.5),(2,.5),(R,1),(0,1),(-5,1),(0,2),(R,1)]]
# Original paired vocal contours in the yueju sequence; clear call, breath, reply.
WINGS = [
    [(R,.5),(2,.5),(4,1.5),(7,.5),(9,1),(7,.5),(4,.5),(2,1),(4,1.5),(R,.5)],
    [(4,1),(2,.5),(0,.5),(-3,1),(0,1),(2,.5),(4,.5),(7,1),(2,1.5),(R,.5)],
    [(7,.5),(9,.5),(12,1.5),(9,.5),(7,1),(4,1),(2,1),(7,1.5),(R,.5)],
    [(4,.75),(2,.25),(0,1),(2,1),(4,1),(2,.5),(0,.5),(-3,1),(0,2)]]
# Feng Qiu Huang, first two melodic lines, Meian Qinpu tradition. Rebarred for play.
QIN = [
    [(2,1),(4,1),(7,1),(7,1),(9,.5),(12,.5),(12,1),(19,.5),(21,.5),(26,1)],
    [(24,1),(26,2),(0,.5),(12,1),(12,1),(9,.5),(12,.5),(9,.5),(7,1)],
    [(7,.5),(12,.5),(4,.25),(7,.25),(4,.25),(2,.25),(0,1),(0,2),(R,1),(0,1),(2,.5),(4,.5)],
    [(7,1),(9,.5),(7,.5),(7,1),(7,2),(2,1),(0,1),(R,1)]]
# Sheng/dan exchange in Wu Jia Po, printed page 42, kuaiban from "Su Long Wei Hu".
TOKEN = [
    [(4,1),(-3,1),(R,.5),(0,.5),(R,.5),(4,.5),(2,.5),(0,.5),(-3,.5),(0,.5),(2,1),(R,.5),(-3,.5)],
    [(-3,.5),(2,.5),(12,1),(R,.5),(4,.5),(2,.5),(0,.5),(0,.5),(2,.5),(4,1),(2,1),(0,1)],
    [(14,1),(12,1),(12,1),(R,.5),(-3,.5),(R,.5),(7,.5),(4,.5),(4,.5),(R,.5),(7,.5),(9,.5),(7,.5)],
    [(-3,.5),(0,.5),(-5,1),(2,.5),(0,.5),(0,.5),(0,.5),(R,.5),(7,.5),(0,1),(7,1),(R,1)]]
# New water scene in dialogue with the nanbangzi of the jingju "You Hu".
RAIN = [
    [(R,1),(7,1),(9,.5),(7,.5),(4,1),(2,.75),(4,.25),(7,1),(4,2)],
    [(2,.5),(4,.5),(7,1.5),(9,.5),(12,1),(9,1),(7,.5),(4,.5),(2,2)],
    [(4,1.5),(2,.5),(0,1),(2,1),(4,.5),(7,.5),(9,1),(7,1),(R,1)],
    [(9,.5),(7,.5),(4,1),(2,1),(0,1),(-3,1),(0,2),(R,1)]]

# bpm, home MIDI, four phrase voices, melody and main/response section levels
PIECES = {
    "map": (66,55,["qin","flute","qin","flute"],MAP),
    "nezha": (108,65,["jinghu","flute","jinghu","flute"],SEA),
    "wukong": (122,62,["plucked","jinghu","plucked","jinghu"],FAN),
    "liangzhu": (73,67,["bow","flute","bow","flute"],WINGS),
    "xixiang": (68,48,["qin","qin","qin","qin"],QIN),
    "wjiapo": (96,64,["jinghu","jinghu","jinghu","bow"],TOKEN),
    "baishe": (76,64,["jinghu","flute","jinghu","flute"],RAIN),
}


def strike(stage, sec, beat, name, gain):
    stage.add(beat*sec,sound.hit(name),gain,{"big":.38,"cym":.6,"small":.67,"wood":.29,"rim":.53,"drum":.43}[name])


def strokes(key, bed, accent, sec):
    if key == "nezha":
        # Man changchui, four-beat repeat: kuang, qi, tai, qi. Small gong pickup.
        strike(bed,sec,31.5,"small",.17)
        for beat in range(32):
            step = beat % 4
            if step in (0,2): strike(bed,sec,beat,"small",.16)
            if step == 0: strike(bed,sec,beat,"big",.23)
            strike(bed,sec,beat,"cym",.105 if step%2 else .16)
            if step in (0,1,2): strike(accent,sec,beat,"drum",.36)
            if beat%8==6: strike(accent,sec,beat+.5,"cym",.3)
    elif key == "wukong":
        # Xiaoluo duotou: twelve beats of paired drum sticks and small-gong answers.
        for at in (0,16):
            for t in (0,1,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7,8,10):
                strike(bed,sec,at+t,"drum",.28 if t%1==0 else .19)
            for t in (3.5,4,5,5.5,6.5,7,9,10): strike(bed,sec,at+t,"small",.22)
            for t in (11,12,12.75,13.5,14,14.5): strike(accent,sec,at+t,"rim",.36)
            strike(accent,sec,at+15,"big",.36)
    else:
        for b in range(0,32,4):
            if key != "xixiang": strike(bed,sec,b,"wood",.17 if key=="wjiapo" else .075)
            if key=="wjiapo":
                strike(bed,sec,b+2,"drum",.17);strike(accent,sec,b+3.5,"rim",.23)
            if key in ("liangzhu","baishe") and b%8==4: strike(accent,sec,b+3,"small",.12)


def render(key):
    bpm,tonic,voices,parts = PIECES[key]
    sec = 60/bpm
    bed, accent = sound.Stage(32*sec,True), sound.Stage(32*sec,True)
    for bar,(instrument,line) in enumerate(zip(voices,parts)):
        start = bar*8
        transposition = -5 if key=="liangzhu" and bar%2 else 0
        phrase(bed,start,sec,phrase8(line),instrument,tonic+transposition,.65,
               .38 if bar%2==0 else .62)
        for j,degree in enumerate((0,7,2,7)):
            pitch = tonic+degree-12
            if key in ("map","xixiang"):
                bed.add((start+j*2+.16)*sec,qin(pitch,1.6),.09,.61)
            elif key in ("liangzhu","baishe"):
                bed.add((start+j*2+.10)*sec,sound.lute(pitch,.92,True),.19,.30)
            elif j%2 == 0:
                bed.add((start+j*2)*sec,sound.lute(pitch,.63,True),.27,.34)
        if key=="xixiang":
            for at,p in [(0,7),(3,12),(6,2)]:
                accent.add((start+at+.16)*sec,sound.dizi(tonic+p+12,sec*(.8 if at==3 else 1.35)),.30,.72)
        else:
            for j,n in enumerate((2,7,9,7)):
                at=start+1.5+j*1.5
                if key in ("nezha","wukong","wjiapo"):
                    accent.add(at*sec,sound.lute(tonic+12+n,.50),.24,.68)
                else:
                    accent.add(at*sec,qin(tonic+n,.94),.27,.70)
            if key in ("liangzhu","baishe"):
                accent.add((start+.14)*sec,sound.sheng(tonic-5,sec*2.3),.15,.43)
    strokes(key,bed,accent,sec)
    bed.write(key,.57 if key!="map" else .46,True)
    if key!="map": accent.write(key+"-accent",.31,True)


if __name__ == "__main__":
    for name in sys.argv[1:] or PIECES:
        render(name)
        print(name,flush=True)
    for i,step in enumerate((0,2,7,9)):
        note = sound.Stage(1.4)
        note.add(0,qin(60+step,1.39),.92,.39+i*.07)
        note.write("qin"+str(i),.64)
