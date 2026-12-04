"""Render two instrumental arrangements of the traditional Huangmei opera Dui Hua.

The vocal strains are identified in ../声音/黄梅戏配乐来源.md. Instrument synthesis,
orchestration, percussion, and the six stage cues are made here using NumPy.
Run without options to regenerate the two 44.1 kHz stereo beds. Supply --effects
to regenerate stage sound effects as well.
"""
from pathlib import Path
import wave
import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / '声音'
PI2 = 2*np.pi
random = np.random.default_rng(91422)


def clock(length):
    return np.arange(round(length*RATE), dtype=float)/RATE


def noise(n, width):
    src=random.normal(size=n+width-1)
    acc=np.concatenate(([0.], np.cumsum(src)))
    return (acc[width:]-acc[:-width])/np.sqrt(width)


def env(t, attack, release):
    return np.clip(t/attack,0,1)**.80 * np.clip((t[-1]-t)/release,0,1)**.9


def bowed(midi, length, gesture):
    t=clock(length+.045)
    pitch=440*2**((midi-69)/12)
    # Portamento/tail release, a changing vibrato width and a slight, irregular bow pressure.
    if gesture=='lean':
        scoop=-1.6*np.exp(-t/.075)
    elif gesture=='turn':
        scoop=.80*np.exp(-t/.05)-.43*np.exp(-((t-.09)/.034)**2)
    else:
        scoop=-.30*np.exp(-t/.028)
    vibrato=(.056+.105*(gesture!='dry'))*(1-np.exp(-t/.165))
    intonation=scoop + vibrato*np.sin(PI2*(5.35*t+.07*np.sin(PI2*1.4*t))+random.uniform(-.4,.4))
    intonation+=.016*np.sin(PI2*(1.37*t+random.random()))+.008*noise(len(t),1801)
    if gesture=='lean' and length>.7:
        intonation-=.42*np.clip((t-length+.11)/.15,0,1)**2
    instantaneous=pitch*2**(intonation/12)
    phase=PI2*np.cumsum(instantaneous)/RATE
    attack=.08 if gesture=='lean' else .034 if gesture=='turn' else .019
    gate=env(t,attack,min(.10,length*.28))
    bowpressure=.86+.10*np.sin(PI2*(t/max(length,.28)*.78-.08))+.023*np.sin(PI2*5.55*t)
    bowpressure*=1-.17*np.exp(-((t-.50*length)/.12)**2)*(length>1.25)
    y=np.zeros(len(t))
    for h in range(1,min(34,int(10000/pitch))+1):
        f=h*pitch
        body=.61+1.13*np.exp(-((f-1260)/480)**2)+.66*np.exp(-((f-2370)/620)**2)
        body+=.22*np.exp(-((f-4100)/950)**2)
        amp=body*(.84+.16*np.sin(h*.57)) / h**1.11
        press=.96+.04*np.sin(PI2*1.8*t+h*.18)
        y+=amp*press*np.sin(h*phase+.20*np.sin(h*1.15))
    grain=noise(len(t),2)-.65*noise(len(t),9)
    bownoise=grain*(.011+.045*np.exp(-t/.038))
    return (np.tanh(y*.78)+bownoise)*gate*bowpressure


def lute(midi, length=.72, low=False):
    t=clock(length);f0=440*2**((midi-69)/12);y=np.zeros(len(t))
    position=random.uniform(.16,.23)
    bend=f0*(t+.00035*(1-np.exp(-t/.018)))
    for k in range(1,min(28,int(10500/f0))+1):
        bridge=.7+.72*np.exp(-((k*f0-(690 if low else 1320))/540)**2)
        amp=np.sin(np.pi*k*position)*bridge/(k**1.16)
        decay=(.64 if low else .38)/(1+.14*k)
        y+=amp*np.sin(PI2*k*np.sqrt(1+.00010*k*k)*bend)*np.exp(-t/decay)
    nail=(noise(len(t),2)-.45*noise(len(t),14))*.06*np.exp(-t/.008)
    return (y+nail)*env(t,.002,.025)


