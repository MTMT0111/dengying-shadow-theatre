using System;

namespace DengYing
{
    public sealed class Play
    {
        public int Step { get; private set; }
        public int Scene { get { return Step < 4 ? 0 : 1; } }
        public float Turn { get; private set; }
        public float Wrist { get; private set; }
        public float Stroke { get; private set; }
        public float Sail { get; private set; }
        public float Coin { get; private set; }
        public float Lift { get; private set; }
        public float Hang { get; private set; }
        public int Pushes { get; private set; }
        public int CoinMarks { get; private set; }
        public bool Recovering { get; private set; }
        public bool Settling { get { return settleLeft > 0; } }
        public float TimeInStep { get; private set; }
        public string Note { get; private set; }
        public event Action<string> Cue;

        // The clock advances only when the host calls Update. Drag distances use stage pixels.
        private const double Tick = 1.0 / 120.0;
        private const double TickSlack = 0.0000001; // dt arrives as a single-precision float.
        private const float KeyboardPixelsPerSecond = 230f;
        private const float Near = 0.84f;
        private const float End = 0.9999f;
        private static readonly float[] FileMarks = { 0.27f, 0.56f, 0.87f };
        private double remainder;
        private double stepClock;
        private double settleLeft;
        private bool wasEngaged;

        public Play()
        {
            Reset();
        }

        public void Reset()
        {
            Step = Pushes = CoinMarks = 0;
            Turn = Wrist = Stroke = Sail = Coin = Lift = Hang = 0f;
            remainder = stepClock = settleLeft = 0.0;
            TimeInStep = 0f;
            Recovering = wasEngaged = false;
            Note = "两重腕影叠着。向右捻主签，让渡娘的前手露出来。";
        }

        public void Update(float dt, int x, int y, bool engage)
        {
            if (engage && !wasEngaged) ActionKey();
            wasEngaged = engage;
            if (!Finite(dt) || dt <= 0f) return;
            // Fixed integration keeps keyboard strokes and cues in sync across display rates.
            // Once at rest, any remaining elapsed time can be accounted for in a single step.
            // One unchanged keyboard direction reaches rest in under ten seconds: successive
            // stretches require a different axis or a reversed stroke. Skip long idle tails
            // after a suspended window or a debugger break, while keeping the scene clock.
            double idleTail = Math.Max(0.0, (double)dt - 10.0);
            remainder += Math.Min(10.0, (double)dt);
            float dx = Math.Sign(x) * KeyboardPixelsPerSecond * (float)Tick;
            float dy = Math.Sign(y) * KeyboardPixelsPerSecond * (float)Tick;
            while (remainder + TickSlack >= Tick)
            {
                if (!Settling && ((x == 0 && y == 0) || Step == 5))
                {
                    double wholeTicks = Math.Floor((remainder + TickSlack) / Tick) * Tick;
                    remainder -= wholeTicks;
                    stepClock += wholeTicks;
                    break;
                }
                remainder -= Tick;
                stepClock += Tick;
                if (Settling)
                {
                    settleLeft -= Tick;
                    if (settleLeft <= 1e-9) NextStep();
                }
                else
                {
                    Move(dx, dy);
                }
            }
            stepClock += idleTail;
            TimeInStep = (float)stepClock;
        }

        public void Drag(float dx, float dy)
        {
            if (Finite(dx) && Finite(dy)) Move(dx, dy);
        }

        public void Release()
        {
            // Drag applies displacement immediately. Releasing introduces no velocity or
            // snapping, including near a contact. Confirmation is a separate, optional input.
        }

        public void ActionKey()
        {
            if (!Settling && Step < 5) Confirm();
        }

