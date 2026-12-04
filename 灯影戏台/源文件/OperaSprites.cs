using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;

namespace DengYing
{
    // Coordinates in the registration file are fractions of the trimmed artwork.
    // Each joint is registered on the drawn piece, independent of its on-screen size.
    internal sealed class OperaSprites : IDisposable
    {
        sealed class Cell : IDisposable
        {
            public readonly Bitmap Ink, Shadow;
            public readonly int OriginalWidth, OriginalHeight;
            public Cell(string path)
            {
                using (var original = new Bitmap(path))
                {
                    OriginalWidth=original.Width; OriginalHeight=original.Height;
                    float ratio = Math.Min(1, 760f / Math.Max(original.Width, original.Height));
                    Ink = new Bitmap(Math.Max(1,(int)(original.Width*ratio)), Math.Max(1,(int)(original.Height*ratio)), PixelFormat.Format32bppPArgb);
                    using (var g = Graphics.FromImage(Ink))
                    using (var attr = new ImageAttributes())
                    {
                        attr.SetWrapMode(WrapMode.TileFlipXY);
                        g.InterpolationMode=InterpolationMode.HighQualityBicubic;
                        g.DrawImage(original,new Rectangle(0,0,Ink.Width,Ink.Height),0,0,original.Width,original.Height,GraphicsUnit.Pixel,attr);
                    }
                }
                Shadow = new Bitmap(Math.Max(1,Ink.Width/3),Math.Max(1,Ink.Height/3),PixelFormat.Format32bppPArgb);
                using (var g = Graphics.FromImage(Shadow))
                using (var attr = new ImageAttributes())
                {
                    var tint = new ColorMatrix();
                    tint.Matrix00=tint.Matrix11=tint.Matrix22=0; tint.Matrix33=.26f;
                    tint.Matrix40=.15f; tint.Matrix41=.09f; tint.Matrix42=.03f;
                    attr.SetColorMatrix(tint);
                    g.InterpolationMode=InterpolationMode.HighQualityBicubic;
                    g.DrawImage(Ink,new Rectangle(0,0,Shadow.Width,Shadow.Height),0,0,Ink.Width,Ink.Height,GraphicsUnit.Pixel,attr);
                }
            }
            public void Dispose(){ Ink.Dispose();Shadow.Dispose(); }
        }

        sealed class Puppet : IDisposable
        {
            public readonly Cell Skin, Upper, Arm;
            public readonly Cell WalkingSkin,FrontLeg,BackLeg;
            public PointF FrontKnee,BackKnee,FrontLegRoot,BackLegRoot;
            // foot, sleeve pivot, elbow on loose piece, and fingers on loose piece.
            public PointF Sole, Pin, Root, Tip, Shoulder, UpperRoot, UpperTip, RestHand, OtherHand;
            public bool HasRestHand, HasOtherHand;
            static PointF[] ReadPins(string path)
            {
                string[] fields=File.ReadAllText(path).Trim().Split((char[])null,StringSplitOptions.RemoveEmptyEntries);
                if(fields.Length%2!=0) throw new InvalidDataException(path);
                var result=new PointF[fields.Length/2];
                for(int j=0;j<result.Length;j++)
                    result[j]=new PointF(Single.Parse(fields[2*j],CultureInfo.InvariantCulture),Single.Parse(fields[2*j+1],CultureInfo.InvariantCulture));
                return result;
            }
            public Puppet(string folder,string name,bool partner)
            {
                string prefix=Path.Combine(folder,name);
                string rig=prefix+(partner?"-partner-rig.pin":"-rig.pin");
                bool jointed=File.Exists(rig);
                string coreFile=prefix+(partner?"-partner-core.png":"-core.png");
                Skin=new Cell(File.Exists(coreFile)?coreFile:prefix+(partner?"-partner.png":"-hero.png"));
                string armFile=prefix+(partner?"-partner-arm.png":"-arm.png");
                if(File.Exists(armFile)) Arm=new Cell(armFile);
                Sole=new PointF(.5f,.98f);
                Pin=new PointF(partner?.39f:.61f,.35f);
                Root=new PointF(.08f,.48f);
                Tip=new PointF(.95f,.48f);
                string registration=prefix+(partner?"-partner.pin":"-hero.pin");
                if(File.Exists(registration))
                {
                    var pins=ReadPins(registration);
                    if(pins.Length!=4) throw new InvalidDataException(registration);
                    Sole=pins[0]; Pin=pins[1]; Root=pins[2]; Tip=pins[3];
                }
                if(jointed)
                {
                    var pins=ReadPins(rig);
                    if(pins.Length!=3 && pins.Length!=4)throw new InvalidDataException(rig);
                    Shoulder=pins[0];UpperRoot=pins[1];UpperTip=pins[2];
                    Upper=new Cell(prefix+(partner?"-partner-upper.png":"-upper.png"));
                    if(pins.Length==4){OtherHand=pins[3];HasOtherHand=true;}
                }
                string hands=prefix+(partner?"-partner-hands.pin":"-hands.pin");
                if(File.Exists(hands))
                {
                    var pins=ReadPins(hands);
                    if(pins.Length!=2)throw new InvalidDataException(hands);
                    RestHand=pins[0];OtherHand=pins[1];
                    HasOtherHand=HasRestHand=true;
                }
                if(!partner && (name=="nezha" || name=="wukong"))
                {
                    string root=Path.Combine(Path.GetDirectoryName(Path.GetFullPath(folder)),"游卷画件",name);
                    if(File.Exists(root+"-legs.pin") && File.Exists(root+"-stride-core.png") &&
                       File.Exists(root+"-leg-a.png") && File.Exists(root+"-leg-b.png"))
                    {
                        var pins=ReadPins(root+"-legs.pin");
                        if(pins.Length!=4)throw new InvalidDataException(root+"-legs.pin");
                        FrontKnee=pins[0];BackKnee=pins[1];FrontLegRoot=pins[2];BackLegRoot=pins[3];
                        WalkingSkin=new Cell(root+"-stride-core.png");
                        FrontLeg=new Cell(root+"-leg-a.png");BackLeg=new Cell(root+"-leg-b.png");
                    }
                }
            }
            public void Dispose()
            {
                Skin.Dispose();if(Arm!=null)Arm.Dispose();if(Upper!=null)Upper.Dispose();
                if(WalkingSkin!=null)WalkingSkin.Dispose();if(FrontLeg!=null)FrontLeg.Dispose();if(BackLeg!=null)BackLeg.Dispose();
            }
        }