def hit(kind, strength=1):
    length={'wood':.17,'rim':.095,'drum':.31,'small':1.06,'big':2.28,'cym':.63}[kind]
    t=clock(length)
    if kind in ('wood','rim','drum'):
        if kind=='drum':
            base=191*random.uniform(.95,1.08)
            phase=PI2*(base*t+10.5*(1-np.exp(-t/.037)))
            y=.84*np.sin(phase)*np.exp(-t/.055)+.41*np.sin(phase*1.62)*np.exp(-t/.036)
            y+=noise(len(t),4)*np.exp(-t/.031)*.44 + noise(len(t),19)*np.exp(-t/.044)*.18
        else:
            base=(791 if kind=='wood' else 1280)*random.uniform(.95,1.06)
            y=sum(a*np.sin(PI2*base*p*t)*np.exp(-t/d) for p,a,d in
                  [(1,.73,.032),(1.68,.50,.021),(2.79,.21,.009)])
            y+=noise(len(t),2)*.32*np.exp(-t/.012)
    else:
        # Paired inharmonic modes and gliding lower modes produce a blooming bronze attack.
        if kind=='small':base=560; pitch_change=.18; decay=.33
        elif kind=='big':base=145; pitch_change=-.22; decay=.90
        else:base=443;pitch_change=-.05;decay=.20
        g=.26 if kind=='big' else .13
        trajectory=base*(t+pitch_change*(t-g*(1-np.exp(-t/g))))
        y=np.zeros(len(t))
        modes=[(1,.61),(1.42,.32),(2.03,.45),(2.63,.33),(3.45,.24),(4.18,.27),
               (5.49,.18),(6.72,.17),(8.27,.09),(10.3,.07)]
        for j,(mode,amp) in enumerate(modes):
            modulation=1+.13*np.sin(PI2*(2.1+.67*j)*t)
            bloom=1-np.exp(-t/(.009+.012*(j<3)))
            y+=amp*modulation*bloom*np.exp(-t/(decay/(1+.12*j)))*np.sin(PI2*mode*trajectory+.19*j)
        y+=noise(len(t),2)*np.exp(-t/(.075 if kind=='cym' else .036))*(.50 if kind=='cym' else .19)
    return y*env(t,.0014,.018)*strength


class Stage:
    def __init__(self,seconds,loop=False):
        self.loop=loop
        self.samples=np.zeros((round(seconds*RATE),2),dtype=np.float64)

    def add(self,sec,y,level,pan=.5):
        n=len(self.samples);mono=y*level
        stereo=np.column_stack((mono*np.sqrt(1.0-pan),mono*np.sqrt(pan)))
        start=round(sec*RATE)%n; stop=min(n-start,len(y))
        self.samples[start:start+stop]+=stereo[:stop]
        if self.loop and stop<len(y):self.samples[:len(y)-stop]+=stereo[stop:]

    def write(self,name,peak,cyclic=False):
        # Short early reflections. Cyclic convolution carries the tail over the barline.
        a=self.samples.copy()
        for ms,level,cross in [(17,.080,True),(31,.065,False),(51,.045,True),(78,.025,True),(114,.015,False)]:
            n=round(RATE*ms/1000);wet=self.samples[:,::-1] if cross else self.samples
            if cyclic:a+=np.roll(wet,n,axis=0)*level
            else:a[n:]+=wet[:-n]*level
        if not cyclic:
            n=round(.016*RATE)
            a[-n:]*=np.linspace(1,0,n)[:,None]
        a*=peak/max(.0001,np.max(np.abs(a)))
        pcm=(a*32767).round().astype('<i2')
        with wave.open(str(OUT/(name+'.wav')),'wb') as w:
            w.setnchannels(2);w.setsampwidth(2);w.setframerate(RATE);w.writeframes(pcm.tobytes())


