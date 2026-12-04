using System;
using System.Collections.Generic;
using System.Drawing;

namespace DengYing
{
    public delegate bool OperaObject(Graphics g,string key,float centerX,float groundY,
        float height,float tiltDegrees,bool mirror,float opacity);

    public sealed partial class StageJourney
    {
        public const float Floor=710;
        public sealed class Enemy
        {
            public string Key {get;internal set;}
            public float X {get;internal set;}
            public float BaseY {get;internal set;}
            public float Height {get;internal set;}
            public int Health {get;internal set;}
            public float Intent {get;internal set;}
            public int Facing {get;internal set;}
            internal int Kind, PreviousSwing;
            internal float Home, Clock, Recovery, Charge, Flash, Fade, Pattern;
        }
        sealed class Bolt
        {
            public float X,Y,VX,Life;
            public bool High;
        }
        readonly int id;
        readonly Action<string> play;
        readonly List<Enemy> enemies=new List<Enemy>();
        readonly List<Bolt> bolts=new List<Bolt>();
        public IEnumerable<Enemy> Enemies {get {return enemies.AsReadOnly();}}
        public int Scene {get;private set;}
        public int Moment {get;private set;}
        public int Route {get;private set;}
        public int Choices {get;private set;}
        public int Defeated {get;private set;}
        public int HitCount {get;private set;}
        public int Recoveries {get;private set;}
        public int AttackCount {get;private set;}
        public int JumpCount {get;private set;}
        public bool GateOpen {get;private set;}
        public bool IsField {get;private set;}
        public bool Won {get;private set;}
        public float PlayerX {get;private set;}
        public float Camera {get;private set;}
        public float Stride {get;private set;}
        public float Lift {get{return leap;}}
        public float Speed {get{return velocity;}}
        public int Facing {get;private set;}
        public float FootY {get{return Floor-leap;}}
        public float FocusX {get;private set;}
        public float PartnerX {get;private set;}
        public bool PlayingGesture {get{return gesture>0 || passage>0;}}
        public bool Battle {get{return id==0 || id==1;}}
        bool Legacy {get{return id==3 || id==4;}}
        float clock,velocity,leap,rise,gesture,passage,stun,invincible;
        float stepGlow,attackTime,attackWait,ringTravel,ringX,ringY,effectX,effectY,effect;
        float touchGoal,partnerGoal;
        bool groundOrder, pointerHeld, lastKey, suppressKey, crouch;
        int lastY,armed,swing,breath,combo,ringDirection;
        Enemy targetEnemy;
        float ringOriginX,ringOriginY;
        static readonly string[][] Names={
            new[]{"sea-crab","sea-shrimp","sea-turtle"},
            new[]{"fire-moth","fire-fox","fire-bull"}};
        static readonly int[][] Formations={
            new[]{0,0},new[]{1,0,1},new[]{0,1,2},
            new[]{0,1},new[]{1,0,1},new[]{0,1,2}};