        readonly Puppet[] players;
        float gaitPhase,gaitSpeed,gaitLift;
        public void SetGait(float phase,float speed,float lift)
        {gaitPhase=phase;gaitSpeed=Math.Abs(speed);gaitLift=Math.Max(0,lift);}
        public OperaSprites(string folder,string key)
        {
            var lead=new Puppet(folder,key,false);
            try { players=new[]{lead,new Puppet(folder,key,true)}; }
            catch { lead.Dispose();throw; }
        }

        static PointF Blend(PointF origin,PointF u,PointF v,float x,float y)
        { return new PointF(origin.X+x*u.X+y*v.X,origin.Y+x*u.Y+y*v.Y); }

        static void Print(Graphics g,Cell cell,PointF pivot,PointF at,PointF u,PointF v,bool shadow)
        {
            float w=cell.Ink.Width,h=cell.Ink.Height;
            PointF origin=Blend(at,u,v,-pivot.X*w,-pivot.Y*h);
            if(shadow) {origin.X+=5.5f;origin.Y+=6;}
            var corners=new[]{origin,Blend(origin,u,v,w,0),Blend(origin,u,v,0,h)};
            g.DrawImage(shadow?cell.Shadow:cell.Ink,corners);
        }

        static void JointPrint(Graphics g,Cell cell,PointF root,PointF tip,PointF at,PointF goal,bool shadow)
        {
            float dx=goal.X-at.X,dy=goal.Y-at.Y;
            float lx=(tip.X-root.X)*cell.Ink.Width;
            float ly=(tip.Y-root.Y)*cell.Ink.Height;
            float den=lx*lx+ly*ly;
            if(den<1||dx*dx+dy*dy<2) return;
            float a=(dx*lx+dy*ly)/den,b=(dy*lx-dx*ly)/den;
            Print(g,cell,root,at,new PointF(a,b),new PointF(-b,a),shadow);
        }

        static float Distance(PointF a,PointF b)
        { float x=a.X-b.X,y=a.Y-b.Y;return (float)Math.Sqrt(x*x+y*y); }
        static PointF Elbow(PointF shoulder,PointF hand,float upper,float fore,bool facesLeft)
        {
            float reach=Math.Max(.01f,Distance(hand,shoulder));
            // An extreme reach can stretch slightly at the rivets. Inside normal range the two pieces remain rigid.
            float d=Math.Min(reach,upper+fore-.01f);
            d=Math.Max(d,Math.Abs(upper-fore)+.01f);
            float along=(upper*upper-fore*fore+d*d)/(2*d);
            float across=(float)Math.Sqrt(Math.Max(0f,upper*upper-along*along))*(facesLeft?-1:1);
            float x=(hand.X-shoulder.X)/reach,y=(hand.Y-shoulder.Y)/reach;
            return new PointF(shoulder.X+along*x-across*y,shoulder.Y+along*y+across*x);
        }
        static PointF OnSkin(Puppet p,PointF mark,PointF feet,PointF u,PointF v)
        { return Blend(feet,u,v,(mark.X-p.Sole.X)*p.Skin.Ink.Width,(mark.Y-p.Sole.Y)*p.Skin.Ink.Height); }

