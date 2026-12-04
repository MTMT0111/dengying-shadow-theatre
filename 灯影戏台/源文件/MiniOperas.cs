using System;
using System.Drawing;
using System.Drawing.Drawing2D;

namespace DengYing
{
    // Both wrist positions are in 1600 x 900 stage coordinates, just like the feet.
    public delegate void OperaActor(Graphics g, int which, float footX, float footY,
        float height, float leanDegrees, bool mirror, PointF frontWrist, PointF rearWrist);

    public sealed class MiniOperas
    {
        public int Id { get; private set; }
        public int Act { get; private set; }
        public int Beat { get; private set; }
        public int GesturePhase { get; private set; }
        public int Part { get; private set; }
        public float Elapsed { get; private set; }
        public float Fill { get; private set; }
        public bool Ready
        {
            get { return Fill >= .9999f && (Id != 0 || GesturePhase != 1 || CrestOpen); }
        }
        public bool Complete { get; private set; }
        public PointF Handle { get; private set; }
        public PointF Target { get; private set; }
        public event Action<string> Cue;
        public StageJourney Journey { get; private set; }
        public OperaObject ObjectPainter { get; set; }
        public float Camera { get { return Journey.IsField ? Journey.Camera : 0f; } }

        private const int BeatsPerAct = 4;
        private bool pointerHeld, keyHeld, finishing;
        private PointF pointer, companion;
        private float age, rest, flash, miss, cooldown, keyboardTravel;
        private int lastNote, ringingPitch;
        private float ringLeft;
        private static readonly Color Gold = Color.FromArgb(255, 228, 155, 61);
        private static readonly Color Ink = Color.FromArgb(255, 71, 43, 29);
        private static readonly Color Jade = Color.FromArgb(255, 54, 133, 121);
        private static readonly Color Red = Color.FromArgb(255, 176, 62, 42);
        private static readonly Color Pale = Color.FromArgb(255, 255, 235, 172);
        private static readonly string[] Qin = { "qin0", "qin1", "qin2", "qin3" };
        private static readonly int[] PhraseStart = { 0, 2, 1, 3 };
        private static readonly int[] PhraseWalk = { 0, 2, 1, 3, 1, 0 };

        public MiniOperas(int id)
        {
            if (id < 0 || id > 5) throw new ArgumentOutOfRangeException("id");
            Id = id;
            Journey = new StageJourney(id,Sound);
            Reset();
        }

        public void Reset()
        {
            Journey.Reset();
            Act = Beat = GesturePhase = Part = 0;
            Elapsed = age = rest = flash = miss = cooldown = keyboardTravel = Fill = 0;
            Complete = finishing = pointerHeld = keyHeld = false;
            lastNote = ringingPitch = -1;
            ringLeft = 0f;
            Handle = pointer = P(690, 508);
            companion = P(754, 542);
            Target = Destination();
        }

        public void CancelPointer()
        {
            Journey.Cancel();
            pointerHeld = keyHeld = false;
            pointer = Handle;
        }

        public void PointerDown(float x, float y)
        {
            if (!Valid(x) || !Valid(y)) return;
            if (Journey.IsField) { Journey.PointerDown(x,y); return; }
            pointer = StagePoint(x, y);
            pointerHeld = true;
            keyboardTravel = 0;
        }

        public void PointerMove(float x, float y)
        {
            if (Journey.IsField) { if(Valid(x)&&Valid(y))Journey.PointerMove(x,y);return; }
            if (pointerHeld && Valid(x) && Valid(y)) pointer = StagePoint(x, y);
        }

        public void Secondary(float x,float y)
        {
            if(Valid(x) && Valid(y) && Journey.IsField) Journey.Secondary(x,y);
        }

        public void PointerUp(float x, float y)
        {
            if(Journey.IsField){Journey.PointerUp();return;}
            if (!pointerHeld) return;
            PointerMove(x, y);
            pointerHeld = false;
            if (!keyHeld) LetGo(Id == 3 ? pointer : Handle);
        }

        public void Update(float dt, int x, int y, bool held)
        {
            if (!Valid(dt) || dt <= 0f) return;
            if (Journey.IsField)
            {
                Elapsed += Math.Min(dt,.5f);
                Journey.Update(dt, Math.Sign(x), Math.Sign(y), held);
                Act = Journey.Scene;
                if (Id!=3 && Id!=4)
                {
                    Beat=Journey.Moment; GesturePhase=Journey.Moment; Part=Journey.Defeated;
                    Complete=Journey.Won;
                    Handle=Journey.Front;
                    Target=P(Journey.FocusX-Camera,StageJourney.Floor-140);
                }
                else if(!Journey.IsField) {keyHeld=held;pointerHeld=false;}
                return;
            }
            bool released = keyHeld && !held && !pointerHeld;
            keyHeld = held;
            if (released) LetGo(Handle);
            int sx = Math.Sign(x), sy = Math.Sign(y);
            // Bound exceptional delays after suspend. The host freezes its game clock in pause.
            float remaining = Math.Min(dt, 0.5f);
            while (remaining > 0.000001f)
            {
                float h = Math.Min(1f / 60f, remaining);
                Tick(h, sx, sy);
                remaining -= h;
            }
        }

        private void Tick(float dt, int x, int y)
        {
            Elapsed += dt;
            ringLeft = Math.Max(0f, ringLeft-dt);
            flash = Math.Max(0f, flash - dt);
            miss = Math.Max(0f, miss - dt);
            cooldown = Math.Max(0f, cooldown - dt);
            if (Complete) return;
            if (rest > 0f)
            {
                rest -= dt;
                if (rest <= 0f && finishing) { Complete = true; Sound("finish"); }
                return;
            }
            age += dt;
            if (pointerHeld)
                Handle = Approach(Handle, pointer, 565f * dt);
            else if (x != 0 || y != 0)
            {
                keyboardTravel = Math.Min(1f, keyboardTravel + dt * 3.0f);
                float speed = (300f + 135f * keyboardTravel) * (x != 0 && y != 0 ? .7071f : 1f);
                Handle = StagePoint(Handle.X + x * speed * dt, Handle.Y + y * speed * dt);
            }
            else keyboardTravel = 0f;
            PointF mate = PartnerFor(Handle);
            companion = Approach(companion, mate, (210 + 22 * Act) * dt);
            Target = Destination();
            switch (Id)
            {
                case 0: Wave(dt); break;
                case 1: Fan(dt); break;
                case 2: Wings(dt); break;
                case 3: Strings(dt); break;
                case 4: Token(dt); break;
                case 5: Rain(dt); break;
            }
        }

