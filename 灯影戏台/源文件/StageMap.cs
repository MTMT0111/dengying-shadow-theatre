using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

namespace DengYing
{
    internal sealed class StageMap : IDisposable
    {
        internal static readonly string[] Keys = {"river","nezha","wukong","liangzhu","xixiang","wjiapo","baishe"};
        // Centers in the 1600 by 900 painted map. Every mark can be reached with a keyboard.
        internal static readonly PointF[] Places = {
            new PointF(795,418),new PointF(1278,135),new PointF(353,149),new PointF(1184,633),
            new PointF(430,705),new PointF(258,441),new PointF(1341,448)
        };
        private static readonly SizeF[] HitRadii={
            new SizeF(230,159),new SizeF(242,139),new SizeF(233,139),new SizeF(215,142),
            new SizeF(252,149),new SizeF(200,143),new SizeF(215,127)
        };
        private readonly Bitmap paper;
        public readonly MapWalk Walk;
        private readonly string progressDirectory;
        public int Selected {get; private set;}
        private readonly bool[] played = new bool[Keys.Length];
        public int CompletedCount {get;private set;}

        internal static Bitmap LoadPlate(string path)
        {
            using(var image=Image.FromFile(path))
            {
                var plate=new Bitmap(1600,900,PixelFormat.Format32bppPArgb);
                using(Graphics g=Graphics.FromImage(plate))
                {
                    g.InterpolationMode=InterpolationMode.HighQualityBicubic;
                    // Register the back of each painted floor a little above the puppets' soles.
                    // The artwork above and below that line can be framed separately without moving a rod or a target.
                    int floor=0;
                    switch(Path.GetFileNameWithoutExtension(path)){
                        case "nezha-bg": floor=741;break;
                        case "wukong-bg": floor=733;break;
                        case "liangzhu-bg": floor=730;break;
                        case "xixiang-bg": floor=711;break;
                        case "baishe-bg": floor=737;break;
                    }
                    if(floor==0)g.DrawImage(image,new Rectangle(0,0,1600,900));
                    else{
                        const int feetLine=699;
                        float split=image.Height*floor/900f;
                        using(var edge=new ImageAttributes()){
                            edge.SetWrapMode(WrapMode.TileFlipXY);
                            g.DrawImage(image,new Rectangle(0,0,1600,feetLine),0,0,image.Width,split,GraphicsUnit.Pixel,edge);
                            g.DrawImage(image,new Rectangle(0,feetLine,1600,900-feetLine),0,split,image.Width,image.Height-split,GraphicsUnit.Pixel,edge);
                        }
                    }
                }
                return plate;
            }
        }
        public StageMap(string directory,string progressDirectory){
            this.progressDirectory=progressDirectory;paper=LoadPlate(Path.Combine(directory,"map.jpg"));
            Walk=new MapWalk(Path.Combine(Directory.GetParent(directory).FullName,"游卷画件"));RefreshProgress();
        }
        internal static string UserProgressDirectory(){
            string custom=Environment.GetEnvironmentVariable("DENGYING_SAVE_DIR");
            if(!String.IsNullOrWhiteSpace(custom))return custom;
            string local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            return String.IsNullOrEmpty(local)?null:Path.Combine(local,"DengYing","WanXiangXiXia","seals-v1");
        }
        private string Seal(int id){return Path.Combine(progressDirectory,Keys[id]+".seal");}
        public void RefreshProgress(){
            if(String.IsNullOrEmpty(progressDirectory))return;
            for(int i=0;i<Keys.Length;i++)if(!played[i]&&File.Exists(Seal(i))){played[i]=true;CompletedCount++;}
        }
        public void MarkPlayed(int id){
            if(id<0||id>=Keys.Length||played[id])return;
            played[id]=true;CompletedCount++;
            if(String.IsNullOrEmpty(progressDirectory))return;
            try {
                Directory.CreateDirectory(progressDirectory);
                // Separate per-opera seals also allow two local windows to finish different plays concurrently.
                using(File.Open(Seal(id),FileMode.OpenOrCreate,FileAccess.Write,FileShare.ReadWrite)){ }
            }catch(IOException){}catch(UnauthorizedAccessException){}
        }
        internal static RectangleF Area(Size view)
        {
            // Fill normal 16:10 and 16:9 displays while keeping the seven doors and stage floor reachable.
            float cover=Math.Max(view.Width/1600f,view.Height/900f);
            float k=Math.Min(cover,Math.Min(view.Width/1390f,view.Height/790f));
            return new RectangleF((view.Width-1600*k)*.5f,(view.Height-900*k)*.5f,1600*k,900*k);
        }
        internal static PointF Position(Size view,Point at)
        {
            var box=Area(view);
            return new PointF((at.X-box.X)*1600/Math.Max(1,box.Width),(at.Y-box.Y)*900/Math.Max(1,box.Height));
        }
        public int Hit(PointF at)
        {
            float best=1f;int result=-1;
            for(int i=0;i<Places.Length;i++)
            {
                float dx=(at.X-Places[i].X)/HitRadii[i].Width,dy=(at.Y-Places[i].Y)/HitRadii[i].Height;
                float d=dx*dx+dy*dy;
                if(d<=best){best=d;result=i;}
            }
            return result;
        }
        public void Select(int i){if(i>=0 && i<Places.Length) Selected=i;}
        public void Move(int dx,int dy)
        {
            PointF p=Places[Selected];float best=float.MaxValue;int candidate=-1;
            for(int i=0;i<Places.Length;i++){
                float x=Places[i].X-p.X,y=Places[i].Y-p.Y;
                float along=x*dx+y*dy,side=Math.Abs(x*dy-y*dx);
                if(along<12 || along<side*.3f)continue;
                float score=(x*x+y*y)*(1+side/along*2f);
                if(score<best){best=score;candidate=i;}
            }
            if(candidate>=0)Select(candidate);
        }
        internal static void ExtendEdges(Graphics g,Bitmap plate,Size size,RectangleF box)
        {
            var screen=new RectangleF(0,0,size.Width,size.Height);
            using(var margin=new Region(screen))
            using(var brush=new TextureBrush(plate,WrapMode.TileFlipXY))
            using(var transform=new Matrix(box.Width/plate.Width,0,0,box.Height/plate.Height,box.Left,box.Top)){
                margin.Exclude(box);brush.Transform=transform;g.FillRegion(brush,margin);
            }
            Color ink=Color.FromArgb(112,49,35,23),clear=Color.FromArgb(0,49,35,23);
            if(box.Top>.5f){
                Wash(g,new RectangleF(0,0,size.Width,box.Top),ink,clear,90);
                Wash(g,new RectangleF(0,box.Bottom,size.Width,size.Height-box.Bottom),clear,ink,90);
            }else if(box.Left>.5f){
                Wash(g,new RectangleF(0,0,box.Left,size.Height),ink,clear,0);
                Wash(g,new RectangleF(box.Right,0,size.Width-box.Right,size.Height),clear,ink,0);
            }
        }
        private static void Wash(Graphics g,RectangleF area,Color first,Color last,float angle){
            using(var veil=new LinearGradientBrush(area,first,last,angle))g.FillRectangle(veil,area);
        }
        public void Backdrop(Graphics g,Size size,RectangleF box){ExtendEdges(g,paper,size,box);}
        public void Draw(Graphics g, float time)
        {
            var world=g.Save();Walk.Camera(g);
            g.DrawImageUnscaled(paper,0,0);
            Walk.DrawRoads(g);
            if(CompletedCount==Keys.Length)DrawLanterns(g,time);
            for(int i=0;i<Places.Length;i++){
                bool focus=i==Selected;
                float breath=focus?(float)(.5+.5*Math.Sin(time*2.8)):0;
                PointF a=Places[i];
                if(focus)
                {
                    using(var shape=new GraphicsPath()){
                        shape.AddEllipse(a.X-143,a.Y-98,286,196);
                        using(var wash=new PathGradientBrush(shape)){
                            wash.CenterColor=Color.FromArgb((int)(34+20*breath),255,224,130);
                            wash.SurroundColors=new[]{Color.FromArgb(0,255,222,132)};
                            g.FillPath(wash,shape);
                        }
                    }
                    float spread=64+7*breath;
                    var rim=new RectangleF(a.X-spread,a.Y+42,spread*2,35);
                    using(var under=new Pen(Color.FromArgb(185,122,57,32),3.8f))
                    using(var gilt=new Pen(Color.FromArgb(238,255,222,139),1.65f)){
                        g.DrawArc(under,rim,6,63);g.DrawArc(under,rim,111,63);
                        g.DrawArc(gilt,rim,6,63);g.DrawArc(gilt,rim,111,63);
                    }
                }
                // Small seals sit at the base of each village. Only the chosen seal carries a flame.
                float x=a.X,y=a.Y+60,r=focus?19:8;
                PointF[] diamond={new PointF(x,y-r),new PointF(x+r,y),new PointF(x,y+r),new PointF(x-r,y)};
                using(var fill=new SolidBrush(Color.FromArgb(focus?237:196,played[i]?34:129,played[i]?105:54,played[i]?76:37)))
                using(var line=new Pen(Color.FromArgb(focus?238:197,245,214,152),focus?2.2f:1.2f))
                {
                    g.FillPolygon(fill,diamond);g.DrawPolygon(line,diamond);
                    if(focus){
                        g.DrawArc(line,x-31,y-20,62,40,200,61);g.DrawArc(line,x-31,y-20,62,40,20,61);
                        using(var flame=new SolidBrush(Color.FromArgb(249,251,221,135))){
                            g.FillEllipse(flame,x-3.4f,y-6-breath,6.8f,12+breath);
                        }
                    }
                }
            }
            Walk.DrawTraveller(g,time);
            g.Restore(world);
        }
        private static void DrawLanterns(Graphics g,float time)
        {
            // Seven paper lanterns hang from the rail directly beneath the painted theatre's eave.
            using(var cord=new Pen(Color.FromArgb(220,107,65,31),1.6f))
            using(var brass=new Pen(Color.FromArgb(240,229,184,90),1.35f))
            using(var ribbon=new SolidBrush(Color.FromArgb(243,153,57,32))){
                g.DrawBezier(cord,649,345,736,357,856,357,944,345);
                for(int i=0;i<7;i++){
                    float x=664+44*i, droop=1-(i-3)*(i-3)/9f, y=349+7*droop;
                    float swing=(float)Math.Sin(time*1.15+i*.82)*1.2f;
                    g.DrawLine(cord,x,y,x+swing,y+7);x+=swing;y+=14;
                    using(var path=new GraphicsPath()){
                        path.AddEllipse(x-23,y-24,46,48);
                        using(var halo=new PathGradientBrush(path)){
                            halo.CenterColor=Color.FromArgb(121,255,204,90);halo.SurroundColors=new[]{Color.FromArgb(0,255,204,90)};g.FillPath(halo,path);
                        }
                    }
                    g.FillEllipse(ribbon,x-8.5f,y-8,17,17);
                    using(var core=new SolidBrush(Color.FromArgb(245,255,195+(int)(8*Math.Sin(i+time*1.6)),82)))
                        g.FillEllipse(core,x-6.2f,y-6.3f,12.4f,13);
                    g.DrawLine(brass,x-5,y-8,x+5,y-8);g.DrawLine(brass,x-5,y+8,x+5,y+8);
                    g.DrawLine(cord,x,y+9,x+swing,y+15);g.DrawLine(brass,x-1+swing,y+15,x+1+swing,y+15);
                }
            }
        }
        public void Dispose(){Walk.Dispose();paper.Dispose();}
    }

