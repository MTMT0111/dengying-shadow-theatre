using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;

namespace DengYing
{
    internal sealed class JourneyPlates:IDisposable
    {
        readonly Dictionary<string,Bitmap> loaded=new Dictionary<string,Bitmap>();
        readonly Bitmap[] plates=new Bitmap[3];
        int previous,act;
        float transition=1,previousCamera,lastCamera;
        public Bitmap Current{get{return plates[act];}}
        public JourneyPlates(string oldDirectory,string newDirectory,string key){
            try{
                for(int i=0;i<plates.Length;i++){
                    string file=Path.Combine(newDirectory,key+"-bg-"+(i+1)+".jpg");
                    if(!File.Exists(file))file=Path.Combine(oldDirectory,key+"-bg.jpg");
                    Bitmap plate;
                    if(!loaded.TryGetValue(file,out plate)){plate=StageMap.LoadPlate(file);loaded.Add(file,plate);}
                    plates[i]=plate;
                }
            }catch{Dispose();throw;}
        }
        public void Set(int scene,float camera,float dt){
            scene=Math.Max(0,Math.Min(2,scene));
            if(act!=scene){previous=act;act=scene;previousCamera=lastCamera;transition=0;}
            lastCamera=camera;transition=Math.Min(1,transition+Math.Max(0,dt)*3.2f);
        }
        static Rectangle Dest(float camera){
            const float scale=1.13f;
            float position=Math.Max(0,Math.Min(1,camera/510f));
            return new Rectangle(-(int)((1600*scale-1600)*position),(int)(711*(1-scale)),
                (int)(1600*scale),(int)(900*scale));
        }
        public void Draw(Graphics g){
            if(transition>=1||plates[previous]==Current){g.DrawImage(Current,Dest(lastCamera));return;}
            g.DrawImage(plates[previous],Dest(previousCamera));
            using(var alpha=new ImageAttributes()){
                var tint=new ColorMatrix();tint.Matrix33=transition*transition*(3-2*transition);
                alpha.SetColorMatrix(tint);g.DrawImage(Current,Dest(lastCamera),0,0,Current.Width,Current.Height,GraphicsUnit.Pixel,alpha);
            }
        }
        public void Villagers(Graphics g,string key,float time,OperaObject paint){
            if(paint==null||key=="nezha"||key=="wukong")return;
            string first=key=="wjiapo"?"npc-carrier":key=="baishe"?"npc-fisher":"npc-scholar";
            string second=key=="wjiapo"?"npc-donkey":key=="baishe"?"npc-vendor":"npc-porter";
            if(key=="liangzhu"&&act==2)return;
            Passer(g,first,310+65*act,622,92,.051f,time,0,paint);
            Passer(g,second,1348-48*act,611,77,.043f,time,2.14f,paint);
        }
        void Passer(Graphics g,string key,float middle,float floor,float height,float pace,float time,float phase,OperaObject paint){
            float u=(float)Math.Sin(time*pace+phase),speed=(float)Math.Cos(time*pace+phase);
            float x=middle+u*167-lastCamera*.24f;
            float step=(float)Math.Sin(time*3.6f+phase)*speed;
            paint(g,key,x,floor-(float)Math.Abs(step)*1.8f,height,step*1.1f,speed<0,.73f);
        }
        public void Dispose(){foreach(var bmp in loaded.Values)bmp.Dispose();loaded.Clear();}
    }
}
