import { RefObject } from 'react';
import {
  Camera,
  Flag,
  Lightbulb,
  Pencil,
  RotateCw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { DRIVERS, SCENARIOS, ScenarioId, STEP_META } from '../types/car';

export interface DriveHudState {
  driving: boolean;
  isRace: boolean;
  countdown: number | null;
  lap: number;
  totalLaps: number;
  turbo: boolean;
  status: string;
  winner: 'player' | 'rival' | null;
}

interface StudioViewportProps {
  mountRef: RefObject<HTMLDivElement | null>;
  carName: string;
  carNumber: string;
  step: number;
  buildActive: boolean;
  buildStep: number;
  lightsOn: boolean;
  autoRotate: boolean;
  spinWheels: boolean;
  bounceOn: boolean;
  soundOn: boolean;
  scenario: ScenarioId;
  driverId: string;
  driveHud: DriveHudState;
  showReady: boolean;
  contextLost: boolean;
  onCamera: (p: 'hero' | 'front' | 'side' | 'rear' | 'top') => void;
  onZoom: (factor: number) => void;
  onToggleRotate: () => void;
  onToggleLights: () => void;
  onToggleSpin: () => void;
  onToggleBounce: () => void;
  onToggleSound: () => void;
  onHonk: () => void;
  onScenario: (id: ScenarioId) => void;
  onSkipBuild: () => void;
  onEditName: () => void;
  onStartDrive: (forceRace?: boolean) => void;
  onOpenVideo: () => void;
  onOpenSeo: () => void;
  onCloseReady: () => void;
}

export function StudioViewport({
  mountRef,
  carName,
  carNumber,
  step,
  buildActive,
  buildStep,
  lightsOn,
  autoRotate,
  spinWheels,
  bounceOn,
  soundOn,
  scenario,
  driverId,
  driveHud,
  showReady,
  contextLost,
  onCamera,
  onZoom,
  onToggleRotate,
  onToggleLights,
  onToggleSpin,
  onToggleBounce,
  onToggleSound,
  onHonk,
  onScenario,
  onSkipBuild,
  onEditName,
  onStartDrive,
  onOpenVideo,
  onOpenSeo,
  onCloseReady,
}: StudioViewportProps) {
  const driverMeta = DRIVERS.find((d) => d.id === driverId) || DRIVERS[0];

  return (
    <div className="space-y-3">
      {/* Main 3D Viewport (no backdrop-blur overlays over WebGL!) */}
      <div className="relative h-[54vh] min-h-[380px] max-h-[600px] border-[4px] border-[#33272A] rounded-[24px] overflow-hidden bg-[#BEEBFF] shadow-[0_8px_0_rgba(51,39,42,0.88)]">
        {/* Isolated Canvas Mount */}
        <div ref={mountRef} className="w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#FFF6E9] p-6 text-center">
            <div className="clay-card p-6 max-w-sm">
              <h3 className="text-xl font-extrabold mb-2">Contexto 3D pausado</h3>
              <p className="text-sm font-bold text-[#5A4A4E]">
                O WebGL foi interrompido pelo navegador. Recarregue a página para continuar montando.
              </p>
            </div>
          </div>
        )}

        {/* Top-left compact badge */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 pointer-events-none flex-wrap max-w-[62%]">
          <span className="disp font-extrabold text-xs md:text-sm bg-[#FFFDF7] text-[#33272A] border-[2.5px] border-[#33272A] rounded-xl px-3 py-1 shadow-[0_3px_0_rgba(51,39,42,0.85)] truncate">
            {carName}
          </span>
          <span className="disp font-extrabold text-xs bg-[#FFC93C] text-[#33272A] border-[2.5px] border-[#33272A] rounded-xl px-2.5 py-1 shadow-[0_3px_0_rgba(51,39,42,0.85)] tabular-nums">
            Etapa {step}/8
          </span>
          <span className="disp font-bold text-xs bg-[#FFFDF7] text-[#33272A] border-[2.5px] border-[#33272A] rounded-xl px-2.5 py-1 shadow-[0_3px_0_rgba(51,39,42,0.85)] hidden sm:inline-flex items-center gap-1">
            <span>{driverMeta.emoji}</span>
            <span>{driverMeta.label}</span>
          </span>
        </div>

        {/* Top-right camera controls */}
        <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-1.5">
          <div className="flex gap-1">
            {(
              [
                ['hero', '3/4'],
                ['front', 'Frente'],
                ['side', 'Lado'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => onCamera(k)}
                className="disp text-[11px] font-extrabold px-2.5 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFFDF7] text-[#33272A] hover:bg-[#FFC93C] shadow-[0_2px_0_rgba(51,39,42,0.85)] transition-colors whitespace-nowrap"
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onCamera('rear')}
              className="disp text-[11px] font-extrabold px-2 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFFDF7] text-[#33272A] hover:bg-[#FFC93C] shadow-[0_2px_0_rgba(51,39,42,0.85)]"
            >
              Trás
            </button>
            <button
              type="button"
              onClick={() => onCamera('top')}
              className="disp text-[11px] font-extrabold px-2 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFFDF7] text-[#33272A] hover:bg-[#FFC93C] shadow-[0_2px_0_rgba(51,39,42,0.85)]"
            >
              Topo
            </button>
            <button
              type="button"
              onClick={() => onZoom(0.84)}
              title="Aproximar"
              className="disp text-[11px] font-extrabold px-2 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFFDF7] hover:bg-[#FFC93C] shadow-[0_2px_0_rgba(51,39,42,0.85)]"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => onZoom(1.2)}
              title="Afastar"
              className="disp text-[11px] font-extrabold px-2 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFFDF7] hover:bg-[#FFC93C] shadow-[0_2px_0_rgba(51,39,42,0.85)]"
            >
              −
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            title={soundOn ? 'Desligar som' : 'Ligar som'}
            className={`disp text-[11px] font-extrabold px-2.5 py-1 rounded-lg border-2 border-[#33272A] shadow-[0_2px_0_rgba(51,39,42,0.85)] inline-flex items-center gap-1 ${
              soundOn ? 'bg-[#8FE03A] text-[#33272A]' : 'bg-[#E8DDCA] text-[#5A4A4E]'
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundOn ? 'Som' : 'Mudo'}</span>
          </button>
        </div>

        {/* Race / Test Drive HUD */}
        {driveHud.driving && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none">
            {driveHud.countdown !== null && driveHud.countdown > 0 ? (
              <div className="disp font-extrabold text-5xl px-8 py-3 rounded-3xl bg-[#FFC93C] border-[4px] border-[#33272A] shadow-[0_7px_0_rgba(51,39,42,0.9)] text-[#33272A] tabular-nums">
                {driveHud.countdown}
              </div>
            ) : (
              <div
                className={`disp font-extrabold text-xs md:text-sm px-4 py-1.5 rounded-full border-[2.5px] border-[#33272A] shadow-[0_4px_0_rgba(51,39,42,0.85)] inline-flex items-center gap-2 ${
                  driveHud.turbo
                    ? 'bg-[#FF8A3D] text-white'
                    : driveHud.isRace
                      ? 'bg-[#F0453A] text-white'
                      : 'bg-[#12B5B0] text-white'
                }`}
              >
                {driveHud.turbo ? <Zap className="w-4 h-4 fill-white" /> : <Flag className="w-4 h-4" />}
                <span>{driveHud.status}</span>
                <span className="tabular-nums opacity-90">
                  Volta {driveHud.lap}/{driveHud.totalLaps}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Reveal Ready Overlay */}
        {showReady && !driveHud.driving && !buildActive && (
          <div className="absolute inset-0 z-20 flex items-start justify-center pt-10 pointer-events-none px-4">
            <div className="pointer-events-auto relative bg-[#FFC93C] border-[4px] border-[#33272A] rounded-3xl px-6 py-5 text-center shadow-[0_8px_0_rgba(51,39,42,0.9)] max-w-md w-full">
              <button
                type="button"
                onClick={onCloseReady}
                aria-label="Fechar"
                className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#F0453A] text-white border-[2.5px] border-[#33272A] font-extrabold shadow-[0_2px_0_rgba(51,39,42,0.9)]"
              >
                ×
              </button>
              <h3 className="text-xl md:text-2xl font-extrabold text-[#33272A] leading-tight">
                Seu carrinho está pronto!
              </h3>
              <p className="text-sm font-extrabold text-[#5A4A4E] mt-1 mb-3">
                {driverMeta.emoji} {carName} nº {carNumber}
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                <button
                  type="button"
                  onClick={onHonk}
                  className="clay-btn bg-[#FFFDF7] text-xs px-3 py-1.5"
                >
                  Buzinar BI-BII!
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseReady();
                    onStartDrive(true);
                  }}
                  className="clay-btn bg-[#F0453A] text-white text-xs px-3 py-1.5"
                >
                  Corrida Final
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseReady();
                    onOpenSeo();
                  }}
                  className="clay-btn bg-[#2E7BFF] text-white text-xs px-3 py-1.5"
                >
                  SEO Kids
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseReady();
                    onOpenVideo();
                  }}
                  className="clay-btn bg-[#12B5B0] text-white text-xs px-3 py-1.5"
                >
                  Exportar Vídeo
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Build Progress HUD */}
        {buildActive && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 bg-[#33272A] text-[#FFF6E9] border-2 border-[#33272A] rounded-2xl px-4 py-2 shadow-[0_4px_0_rgba(0,0,0,0.25)] max-w-[92%]">
            <span className="disp text-xs font-extrabold whitespace-nowrap">
              Etapa {buildStep}: {STEP_META[buildStep - 1]?.title}
            </span>
            <div className="flex gap-1">
              {STEP_META.map((s) => (
                <span
                  key={s.n}
                  className={`w-3.5 h-2 rounded-sm ${s.n <= buildStep ? 'bg-[#FFC93C]' : 'bg-[#6B5A5E]'}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={onSkipBuild}
              className="disp text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg bg-[#FFC93C] text-[#33272A] whitespace-nowrap"
            >
              Pular
            </button>
          </div>
        )}

        {/* Bottom-left Nameplate */}
        {!buildActive && (
          <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 bg-[#FFFDF7] border-[2.5px] border-[#33272A] rounded-2xl px-3 py-1.5 shadow-[0_4px_0_rgba(51,39,42,0.85)] max-w-[54%]">
            <span className="w-7 h-7 rounded-full bg-[#F0453A] text-white border-2 border-[#33272A] flex items-center justify-center disp font-extrabold text-xs shrink-0 tabular-nums">
              {carNumber}
            </span>
            <span className="disp font-extrabold text-sm text-[#33272A] truncate">
              {carName}
            </span>
            <button
              type="button"
              onClick={onEditName}
              aria-label="Editar nome e número"
              className="w-7 h-7 rounded-lg bg-[#FFC93C] border-2 border-[#33272A] flex items-center justify-center shrink-0 hover:bg-[#FFE066]"
            >
              <Pencil className="w-3.5 h-3.5 text-[#33272A]" />
            </button>
          </div>
        )}

        {/* Bottom-right quick showcase controls */}
        {!buildActive && (
          <div className="absolute bottom-3 right-3 z-10 hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={onHonk}
              className="disp font-extrabold text-xs px-3 py-1.5 rounded-xl border-2 border-[#33272A] bg-[#FFC93C] text-[#33272A] shadow-[0_3px_0_rgba(51,39,42,0.85)] hover:bg-[#FFE066]"
            >
              BI-BII!
            </button>
            <button
              type="button"
              onClick={onToggleLights}
              className={`disp font-extrabold text-xs px-2.5 py-1.5 rounded-xl border-2 border-[#33272A] shadow-[0_3px_0_rgba(51,39,42,0.85)] inline-flex items-center gap-1 ${
                lightsOn ? 'bg-[#8FE03A] text-[#33272A]' : 'bg-[#FFFDF7] text-[#33272A]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Faróis</span>
            </button>
            <button
              type="button"
              onClick={onToggleSpin}
              className={`disp font-extrabold text-xs px-2.5 py-1.5 rounded-xl border-2 border-[#33272A] shadow-[0_3px_0_rgba(51,39,42,0.85)] ${
                spinWheels ? 'bg-[#8FE03A] text-[#33272A]' : 'bg-[#FFFDF7] text-[#33272A]'
              }`}
            >
              Rodas
            </button>
            <button
              type="button"
              onClick={onToggleBounce}
              className={`disp font-extrabold text-xs px-2.5 py-1.5 rounded-xl border-2 border-[#33272A] shadow-[0_3px_0_rgba(51,39,42,0.85)] ${
                bounceOn ? 'bg-[#8FE03A] text-[#33272A]' : 'bg-[#FFFDF7] text-[#33272A]'
              }`}
            >
              Molas
            </button>
            <button
              type="button"
              onClick={onToggleRotate}
              className={`disp font-extrabold text-xs px-2.5 py-1.5 rounded-xl border-2 border-[#33272A] shadow-[0_3px_0_rgba(51,39,42,0.85)] inline-flex items-center gap-1 ${
                autoRotate ? 'bg-[#1FC8C8] text-white' : 'bg-[#FFFDF7] text-[#33272A]'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>360</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick Scenario Switcher Strip directly below the viewport (1 click = new episode!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF7] border-[3px] border-[#33272A] rounded-2xl px-3.5 py-2 shadow-[0_4px_0_rgba(51,39,42,0.82)]">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#5A4A4E]">
          <Camera className="w-4 h-4 text-[#12B5B0]" />
          <span>Cenário do episódio:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {SCENARIOS.map((sc) => {
            const active = scenario === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onScenario(sc.id)}
                className={`disp font-extrabold text-xs px-3 py-1.5 rounded-xl border-2 border-[#33272A] transition-colors inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#12B5B0] text-white shadow-[0_2px_0_rgba(51,39,42,0.85)]'
                    : 'bg-[#FFF6E9] text-[#33272A] hover:bg-[#FFC93C]'
                }`}
              >
                <span>{sc.emoji}</span>
                <span>{sc.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