    internal enum Charm { None, Map, Pause, Resume, Replay, Sound, Exit }

    internal static class TheatreCharms
    {
        private static readonly Charm[] InPlay={Charm.Map,Charm.Pause};
        private static readonly Charm[] MapTop={Charm.Pause};
        private static readonly Charm[] Paused={Charm.Resume,Charm.Replay,Charm.Map,Charm.Sound,Charm.Exit};
        private static readonly Charm[] MapPaused={Charm.Resume,Charm.Sound,Charm.Exit};
        private static readonly Charm[] End={Charm.Replay,Charm.Map};
        private static Charm[] Row(bool map,bool paused,bool done){
            if(paused)return map?MapPaused:Paused;
            if(done)return End;
            return map?MapTop:InPlay;
        }
        private static RectangleF Box(Size size,int i,int count,bool centered){
            float unit=Math.Min(size.Width/1100f,size.Height/700f);
            unit=Math.Max(.58f,Math.Min(1.45f,unit));
            float d=(centered?76:44)*unit, space=(centered?19:9)*unit;
            float w=count*d+(count-1)*space;
            float x=centered?(size.Width-w)/2:size.Width-w-21*unit;
            float y=centered?size.Height*.78f:17*unit;
            return new RectangleF(x+i*(d+space),y,d,d);
        }
        public static Charm Hit(Size size,Point p,bool map,bool paused,bool done){
            var row=Row(map,paused,done);
            for(int i=0;i<row.Length;i++)if(Box(size,i,row.Length,paused||done).Contains(p))return row[i];
            return Charm.None;
        }
        public static void Draw(Graphics g,Size size,bool map,bool paused,bool done,bool muted,Charm hover)
        {
            var row=Row(map,paused,done);
            if(paused)using(var veil=new SolidBrush(Color.FromArgb(92,30,21,17)))g.FillRectangle(veil,0,0,size.Width,size.Height);
            for(int i=0;i<row.Length;i++)
            {
                RectangleF b=Box(size,i,row.Length,paused||done);Charm icon=row[i];
                GraphicsState saved=g.Save();
                try {
                    g.TranslateTransform(b.X,b.Y);g.ScaleTransform(b.Width/48f,b.Height/48f);
                    g.SmoothingMode=SmoothingMode.AntiAlias;
                    bool over=icon==hover;
                    using(var plate=new SolidBrush(Color.FromArgb(over||paused||done?218:154,over?122:51,over?57:46,over?37:36)))
                    using(var rim=new Pen(Color.FromArgb(204,222,184,115),1f))
                    using(var pen=new Pen(Color.FromArgb(242,252,225,162),2.3f))
                    {
                        pen.StartCap=pen.EndCap=LineCap.Round;pen.LineJoin=LineJoin.Round;
                        g.FillEllipse(plate,2,2,44,44);g.DrawEllipse(rim,2,2,44,44);
                        switch(icon){
                          case Charm.Map:
                            g.DrawLines(pen,new[]{new PointF(12,15),new PointF(20,12),new PointF(28,16),new PointF(36,13),
                                new PointF(36,32),new PointF(28,35),new PointF(20,31),new PointF(12,34),new PointF(12,15)});
                            g.DrawLine(pen,20,13,20,30);g.DrawLine(pen,28,16,28,34);break;
                          case Charm.Pause:g.DrawLine(pen,19,15,19,33);g.DrawLine(pen,29,15,29,33);break;
                          case Charm.Resume:g.DrawPolygon(pen,new[]{new Point(18,13),new Point(34,24),new Point(18,35)});break;
                          case Charm.Replay:g.DrawArc(pen,13,13,23,23,195,319);
                            g.DrawLines(pen,new[]{new Point(12,15),new Point(12,23),new Point(19,22)});break;
                          case Charm.Sound:g.DrawPolygon(pen,new[]{new Point(12,21),new Point(17,21),new Point(24,15),new Point(24,33),new Point(17,27),new Point(12,27)});
                            if(muted){g.DrawLine(pen,29,21,35,27);g.DrawLine(pen,35,21,29,27);}
                            else{g.DrawArc(pen,16,17,15,14,-55,110);g.DrawArc(pen,16,13,20,22,-55,110);}break;
                          case Charm.Exit:g.DrawLine(pen,16,16,32,32);g.DrawLine(pen,32,16,16,32);break;
                        }
                    }
                }finally{g.Restore(saved);}
            }
        }
    }
}
