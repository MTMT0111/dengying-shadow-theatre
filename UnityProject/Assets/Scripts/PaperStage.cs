using System.Collections.Generic;
using UnityEngine;

namespace LanternTheatre
{
    // Lightweight cut-paper scenery. Each moving knife-cut is a separate scene transform.
    internal sealed class PaperStage
    {
        private const string Ink = "382A2B", Wood = "603D38", Red = "A34A3C", Gold = "D3A35C";
        private const string Blue = "486865", Paper = "E8D4AD", Mist = "B8B69F", Rock = "8E9A86";
        private readonly Dictionary<string, Material> pigments = new Dictionary<string, Material>();
        private readonly List<Mesh> shapes = new List<Mesh>();
        private readonly Shader pigment;
        private readonly Transform backstage, scenery, player, partner, flame, gust, umbrella;
        private readonly Transform foreArm, rearArm, foreRod, rearRod, chestRod;
        private readonly Camera lens;
        private readonly MaterialPropertyBlock tint = new MaterialPropertyBlock();
        private readonly Renderer[] playerParts;
        private readonly Color[] playerColors;
        private readonly Color distantTint = Hex(Mist);

        public PaperStage(Transform parent)
        {
            pigment = Resources.Load<Shader>("InkPaper");
            lens = Node(parent, "Theatre camera").gameObject.AddComponent<Camera>();
            lens.clearFlags = CameraClearFlags.SolidColor;
            lens.backgroundColor = Hex(Ink);
            lens.orthographic = true;
            lens.nearClipPlane = .1f;
            lens.farClipPlane = 60f;
            lens.allowHDR = false;
            lens.gameObject.AddComponent<AudioListener>();
            scenery = Node(parent, "Lit silk stage");
            backstage = Node(parent, "Lamp and lacquered table", 0, 0, -4);
            Box(scenery, 0, .2f, 4.2f, 20, 9, Paper);
            Oval(scenery, 3.5f, 1.8f, 4, .68f, .68f, "D6A473");
            for (int layer = 0; layer < 2; layer++)
            {
                for (int i = 0; i < 12; i++)
                {
                    float x = -10 + i * 1.75f + layer * .7f;
                    float summit = Mathf.Sin(i * 1.9f) * .6f + (layer == 0 ? .95f : -.05f);
                    Cut(scenery, x, 0, 3.7f - layer * .4f, layer == 0 ? Mist : Rock,
                        -2.3f,-2.6f, -1.4f,summit-.68f, -.4f,summit, .1f,summit+.13f, 1.3f,summit-.75f, 2.3f,-2.6f);
                }
            }
            for (int i = 0; i < 3; i++)
            {
                float x = -5.4f + i * 4.1f;
                Stick(scenery, x,-1.35f,x,1.2f, 2.3f,.07f, Wood);
                Box(scenery, x,1.22f,2.29f,.45f,.10f,Wood);
            }
            Cut(scenery, -1.3f, 1.35f, 2.4f, Ink, -4.7f,0,-3.9f,.1f,-2.7f,.55f,2.4f,.55f,3.9f,.1f,4.65f,.08f,3.9f,-.16f,-3.8f,-.16f);
            Box(scenery,0,-1.6f,2.1f,16,.15f,Wood);
            Box(scenery,0,-1.52f,2,16,.035f,Gold);
            Oval(scenery,UmbrellaRehearsal.Mark,-1.57f,1.97f,.45f,.055f,Red);
            Box(scenery,0,-2.45f,2.4f,16,1.5f,"B59E7B");
            for (int i = 0; i < 15; i++)
                Box(scenery, -7 + i*1.04f,-2.0f-(i%3)*.13f,2.15f,.65f,.022f,Rock);
            for (int side = -1; side <= 1; side += 2)
            {
                Box(scenery, side*7.7f,0,-.8f,1.2f,8,Wood);
                Box(scenery, side*7.13f,0,-.82f,.09f,8,Gold);
            }

            player = Node(scenery,"Scholar · three rods");
            BuildPuppet(player, Blue, false);
            rearArm = Arm(player, true, Blue);
            foreArm = Arm(player, false, Blue);
            foreRod = Node(player,"Fore wrist rod");
            rearRod = Node(player,"Rear wrist rod");
            chestRod = Node(player,"Chest rod");
            foreach (Transform rod in new[] { foreRod, rearRod, chestRod })
                Box(rod,0,0,0,1,1,Wood);
            playerParts = player.GetComponentsInChildren<Renderer>();
            playerColors = new Color[playerParts.Length];
            for(int i=0;i<playerParts.Length;i++) playerColors[i]=playerParts[i].sharedMaterial.GetColor("_Color");

            partner = Node(scenery,"Companion",2.55f,-.6f,.3f);
            partner.localScale = new Vector3(-.91f,.91f,1);
            BuildPuppet(partner, Red, true);
            Arm(partner,true,Red).localRotation = Quaternion.Euler(0,0,6);
            Arm(partner,false,Red).localRotation = Quaternion.Euler(0,0,55);

            umbrella = Node(scenery,"Paper umbrella");
            Stick(umbrella,0,-.12f,0,1.18f,0,.045f,Ink);
            Cut(umbrella,0,1.05f,-.03f,Red,-.94f,0,-.64f,.23f,-.13f,.4f,0,.45f,.2f,.37f,.69f,.2f,.95f,0,.4f,.04f,0,.02f,-.46f,.05f);
            for (int i=-2; i<=2; i++) Stick(umbrella,0,1.46f,i*.43f,1.09f,-.06f,.022f,Gold);

            gust = Node(scenery,"Ink wind",0,0,-.55f);
            for (int i=0; i<9; i++)
                Stick(gust,i*.36f-1.5f,-.6f+i*.21f,i*.36f-.3f,-.45f+i*.21f,0,.023f,Blue);

            Box(backstage,0,0,1,22,10,Ink);
            Box(backstage,0,-1.48f,0,15,.22f,Wood);
            for (int i=0;i<5;i++)
                Box(backstage,-6+i*2.9f,-2.6f,0,.16f,2.3f,Wood);
            for (int i=0;i<4;i++)
            {
                Box(backstage,-4.2f+i*2.8f,2.5f,.68f,.09f,2.4f,Wood);
                Box(backstage,-4.2f+i*2.8f,1.75f,.65f,.7f,.65f,"81533F");
                Box(backstage,-4.2f+i*2.8f,1.34f,.63f,.46f,.07f,Gold);
            }
            Box(backstage,-3f,-1f,.3f,2.4f,.72f,"76543F");
            Box(backstage,-3f,-.59f,.25f,2.55f,.15f,Wood);
            Box(backstage,-3f,-.84f,.2f,.19f,.23f,Gold);
            Oval(backstage,0,-1.35f,-.35f,.62f,.12f,Gold);
            Box(backstage,0,-.94f,-.36f,.14f,.74f,Gold);
            Cut(backstage,0,-.58f,-.4f,Gold,-.55f,.12f,.55f,.12f,.35f,-.1f,-.34f,-.1f);
            flame=Node(backstage,"Lamp wick",0,-.44f,-.5f);
            Cut(flame,0,0,0,"EBC774",-.14f,.05f,-.12f,.33f,.03f,.64f,.17f,.26f,.12f,.04f,0,0);
        }