        private bool Held { get { return pointerHeld || keyHeld; } }
        private bool CrestOpen { get { return Act == 0 || S(Elapsed * (1.85f + .22f * Act) + Beat) > -.35f; } }
        private PointF Ember
        {
            get { return P(480 + (Elapsed * (92 + 14 * Act) + Beat * 119) % 595,
                485 + 57 * S(Elapsed * 1.20f + Beat)); }
        }

        private void Work(float dt, bool right, float seconds)
        {
            if (Held && right) Fill = Math.Min(1f, Fill + dt / seconds);
            else if (Held && !right) Fill = Math.Max(0f, Fill - dt * .13f);
        }

        private bool Near(float radius) { return Dist(Handle, Target) <= radius; }

        private void Wave(float dt)
        {
            if (GesturePhase == 0)
            {
                Work(dt, Near(67), 1.40f);
                if (Ready) Phase(1, "water");
            }
            else if (GesturePhase == 1)
                Work(dt, Near(57), 1.96f);
            else
            {
                Work(dt, Near(61), 1.15f);
                if (Ready) FinishBeat("water");
            }
        }

        private void Fan(float dt)
        {
            if (Act > 0 && Held && !Near(63) && cooldown <= 0f && Dist(Handle, Ember) < 29f)
            {
                // The glowing ember is the actual collision body. A step back costs only
                // the local stroke; completed fan strokes remain in place.
                float side = Handle.X < Ember.X ? -1 : 1;
                Handle = StagePoint(Handle.X + 24 * side, Handle.Y - 12);
                Fill = Math.Max(0, Fill - .22f);
                miss = .58f; cooldown = .8f;
                Sound("wood");
            }
            if (GesturePhase == 0)
            {
                Work(dt, Near(66), 1.45f);
                if (Ready) Phase(1, "wood");
            }
            else if (GesturePhase == 1)
            {
                Work(dt, Near(58), .49f);
                if (!Ready) return;
                Part++;
                if (Part >= 3 + Act)
                {
                    if (Act == 2) Phase(2, "water"); else FinishBeat("water");
                }
                else StrokeCue("wood");
            }
            else
            {
                Work(dt, Near(64), 1.1f);
                if (Ready) FinishBeat("water");
            }
        }

        private void Wings(float dt)
        {
            bool formation = Dist(companion, PartnerFor(Target)) < 68f;
            Work(dt, Near(65f) && formation, GesturePhase == 0 ? 1.35f : 1.2f);
            if (!Ready) return;
            if (GesturePhase == 0) Phase(1, "light");
            else if (Part < 1 + (Act == 2 ? 1 : 0)) { Part++; StrokeCue("light"); }
            else FinishBeat("light");
        }

        private const float NoteSpan = .84f;
        private int PhraseLength { get { return 2 + Act; } }
        private int Tone(int index)
        {
            // The folding phrase changes shape across rounds, including repeated notes.
            return (PhraseStart[Beat] + PhraseWalk[(index + Act) % PhraseWalk.Length] + (Beat % 2) * index) % 4;
        }

        private int CurrentNote
        {
            get
            {
                int i = (int)Math.Floor((age - .48f) / NoteSpan);
                return age >= .48f && i >= 0 && i < PhraseLength ? i : -1;
            }
        }

        private void Strings(float dt)
        {
            if (GesturePhase == 0)
            {
                int n = CurrentNote;
                if (n >= 0 && n != lastNote)
                {
                    lastNote = n;
                    Pluck(Tone(n));
                }
                if (age >= .8f + PhraseLength * NoteSpan) Phase(1, null);
            }
            else if (Held && Near(66)) Fill = Math.Min(1f, Fill + dt * 4f);
            else Fill = 0f;
        }

        private void Token(float dt)
        {
            if (GesturePhase == 0)
            {
                Work(dt, Near(70), 1.42f);
                if (Ready) Phase(1, "coin");
            }
            else if (GesturePhase == 1)
            {
                Work(dt, Near(63), 1.03f);
                // A wrong choice is detected when the player actually hands the object over.
            }
            else if (GesturePhase == 2)
            {
                Work(dt, Near(71), 1.22f);
                if (Ready)
                {
                    if (Act == 2) Phase(3, "wood"); else FinishBeat("coin");
                }
            }
            else
            {
                Work(dt, Near(62), .98f);
                if (Ready) FinishBeat("coin");
            }
        }

        private void Rain(float dt)
        {
            if (GesturePhase == 0)
            {
                Work(dt, Near(69), 1.12f);
                if (Ready) Phase(1, "wood");
            }
            else if (GesturePhase == 1)
            {
                Work(dt, Sheltered() && Math.Abs(Handle.Y-Target.Y) < 55f, 1.32f);
                if (!Ready) return;
                if (Part < 1 + (Act == 2 ? 1 : 0)) { Part++; StrokeCue("water"); }
                else Phase(2, "light");
            }
            else Work(dt, Near(64), 1.05f);
        }

        private void LetGo(PointF at)
        {
            if (Complete || finishing || rest > 0f || cooldown > 0f) return;
            if (Id == 3 && GesturePhase == 1)
            {
                int chosen = NearestString(at);
                if (chosen < 0) return;
                if (chosen == Tone(Part))
                {
                    Pluck(chosen); flash = .45f; cooldown = .21f; age = 0f; Fill = 0f;
                    if (++Part >= PhraseLength) FinishBeat("light");
                }
                else
                {
                    miss = .72f; lastNote = -1;
                    // The answer already given survives the replay; the whole phrase is heard again.
                    int answered = Part; Phase(0, null); Part = answered;
                }
                Target = Destination();
                return;
            }
            if (Id == 4 && GesturePhase == 1)
            {
                int chosen = NearestToken(at);
                if (chosen >= 0 && chosen != ChosenToken)
                {
                    miss = .68f; Fill = 0f; Sound("wood"); return;
                }
            }
            if (Id == 0 && GesturePhase == 1 && Fill >= .9999f && !CrestOpen)
            {
                // The foam briefly covers the wave eye. The charged ring stays in hand.
                miss = .48f; return;
            }
            if (!Ready || Dist(at,Target) > 79) return;
            if (Id == 0 && GesturePhase == 1)
            {
                if (Act > 0) Phase(2,"wood"); else FinishBeat("water");
            }
            else if (Id == 4 && GesturePhase == 1) Phase(2,"coin");
            else if (Id == 5 && GesturePhase == 2) FinishBeat("light");
        }

