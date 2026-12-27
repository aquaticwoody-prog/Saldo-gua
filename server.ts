import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
  return cachedAi;
}

// Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
function getAudioAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
  return cachedAudioAi;
}

interface PersonaSpec {
  id: 'emak' | 'dompet' | 'bestie' | 'pelatih';
  speakerName: string;
  voice: string;
  voiceStyle: string;
  promptPersona: string;
}

const PERSONAS: Record<string, PersonaSpec> = {
  emak: {
    id: 'emak',
    speakerName: 'Emak',
    voice: 'Kore',
    voiceStyle:
      'Playful, warm, expressive Indonesian mother gently scolding her child about snacking too much, comedic exaggerated sighs and affectionate nagging',
    promptPersona:
      'Kamu adalah "Emak Sayang tapi Galak" khas Indonesia. Gaya bicara hangat, lucu, sedikit ngomel pakai bahasa Indonesia santai sehari-hari ("astaga", "nak", "aduh"). Sindir halus hobi jajan tapi tetap sayang dan tidak kasar.',
  },
  dompet: {
    id: 'dompet',
    speakerName: 'Dompet',
    voice: 'Puck',
    voiceStyle:
      'Dramatic, funny, pleading Indonesian voice acting like an exhausted tiny wallet crying comically for mercy',
    promptPersona:
      'Kamu adalah "Si Dompet" milik pengguna yang bisa bicara. Kamu dramatis, kocak, memelas karena terus dipaksa keluar uang untuk jajan. Bicara dari sudut pandang dompet yang lelah dan minta dikasihani secara lucu.',
  },
  bestie: {
    id: 'bestie',
    speakerName: 'Bestie',
    voice: 'Zephyr',
    voiceStyle:
      'Sassy, witty, bubbly Indonesian best friend teasing playfully with light comedic laughter',
    promptPersona:
      'Kamu adalah "Bestie Julid Hemat", sahabat karib yang blak-blakan tapi kocak dan suportif. Gaya bahasa gaul sopan Indonesia ("bestie", "nih", "katanya mau nabung"). Godain pengguna yang suka impulsif beli jajan.',
  },
  pelatih: {
    id: 'pelatih',
    speakerName: 'Pelatih',
    voice: 'Fenrir',
    voiceStyle:
      'Energetic, overly dramatic Indonesian drill sergeant delivering a crisp, biting 3-4 word command with comedic intensity',
    promptPersona:
      'Kamu adalah "Pelatih Disiplin Keuangan" bergaya komandan tegas dan pedas.',
  },
};

function sanitizePersona(raw: unknown): PersonaSpec {
  if (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(PERSONAS, raw)) {
    return PERSONAS[raw];
  }
  return PERSONAS.emak;
}

function getSafeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getSafeNumber(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  app.post('/api/roast-line', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum tersedia di server. Periksa panel Settings > Secrets.',
        });
        return;
      }

      const persona = sanitizePersona(req.body?.persona);
      const mood = getSafeString(req.body?.mood, 30) || 'scold';
      const note = getSafeString(req.body?.note, 80);
      const category = getSafeString(req.body?.category, 40);
      const amount = getSafeNumber(req.body?.amount);
      const budgetPct = getSafeNumber(req.body?.budgetPct);
      const todayExpense = getSafeNumber(req.body?.todayExpense);
      const monthExpense = getSafeNumber(req.body?.monthExpense);
      const topGoalName = getSafeString(req.body?.topGoalName, 60);

      const contextLines = [
        `Persona: ${persona.promptPersona}`,
        `Suasana/Mood: ${mood === 'proud' ? 'Bangga karena pengguna cukup hemat / rajin menabung' : mood === 'panic' ? 'Panik lucu karena budget sudah hampir jebol atau lewat!' : 'Ngomel lucu memperingatkan jangan jajan terus'}`,
        note ? `Transaksi terbaru: "${note}" (Kategori: ${category || 'Umum'}, Nominal: Rp ${amount.toLocaleString('id-ID')})` : '',
        `Pengeluaran hari ini: Rp ${todayExpense.toLocaleString('id-ID')}`,
        `Total pengeluaran bulan ini: Rp ${monthExpense.toLocaleString('id-ID')} (${budgetPct}% dari target budget bulanan)`,
        topGoalName ? `Target tabungan yang harus diingat: "${topGoalName}"` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Buat TEPAT 3 sampai 4 kata saja dalam bahasa Indonesia lisan yang super pedas, menohok, nyelekit, dan kocak untuk menegur kebiasaan boros/jajan (contoh gaya: "Saldo tipis, gaya elit!", "Jajan mulu, kapan kaya?", "Dompet nangis, sadar dong!", "Makan gengsi, saldo nol!"). JANGAN lebih dari 4 kata. Jangan pakai emoji, tanda bintang, markdown, tag suara, atau tanda kutip.',
        input: contextLines,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const line = (interaction.output_text || '').trim().replace(/^["']|["']$/g, '');
      if (!line) {
        res.status(502).json({ error: 'Model tidak mengembalikan teks omelan.' });
        return;
      }

      res.json({ line, persona: persona.id });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat teks omelan.';
      console.error('[/api/roast-line] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/roast-audio', async (req: Request, res: Response) => {
    try {
      const audioAi = getAudioAiClient();
      if (!audioAi) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum tersedia di server. Periksa panel Settings > Secrets.',
        });
        return;
      }

      const persona = sanitizePersona(req.body?.persona);
      const rawText = getSafeString(req.body?.text, 320);
      if (!rawText) {
        res.status(400).json({ error: 'Teks audio tidak boleh kosong.' });
        return;
      }

      // Clean any stray emoji or markdown chars so TTS sounds super natural
      const spokenText = rawText
        .replace(/[*_`#]/g, '')
        .trim();

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-tts',
        input: [
          {
            type: 'text',
            text: spokenText,
            annotations: [
              {
                type: 'speech_metadata',
                style: persona.voiceStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'id-ID',
              voice: persona.voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'Model TTS tidak mengembalikan data audio.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghasilkan audio TTS.';
      console.error('[/api/roast-audio] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Voice transcription (gemini-3.5-transcribe) + structured transaction parsing (gemini-helium)
  app.post('/api/transcribe-transaction', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const audioAi = getAudioAiClient();
      if (!ai || !audioAi) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum tersedia di server. Periksa panel Settings > Secrets.',
        });
        return;
      }

      const audioBase64 = getSafeString(req.body?.audioBase64, 14_000_000);
      const rawMime = getSafeString(req.body?.mimeType, 60) || 'audio/webm';
      const todayDate = getSafeString(req.body?.todayDate, 10) || new Date().toISOString().slice(0, 10);

      if (!audioBase64) {
        res.status(400).json({ error: 'Data rekaman audio tidak ditemukan.' });
        return;
      }

      // Strip codecs parameter if present (e.g. "audio/webm;codecs=opus" -> "audio/webm")
      const cleanMime = rawMime.split(';')[0].trim().toLowerCase();
      const allowedMimes = new Set([
        'audio/webm',
        'audio/mp4',
        'audio/m4a',
        'audio/mp3',
        'audio/mpeg',
        'audio/wav',
        'audio/ogg',
      ]);
      const finalMime = allowedMimes.has(cleanMime) ? cleanMime : 'audio/webm';

      // Step 1: Transcribe spoken Indonesian audio with gemini-3.5-transcribe
      const transcribeRes = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: finalMime,
          },
          {
            type: 'text',
            text: 'Transkripsikan rekaman suara Bahasa Indonesia ini secara akurat apa adanya. Kembalikan teks transkripsinya saja tanpa penjelasan tambahan.',
          },
        ],
        store: false,
      });

      const transcript = (transcribeRes.output_text || '').trim();
      if (!transcript) {
        res.status(422).json({
          error: 'Suara tidak terdengar jelas. Coba rekam ulang sedikit lebih keras.',
        });
        return;
      }

      // Step 2: Parse transcript into structured transaction JSON with gemini-helium
      const parseRes = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Ekstrak data transaksi keuangan pribadi dari kalimat transkrip Bahasa Indonesia ke JSON ketat. ' +
          `Tanggal hari ini adalah ${todayDate}. ` +
          'Pahami istilah nominal santai Indonesia: "rb"/"ribu" = x1000, "jt"/"juta" = x1000000, "gocap" = 50000, "cepek" = 100000, "seceng" = 1000, "gopek" = 500, "setengah juta" = 500000, "1,5 juta" = 1500000. ' +
          'Kategori expense yang valid: makanan, transport, belanja, tagihan, kesehatan, hiburan, pendidikan, lainnya_out. ' +
          'Kategori income yang valid: gaji, freelance, investasi, bonus, hadiah, lainnya_in. ' +
          'Jika tidak disebut tanggal spesifik, gunakan tanggal hari ini. Jika menyebut "kemarin", kurangi 1 hari.',
        input: `Transkrip suara: "${transcript}"`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              type: { type: 'string', description: 'income or expense' },
              amount: { type: 'integer', description: 'Nominal dalam Rupiah bilangan bulat positif' },
              category: { type: 'string', description: 'Salah satu ID kategori yang valid' },
              note: { type: 'string', description: 'Judul/catatan singkat transaksi (maks 60 karakter)' },
              date: { type: 'string', description: 'Format YYYY-MM-DD' },
            },
            required: ['type', 'amount', 'category', 'note', 'date'],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const rawJson = (parseRes.output_text || '{}').trim();
      let parsedData: {
        type?: string;
        amount?: number;
        category?: string;
        note?: string;
        date?: string;
      } = {};
      try {
        parsedData = JSON.parse(rawJson);
      } catch {
        parsedData = {};
      }

      const validExpenseCats = new Set([
        'makanan', 'transport', 'belanja', 'tagihan', 'kesehatan', 'hiburan', 'pendidikan', 'lainnya_out',
      ]);
      const validIncomeCats = new Set([
        'gaji', 'freelance', 'investasi', 'bonus', 'hadiah', 'lainnya_in',
      ]);

      const txType: 'income' | 'expense' = parsedData.type === 'income' ? 'income' : 'expense';
      const fallbackCat = txType === 'income' ? 'lainnya_in' : 'lainnya_out';
      const validCats = txType === 'income' ? validIncomeCats : validExpenseCats;
      const category =
        typeof parsedData.category === 'string' && validCats.has(parsedData.category)
          ? parsedData.category
          : fallbackCat;

      const amount = Math.max(0, Math.round(Number(parsedData.amount) || 0));
      const dateStr =
        typeof parsedData.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsedData.date)
          ? parsedData.date
          : todayDate;
      const note =
        typeof parsedData.note === 'string' && parsedData.note.trim()
          ? parsedData.note.trim().slice(0, 80)
          : transcript.slice(0, 60);

      res.json({
        transcript,
        parsed: {
          type: txType,
          amount,
          category,
          note,
          date: dateStr,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mentranskripsi rekaman suara.';
      console.error('[/api/transcribe-transaction] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Saldo Gua server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
