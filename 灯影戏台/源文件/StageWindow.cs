using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace DengYing
{
    public sealed class StageWindow : Form
    {
        private static readonly Size Stage = new Size(1600, 900);
        private readonly Play play = new Play();
        private readonly StageArt art;
        private readonly string artDirectory;
        private readonly string operaDirectory;
        private readonly string journeyDirectory;
        private readonly JourneyPieces pieces;
        private readonly StageMap map;
        private MiniOperas opera;
        private OperaSprites sprites;
        private JourneyPlates operaBack;
        private int active = -1, previousAct = -1;
        private float finishedTime;
        private Charm hover;
        private bool MapOpen { get { return active < 0; } }
        private bool Finished { get { return !MapOpen && !free && (active == 0 ? play.Step == 5 : opera.Complete); } }
        private bool Curtain { get { return Finished && finishedTime >= 1.2f; } }
        private readonly Music music;
        private readonly Timer timer = new Timer();
        private readonly Stopwatch clock = new Stopwatch();
        private readonly HashSet<Keys> down = new HashSet<Keys>();
        private readonly HashSet<Keys> waitForUp = new HashSet<Keys>();
        private PointF lastMouse, endPress;
        private MouseButtons replayClick;
        private readonly bool startFullscreen;
        private double previousTime, nextFrame;
        private bool preciseClock;
        private float stageTime, bodyOffset;
        private float frontX = -1f, frontY = -1f, rearX = -1f, rearY = -1f;
        private bool leftDrag, rightDrag, paused, muted, free, fullscreen;
        private Rectangle windowBounds;
        private FormWindowState windowState;

        private StageWindow(string root, bool startFullscreen) : this(root,startFullscreen,true,StageMap.UserProgressDirectory()) { }

        internal StageWindow(string root, bool startFullscreen, bool realtimeAudio,string progressDirectory=null)
        {
            this.startFullscreen = startFullscreen;
            Text = "灯影录 · 万象戏匣";
            AutoScaleMode = AutoScaleMode.None;
            StartPosition = FormStartPosition.CenterScreen;
            Rectangle work = Screen.FromPoint(Cursor.Position).WorkingArea;
            int width = Math.Max(640, Math.Min(1440, Math.Min(work.Width - 70, (work.Height - 100) * 16 / 9)));
            ClientSize = new Size(width, width * 9 / 16);
            MinimumSize = new Size(620, 375);
            BackColor = Color.FromArgb(23, 17, 13);
            KeyPreview = true;
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint |
                     ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
            artDirectory = Path.Combine(root, "美术");
            art = new StageArt(artDirectory);
            operaDirectory = Path.Combine(root, "戏图");
            journeyDirectory=Path.Combine(root,"游卷画件");
            pieces=new JourneyPieces(journeyDirectory);
            art.Residents=pieces.Draw;
            map = new StageMap(operaDirectory,progressDirectory);
            music = new Music(Path.Combine(root, "实录声场"),realtimeAudio);
            play.Cue += PlayCue;
            music.Scene(2);
            timer.Interval = 10;
            timer.Tick += Frame;
        }

        protected override void OnLoad(EventArgs e)
        {
            if (startFullscreen) ToggleFullscreen();
            base.OnLoad(e);
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            preciseClock = timeBeginPeriod(1) == 0;
            clock.Start();
            previousTime = nextFrame = clock.Elapsed.TotalSeconds;
            timer.Start();
            Focus();
        }

        private void PlayCue(string cue)
        {
            // The gong on entering the bridge starts the new bed before its accent sounds.
            music.Scene(play.Scene);
            music.Cue(cue);
        }

        private void Frame(object sender, EventArgs e)
        {
            double now = clock.Elapsed.TotalSeconds;
            if (now + 0.0012 < nextFrame) return;
            nextFrame += 1.0 / 60.0;
            if (nextFrame <= now) nextFrame = now + 1.0 / 60.0;
            float dt = (float)(now - previousTime);
            previousTime = now;
            if (paused || WindowState == FormWindowState.Minimized) return;
            Advance(dt);
            Invalidate();
        }

        private void Advance(float dt)
        {
            if(paused)return;
            stageTime += dt;
            if(MapOpen){
                int arrived=map.Walk.Update(dt,MoveAxis(Keys.Left,Keys.Right,Keys.A,Keys.D),MoveAxis(Keys.Up,Keys.Down,Keys.W,Keys.S));
                if(arrived>=0)map.Select(arrived);
                return;
            }
            if(active > 0)
            {
                opera.Update(dt,MoveAxis(Keys.Left,Keys.Right,Keys.A,Keys.D),MoveAxis(Keys.Up,Keys.Down,Keys.W,Keys.S),down.Contains(Keys.Space));
                operaBack.Set(opera.Act,opera.Camera,dt);
                if(previousAct != opera.Act){ previousAct=opera.Act; music.SetAct(previousAct); }
            }
            else if (free)
            {
                int walking = Axis(Keys.A, Keys.D);
                bodyOffset = Math.Max(-190f, Math.Min(190f, bodyOffset + walking * 165f * dt));
                bool lifted = down.Contains(Keys.ShiftKey) || down.Contains(Keys.LShiftKey) || down.Contains(Keys.RShiftKey);
                float target = lifted ? 1f : 0f;
                float difference = target - art.Distance;
                art.Distance = Math.Abs(difference) < 0.002f ? target :
                    art.Distance + difference * (float)(1.0 - Math.Exp(-8.0 * dt));
            }
            else
            {
                play.Update(dt,MoveAxis(Keys.Left,Keys.Right,Keys.A,Keys.D),MoveAxis(Keys.Up,Keys.Down,Keys.W,Keys.S),false);
            }
            if(Finished) {
                finishedTime += dt;
                map.MarkPlayed(active);
            }
        }

        private int Axis(Keys negative, Keys positive)
        {
            return (down.Contains(positive) ? 1 : 0) - (down.Contains(negative) ? 1 : 0);
        }
        private int MoveAxis(Keys negative,Keys positive,Keys altNegative,Keys altPositive){
            return ((down.Contains(positive)||down.Contains(altPositive))?1:0)-((down.Contains(negative)||down.Contains(altNegative))?1:0);
        }

        private static RectangleF Viewport(Size client)
        {
            // Standard screens crop only the edges. On exceptional shapes preserve a
            // 1160 x 670 action area for the boat, puppet feet and hanging hook.
            float cover = Math.Max(client.Width / (float)Stage.Width, client.Height / (float)Stage.Height);
            float safe = Math.Min(client.Width / 1160f, client.Height / 670f);
            float scale = Math.Min(cover, safe);
            float width = Stage.Width * scale, height = Stage.Height * scale;
            return new RectangleF((client.Width - width) / 2f, (client.Height - height) / 2f, width, height);
        }

        private Image EdgeScenery(RectangleF viewport)
        {
            if (viewport.Left <= 0.5f && viewport.Top <= 0.5f) return null;
            return art.SceneImage(play);
        }

        private static void PaintStage(Graphics g, Size client, StageArt renderer, Play state,
            float time, bool stopped, bool silent, bool loose, float fx, float fy,
            float rx, float ry, float offset, bool dragging, Image extension = null)
        {
            var viewport = Viewport(client);
            g.Clear(Color.FromArgb(23, 17, 13));
            if (viewport.Width <= 0f || viewport.Height <= 0f) return;
            var screen = new RectangleF(0, 0, client.Width, client.Height);
            if (extension != null)
            {
                // The reflected edge continues the current scenery (including the river pan)
                // across exceptionally narrow or wide windows, behind the preserved stage.
                float camera = state.Scene == 0 ? 24f * state.Sail : 0f;
                float scale = viewport.Width / Stage.Width;
                using (var outside = new Region(screen))
                using (var brush = new TextureBrush(extension, WrapMode.TileFlipXY))
                using (var position = new Matrix(1624f * scale / extension.Width, 0, 0,
                    viewport.Height / extension.Height, viewport.Left - camera * scale, viewport.Top))
                {
                    outside.Exclude(viewport);
                    brush.Transform = position;
                    g.FillRegion(brush, outside);
                }
            }
            GraphicsState original = g.Save();
            try
            {
                g.SetClip(RectangleF.Intersect(viewport, screen));
                g.TranslateTransform(viewport.Left, viewport.Top);
                g.ScaleTransform(viewport.Width / Stage.Width, viewport.Height / Stage.Height);
                renderer.Draw(g, state, Stage, time, stopped, silent, loose, fx, fy, rx, ry, offset, dragging);
            }
            finally { g.Restore(original); }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            if (map != null) Render(e.Graphics,ClientSize);
        }

        private void Render(Graphics g,Size size)
        {
            if(!MapOpen && active==0){
                PaintStage(g,size,art,play,stageTime,false,muted,free,
                    frontX,frontY,rearX,rearY,bodyOffset,leftDrag||rightDrag,EdgeScenery(Viewport(size)));
            }
            else{
                RectangleF box=StageMap.Area(size);
                if (box.Width<1)return;
                if(box.Left>.5f || box.Top>.5f) {
                    if(MapOpen)map.Backdrop(g,size,box);
                    else StageMap.ExtendEdges(g,operaBack.Current,size,box);
                }
                GraphicsState state=g.Save();
                try {
                    g.SetClip(box);
                    g.TranslateTransform(box.Left,box.Top);g.ScaleTransform(box.Width/1600f,box.Height/900f);
                    g.InterpolationMode=InterpolationMode.Bilinear;
                    g.SmoothingMode=SmoothingMode.AntiAlias;g.PixelOffsetMode=PixelOffsetMode.Half;
                    if(MapOpen)map.Draw(g,stageTime);
                    else {
                        operaBack.Draw(g);operaBack.Villagers(g,StageMap.Keys[active],stageTime,pieces.Draw);
                        sprites.SetGait(opera.Journey.Stride,opera.Journey.IsField?opera.Journey.Speed:0,opera.Journey.IsField?opera.Journey.Lift:0);
                        opera.Draw(g,sprites.Draw);
                    }
                } finally {g.Restore(state);}
            }
            TheatreCharms.Draw(g,size,MapOpen,paused,Curtain,muted,hover);
        }

        // The double-buffered paint covers the entire client area.
        protected override void OnPaintBackground(PaintEventArgs e) { }

        private bool ToStage(Point point, bool clamp, out PointF stagePoint)
        {
            if(active != 0){
                stagePoint=StageMap.Position(ClientSize,point);
                if(MapOpen)stagePoint=map.Walk.ToWorld(stagePoint);
                if(clamp){stagePoint.X=Math.Max(0,Math.Min(1600,stagePoint.X));stagePoint.Y=Math.Max(0,Math.Min(900,stagePoint.Y));return true;}
                return StageMap.Area(ClientSize).Contains(point);
            }
            RectangleF area = Viewport(ClientSize);
            stagePoint = PointF.Empty;
            if (area.Width < 1f || area.Height < 1f || (!clamp && !ClientRectangle.Contains(point))) return false;
            // Clamp captured drags at the physical display edge. Relative strokes also work
            // when they begin in an extended scenic margin on an unusually shaped window.
            int px = Math.Max(0, Math.Min(ClientSize.Width - 1, point.X));
            int py = Math.Max(0, Math.Min(ClientSize.Height - 1, point.Y));
            stagePoint = new PointF(
                (px - area.Left) * Stage.Width / area.Width,
                (py - area.Top) * Stage.Height / area.Height);
            return true;
        }

        private void MoveHand(PointF at)
        {
            if(active>0){if(leftDrag)opera.PointerMove(at.X,at.Y);lastMouse=at;return;}
            if (Math.Abs(at.X - endPress.X) + Math.Abs(at.Y - endPress.Y) > 8f)
                replayClick = MouseButtons.None;
            if (free)
            {
                float x = Math.Max(0, Math.Min(Stage.Width, at.X));
                float y = Math.Max(0, Math.Min(Stage.Height, at.Y));
                if (leftDrag) { frontX = x; frontY = y; }
                if (rightDrag) { rearX = x; rearY = y; }
            }
            else if (leftDrag)
            {
                // Play defines its physical drag distances on a 1920 x 1080 stage.
                play.Drag((at.X - lastMouse.X) * 1.2f, (at.Y - lastMouse.Y) * 1.2f);
            }
            lastMouse = at;
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            if (e.Button != MouseButtons.Left && e.Button != MouseButtons.Right) return;
            Charm icon=TheatreCharms.Hit(ClientSize,e.Location,MapOpen,paused,Curtain);
            if(icon!=Charm.None){if(e.Button==MouseButtons.Left)UseCharm(icon);return;}
            if(paused)return;
            PointF at;
            if (!ToStage(e.Location, false, out at)) return;
            if(MapOpen){
                int target=map.Hit(at);
                if(target>=0 && (e.Button==MouseButtons.Right || at.Y<StageMap.Places[target].Y+87 || !map.Walk.OnRoad(at,false))){
                    if(e.Button==MouseButtons.Left)EnterTheatre(target);
                    else {map.Select(target);map.Walk.GoTo(target);}
                }else map.Walk.OnRoad(at,true);
                return;
            }
            if(Curtain){if(e.Button==MouseButtons.Left)ReturnMap();return;}
            if(Finished)return;
            if(active>0){
                if(e.Button==MouseButtons.Left){leftDrag=true;lastMouse=at;Capture=true;opera.PointerDown(at.X,at.Y);}
                else if(e.Button==MouseButtons.Right)opera.Secondary(at.X,at.Y);
                return;
            }
            if (free && play.Step == 5)
            {
                // After the story, a click replays while a drag can still pose either wrist.
                endPress = at;
                replayClick = e.Button;
            }
            if (e.Button == MouseButtons.Left) leftDrag = true;
            else if (free) rightDrag = true;
            else return;
            lastMouse = at;
            Capture = true;
            MoveHand(at);
            Invalidate();
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            hover=TheatreCharms.Hit(ClientSize,e.Location,MapOpen,paused,Curtain);
            if(MapOpen && !paused){
                PointF world=map.Walk.ToWorld(StageMap.Position(ClientSize,e.Location));int hit=map.Hit(world);
                if(hit>=0 && hover==Charm.None)map.Select(hit);
                Cursor=hit>=0 || hover!=Charm.None || map.Walk.OnRoad(world,false)?Cursors.Hand:Cursors.Default;
                Invalidate();return;
            }
            Cursor=hover!=Charm.None || Curtain?Cursors.Hand:Cursors.Default;
            if(paused){Invalidate();return;}
            PointF at;
            if (!paused && (leftDrag || rightDrag) && ToStage(e.Location, true, out at))
            {
                MoveHand(at);
                Invalidate();
            }
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            PointF at;
            if (!paused && (leftDrag || rightDrag) && ToStage(e.Location, true, out at)) MoveHand(at);
            if (e.Button == replayClick)
            {
                replayClick = MouseButtons.None;
                Restart();
                return;
            }
            if (e.Button == MouseButtons.Left)
            {
                if (leftDrag && active>0)opera.PointerUp(lastMouse.X,lastMouse.Y);
                else if (leftDrag && !free && active==0) play.Release();
                leftDrag = false;
            }
            if (e.Button == MouseButtons.Right) rightDrag = false;
            Capture = leftDrag || rightDrag;
            Invalidate();
        }

        protected override void OnMouseCaptureChanged(EventArgs e)
        {
            base.OnMouseCaptureChanged(e);
            if (!Capture)
            {
                if(leftDrag && active>0)opera.CancelPointer();
                else if (leftDrag && !free && active==0) play.Release();
                leftDrag = rightDrag = false;
            }
        }

        private void StopInput()
        {
            // Keys held across a mode boundary must be released before they drive the new mode.
            foreach (Keys key in down) waitForUp.Add(key);
            down.Clear();
            replayClick = MouseButtons.None;
            if(active>0 && opera!=null)opera.CancelPointer();
            else if (leftDrag && !free && active==0) play.Release();
            leftDrag = rightDrag = false;
            Capture = false;
        }

        private void SetPaused(bool value)
        {
            StopInput();
            paused = value;
            previousTime = nextFrame = clock.Elapsed.TotalSeconds;
            music.Pause(paused);
            Invalidate();
        }

        private void ToggleFree()
        {
            if(active!=0)return;
            StopInput();
            free = !free;
            art.Distance = 0f;
            if (free) ResetFreePose();
            if (paused) SetPaused(false);
            Invalidate();
        }

        private void ResetFreePose()
        {
            frontX = frontY = rearX = rearY = -1f;
            bodyOffset = 0f;
            art.Distance = 0f;
        }

        private void ToggleMusic()
        {
            muted = !muted;
            music.Mute(muted);
            Invalidate();
        }

        private void Restart()
        {
            if(MapOpen)return;
            StopInput();
            if(active==0)play.Reset();else opera.Reset();
            if(active>0)operaBack.Set(0,opera.Camera,1);
            free=false;ResetFreePose();stageTime=finishedTime=0;
            hover=Charm.None;Cursor=Cursors.Default;SetPaused(false);
            music.Scene(active==0?0:active+2,true);
            if(active>0){previousAct=opera.Act;music.SetAct(previousAct);}
            Invalidate();
        }

        private void ReleaseOpera()
        {
            if(opera!=null){opera.Cue-=music.Cue;opera=null;}
            if(sprites!=null){sprites.Dispose();sprites=null;}
            if(operaBack!=null){operaBack.Dispose();operaBack=null;}
        }
        private void EnterTheatre(int destination)
        {
            if(destination<0||destination>=StageMap.Keys.Length)return;
            OperaSprites newSprites=null;JourneyPlates newBack=null;
            if(destination>0){
                string key=StageMap.Keys[destination];
                newBack=new JourneyPlates(operaDirectory,journeyDirectory,key);
                try{newSprites=new OperaSprites(operaDirectory,key);}
                catch{newBack.Dispose();throw;}
            }
            StopInput();ReleaseOpera();
            active=destination;map.Select(destination);map.Walk.Arrive(destination);
            play.Reset();
            free = false;
            ResetFreePose();
            stageTime=finishedTime=0;previousAct=-1;
            hover=Charm.None;Cursor=Cursors.Default;
            if(destination>0){
                opera=new MiniOperas(destination-1);opera.Cue+=music.Cue;opera.ObjectPainter=pieces.Draw;
                sprites=newSprites;operaBack=newBack;
            }
            SetPaused(false);
            music.Scene(active==0?0:active+2);
            if(opera!=null){previousAct=opera.Act;music.SetAct(previousAct);}
            Invalidate();
        }
        private void ReturnMap()
        {
            StopInput();ReleaseOpera();active=-1;free=false;
            hover=Charm.None;Cursor=Cursors.Default;stageTime=finishedTime=0;
            map.RefreshProgress();SetPaused(false);music.Scene(2);Invalidate();
        }
        private void UseCharm(Charm icon)
        {
            switch(icon){
                case Charm.Map:ReturnMap();break;
                case Charm.Pause:SetPaused(true);break;
                case Charm.Resume:SetPaused(false);break;
                case Charm.Replay:Restart();break;
                case Charm.Sound:ToggleMusic();break;
                case Charm.Exit:Close();break;
            }
        }

        protected override bool IsInputKey(Keys keyData)
        {
            if ((keyData & (Keys.Alt | Keys.Control)) == 0 && StageKey(keyData & Keys.KeyCode)) return true;
            return base.IsInputKey(keyData);
        }

        private static bool StageKey(Keys key)
        {
            switch (key)
            {
                case Keys.Left: case Keys.Right: case Keys.Up: case Keys.Down: case Keys.Space:
                case Keys.Escape: case Keys.Tab: case Keys.Enter: case Keys.F11:
                case Keys.ShiftKey: case Keys.LShiftKey: case Keys.RShiftKey:
                case Keys.M: case Keys.R: case Keys.A: case Keys.D: case Keys.W: case Keys.S: case Keys.Back:
                case Keys.D1:case Keys.D2:case Keys.D3:case Keys.D4:case Keys.D5:case Keys.D6:case Keys.D7:
                case Keys.NumPad1:case Keys.NumPad2:case Keys.NumPad3:case Keys.NumPad4:case Keys.NumPad5:case Keys.NumPad6:case Keys.NumPad7:return true;
                default: return false;
            }
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            if (e.Alt || e.Control || !StageKey(e.KeyCode)) return;
            e.SuppressKeyPress = true;
            if (waitForUp.Contains(e.KeyCode) || !down.Add(e.KeyCode)) return;
            if(MapOpen && !paused)
            {
                if(e.KeyCode>=Keys.D1 && e.KeyCode<=Keys.D7){EnterTheatre(e.KeyCode-Keys.D1);return;}
                if(e.KeyCode>=Keys.NumPad1 && e.KeyCode<=Keys.NumPad7){EnterTheatre(e.KeyCode-Keys.NumPad1);return;}
                switch(e.KeyCode){
                    case Keys.Tab:map.Select((map.Selected+(e.Shift?6:1))%StageMap.Keys.Length);break;
                    case Keys.Space:case Keys.Enter:EnterTheatre(map.Selected);return;
                    case Keys.Escape:SetPaused(true);return;
                    case Keys.F11:ToggleFullscreen();return;
                    case Keys.M:ToggleMusic();return;
                }
                Invalidate();return;
            }
            switch (e.KeyCode)
            {
                case Keys.F11: ToggleFullscreen(); break;
                case Keys.Escape: SetPaused(!paused); break;
                case Keys.M: ToggleMusic(); break;
                case Keys.Back: if(!MapOpen)ReturnMap();else if(paused)SetPaused(false);break;
                case Keys.R: Restart(); break;
                case Keys.Tab: ToggleFree(); break;
                case Keys.Space:
                    if(paused)SetPaused(false);
                    else if(Curtain)ReturnMap();
                    else if (!free && active==0) play.ActionKey();
                    break;
                case Keys.Enter:
                    if(paused)SetPaused(false);
                    else if(Curtain)ReturnMap();
                    break;
            }
            Invalidate();
        }

        protected override void OnKeyUp(KeyEventArgs e)
        {
            base.OnKeyUp(e);
            down.Remove(e.KeyCode);
            waitForUp.Remove(e.KeyCode);
            if (active==0 && !paused && !free && (e.KeyCode == Keys.Left || e.KeyCode == Keys.Right ||
                                    e.KeyCode == Keys.Up || e.KeyCode == Keys.Down))
                play.Release();
        }

        private void ToggleFullscreen()
        {
            if (!fullscreen)
            {
                Rectangle monitor = Visible ? Screen.FromControl(this).Bounds : Screen.FromPoint(Cursor.Position).Bounds;
                windowState = WindowState;
                windowBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                WindowState = FormWindowState.Normal;
                StartPosition = FormStartPosition.Manual;
                FormBorderStyle = FormBorderStyle.None;
                Bounds = monitor;
            }
            else
            {
                FormBorderStyle = FormBorderStyle.Sizable;
                Bounds = windowBounds;
                WindowState = windowState;
            }
            fullscreen = !fullscreen;
            Invalidate();
        }

        protected override void OnDeactivate(EventArgs e)
        {
            base.OnDeactivate(e);
            if (music == null || Disposing || IsDisposed) return;
            SetPaused(true);
            // Windows may deliver the matching key-up to a different foreground application.
            down.Clear();
            waitForUp.Clear();
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                timer.Dispose();
                ReleaseOpera();
                if(map!=null)map.Dispose();
                if(pieces!=null)pieces.Dispose();
                if (preciseClock) { timeEndPeriod(1); preciseClock = false; }
                if (music != null) { play.Cue -= PlayCue; music.Dispose(); }
                if (art != null) art.Dispose();
            }
            base.Dispose(disposing);
        }

        private static string PackageRoot()
        {
            string here = AppDomain.CurrentDomain.BaseDirectory;
            string working = Environment.CurrentDirectory;
            string[] candidates = { here, Path.GetFullPath(Path.Combine(here, "..")), working, Path.Combine(working, "灯影戏台") };
            foreach (string candidate in candidates)
                if (Directory.Exists(Path.Combine(candidate, "美术"))) return candidate;
            throw new DirectoryNotFoundException("找不到游戏的美术目录。请将可执行文件与美术、声音文件夹放在一起。");
        }

        // Drive the actual interactive state machine to a reproducible rehearsal pose.
        private static float Rehearse(Play p, int target)
        {
            float elapsed = 0f;
            Action<int, int, int> frames = delegate(int n, int x, int y)
            {
                for (int i = 0; i < n; i++) p.Update(1f / 60f, x, y, false);
                elapsed += n / 60f;
            };
            if (target == 0) { frames(22, 1, 0); return elapsed; }
            frames(60, 1, 0); frames(48, 0, 0);
            if (target == 1) { frames(32, 0, -1); return elapsed; }
            frames(52, 0, -1); frames(56, 0, 0);
            frames(60, 0, 1);
            if (target == 2) { frames(28, 0, -1); return elapsed; }
            frames(60, 0, -1); frames(60, 0, 1); frames(64, 0, 0);
            if (target == 3) { frames(57, 1, 0); return elapsed; }
            frames(90, 1, 0); frames(72, 0, 0);
            frames(49, 0, -1);
            if (target == 4) { frames(22, 1, 0); return elapsed; }
            // Let the hand withdraw and the suspended lamp settle before the curtain frame.
            frames(56, 1, 0); frames(146, 0, 0);
            return elapsed;
        }

        private static int Snapshot(StageArt renderer, int step, string destination)
        {
            Play p = new Play();
            float time = Rehearse(p, step);
            if (p.Step != step) throw new InvalidOperationException("操演未进入指定场次 " + step);
            if (step == 5 && !(p.Pushes == 2 && p.CoinMarks == 3 && p.Hang == 1f))
                throw new InvalidOperationException("收场前道具或撑篙动作缺失。");
            using (Bitmap image = new Bitmap(Stage.Width, Stage.Height, PixelFormat.Format32bppPArgb))
            {
                using (Graphics g = Graphics.FromImage(image))
                    PaintStage(g, Stage, renderer, p, time, false, false, false, -1, -1, -1, -1, 0, false);
                int signature = ImageSignature(image);
                if (destination != null)
                {
                    string file = Path.GetFullPath(destination);
                    Directory.CreateDirectory(Path.GetDirectoryName(file));
                    string ext = Path.GetExtension(file).ToLowerInvariant();
                    image.Save(file, ext == ".jpg" || ext == ".jpeg" ? ImageFormat.Jpeg : ImageFormat.Png);
                }
                return signature;
            }
        }
        private static int ImageSignature(Bitmap image)
        {
            var colors=new HashSet<int>();int signature=17;
            for(int y=49;y<image.Height;y+=31)for(int x=24;x<image.Width;x+=37)
            {
                int color=image.GetPixel(x,y).ToArgb();colors.Add(color);
                signature=unchecked(signature*31+color);
            }
            if(colors.Count<12)throw new InvalidOperationException("戏台画面缺失。");
            return signature;
        }
        private static void CheckTheatres(string root,string destination)
        {
            using(var stage=new StageWindow(root,false,false))
            using(var frame=new Bitmap(1280,720,PixelFormat.Format32bppPArgb)){
                var signatures=new HashSet<int>();
                for(int i=-1;i<StageMap.Keys.Length;i++){
                    if(i>=0)stage.EnterTheatre(i);
                    stage.Advance(.016f);
                    using(Graphics g=Graphics.FromImage(frame))stage.Render(g,frame.Size);
                    if(!signatures.Add(ImageSignature(frame)))throw new InvalidOperationException("戏图或戏目画面重复。");
                    if(destination!=null)frame.Save(Path.Combine(destination,i<0?"map.png":StageMap.Keys[i]+".png"),ImageFormat.Png);
                    if(i>=0)stage.ReturnMap();
                }
            }
        }

        [DllImport("winmm.dll")]
        private static extern uint timeBeginPeriod(uint period);
        [DllImport("winmm.dll")]
        private static extern uint timeEndPeriod(uint period);
        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [STAThread]
        private static int Main(string[] args)
        {
            try
            {
                SetProcessDPIAware();
                string root = PackageRoot();
                bool windowed = args.Length == 1 && args[0] == "--windowed";
                if (args.Length != 0 && !windowed)
                {
                    using (StageArt renderer = new StageArt(Path.Combine(root, "美术")))
                    {
                        int step;
                        if (args.Length == 3 && args[0] == "--snapshot" &&
                            Int32.TryParse(args[1], out step) && step >= 0 && step <= 5)
                        {
                            Snapshot(renderer, step, args[2]);
                            return 0;
                        }
                        if ((args.Length == 1 || args.Length == 2) && args[0] == "--smoke")
                        {
                            var frames = new HashSet<int>();
                            for (int i = 0; i <= 5; i++)
                            {
                                int signature = Snapshot(renderer, i, args.Length == 2 ? Path.Combine(args[1], "stage-" + i + ".png") : null);
                                if (!frames.Add(signature)) throw new InvalidOperationException("不同场次生成了相同的定格画面。");
                            }
                            CheckTheatres(root,args.Length==2?Path.GetFullPath(args[1]):null);
                            return 0;
                        }
                    }
                    Console.Error.WriteLine("--windowed | --snapshot 0..5 output.png | --smoke [output-directory]");
                    return 2;
                }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                using (StageWindow window = new StageWindow(root, !windowed)) Application.Run(window);
                return 0;
            }
            catch (Exception error)
            {
                if (args.Length == 0) MessageBox.Show(error.Message, "灯影录", MessageBoxButtons.OK, MessageBoxIcon.Error);
                else Console.Error.WriteLine(error);
                return 1;
            }
        }
    }
}