        private void StrokeCue(string cue)
        {
            Fill = 0f; age = 0f; flash = .38f; Sound(cue); Target = Destination();
        }

        private void Phase(int next, string cue)
        {
            int keep = Id == 3 ? Part : 0;
            GesturePhase = next; Part = keep;
            Fill = 0f; age = 0f; flash = .42f;
            Sound(cue); Target = Destination();
        }

        private void FinishBeat(string cue)
        {
            Sound(cue); Fill = 0f; flash = .85f; lastNote = -1;
            if (Act == 2 && Beat == BeatsPerAct - 1) { finishing = true; rest = 1.30f; return; }
            Beat++;
            if (Beat == BeatsPerAct) { Beat = 0; Act++; rest = 1.36f; Sound("gong"); Journey.LegacyEntrance(Act); }
            else rest = .83f;
            GesturePhase = 0; Part = 0; age = 0f; Target = Destination();
        }

        private void Sound(string cue)
        {
            if (cue != null && Cue != null) Cue(cue);
        }

        private void Pluck(int tone)
        {
            ringingPitch=tone;
            ringLeft=.56f;
            Sound(Qin[tone]);
        }

        private PointF Destination()
        {
            float t = Elapsed, side = Beat % 2 == 0 ? 1f : -1f;
            switch (Id)
            {
                case 0:
                    if (GesturePhase == 0) return P(570 + ((Beat + Act) % 4) * 125, 558 + 28 * S(t * 1.32f + Beat));
                    if (GesturePhase == 1) return P(685 + ((Beat * 3 + Act) % 4) * 115 + (22 + Act * 8) * S(t * 1.63f),
                        398 + ((Beat + Act) % 3) * 42 + 22 * S(t * 1.27f+.3f));
                    return P(side > 0 ? 1065 : 526, 508 + 19 * S(t));
                case 1:
                    if (GesturePhase == 0) return P(535 + ((Beat + Act) % 3) * 206, 536 - ((Beat + Act) % 2) * 80);
                    if (GesturePhase == 1) return P((Part % 2 == 0 ? 644 : 934) + side * 24,
                        394 + ((Beat + Act) % 3) * 46 + (Part % 2) * 20);
                    return P(1005 - Beat * 57, 548);
                case 2:
                    int flower = GesturePhase == 0 ? 0 : Part + 1;
                    return P(555 + ((Beat + 2 * flower + Act) % 5) * 101 + 16 * S(t * .87f + flower),
                        354 + ((Beat * 2 + flower + Act) % 3) * 81 + 13 * S(t * .73f + Beat));
                case 3: return StringAt(Tone(Math.Min(Part, PhraseLength - 1)));
                case 4:
                    if (GesturePhase == 0) return P(535 + (Beat % 2) * 40, 426);
                    if (GesturePhase == 1) return TokenAt(ChosenToken);
                    if (GesturePhase == 2) return P(1000,449);
                    return P(784,378);
                default:
                    if (GesturePhase == 0) return P(742 + (Beat % 2) * 102, 496);
                    if (GesturePhase == 2) return P(914 + (Beat % 2) * 93, 457 - Act * 14);
                    PointF face = Passenger();
                    // To shelter a face in slanting rain, the ribs must lead into the wind.
                    return P(face.X - RainSlope * 94f + 9f,face.Y-18);
            }
        }

        private float RainSlope
        {
            get { return (Act == 0 ? .08f : .31f + .11f * Act + .07f * S(Elapsed * .72f)) *
                (Beat % 2 == 0 ? 1f : -1f); }
        }

        private PointF Passenger()
        {
            return P(645 + ((Beat + Part * 2 + Act) % 4) * 105 + 22 * S(Elapsed * .82f + Part),
                384 + ((Beat + Part) % 2) * 52 + 12 * S(Elapsed * 1.12f));
        }

        private bool Sheltered()
        {
            PointF face=Passenger();
            float fall=face.Y-(Handle.Y-76f);
            return fall>24 && fall<148 && Math.Abs(face.X-(Handle.X-9f+RainSlope*fall))<59f;
        }

        private PointF PartnerFor(PointF lead)
        {
            if (Act == 1) return P(1600 - lead.X, 908 - lead.Y);
            if (Act == 2 && GesturePhase == 1) return P(lead.X - 51, lead.Y - 27);
            return P(lead.X + 80, lead.Y + 42);
        }

        private int ChosenToken { get { return (Act + Beat * 2 + 1) % 3; } }
        private int Clue { get { return (Beat + Act) % 3; } }
        private int TokenMark(int i) { return (Clue + i - ChosenToken + 3) % 3; }
        private static PointF TokenAt(int i) { return P(653 + i * 132, 534); }
        private static PointF StringAt(int i) { return P(589 + i * 134, 517); }
        private static int NearestString(PointF at)
        {
            for (int i=0;i<4;i++) if (Dist(at,StringAt(i))<68) return i;
            return -1;
        }
        private static int NearestToken(PointF at)
        {
            for (int i=0;i<3;i++) if (Dist(at,TokenAt(i))<67) return i;
            return -1;
        }

        private static bool Valid(float f) { return !float.IsInfinity(f) && !float.IsNaN(f); }
        private static PointF P(float x,float y){ return new PointF(x,y); }
        private static float S(float x){ return (float)Math.Sin(x); }
        private static float Dist(PointF a,PointF b){ float x=a.X-b.X,y=a.Y-b.Y;return (float)Math.Sqrt(x*x+y*y); }
        private static PointF Approach(PointF a,PointF b,float amount)
        {
            float d=Dist(a,b);
            if(d<=amount || d<.001f)return b;
            return P(a.X+(b.X-a.X)*amount/d,a.Y+(b.Y-a.Y)*amount/d);
        }
        private static PointF StagePoint(float x,float y){return P(Math.Max(315,Math.Min(1280,x)),Math.Max(240,Math.Min(685,y)));}
        private struct Pose
        {
            public float X,Y,H,Lean;
            public PointF Front,Rear;
        }