# Huangmei opera, Dui Hua from Da Zhu Cao. The following pitch/rhythm pairs
# encode the opening and the question-and-answer strains of the vocal line.
# Positive numbers are scale degrees; negative numbers lie in the lower octave.
# The arrangement never uses the published piano part or an existing recording.
OPENING = [
    [(5,.5), (2,1), (5,.5)],
    [(3,.5), (3,.25), (2,.25), (1,1)],
    [(3,.25), (3,.5), (2,.25), (1,.5), (2,.5)],
    [(3,.5), (1,.5), (2,1)],
    [(2,.5), (3,.25), (5,.25), (6,.25), (5,.25), (3,.25), (2,.25)],
    [(1,.5), (2,.25), (3,.25), (2,.25), (1,.25), (-6,.5)],
    [(-5,2)],
]
EXCHANGE = [
    [(5,.5), (3,.5), (5,.5), (3,.5)],
    [(2,.5), (3,.25), (2,.25), (1,1)],
    [(-6,.5), (-6,.25), (1,.25), (2,.5), (1,.25), (2,.25)],
    [(-6,.5), (-5,1.5)],
    [(5,.5), (3,.5), (2,.5), (5,.5)],
    [(3,.5), (3,.25), (2,.25), (1,1)],
    [(-6,.75), (1,.25), (2,.5), (1,.25), (2,.25)],
    [(-6,.5), (-5,1.5)],
    [(3,.5), (3,.25), (2,.25), (1,.25), (2,.25), (1,.25), (-6,.25)],
    [(-5,.5), (-6,1.5)],
    [(1,.75), (1,.25), (-3,.5), (-5,.5)],
    [(-5,.5), (-6,1.5)],
    [(3,.5), (3,.25), (2,.25), (1,.5), (2,.5)],
    [(-6,.5), (-5,1.5)],
]
STEPS = {1:0, 2:2, 3:4, 5:7, 6:9}


def tone(degree, tonic):
    return tonic + STEPS[abs(degree)] - (12 if degree<0 else 0)


def dizi(midi, length):
    t = clock(length+.028)
    frequency = 440*2**((midi-69)/12)
    pitch = -.21*np.exp(-t/.024) + .078*(1-np.exp(-t/.13))*np.sin(PI2*5.3*t)
    phase = PI2*np.cumsum(frequency*2**(pitch/12))/RATE
    breath = noise(len(t),7)*.023 + noise(len(t),2)*.013*np.exp(-t/.055)
    reed = (.74*np.sin(phase) + .27*np.sin(2*phase) + .19*np.sin(3*phase)
            + .13*np.sin(4*phase) + .09*np.sin(6*phase) + .034*np.sin(8*phase))
    shading = .90+.08*np.sin(1.8*np.pi*t/max(.15,length))
    return (reed*shading+breath)*env(t,.030,min(.105,.32*length))


def sheng(midi, length):
    t = clock(length)
    f = 440*2**((midi-69)/12)
    phase = PI2*f*t+.014*np.sin(PI2*4.8*t)
    pipes = sum((1 / n**1.48)*np.sin(n*phase) for n in [1,2,3,5,6,8])
    return pipes*env(t,min(.12,length/4),min(.19,length/3))*(.87+.07*np.sin(PI2*1.5*t))