        private void Move(float dx, float dy)
        {
            if (Settling || Step == 5 || (dx == 0f && dy == 0f)) return;
            switch (Step)
            {
                case 0:
                    if (dx == 0f) return;
                    Turn = Bound(Turn + dx / 230f);
                    Note = dx < 0f ? "两腕又合上了。往右捻，直到两只手之间透出幕光。"
                        : "看两腕之间的那道亮缝，再向右捻一点。";
                    if (Turn >= End) PartWrists();
                    break;
                case 1:
                    if (dy == 0f) return;
                    Wrist = Bound(Wrist - dy / 195f);
                    Note = dy > 0f ? "童子还提着灯。抬高渡娘的前腕，去托灯耳。"
                        : "灯耳就在掌上。再抬一点，便能接住。";
                    if (Wrist >= End) CatchLamp();
                    break;
                case 2:
                    if (dy != 0f) MovePole(dy);
                    break;
                case 3:
                    if (dx == 0f) return;
                    Coin = Bound(Coin + dx / 345f);
                    ReadMarks();
                    if (Coin >= End) ShowCoin();
                    else if (dx < 0f) Note = "钱面背过光去。往右转，已经认出的锉口仍记得。";
                    else if (CoinMarks == 0) Note = "顺着蓝线向右翻，让钱沿吃到灯光。";
                    break;
                case 4:
                    MoveToHook(dx, dy);
                    break;
            }
        }

        private void MovePole(float dy)
        {
            Stroke = Bound(Stroke + dy / 230f);
            if (Recovering)
            {
                Note = dy > 0f ? "篙已经到底了。把它往上提，才好换手再撑。"
                    : "沿原路提起篙尖，第一篙送出的船身会停在这里。";
                if (Stroke <= 1f - End) RecoverPole();
            }
            else
            {
                // Interrupted pushes can be retried without undoing distance already earned.
                Sail = Math.Max(Sail, (Pushes + 0.88f * Stroke) * 0.5f);
                Note = dy < 0f ? "水里还没吃上力。重新把篙向下压。"
                    : "水纹向船后走。把这一篙压实，船才能再进一段。";
                if (Stroke >= End) PlantPole();
            }
        }

        private void MoveToHook(float dx, float dy)
        {
            // A new horizontal movement must follow the lift, even for a diagonal drag.
            if (Lift < 1f)
            {
                if (dy == 0f || Math.Abs(dx) > Math.Abs(dy))
                {
                    Note = "灯环还在钩下。先往上托灯，让环与钩齐平。";
                    return;
                }
                Lift = Bound(Lift - dy / 180f);
                Note = dy > 0f ? "灯又降了一些。对着桥钩往上托。"
                    : "往上托，灯环要与桥钩处在同一高度。";
                if (Lift >= End) LevelLamp();
                return;
            }
            if (Math.Abs(dy) > Math.Abs(dx) && dy > 0f && Hang <= 0f)
            {
                Lift = Bound(Lift - dy / 180f);
                Note = "灯环离开了钩口。再托高，仍能从这里接上。";
                return;
            }
            if (Math.Abs(dx) <= Math.Abs(dy))
            {
                Note = "手已经托平了。换向，朝右送灯环。";
                return;
            }
            Hang = Bound(Hang + dx / 210f);
            Note = dx < 0f ? "灯环撤回来了。朝右把环送到钩弯里。"
                : "灯环正沿着钩口滑进去。再向右送稳。";
            if (Hang >= End) HangLamp();
        }

        private void Confirm()
        {
            switch (Step)
            {
                case 0:
                    if (Turn >= Near) PartWrists();
                    else Note = "还有两重影。向右捻主签，看见完整的前腕再稳住。";
                    break;
                case 1:
                    if (Wrist >= Near) CatchLamp();
                    else Note = "手掌还够不到灯耳。朝上抬腕，松手可以停在半路。";
                    break;
                case 2:
                    if (Recovering && Stroke <= 1f - Near) RecoverPole();
                    else if (!Recovering && Stroke >= Near) PlantPole();
                    else Note = Recovering ? "第一篙已经撑完。向上收篙。"
                        : "篙尖要抵住河底。把篙从高处向下压。";
                    break;
                case 3:
                    if (CoinMarks == 3 && Coin >= FileMarks[2]) ShowCoin();
                    else Note = "别松开蓝线。向右转钱，让三个锉口依次见光。";
                    break;
                case 4:
                    if (Lift < 1f && Lift >= Near) LevelLamp();
                    else if (Lift >= 1f && Hang >= Near) HangLamp();
                    else Note = Lift < 1f ? "先把灯往上托到桥钩的高度。"
                        : "高度够了。现在把灯环向右送入钩弯。";
                    break;
            }
        }