        private Pose Silhouette(bool other)
        {
            float x = other ? 1133 : 510, y = 710, height = other ? 335 : 365;
            if (Id == 0 || Id == 1 || Id == 5)
            {
                if (!other) x = Math.Max(428, Math.Min(941, Handle.X - 112));
                else if (Id == 5 && GesturePhase == 1)
                {
                    PointF face=Passenger();
                    x=face.X+23; y=face.Y+height*.90f;
                }
            }
            if (Id == 2) { x = other ? 1129 : 471; y = 708; height = 325; }
            if (Id == 3) { x = other ? 1137 : 520; height = other ? 317 : 349; }
            if (Id == 4 && !other) x = 450 + Math.Min(285, Math.Max(0,Handle.X-535)) * .72f;
            if (Id == 0 && !other) y += 12*S(Elapsed*1.6f) - 19*Fill;
            if (Id == 1 && GesturePhase == 0 && !other) y += 17*Fill;
            float side=other ? -1 : 1;
            PointF shoulder=P(x+side*8,y-height*.70f);
            PointF wish=other ? P(x-99,y-height*.50f+9*S(Elapsed*1.35f)) : Handle;
            if(Id==3 && other && GesturePhase==0)wish=P(x-121,y-height*.56f-18*S(Elapsed*4));
            if(Id==4 && other && GesturePhase>=2)wish=P(x-145,y-height*.68f);
            if(Id==5 && other && GesturePhase==2)wish=Target;
            if (Complete) wish=P(x+side*54,y-height*.44f);
            Pose result=new Pose();
            result.X=x;result.Y=y;result.H=height;
            result.Front=Approach(shoulder,wish,height*.42f);
            result.Rear=Approach(shoulder,P(x+side*(50+15*S(Elapsed*1.3f)),y-height*.43f),height*.37f);
            result.Lean=side*(2.2f*S(Elapsed*1.3f+(other?1:0))+(other?0:4*Fill));
            return result;
        }

        public void Draw(Graphics g, OperaActor drawActor)
        {
            if (g==null) throw new ArgumentNullException("g");
            if (Journey.IsField) { Journey.Draw(g,drawActor,ObjectPainter);return; }
            GraphicsState saved=g.Save();
            try
            {
                g.SmoothingMode=SmoothingMode.AntiAlias;
                Pose one=Silhouette(false), two=Silhouette(true);
                switch(Id)
                {
                    case 0: PaintSea(g);break;
                    case 1: PaintFire(g);break;
                    case 2: PaintGarden(g);break;
                    case 3: PaintQinStand(g);PaintQin(g,one);break;
                    case 5: PaintRain(g);break;
                }
                if (drawActor!=null)
                {
                    Actor(g,drawActor,1,two);
                    Actor(g,drawActor,0,one);
                }
                switch(Id)
                {
                    case 0: PaintRing(g,one);break;
                    case 1: PaintFan(g,one);break;
                    case 2: PaintWings(g,one,two);break;
                    case 4: PaintTokens(g,one,two);break;
                    case 5: PaintUmbrella(g,one);break;
                }
                if (flash>0 || Complete)
                {
                    PointF at=Complete ? P(820,397) : Target;float t=Complete ? Elapsed*.22f : (1-Math.Min(1,flash/.7f));
                    for(int i=0;i<5;i++)
                    {
                        float angle=t*1.3f+i*1.2566f;float spread=15+45*t%57;
                        Spark(g,P(at.X+(float)Math.Cos(angle)*spread,at.Y+S(angle)*spread*.65f),3,130,Gold);
                    }
                }
            }
            finally {g.Restore(saved);}
        }

        private void Actor(Graphics g,OperaActor paint,int which,Pose pose)
        {
            paint(g,which,pose.X,pose.Y,pose.H,pose.Lean,false,pose.Front,pose.Rear);
        }

        private static void Curve(Graphics g,Color color,float width,PointF a,PointF b,PointF c,PointF d)
        {
            using(var pen=new Pen(color,width)){pen.StartCap=pen.EndCap=LineCap.Round;g.DrawBezier(pen,a,b,c,d);}
        }

        private static void Orb(Graphics g,Color color,PointF p,float r)
        {
            using(var brush=new SolidBrush(color))g.FillEllipse(brush,p.X-r,p.Y-r,2*r,2*r);
        }

        private static void Spark(Graphics g,PointF p,float r,int alpha,Color color)
        {
            using(var b=new SolidBrush(Color.FromArgb(alpha,color)))
                g.FillPolygon(b,new[]{P(p.X,p.Y-1.7f*r),P(p.X+r,p.Y),P(p.X,p.Y+1.7f*r),P(p.X-r,p.Y)});
        }

        private void Contact(Graphics g,PointF p,float size,Color color,bool guide)
        {
            if(Complete)return;
            float strength=guide ? .5f+.5f*S(Elapsed*3.4f) : 0;
            float r=size+3*strength;
            using(var outer=new Pen(Color.FromArgb(guide?145:78,Ink),3.8f))
            using(var mark=new Pen(Color.FromArgb(guide?230:115,color),2f))
            {
                for(int j=0;j<3;j++)
                {
                    float a=Elapsed*15+j*120;
                    g.DrawArc(outer,p.X-r,p.Y-r,r*2,r*2,a,33);
                    g.DrawArc(mark,p.X-r,p.Y-r,r*2,r*2,a,33);
                }
                if(guide && Fill>0f)
                {
                    mark.Color=Color.FromArgb(245,Pale); mark.Width=4f;
                    g.DrawArc(mark,p.X-r-3,p.Y-r-3,(r+3)*2,(r+3)*2,-90,Math.Max(1,Fill*359));
                }
            }
        }