        private void BuildPuppet(Transform root, string robe, bool flower)
        {
            for(int i=0;i<2;i++)
            {
                float leg = i==0 ? -.22f : .22f;
                Stick(root,leg,-.52f,leg+.12f,-.89f,.08f,.18f,Ink);
                Box(root,leg+.18f,-.94f,.06f,.4f,.12f,Ink);
            }
            Cut(root,0,.03f,0,robe, -.23f,.48f,.2f,.53f,.32f,.16f,.22f,-.21f,.46f,-.64f,.03f,-.73f,-.53f,-.63f,-.31f,.04f);
            Stick(root,-.25f,-.06f,.27f,-.12f,-.03f,.07f,Gold);
            for (int i=0;i<7;i++)
            {
                float x=-.34f+i*.1f, y=-.48f+Mathf.Sin(i*1.4f)*.06f;
                Cut(root,x,y,-.04f,Gold,0,.065f,.04f,0,0,-.065f,-.04f,0);
            }
            Cut(root,0,.69f,-.05f,"D8A85F",
                -.23f,.25f,.15f,.26f,.23f,.11f,.35f,.02f,.25f,-.02f,.21f,-.16f,.09f,-.23f,-.13f,-.15f,-.22f,.04f);
            Stick(root,.08f,.79f,.21f,.77f,-.07f,.032f,Ink);
            Stick(root,.16f,.61f,.23f,.62f,-.07f,.016f,Red);
            Cut(root,-.03f,.92f,-.09f,Ink,-.31f,-.06f,-.24f,.26f,-.07f,.34f,.03f,.26f,.18f,.26f,.25f,-.05f);
            Stick(root,-.27f,.94f,.23f,.94f,-.12f,.05f,Gold);
            if (flower)
            {
                for(int i=0;i<5;i++)
                    Oval(root,-.14f+Mathf.Cos(i*1.2566f)*.07f,1.08f+Mathf.Sin(i*1.2566f)*.07f,-.14f,.065f,.065f,Red);
                Stick(root,-.21f,.91f,-.3f,.51f,-.1f,.05f,Gold);
            }
            else
                Stick(root,-.22f,1.06f,-.5f,1.23f,-.08f,.07f,Ink);
        }

