using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

namespace DengYing
{
    // All drawable poses are in one frontal, 1600 x 900 shadow screen.
    // The pins are measured on the trimmed leather, so the joints stay attached at any angle.
    internal sealed class StageArt : IDisposable
    {
        sealed class Skin : IDisposable
        {
            public Bitmap Ink, Shade, Soft;
            public readonly float SourceW, SourceH;
            public Skin(string path, int maxSide, bool shade)
            {
                using (var source = new Bitmap(path))
                {
                    SourceW = source.Width;
                    SourceH = source.Height;
                    float r = Math.Min(1f, maxSide / Math.Max(SourceW, SourceH));
                    Ink = new Bitmap(Math.Max(1, (int)(SourceW*r)), Math.Max(1, (int)(SourceH*r)), PixelFormat.Format32bppPArgb);
                    using (var g = Graphics.FromImage(Ink))
                    {
                        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                        using (var edge = new ImageAttributes())
                        {
                            edge.SetWrapMode(WrapMode.TileFlipXY);
                            g.DrawImage(source, new Rectangle(0,0,Ink.Width,Ink.Height),0,0,source.Width,source.Height,GraphicsUnit.Pixel,edge);
                        }
                    }
                }
                if (!shade) return;
                Shade = new Bitmap(Math.Max(1,Ink.Width/3), Math.Max(1,Ink.Height/3), PixelFormat.Format32bppPArgb);
                using (var g = Graphics.FromImage(Shade))
                using (var attr = new ImageAttributes())
                {
                    g.InterpolationMode=InterpolationMode.HighQualityBicubic;
                    var m=new ColorMatrix();
                    m.Matrix00=m.Matrix11=m.Matrix22=0;
                    m.Matrix40=.16f; m.Matrix41=.10f; m.Matrix42=.065f;m.Matrix33=.31f;
                    attr.SetColorMatrix(m);
                    g.DrawImage(Ink,new Rectangle(0,0,Shade.Width,Shade.Height),0,0,Ink.Width,Ink.Height,GraphicsUnit.Pixel,attr);
                }
            }
            public Bitmap Diffuse()
            {
                if(Soft!=null)return Soft;
                Soft=new Bitmap(43,Math.Max(4,(int)(43*SourceH/SourceW)),PixelFormat.Format32bppPArgb);
                using(var g=Graphics.FromImage(Soft))
                using(var glaze=new ImageAttributes()){
                    g.InterpolationMode=InterpolationMode.HighQualityBicubic;
                    var m=new ColorMatrix(); m.Matrix00=.53f;m.Matrix11=.51f;m.Matrix22=.49f;
                    m.Matrix40=.29f;m.Matrix41=.22f;m.Matrix42=.15f;m.Matrix33=.81f;
                    glaze.SetColorMatrix(m);glaze.SetWrapMode(WrapMode.TileFlipXY);
                    g.DrawImage(Ink,new Rectangle(0,0,Soft.Width,Soft.Height),0,0,Ink.Width,Ink.Height,GraphicsUnit.Pixel,glaze);
                }
                return Soft;
            }
            public void Dispose() { Ink.Dispose(); if(Shade!=null) Shade.Dispose(); if(Soft!=null)Soft.Dispose(); }
        }
        readonly Skin body, upper, fore, child, boat, river, town;
        readonly StageUI ui;
        public float Distance {get;set;}
        readonly ImageAttributes[] opacity = new ImageAttributes[17];
        Bitmap backPlate, ferryPlate; int rasterW, rasterH, cachedScene = -1;
        readonly Bitmap[] riverJourney=new Bitmap[3];
        public OperaObject Residents;
        int riverAct;
        static int RiverAct(Play p){return p.Scene==1?2:p.Step>=3||p.Sail>=.42f?1:0;}
        public Image SceneImage(Play p){int id=RiverAct(p);return riverJourney[id]??(id==2?town:river).Ink;}
        PointF lastPalm; float previousTime; int previousStep=-1;
        void ScreenPlates(Graphics g, bool bridge, float camera, float shipX, float footY, bool hull)
        {
            // Cache the expensive resampling at the device's true pixel size.
            PointF[] ports = {P(0,0),P(1600,900)};
            g.TransformPoints(CoordinateSpace.Device,CoordinateSpace.World,ports);
            int w=Math.Max(1,(int)Math.Round(ports[1].X-ports[0].X));
            int h=Math.Max(1,(int)Math.Round(ports[1].Y-ports[0].Y));
            if(w!=rasterW || h!=rasterH || riverAct!=cachedScene)
            {
                if(backPlate!=null)backPlate.Dispose();
                backPlate=new Bitmap(w+(int)Math.Ceiling(24*w/1600f),h,PixelFormat.Format32bppPArgb);
                using(var b=Graphics.FromImage(backPlate)){
                    b.InterpolationMode=InterpolationMode.HighQualityBicubic;
                    b.DrawImage(riverJourney[riverAct]??(bridge?town:river).Ink,new Rectangle(0,0,backPlate.Width,h));
                }
                if(ferryPlate!=null)ferryPlate.Dispose();
                ferryPlate = new Bitmap(Math.Max(1,(int)Math.Round(965*w/1600f)),Math.Max(1,(int)Math.Round(148*h/900f)),PixelFormat.Format32bppPArgb);
                using(var b=Graphics.FromImage(ferryPlate)){
                    b.InterpolationMode=InterpolationMode.HighQualityBicubic;
                    b.DrawImage(boat.Ink,new Rectangle(0,0,ferryPlate.Width,ferryPlate.Height));
                }
                cachedScene=riverAct;rasterW=w;rasterH=h;
            }
            var state=g.Save();
            try{
                g.ResetTransform();
                float x=ports[0].X+(hull?shipX-460:-camera)*w/1600f;
                float y=ports[0].Y+(hull?footY-74:0)*h/900f;
                g.DrawImageUnscaled(hull?ferryPlate:backPlate,(int)Math.Round(x),(int)Math.Round(y));
            }finally{g.Restore(state);}
        }
        static readonly PointF Sole=P(350,2110), BodyPin=P(332,525), ShoulderPin=P(70,164), ElbowPin=P(1334,179);
        static readonly PointF ForePin=P(58,150), PalmPin=P(1090,120);
        static PointF P(float x,float y){return new PointF(x,y);}
        static PointF Add(PointF p,float x,float y){return P(p.X+x,p.Y+y);}
        static float L(float a,float b,float t){return a+(b-a)*t;}
        static PointF Blend(PointF a,PointF b,float t){return P(L(a.X,b.X,t),L(a.Y,b.Y,t));}
        static float Bound(float v){return Math.Max(0,Math.Min(1,v));}
        static float Sin(float a){return (float)Math.Sin(a);}
        static float Dist(PointF a,PointF b){float x=a.X-b.X,y=a.Y-b.Y;return (float)Math.Sqrt(x*x+y*y);}
        public StageArt(string art)
        {
            string newDirectory=Path.Combine(Directory.GetParent(art).FullName,"游卷画件");
            for(int i=0;i<riverJourney.Length;i++){
                string file=Path.Combine(newDirectory,"jiehuodu-bg-"+(i+1)+".jpg");
                if(File.Exists(file))riverJourney[i]=StageMap.LoadPlate(file);
            }
            river=new Skin(Path.Combine(art,"渡口幕.jpg"),1920,false);
            town=new Skin(Path.Combine(art,"虹桥幕.jpg"),1920,false);
            body=new Skin(Path.Combine(art,"渡娘.png"),800,true);
            upper=new Skin(Path.Combine(art,"上臂.png"),430,true);
            fore=new Skin(Path.Combine(art,"前臂.png"),470,true);
            child=new Skin(Path.Combine(art,"童子.png"),600,true);
            boat=new Skin(Path.Combine(art,"篷船.png"),1200,false);
            ui=new StageUI(Directory.GetParent(art).FullName);
            for(int i=0;i<opacity.Length;i++){
                opacity[i]=new ImageAttributes();
                var m=new ColorMatrix();m.Matrix33=i/16f;opacity[i].SetColorMatrix(m);
                opacity[i].SetWrapMode(WrapMode.TileFlipXY);
            }
        }
        // Local basis maps any point on a skin into the light projection.
        struct Basis
        {
            public PointF U,V, O;
            public PointF Map(float x,float y){return P(O.X+x*U.X+y*V.X,O.Y+x*U.Y+y*V.Y);}
            public static Basis At(PointF local,PointF screen,PointF u,PointF v)
            {
                Basis b=new Basis();b.U=u;b.V=v;b.O=P(screen.X-local.X*u.X-local.Y*v.X,screen.Y-local.X*u.Y-local.Y*v.Y);
                return b;
            }
            public static Basis Along(PointF p,PointF q,PointF dest,PointF end)
            {
                float x=q.X-p.X,y=q.Y-p.Y,den=x*x+y*y;
                float a=((end.X-dest.X)*x+(end.Y-dest.Y)*y)/den;
                float b=((end.Y-dest.Y)*x-(end.X-dest.X)*y)/den;
                return At(p,dest,P(a,b),P(-b,a));
            }
        }
        static void Print(Graphics g,Skin s,Basis b,bool shade,float off,float oy)
        {
            var points = new[]{Add(b.O,off,oy),Add(b.Map(s.SourceW,0),off,oy),Add(b.Map(0,s.SourceH),off,oy)};
            var bmp=shade?s.Shade:s.Ink;
            g.DrawImage(bmp,points,new RectangleF(0,0,bmp.Width,bmp.Height),GraphicsUnit.Pixel);
        }
        struct Limb
        {
            public PointF Joint, Elbow, Palm, Wrist;
            public Basis Arm, Hand;
        }
        static Limb Reach(PointF start,PointF target,float l1,float l2)
        {
            float dx=target.X-start.X,dy=target.Y-start.Y;
            float d=Math.Max(.12f,(float)Math.Sqrt(dx*dx+dy*dy)), ux=dx/d,uy=dy/d;
            if(d<=.12f){ux=1;uy=0;}
            float reach=Math.Max(Math.Abs(l1-l2)+.1f,Math.Min(l1+l2-.4f,d));
            PointF end=Add(start,ux*reach,uy*reach);
            float along=(l1*l1-l2*l2+reach*reach)/(2*reach);
            float h=(float)Math.Sqrt(Math.Max(0,l1*l1-along*along));
            PointF elbow=Add(start,ux*along-uy*h,uy*along+ux*h);
            var arm=Basis.Along(ShoulderPin,ElbowPin,start,elbow);
            var hand=Basis.Along(ForePin,PalmPin,elbow,end);
            return new Limb{Joint=start,Elbow=elbow,Palm=end,Arm=arm,Hand=hand,Wrist=hand.Map(945,122)};
        }
        void DrawArm(Graphics g,Limb limb,bool shadow,float dx,float dy)
        {
            Print(g,upper,limb.Arm,shadow,dx,dy);
            Print(g,fore,limb.Hand,shadow,dx,dy);
        }
        void ProjectPiece(Graphics g,Skin s,Basis basis,PointF joint,float depth)
        {
            depth=Bound(depth);
            var points=new[]{basis.O,basis.Map(s.SourceW,0),basis.Map(0,s.SourceH)};
            for(int i=0;i<points.Length;i++){
                var a=points[i];
                points[i]=P(a.X+(a.X-joint.X)*.12f*depth+14*depth,a.Y+(a.Y-joint.Y)*.12f*depth-7*depth);
            }
            int mix=(int)Math.Round(depth*16);
            if(mix<16)g.DrawImage(s.Ink,points,new RectangleF(0,0,s.Ink.Width,s.Ink.Height),GraphicsUnit.Pixel,opacity[16-mix]);
            var soft=s.Diffuse();
            if(mix>0)g.DrawImage(soft,points,new RectangleF(0,0,soft.Width,soft.Height),GraphicsUnit.Pixel,opacity[mix]);
        }
        static void Rod(Graphics g,PointF pin,PointF grip,bool primary,float time)
        {
            // Both core and cast shadow join the actual wrist pin.
            using(var ghost=new Pen(Color.FromArgb(39,64,39,14),primary?5:3.5f))
            using(var dark=new Pen(Color.FromArgb(primary?166:127,58,46,31),primary?4.5f:2.6f))
            using(var amber=new Pen(Color.FromArgb(100,190,145,75),1.15f))
            {
                g.DrawLine(ghost,Add(pin,3,1),Add(grip,7,2));
                g.DrawLine(dark,pin,grip);
                g.DrawLine(amber,Add(pin,-.6f,0),Add(grip,-.6f,0));
            }
        }
        static void Pin(Graphics g,PointF pin,float size)
        {
            using(var edge=new SolidBrush(Color.FromArgb(220,110,68,35)))
            using(var gold=new SolidBrush(Color.FromArgb(235,231,177,88)))
            {
                g.FillEllipse(edge,pin.X-size,pin.Y-size,size*2,size*2);
                g.FillEllipse(gold,pin.X-size*.65f,pin.Y-size*.72f,size*1.25f,size*1.25f);
            }
        }
        static void Pole(Graphics g,PointF hand,PointF direction,float pressure)
        {
            PointF top=Add(hand,-direction.X*238,-direction.Y*238);
            PointF baseP=Add(hand,direction.X*365,direction.Y*365);
            using(var ink=new Pen(Color.FromArgb(245,81,63,37),6.5f))
            using(var light=new Pen(Color.FromArgb(220,195,155,81),2f))
            using(var joint=new Pen(Color.FromArgb(225,104,74,38),6))
            {
                g.DrawLine(ink,top,baseP);g.DrawLine(light,Add(top,-1,0),Add(baseP,-1,0));
                for(int i=1;i<=8;i++)
                {
                    var at=Blend(top,baseP,i/9f);
                    g.DrawLine(joint,at,Add(at,direction.X*4,direction.Y*4));
                }
            }
        }
        static void WristGlint(Graphics g,PointF p,float time)
        {
            float a=.5f+.5f*Sin(time*3.2f);
            using(var k=new Pen(Color.FromArgb((int)(80+75*a),255,225,144),1.6f))
            { float r=8+2*a;g.DrawArc(k,p.X-r,p.Y-r,2*r,2*r,208,138); }
        }
        public void Draw(Graphics g,Play p,Size view,float time,bool paused,bool muted,bool free,float freeX,float freeY,float rearX,float rearY,float bodyOffset,bool dragging)
        {
            var state=g.Save();
            try {
                g.InterpolationMode=InterpolationMode.Bilinear;
                g.PixelOffsetMode=PixelOffsetMode.Half;
                g.SmoothingMode=SmoothingMode.AntiAlias;
                bool bridge=p.Scene==1;

                // A gentle camera counter-move gives the stage depth as the ferry crosses.
                float drift=bridge?0:24*p.Sail;
                riverAct=RiverAct(p);ScreenPlates(g,bridge,drift,0,0,false);
                if(Residents!=null && riverAct>0){
                    float stroll=Sin(time*.09f);float step=Sin(time*3.7f);
                    Residents(g,bridge?"npc-vendor":"npc-porter",294+stroll*105,bridge?609:575,
                        bridge?85:60,step*.9f,(float)Math.Cos(time*.09f)<0,.76f);
                }
                if(bridge) Scenery.Bridge(g,time);
                float bob=bridge?0:Sin(time*1.65f)*2.0f+Sin(time*.75f)*1.15f;
                float shipX=bridge?825:620+p.Sail*219;
                float footY=bridge?678:686+bob;
                float actorX=shipX+(free?bodyOffset:0);
                if(!bridge)Scenery.Ripples(g,shipX-18,758+bob,time,p.Sail,p.Pushes);
                DrawActors(g,p,time,bridge,shipX,actorX,footY,bob,free,freeX,freeY,rearX,rearY,dragging);
                if(!bridge){
                    // Both feet land on the raised gunwale. The hull occludes their bottom edge.
                    ScreenPlates(g,false,0,shipX,footY,true);
                }
                ui.Draw(g,p,time,paused,muted,free,dragging);
            } finally {g.Restore(state);}
        }
        void DrawActors(Graphics g,Play p,float time,bool bridge,float shipX,float actorX,float footY,float bob,bool free,float fx,float fy,float rx,float ry,bool dragging)
        {
            float H=bridge?469:472, scale=H/2117f;
            float lean=.018f+.059f*p.Turn;
            if(p.Step==2) lean=L(-.055f,.23f,p.Stroke);
            if(bridge) lean=.04f+.07f*p.Hang;
            if(free&&fx>=0) lean=Math.Max(-.12f,Math.Min(.15f,(fx-actorX-45)/1000));
            float breathe=Sin(time*1.8f)*.002f;
            var torso=Basis.At(Sole,P(actorX,footY),P(scale*(.86f+.14f*p.Turn),0),P(-scale*lean,scale*(1+breathe)));
            var shoulder=torso.Map(BodyPin.X,BodyPin.Y);
            var remoteShoulder=Add(shoulder,-10,4);
            float kidScale=(bridge?333:365)/1411f;
            var kidFoot=P(bridge?shipX-207:shipX+273,footY+1.5f);
            var kid=Basis.At(P(532,1400),kidFoot,P(bridge?-kidScale:kidScale,0),P(-kidScale*.012f*Sin(time*1.7f),kidScale));
            PointF offered=kid.Map(126,436);
            PointF low=Add(shoulder,74,141),front=low,rear=Add(shoulder,80,139);
            PointF hook=P(shipX+171,footY-337);
            PointF poleDir=P(.42f,.91f);
            if(p.Step==0) {
                front=Blend(low,Add(shoulder,113,104),p.Turn);
                rear=Add(remoteShoulder,85-7*p.Turn,136+9*p.Turn);
            } else if(p.Step==1) {
                front=Blend(Add(shoulder,113,104),offered,p.Wrist);
                rear=Add(remoteShoulder,70,144);
            } else if(p.Step==2) {
                poleDir=P(L(.53f,-.34f,p.Stroke),0);
                poleDir.Y=(float)Math.Sqrt(1-poleDir.X*poleDir.X);
                front=Add(shoulder,113-24*p.Stroke,52+82*p.Stroke);
                rear=Add(front,poleDir.X*52,poleDir.Y*52);
            } else if(p.Step==3) {
                front=Add(shoulder,136+13*p.Coin,70-24*p.Coin);
                rear=Add(remoteShoulder,52,156);
            } else {
                front=P(L(shipX+109,hook.X,p.Hang),L(footY-203,hook.Y,p.Lift));
                rear=Add(remoteShoulder,68,145-16*p.Lift);
                if(p.Step==5)front=Blend(hook,Add(shoulder,86,111),Bound(p.TimeInStep*1.75f));
            }
            if(free){
                if(fx>=0)front=P(fx,fy);
                if(rx>=0)rear=P(rx,ry);
            }
            var backArm=Reach(remoteShoulder,rear,H*.229f,H*.218f);
            var arm=Reach(shoulder,front,H*.235f,H*.224f);
            var neck=torso.Map(325,637);
            if(bridge)Scenery.Hook(g,hook,time);
            if(previousStep==p.Step && dragging && time>previousTime && time-previousTime<.10f && Dist(lastPalm,arm.Palm)>5f)
            {
                using(var echo=new Pen(Color.FromArgb(102,225,183,96),2.2f))
                    g.DrawLine(echo,lastPalm,arm.Palm);
            }
            previousTime=time;previousStep=p.Step;lastPalm=arm.Palm;
            // The blurred displaced pigment is always behind the chips that are touching the screen.
            Print(g,child,kid,true,10,5);Print(g,body,torso,true,9.5f,5);
            DrawArm(g,backArm,true,12,6);DrawArm(g,arm,true,7.5f,3.3f);
            Print(g,child,kid,false,0,0);
            Rod(g,neck,P(actorX-112,800),true,time);
            Rod(g,backArm.Wrist,P(actorX-35,801),false,time);
            Rod(g,arm.Wrist,P(actorX+190,800),false,time);
            DrawArm(g,backArm,false,0,0);
            Print(g,body,torso,false,0,0);
            float depth=free?Bound(Distance):0;
            if(depth>.006f){
                ProjectPiece(g,upper,arm.Arm,shoulder,depth);
                ProjectPiece(g,fore,arm.Hand,shoulder,depth);
            }else{
                DrawArm(g,arm,false,0,0);
                Pin(g,shoulder,3.3f);Pin(g,arm.Elbow,2.9f);
            }
            if(p.Step==2) Pole(g,arm.Palm,poleDir,p.Stroke);
            PointF lantern=offered;
            if(p.Step==2)lantern=Blend(offered,P(shipX+215,footY-40),Bound(p.TimeInStep*1.7f));
            if(p.Step==3)lantern=P(shipX+215,footY-40);
            if(bridge)lantern=p.Step==5?hook:arm.Palm;
            if(free&&p.Step==1&&p.Wrist>.94f)lantern=arm.Palm;
            Scenery.Light(g,lantern,time,bridge?1.04f:.88f);
            if(!free && p.Step==5)Scenery.SettledLight(g,hook,p.TimeInStep);
            if(p.Step==3)Scenery.Coin(g,arm.Palm,p.Coin,p.CoinMarks,time);
            if(!free&&p.Step<5)WristGlint(g,arm.Wrist,time);
            if(p.Step==2&&!free){
                float px=arm.Palm.X+poleDir.X*365, py=arm.Palm.Y+poleDir.Y*365;
                if(p.Stroke>.64f && py>733){
                    float r=8+32*Bound((p.Stroke-.64f)/.36f);
                    using(var rim=new Pen(Color.FromArgb(155,234,213,156),2))
                        g.DrawArc(rim,px-r,py-4,r*2,7,5,175);
                }
            }
        }
        public void Dispose()
        {
            foreach(var plate in riverJourney)if(plate!=null)plate.Dispose();
            if(backPlate!=null)backPlate.Dispose(); if(ferryPlate!=null)ferryPlate.Dispose(); foreach(var alpha in opacity)alpha.Dispose();ui.Dispose(); river.Dispose();town.Dispose();boat.Dispose();child.Dispose();fore.Dispose();upper.Dispose();body.Dispose();
        }
    }
}