        private void PaintSea(Graphics g)
        {
            for(int band=0;band<3;band++)
            {
                float y=592+band*32, move=Elapsed*(15+3*band);
                for(int i=0;i<8;i++)
                {
                    float x=330+i*145-(move%145), crest=y+11*S(Elapsed*1.25f+i*.9f);
                    Curve(g,Color.FromArgb(103+band*16,Jade),3+band,P(x,crest),P(x+37,crest+18),P(x+53,crest-37),P(x+91,crest-21));
                    Curve(g,Color.FromArgb(162,Pale),1.8f,P(x+38,crest),P(x+70,crest-29),P(x+87,crest-28),P(x+96,crest-14));
                }
            }
            PointF eye=Target;
            if(GesturePhase==0)
            {
                Curve(g,Color.FromArgb(204,Jade),5,P(eye.X-43,eye.Y+11),P(eye.X-15,eye.Y-15),P(eye.X+20,eye.Y-15),P(eye.X+44,eye.Y+8));
            }
            else
            {
                using(var p=new Pen(Color.FromArgb(209,Jade),4))
                    for(int i=0;i<3;i++)g.DrawArc(p,eye.X-15-i*10,eye.Y-11-i*6,30+20*i,22+12*i,-Elapsed*44+i*39,212);
            }
            Contact(g,eye,GesturePhase==1?41:28,Pale,true);
            if(GesturePhase==1 && Act>0)
            {
                if(CrestOpen)Spark(g,eye,6+2*S(Elapsed*4),228,Pale);
                else Curve(g,Color.FromArgb(215,Jade),8,P(eye.X-23,eye.Y+4),P(eye.X-8,eye.Y-14),P(eye.X+6,eye.Y+14),P(eye.X+24,eye.Y-4));
            }
        }

        private void PaintRing(Graphics g,Pose one)
        {
            PointF hand=one.Front, ring=Handle;
            Curve(g,Color.FromArgb(208,Red),5.5f,hand,P(hand.X+48,hand.Y-29),P(ring.X-32,ring.Y+32),ring);
            float rx=29+6*Fill, ry=17+12*Fill;
            using(var edge=new Pen(Ink,7.5f))
            using(var metal=new Pen(Gold,4.5f))
            using(var shine=new Pen(Pale,1.8f))
            {
                g.DrawEllipse(edge,ring.X-rx,ring.Y-ry,rx*2,ry*2);
                g.DrawEllipse(metal,ring.X-rx,ring.Y-ry,rx*2,ry*2);
                g.DrawArc(shine,ring.X-rx,ring.Y-ry,rx*2,ry*2,-155,78);
            }
            if(GesturePhase==2)Curve(g,Color.FromArgb(160,Jade),2.5f,ring,P(ring.X+36,ring.Y+42),P(ring.X-58,ring.Y+59),P(ring.X-13,ring.Y+84));
            if(miss>0)Spark(g,P(ring.X,ring.Y-ry-9),6,200,Red);
        }

        private void PaintFire(Graphics g)
        {
            for(int i=0;i<8;i++)
            {
                float x=518+i*85,y=614+12*S(Elapsed*.6f+i), h=(61+19*S(Elapsed*3+i))*((GesturePhase==1)?(1f-.11f*Part):1f);
                if (Complete) h*=.24f;
                using(var path=new GraphicsPath())
                {
                    path.AddBezier(P(x-20,y),P(x-30,y-h*.40f),P(x-2,y-h*.4f),P(x-2,y-h));
                    path.AddBezier(P(x-2,y-h),P(x+30,y-h*.64f),P(x+26,y-15),P(x+11,y));
                    path.CloseFigure();
                    using(var b=new SolidBrush(Color.FromArgb(156,184,73,41)))g.FillPath(b,path);
                    using(var pen=new Pen(Color.FromArgb(175,Gold),1.4f))g.DrawPath(pen,path);
                }
            }
            if(GesturePhase==0)
            {
                var t=Target;
                // The still pocket is readable against a moving current of falling embers.
                Curve(g,Color.FromArgb(165,Jade),3,P(t.X-55,t.Y+23),P(t.X-65,t.Y-28),P(t.X+48,t.Y-40),P(t.X+64,t.Y+12));
                for(int i=0;i<16;i++)
                {
                    float x=370+(Elapsed*(48+i%3*16)+71*i)%846;
                    float y=356+(i*59)%201+11*S(Elapsed*2+i);
                    if(Dist(P(x,y),t)>84)Spark(g,P(x,y),2+(i%3),148,Gold);
                }
            }
            else if(GesturePhase==1)
            {
                PointF t=Target; float sign=Part%2==0 ? 1:-1;
                for(int i=0;i<3;i++)Curve(g,Color.FromArgb(155-i*22,Jade),2.2f,P(t.X+sign*131,t.Y+14*i),
                    P(t.X+sign*74,t.Y-30+i*11),P(t.X+sign*39,t.Y+25+i*9),P(t.X,t.Y+i*5));
            }
            if(Act>0)
            {
                PointF hot=Ember;
                Curve(g,Color.FromArgb(148,Red),5,P(hot.X-39,hot.Y+11),P(hot.X-25,hot.Y-3),P(hot.X-15,hot.Y+4),hot);
                Orb(g,Color.FromArgb(185,Red),hot,13); Spark(g,hot,7,245,Pale);
                if(miss>0)Spark(g,Handle,10,220,Red);
            }
            Contact(g,Target,GesturePhase==0?36:27,Pale,true);
        }

        private void PaintFan(Graphics g,Pose one)
        {
            PointF hand=one.Front;
            float dx=Handle.X-hand.X,dy=Handle.Y-hand.Y;
            float angle=(float)(Math.Atan2(dy,dx)*180/Math.PI);
            if(Math.Abs(dx)+Math.Abs(dy)<7) angle=-35+16*S(Elapsed*1.9f);
            GraphicsState save=g.Save();
            try
            {
                g.TranslateTransform(hand.X,hand.Y);g.RotateTransform(angle);
                using(var shape=new GraphicsPath())
                {
                    shape.AddBezier(P(12,0),P(33,-25),P(73,-51),P(120,-27));
                    shape.AddBezier(P(120,-27),P(108,-8),P(136,-8),P(143,-4));
                    shape.AddBezier(P(143,-4),P(117,18),P(67,43),P(12,0));
                    using(var b=new SolidBrush(Color.FromArgb(218,83,142,95)))g.FillPath(b,shape);
                    using(var outline=new Pen(Ink,2.6f))g.DrawPath(outline,shape);
                }
                using(var rib=new Pen(Gold,2.1f))
                {
                    g.DrawLine(rib,0,0,139,-4);
                    for(int i=0;i<5;i++){float x=28+i*16;g.DrawLine(rib,x,0,x+18,-16-i%3*3);g.DrawLine(rib,x,0,x+14,13+i%3*3);}
                }
            }finally{g.Restore(save);}
            Spark(g,Handle,4,220,Pale);
        }

