using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

namespace DengYing
{
    // Puppets are drawn with their feet at the world anchor supplied by the stage.
    public sealed class JourneyPieces : IDisposable
    {
        readonly string directory;
        readonly Dictionary<string, Bitmap> pictures = new Dictionary<string, Bitmap>();
        readonly ImageAttributes[] opacity = new ImageAttributes[24];

        public JourneyPieces(string directory)
        {
            this.directory = directory;
            for (int i = 0; i < opacity.Length; i++)
            {
                var matrix = new ColorMatrix();
                matrix.Matrix33 = (i + 1f) / opacity.Length;
                opacity[i] = new ImageAttributes();
                opacity[i].SetColorMatrix(matrix);
            }
        }

        Bitmap Picture(string key)
        {
            Bitmap result;
            if (pictures.TryGetValue(key, out result)) return result;
            if (string.IsNullOrEmpty(key) || key.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) return null;
            var path = Path.Combine(directory, key + ".png");
            if (File.Exists(path))
            {
                using (var source = new Bitmap(path))
                {
                    int height = Math.Min(680, source.Height);
                    int width = Math.Max(1, (int)Math.Round(height * source.Width / (double)source.Height));
                    result = new Bitmap(width, height, PixelFormat.Format32bppPArgb);
                    using (var g = Graphics.FromImage(result))
                    {
                        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                        g.DrawImage(source, new Rectangle(0, 0, width, height));
                    }
                }
            }
            pictures[key] = result;
            return result;
        }

        public bool Draw(Graphics g, string key, float centerX, float groundY, float height, float tiltDegrees, bool mirror, float alpha)
        {
            var image = Picture(key);
            if (image == null) return false;
            if (alpha <= 0 || height <= 0) return true;
            GraphicsState state = g.Save();
            try
            {
                g.TranslateTransform(centerX, groundY);
                g.RotateTransform(tiltDegrees);
                float scale = height / image.Height;
                g.ScaleTransform(mirror ? -scale : scale, scale);
                var area = new Rectangle(-image.Width / 2, -image.Height, image.Width, image.Height);
                if (alpha >= .997f) g.DrawImage(image, area);
                else
                {
                    int index = Math.Max(0, Math.Min(opacity.Length - 1, (int)Math.Round(alpha * opacity.Length) - 1));
                    g.DrawImage(image, area, 0, 0, image.Width, image.Height, GraphicsUnit.Pixel, opacity[index]);
                }
                return true;
            }
            finally { g.Restore(state); }
        }

        public void Dispose()
        {
            foreach (var picture in pictures.Values) if (picture != null) picture.Dispose();
            foreach (var setting in opacity) setting.Dispose();
            pictures.Clear();
        }
    }
}
