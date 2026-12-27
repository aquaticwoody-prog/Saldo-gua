import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  Loader2,
  RefreshCw,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatCompact, formatRupiah } from '../utils/finance';
import {
  PERSONA_ORDER,
  ROAST_PERSONAS,
  RoastMood,
  RoastPersonaId,
  RoastSettings,
} from '../utils/scoldSound';
import { ScoldMascot } from './ScoldMascot';

export interface RoastWidgetSharedProps {
  settings: RoastSettings;
  onUpdateSettings: (patch: Partial<RoastSettings>) => void;
  mood: RoastMood;
  currentLine: string;
  todayExpense: number;
  budgetPct: number;
  isGeneratingText: boolean;
  isGeneratingAudio: boolean;
  isSpeaking: boolean;
  shaking: boolean;
  onSpeakCurrent: () => void;
  onStopAudio: () => void;
  onGenerateFreshRoast: (playAfter: boolean) => void;
}

export function DashboardRoastWidget({
  settings,
  onUpdateSettings,
  mood,
  currentLine,
  todayExpense,
  budgetPct,
  isGeneratingText,
  isGeneratingAudio,
  isSpeaking,
  shaking,
  onSpeakCurrent,
  onStopAudio,
  onGenerateFreshRoast,
}: RoastWidgetSharedProps) {
  const personaMeta = ROAST_PERSONAS[settings.persona];
  const busy = isGeneratingText || isGeneratingAudio;

  return (
    <section
      aria-label="Widget Pengingat Jajan"
      className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
    >
      <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center gap-5">
        {/* Left: Phone Home-Screen Widget Preview */}
        <div
          className={`rounded-3xl p-4 sm:p-5 flex items-center gap-4 border border-slate-200/70 dark:border-slate-700/60 lg:w-[430px] shrink-0 transition-colors ${personaMeta.softBgClass}`}
        >
          <ScoldMascot
            persona={settings.persona}
            mood={mood}
            speaking={isSpeaking}
            shaking={shaking}
            size={74}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                {personaMeta.label}
              </p>
              <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                {formatCompact(todayExpense)} hr ini
              </span>
            </div>

            <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed line-clamp-3">
              “{currentLine}”
            </p>

            {/* Live mini waveform while speaking */}
            <div className="flex items-center justify-between gap-2 mt-3">
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Budget {budgetPct}% terpakai
              </span>
              {isSpeaking && (
                <div className="flex items-center gap-0.5 h-3.5" aria-label="Sedang berbicara">
                  {[0, 120, 240, 90, 180].map((delay, i) => (
                    <span
                      key={i}
                      className="wave-bar w-1 h-full rounded-full"
                      style={{
                        backgroundColor: personaMeta.accentHex,
                        animationDelay: `${delay}ms`,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Persona Selector & Audio Controls */}
        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                Widget Pengingat Jajan Berbunyi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pilih karakter lucu yang siap mengingatkan kalau kamu mulai kalap jajan.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ autoRoastOnExpense: !settings.autoRoastOnExpense })
                }
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
                  settings.autoRoastOnExpense
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-500/15 dark:border-indigo-500/30 dark:text-indigo-300'
                    : 'bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
                }`}
                title="Otomatis bereaksi saat kamu mencatat pengeluaran baru"
              >
                {settings.autoRoastOnExpense ? (
                  <Bell className="w-3.5 h-3.5" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
                )}
                Auto-Ingatkan
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ soundFx: !settings.soundFx })}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400 transition-colors"
                title={settings.soundFx ? 'Matikan efek suara pop' : 'Nyalakan efek suara pop'}
                aria-label="Toggle efek suara"
              >
                {settings.soundFx ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
            </div>
          </div>

          {/* Persona Segmented Picker */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PERSONA_ORDER.map((pid: RoastPersonaId) => {
              const meta = ROAST_PERSONAS[pid];
              const active = settings.persona === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onUpdateSettings({ persona: pid })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap border ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {meta.shortName}
                </button>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {isSpeaking ? (
              <button
                type="button"
                onClick={onStopAudio}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop Suara
              </button>
            ) : (
              <button
                type="button"
                onClick={onSpeakCurrent}
                disabled={busy}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {isGeneratingAudio ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                {isGeneratingAudio ? 'Memuat Suara...' : 'Putar Omelan'}
              </button>
            )}

            <button
              type="button"
              onClick={() => onGenerateFreshRoast(true)}
              disabled={busy}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {isGeneratingText ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {isGeneratingText ? 'Nulis Omelan...' : 'Omelan Baru'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

interface FloatingRoastWidgetProps extends RoastWidgetSharedProps {
  open: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  unreadAlert: boolean;
}

export function FloatingRoastWidget({
  open,
  onToggleOpen,
  onClose,
  unreadAlert,
  settings,
  mood,
  currentLine,
  todayExpense,
  budgetPct,
  isGeneratingText,
  isGeneratingAudio,
  isSpeaking,
  shaking,
  onSpeakCurrent,
  onStopAudio,
  onGenerateFreshRoast,
}: FloatingRoastWidgetProps) {
  const [mounted, setMounted] = useState(false);
  const personaMeta = ROAST_PERSONAS[settings.persona];
  const busy = isGeneratingText || isGeneratingAudio;

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed bottom-16 lg:bottom-6 right-4 lg:right-6 z-40 flex flex-col items-end gap-2.5 pointer-events-none">
      {/* Compact Phone-Style Popup Speech Bubble */}
      {open && (
        <div
          role="dialog"
          aria-label="Notifikasi Widget Pengingat Jajan"
          className="modal-card-in pointer-events-auto w-[300px] sm:w-[320px] rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        >
          <div className={`px-4 py-3 flex items-center justify-between gap-2 ${personaMeta.softBgClass}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <ScoldMascot
                persona={settings.persona}
                mood={mood}
                speaking={isSpeaking}
                shaking={shaking}
                size={42}
              />
              <div className="min-w-0">
                <p className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">
                  {personaMeta.label}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Hari ini {formatRupiah(todayExpense)} · {budgetPct}% budget
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0"
              aria-label="Tutup widget"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 space-y-3.5">
            <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed">
              “{currentLine}”
            </p>

            <div className="flex items-center gap-2">
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={onStopAudio}
                  className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Square className="w-3 h-3 fill-current" />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSpeakCurrent}
                  disabled={busy}
                  className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  {isGeneratingAudio ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  {isGeneratingAudio ? 'Suara...' : 'Dengar'}
                </button>
              )}

              <button
                type="button"
                onClick={() => onGenerateFreshRoast(true)}
                disabled={busy}
                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
                title="Buat omelan baru"
              >
                {isGeneratingText ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                Baru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Mascot Trigger Button */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="Buka widget pengingat jajan"
        className={`pointer-events-auto relative rounded-2xl p-1 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-lg hover:scale-105 active:scale-95 transition-transform ${
          unreadAlert ? 'ring-2 ring-rose-500/60' : ''
        }`}
      >
        <ScoldMascot
          persona={settings.persona}
          mood={mood}
          speaking={isSpeaking}
          shaking={shaking}
          size={44}
        />
      </button>
    </div>
  );
}
