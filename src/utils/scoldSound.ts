export type RoastPersonaId = 'emak' | 'dompet' | 'bestie' | 'pelatih';

export type RoastMood = 'happy' | 'scold' | 'panic' | 'proud';

export interface RoastPersonaMeta {
  id: RoastPersonaId;
  label: string;
  shortName: string;
  tagline: string;
  accentHex: string;
  softBgClass: string;
  sampleLines: Record<RoastMood, string[]>;
}

export const ROAST_PERSONAS: Record<RoastPersonaId, RoastPersonaMeta> = {
  emak: {
    id: 'emak',
    label: 'Emak Sayang',
    shortName: 'Emak',
    tagline: 'Singkat, pedas, nyelekit',
    accentHex: '#e11d48',
    softBgClass: 'bg-rose-50 dark:bg-rose-500/12',
    sampleLines: {
      happy: ['Tumben nggak jajan!', 'Saldo masih aman.'],
      proud: ['Bagus, lanjut nabung!'],
      scold: [
        'Jajan mulu, kapan kaya?',
        'Dompet tipis, gaya elit!',
        'Uang habis, nyesel belakangan!',
      ],
      panic: ['Budget jebol, rem sekarang!', 'Dompet sekarat, sadar nak!'],
    },
  },
  dompet: {
    id: 'dompet',
    label: 'Si Dompet Nangis',
    shortName: 'Dompet',
    tagline: 'Nyesek & super singkat',
    accentHex: '#4f46e5',
    softBgClass: 'bg-indigo-50 dark:bg-indigo-500/12',
    sampleLines: {
      happy: ['Akhirnya aku bernapas.'],
      proud: ['Perutku mulai tebal!'],
      scold: [
        'Gesek terus, aku mati!',
        'Isi receh, gaya sultan!',
        'Stop jajan, tolong aku!',
      ],
      panic: ['Saldo nol, tamat sudah!', 'Tolong, aku mau pingsan!'],
    },
  },
  bestie: {
    id: 'bestie',
    label: 'Bestie Julid',
    shortName: 'Bestie',
    tagline: 'Ceplas-ceplos & menohok',
    accentHex: '#0284c7',
    softBgClass: 'bg-sky-50 dark:bg-sky-500/12',
    sampleLines: {
      happy: ['Tumben tahan godaan!'],
      proud: ['Gokil, makin tebal!'],
      scold: [
        'Hemat cuma wacana!',
        'Lapar mata, miskin nyata!',
        'Gaji lewat doang ya?',
      ],
      panic: ['Checkout terus, makan angin!', 'Miskin elit banget sih!'],
    },
  },
  pelatih: {
    id: 'pelatih',
    label: 'Pelatih Disiplin',
    shortName: 'Pelatih',
    tagline: 'Tegas, keras, 3–4 kata',
    accentHex: '#d97706',
    softBgClass: 'bg-amber-50 dark:bg-amber-500/12',
    sampleLines: {
      happy: ['Bagus, pertahankan disiplin!'],
      proud: ['Target makin dekat!'],
      scold: [
        'Berhenti jajan sekarang!',
        'Mental boros, sadar diri!',
        'Simpan duit, bukan gengsi!',
      ],
      panic: ['Budget jebol! Kunci dompet!', 'Siaga merah! Stop belanja!'],
    },
  },
};

export const PERSONA_ORDER: RoastPersonaId[] = ['emak', 'dompet', 'bestie', 'pelatih'];

export function pickLocalCueLine(persona: RoastPersonaId, mood: RoastMood): string {
  const pool = ROAST_PERSONAS[persona].sampleLines[mood];
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Playful synthesized cartoon sound effects using Web Audio API (zero external files). */
export function playCartoonCue(mood: RoastMood): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (
      freqStart: number,
      freqEnd: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'triangle',
      gainPeak = 0.08
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + startOffset);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + startOffset + duration
      );
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.linearRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (mood === 'panic') {
      tone(620, 420, 0, 0.14, 'sawtooth', 0.06);
      tone(580, 320, 0.16, 0.22, 'sawtooth', 0.06);
    } else if (mood === 'scold') {
      tone(520, 260, 0, 0.14, 'triangle', 0.09);
      tone(390, 190, 0.14, 0.18, 'triangle', 0.08);
    } else {
      tone(587, 880, 0, 0.12, 'sine', 0.07);
      tone(880, 1175, 0.1, 0.18, 'sine', 0.06);
    }

    setTimeout(() => {
      void ctx.close();
    }, 600);
  } catch {
    // Ignore autoplay restriction errors silently
  }
}

export interface RoastSettings {
  persona: RoastPersonaId;
  autoRoastOnExpense: boolean;
  soundFx: boolean;
}

export const ROAST_SETTINGS_KEY = 'kasflow_roast_settings_v1';

export function loadRoastSettings(): RoastSettings {
  try {
    const raw = localStorage.getItem(ROAST_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RoastSettings>;
      if (parsed.persona && Object.prototype.hasOwnProperty.call(ROAST_PERSONAS, parsed.persona)) {
        return {
          persona: parsed.persona,
          autoRoastOnExpense: parsed.autoRoastOnExpense ?? true,
          soundFx: parsed.soundFx ?? true,
        };
      }
    }
  } catch {
    // fallback default
  }
  return {
    persona: 'emak',
    autoRoastOnExpense: true,
    soundFx: true,
  };
}

export function saveRoastSettings(settings: RoastSettings): void {
  try {
    localStorage.setItem(ROAST_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