        private Transform Arm(Transform root, bool rear, string robe)
        {
            var joint=Node(root,rear?"Rear sleeve":"Front sleeve",rear?-.18f:.18f,.37f,rear?.14f:-.19f);
            Cut(joint,.01f,0,0,robe,-.12f,.05f,.12f,.04f,.22f,-.34f,-.04f,-.39f);
            Stick(joint,.12f,-.33f,.35f,-.64f,-.025f,.1f,Gold);
            Oval(joint,.35f,-.64f,-.045f,.075f,.065f,Gold);
            Oval(joint,0,0,-.045f,.065f,.065f,Gold);
            Oval(joint,0,0,-.065f,.023f,.023f,Ink);
            return joint;
        }

        public void Draw(UmbrellaRehearsal game, float time)
        {
            float aspect=Mathf.Max(.3f,lens.aspect);
            lens.orthographicSize=Mathf.Max(3.7f,6.5f/aspect);
            float travel=game.Current==Cue.Backstage?0:game.Current==Cue.ThroughPaper?Mathf.SmoothStep(0,1,game.Elapsed/1.25f):1;
            lens.transform.position = new Vector3(0,0,Mathf.Lerp(-12,-6,travel));
            backstage.gameObject.SetActive(travel<.65f);
            if (travel<1) lens.orthographicSize*=1-.17f*Mathf.Sin(travel*Mathf.PI);
            flame.localScale=Vector3.one*(game.Current==Cue.Backstage?.32f+.04f*Mathf.Sin(time*5):1+game.Elapsed*.5f);
            player.localPosition=new Vector3(game.MainRod,-.59f,game.Depth*.94f);
            player.localScale=Vector3.one*(1+game.Depth*.2f);
            foreArm.localRotation=Quaternion.Euler(0,0,game.Forearm);
            rearArm.localRotation=Quaternion.Euler(0,0,game.RearArm-18);
            Vector3 wrist=player.InverseTransformPoint(foreArm.TransformPoint(new Vector3(.35f,-.64f,0)));
            Vector3 awayWrist=player.InverseTransformPoint(rearArm.TransformPoint(new Vector3(.35f,-.64f,0)));
            PoseRod(foreRod, wrist, new Vector3(wrist.x+.55f,-2.48f,0),-.25f);
            PoseRod(rearRod, awayWrist, new Vector3(awayWrist.x-.38f,-2.55f,0),.17f);
            PoseRod(chestRod, new Vector3(0,.1f),new Vector3(-.32f,-2.6f),.19f);
            for (int i=0;i<playerParts.Length;i++)
            {
                tint.SetColor("_Color",Color.Lerp(playerColors[i],distantTint,game.Depth*.48f));
                playerParts[i].SetPropertyBlock(tint);
            }
            Vector3 hand=foreArm.TransformPoint(new Vector3(.35f,-.64f,0));
            Vector3 receiver=partner.TransformPoint(new Vector3(.84f,.28f,-.28f));
            float pass=game.Current==Cue.Curtain?Mathf.SmoothStep(0,1,game.Elapsed/.7f):0;
            umbrella.position=Vector3.Lerp(hand,receiver,pass)+new Vector3(0,.02f,-.24f);
            umbrella.localRotation=Quaternion.Euler(0,0,Mathf.Lerp(14,-6,pass));
            gust.gameObject.SetActive(game.Current==Cue.Wind);
            gust.localPosition=new Vector3(Mathf.Lerp(6,game.MainRod,game.Elapsed/UmbrellaRehearsal.WindArrival),0,-.55f);
        }

