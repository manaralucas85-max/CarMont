import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import {
  ACC_CAT,
  BODY_CAT,
  BUMPER_CAT,
  CarConfig,
  CHASSIS_CAT,
  DECAL_CAT,
  DRIVERS,
  PAINT_MODES,
  SCENARIOS,
  STEP_META,
  TabId,
  WHEEL_CAT,
} from '../types/car';

interface TutorialSidebarProps {
  cfg: CarConfig;
  step: number;
  buildActive: boolean;
  buildStep: number;
  onJumpStep: (k: number) => void;
  onReplayStep: () => void;
  onAutoPlay: () => void;
  onSwapTab: (tab: TabId) => void;
}

export function TutorialSidebar({
  cfg,
  step,
  buildActive,
  buildStep,
  onJumpStep,
  onReplayStep,
  onAutoPlay,
  onSwapTab,
}: TutorialSidebarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const lab = <T extends { id: string; label: string }>(cat: T[], id: string) =>
    cat.find((x) => x.id === id)?.label || id;

  const partGroups = [
    ['1 · Chassi', [lab(CHASSIS_CAT, cfg.chassis), 'Suspensão', 'Eixos']],
    ['2 · Carroceria', [lab(BODY_CAT, cfg.body), 'Vidro translúcido', 'Portas', lab(DRIVERS, cfg.driver)]],
    ['3 · Rodas', [lab(WHEEL_CAT, cfg.wheels.style) + ' ×4', `${Math.round(cfg.wheels.size * 100)}%`]],
    ['4 · Proteções', BUMPER_CAT.filter((b) => cfg.bumpers[b.id]).map((b) => b.label)],
    ['5 · Acessórios', cfg.acc.map((a) => lab(ACC_CAT, a))],
    ['6 · Pintura', [lab(PAINT_MODES, cfg.paint.mode)]],
    ['7 · Adesivos', cfg.decals.map((d) => lab(DECAL_CAT, d))],
    ['8 · Revelação', [lab(SCENARIOS, cfg.scenario), cfg.final.lights ? 'Faróis acesos' : '', 'Buzina BI-BII', cfg.final.name].filter(Boolean)],
  ] as [string, string[]][];

  const totalParts = partGroups.reduce((acc, [, arr]) => acc + arr.length, 0);

  return (
    <aside
      id="tutorial"
      className="clay-card flex flex-col lg:sticky lg:top-20 lg:max-h-[calc(100vh-100px)] overflow-hidden"
    >
      <div className="p-4 border-b-[3px] border-[#33272A] bg-[#FBF1DE]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-[#33272A]">Como Montar</h2>
          <span className="disp text-xs font-extrabold tabular-nums text-[#5A4A4E]">
            {step}/8 etapas
          </span>
        </div>
        <div className="flex gap-1 mt-2.5">
          {STEP_META.map((s) => (
            <span
              key={s.n}
              style={s.n <= step ? { backgroundColor: s.color } : undefined}
              className={`h-2.5 flex-1 rounded-md border-2 border-[#33272A] ${
                s.n <= step ? '' : 'bg-white'
              }`}
            />
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <button
            type="button"
            onClick={onAutoPlay}
            className="clay-btn bg-[#FFC93C] text-xs flex-1 py-1.5"
          >
            Montar Auto
          </button>
          <button
            type="button"
            onClick={() => onJumpStep(0)}
            className="clay-btn text-xs flex-1 py-1.5"
          >
            Manual
          </button>
        </div>
      </div>

      <div className="flex gap-1.5 p-2.5 border-b-[3px] border-[#33272A] bg-white">
        <button
          type="button"
          disabled={step === 0 || buildActive}
          onClick={() => onJumpStep(step - 1)}
          className="clay-btn text-xs flex-1 px-2 py-1.5"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Voltar
        </button>
        <button
          type="button"
          disabled={step === 8 || buildActive}
          onClick={() => onJumpStep(step + 1)}
          className="clay-btn bg-[#8FE03A] text-xs flex-1 px-2 py-1.5"
        >
          Avançar
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={buildActive}
          onClick={onReplayStep}
          aria-label="Repetir etapa"
          className="clay-btn text-xs px-2.5 py-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {STEP_META.map((s) => {
          const done = s.n <= step && !buildActive;
          const act = buildActive ? s.n === buildStep : s.n === step && step > 0;
          return (
            <div
              key={s.n}
              onClick={() => {
                if (!buildActive) onJumpStep(s.n);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !buildActive) {
                  e.preventDefault();
                  onJumpStep(s.n);
                }
              }}
              className={`relative border-[2.5px] border-[#33272A] rounded-2xl p-2.5 flex items-start gap-2.5 cursor-pointer transition-transform hover:translate-x-0.5 ${
                act
                  ? 'bg-[#FFF4D6] ring-2 ring-[#FF8A3D]'
                  : done
                    ? 'bg-[#F2FBEF]'
                    : 'bg-white'
              }`}
            >
              <div
                style={{ backgroundColor: s.color }}
                className="w-9 h-9 rounded-xl border-2 border-[#33272A] text-white disp font-extrabold text-lg flex items-center justify-center shrink-0"
              >
                {s.n}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="disp font-extrabold text-sm text-[#33272A]">
                    {s.title}
                  </span>
                  <span className="text-[10px] font-extrabold text-[#5A4A4E]">
                    {done ? '✓' : act ? 'Agora' : ''}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-[#7B6961] leading-snug mt-0.5">
                  {s.desc}
                </p>
                <div className="flex items-center justify-between gap-2 mt-1.5">
                  <span className="text-[10px] font-bold text-[#8A7468] truncate">
                    {s.adds.join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSwapTab(s.tab);
                    }}
                    className="text-[10px] font-extrabold text-[#2E7BFF] underline shrink-0"
                  >
                    editar
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Parts Summary Drawer */}
      <div className="border-t-[3px] border-[#33272A] bg-[#FBF1DE]">
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="w-full px-4 py-2.5 flex items-center justify-between disp font-extrabold text-xs text-[#33272A]"
        >
          <span>Peças usadas ({totalParts})</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${drawerOpen ? 'rotate-180' : ''}`} />
        </button>
        {drawerOpen && (
          <div className="px-4 pb-3 max-h-44 overflow-y-auto space-y-2 text-xs">
            {partGroups.map(([label, items]) => (
              <div key={label}>
                <div className="font-extrabold text-[#5A4A4E]">{label}</div>
                <div className="text-[#8A7468] font-bold">{items.join(' · ') || '—'}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