        static void Leg(Graphics g,Puppet puppet,Cell part,PointF root,PointF knee,
            PointF feet,PointF u,PointF v,float angle,bool shadow)
        {
            PointF at=OnSkin(puppet,knee,feet,u,v);
            float c=(float)Math.Cos(angle),s=(float)Math.Sin(angle);
            float kx=part.OriginalWidth/(float)part.Ink.Width*puppet.Skin.Ink.Width/puppet.Skin.OriginalWidth;
            float ky=part.OriginalHeight/(float)part.Ink.Height*puppet.Skin.Ink.Height/puppet.Skin.OriginalHeight;
            var axisX=new PointF((u.X*c+v.X*s)*kx,(u.Y*c+v.Y*s)*kx);
            var axisY=new PointF((-u.X*s+v.X*c)*ky,(-u.Y*s+v.Y*c)*ky);
            Print(g,part,root,at,axisX,axisY,shadow);
        }

        public void Draw(Graphics g,int which,float footX,float footY,float height,float leanDegrees,bool mirror,PointF frontWrist,PointF rearWrist)
        {
            Puppet p=players[which];
            float scale=height/p.Skin.Ink.Height;
            double angle=leanDegrees*Math.PI/180;
            float c=(float)Math.Cos(angle)*scale,s=(float)Math.Sin(angle)*scale;
            PointF u=new PointF(mirror?-c:c,mirror?-s:s),v=new PointF(-s,c);
            var feet=new PointF(footX,footY);
            PointF pin=OnSkin(p,p.Pin,feet,u,v);
            PointF shoulder=p.Upper==null?pin:OnSkin(p,p.Shoulder,feet,u,v);
            PointF elbow=pin;
            if(p.Upper!=null)
                elbow=Elbow(shoulder,frontWrist,Math.Max(15f,Distance(shoulder,pin)),height*.234f,(which==1)!=mirror);
            PointF front=p.Arm==null && p.HasRestHand?OnSkin(p,p.RestHand,feet,u,v):frontWrist;
            PointF rear=p.HasOtherHand?OnSkin(p,p.OtherHand,feet,u,v):rearWrist;
            using(var mainRod=new Pen(Color.FromArgb(75,59,43,24),2.1f))
            using(var wristRod=new Pen(Color.FromArgb(which==0?105:78,63,47,32),which==0?2.0f:1.6f))
            {
                g.DrawLine(mainRod,shoulder,new PointF(footX+(which==0?-78:72),827));
                g.DrawLine(wristRod,front,new PointF(footX+(which==0?104:-99),820));
                if(p.HasOtherHand)g.DrawLine(wristRod,rear,new PointF(footX+(which==0?38:-29),826));
            }
            for(int pass=0;pass<2;pass++)
            {
                bool shadow=pass==0;
                bool walking=p.WalkingSkin!=null && (gaitSpeed>4f || gaitLift>.5f);
                float frontAngle=0;
                if(walking)
                {
                    float lift=Math.Min(1,gaitLift/105);
                    float rhythm=(float)Math.Sin(gaitPhase)*Math.Min(1,gaitSpeed/235)*(1-lift);
                    Leg(g,p,p.BackLeg,p.BackLegRoot,p.BackKnee,feet,u,v,.39f*rhythm+.53f*lift,shadow);
                    frontAngle=-.43f*rhythm-.44f*lift;
                }
                if(p.Upper!=null) JointPrint(g,p.Upper,p.UpperRoot,p.UpperTip,shoulder,elbow,shadow);
                Print(g,walking?p.WalkingSkin:p.Skin,p.Sole,feet,u,v,shadow);
                if(walking)Leg(g,p,p.FrontLeg,p.FrontLegRoot,p.FrontKnee,feet,u,v,frontAngle,shadow);
                if(p.Arm!=null) JointPrint(g,p.Arm,p.Root,p.Tip,elbow,frontWrist,shadow);
            }
        }
        public void Dispose(){foreach(var p in players)p.Dispose();}
    }
}
