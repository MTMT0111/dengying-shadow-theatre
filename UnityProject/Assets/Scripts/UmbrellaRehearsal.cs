using System;

namespace LanternTheatre
{
    public enum Cue { Backstage, ThroughPaper, Walk, Offer, Wind, Return, Curtain }

    // All timing is in seconds. The model is independent of the editor and its frame rate.
    public sealed class UmbrellaRehearsal
    {
        public Cue Current { get; private set; }
        public float Elapsed { get; private set; }
        public float MainRod { get; private set; }
        public float Forearm { get; private set; }
        public float RearArm { get; private set; }
        public float Depth { get; private set; }
        public float StillTime { get; private set; }
        public int Retries { get; private set; }
        public const float Mark = 0.35f;
        public const float ForearmGoal = 70f;
        public const float RearArmGoal = 42f;
        public const float AngleTolerance = 12f;
        public const float PauseGoal = .4f;
        public const float WindArrival = 1.8f;
        public bool NearMark { get { return Math.Abs(MainRod - Mark) < .45f; } }
        public bool ForearmReady { get { return Math.Abs(Forearm - ForearmGoal) <= AngleTolerance; } }
        public bool RearArmReady { get { return Math.Abs(RearArm - RearArmGoal) <= AngleTolerance; } }

        private float forearmTarget, rearArmTarget, forearmVelocity, rearArmVelocity;

        public UmbrellaRehearsal() { Reset(); }

        public void Reset()
        {
            MainRod = -3.6f;
            Forearm = RearArm = forearmTarget = rearArmTarget = 0;
            forearmVelocity = rearArmVelocity = Depth = StillTime = 0;
            Retries = 0;
            Go(Cue.Backstage);
        }

        public void Confirm()
        {
            if (Current == Cue.Backstage) Go(Cue.ThroughPaper);
            else if (Current == Cue.Curtain) Reset();
        }

        public void Advance(float seconds, int main, int front, int rear, bool away)
        {
            // A focus loss must not skip a gust. The small fixed upper step keeps the spring stable.
            float remaining = Clamp(seconds, 0, .1f);
            while (remaining > .00001f)
            {
                float step = Math.Min(remaining, 1f / 120f);
                Tick(step, main, front, rear, away);
                remaining -= step;
            }
        }

        private void Tick(float dt, int main, int front, int rear, bool away)
        {
            Elapsed += dt;
            if (Current == Cue.ThroughPaper && Elapsed >= 1.25f) Go(Cue.Walk);
            if (Current < Cue.Walk || Current >= Cue.Curtain) return;

            if (Current <= Cue.Offer)
            {
                MainRod = Clamp(MainRod + main * dt * 2.8f, -4.6f, 1.2f);
                forearmTarget = Clamp(forearmTarget + front * dt * 72, -15, 90);
                rearArmTarget = Clamp(rearArmTarget + rear * dt * 72, -15, 90);
                Forearm = Spring(Forearm, forearmTarget, ref forearmVelocity, dt);
                RearArm = Spring(RearArm, rearArmTarget, ref rearArmVelocity, dt);
                if (Current == Cue.Walk && NearMark) Go(Cue.Offer);
                if (Current == Cue.Offer && !NearMark) Go(Cue.Walk);
                bool settled = main == 0 && front == 0 && rear == 0 &&
                    Math.Abs(forearmVelocity) < 8 && Math.Abs(rearArmVelocity) < 8;
                StillTime = Current == Cue.Offer && settled && ForearmReady && RearArmReady ? StillTime + dt : 0;
                if (StillTime >= PauseGoal) Go(Cue.Wind);
                return;
            }

            Depth = Clamp(Depth + (away ? 2.8f : -2.8f) * dt, 0, 1);
            if (Current == Cue.Wind && Elapsed >= WindArrival)
            {
                if (Depth >= .78f) Go(Cue.Return);
                else { Retries++; Go(Cue.Wind); }
            }
            else if (Current == Cue.Return && !away && Depth < .05f) Go(Cue.Curtain);
        }

        private static float Spring(float angle, float target, ref float speed, float dt)
        {
            speed += ((target - angle) * 175 - speed * 24) * dt;
            return angle + speed * dt;
        }

        private static float Clamp(float n, float lo, float hi) { return Math.Min(hi, Math.Max(lo, n)); }
        private void Go(Cue cue) { Current = cue; Elapsed = 0; }
    }
}
