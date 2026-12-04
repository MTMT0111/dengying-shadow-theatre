using System;
using System.Drawing;
using System.Drawing.Drawing2D;

namespace DengYing
{
    internal static class Scenery
    {
        private static readonly Color Ink = Color.FromArgb(60, 43, 38);
        private static readonly Color Timber = Color.FromArgb(132, 77, 52);
        private static readonly Color Edge = Color.FromArgb(189, 131, 76);
        private static readonly Color Bronze = Color.FromArgb(162, 119, 63);
        private static readonly Color Cord = Color.FromArgb(41, 63, 78);

        private static float Sin(double v) { return (float)Math.Sin(v); }
        private static PointF P(float x, float y) { return new PointF(x, y); }
        private static float Limit(float value) { return Math.Max(0f, Math.Min(1f, value)); }
        private static Color A(int alpha, Color c) { return Color.FromArgb(alpha, c); }

        private static void Stroke(Graphics g, Color color, float width, params PointF[] points)
        {
            using (Pen pen = new Pen(color, width))
            {
                pen.LineJoin = LineJoin.Round;
                pen.StartCap = pen.EndCap = LineCap.Round;
                g.DrawLines(pen, points);
            }
        }

        private static void Shape(Graphics g, Color fill, params PointF[] points)
        {
            using (Brush brush = new SolidBrush(fill)) g.FillPolygon(brush, points);
        }

        private static void Dot(Graphics g, Color c, float x, float y, float r)
        {
            using (Brush brush = new SolidBrush(c)) g.FillEllipse(brush, x - r, y - r, 2*r, 2*r);
        }

        private static void Glow(Graphics g, PointF center, float rx, float ry, Color light)
        {
            using (GraphicsPath p = new GraphicsPath())
            {
                p.AddEllipse(center.X-rx, center.Y-ry, rx*2f, ry*2f);
                using (PathGradientBrush b = new PathGradientBrush(p))
                {
                    b.CenterPoint = center;
                    b.CenterColor = light;
                    b.SurroundColors = new Color[] { A(0, light) };
                    g.FillPath(b, p);
                }
            }
        }

        private static void Beam(Graphics g, PointF a, PointF b, float width, Color wood)
        {
            // A separate thin upper edge leaves the timbers readable where they interlock.
            Stroke(g, Ink, width + 2.4f, a, b);
            Stroke(g, wood, width, a, b);
            float offset = width * .26f;
            Stroke(g, A(138, Edge), Math.Max(.9f, width * .13f),
                P(a.X, a.Y-offset), P(b.X, b.Y-offset));
        }

        private static float Deck(float x)
        {
            float t = (x - 865f)/535f;
            return 675f + 123f*t*t*t*t;
        }

        private static float Rib(float x)
        {
            float t = (x - 865f)/535f;
            return 720f + 164f*t*t;
        }

        private static void CurvedRail(Graphics g, float from, float to, float offset,
            bool underside, float width, Color color)
        {
            // Short Hermite segments keep the crown walkable for both puppets.
            using (Pen pen = new Pen(color,width))
            using (GraphicsPath rail = new GraphicsPath())
            {
                pen.StartCap = pen.EndCap = LineCap.Round;
                for(int i=0;i<8;i++)
                {
                    float x1=from+(to-from)*i/8f, x2=from+(to-from)*(i+1)/8f;
                    float t1=(x1-865f)/535f, t2=(x2-865f)/535f, u=(x2-x1)/3f;
                    float y1=(underside ? Rib(x1) : Deck(x1))+offset;
                    float y2=(underside ? Rib(x2) : Deck(x2))+offset;
                    float slope1=(underside ? 328f*t1 : 492f*t1*t1*t1)/535f;
                    float slope2=(underside ? 328f*t2 : 492f*t2*t2*t2)/535f;
                    rail.AddBezier(P(x1,y1),P(x1+u,y1+u*slope1),P(x2-u,y2-u*slope2),P(x2,y2));
                }
                g.DrawPath(pen,rail);
            }
        }