        private void Flower(Graphics g,PointF p,float scale,Color tone)
        {
            using(var b=new SolidBrush(Color.FromArgb(200,tone)))
            using(var edge=new Pen(Color.FromArgb(153,Ink),1.5f))
            {
                for(int i=0;i<5;i++)
                {
                    float a=i*1.2566f-1.55f;
                    float x=p.X+(float)Math.Cos(a)*12*scale, y=p.Y+S(a)*12*scale;
                    var oval=new RectangleF(x-9*scale,y-8*scale,18*scale,16*scale);
                    g.FillEllipse(b,oval);g.DrawEllipse(edge,oval);
                }
            }
            Orb(g,Gold,p,5*scale);
        }

        private void PaintGarden(Graphics g)
        {
            PointF p=Target,q=PartnerFor(p);
            foreach(PointF f in new[]{p,q})
            {
                Curve(g,Color.FromArgb(99,Jade),2.2f,P(f.X,f.Y+128),P(f.X+6,f.Y+86),P(f.X-19,f.Y+60),f);
                Flower(g,f,1.16f,f==p?Red:Jade);
            }
            Contact(g,p,29,Pale,true);
        }

        private void Moth(Graphics g,PointF p,Color dye,bool reverse)
        {
            GraphicsState save=g.Save();
            try
            {
                g.TranslateTransform(p.X,p.Y);g.RotateTransform((reverse?-1:1)*(12+8*S(Elapsed*2.7f)));
                float flap=.53f+.47f*Math.Abs(S(Elapsed*7.2f+(reverse?1f:0f)));
                g.ScaleTransform(flap,1);
                for(int side=-1;side<=1;side+=2)
                {
                    using(var wing=new GraphicsPath())
                    {
                        wing.AddBezier(P(0,0),P(side*10,-26),P(side*43,-28),P(side*32,-5));
                        wing.AddBezier(P(side*32,-5),P(side*23,2),P(side*19,23),P(side*6,19));
                        wing.AddBezier(P(side*6,19),P(side*5,13),P(side*1,7),P(0,0));
                        using(var b=new SolidBrush(Color.FromArgb(216,dye)))g.FillPath(b,wing);
                        using(var pen=new Pen(Ink,2))g.DrawPath(pen,wing);
                    }
                    Curve(g,Pale,1.4f,P(0,0),P(side*12,0),P(side*22,-9),P(side*30,-17));
                    Orb(g,Gold,P(side*18,-10),3.5f);
                }
                using(var pin=new Pen(Ink,2.6f))g.DrawLine(pin,0,-8,0,14);
            }finally{g.Restore(save);}
        }

        private void PaintWings(Graphics g,Pose one,Pose two)
        {
            Curve(g,Color.FromArgb(91,Red),1.3f,one.Front,P(one.Front.X+22,one.Front.Y-13),P(Handle.X-26,Handle.Y+15),Handle);
            Curve(g,Color.FromArgb(80,Jade),1.3f,two.Front,P(two.Front.X-29,two.Front.Y-8),P(companion.X+18,companion.Y+19),companion);
            Curve(g,Color.FromArgb(72,Gold),1.6f,Handle,P(Handle.X-35,Handle.Y+35),P(companion.X+29,companion.Y-33),companion);
            Moth(g,companion,Jade,true);Moth(g,Handle,Red,false);
        }
        private static void PaintQinStand(Graphics g)
        {
            // A narrow open-frame qin table leaves both sleeves and the lattice visible.
            using(var lacquer=new SolidBrush(Color.FromArgb(224,97,55,37)))
            using(var outline=new Pen(Ink,2.7f))
            using(var bevel=new Pen(Color.FromArgb(210,193,133,72),1.9f))
            {
                for(int i=0;i<2;i++)
                {
                    float x=i==0?575:1022, side=i==0?1:-1;
                    PointF[] leg={P(x-8,548),P(x+8,548),P(x+side*6+5,682),
                                  P(x+side*15,689),P(x+side*17,695),P(x-6,695)};
                    g.FillPolygon(lacquer,leg);g.DrawPolygon(outline,leg);
                    g.DrawLine(bevel,x+2,566,x+side*6,681);
                }
                PointF[] rail={P(545,543),P(1050,538),P(1045,553),P(1010,556),
                               P(996,566),P(974,561),P(605,565),P(592,572),
                               P(576,561),P(551,557)};
                g.FillPolygon(lacquer,rail);g.DrawPolygon(outline,rail);
                g.DrawLine(bevel,554,551,1041,545);
            }
        }

