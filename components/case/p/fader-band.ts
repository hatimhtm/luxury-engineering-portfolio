/** Five things that all want to be heard at once, played live: nothing is a recording. Each has its own gain, as in the app: 0 to 150 %, with a soft limit at the end. */
export class Band {
    ctx: AudioContext; gains: GainNode[] = []; eyes: AnalyserNode[] = []; private buf = new Uint8Array(256); private timer = 0; private step = 0; private at = 0; private hiss: AudioBuffer; private shore: AudioBufferSourceNode | null = null;
    constructor(v: number[]) {
        const c = (this.ctx = new AudioContext()), lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.knee.value = 14; const out = c.createGain(); out.gain.value = 0.55; lim.connect(out).connect(c.destination);
        for (let i = 0; i < 5; i++) { const g = c.createGain(), e = c.createAnalyser(); e.fftSize = 256; g.gain.value = gain(v[i]); g.connect(e); e.connect(lim); this.gains.push(g); this.eyes.push(e); }
        this.hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        // the sea, for as long as the film runs
        const s = (this.shore = c.createBufferSource()); s.buffer = this.hiss; s.loop = true; const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520; const sw = c.createGain(); sw.gain.value = 0.28; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.16; lg.gain.value = 0.2; lfo.connect(lg).connect(sw.gain); lfo.start(); s.connect(lp).connect(sw).connect(this.gains[3]); s.start();
        this.at = c.currentTime + 0.08; this.timer = window.setInterval(() => this.plan(), 60);
    }
    private note(ch: number, f: number, t: number, len: number, vol: number, type: OscillatorType, cut = 0) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + len); if (cut) { const l = c.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = cut; o.connect(l).connect(g); } else o.connect(g); g.connect(this.gains[ch]); o.start(t); o.stop(t + len + 0.05); return o; }
    private puff(ch: number, t: number, len: number, vol: number, hz: number) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); s.buffer = this.hiss; b.type = "highpass"; b.frequency.value = hz; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(b).connect(g).connect(this.gains[ch]); s.start(t, Math.random()); s.stop(t + len + 0.02); }
    private plan() {
        const c = this.ctx, beat = 60 / 98 / 4; if (c.state !== "running") { this.at = c.currentTime + 0.08; return; } if (this.at < c.currentTime) this.at = c.currentTime + 0.03;
        while (this.at < c.currentTime + 0.18) { const t = this.at, n = this.step++, k = n % 16, bar = Math.floor(n / 16) % 4, hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
            // music: four warm chords and a drum
            if (k % 8 === 0) [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 64, 67], [55, 59, 62, 69]][bar].forEach((m, i) => this.note(0, hz(m), t + i * 0.012, 1.25, 0.12, "sawtooth", 900)); if (k % 4 === 0) { const o = this.note(0, 120, t, 0.22, 0.75, "sine"); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); } if (k % 4 === 2) this.puff(0, t, 0.05, 0.16, 7000); if (k % 8 === 4) this.puff(0, t, 0.14, 0.26, 1800);
            // a game: small square notes that never stand still
            if ([0, 2, 3, 5, 6, 8, 10, 11, 13].includes(k)) this.note(1, hz([69, 76, 81, 72, 79, 84, 74, 81, 88][(n * 5 + bar) % 9]), t, 0.09, 0.13, "square", 3400); if (n % 32 === 28) { this.note(1, 988, t, 0.09, 0.2, "square"); this.note(1, 1319, t + 0.08, 0.34, 0.2, "square"); }
            // somebody is calling
            if (n % 48 < 22 && [0, 2, 4, 7].includes(n % 11)) { const m = [76, 79, 83, 88][n % 4]; this.note(2, hz(m), t, 0.3, 0.3, "sine"); this.note(2, hz(m) * 3.98, t, 0.07, 0.09, "sine"); }
            // a clock on the wall
            if (k % 4 === 0) { this.note(4, k % 8 ? 1450 : 1900, t, 0.035, 0.55, "triangle"); this.puff(4, t, 0.012, 0.3, 3000); } if (n % 64 === 60) { this.note(4, 1046, t, 1.1, 0.22, "sine"); this.note(4, 2637, t, 0.7, 0.09, "sine"); }
            this.at += beat; }
    }
    set(i: number, v: number) { this.gains[i].gain.setTargetAtTime(gain(v), this.ctx.currentTime, 0.03); }
    /** how loud one of them is right now, 0 to 1 */
    level(i: number) { this.eyes[i].getByteTimeDomainData(this.buf); let m = 0; for (let k = 0; k < 256; k++) m = Math.max(m, Math.abs(this.buf[k] - 128)); return Math.min(1, Math.sqrt(m / 128) * 1.3); }
    stop() { clearInterval(this.timer); this.shore?.stop(); void this.ctx.close(); }
}
const gain = (v: number) => (v / 100) ** 1.7;
