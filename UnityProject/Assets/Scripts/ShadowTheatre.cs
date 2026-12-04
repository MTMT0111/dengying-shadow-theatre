using System.Collections.Generic;
using UnityEngine;

namespace LanternTheatre
{
    public sealed class ShadowTheatre : MonoBehaviour
    {
        private readonly UmbrellaRehearsal game = new UmbrellaRehearsal();
        private readonly HashSet<KeyCode> held = new HashSet<KeyCode>();
        private PaperStage stage;
        private AudioSource sound;
        private readonly List<AudioClip> accents = new List<AudioClip>();
        private GUIStyle titleStyle, copyStyle, tagStyle, actionStyle;
        private Font font;
        private bool muted;
        private static readonly Color Ink=new Color(.135f,.108f,.107f);
        private static readonly Color Ivory=new Color(.96f,.905f,.79f);
        private static readonly Color Ochre=new Color(.88f,.7f,.43f);
        private static readonly Color Jade=new Color(.52f,.71f,.57f);

        private void Awake()
        {
            stage=new PaperStage(transform);
            sound=gameObject.AddComponent<AudioSource>();
            sound.playOnAwake=false;
            accents.Add(Pluck("Opening lamp",293.66f));
            accents.Add(Pluck("Wind on paper",220));
            accents.Add(Pluck("Closing gong",440));
        }

        private static AudioClip Pluck(string name,float pitch)
        {
            const int rate=22050;
            var samples=new float[rate];
            for (int i=0;i<samples.Length;i++)
            {
                float t=i/(float)rate, phase=2*Mathf.PI*t*pitch;
                samples[i]=Mathf.Min(1,t*80)*Mathf.Exp(-t*5)*
                    (.22f*Mathf.Sin(phase)+.09f*Mathf.Sin(phase*2.01f)+.04f*Mathf.Sin(phase*4.16f));
            }
            var clip=AudioClip.Create(name,rate,1,rate,false);
            clip.SetData(samples,0);
            return clip;
        }

        private void OnDestroy()
        {
            if(stage!=null) stage.Release();
            foreach(var clip in accents) Destroy(clip);
            if(font!=null) Destroy(font);
        }

        private void OnApplicationFocus(bool focused) { if(!focused) held.Clear(); }
        private void OnDisable() { held.Clear(); }
        private bool Has(KeyCode key)
        {
#if ENABLE_LEGACY_INPUT_MANAGER
            return Input.GetKey(key);
#else
            return held.Contains(key);
#endif
        }
        private int Axis(KeyCode more,KeyCode less) { return (Has(more)?1:0)-(Has(less)?1:0); }

        private void Update()
        {
            Cue before=game.Current;
            int retries=game.Retries;
            game.Advance(Time.deltaTime,Axis(KeyCode.D,KeyCode.A),Axis(KeyCode.U,KeyCode.J),
                Axis(KeyCode.I,KeyCode.K),Has(KeyCode.LeftShift)||Has(KeyCode.RightShift));
            if (!muted && (before!=game.Current || retries!=game.Retries))
            {
                if(game.Current==Cue.Wind) sound.PlayOneShot(accents[1]);
                if(game.Current==Cue.Curtain) sound.PlayOneShot(accents[2]);
            }
            stage.Draw(game,Time.time);
        }

        private void Confirm()
        {
            if(!muted && game.Current==Cue.Backstage) sound.PlayOneShot(accents[0]);
            game.Confirm();
            held.Clear();
        }

        private void ReadKey(Event e)
        {
            if(e.type!=EventType.KeyDown && e.type!=EventType.KeyUp) return;
            KeyCode key=e.keyCode;
            if(key==KeyCode.None) return;
            if(e.type==EventType.KeyUp) held.Remove(key);
            else if(held.Add(key))
            {
                if(key==KeyCode.Return || key==KeyCode.KeypadEnter) Confirm();
                if(key==KeyCode.M) muted=!muted;
            }
        }

        private void SetupType()
        {
            if(titleStyle!=null) return;
            font=Font.CreateDynamicFontFromOSFont(new[]{"Microsoft YaHei","PingFang SC","Noto Sans CJK SC","Arial Unicode MS","Arial"},26);
            titleStyle=new GUIStyle(GUI.skin.label){font=font,fontSize=35,fontStyle=FontStyle.Bold,alignment=TextAnchor.MiddleLeft};
            titleStyle.normal.textColor=Ivory;
            copyStyle=new GUIStyle(titleStyle){fontSize=20,fontStyle=FontStyle.Normal};
            tagStyle=new GUIStyle(copyStyle){fontSize=16};
            tagStyle.normal.textColor=Ochre;
            actionStyle=new GUIStyle(copyStyle){alignment=TextAnchor.MiddleCenter,fontStyle=FontStyle.Bold};
            actionStyle.normal.textColor=Ink;
            actionStyle.hover.textColor=Ink;
            actionStyle.active.textColor=Ink;
        }