        public StageJourney(int id,Action<string> sound){this.id=id;play=sound;}
        void Sound(string s){if(play!=null)play(s);}
        static float Limit(float n,float lo,float hi){return Math.Max(lo,Math.Min(hi,n));}
        static float To(float a,float b,float delta){return a<b?Math.Min(b,a+delta):Math.Max(b,a-delta);}
        static float Sin(float a){return (float)Math.Sin(a);}
        static PointF At(float x,float y){return new PointF(x,y);}
        public void Reset()
        {
            Scene=Moment=Route=Choices=Defeated=HitCount=Recoveries=AttackCount=JumpCount=0;
            Won=false;clock=0;lastKey=suppressKey=false;lastY=0;
            Room(0);
        }
        public void LegacyEntrance(int scene){if(Legacy)Room(scene);}
        void Room(int scene)
        {
            Scene=scene;Moment=0;Route=0;IsField=true;GateOpen=false;Facing=1;
            PlayerX=scene==0?365:280;Camera=0;Stride=0;velocity=rise=leap=gesture=passage=stun=0;
            invincible=.65f;stepGlow=1;attackTime=attackWait=ringTravel=effect=0;
            breath=combo=0;crouch=false;targetEnemy=null;armed=0;groundOrder=false;
            enemies.Clear();bolts.Clear();
            if(Battle)
            {
                int[] types=Formations[id*3+Scene];
                for(int i=0;i<types.Length;i++)
                {
                    int k=types[i];float home=655+402*i+(i==2?95:0);
                    float height=(id==0?154:168)+(k==2?107:k==1?45:0);
                    var foe=new Enemy{Key=Names[id][k],Kind=k,X=home,Home=home,Height=height,
                        BaseY=Floor,Health=(k==2?5:k==1?3:2),Recovery=1.2f+.47f*i,
                        Pattern=.93f*i,Facing=-1,PreviousSwing=-1};
                    enemies.Add(foe);
                }
            }
            SetMark();
            if(!Battle) PartnerX=partnerGoal;
        }
        void SetMark()
        {
            if(Battle)
            {
                FocusX=1880;PartnerX=1910;float best=float.MaxValue;int remaining=0;
                foreach(var e in enemies)if(e.Health>0)
                {
                    remaining++;
                    float gap=Math.Abs(e.X-PlayerX);
                    if(gap<best){best=gap;FocusX=e.X;}
                }
                Moment=remaining==enemies.Count?0:remaining==0?2:1;
                return;
            }
            if(Legacy){FocusX=(id==3?855:925)+Scene*65;partnerGoal=FocusX+132;return;}
            // Each scene has a meeting, a performed choice and a destination that remembers it.
            if(id==5)
            {
                float[] passenger={790,1395,920};
                float[] objectAt={1280,720,1330};
                FocusX=Moment==0?passenger[Scene]:Moment==1?objectAt[Scene]:
                    (Scene==1?(Route==0?1500:1180):(Route==0?1670:1440));
                partnerGoal=Moment==0?passenger[Scene]:Moment==1?objectAt[Scene]+135:FocusX+74;
            }
            else
            {
                float[] meet={760,1210,790};
                float[] objectAt={1180,730,1260};
                FocusX=Moment==0?meet[Scene]:Moment==1?objectAt[Scene]:
                    (Route==0?1655:1430);
                partnerGoal=Moment==0?meet[Scene]:Moment==1?objectAt[Scene]+100:FocusX+80;
            }
        }
        public void Cancel(){pointerHeld=groundOrder=false;targetEnemy=null;armed=0;lastKey=false;suppressKey=true;lastY=0;}
        public void PointerDown(float px,float py)
        {
            if(Won || !IsField || passage>0 || gesture>0)return;
            float world=Limit(px+Camera,160,2015);
            pointerHeld=true;groundOrder=false;armed=0;targetEnemy=null;
            if(Battle)
            {
                Enemy best=null;float d=120;
                foreach(var e in enemies)
                    if(e.Health>0 && py>e.BaseY-e.Height-65 && py<e.BaseY+15 && Math.Abs(e.X-world)<d)
                    {d=Math.Abs(e.X-world);best=e;}
                if(best!=null)
                {
                    if(Math.Abs(best.X-PlayerX)<(id==0?300:158) && attackWait<=0 && ringTravel<=0)
                    {Face(best.X);Strike();return;}
                    targetEnemy=best;armed=1;groundOrder=true;touchGoal=EnemyStop(best);return;
                }
                if(GateOpen && Math.Abs(world-1880)<155 && py>390 && py<Floor+20)
                    {OrderStory(1880,1);return;}
                if(py<FootY-190){Face(world);Jump();touchGoal=world;groundOrder=true;return;}
                if(Math.Abs(world-PlayerX)<100 && py>FootY-200 && py<FootY-16){Strike();return;}
            }
            else if(Math.Abs(world-FocusX)<180 && py>255 && py<Floor+14)
            {
                bool second=Moment==1 && !Legacy && (world>FocusX+18 || py<Floor-244);
                if(Moment==1 && !Legacy)Route=second?1:0;
                OrderStory(FocusX,2);return;
            }
            touchGoal=world;groundOrder=true;
        }
        void OrderStory(float goal,int action)
        {
            armed=action;groundOrder=true;touchGoal=goal;
            if(Math.Abs(PlayerX-goal)<135){groundOrder=false;armed=0;Act();}
        }
        public void PointerMove(float px,float py)
        {
            if(!pointerHeld || armed!=0 || !groundOrder || gesture>0 || passage>0 || Won)return;
            if(py>Floor-165)touchGoal=Limit(px+Camera,160,2015);
        }
        public void PointerUp(){pointerHeld=false;}
        public void Secondary(float px,float py)
        {
            if(!IsField || Won || passage>0 || gesture>0)return;
            if(Battle){Face(px+Camera);Jump();}
            else {if(Moment==1&&!Legacy)Route=1;OrderStory(FocusX,2);}
        }
        void Face(float target){if(Math.Abs(target-PlayerX)>6)Facing=target>PlayerX?1:-1;}
        float EnemyStop(Enemy e){int dir=PlayerX<=e.X?1:-1;return e.X-dir*(id==0?225:113);}
        void Jump()
        {
            if(leap>.1f || stun>0 || passage>0 || Won)return;
            rise=id==0?650:570;leap=.1f;JumpCount++;crouch=false;Sound(id==0?"water":"wood");
        }
        public void Update(float dt,int x,int y,bool key)
        {
            if(!IsField || Won)return;
            if(!key)suppressKey=false;
            bool tapped=key&&!lastKey&&!suppressKey;
            if(gesture<=0 && passage<=0)
            {
                if(y!=0&&y!=lastY)
                {
                    if(Battle && y<0)Jump();
                    else if(!Battle && !Legacy && Moment==1)Route=y<0?1:0;
                }
                if(tapped)Act();
            }
            lastY=y;lastKey=key;
            float left=Math.Min(.5f,dt);
            while(left>.000001f && IsField && !Won)
            {
                float h=Math.Min(left,1f/90);left-=h;Tick(h,x,y);
            }
        }
        void Tick(float h,int x,int y)
        {
            clock+=h;effect=Math.Max(0,effect-h);invincible=Math.Max(0,invincible-h);
            if(!Battle)
            {
                bool shareRoof=id==5 && Scene==2 && Moment==2;
                float spacing=shareRoof?Facing*(Route==0?148:163):(Route==0?108:151);
                float follow=Moment==2 && !Legacy?Limit(PlayerX+spacing,160,2050):partnerGoal;
                PartnerX=To(PartnerX,follow,(Moment==2?309:237)*h);
            }
            stepGlow=Math.Max(0,stepGlow-h);stun=Math.Max(0,stun-h);attackWait=Math.Max(0,attackWait-h);
            attackTime=Math.Max(0,attackTime-h);
            if(passage>0)
            {
                passage-=h;
                if(passage<=0)
                {
                    if(Scene==2){Won=true;Sound("finish");return;}
                    Room(Scene+1);Sound("gong");
                }
                return;
            }
            if(gesture>0)
            {
                gesture-=h;velocity=To(velocity,0,1500*h);
                if(gesture<=0)
                {
                    if(Legacy){IsField=false;Cancel();return;}
                    if(Moment==2){passage=1.15f;return;}
                    Moment++;SetMark();stepGlow=.75f;
                }
                return;
            }
            if(x!=0){groundOrder=false;armed=0;targetEnemy=null;}
            if(groundOrder && targetEnemy!=null)
            {
                if(targetEnemy.Health<=0){groundOrder=false;armed=0;targetEnemy=null;}
                else
                {
                    touchGoal=EnemyStop(targetEnemy);
                    if(Math.Abs(targetEnemy.X-PlayerX)<(id==0?300:158))
                        touchGoal=PlayerX;
                }
            }
            if(groundOrder)
            {
                float delta=touchGoal-PlayerX;
                bool arrived=Math.Abs(delta)<(armed==2 || (armed==1 && GateOpen)?95:armed!=0?35:5) &&
                    (targetEnemy==null || (attackWait<=0 && ringTravel<=0));
                if(arrived)
                {
                    groundOrder=false;
                    if(armed!=0)
                    {
                        if(targetEnemy!=null)Face(targetEnemy.X);else Face(touchGoal);
                        armed=0;targetEnemy=null;Act();
                        if(gesture>0 || passage>0)return;
                    }
                }
                else if(Math.Abs(delta)>5)x=delta>0?1:-1;
            }
            crouch=Battle && y>0 && leap<=0 && stun<=0;
            float speed=Battle?(id==0?321:296):275;
            if(crouch)speed*=.48f;
            if(attackTime>.14f && id==1)speed*=.57f;
            velocity=To(velocity,stun>0?0:x*speed,(x==0?1900:1280)*h);
            if(x!=0 && stun<=0)Facing=x;
            PlayerX=Limit(PlayerX+velocity*h,160,2015);
            Stride+=Math.Abs(velocity)*h*.025f;
            if(leap>0 || rise>0)
            {
                leap+=rise*h;rise-=1435*h;
                if(leap<=0){leap=rise=0;stepGlow=.25f;}
            }
            Camera=To(Camera,Limit(PlayerX-700,0,510),Math.Max(380,Math.Abs(velocity)+80)*h);
            if(Battle){Foes(h);AttackTick(h);SetMark();}
        }
        void Act()
        {
            if(Won || gesture>0 || passage>0 || stun>0)return;
            if(Battle)
            {
                if(GateOpen && Math.Abs(PlayerX-1880)<159){passage=1.5f;Sound(id==0?"gong":"water");return;}
                Strike();return;
            }
            if(Math.Abs(PlayerX-FocusX)>161){stepGlow=.92f;Sound("wood");return;}
            groundOrder=false;armed=0;Face(PartnerX);gesture=Legacy?.60f:(Moment==2?1.50f:1.12f);
            if(Moment==1 && !Legacy){if(Route==1)Choices|=1<<Scene;else Choices&=~(1<<Scene);}
            Sound(Legacy?(id==3?"qin0":"coin"):id==5?(Moment==2?"water":"wood"):(Moment==1?"qin2":"light"));
        }
        void Strike()
        {
            if(attackWait>0 || stun>0 || Won || (id==0 && ringTravel>0))return;
            swing++;AttackCount++;combo=1-combo;
            attackTime=id==0?.35f:.43f;attackWait=id==0?.60f:.48f;
            if(id==0)
            {
                PointF palm=Front;ringTravel=.72f;ringDirection=Facing;
                ringOriginX=ringX=palm.X;ringOriginY=ringY=palm.Y;
            }
            Sound(id==0?"light":"wood");
        }
        void AttackTick(float h)
        {
            if(id==0 && ringTravel>0)
            {
                ringTravel=Math.Max(0,ringTravel-h);
                float t=1-ringTravel/.72f,arc=Sin(t*(float)Math.PI);
                float returning=Limit((t-.52f)/.48f,0,1);
                PointF palm=Front;
                ringX=ringOriginX+ringDirection*375*arc+(palm.X-ringOriginX)*returning;
                ringY=ringOriginY-36*arc+(palm.Y-ringOriginY)*returning;
                foreach(var e in enemies)
                    if(e.Health>0 && e.PreviousSwing!=swing && Math.Abs(e.X-ringX)<47+e.Height*.17f &&
                       ringY>e.BaseY-e.Height-26 && ringY<e.BaseY+20)Hurt(e);
            }
            if(id==1 && attackTime>.09f && attackTime<.36f)
            {
                foreach(var e in enemies)
                {
                    float extent=(e.X-PlayerX)*Facing;
                    if(e.Health>0 && e.PreviousSwing!=swing && extent>-22 && extent<(combo==0?236:210) &&
                       Math.Abs((FootY-115)-(e.BaseY-e.Height*.48f))<137)Hurt(e);
                }
            }
        }
        void Hurt(Enemy e)
        {
            e.Health--;e.PreviousSwing=swing;e.Flash=.37f;e.Intent=e.Charge=0;
            e.Recovery=.78f;e.X=Limit(e.X+Facing*(e.Kind==2?20:37),350,1810);
            effectX=e.X;effectY=e.BaseY-e.Height*.50f;effect=.42f;Sound(e.Health==0?"gong":"wood");
            if(e.Health==0)
            {
                Defeated++;e.Fade=.72f;
                bool alive=false;foreach(var f in enemies)alive|=f.Health>0;
                if(!alive){GateOpen=true;stepGlow=1.5f;bolts.Clear();}
            }
        }
        void Foes(float h)
        {
            foreach(var e in enemies)
            {
                e.Clock+=h;e.Flash=Math.Max(0,e.Flash-h);
                if(e.Health<=0){e.Fade=Math.Max(0,e.Fade-h);continue;}
                bool flying=id==1 && e.Kind==0;
                e.BaseY=Floor-(flying?64+30*Sin(e.Clock*2.3f+e.Pattern):4*Math.Abs(Sin(e.Clock*3+e.Pattern)));
                if(e.Intent>0)
                {
                    e.Intent-=h;
                    if(e.Intent<=0)
                    {
                        e.Charge=e.Kind==2?.67f:.44f;
                        bool projectile=flying || e.Kind==2 || (id==0&&e.Kind==1);
                        if(projectile)
                        {
                            bool high=flying;bolts.Add(new Bolt{X=e.X+e.Facing*42,Y=Floor-(high?166:37),
                                VX=e.Facing*(id==0?290:318),Life=3.2f,High=high});
                        }
                        Sound(id==0?"water":"wood");
                    }
                    continue;
                }
                if(e.Charge>0)
                {
                    e.X=Limit(e.X+e.Facing*(e.Kind==2?445:flying?165:338)*h,200,1900);
                    if(Math.Abs(PlayerX-e.X)<(e.Kind==2?83:58) && leap<(flying?190:68) && !(flying&&crouch))Stagger(e.Facing);
                    e.Charge-=h;if(e.Charge<=0)e.Recovery=1.14f+e.Pattern*.23f;continue;
                }
                e.Recovery=Math.Max(0,e.Recovery-h);
                float gap=PlayerX-e.X;int dir=gap<0?-1:1;
                if(Math.Abs(gap)<(flying?458:385))
                {
                    e.Facing=dir;
                    if(e.Recovery<=0 && Math.Abs(gap)<(flying?360:e.Kind==2?255:e.Kind==1?215:148))
                        e.Intent=e.Kind==2?.82f:.62f;
                    else if(Math.Abs(gap)>61 && e.Flash<=0)e.X+=dir*(id==0?57:78)*h;
                }
                else
                {
                    float patrol=e.Home+Sin(e.Clock*(flying?.71f:.53f)+e.Pattern)*(e.Kind==2?40:72);
                    if(Math.Abs(patrol-e.X)>3)e.Facing=patrol>e.X?1:-1;
                    e.X=To(e.X,patrol,70*h);
                }
            }
            for(int i=bolts.Count-1;i>=0;i--)
            {
                Bolt b=bolts[i];b.X+=b.VX*h;b.Life-=h;
                bool hit=Math.Abs(b.X-PlayerX)<37 && b.Y>FootY-(crouch?110:260) && b.Y<FootY-9;
                if(hit)Stagger(b.VX>0?1:-1);
                if(hit || b.Life<=0 || b.X<60 || b.X>2160)bolts.RemoveAt(i);
            }
        }
        void Stagger(int direction)
        {
            if(invincible>0 || passage>0)return;
            HitCount++;breath++;stun=.24f;invincible=1.25f;stepGlow=.57f;
            PlayerX=Limit(PlayerX+direction*71,160,2015);Sound("wood");
            if(breath>=3)
            {
                breath=0;Recoveries++;PlayerX=Limit(PlayerX+direction*94,160,2015);invincible=2.2f;
                effectX=PlayerX;effectY=Floor-130;effect=.52f;Sound("light");
            }
        }
    }
}
