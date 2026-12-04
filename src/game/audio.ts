import type {Sound} from "./effects.ts";

// Every sound is made on the spot with Web Audio oscillators and a burst of white noise; there are no sound files.
let actx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let muted = false;
let lastSqueak = 0;

/** Browsers only allow sound after the player does something, so every input calls this first. */
export function initAudio(): void
{
	try
	{
		if (!actx)
		{
			actx = new AudioContext();
			noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.5, actx.sampleRate);
			const d = noiseBuf.getChannelData(0);
			for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
		}
		else if (actx.state === "suspended") void actx.resume();
	}
	catch
	{
		actx = null;
	}
}

/** Mutes or unmutes, and returns whether it is now muted. */
export function toggleMute(): boolean
{
	muted = !muted;
	return muted;
}

function tone(
	f: number,
	d: number,
	type: OscillatorType = "square",
	v = 0.05,
	f2: number | null = null,
	delay = 0,
): void
{
	if (!actx || muted) return;
	const t = actx.currentTime + delay;
	const o = actx.createOscillator();
	const g = actx.createGain();
	o.type = type;
	o.frequency.setValueAtTime(f, t);
	if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
	g.gain.setValueAtTime(v, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + d);
	o.connect(g).connect(actx.destination);
	o.start(t);
	o.stop(t + d + 0.03);
}

function noise(d: number, v: number, delay = 0): void
{
	if (!actx || muted || !noiseBuf) return;
	const t = actx.currentTime + delay;
	const s = actx.createBufferSource();
	const g = actx.createGain();
	const f = actx.createBiquadFilter();
	s.buffer = noiseBuf;
	f.type = "highpass";
	f.frequency.value = 900;
	g.gain.setValueAtTime(v, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + d);
	s.connect(f).connect(g).connect(actx.destination);
	s.start(t);
	s.stop(t + d + 0.03);
}

/** Plays notes one after another, each `step` seconds after the last. */
const arpeggio = (notes: number[], d: number, type: OscillatorType, v: number, step: number): void =>
{
	for (const [i, f] of notes.entries()) tone(f, d, type, v, null, i * step);
};

/** Dodges and storm rows come thick and fast, so they skip a sound when the last one was too recent. */
function throttled(gap: number): boolean
{
	const n = performance.now();
	if (n - lastSqueak < gap) return true;
	lastSqueak = n;
	return false;
}

const SFX: Record<Sound, () => void> =
{
	dodge: () =>
	{
		if (!throttled(90)) tone(1500, 0.05, "square", 0.018, 2100);
	},
	hit: () =>
	{
		tone(330, 0.32, "sawtooth", 0.08, 70);
		noise(0.18, 0.06);
	},
	clang: () =>
	{
		tone(1900, 0.16, "square", 0.035, 1250);
		tone(2800, 0.12, "triangle", 0.04, 2100, 0.01);
		noise(0.05, 0.03);
	},
	pop: () =>
	{
		tone(700, 0.14, "sine", 0.09, 180);
		noise(0.06, 0.04);
	},
	shield: () =>
	{
		tone(300, 0.4, "sine", 0.08, 1100);
		tone(600, 0.4, "triangle", 0.03, 1600, 0.06);
	},
	coin: () =>
	{
		tone(988, 0.07, "square", 0.04);
		tone(1319, 0.14, "square", 0.04, null, 0.07);
	},
	heart: () =>
	{
		arpeggio([523, 659, 784], 0.13, "triangle", 0.08, 0.08);
	},
	slow: () =>
	{
		tone(900, 0.7, "sine", 0.08, 160);
	},
	star: () =>
	{
		arpeggio([784, 988, 1175, 1568], 0.1, "square", 0.035, 0.06);
	},
	over: () =>
	{
		arpeggio([523, 440, 392, 330, 262], 0.45, "triangle", 0.07, 0.34);
	},
	start: () =>
	{
		arpeggio([392, 523, 659, 784], 0.1, "square", 0.04, 0.07);
	},
	nope: () =>
	{
		tone(200, 0.12, "square", 0.04, 150);
	},
	takeoff: () =>
	{
		arpeggio([523, 659, 784, 1047, 1319], 0.14, "square", 0.045, 0.07);
		tone(200, 0.6, "sine", 0.06, 900);
	},
	land: () =>
	{
		tone(400, 0.15, "sine", 0.07, 200);
	},
	upgrade: () =>
	{
		arpeggio([659, 784, 988, 1319, 1568], 0.16, "triangle", 0.07, 0.09);
	},
	flyWarn: () =>
	{
		tone(880, 0.06, "square", 0.025);
	},
	storm: () =>
	{
		for (const d of [0, 0.3, 0.6, 0.9]) tone(520, 0.22, "square", 0.05, 300, d);
	},
	boom: () =>
	{
		noise(0.5, 0.16);
		noise(0.9, 0.08, 0.05);
		tone(140, 0.7, "sawtooth", 0.1, 35);
		tone(70, 0.8, "sine", 0.12, 30);
	},
	row: () =>
	{
		if (!throttled(120)) noise(0.05, 0.02);
	},
};

export function play(name: Sound): void
{
	SFX[name]();
}
