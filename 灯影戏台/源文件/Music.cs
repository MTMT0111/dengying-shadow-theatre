using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace DengYing
{
    // A single private waveOut stream contains the looping beds and the overlapping cues.
    public sealed class Music : IDisposable
    {
        private const int Rate = 44100;
        private const int BlockFrames = 768;
        private const int FadeFrames = Rate / 5;
        private const int VoiceLimit = 12;
        private const int HeaderDone = 1;
        private static readonly int HeaderSize = Marshal.SizeOf(typeof(Header));
        private static readonly int FlagsOffset = (int)Marshal.OffsetOf(typeof(Header), "flags");
        private readonly object gate = new object();
        private static readonly string[] ScoreNames = { "river", "bridge", "map", "nezha", "wukong", "liangzhu", "xixiang", "wjiapo", "baishe" };
        private readonly short[][] songs = new short[ScoreNames.Length][];
        private readonly short[][] accents = new short[ScoreNames.Length][];
        private readonly short[][] entrances = new short[ScoreNames.Length][];
        private int entranceScene = -1, entrancePosition, lastAct = -1, stringFrames;
        private float bedLevel = 1f;
        private readonly float[] actLevels = new float[ScoreNames.Length];
        private readonly float[] actTargets = new float[ScoreNames.Length];
        private readonly Dictionary<string, short[]> effects = new Dictionary<string, short[]>(StringComparer.OrdinalIgnoreCase);
        private readonly List<Voice> voices = new List<Voice>(VoiceLimit);
        private readonly int[] songPositions = new int[ScoreNames.Length];
        private readonly float[] songGains = new float[ScoreNames.Length];
        private readonly float[] fadeFrom = new float[ScoreNames.Length];
        private readonly short[] block = new short[BlockFrames * 2];
        private readonly AutoResetEvent wake = new AutoResetEvent(false);
        private Thread worker;
        private int requestedSong = -1, fadePosition = FadeFrames;
        private float musicGain = .77f, effectGain = .86f;
        private bool muted, paused, disposed;
        private volatile bool stop, available;

        private sealed class Voice
        {
            public readonly short[] samples;
            public int pos;
            public Voice(short[] data) { samples = data; }
        }

        private sealed class Slot
        {
            public IntPtr data, header;
            public bool prepared, queued;
        }

        [StructLayout(LayoutKind.Sequential, Pack = 2)]
        private struct Format
        {
            public ushort tag, channels;
            public uint rate, bytesPerSecond;
            public ushort blockAlign, bits, extensionSize;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct Header
        {
            public IntPtr data;
            public uint length, recorded;
            public UIntPtr user;
            public uint flags, loops;
            public IntPtr next;
            public UIntPtr reserved;
        }

        [DllImport("winmm.dll")] private static extern uint waveOutOpen(out IntPtr handle, uint id,
            ref Format format, IntPtr callback, IntPtr instance, uint flags);
        [DllImport("winmm.dll")] private static extern uint waveOutPrepareHeader(IntPtr handle, IntPtr header, int size);
        [DllImport("winmm.dll")] private static extern uint waveOutWrite(IntPtr handle, IntPtr header, int size);
        [DllImport("winmm.dll")] private static extern uint waveOutReset(IntPtr handle);
        [DllImport("winmm.dll")] private static extern uint waveOutUnprepareHeader(IntPtr handle, IntPtr header, int size);
        [DllImport("winmm.dll")] private static extern uint waveOutClose(IntPtr handle);

        public bool Available { get { return available; } }

        public Music(string soundDirectory) : this(soundDirectory, true) { }

        internal Music(string soundDirectory, bool realtime)
        {
            for (int i = 0; i < ScoreNames.Length; i++)
            {
                songs[i] = ReadPcm(Path.Combine(soundDirectory, ScoreNames[i] + ".wav"));
                if (i == 7 || i == 8)
                    entrances[i] = ReadPcm(Path.Combine(soundDirectory, ScoreNames[i] + "-voice.wav"));
                if (i >= 3)
                {
                    var accent = ReadPcm(Path.Combine(soundDirectory, ScoreNames[i] + "-accent.wav"));
                    if (accent.Length == songs[i].Length) accents[i] = accent;
                }
            }
            foreach (string id in new string[] { "wood", "light", "water", "coin", "gong", "finish", "qin0", "qin1", "qin2", "qin3" })
            {
                short[] samples = ReadPcm(Path.Combine(soundDirectory, id + ".wav"));
                if (samples.Length > 0) effects[id] = samples;
            }
            if (!realtime) return;
            worker = new Thread(Play);
            worker.IsBackground = true;
            worker.Name = "DengYing PCM mixer";
            worker.Start();
        }

        private static short[] ReadPcm(string path)
        {
            try
            {
                using (BinaryReader file = new BinaryReader(File.OpenRead(path)))
                {
                    if (Encoding.ASCII.GetString(file.ReadBytes(4)) != "RIFF") return new short[0];
                    file.ReadUInt32();
                    if (Encoding.ASCII.GetString(file.ReadBytes(4)) != "WAVE") return new short[0];
                    ushort channels = 0, tag = 0, bits = 0;
                    uint rate = 0;
                    byte[] pcm = null;
                    while (file.BaseStream.Position + 8 <= file.BaseStream.Length)
                    {
                        string kind = Encoding.ASCII.GetString(file.ReadBytes(4));
                        uint length = file.ReadUInt32();
                        long start = file.BaseStream.Position, end = start + length;
                        if (end > file.BaseStream.Length || length > int.MaxValue) break;
                        if (kind == "fmt " && length >= 16)
                        {
                            tag = file.ReadUInt16(); channels = file.ReadUInt16(); rate = file.ReadUInt32();
                            file.ReadUInt32(); file.ReadUInt16(); bits = file.ReadUInt16();
                        }
                        else if (kind == "data") pcm = file.ReadBytes((int)length);
                        if (pcm != null && channels != 0) break;
                        file.BaseStream.Position = end + (length & 1U);
                    }
                    if (tag != 1 || channels != 2 || bits != 16 || rate != Rate || pcm == null || pcm.Length % 4 != 0)
                        return new short[0];
                    short[] samples = new short[pcm.Length / 2];
                    Buffer.BlockCopy(pcm, 0, samples, 0, pcm.Length);
                    return samples;
                }
            }
            catch (IOException) { return new short[0]; }
            catch (UnauthorizedAccessException) { return new short[0]; }
        }

        // Zero = river. One = bridge. A negative index fades the bed to silence.
        public void Scene(int scene, bool fromStart = false)
        {
            lock (gate)
            {
                if (disposed || scene >= songs.Length) return;
                scene = scene < 0 ? -1 : scene;
                if (requestedSong == scene && !fromStart) return;
                entranceScene = -1; entrancePosition = 0; lastAct = -1; stringFrames = 0;
                if (scene >= 0 && (fromStart || songGains[scene] <= 0)) songPositions[scene] = 0;
                if (fromStart && scene >= 0)
                {
                    songGains[scene] = 0;
                    voices.Clear();
                }
                Array.Copy(songGains, fadeFrom, songs.Length);
                if (scene >= 0) actLevels[scene] = actTargets[scene] = 0f;
                fadePosition = 0;
                requestedSong = scene;
            }
        }

        public void SetAct(int act)
        {
            lock (gate)
            {
                if (requestedSong >= 3)
                {
                    actTargets[requestedSong] = act <= 0 ? 0f : act == 1 ? .38f : .78f;
                    if (act == 2 && lastAct >= 0 && lastAct < 2 && entrances[requestedSong] != null &&
                        entrances[requestedSong].Length > 0)
                    { entranceScene = requestedSong; entrancePosition = 0; }
                    lastAct = act;
                }
            }
        }

        public void Cue(string name)
        {
            if (String.IsNullOrEmpty(name)) return;
            lock (gate)
            {
                short[] samples;
                if (disposed || paused || muted || !effects.TryGetValue(name, out samples)) return;
                if (name.StartsWith("qin", StringComparison.Ordinal)) stringFrames = Rate;
                if (voices.Count == VoiceLimit) voices.RemoveAt(0);
                voices.Add(new Voice(samples));
            }
        }

        public void Pause(bool paused)
        {
            lock (gate) { if (!disposed) this.paused = paused; }
        }

        public void Mute(bool muted)
        {
            lock (gate) { if (!disposed) this.muted = muted; }
        }

        public void SetVolume(float music, float effectsVolume)
        {
            lock (gate)
            {
                if (disposed) return;
                musicGain = Single.IsNaN(music) ? 0 : Math.Max(0f, Math.Min(1f, music));
                effectGain = Single.IsNaN(effectsVolume) ? 0 : Math.Max(0f, Math.Min(1f, effectsVolume));
            }
        }

        private static short Quantize(float v)
        {
            // Gentle overload curve when several bright hits land on the same beat.
            const float knee = 26700f, room = 6050f;
            float absolute = Math.Abs(v);
            if (absolute <= knee) return (short)v;
            float over = absolute - knee;
            return (short)((v < 0 ? -1 : 1) * (knee + room * over / (room + over)));
        }

        public short[] RenderOffline(int frames)
        {
            if (frames < 0 || frames > Rate * 120) throw new ArgumentOutOfRangeException("frames");
            if (worker != null) throw new InvalidOperationException("Use the offline mixer to export audio.");
            short[] pcm = new short[frames * 2];
            Mix(pcm);
            return pcm;
        }

        private void Mix(short[] target)
        {
            lock (gate)
            {
                if (paused) { Array.Clear(target, 0, target.Length); return; }
                for (int i = 0; i < target.Length; i += 2)
                {
                    float left = 0, right = 0;
                    float bedTarget = entranceScene >= 0 ? .24f : (stringFrames > 0 ? .48f : 1f);
                    bedLevel += (bedTarget - bedLevel) * (bedTarget < bedLevel ? .001f : .00009f);
                    if (stringFrames > 0) --stringFrames;
                    if (fadePosition < FadeFrames)
                    {
                        float t = ++fadePosition / (float)FadeFrames;
                        t = t * t * (3f - 2f * t);
                        for (int s = 0; s < songs.Length; ++s)
                            songGains[s] = fadeFrom[s] + ((requestedSong == s ? 1f : 0f) - fadeFrom[s]) * t;
                    }
                    for (int s = 0; s < songs.Length; ++s)
                    {
                        short[] song = songs[s];
                        if (songGains[s] <= 0f || song.Length == 0) continue;
                        int p = songPositions[s];
                        float gain = songGains[s] * musicGain * bedLevel;
                        left += song[p] * gain; right += song[p + 1] * gain;
                        if (accents[s] != null)
                        {
                            float step = (actTargets[s] - actLevels[s]) * .00017f;
                            actLevels[s] += step;
                            left += accents[s][p] * (gain * actLevels[s]);
                            right += accents[s][p + 1] * (gain * actLevels[s]);
                        }
                        songPositions[s] = p + 2 >= song.Length ? 0 : p + 2;
                    }
                    if (entranceScene >= 0)
                    {
                        short[] line = entrances[entranceScene];
                        left += line[entrancePosition] * musicGain;
                        right += line[entrancePosition + 1] * musicGain;
                        entrancePosition += 2;
                        if (entrancePosition >= line.Length) entranceScene = -1;
                    }
                    for (int j = voices.Count - 1; j >= 0; --j)
                    {
                        Voice v = voices[j];
                        left += v.samples[v.pos] * effectGain;
                        right += v.samples[v.pos + 1] * effectGain;
                        v.pos += 2;
                        if (v.pos == v.samples.Length) voices.RemoveAt(j);
                    }
                    target[i] = muted ? (short)0 : Quantize(left);
                    target[i + 1] = muted ? (short)0 : Quantize(right);
                }
            }
        }

        private void Play()
        {
            IntPtr device = IntPtr.Zero;
            Slot[] slots = new Slot[3];
            try
            {
                Format format = new Format { tag = 1, channels = 2, rate = Rate,
                    bytesPerSecond = Rate * 4, blockAlign = 4, bits = 16 };
                if (waveOutOpen(out device, UInt32.MaxValue, ref format, IntPtr.Zero, IntPtr.Zero, 0) != 0) return;
                for (int i = 0; i < slots.Length; ++i)
                {
                    Slot slot = slots[i] = new Slot();
                    slot.data = Marshal.AllocHGlobal(block.Length * 2);
                    slot.header = Marshal.AllocHGlobal(HeaderSize);
                    Header header = new Header { data = slot.data, length = (uint)(block.Length * 2) };
                    Marshal.StructureToPtr(header, slot.header, false);
                    if (waveOutPrepareHeader(device, slot.header, HeaderSize) != 0) return;
                    slot.prepared = true;
                }
                available = true;
                int next = 0;
                while (!stop)
                {
                    Slot slot = slots[next];
                    if (slot.queued && (Marshal.ReadInt32(slot.header, FlagsOffset) & HeaderDone) == 0)
                    { wake.WaitOne(3); continue; }
                    Mix(block);
                    Marshal.Copy(block, 0, slot.data, block.Length);
                    if (waveOutWrite(device, slot.header, HeaderSize) != 0) break;
                    slot.queued = true;
                    next = (next + 1) % slots.Length;
                }
            }
            finally
            {
                available = false;
                if (device != IntPtr.Zero) waveOutReset(device);
                foreach (Slot slot in slots)
                {
                    if (slot == null) continue;
                    if (slot.prepared) waveOutUnprepareHeader(device, slot.header, HeaderSize);
                    if (slot.header != IntPtr.Zero) Marshal.FreeHGlobal(slot.header);
                    if (slot.data != IntPtr.Zero) Marshal.FreeHGlobal(slot.data);
                }
                if (device != IntPtr.Zero) waveOutClose(device);
            }
        }

        public void Dispose()
        {
            lock (gate)
            {
                if (disposed) return;
                disposed = true; stop = true; wake.Set();
            }
            if (worker != null) worker.Join();
            wake.Close();
        }
    }
}
