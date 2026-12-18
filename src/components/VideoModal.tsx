import { useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { VideoExportOpts } from '../engine/studioEngine';

interface VideoProgressState {
  recording: boolean;
  pct: number;
  elapsed: number;
  dur: number;
  stage: string;
  url?: string;
  sizeMb?: string;
  error?: string;
}

interface VideoModalProps {
  open: boolean;
  progress: VideoProgressState;
  onClose: () => void;
  onStart: (opts: VideoExportOpts, previewEl: HTMLElement | null) => void;
  onStop: () => void;
}

export function VideoModal({ open, progress, onClose, onStart, onStop }: VideoModalProps) {
  const [fmt, setFmt] = useState<VideoExportOpts['fmt']>('16:9');
  const [res, setRes] = useState<VideoExportOpts['res']>('1080');
  const [cam, setCam] = useState<VideoExportOpts['cam']>('orbit');
  const [dur, setDur] = useState(30);
  const [drive, setDrive] = useState(true);
  const [sound, setSound] = useState(true);
  const previewRef = useRef<HTMLDivElement>(null);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33272A]/60"
      onClick={(e) => {
        if (e.target === e.currentTarget && !progress.recording) onClose();
      }}
    >
      <div className="relative bg-[#FFFDF7] border-[4px] border-[#33272A] rounded-[24px] shadow-[0_10px_0_rgba(51,39,42,0.9)] w-full max-w-3xl max-h-[92vh] overflow-y-auto p-5 md:p-6">
        <button
          type="button"
          disabled={progress.recording}
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F0453A] text-white border-[2.5px] border-[#33272A] flex items-center justify-center shadow-[0_3px_0_rgba(51,39,42,0.85)] disabled:opacity-40"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="text-2xl font-extrabold text-[#33272A] pr-10">
          Exportar Vídeo do Episódio
        </h3>
        <p className="text-sm font-bold text-[#7B6961] mb-4">
          Grava abertura, montagem peça por peça, buzina com faróis e test drive no cenário escolhido!
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-3">
            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1">Formato</div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['16:9', '16:9 YouTube'],
                    ['9:16', '9:16 Shorts'],
                    ['1:1', '1:1 Social'],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setFmt(v)}
                    className={`disp text-xs font-extrabold px-3 py-1 rounded-full border-2 border-[#33272A] ${
                      fmt === v ? 'bg-[#9B5DE5] text-white' : 'bg-white'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1">Qualidade</div>
              <div className="flex gap-1.5">
                {(
                  [
                    ['1080', 'HD (Rápido)'],
                    ['2160', 'Alta Definição'],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setRes(v)}
                    className={`disp text-xs font-extrabold px-3 py-1 rounded-full border-2 border-[#33272A] ${
                      res === v ? 'bg-[#9B5DE5] text-white' : 'bg-white'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1">
                Duração: <span className="tabular-nums">{dur}s</span>
              </div>
              <input
                type="range"
                min={15}
                max={90}
                step={15}
                value={dur}
                onChange={(e) => setDur(+e.target.value)}
                className="clay-range w-full"
              />
            </div>

            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1">Câmera</div>
              <div className="flex gap-1.5">
                {(
                  [
                    ['orbit', 'Órbita'],
                    ['fixed', 'Plano fixo'],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCam(v)}
                    className={`disp text-xs font-extrabold px-3 py-1 rounded-full border-2 border-[#33272A] ${
                      cam === v ? 'bg-[#9B5DE5] text-white' : 'bg-white'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDrive((v) => !v)}
                className={`disp text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 border-[#33272A] ${
                  drive ? 'bg-[#8FE03A] text-[#33272A]' : 'bg-[#E8DDCA] text-[#5A4A4E]'
                }`}
              >
                {drive ? '✓ Incluir Test Drive' : 'Sem Test Drive'}
              </button>
              <button
                type="button"
                onClick={() => setSound((v) => !v)}
                className={`disp text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 border-[#33272A] ${
                  sound ? 'bg-[#8FE03A] text-[#33272A]' : 'bg-[#E8DDCA] text-[#5A4A4E]'
                }`}
              >
                {sound ? '✓ Com Som' : 'Sem Som'}
              </button>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={progress.recording}
                onClick={() => onStart({ fmt, res, cam, dur, drive, sound }, previewRef.current)}
                className="clay-btn bg-[#F0453A] text-white"
              >
                Gravar
              </button>
              <button
                type="button"
                disabled={!progress.recording}
                onClick={onStop}
                className="clay-btn"
              >
                Parar
              </button>
            </div>

            {progress.error && (
              <p className="text-xs font-extrabold text-[#F0453A]">{progress.error}</p>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="relative border-[3px] border-[#33272A] rounded-2xl bg-[#33272A] min-h-[210px] h-[210px] flex items-center justify-center overflow-hidden p-2 text-center">
              <div
                ref={previewRef}
                className={
                  progress.recording
                    ? 'absolute inset-0 flex items-center justify-center p-2'
                    : 'hidden'
                }
              />
              {!progress.recording && progress.url && (
                <video
                  src={progress.url}
                  controls
                  loop
                  className="w-full h-full object-contain rounded-lg"
                />
              )}
              {!progress.recording && !progress.url && (
                <span className="text-xs font-bold text-[#C9B8AE]">
                  A prévia da gravação aparece aqui. Clique em Gravar para iniciar!
                </span>
              )}
            </div>

            <div className="h-4 border-2 border-[#33272A] rounded-full bg-white overflow-hidden">
              <div
                style={{ width: `${progress.pct}%` }}
                className="h-full bg-gradient-to-r from-[#1FC8C8] via-[#8FE03A] to-[#FFC93C] transition-all"
              />
            </div>

            <div className="flex justify-between text-xs font-extrabold text-[#5A4A4E] tabular-nums">
              <span>
                {progress.elapsed}s / {progress.dur}s
              </span>
              <span>{progress.stage}</span>
            </div>

            {progress.url && (
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={progress.url}
                  download={`radical-car-${fmt.replace(':', 'x')}.webm`}
                  className="clay-btn bg-[#8FE03A] text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  Baixar Vídeo
                </a>
                {progress.sizeMb && (
                  <span className="text-xs font-extrabold text-[#5A4A4E] tabular-nums">
                    {progress.sizeMb}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