        public static void Bridge(Graphics g, float time)
        {
            GraphicsState st = g.Save();
            try
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                const float left = 330f, right = 1400f;
                foreach (float end in new float[] { left, right })
                {
                    float sign = end == left ? 1f : -1f;
                    Shape(g, Color.FromArgb(71,65,55),P(end-16*sign,808),P(end+25*sign,817),
                        P(end+5*sign,873),P(end-26*sign,889));
                    Stroke(g, A(175,Edge), 2f, P(end-14*sign,810),P(end+20*sign,819));
                    Stroke(g, Color.FromArgb(82,81,65), 2f, P(end-14*sign,853),P(end+11*sign,846));
                }

                // The shorter sloping beams interlock under the deck; no pier interrupts the arch.
                CurvedRail(g,left,right,0,true,18f,Ink);
                CurvedRail(g,left,right,-1,true,12f,Timber);
                CurvedRail(g,left,right,-6,true,1.8f,Edge);
                const int spans = 12;
                float span = (right-left)/spans;
                for (int i=0; i<spans; i++)
                {
                    float x = left+i*span, next = x+span;
                    Beam(g,P(x,Deck(x)+17),P(next,Rib(next)-4),5.7f,Color.FromArgb(125,82,58));
                }
                for (int i=0; i<spans; i++)
                {
                    float x = left+i*span, next = x+span;
                    Beam(g,P(x,Rib(x)-3),P(next,Deck(next)+17),9f,
                        i%2==0 ? Timber : Color.FromArgb(147,85,54));
                    float tx=x+(next-x)*.34f, ty=(Rib(x)-3)*.66f+(Deck(next)+17)*.34f;
                    Stroke(g, A(115,Ink), .9f, P(tx-6,ty+1),P(tx+8,ty-3));
                    Dot(g,Ink,x,Rib(x)-2.5f,3.4f);
                    Dot(g,Edge,x-.5f,Rib(x)-3.3f,1.5f);
                }
                CurvedRail(g,left,right,12,false,17.5f,Ink);
                CurvedRail(g,left,right,10,false,10f,Timber);
                CurvedRail(g,left,right,6,false,2.4f,Edge);
                CurvedRail(g,left,right,0,false,6f,Color.FromArgb(70,47,42));
                CurvedRail(g,left,right,-2,false,1.4f,Color.FromArgb(186,139,85));

                Color rail = Color.FromArgb(116,83,61);
                CurvedRail(g,left,right,-36,false,4.8f,rail);
                CurvedRail(g,left,right,-37,false,1.0f,A(150,Edge));
                CurvedRail(g,left,right,-14,false,2.7f,rail);
                for (int i=0;i<=spans;i++)
                {
                    float x=left+i*span;
                    float y=Deck(x);
                    Beam(g,P(x,y-1),P(x,y-44),5.4f,rail);
                    Shape(g,Edge,P(x-3,y-45),P(x,y-49),P(x+3,y-45),P(x,y-43));
                    if (i < spans)
                    {
                        float mid=x+span*.5f, my=Deck(mid)-25;
                        Stroke(g, A(178,rail), 2f, P(mid-9,my),P(mid,my-11),
                            P(mid+9,my),P(mid,my+11),P(mid-9,my));
                        if(i==2 || i==9) RailFlower(g,P(mid,my));
                    }
                }

                // Small, dim side lamps sit beneath the shoulders of the wooden arch.
                foreach (float x in new float[] { left+102f,right-100f })
                {
                    float top=Rib(x)+2;
                    Stroke(g,A(200,Ink),1.4f,P(x,top),P(x,top+11));
                    GraphicsState lamp=g.Save();
                    try
                    {
                        g.TranslateTransform(x,top+11);
                        g.RotateTransform(1.1f*Sin(time*.8f+x));
                        g.ScaleTransform(.43f,.43f);
                        LampBody(g,time+x,false);
                    }
                    finally { g.Restore(lamp); }
                }
            }
            finally { g.Restore(st); }
        }

        private static void RailFlower(Graphics g, PointF center)
        {
            // A leather plum blossom tied into the rail. Both the heart and petals are cut through.
            using(GraphicsPath blossom=new GraphicsPath(FillMode.Alternate))
            using(Brush paper=new SolidBrush(Color.FromArgb(215,112,61,45)))
            {
                PointF[] edge=new PointF[60];
                for(int i=0;i<edge.Length;i++)
                {
                    double a=2.0*Math.PI*i/edge.Length;
                    float radius=10.2f+2.2f*(float)Math.Cos(5*a);
                    edge[i]=P(center.X+radius*(float)Math.Cos(a),center.Y+.87f*radius*Sin(a));
                }
                blossom.AddPolygon(edge);
                blossom.AddEllipse(center.X-1.9f,center.Y-1.9f,3.8f,3.8f);
                for(int i=0;i<5;i++)
                {
                    double a=i*2.0*Math.PI/5f;
                    float x=center.X+6.7f*(float)Math.Cos(a),y=center.Y+5.8f*Sin(a);
                    blossom.AddEllipse(x-2,y-1.8f,4,3.6f);
                }
                g.FillPath(paper,blossom);
            }
        }

