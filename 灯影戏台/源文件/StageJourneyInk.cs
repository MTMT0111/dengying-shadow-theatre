using System;
using System.Drawing;
using System.Drawing.Drawing2D;

namespace DengYing
{
    public sealed partial class StageJourney
    {
        static readonly Color Ink=Color.FromArgb(88,52,34),Gold=Color.FromArgb(224,160,68),
            Cream=Color.FromArgb(255,234,169),Jade=Color.FromArgb(66,138,126),
            Scarlet=Color.FromArgb(178,76,50),Rose=Color.FromArgb(190,118,131);
        static void Line(Graphics g,Color c,float w,PointF a,PointF b)
        {using(var p=new Pen(c,w)){p.StartCap=p.EndCap=LineCap.Round;g.DrawLine(p,a,b);}}
        static void Silk(Graphics g,Color c,float w,PointF a,PointF b,PointF d,PointF e)
        {using(var p=new Pen(c,w)){p.StartCap=p.EndCap=LineCap.Round;g.DrawBezier(p,a,b,d,e);}}
        static void Bead(Graphics g,Color c,float x,float y,float rx,float ry)
        {using(var b=new SolidBrush(c))g.FillEllipse(b,x-rx,y-ry,rx*2,ry*2);}
        static void Shape(Graphics g,Color dye,Color edge,params PointF[] vertices)
        {using(var b=new SolidBrush(dye))using(var p=new Pen(edge,2)){g.FillPolygon(b,vertices);g.DrawPolygon(p,vertices);}}
        static void Arc(Graphics g,Color c,float w,float x,float y,float rx,float ry,float a,float sweep)
        {using(var p=new Pen(c,w)){p.StartCap=p.EndCap=LineCap.Round;g.DrawArc(p,x-rx,y-ry,rx*2,ry*2,a,sweep);}}
        static void Leaf(Graphics g,float x,float y,float scale,int dir,Color dye)
        {
            Shape(g,dye,Color.FromArgb(150,Ink),At(x,y),At(x+dir*13*scale,y-12*scale),
                At(x+dir*27*scale,y-14*scale),At(x+dir*17*scale,y-2*scale));
        }
        float Height
        {get{return (id==1?321:339)-(crouch?76:0);}}
        float BodyFoot
        {get{return FootY-(Math.Abs(velocity)>22 && leap<1?4*Math.Abs(Sin(Stride)):0);}}
        PointF Grip(bool back)
        {
            float drive=Limit(Math.Abs(velocity)/220f,0,1),wave=Sin(Stride+(back?3.14f:0))*drive;
            float y=BodyFoot-Height*(back?.56f:.53f),x=back?-15:56;
            x+=18*wave;y-=12*wave;
            if(Battle)
            {
                if(back){x=-6-27*drive;y-=leap*.13f;}
                else if(id==0)
                {
                    x=85+63*Sin((.35f-attackTime)*8.97f)*(attackTime>0?1:0)+23*drive;
                    y+=crouch?17:5;y-=leap*.065f;
                }
                else
                {
                    float swingArc=attackTime>0?Sin((.43f-attackTime)*7.30f):0;
                    x=86+71*swingArc+22*drive;y+=combo==0?14*swingArc:-22*swingArc;
                }
            }
            else
            {
                if(!back && gesture>0)
                {
                    float span=Moment==2?1.50f:1.12f;
                    float extend=Sin(Limit((span-gesture)/span,0,1)*3.14159f);
                    x=68+55*extend;y-=(Route==0?43:76)*extend;
                }
                if(!back && Moment==2 && id==5 && Scene==2){x=58;y=BodyFoot-Height*.68f;}
                if(!back && Moment==2 && id==5 && Scene==1){x=66+18*Sin(clock*2.1f);y+=18*Sin(clock*2.1f);}
            }
            return At(PlayerX+Facing*x,y);
        }
        public PointF Front {get{return Grip(false);}}
        float ButterflyChange
        {get{return id!=2 || Scene!=2?0:Won?1:passage>0?1-Limit(passage/1.15f,0,1):0;}}
        static void FoldIntoWings(Graphics g,float x,float y,float amount)
        {
            float k=1-.91f*amount;
            g.TranslateTransform(x,y-amount*53);g.ScaleTransform(k,k);g.TranslateTransform(-x,-y);
        }
        void Glimmers(Graphics g,float x,float y,Color c,float strength)
        {
            for(int j=0;j<7;j++)
            {
                float a=j*.8976f+clock*.6f,r=14+37*(1-strength);
                float dx=(float)Math.Cos(a),dy=Sin(a);
                Line(g,Color.FromArgb((int)(210*strength),c),2.1f,At(x+dx*r,y+dy*r),At(x+dx*(r+6),y+dy*(r+6)));
            }
        }
        public void Draw(Graphics g,OperaActor actor,OperaObject pieces)
        {
            GraphicsState save=g.Save();
            try
            {
                g.SmoothingMode=SmoothingMode.AntiAlias;g.TranslateTransform(-Camera,0);
                if(Battle)
                {
                    DrawGate(g);
                    foreach(var e in enemies)DrawEnemy(g,e,pieces);
                    foreach(var b in bolts)DrawBolt(g,b);
                    if(GateOpen)DrawPartner(g,actor);
                }
                else
                {
                    if(id==5 && Scene==2)RainMarks(g);
                    DrawPlace(g);DrawPartner(g,actor);
                }
                DrawHero(g,actor);
                if(Battle)DrawWeapon(g);
                else DrawHeldScene(g);
                if(effect>0)Glimmers(g,effectX,effectY,Cream,Math.Min(1,effect/.42f));
                if(!Won && passage<=0 && !Battle)AirTrail(g);
                if(passage>0 || Won)
                {
                    float t=Won?1:1f-Limit(passage/(Battle?1.5f:1.15f),0,1);
                    if(!Battle && id==2 && Scene==2)
                    {
                        DrawButterfly(g,PlayerX+110+88*t,Floor-230-77*t,1.25f,Jade,clock);
                        DrawButterfly(g,PlayerX+155+106*t,Floor-218-109*t,1.12f,Scarlet,clock+1);
                    }
                    else for(int i=0;i<9;i++)
                        Leaf(g,PlayerX+Facing*(30+24*i)+Sin(clock+i)*14,Floor-44-t*(77+12*i),.35f+(i%3)*.12f,Facing,
                            Color.FromArgb(150,id==5?Jade:Gold));
                }
            }
            finally {g.Restore(save);}
        }
        void DrawHero(Graphics g,OperaActor actor)
        {
            float shadow=Limit(1-leap/420,.32f,1);
            Bead(g,Color.FromArgb(35,Ink),PlayerX,Floor+2,42*shadow,4*shadow);
            if(leap<3 && Math.Abs(velocity)>70)
                for(int j=0;j<3;j++)
                {
                    float t=(Stride*.17f+j*.34f)%1,heel=PlayerX-Facing*(14+t*49);
                    Arc(g,Color.FromArgb((int)(96*(1-t)),id==0?Jade:Gold),1.6f,heel,Floor+3,7+t*9,3.5f,18,147);
                }
            if(actor==null || ButterflyChange>=.997f)return;
            float lean=velocity*.014f+Facing*(attackTime>0?6*Sin(attackTime*6.7f):0);
            if(stun>0)lean-=Facing*8;
            var save=g.Save();
            if(ButterflyChange>0)FoldIntoWings(g,PlayerX,BodyFoot-Height*.61f,ButterflyChange);
            actor(g,0,PlayerX,BodyFoot,Height,lean,Facing<0,Front,Grip(true));
            g.Restore(save);
            if(invincible>0 && HitCount>0 && Sin(clock*20)>0)
                Arc(g,Color.FromArgb(139,Cream),2.3f,PlayerX,BodyFoot-110,49,61,110,118);
        }
        void DrawPartner(Graphics g,OperaActor actor)
        {
            if(actor==null || ButterflyChange>=.997f)return;
            float x=PartnerX, h=Battle?326:316;
            bool facesRight=x<PlayerX-15;
            if(Moment==2 && !Battle && Math.Abs(velocity)>46)facesRight=velocity>0;
            int d=facesRight?1:-1;
            float sway=Sin(clock*2);
            float y=Floor-(Moment==2 && Math.Abs(velocity)>45?3*Math.Abs(Sin(Stride+.8f)):0);
            float realReach=gesture>0 || (GateOpen && Battle)?105:73;
            var wrist=At(x+d*realReach,y-h*.56f-(gesture>0?22:5)*sway);
            if(!Battle && id==5 && Scene==2 && Moment==2)wrist=At(x+d*79,y-h*.65f);
            var save=g.Save();
            if(ButterflyChange>0)FoldIntoWings(g,x,y-h*.61f,ButterflyChange);
            actor(g,1,x,y,h,2*sway,facesRight,wrist,At(x-d*20,y-h*.54f));
            g.Restore(save);
        }
        void DrawGate(Graphics g)
        {
            float x=1880,y=Floor;
            if(id==0)
            {
                for(int j=0;j<2;j++)
                {
                    float sign=j==0?-1:1,dx=x+sign*(GateOpen?86:52);
                    Silk(g,Color.FromArgb(178,Jade),10,At(dx,y),At(dx-20*sign,y-50),
                        At(dx+47*sign,y-112),At(dx+63*sign,y-(GateOpen?69:126)));
                    Silk(g,Cream,2.3f,At(dx,y-3),At(dx-9*sign,y-37),At(dx+21*sign,y-86),At(dx+48*sign,y-80));
                }
            }
            else
            {
                for(int n=0;n<4;n++)
                {
                    float px=x-66+n*39,k=GateOpen?.19f:1f;
                    Shape(g,Color.FromArgb(172,Scarlet),Gold,At(px-13,y),At(px-7,y-53*k),
                        At(px+4,y-(92+14*Sin(clock*4+n))*k),At(px+16,y-13*k),At(px+13,y));
                }
                if(GateOpen)DrawFan(g,At(x,y-134),1,0);
            }
            if(GateOpen)Glimmers(g,x,y-139,Gold,.71f);
        }
        void DrawEnemy(Graphics g,Enemy e,OperaObject renderer)
        {
            if(e.Health<=0 && e.Fade<=0)return;
            float opacity=e.Health>0?1:Limit(e.Fade/.72f,0,1);
            float x=e.X+(e.Flash>0?Sin(e.Flash*55)*6:0);
            float y=e.BaseY-(1-opacity)*38;
            float tilt=e.Intent>0?-e.Facing*9:e.Charge>0?e.Facing*13:2.7f*Sin(e.Clock*2.8f);
            Bead(g,Color.FromArgb((int)(37*opacity),Ink),x,Floor+2,e.Height*.23f,4);
            bool drawn=renderer!=null && renderer(g,e.Key,x,y,e.Height,tilt,e.Facing>0,opacity);
            if(!drawn)
            {
                // The embroidered crests also serve during development when an ink plate is missing.
                Color shell=Color.FromArgb((int)(215*opacity),id==0?Jade:Scarlet);
                float cy=y-e.Height*.46f,sz=e.Height*.32f;
                Shape(g,shell,Gold,At(x-sz,cy),At(x-sz*.47f,cy-sz*.72f),At(x+sz*.37f,cy-sz*.9f),
                    At(x+sz,cy),At(x+sz*.3f,cy+sz*.52f),At(x-sz*.53f,cy+sz*.47f));
                Arc(g,Cream,3,x,cy,sz*.55f,sz*.30f,12,259);
            }
            if(e.Intent>0)
            {
                float pulse=.55f+.45f*Sin(e.Clock*17);
                Arc(g,Color.FromArgb((int)(146+71*pulse),Gold),3.7f,x+e.Facing*26,y-e.Height*.64f,
                    19+pulse*8,16+pulse*8,e.Facing<0?115:290,95);
                PointF toe=At(x+e.Facing*33,Floor-6);
                Silk(g,Color.FromArgb(153,id==0?Jade:Scarlet),2.2f,toe,
                    At(toe.X+e.Facing*17,Floor-16),At(toe.X+e.Facing*50,Floor-12),At(toe.X+e.Facing*70,Floor-4));
            }
            if(e.Flash>0)Glimmers(g,x,y-e.Height*.5f,Cream,Math.Min(1,e.Flash/.37f));
        }
        void DrawBolt(Graphics g,Bolt b)
        {
            int d=b.VX>0?1:-1;Color dye=id==0?Jade:Scarlet;
            Silk(g,Color.FromArgb(186,dye),6,At(b.X-44*d,b.Y+5),At(b.X-20*d,b.Y-18),
                 At(b.X-12*d,b.Y-11),At(b.X,b.Y));
            Arc(g,Cream,2.5f,b.X,b.Y,9,8,70,295);
        }
        void DrawWeapon(Graphics g)
        {
            PointF h=Front;
            if(id==0)
            {
                float x=ringTravel>0?ringX:h.X+Facing*19, y=ringTravel>0?ringY:h.Y-9;
                float rx=ringTravel>0?24:20,ry=ringTravel>0?13+8*Math.Abs(Sin(clock*15)):24;
                Arc(g,Ink,6,x,y,rx,ry,0,360);Arc(g,Gold,4,x,y,rx,ry,0,360);Arc(g,Cream,1.8f,x-1,y-1,rx,ry,175,122);
                if(ringTravel>0)Silk(g,Color.FromArgb(145,Scarlet),3,At(x-ringDirection*48,y+13),At(x-ringDirection*30,y-10),At(x-ringDirection*20,y+20),At(x-ringDirection*10,y+5));
            }
            else if(passage>0 && GateOpen)DrawFan(g,h,Facing,Sin(clock*9));
            else
            {
                float a=attackTime<=0?-.94f:combo==0?-.77f+1.52f*(1-attackTime/.43f):.77f-1.58f*(1-attackTime/.43f);
                float dx=(float)Math.Cos(a)*Facing,dy=Sin(a);
                var near=At(h.X-dx*52,h.Y-dy*52);var tip=At(h.X+dx*139,h.Y+dy*139);
                Line(g,Ink,7,near,tip);Line(g,Scarlet,4.5f,near,tip);
                Line(g,Gold,6,At(tip.X-dx*22,tip.Y-dy*22),tip);Line(g,Gold,6,near,At(near.X+dx*15,near.Y+dy*15));
                if(attackTime>.08f && attackTime<.34f)
                    Arc(g,Color.FromArgb(163,Cream),3,h.X,h.Y,132,101,Facing>0?-49:132,64);
            }
        }
        static void DrawFan(Graphics g,PointF grip,int d,float oscillation)
        {
            float x=grip.X+d*18,y=grip.Y-36+oscillation*7;
            Shape(g,Color.FromArgb(218,Jade),Ink,grip,At(x-d*34,y-19),At(x-d*17,y-44),
                At(x+d*6,y-55),At(x+d*39,y-46),At(x+d*43,y-17));
            for(int i=-2;i<=2;i++)Line(g,Gold,1.4f,grip,At(x+d*i*14,y-41+Math.Abs(i)*4));
        }
        static void DrawBook(Graphics g,float x,float y,float k,Color ink)
        {
            Shape(g,Color.FromArgb(230,239,210,154),ink,At(x-36*k,y-14*k),At(x-5*k,y-10*k),
                At(x,y-6*k),At(x+8*k,y-12*k),At(x+34*k,y-19*k),At(x+30*k,y+5*k),
                At(x+4*k,y+11*k),At(x-32*k,y+11*k));
            Line(g,ink,1.8f,At(x,y-5*k),At(x+2*k,y+9*k));
            for(int j=0;j<3;j++)Line(g,Color.FromArgb(128,ink),1,At(x-24*k+j*6*k,y-6*k),At(x-22*k+j*6*k,y+4*k));
        }
        static void DrawBoat(Graphics g,float x,float y,float size)
        {
            Shape(g,Color.FromArgb(224,132,83,49),Ink,At(x-153*size,y-11*size),At(x-95*size,y+1*size),
                At(x+85*size,y+1*size),At(x+156*size,y-21*size),At(x+114*size,y+17*size),
                At(x-91*size,y+19*size),At(x-139*size,y+6*size));
            Silk(g,Gold,1.8f,At(x-122*size,y-2*size),At(x-70*size,y+11*size),
                At(x+55*size,y+15*size),At(x+133*size,y-3*size));
        }
        static void DrawParasol(Graphics g,PointF grip,int d,float open,float lift=0)
        {
            float x=grip.X+23*d,y=grip.Y-87-lift,span=76*open;
            Line(g,Ink,4.5f,grip,At(x,y-18));Line(g,Gold,2,grip,At(x,y-18));
            using(var path=new GraphicsPath())
            {
                path.AddBezier(At(x-span,y+11),At(x-span*.63f,y-10),At(x-span*.30f,y-23),At(x,y-29));
                path.AddBezier(At(x,y-29),At(x+span*.46f,y-14),At(x+span*.86f,y+1),At(x+span,y+10));
                path.AddBezier(At(x+span,y+10),At(x+span*.30f,y+18),At(x-span*.37f,y+7),At(x-span,y+11));
                using(var brush=new SolidBrush(Color.FromArgb(227,218,163,87)))using(var p=new Pen(Ink,2.2f))
                {g.FillPath(brush,path);g.DrawPath(p,path);}
            }
            for(int i=-2;i<=2;i++)Line(g,Color.FromArgb(160,Scarlet),1.1f,At(x,y-27),At(x+i*span*.31f,y+11));
        }
        static void DrawButterfly(Graphics g,float x,float y,float size,Color dye,float phase)
        {
            float w=size*(.64f+.36f*Math.Abs(Sin(phase*5)))*24;
            for(int j=-1;j<=1;j+=2)
            {
                var a=At(x,y);
                Shape(g,Color.FromArgb(218,dye),Ink,a,At(x+j*w*.5f,y-15*size),At(x+j*w,y-17*size),
                    At(x+j*w*.85f,y-2*size),At(x+j*w*.39f,y+6*size),At(x+j*w*.37f,y+13*size));
                Line(g,Cream,1.3f,a,At(x+j*w*.74f,y-10*size));Bead(g,Gold,x+j*w*.56f,y-5*size,2,2);
            }
            Line(g,Ink,2,At(x,y-4*size),At(x,y+9*size));
        }
        void DrawPlace(Graphics g)
        {
            float x=FocusX,y=Floor;
            if(Legacy)
            {
                if(id==3){DrawBook(g,x,y-142,1.3f,Ink);DrawTable(g,x,y);}
                else {DrawTable(g,x,y);Medallion(g,x,y-143);}
                return;
            }
            if(id==5)
            {
                if(Scene==0)
                {
                    if(Moment!=0){DrawBoat(g,x,y-4,.82f);Pole(g,x-92,y-4,-.21f);}
                    else Lotus(g,x-83,y-2,1);
                }
                else if(Scene==1)
                {
                    float at=Moment==2?PlayerX+52:x;
                    DrawBoat(g,at,y-2,1.06f);
                    if(Moment!=2)Pole(g,x-58,y-10,-.31f);
                    Mooring(g,x+155,y+1);
                }
                else if(Moment<2)DrawParasol(g,At(x-71,y-102),1,Moment==0?.30f:.90f);
                else {Mooring(g,x,y+2);Lotus(g,x+70,y,1);}
            }
            else
            {
                if(Scene==0){DrawTable(g,x,y);DrawBook(g,x-4,y-142,1.44f,Ink);}
                else if(Scene==1){Mooring(g,x,y);Willow(g,x+14,y-29);}
                else {Lotus(g,x-21,y,1.16f);Lotus(g,x+20,y+2,.79f);DrawButterfly(g,x+9,y-103+Sin(clock*2)*9,.64f,Rose,clock);}
            }
            if(Moment==1)
            {
                // Two tangible alternatives flank the place where the partners meet.
                float cy=y-184;
                if(id==2)
                {
                    if(Scene==0){DrawBook(g,x-60,cy,1,Ink);Silk(g,Scarlet,4,At(x+44,cy+12),At(x+86,cy+35),At(x+69,cy-22),At(x+88,cy-14));}
                    else if(Scene==1){Willow(g,x-66,cy+9);Leaf(g,x+49,cy+6,1.34f,1,Rose);}
                    else {DrawButterfly(g,x-65,cy,1,Jade,clock);DrawButterfly(g,x+65,cy-3,1,Scarlet,clock+.8f);}
                }
                else if(Scene==1){Pole(g,x-65,cy+42,-.28f);DrawFan(g,At(x+57,cy+15),1,0);}
                else {Lotus(g,x-62,cy+14,.69f);DrawParasol(g,At(x+58,cy+18),1,.48f);}
                float selected=x+(Route==0?-59:61);
                Arc(g,Color.FromArgb(165,Gold),2,selected,cy+27,23,5,10,160);
            }
        }
        static void DrawTable(Graphics g,float x,float y)
        {
            Line(g,Ink,7,At(x-39,y-132),At(x-44,y-4));Line(g,Ink,7,At(x+38,y-132),At(x+43,y-4));
            Line(g,Ink,11,At(x-61,y-132),At(x+63,y-132));Line(g,Gold,2,At(x-61,y-136),At(x+62,y-136));
        }
        static void Medallion(Graphics g,float x,float y)
        {Bead(g,Ink,x,y,16,15);Arc(g,Gold,3,x,y,13,12,0,360);Shape(g,Gold,Gold,At(x-3,y-4),At(x+4,y-3),At(x+3,y+4),At(x-4,y+3));}
        static void Mooring(Graphics g,float x,float y)
        {Line(g,Ink,10,At(x,y-75),At(x,y));Line(g,Gold,3,At(x-5,y-63),At(x+5,y-65));}
        static void Pole(Graphics g,float x,float y,float angle)
        {
            float dx=Sin(angle);
            Line(g,Ink,4.5f,At(x,y),At(x+dx*141,y-139));Line(g,Gold,1.7f,At(x-1,y),At(x+dx*141-1,y-138));
            Line(g,Ink,8,At(x,y),At(x+dx*20,y-18));
        }
        static void Lotus(Graphics g,float x,float y,float k)
        {
            Silk(g,Jade,2.4f,At(x,y),At(x+11*k,y-18*k),At(x-8*k,y-32*k),At(x,y-58*k));
            for(int j=-1;j<=1;j++)Shape(g,Color.FromArgb(222,Rose),Color.FromArgb(160,Scarlet),
                At(x,y-48*k),At(x+j*12*k-4*k,y-55*k),At(x+j*13*k,y-(j==0?71:65)*k),At(x+j*11*k+5*k,y-55*k));
            Leaf(g,x,y-13*k,.78f*k,-1,Jade);
        }
        static void Willow(Graphics g,float x,float y)
        {
            Silk(g,Ink,2.8f,At(x,y),At(x-4,y-44),At(x+23,y-66),At(x+41,y-69));
            for(int i=0;i<5;i++)Leaf(g,x+i*7,y-17-i*10,.62f,i%2==0?1:-1,Jade);
        }
        void DrawHeldScene(Graphics g)
        {
            if(Legacy || ButterflyChange>0)return;
            PointF h=Front;int dir=Facing;
            if(!Battle && Scene>0 && (Choices&1)!=0)
                Silk(g,Color.FromArgb(210,id==2?Scarlet:Gold),3,h,At(h.X-dir*6,h.Y+10),
                    At(h.X-dir*23,h.Y+14),At(h.X-dir*31,h.Y+11+Sin(clock*3)*4));
            if(Moment==0 && gesture<=0)return;
            if(id==5)
            {
                if(Scene==2 && (Moment>=2 || gesture>0))DrawParasol(g,h,dir,Route==0?1.52f:1.42f,42);
                else if(Scene==1 && (Moment==2 || gesture>0))
                {
                    if(Route==0)
                    {
                        float dx=dir*(.30f+.32f*Sin(clock*2.4f));
                        var tip=At(h.X+dx*113,h.Y+113);
                        Line(g,Ink,4.5f,At(h.X-dx*48,h.Y-48),tip);
                        Line(g,Gold,1.5f,At(h.X-dx*48-1,h.Y-48),At(tip.X-1,tip.Y));
                        Line(g,Ink,8,At(tip.X-dx*23,tip.Y-23),tip);
                    }
                    else DrawFan(g,h,dir,Sin(clock*4));
                }
                else if(gesture>0 && Moment==1)Lotus(g,h.X,h.Y,.69f);
            }
            else
            {
                if(Scene==0 && (gesture>0 || Moment==2))
                {
                    if(Route==0)DrawBook(g,h.X+12*dir,h.Y,1,Ink);
                    else Silk(g,Scarlet,4,h,At(h.X+11*dir,h.Y+27),At(h.X+46*dir,h.Y+12),At(h.X+57*dir,h.Y+20));
                }
                if(Scene==1 && Moment>=1){if(Route==0)Willow(g,h.X,h.Y);else Leaf(g,h.X,h.Y,.92f,dir,Rose);}
                if(Scene==2 && Moment>=1)
                {
                    DrawButterfly(g,h.X+6*dir,h.Y-22+Sin(clock*4)*7,.75f,Route==0?Jade:Scarlet,clock);
                    if(Moment==2)DrawButterfly(g,PartnerX-63,Floor-190+Sin(clock*3)*11,.78f,Rose,clock+.7f);
                }
            }
        }
        void RainMarks(Graphics g)
        {
            PointF grip=Front;
            for(int i=0;i<37;i++)
            {
                float x=Camera+(i*173.7f+clock*41)%1600,y=(i*137+clock*284)%704;
                if(Moment>=2 && y>grip.Y-118 && Math.Abs(x-(grip.X+Facing*23))<76*(Route==0?1.52f:1.42f))continue;
                Line(g,Color.FromArgb(71,Jade),1.1f,At(x,y),At(x-5,y+18));
            }
        }
        void AirTrail(Graphics g)
        {
            if(gesture>0)return;
            if(Math.Abs(FocusX-PlayerX)<=170)
            {
                float x=FocusX+(Moment==0?0:14);
                Glimmers(g,x,Floor-148,Gold,.52f+.21f*Sin(clock*2.8f));return;
            }
            int d=FocusX>PlayerX?1:-1;
            for(int i=0;i<3;i++)
            {
                float t=(clock*.34f+i*.33f)%1;
                Leaf(g,PlayerX+d*(94+t*103),Floor-65-Sin(t*3.14f)*28,.37f,d,
                    Color.FromArgb((int)(125*Sin(t*3.14f)),id==5?Jade:Gold));
            }
        }
    }
}