def music(bridge):
    duration, beats, tonic = (25,48,65) if bridge else (30,32,62)
    sec = duration/beats
    canvas = Stage(duration,loop=True)

    def melody(start, bars, lead, level):
        beat = start
        for bar in bars:
            assert abs(sum(length for _,length in bar)-2)<1e-8
            for degree, length in bar:
                midi = tone(degree,tonic)
                hold = max(.06, length*sec*(.91 if length<.8 else .97))
                if lead=="dizi":
                    voice = dizi(midi+12, hold)
                else:
                    voice = bowed(midi, hold, "lean" if length>=.75 else "dry")
                canvas.add(beat*sec,voice,level*random.uniform(.94,1.03),
                           .59 if lead=="dizi" else .43)
                beat += length
        return beat

    def strike(beat, instrument, level):
        pan = {"drum":.38, "wood":.69, "rim":.60, "small":.71, "big":.33, "cym":.62}
        canvas.add(beat*sec,hit(instrument),level,pan[instrument])

    def pluck(beat, degree, level, lower=False):
        pitch = tone(degree,tonic) - (12 if lower else 0)
        canvas.add(beat*sec,lute(pitch,.80 if lower else .56,lower),level,.29 if lower else .65)

    if not bridge:
        # One bowed statement; let the bamboo flute take the answering phrase.
        melody(.5, OPENING, "bow", .71)
        melody(16.5, OPENING[:4], "bow", .69)
        melody(24.5, OPENING[4:], "dizi", .46)
        for b, key in [(0,-5),(4,1),(8,-6),(12,-5),(16,-5),(20,1),(24,-6),(28,-5)]:
            pluck(b,key,.29,True)
            pluck(b+1.55,2 if key==-5 else 3,.19)
            canvas.add((b+.06)*sec,sheng(tone(key,tonic)-12,1.6*sec),.092,.54)
        for b in (1,5,9,13,17,21,25,29): strike(b,"wood",.16)
        for b in (0,8,16,24): strike(b,"drum",.225)
        for b,ins,lvl in [(14.8,"rim",.12),(15.3,"small",.16),(30.25,"rim",.12),
                          (30.75,"drum",.17),(31.5,"small",.16)]: strike(b,ins,lvl)
        pluck(31,-5,.25)
    else:
        # Match the vocal exchange: bright flute calls and bowed lower answers.
        strike(0,"drum",.36); strike(.5,"small",.30); strike(1.5,"wood",.26)
        cursor=2
        for bars,lead in [(EXCHANGE[:2],"dizi"),(EXCHANGE[2:4],"bow"),
                          (EXCHANGE[4:6],"dizi"),(EXCHANGE[6:8],"bow"),
                          (EXCHANGE[8:10],"dizi"),(EXCHANGE[10:12],"bow"),
                          (EXCHANGE[12:],"dizi"),(EXCHANGE[:2],"dizi"),
                          (EXCHANGE[2:4],"bow"),(EXCHANGE[4:6],"dizi"),(EXCHANGE[6:8],"bow")]:
            cursor=melody(cursor,bars,lead,.55 if lead=="dizi" else .72)
        assert cursor==46
        for b in range(0,48,2):
            key = [-5,1,-6,-5][(b//2)%4]
            pluck(b+.04,key,.26,True)
            pluck(b+1.48,2 if key==-5 else 3,.24)
            strike(b,"drum",.20 if b%8 else .31)
            strike(b+1,"wood",.30)
            if b%8==6:
                strike(b+1.5,"rim",.16); strike(b+1.75,"rim",.14)
            if b%8==2:
                canvas.add((b+.05)*sec,sheng(tone(key,tonic)-12,1.35*sec),.102,.52)
        for b,ins,lvl in [(0,"big",.30),(9.5,"small",.19),(17.5,"small",.24),
                          (25.5,"small",.22),(29.5,"cym",.16),(37.5,"small",.24),
                          (45.5,"small",.22),(46.5,"rim",.18),(47,"cym",.17),
                          (47.5,"small",.24)]: strike(b,ins,lvl)
    canvas.write("bridge" if bridge else "river",.69,True)


def fx():
    w=Stage(.30);w.add(0,hit('wood'),1);w.write('wood',.72)
    w=Stage(.92);t=clock(.87)
    spark=np.sin(PI2*1220*t)*np.exp(-t/.16)+.42*np.sin(PI2*2432*t)*np.exp(-t/.23)
    spark+=noise(len(t),3)*.12*np.exp(-t/.035);w.add(.008,spark*env(t,.003,.02),.75,.58)
    w.add(.117,lute(86,.61),.32,.43);w.write('light',.64)
    w=Stage(1.04);t=clock(.90)
    body=(noise(len(t),26)*.56+noise(len(t),5)*.29)*np.exp(-t/.16)*env(t,.020,.06)
    w.add(.015,body,.47,.46)
    for j in range(13):
        d=random.uniform(.035,.13);t=clock(d);f=random.uniform(520,1470)
        bubble=np.sin(PI2*f*(t+.70*t*t/d))*np.exp(-t/(d*.24))*env(t,.003,.014)
        w.add(.04+j*.031+random.uniform(0,.02),bubble,.25*(1-j/17),random.uniform(.30,.72))
    w.write('water',.64)
    w=Stage(.88)
    for offset,g,base in [(0,1,1567),(.112,.55,1880),(.207,.28,1719),(.263,.13,1612)]:
        t=clock(.48);s=sum(a*np.sin(PI2*base*r*t)*np.exp(-t/k) for a,r,k in [(1,1,.102),(.72,1.64,.070),(.5,2.29,.044)])
        w.add(offset,s*env(t,.0016,.018),g, .50+offset*.32)
    w.write('coin',.65)
    w=Stage(2.40);w.add(0,hit('big'),1,.48);w.write('gong',.71)
    w=Stage(2.95)
    for b,k,v in [(0,'rim',.42),(.095,'drum',.51),(.23,'small',.44),(.46,'rim',.32),(.59,'drum',.5),(.74,'big',.86),(.75,'cym',.32)]:
        w.add(b,hit(k),v,.42 if k in ('drum','rim') else .56)
    for b,m in [(.1,69),(.23,74),(.47,78),(.74,81)]:w.add(b,lute(m,.95),.37,.67)
    w.write('finish',.73)


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--effects",action="store_true")
    args=parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True)
    music(False);music(True)
    if args.effects:fx()