        public static void Hook(Graphics g, PointF target, float t)
        {
            GraphicsState st=g.Save();
            try
            {
                g.TranslateTransform(target.X,target.Y);
                g.SmoothingMode=SmoothingMode.AntiAlias;
                // The narrow upright seats the working bracket directly in the bridge deck.
                float foot=Deck(target.X+81f)-target.Y+7f;
                if(foot>-21f)
                {
                    Shape(g,Ink,P(75,-72),P(86,-72),P(88,foot),P(74,foot));
                    Shape(g,Color.FromArgb(122,85,56),P(77,-70),P(84,-70),
                        P(85,foot-3),P(77,foot-3));
                    Stroke(g,A(128,Edge),1.3f,P(78,-68),P(78,foot-5));
                    Shape(g,Ink,P(72,foot-8),P(90,foot-8),P(92,foot+1),P(70,foot+1));
                    Stroke(g,Edge,1f,P(73,foot-7),P(89,foot-7));
                }
                Shape(g,Ink,P(72,-80),P(82,-85),P(91,-79),P(90,-22),P(80,-16),P(72,-22));
                Shape(g,Timber,P(76,-76),P(82,-79),P(87,-75),P(86,-26),P(81,-23),P(76,-27));
                Dot(g,Edge,81,-69,2.2f); Dot(g,Edge,81,-34,2.1f);
                Beam(g,P(76,-34),P(37,-56),4f,Timber);
                Beam(g,P(79,-63),P(26,-58),7f,Timber);
                Beam(g,P(26,-58),P(4,-44),5.7f,Timber);
                Stroke(g,A(180,Edge),1.2f,P(45,-53),P(48,-55),P(53,-54),
                    P(55,-51),P(51,-49),P(48,-51));
                Stroke(g,Ink,3f,P(5,-44),P(1,-38),P(2,-27));
                using (GraphicsPath hook=new GraphicsPath())
                {
                    hook.AddBezier(2,-29, 2,-21, -4,-16, -4,-9);
                    hook.AddBezier(-4,-9, -4,-4, -3,-1, 0,0);
                    hook.AddBezier(0,0, 4,1, 7,-4, 7,-8);
                    using (Pen p=new Pen(Ink,4.8f)){p.StartCap=p.EndCap=LineCap.Round;g.DrawPath(p,hook);}
                    using (Pen p=new Pen(Edge,2f)){p.StartCap=p.EndCap=LineCap.Round;g.DrawPath(p,hook);}
                }
                Dot(g,Color.FromArgb(208+(int)(18*Sin(t*2)),177,122),0,-.7f,1.4f);
            }
            finally { g.Restore(st); }
        }

        public static void Light(Graphics g, PointF ring, float time, float scale)
        {
            if (!(scale>0f)) return;
            GraphicsState st=g.Save();
            try
            {
                g.SmoothingMode=SmoothingMode.AntiAlias;
                g.TranslateTransform(ring.X,ring.Y);
                g.ScaleTransform(scale,scale);
                LampBody(g,time,true);
            }
            finally {g.Restore(st);}
        }

        public static void SettledLight(Graphics g, PointF ring, float time)
        {
            float rise=Limit(time/1.05f);
            rise=rise*rise*(3f-2f*rise);
            if(rise<=0) return;
            GraphicsState st=g.Save();
            try
            {
                g.SmoothingMode=SmoothingMode.AntiAlias;
                g.TranslateTransform(ring.X,ring.Y);
                Glow(g,P(0,43),52+13*rise,59+11*rise,
                    Color.FromArgb((int)(67*rise),253,202,98));
                Glow(g,P(0,44),11,23,Color.FromArgb((int)(79*rise),255,234,148));
                // Project the pierced silhouettes to either side so the actual silk lamp stays legible.
                float ink=rise*Limit((time-.14f)/.66f);
                if(ink>0)
                {
                    float breath=Sin(time*1.25f);
                    Swallow(g,P(-26-10*rise,38-9*rise),.65f+.17f*rise,1,-10+1.1f*breath,ink);
                    Swallow(g,P(29+9*rise,49+3*rise),.62f+.14f*rise,-1,11-.8f*breath,ink*.89f);
                }
            }
            finally {g.Restore(st);}
        }