        private void PaintQin(Graphics g,Pose one)
        {
            using(var wood=new SolidBrush(Color.FromArgb(227,107,61,37)))
            using(var lacquer=new Pen(Ink,3))
            using(var body=new GraphicsPath())
            {
                body.AddBezier(P(512,523),P(502,497),P(553,481),P(603,488));
                body.AddBezier(P(603,488),P(735,496),P(916,478),P(1045,496));
                body.AddBezier(P(1045,496),P(1083,498),P(1094,528),P(1050,545));
                body.AddBezier(P(1050,545),P(939,557),P(695,542),P(573,552));
                body.AddBezier(P(573,552),P(545,552),P(513,545),P(512,523));
                g.FillPath(wood,body);g.DrawPath(lacquer,body);
            }
            // The qin has seven longitudinal strings. The four playable pitches are
            // distinguished by response positions and coloured reflections on the wall.
            bool responding=GesturePhase==1 && !Complete && !finishing;
            int heldTone=responding && Held ? NearestString(pointerHeld ? pointer : Handle) : -1;
            // One transparent demonstration shows a finger catching and releasing the silk.
            // It never changes a score, plays an answer or consumes the player's next note.
            float idle=age-(Act==0 && Beat==0 && Part==0 ? .65f : 3.4f);
            float demo=idle<0 ? -1f : idle%3.2f;
            bool showFinger=responding && !Held && demo>=0 && demo<1.45f;
            int hintTone=showFinger ? Tone(Part) : -1;
            float contact=showFinger ? Math.Max(0,1f-Math.Abs(demo-.76f)/.36f) : 0;
            for(int j=0;j<7;j++)
            {
                float y=501+j*5.7f;
                int pitch=j==1?0:j==2?1:j==4?2:j==5?3:-1;
                float pull=0f;
                if(pitch>=0)
                {
                    if(pitch==heldTone)pull=6f;
                    else if(pitch==hintTone)pull=6f*contact;
                    else if(pitch==ringingPitch && ringLeft>0)
                        pull=8f*(ringLeft/.56f)*S((.56f-ringLeft)*49);
                }
                if(Math.Abs(pull)<.1f)
                    Curve(g,Color.FromArgb(174+j*7,Pale),1.2f,P(539,y),P(680,y+1.5f),P(910,y-5),P(1062,y-4));
                else
                {
                    float x=StringAt(pitch).X, mid=y-4f*(x-539)/523f;
                    Curve(g,Pale,2.1f,P(539,y),P(x-47,mid),P(x-8,mid+pull),P(x,mid+pull));
                    Curve(g,Pale,2.1f,P(x,mid+pull),P(x+8,mid+pull),P(x+55,mid),P(1062,y-4));
                }
            }
            for(int j=0;j<13;j++)Orb(g,Pale,P(553+j*39f,546-3*S(j*.25f)),j==6?2.9f:1.9f);
            int active=GesturePhase==0 && CurrentNote>=0 ? Tone(CurrentNote): -1;
            for(int n=0;n<4;n++)
            {
                PointF at=StringAt(n);bool sound=n==active;
                Color color=n==0?Gold:n==1?Jade:n==2?Red:Pale;
                Orb(g,Ink,P(at.X,at.Y+29),7);Spark(g,P(at.X,at.Y+29),3.5f,240,color);
                if(sound || (GesturePhase==1 && age>3.4f && n==Tone(Part)))
                {
                    float k=(age*1.3f)%1f;
                    for(int m=0;m<3;m++)
                    {
                        float r=14+12*m+13*k;
                        using(var arc=new Pen(Color.FromArgb(165-m*30,color),2.2f))
                            g.DrawArc(arc,at.X-r,at.Y-r*.7f,r*2,r*1.4f,198,145);
                    }
                    Spark(g,P(at.X,at.Y-39),5,205,color);
                }
            }
            if(GesturePhase==0 && active>=0)
            {
                PointF note=StringAt(active);
                Curve(g,Color.FromArgb(102,Gold),1.6f,P(1085,408),P(981,362),P(note.X+23,433),P(note.X,493));
            }
            else
            {
                PointF p=Handle;
                Curve(g,Color.FromArgb(141,Ink),2,one.Front,P(one.Front.X+24,one.Front.Y-5),P(p.X-11,p.Y+5),p);
                Spark(g,p,6,240,miss>0?Red:Pale);
                if(miss>0)Flower(g,P(one.X+53,one.Y-225),.50f,Red);
            }
            if(showFinger)
            {
                int stringIndex=hintTone==0?1:hintTone==1?2:hintTone==2?4:5;
                float x=StringAt(hintTone).X, y=501+stringIndex*5.7f-4f*(x-539)/523f;
                float lift=16f*(1f-contact);
                float opacity=Math.Min(1,Math.Min(demo/.20f,(1.45f-demo)/.25f));
                DrawPluckingFinger(g,P(x,y-lift+contact*5f),opacity);
            }
        }

        private static void DrawPluckingFinger(Graphics g,PointF tip,float opacity)
        {
            GraphicsState save=g.Save();
            try
            {
                g.TranslateTransform(tip.X,tip.Y);
                using(var finger=new GraphicsPath())
                {
                    finger.AddBezier(P(0,0),P(-8,-1),P(-10,-12),P(-14,-14));
                    finger.AddBezier(P(-14,-14),P(-24,-16),P(-28,-17),P(-35,-23));
                    finger.AddLine(P(-35,-23),P(-42,-35));
                    finger.AddBezier(P(-42,-35),P(-31,-37),P(-26,-30),P(-19,-29));
                    finger.AddBezier(P(-19,-29),P(-13,-25),P(-6,-24),P(2,-19));
                    finger.AddBezier(P(2,-19),P(6,-16),P(4,-12),P(1,-13));
                    finger.AddBezier(P(1,-13),P(-5,-15),P(-8,-19),P(-13,-20));
                    finger.AddBezier(P(-13,-20),P(-5,-14),P(-3,-6),P(0,0));
                    using(var skin=new SolidBrush(Color.FromArgb((int)(140*opacity),231,177,110)))g.FillPath(skin,finger);
                    using(var line=new Pen(Color.FromArgb((int)(176*opacity),Ink),1.8f))g.DrawPath(line,finger);
                }
                using(var cuff=new SolidBrush(Color.FromArgb((int)(153*opacity),Jade)))
                    g.FillPolygon(cuff,new[]{P(-43,-39),P(-32,-28),P(-36,-20),P(-53,-31)});
                using(var nail=new Pen(Color.FromArgb((int)(222*opacity),Pale),2f))
                    g.DrawLine(nail,-5,-5,0,0);
            }finally{g.Restore(save);}
        }