        private static void Fill(Rect box, Color color)
        {
            var old=GUI.color;
            GUI.color=color;
            GUI.DrawTexture(box,Texture2D.whiteTexture);
            GUI.color=old;
        }

        private void OnGUI()
        {
            ReadKey(Event.current);
            SetupType();
            float scale=Mathf.Min(Screen.width/1140f,Screen.height/640f);
            if(scale<=0) return;
            float width=Screen.width/scale, height=Screen.height/scale;
            Matrix4x4 prior=GUI.matrix;
            GUI.matrix=Matrix4x4.Scale(new Vector3(scale,scale,1));
            Fill(new Rect(0,0,width,58),Ink);
            GUI.Label(new Rect(30,10,370,36),"灯 影 录   ·   万 象 戏 匣",copyStyle);
            GUI.Label(new Rect(width-296,10,200,36),"烟雨江南  ／  排练台",tagStyle);
            if(GUI.Button(new Rect(width-95,10,85,36),muted?"开声 M":"静音 M",tagStyle)) muted=!muted;

            string title, directions;
            switch(game.Current)
            {
                case Cue.Backstage: title="长亭递伞"; directions="旧戏单缺了最后一笔。点起油灯，把一柄纸伞送到对方手中。"; break;
                case Cue.ThroughPaper: title="穿幕"; directions="一盏灯亮，两个人的影子渐渐相逢。"; break;
                case Cue.Walk: title="赴亭"; directions="按 D 随主杆向右，踩上同伴身前的朱砂地标。按 A 可以回步。"; break;
                case Cue.Offer: title="递伞 · 悬停"; directions="U / J 调前手，I / K 调后手。两杆入金框后松键，让影偶定住。"; break;
                case Cue.Wind: title=game.Retries>0?"再过一阵风":"风过长亭"; directions="墨线正在逼近。按住 Shift 退到幕布后方，待风过去。"; break;
                case Cue.Return: title="贴幕交伞"; directions="松开 Shift 回到贴幕处，把伞柄轻轻交给对方。"; break;
                default: title="一伞留春"; directions="伞到了，影也稳了。两人穿过雨帘，戏单上留下一个「合」字。"; break;
            }
            float baseY=height-145;
            Fill(new Rect(0,baseY,width,145),Ink);
            Fill(new Rect(30,baseY+12,44,2),Ochre);
            GUI.Label(new Rect(28,baseY+17,490,51),title,titleStyle);
            GUI.Label(new Rect(29,baseY+71,850,47),directions,copyStyle);
            if(game.Current==Cue.Backstage || game.Current==Cue.Curtain)
            {
                Rect act=new Rect(width-211,baseY+42,175,57);
                Fill(act,Ochre);
                if(GUI.Button(act,game.Current==Cue.Backstage?"点灯  ↵":"再演一折  ↵",actionStyle)) Confirm();
            }
            else if(game.Current==Cue.Walk || game.Current==Cue.Offer)
            {
                float x=width-300;
                Gauge(x,baseY+25,"前杆",game.Forearm,UmbrellaRehearsal.ForearmGoal,UmbrellaRehearsal.AngleTolerance);
                Gauge(x,baseY+60,"后杆",game.RearArm,UmbrellaRehearsal.RearArmGoal,UmbrellaRehearsal.AngleTolerance);
                GUI.Label(new Rect(x,baseY+97,160,24),"悬停",tagStyle);
                Fill(new Rect(x+52,baseY+108,175,4),new Color(.44f,.4f,.33f));
                Fill(new Rect(x+52,baseY+108,175*Mathf.Clamp01(game.StillTime/UmbrellaRehearsal.PauseGoal),4),Jade);
            }
            GUI.matrix=prior;
        }

        private void Gauge(float x,float y,string label,float value,float target,float tolerance)
        {
            GUI.Label(new Rect(x,y,50,28),label,tagStyle);
            float start=x+52;
            Fill(new Rect(start,y+12,175,4),new Color(.44f,.4f,.33f));
            Fill(new Rect(start+175*(target-tolerance+15)/105,y+8,350*tolerance/105,12),Ochre);
            Fill(new Rect(start+175*(value+15)/105-2,y+4,4,20),Ivory);
        }
    }
}
