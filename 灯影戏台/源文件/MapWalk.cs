using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

namespace DengYing
{
    // A traveller and the cart both stand on the same sampled deck used for drawing and hit tests.
    internal sealed class MapWalk:IDisposable
    {
        static PointF P(float x,float y){return new PointF(x,y);}
        static float Len(PointF a,PointF b){float x=a.X-b.X,y=a.Y-b.Y;return (float)Math.Sqrt(x*x+y*y);}
        static readonly PointF[] Stops={P(794,540),P(1265,246),P(353,251),P(1183,757),P(435,819),
            P(262,512),P(1332,524),P(828,696),P(1065,507),P(558,548)};
        sealed class Road
        {
            public readonly int A,B,Style;
            public readonly PointF[] Path=new PointF[49];
            public readonly float[] Cumulative=new float[49];
            public float Length{get{return Cumulative[48];}}
            public Road(int a,int b,PointF c1,PointF c2,int style){
                A=a;B=b;Style=style;
                for(int i=0;i<=48;i++){
                    float t=i/48f,u=1-t;
                    float x=u*u*u*Stops[a].X+3*u*u*t*c1.X+3*u*t*t*c2.X+t*t*t*Stops[b].X;
                    float y=u*u*u*Stops[a].Y+3*u*u*t*c1.Y+3*u*t*t*c2.Y+t*t*t*Stops[b].Y;
                    if(style==1 && t>.23f && t<.80f)y-=(float)Math.Sin((t-.23f)/.57f*Math.PI)*14;
                    Path[i]=P(x,y);
                    if(i>0)Cumulative[i]=Cumulative[i-1]+Len(Path[i-1],Path[i]);
                }
            }
            public PointF At(float d){
                if(d<=0)return Path[0];if(d>=Length)return Path[48];
                int n=Array.BinarySearch(Cumulative,d);if(n>=0)return Path[n];
                n=~n;float t=(d-Cumulative[n-1])/(Cumulative[n]-Cumulative[n-1]);
                return P(Path[n-1].X+(Path[n].X-Path[n-1].X)*t,Path[n-1].Y+(Path[n].Y-Path[n-1].Y)*t);
            }
            public int Other(int n){return n==A?B:A;}
            public float End(int n){return n==A?0:Length;}
        }
        static readonly Road[] Roads={
            new Road(0,8,P(876,567),P(965,525),1),new Road(0,7,P(855,598),P(846,640),2),
            new Road(0,9,P(718,569),P(648,542),0),new Road(8,6,P(1164,487),P(1254,538),0),
            new Road(8,1,P(1131,408),P(1130,280),3),new Road(7,3,P(963,710),P(1054,786),2),
            new Road(7,4,P(751,802),P(593,834),0),new Road(9,5,P(454,531),P(357,522),0),
            new Road(9,2,P(486,403),P(498,313),3)};
        struct Leg{public int Edge;public float End;public Leg(int e,float d){Edge=e;End=d;}}
        readonly List<Leg> plan=new List<Leg>();
        readonly int[,] next=new int[Stops.Length,Stops.Length];
        readonly float[,] cost=new float[Stops.Length,Stops.Length];
        readonly Bitmap drawing;
        readonly Bitmap porter,donkey;
        readonly List<PointF> track=new List<PointF>();
        int node=0,edge=-1,manualSign=1;float distance,walkPhase,look=1,zoom=1,ox,oy;
        bool moving;
        public int Docked{get{return node>=0&&node<7?node:-1;}}
        public PointF Position{get{return node>=0?Stops[node]:Roads[edge].At(distance);}}
        public PointF ToWorld(PointF screen){return P((screen.X-ox)/zoom,(screen.Y-oy)/zoom);}
        public void Camera(Graphics g){g.TranslateTransform(ox,oy);g.ScaleTransform(zoom,zoom);}
        static Bitmap Stamp(string folder,string name){
            string file=Path.Combine(folder,name+".png");if(!File.Exists(file))return null;
            using(var original=Image.FromFile(file)){
                int h=Math.Min(205,original.Height),w=Math.Max(1,(int)Math.Round(original.Width*h/(double)original.Height));
                var result=new Bitmap(w,h,PixelFormat.Format32bppPArgb);
                using(var g=Graphics.FromImage(result)){g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.DrawImage(original,0,0,w,h);}
                return result;
            }
        }
        public MapWalk(string folder){
            porter=Stamp(folder,"npc-porter");donkey=Stamp(folder,"npc-donkey");
            for(int i=0;i<Stops.Length;i++)for(int j=0;j<Stops.Length;j++){cost[i,j]=i==j?0:float.MaxValue;next[i,j]=-1;}
            for(int i=0;i<Roads.Length;i++){Road r=Roads[i];cost[r.A,r.B]=cost[r.B,r.A]=r.Length;next[r.A,r.B]=next[r.B,r.A]=i;}
            for(int k=0;k<Stops.Length;k++)for(int a=0;a<Stops.Length;a++)for(int b=0;b<Stops.Length;b++){
                float via=cost[a,k]+cost[k,b];if(via<cost[a,b]){cost[a,b]=via;next[a,b]=next[a,k];}
            }
            drawing=new Bitmap(1600,900,PixelFormat.Format32bppPArgb);
            using(Graphics g=Graphics.FromImage(drawing)){g.SmoothingMode=SmoothingMode.AntiAlias;foreach(Road r in Roads)PaintRoad(g,r);}
        }
        public void Arrive(int id){node=id;edge=-1;distance=0;plan.Clear();track.Clear();moving=false;zoom=1;ox=oy=0;}
        public bool GoTo(int id){if(id<0||id>6)return false;RouteTo(id,-1,0);return true;}
        public bool OnRoad(PointF p,bool follow){
            float best=45,where=0;int hit=-1;
            for(int e=0;e<Roads.Length;e++){Road r=Roads[e];for(int i=0;i<48;i++){
                PointF a=r.Path[i],b=r.Path[i+1];float dx=b.X-a.X,dy=b.Y-a.Y;
                float t=Math.Max(0,Math.Min(1,((p.X-a.X)*dx+(p.Y-a.Y)*dy)/(dx*dx+dy*dy)));
                float d=Len(p,P(a.X+t*dx,a.Y+t*dy));
                if(d<best){best=d;hit=e;where=r.Cumulative[i]+t*(r.Cumulative[i+1]-r.Cumulative[i]);}
            }}
            if(hit<0)return false;
            if(follow)RouteTo(-1,hit,where);return true;
        }
        void RouteTo(int targetNode,int targetEdge,float targetDistance){
            plan.Clear();float best=float.MaxValue;int from=-1,to=-1;
            if(node<0 && edge==targetEdge){best=Math.Abs(targetDistance-distance);plan.Add(new Leg(edge,targetDistance));}
            int[] starts=node>=0?new[]{node}:new[]{Roads[edge].A,Roads[edge].B};
            int[] ends=targetNode>=0?new[]{targetNode}:new[]{Roads[targetEdge].A,Roads[targetEdge].B};
            foreach(int a in starts)foreach(int b in ends){
                float total=cost[a,b]+(node>=0?0:Math.Abs(Roads[edge].End(a)-distance))+
                    (targetNode>=0?0:Math.Abs(Roads[targetEdge].End(b)-targetDistance));
                if(total<best){best=total;from=a;to=b;}
            }
            if(from<0)return;plan.Clear();
            if(node<0)plan.Add(new Leg(edge,Roads[edge].End(from)));
            while(from!=to){int e=next[from,to];Road r=Roads[e];from=r.Other(from);plan.Add(new Leg(e,r.End(from)));}
            if(targetEdge>=0)plan.Add(new Leg(targetEdge,targetDistance));
        }
        int Direction(int x,int y){
            int chosen=-1;float best=.18f;
            for(int i=0;i<Roads.Length;i++){Road r=Roads[i];if(r.A!=node&&r.B!=node)continue;
                PointF p=r.At(r.A==node?Math.Min(80,r.Length):Math.Max(0,r.Length-80)),a=Stops[node];
                float score=((p.X-a.X)*x+(p.Y-a.Y)*y)/Math.Max(1,Len(a,p));
                if(score>best){best=score;chosen=i;}
            }return chosen;
        }
        public int Update(float dt,int x,int y){
            float budget=Math.Min(.16f,dt)*185f;PointF was=Position;int arrived=-1;
            bool manual=x!=0||y!=0;if(manual)plan.Clear();
            for(int i=0;i<5&&budget>0.001f;i++){
                if(!manual&&plan.Count==0)break;
                if(node>=0){
                    int e=manual?Direction(x,y):plan[0].Edge;if(e<0)break;
                    edge=e;distance=Roads[e].End(node);manualSign=node==Roads[e].A?1:-1;node=-1;
                }
                Road r=Roads[edge];float dest;
                if(manual){
                    PointF l=r.At(distance-15),s=r.At(distance+15);
                    float dot=((s.X-l.X)*x+(s.Y-l.Y)*y)/Math.Max(1,Len(l,s));
                    if(Math.Abs(dot)>.22f)manualSign=dot>0?1:-1;
                    dest=manualSign>0?r.Length:0;
                }else dest=plan[0].End;
                float delta=dest-distance,travel=Math.Min(Math.Abs(delta),budget);
                distance+=Math.Sign(delta)*travel;budget-=travel;walkPhase+=travel*.081f;
                if(Math.Abs(distance-dest)>.01f)break;
                if(distance<=.01f || distance>=r.Length-.01f){node=distance<=.01f?r.A:r.B;edge=-1;if(Docked>=0)arrived=Docked;}
                if(!manual)plan.RemoveAt(0);else break;
            }
            PointF now=Position;moving=Len(was,now)>.02f;if(Math.Abs(now.X-was.X)>.01f)look=now.X>was.X?1:-1;
            if(moving && (track.Count==0 || Len(track[track.Count-1],now)>2.5f)){
                if(track.Count==0)track.Add(P(was.X-58*look,was.Y+4));
                track.Add(now);if(track.Count>32)track.RemoveAt(0);
            }
            float z=(moving||node<0)?1.11f:1f;
            float a=1-(float)Math.Exp(-4*Math.Min(dt,.3f));zoom+=(z-zoom)*a;
            float tx=Math.Max(1600*(1-zoom),Math.Min(0,800-now.X*zoom));
            float ty=Math.Max(900*(1-zoom),Math.Min(0,450-now.Y*zoom));
            ox+=(tx-ox)*a;oy+=(ty-oy)*a;
            ox=Math.Max(1600*(1-zoom),Math.Min(0,ox));oy=Math.Max(900*(1-zoom),Math.Min(0,oy));
            return arrived;
        }
        static void PaintRoad(Graphics g,Road r){
            using(var baseInk=new Pen(Color.FromArgb(r.Style==3?44:68,116,77,44),r.Style==3?6:8))
            using(var sand=new Pen(Color.FromArgb(r.Style==3?74:111,231,197,137),r.Style==3?4:5.5f)){
                baseInk.LineJoin=sand.LineJoin=LineJoin.Round;g.DrawLines(baseInk,r.Path);g.DrawLines(sand,r.Path);
            }
            using(var wood=new Pen(Color.FromArgb(222,108,63,32),3))
            using(var sun=new Pen(Color.FromArgb(236,218,167,91),1.2f))
            using(var cable=new Pen(Color.FromArgb(214,106,70,42),1.65f)){
                if(r.Style==0||r.Style==3){
                    using(var pebble=new Pen(Color.FromArgb(117,130,101,70),1.3f))
                    for(float s=11;s<r.Length;s+=r.Style==3?14:22){PointF p=r.At(s);float j=(float)Math.Sin(s)*1.7f;
                        g.DrawLine(pebble,p.X-2+j,p.Y+2,p.X+2+j,p.Y);g.DrawLine(sun,p.X-2+j,p.Y+1,p.X+2+j,p.Y-1);}
                    return;
                }
                var deck=new List<PointF>();for(float d=r.Length*.23f;d<r.Length*.80f;d+=3)deck.Add(r.At(d));
                using(var under=new Pen(Color.FromArgb(239,100,63,36),15))
                using(var face=new Pen(Color.FromArgb(255,199,153,94),13)){
                    g.TranslateTransform(0,3);g.DrawLines(under,deck.ToArray());g.TranslateTransform(0,-3);g.DrawLines(face,deck.ToArray());
                }
                wood.Width=2.0f;
                PointF last=P(0,0);bool first=true;int count=0;
                for(float d=r.Length*.23f;d<r.Length*.80f;d+=6.2f,count++){
                    PointF p=r.At(d),q=r.At(d+1);float dx=q.X-p.X,dy=q.Y-p.Y,n=Math.Max(.1f,Len(p,q));
                    float nx=-dy/n,ny=dx/n;if(ny<0){nx=-nx;ny=-ny;}
                    PointF near=P(p.X+nx*7,p.Y+ny*7),far=P(p.X-nx*7,p.Y-ny*7);
                    if(r.Style==2 && count%4==0){using(var log=new Pen(Color.FromArgb(220,119,82,49),5.5f))g.DrawLine(log,far.X,far.Y+2,near.X+3,near.Y+4);}
                    g.DrawLine(wood,far,near);g.DrawLine(sun,far.X+1,far.Y-1,near.X+1,near.Y-1);
                    if(count%3==0||first){
                        PointF top=P(far.X,far.Y-(r.Style==1?17:8));g.DrawLine(wood,far,top);
                        if(!first)g.DrawLine(cable,last,top);
                        if(r.Style==1&&count%6==0)g.DrawLine(cable,near.X,near.Y,near.X+3,near.Y+12);
                        last=top;first=false;
                    }
                }
            }
        }
        public void DrawRoads(Graphics g){g.DrawImageUnscaled(drawing,0,0);}
        public void DrawTraveller(Graphics g,float time){
            PointF p=Position;float swing=moving?(float)Math.Sin(walkPhase):0;
            if(porter!=null){
                PointF back=P(p.X-53*look,p.Y+4);float remain=53;PointF from=p;
                for(int i=track.Count-1;i>=0;i--){var target=track[i];float length=Len(from,target);
                    if(length>=remain){float t=remain/Math.Max(.1f,length);back=P(from.X+(target.X-from.X)*t,from.Y+(target.Y-from.Y)*t);break;}
                    remain-=length;from=target;back=target;}
                if(donkey!=null)DrawStamp(g,donkey,back,46,look,-swing,0);
                DrawStamp(g,porter,p,78,look,swing,time);return;
            }
            var save=g.Save();
            using(var ink=new Pen(Color.FromArgb(241,66,42,28),2.4f))
            using(var coat=new SolidBrush(Color.FromArgb(248,46,90,91)))
            using(var leather=new SolidBrush(Color.FromArgb(243,117,63,34)))
            using(var straw=new SolidBrush(Color.FromArgb(248,205,159,81)))
            using(var light=new SolidBrush(Color.FromArgb(253,255,207,91)))
            using(var red=new SolidBrush(Color.FromArgb(245,172,68,41)))
            using(var shade=new SolidBrush(Color.FromArgb(68,60,40,21))){
                g.TranslateTransform(p.X,p.Y);g.ScaleTransform(look,1);
                g.FillEllipse(shade,-19,-3,47,8);
                float bob=moving?Math.Abs(swing)*1.8f:0;
                g.DrawLines(ink,new[]{P(-5,-14),P(-5-swing*4,-7),P(-6-swing*8,0),P(-2-swing*8,0)});
                g.DrawLines(ink,new[]{P(4,-14),P(5+swing*4,-7),P(6+swing*8,0),P(10+swing*8,0)});
                g.TranslateTransform(0,-bob);
                var cloak=new[]{P(-6,-40),P(4,-40),P(11,-28),P(8,-15),P(-1,-13),P(-12,-17),P(-10,-29)};
                g.FillPolygon(coat,cloak);g.DrawPolygon(ink,cloak);
                g.FillRectangle(leather,-14,-36,7,14);g.DrawLine(ink,-9,-35,5,-18);
                g.FillEllipse(straw,-5,-52,13,16);
                g.FillPolygon(straw,new[]{P(-17,-44),P(-3,-58),P(4,-57),P(17,-45),P(8,-42),P(-12,-42)});
                g.DrawLines(ink,new[]{P(-17,-44),P(-3,-58),P(4,-57),P(17,-45),P(-15,-44)});
                g.DrawLines(ink,new[]{P(5,-32),P(12,-25),P(21,-30)});
                float flutter=(float)Math.Sin(time*3)*1.1f;
                g.DrawLine(ink,19,-33,32,-37);g.DrawLine(ink,31,-37,32+flutter,-30);
                g.FillEllipse(red,25+flutter,-30,15,17);g.FillEllipse(light,28+flutter,-28,9,13);
                g.DrawLine(ink,28+flutter,-30,36+flutter,-30);g.DrawLine(ink,29+flutter,-13,36+flutter,-13);
                g.DrawLine(ink,32+flutter,-13,32+flutter,-8);
            }g.Restore(save);
        }
        static void DrawStamp(Graphics g,Bitmap skin,PointF feet,float height,float facing,float swing,float time){
            float w=skin.Width*height/skin.Height;
            var state=g.Save();g.TranslateTransform(feet.X,feet.Y);g.ScaleTransform(facing,1);
            using(var shade=new SolidBrush(Color.FromArgb(50,60,42,26)))g.FillEllipse(shade,-w*.43f,-2,w*.9f,5);
            float rise=Math.Abs(swing)*1.4f;g.TranslateTransform(0,-rise);g.RotateTransform(swing*1.2f);
            // A strip at the ankles changes angle against the planted foot; the upper leather stays registered.
            float ankle=skin.Height*.86f,leg=height*.14f,dx=swing*2.7f;
            g.DrawImage(skin,new RectangleF(-w*.5f,-height,w,height-leg+.45f),new RectangleF(0,0,skin.Width,ankle+.3f),GraphicsUnit.Pixel);
            PointF[] lower={P(-w*.5f,-leg),P(w*.5f,-leg),P(-w*.5f+dx,0)};
            g.DrawImage(skin,lower,new RectangleF(0,ankle,skin.Width,skin.Height-ankle),GraphicsUnit.Pixel);
            if(time>0)using(var light=new SolidBrush(Color.FromArgb(64+(int)(13*Math.Sin(time*2)),255,191,65)))g.FillEllipse(light,w*.31f,-height*.64f,w*.17f,height*.10f);
            g.Restore(state);
        }
        public void Dispose(){drawing.Dispose();if(porter!=null)porter.Dispose();if(donkey!=null)donkey.Dispose();}
    }
}
