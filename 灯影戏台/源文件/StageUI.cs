using System;
using System.Drawing;

namespace DengYing
{
    public sealed class StageUI : IDisposable
    {
        private readonly SolidBrush shadow = new SolidBrush(Color.FromArgb(170, 54, 40, 31));
        private readonly SolidBrush light = new SolidBrush(Color.FromArgb(210, 255, 236, 190));

        public StageUI(string root) { }

        public void Draw(Graphics g, Play p, float time, bool paused, bool muted, bool free, bool dragging)
        {
            if (!paused) return;
            RectangleF visible = g.VisibleClipBounds;
            float x = visible.Right - 61f, y = visible.Top + 35f;
            g.FillRectangle(shadow, x + 1f, y + 2f, 5f, 19f);
            g.FillRectangle(shadow, x + 11f, y + 2f, 5f, 19f);
            g.FillRectangle(light, x, y, 5f, 19f);
            g.FillRectangle(light, x + 10f, y, 5f, 19f);
        }

        public void Dispose()
        {
            light.Dispose();
            shadow.Dispose();
        }
    }
}