        private static void Swallow(Graphics g, PointF position, float scale, int facing,
            float tilt, float opacity)
        {
            GraphicsState st=g.Save();
            try
            {
                g.TranslateTransform(position.X,position.Y);
                g.RotateTransform(tilt);
                g.ScaleTransform(scale*facing,scale);
                using(GraphicsPath p=new GraphicsPath(FillMode.Alternate))
                using(Brush ink=new SolidBrush(Color.FromArgb((int)(196*opacity),126,57,37)))
                {
                    // Crescent wing, two pointed streamers, short beak. The little holes
                    // are part of this same path, so the scene actually shows through.
                    p.StartFigure();
                    p.AddBezier(-23,10,-17,6,-11,4,-7,1);
                    p.AddBezier(-7,1,-14,-5,-17,-12,-20,-22);
                    p.AddBezier(-20,-22,-9,-17,-2,-10,2,-5);
                    p.AddBezier(2,-5,5,-8,9,-9,12,-7);
                    p.AddLine(12,-7,19,-7);p.AddLine(19,-7,13,-3);
                    p.AddBezier(13,-3,11,2,6,5,2,5);
                    p.AddBezier(2,5,3,9,5,12,8,15);
                    p.AddBezier(8,15,1,14,-4,11,-7,7);
                    p.AddLine(-7,7,-21,16);p.AddLine(-21,16,-14,8);
                    p.AddLine(-14,8,-23,10);p.CloseFigure();
                    p.StartFigure();p.AddBezier(-15,-17,-9,-12,-4,-8,-1,-4);
                    p.AddBezier(-1,-4,-6,-5,-12,-12,-15,-17);p.CloseFigure();
                    p.StartFigure();p.AddBezier(-6,3,-2,0,3,-1,7,-2);
                    p.AddBezier(7,-2,3,1,-2,4,-6,3);p.CloseFigure();
                    p.AddEllipse(9f,-6f,1.7f,1.7f);
                    g.FillPath(ink,p);
                }
            }
            finally { g.Restore(st); }
        }