        private void Relic(Graphics g,PointF p,int mark,float scale,bool reverse)
        {
            GraphicsState save=g.Save();
            try
            {
                g.TranslateTransform(p.X,p.Y);g.ScaleTransform(reverse?-scale:scale,scale);
                if(Act==0)
                {
                    using(var b=new SolidBrush(Color.FromArgb(230,120,151,118)))
                    using(var edge=new Pen(Ink,2.6f))
                    {
                        var piece=new[]{P(-22,-17),P(12,-18),P(25,-9),P(14,0),P(25,9),P(10,18),P(-23,14)};
                        g.FillPolygon(b,piece);g.DrawPolygon(edge,piece);
                    }
                    Orb(g,Ink,P(-12,-7),3.4f);
                }
                else if(Act==1)
                {
                    using(var b=new SolidBrush(Color.FromArgb(222,164,89,61)))
                    using(var pen=new Pen(Ink,2.4f))
                    {
                        var cloth=new[]{P(-26,-15),P(21,-17),P(16,-6),P(24,2),P(14,9),P(21,17),P(-25,13)};
                        g.FillPolygon(b,cloth);g.DrawPolygon(pen,cloth);
                    }
                    using(var thread=new Pen(Pale,1f))for(int i=0;i<6;i++)g.DrawLine(thread,-24,9-i*3,-31,12-i*3);
                }
                else
                {
                    using(var pen=new Pen(Ink,5))g.DrawLine(pen,-28,6,30,-3);
                    using(var gleam=new Pen(Gold,2.5f))g.DrawLine(gleam,-27,5,29,-4);
                    using(var loop=new Pen(Jade,3.4f))g.DrawEllipse(loop,-29,-7,16,18);
                }
                using(var slash=new Pen(Pale,2.4f))
                    for(int i=0;i<=mark;i++)g.DrawLine(slash,-8+i*7,-4,-5+i*7,6);
            }finally{g.Restore(save);}
        }

        private void PaintTokens(Graphics g,Pose one,Pose two)
        {
            // A narrow wooden stool holds three physical candidates; incisions survive without colour.
            using(var wood=new SolidBrush(Color.FromArgb(179,91,57,37)))
            using(var edge=new Pen(Color.FromArgb(190,Ink),2f))
            {
                var top=new[]{P(578,548),P(978,548),P(945,563),P(597,563)};
                g.FillPolygon(wood,top);g.DrawPolygon(edge,top);
                g.DrawLine(edge,613,563,601,607);g.DrawLine(edge,939,563,951,607);
            }
            PointF clue=P(535+(Beat%2)*40,426);
            if(GesturePhase<=1)Relic(g,clue,Clue,GesturePhase==1?1.44f:1.12f,true);
            for(int i=0;i<3;i++)
            {
                PointF at=TokenAt(i);
                if(GesturePhase>=2&&i==ChosenToken)continue;
                Relic(g,at,TokenMark(i),.95f,false);
                if(GesturePhase==1 && Dist(Handle,at)<62)Contact(g,at,30,miss>0?Red:Pale,i==ChosenToken);
            }
            if(GesturePhase>=2)
            {
                Relic(g,Handle,Clue,1.16f,false);Relic(g,P(two.Front.X+12,two.Front.Y-3),Clue,.69f,true);
                Contact(g,Target,28,Pale,true);
            }
            else
            {
                if(GesturePhase==0)Contact(g,clue,33,Pale,true);
                if(GesturePhase==1 && age>4f)Contact(g,TokenAt(ChosenToken),31,Gold,true);
                Spark(g,Handle,5,219,miss>0?Red:Gold);
            }
        }

        private void PaintRain(Graphics g)
        {
            float wind=RainSlope;
            PointF canopy=P(Handle.X-9,Handle.Y-76);
            using(var drop=new Pen(Color.FromArgb(120,132,159,153),1.65f))
            {
                for(int i=0;i<44;i++)
                {
                    float x=363+(i*79)%858+wind*82*S(Elapsed*.81f+i*.15f);
                    float y=282+(Elapsed*(122+(i%5)*12)+i*46)%349;
                    float below=y-canopy.Y;
                    bool sheltered=GesturePhase>0&&Math.Abs(x-(canopy.X+wind*below))<73&&below>-6&&below<136;
                    if(!sheltered)g.DrawLine(drop,x,y,x+wind*(13+i%4),y+13+i%4);
                }
            }
            if(GesturePhase==1)
            {
                PointF t=Target;
                Curve(g,Color.FromArgb(166,Jade),2.6f,P(t.X-57,t.Y+8),P(t.X-16,t.Y-25),P(t.X+24,t.Y-26),P(t.X+57,t.Y+8));
                for(int i=0;i<3;i++)Orb(g,Color.FromArgb(150,Pale),P(t.X-24+i*24,t.Y+21),2.5f);
            }
            Contact(g,Target,GesturePhase==1?30:25,Pale,true);
        }

        private void PaintUmbrella(Graphics g,Pose one)
        {
            PointF grip=GesturePhase==0?Target:Handle;
            if(Complete)grip=P(944,474);
            float tilt=(Act==0?0:10)*(Beat%2==0?1:-1)+3*S(Elapsed);
            PointF c=P(grip.X+(GesturePhase==0 ? 30 : -9)+tilt*.5f,grip.Y-76);
            using(var edge=new Pen(Ink,4.2f))g.DrawLine(edge,grip,c);
            using(var wood=new Pen(Gold,1.8f))g.DrawLine(wood,grip,c);
            if(GesturePhase>0&&!Complete)
                Curve(g,Color.FromArgb(142,Ink),1.9f,one.Front,P(one.Front.X+22,one.Front.Y),P(grip.X-12,grip.Y+5),grip);
            GraphicsState save=g.Save();
            try
            {
                g.TranslateTransform(c.X,c.Y);g.RotateTransform(tilt);
                using(var cover=new GraphicsPath())
                {
                    cover.AddBezier(P(-75,10),P(-52,-17),P(-15,-30),P(0,-34));
                    cover.AddBezier(P(0,-34),P(24,-26),P(56,-11),P(75,10));
                    cover.AddBezier(P(75,10),P(60,8),P(51,16),P(41,12));
                    cover.AddBezier(P(41,12),P(30,8),P(19,17),P(8,12));
                    cover.AddBezier(P(8,12),P(-19,17),P(-48,11),P(-75,10));
                    using(var b=new SolidBrush(Color.FromArgb(216,211,150,76)))g.FillPath(b,cover);
                    using(var p=new Pen(Ink,2.3f))g.DrawPath(p,cover);
                }
                using(var rib=new Pen(Color.FromArgb(193,144,76,44),1.7f))
                    for(int i=-2;i<=2;i++)g.DrawLine(rib,0,-33,i*24,12);
                Orb(g,Ink,P(0,-35),3);
            }finally{g.Restore(save);}
            if(GesturePhase==0)Spark(g,Handle,4.6f,235,Pale);
        }
    }
}