        private void PartWrists()
        {
            Turn = 1f;
            Hold(0.68, "两腕分开了。童子把灯递来，渡娘伸出手。", "wood");
        }

        private void CatchLamp()
        {
            Wrist = 1f;
            Hold(0.85, "灯耳落进掌心，灯影稳住了。船头正对着另一岸。", "light");
        }

        private void PlantPole()
        {
            Stroke = 1f;
            Pushes++;
            Sail = Pushes * 0.5f;
            if (Pushes == 2)
            {
                Hold(1.0, "船头碰到岸木。孩子从袖口拿出穿蓝线的铜钱。", "water");
                return;
            }
            Recovering = true;
            Note = "第一篙吃住水了。把篙向上收，第二篙才有落处。";
            Sound("water");
        }

        private void RecoverPole()
        {
            Stroke = 0f;
            Recovering = false;
            Note = "篙尖离了水。再往下撑一篙，送船靠岸。";
            Sound("wood");
        }

        private void ReadMarks()
        {
            while (CoinMarks < FileMarks.Length && Coin >= FileMarks[CoinMarks])
            {
                CoinMarks++;
                Note = CoinMarks == 1 ? "第一口亮了，沿着钱沿继续向右翻。"
                    : CoinMarks == 2 ? "第二口也在。再转一点，看蓝线边。"
                    : "第三口紧挨蓝线。把钱转正，记住它。";
                Sound("coin");
            }
        }

        private void ShowCoin()
        {
            Coin = 1f;
            Hold(1.15, "蓝线，三口锉。记住这枚钱，再看灯往哪儿去。", null);
        }

        private void LevelLamp()
        {
            Lift = 1f;
            Note = "灯环与钩齐平了。现在向右送环，让它搭上钩弯。";
            Sound("wood");
        }

        private void HangLamp()
        {
            Hang = 1f;
            Hold(1.05, "灯环落稳。松开手，让桥上这盏灯自己亮着。", "wood");
        }

        private void Hold(double seconds, string note, string cue)
        {
            settleLeft = seconds;
            Note = note;
            if (cue != null) Sound(cue);
        }

        private void NextStep()
        {
            settleLeft = stepClock = 0.0;
            TimeInStep = 0f;
            Step++;
            switch (Step)
            {
                case 1: Note = "童子把灯借给渡娘。抬起她的前腕，用掌心托住灯耳。"; break;
                case 2: Note = "灯坐船头。把篙向下压，送船离开渡口。"; break;
                case 3: Note = "孩子递来一枚穿蓝线的钱。朝右慢慢翻，看钱沿留下几口锉痕。"; break;
                case 4:
                    Note = "虹桥脚下有一只空钩。先把灯向上托，与钩口齐平。";
                    Sound("gong");
                    break;
                case 5:
                    Note = "桥灯亮了。蓝线还系在那枚三口锉的钱上。";
                    Sound("finish");
                    break;
            }
        }

        private void Sound(string name)
        {
            Action<string> handler = Cue;
            if (handler != null) handler(name);
        }

        private static bool Finite(float value)
        {
            return !float.IsNaN(value) && !float.IsInfinity(value);
        }

        private static float Bound(float value)
        {
            return Math.Min(1f, Math.Max(0f, value));
        }
    }
}