        private static void PoseRod(Transform rod,Vector3 a,Vector3 b,float z)
        {
            Vector3 delta=b-a;
            rod.localPosition=new Vector3((a.x+b.x)/2,(a.y+b.y)/2,z);
            rod.localRotation=Quaternion.Euler(0,0,Mathf.Atan2(delta.y,delta.x)*Mathf.Rad2Deg);
            rod.localScale=new Vector3(new Vector2(delta.x,delta.y).magnitude,.026f,1);
        }

        private static Transform Node(Transform parent,string name,float x=0,float y=0,float z=0)
        {
            Transform child=new GameObject(name).transform;
            child.SetParent(parent,false);
            child.localPosition=new Vector3(x,y,z);
            return child;
        }

        private static Color Hex(string value) { Color col; ColorUtility.TryParseHtmlString("#"+value,out col); return col; }

        private void Box(Transform root,float x,float y,float z,float width,float height,string color)
        {
            float w=width/2,h=height/2;
            Cut(root,x,y,z,color,-w,-h,-w,h,w,h,w,-h);
        }

        private void Oval(Transform root,float x,float y,float z,float rx,float ry,string color)
        {
            float[] rim=new float[48];
            for(int i=0;i<24;i++)
            {
                float angle=i*Mathf.PI/12;
                rim[i*2]=Mathf.Cos(angle)*rx;
                rim[i*2+1]=Mathf.Sin(angle)*ry;
            }
            Cut(root,x,y,z,color,rim);
        }

        private void Stick(Transform root,float x1,float y1,float x2,float y2,float z,float width,string color)
        {
            Vector2 d=new Vector2(x2-x1,y2-y1).normalized*width*.5f;
            Cut(root,0,0,z,color,x1-d.y,y1+d.x,x2-d.y,y2+d.x,x2+d.y,y2-d.x,x1+d.y,y1-d.x);
        }

        private void Cut(Transform root,float x,float y,float z,string color,params float[] edge)
        {
            int n=edge.Length/2;
            Vector3[] pts=new Vector3[n+1];
            int[] tris=new int[3*n];
            for(int i=0;i<n;i++)
            {
                pts[i+1]=new Vector3(edge[2*i],edge[2*i+1],0);
                pts[0]+=pts[i+1]/n;
                tris[i*3]=0; tris[i*3+1]=i+1; tris[i*3+2]=(i+1)%n+1;
            }
            var obj=Node(root,"Cut leather",x,y,z).gameObject;
            var mesh=new Mesh { name="Leather outline", vertices=pts, triangles=tris };
            shapes.Add(mesh);
            obj.AddComponent<MeshFilter>().sharedMesh=mesh;
            Material mat;
            if (!pigments.TryGetValue(color,out mat))
            {
                mat=new Material(pigment);
                mat.SetColor("_Color",Hex(color));
                pigments[color]=mat;
            }
            obj.AddComponent<MeshRenderer>().sharedMaterial=mat;
        }

        public void Release()
        {
            foreach(var mat in pigments.Values) Object.Destroy(mat);
            foreach(var mesh in shapes) Object.Destroy(mesh);
        }
    }
}