        private static void LampBody(Graphics g, float time, bool bright)
        {
            float sway=Sin(time*2.1)*2.2f;
            Color frame=bright ? Color.FromArgb(90,59,38) : Color.FromArgb(89,57,45);
            Color silk=bright ? Color.FromArgb(247,191,92) : Color.FromArgb(177,98,58);
            if (bright)
                Glow(g,P(0,43),49,53,Color.FromArgb(38+(int)(7*Sin(time*5.4)),255,193,83));
            using (Pen shadow=new Pen(frame,2.7f))
            using (Pen rim=new Pen(Color.FromArgb(190,149,86),1.25f))
            {
                g.DrawEllipse(shadow,-4,.05f,8,11);
                g.DrawArc(rim,-4,.05f,8,11,190,155);
            }
            // The external ring's uppermost point is the anchor (0,0).
            Stroke(g,frame,2.6f,P(0,10),P(0,15));
            Shape(g,frame,P(-21,22),P(-9,17),P(-4,13),P(4,13),P(9,17),P(21,22),P(17,25),P(-17,25));
            Stroke(g,Edge,1.1f,P(-19,22),P(-8,19),P(7,19),P(19,22));
            Stroke(g,Color.FromArgb(216,156,72),.95f,P(-11,21),P(-4,17),P(0,15),P(5,18),P(11,21));
            Dot(g,frame,-20,24,1.6f);Dot(g,frame,20,24,1.6f);
            PointF[] body={P(-16,24),P(16,24),P(20,33),P(17,57),P(10,64),P(-10,64),P(-17,57),P(-20,33)};
            using (GraphicsPath skin=new GraphicsPath())
            {
                skin.AddPolygon(body);
                using (LinearGradientBrush b=new LinearGradientBrush(P(-20,40),P(20,40),
                    Color.FromArgb(173,88,48),silk))
                {
                    ColorBlend mix=new ColorBlend(5);
                    mix.Positions=new float[] {0,.18f,.48f,.76f,1};
                    mix.Colors=new Color[]{Color.FromArgb(160,79,41),silk,
                        bright ? Color.FromArgb(255,231,152) : Color.FromArgb(201,144,72),
                        silk,Color.FromArgb(170,90,46)};
                    b.InterpolationColors=mix;
                    g.FillPath(b,skin);
                }
                using (Pen line=new Pen(frame,2f)) g.DrawPath(line,skin);
            }
            Stroke(g,A(185,frame),1.6f,P(-8,25),P(-10,34),P(-8,57),P(-6,63));
            Stroke(g,A(185,frame),1.6f,P(8,25),P(10,34),P(8,57),P(6,63));
            Stroke(g,A(135,frame),1.0f,P(-18,32),P(0,34),P(18,32));
            Stroke(g,A(125,frame),1.0f,P(-16,56),P(0,59),P(16,56));
            Stroke(g,A(180,frame),1.1f,P(0,39),P(4,44),P(0,49),P(-4,44),P(0,39));
            using(Pen petal=new Pen(Color.FromArgb(160,144,70,42),.95f))
            {
                for(int j=-1;j<=1;j+=2)
                {
                    g.DrawBezier(petal,P(0,40),P(j*5,34),P(j*8,41),P(j*3.8f,43));
                    g.DrawBezier(petal,P(0,48),P(j*5,55),P(j*8,47),P(j*3.8f,45));
                    g.DrawBezier(petal,P(j*11.3f,48),P(j*13,42),P(j*15.7f,46),P(j*13.2f,51));
                }
            }
            Dot(g,bright ? Color.FromArgb(255,246,184) : Edge,0,44,1.6f);
            Shape(g,frame,P(-13,62),P(13,62),P(14,65),P(5,68),P(-5,68),P(-14,65));
            Stroke(g,Edge,1f,P(-10,64),P(10,64));
            Stroke(g,frame,1.7f,P(0,67),P(0,74));
            Dot(g,Bronze,0,74,2.2f);
            for(int n=-2;n<=2;n++)
                Stroke(g,n%2==0 ? Color.FromArgb(150,59,41) : Color.FromArgb(187,87,45),
                    1.1f,P(n*.45f,76),P(sway+n*1.35f,83+(2-Math.Abs(n))*1.4f));
        }

        private static PointF Polar(float radius, float degrees)
        {
            double radians=degrees*Math.PI/180.0;
            return P(radius*(float)Math.Cos(radians),radius*(float)Math.Sin(radians));
        }

        private static GraphicsPath CoinOutline()
        {
            const float r=31f;
            GraphicsPath face=new GraphicsPath(FillMode.Alternate);
            float prev=-90f;
            // Three V-shaped file marks interrupt the actual outer rim in the lower right quadrant.
            foreach(float a in new float[]{5f,27f,50f})
            {
                face.AddArc(-r,-r,2*r,2*r,prev,a-5f-prev);
                face.AddLine(Polar(r,a-5f),Polar(r-5.6f,a));
                face.AddLine(Polar(r-5.6f,a),Polar(r,a+5f));
                prev=a+5f;
            }
            face.AddArc(-r,-r,2*r,2*r,prev,270f-prev);
            face.CloseFigure();
            face.AddRectangle(new RectangleF(-6.8f,-6.8f,13.6f,13.6f));
            return face;
        }

