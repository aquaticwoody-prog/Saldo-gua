import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Square, Upload } from 'lucide-react';
import { ParsedVoiceTx } from '../types';
import { toLocalDateStr } from '../utils/finance';

interface VoiceTransactionBarProps {
  onParsed: (result: { transcript: string; parsed: ParsedVoiceTx }) => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file audio.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

function pickSupportedAudioMime(): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function VoiceTransactionBar({
  onParsed,
  onNotify,
}: VoiceTransactionBarProps) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [lastTranscript, setLastTranscript] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const unmountedRef = useRef(false);

  const cleanupRecording = (cancelRecorder = false) => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current) {
      const rec = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      if (cancelRecorder) {
        rec.onstop = null;
        rec.ondataavailable = null;
        if (rec.state !== 'inactive') {
          try {
            rec.stop();
          } catch {
            // ignore
          }
        }
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (!unmountedRef.current) {
      setRecording(false);
      setElapsedSec(0);
    }
  };

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      cleanupRecording(true);
    };
  }, []);

  const sendAudioBlob = async (blob: Blob, mimeType: string) => {
    if (blob.size < 400) {
      onNotify('Rekaman terlalu pendek. Coba bicara sedikit lebih lama.', 'error');
      return;
    }
    if (blob.size > 10 * 1024 * 1024) {
      onNotify('Ukuran file audio terlalu besar (maksimal 10 MB).', 'error');
      return;
    }
    setProcessing(true);
    try {
      const audioBase64 = await blobToBase64(blob);
      const resp = await fetch('/api/transcribe-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType,
          todayDate: toLocalDateStr(new Date()),
        }),
      });
      const data = (await resp.json()) as {
        transcript?: string;
        parsed?: ParsedVoiceTx;
        error?: string;
      };
      if (!resp.ok || !data.transcript || !data.parsed) {
        throw new Error(data.error || 'Gagal membaca isi rekaman suara.');
      }
      if (unmountedRef.current) return;
      setLastTranscript(data.transcript);
      onParsed({ transcript: data.transcript, parsed: data.parsed });
      onNotify('Suara berhasil diubah menjadi data transaksi!', 'success');
    } catch (err) {
      if (!unmountedRef.current) {
        onNotify(
          err instanceof Error ? err.message : 'Gagal mentranskripsi suara.',
          'error'
        );
      }
    } finally {
      if (!unmountedRef.current) {
        setProcessing(false);
      }
    }
  };

  const startRecording = async () => {
    if (processing || recording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onNotify('Browser tidak mendukung rekam suara langsung. Gunakan tombol unggah audio.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (unmountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      chunksRef.current = [];
      const chosenMime = pickSupportedAudioMime();
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        cleanupRecording(false);
        if (!unmountedRef.current) {
          void sendAudioBlob(blob, mime);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setElapsedSec(0);
      setLastTranscript('');
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupRecording();
      onNotify('Izin mikrofon ditolak atau tidak tersedia.', 'error');
    }
  };

  const stopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      cleanupRecording();
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="rounded-xl p-3.5 bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/30 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
            Rekam Suara Transaksi
          </p>
          <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 truncate">
            Contoh: “Beli kopi susu dua puluh lima ribu hari ini”
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void sendAudioBlob(file, file.type || 'audio/mp3');
              e.target.value = '';
            }}
          />

          {!recording && !processing && (
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100/60 dark:hover:bg-slate-700 transition-colors"
              title="Unggah file rekaman audio"
              aria-label="Unggah file audio"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
          )}

          {recording ? (
            <button
              type="button"
              onClick={stopRecording}
              className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Square className="w-3 h-3 fill-current" />
              Selesai ({formatTimer(elapsedSec)})
            </button>
          ) : processing ? (
            <button
              type="button"
              disabled
              className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 opacity-80 whitespace-nowrap"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Memproses...
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Mic className="w-3.5 h-3.5" />
              Rekam
            </button>
          )}
        </div>
      </div>

      {lastTranscript && (
        <p className="text-[11px] text-slate-700 dark:text-slate-200 bg-white/80 dark:bg-slate-900/60 rounded-lg px-3 py-1.5 border border-indigo-100 dark:border-indigo-500/20">
          Transkrip: <span className="font-medium">“{lastTranscript}”</span>
        </p>
      )}
    </div>
  );
}