        public static void Coin(Graphics g, PointF grip, float turn, int marks, float time)
        {
            GraphicsState st=g.Save();
            try
            {
                g.SmoothingMode=SmoothingMode.AntiAlias;
                g.TranslateTransform(grip.X,grip.Y);
                float t=Limit(turn), width=.20f+.80f*Sin(t*Math.PI*.5);
                float swing=(1.9f-t*.8f)*Sin(time*1.9);
                g.RotateTransform(swing);
                const float centerY=55f;
                using(Pen rear=new Pen(Cord,3.3f))
                    g.DrawBezier(rear,P(0,0),P(6,16),P(6,39),P(1,centerY+3));
                GraphicsState faceState=g.Save();
                try
                {
                    g.TranslateTransform(0,centerY);
                    g.ScaleTransform(width,1);
                    using(GraphicsPath face=CoinOutline())
                    using(LinearGradientBrush gold=new LinearGradientBrush(P(-29,-23),P(27,26),
                        Color.FromArgb(221,170,87),Color.FromArgb(128,90,56)))
                    using(Pen rim=new Pen(Color.FromArgb(73,56,39),2.4f))
                    {
                        g.FillPath(gold,face);
                        g.DrawPath(rim,face);
                    }
                    using(Pen emboss=new Pen(Color.FromArgb(146,97,53),1.2f))
                    using(Pen glint=new Pen(Color.FromArgb(221,178,102),1.3f))
                    {
                        g.DrawArc(emboss,-25.7f,-25.7f,51.4f,51.4f,55,306);
                        g.DrawArc(glint,-28.8f,-28.8f,57.6f,57.6f,167,93);
                        g.DrawRectangle(emboss,-8.3f,-8.3f,16.6f,16.6f);
                        g.DrawLine(glint,-8.3f,8.3f,8.3f,8.3f);
                        // Low-relief wear, engraved by the rim rather than across the file marks.
                        g.DrawArc(emboss,-20,-21,39,41,126,15);
                        g.DrawArc(glint,-22,-22,42,41,195,20);
                        g.DrawLine(emboss,-17.5f,10,-15,13.3f);
                        g.DrawLine(glint,11,-17,14,-14.3f);
                    }
                    float[] angles = {5f,27f,50f};
                    int visible=Math.Max(0,Math.Min(3,marks));
                    for(int i=0;i<visible;i++)
                    {
                        float angle=angles[i];
                        PointF nick=Polar(25.6f,angle);
                        Stroke(g,Color.FromArgb(253,221,145),2f,Polar(30.3f,angle-4.5f),nick);
                        if(i==visible-1)
                            Glow(g,nick,6,6,Color.FromArgb(76+(int)(18*Sin(time*4)),255,223,137));
                    }
                }
                finally{g.Restore(faceState);}
                // Draw the front strand last: it disappears through the square hole.
                using(Pen thread=new Pen(Cord,3.4f))
                using(Pen threadLight=new Pen(Color.FromArgb(113,135,135),.9f))
                {
                    thread.StartCap=thread.EndCap=LineCap.Round;
                    g.DrawBezier(thread,P(0,0),P(-4,13),P(-2,centerY-10),P(.7f,centerY+1));
                    g.DrawBezier(threadLight,P(-1,2),P(-4,15),P(-2.5f,centerY-9),P(0,centerY-1));
                }
            }
            finally{g.Restore(st);}
        }

        private static void Ripple(Graphics g, float x, float y, float energy, float size)
        {
            if(energy<=0 || size<=0) return;
            Color pale=Color.FromArgb((int)(142*Limit(energy)),181,187,153);
            Color shade=Color.FromArgb((int)(111*Limit(energy)),54,82,78);
            float h=2.4f+size*.085f;
            using(Pen light=new Pen(pale,1.6f))
            using(Pen dark=new Pen(shade,2.8f))
            {
                light.StartCap=light.EndCap=LineCap.Round;
                g.DrawArc(dark,x-size,y-h,size*2,h*2,13,123);
                g.DrawArc(light,x-size,y-h,size*2,h*2,19,105);
                g.DrawArc(light,x-size,y-h,size*2,h*2,181,52);
                g.DrawArc(light,x-size,y-h,size*2,h*2,260,46);
            }
        }

        public static void Ripples(Graphics g, float boatX, float y, float time, float sail, int pushes)
        {
            GraphicsState st=g.Save();
            try
            {
                g.SmoothingMode=SmoothingMode.AntiAlias;
                float progress=Limit(sail)*2f;
                float stroke=Limit((progress-Math.Max(0,Math.Min(2,pushes)))/.88f);
                // Each pull grows rings as the boat moves; after a pull quiet wake lines remain.
                float contact=boatX+315f-259f*stroke;
                for(int i=0;i<3;i++)
                {
                    float phase=Limit((stroke-.24f-i*.08f)/.76f);
                    float energy=Sin(phase*Math.PI)*(.88f-.15f*i);
                    Ripple(g,contact-i*3,y+1.5f*i,energy,9+phase*(34+i*10));
                }
                if(progress>0f)
                {
                    float level=Limit(progress)*.46f;
                    Ripple(g,boatX-399,y+5,level,39+3*Sin(time*1.1));
                    Ripple(g,boatX-431,y+8,level*.61f,47+5*Sin(time*.88));
                    Ripple(g,boatX+424,y+4,level*.63f,29+2*Sin(time*.9));
                }
            }
            finally{g.Restore(st);}
        }
    }
}

