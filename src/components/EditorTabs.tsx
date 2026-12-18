import { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import {
  ACC_CAT,
  AccessoryId,
  BODY_CAT,
  BUMPER_CAT,
  BumperKey,
  CarConfig,
  CHASSIS_CAT,
  COLORS12,
  DECAL_CAT,
  DecalId,
  DRIVERS,
  FrontBumperStyle,
  PAINT_MODES,
  RaceMode,
  SCENARIOS,
  TABS,
  TabId,
  WHEEL_CAT,
} from '../types/car';
import { ThumbLab } from '../engine/studioEngine';

interface EditorTabsProps {
  cfg: CarConfig;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onChange: (updater: (prev: CarConfig) => CarConfig, hintKey?: string, stepMin?: number, paintOnly?: boolean, finalOnly?: boolean) => void;
  onPresent: () => void;
}

function PartCard({
  thumbKey,
  label,
  selected,
  emoji,
  onClick,
  toggleBadge,
}: {
  thumbKey: string;
  label: string;
  selected: boolean;
  emoji: string;
  onClick: () => void;
  toggleBadge?: boolean;
}) {
  const [url, setUrl] = useState<string>(() => ThumbLab.cache.get(thumbKey) || '');

  useEffect(() => {
    if (ThumbLab.cache.has(thumbKey)) {
      setUrl(ThumbLab.cache.get(thumbKey)!);
      return;
    }
    let alive = true;
    ThumbLab.request(thumbKey, (u) => {
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [thumbKey]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative border-[2.5px] border-[#33272A] rounded-2xl p-2 text-center transition-transform hover:-translate-y-0.5 ${
        selected
          ? 'bg-[#E9FAF9] ring-[3px] ring-[#12B5B0] shadow-[0_4px_0_rgba(51,39,42,0.8)]'
          : 'bg-white shadow-[0_3px_0_rgba(51,39,42,0.75)]'
      }`}
    >
      {selected && (
        <span
          className={`absolute -top-2 right-1.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full border-2 border-[#33272A] ${
            toggleBadge ? 'bg-[#1FC8C8] text-white' : 'bg-[#8FE03A] text-[#33272A]'
          }`}
        >
          {toggleBadge ? 'ON' : 'ATIVO'}
        </span>
      )}
      <div className="h-[68px] rounded-xl bg-[#FFF6E9] flex items-center justify-center overflow-hidden mb-1.5">
        {url ? (
          <img src={url} alt={label} className="w-full h-full object-contain" />
        ) : (
          <span className="text-2xl">{emoji}</span>
        )}
      </div>
      <div className="disp font-extrabold text-xs text-[#33272A] leading-tight line-clamp-2">
        {label}
      </div>
    </button>
  );
}

function ColorSwatches({
  selectedHex,
  onPick,
  mini = false,
}: {
  selectedHex: string;
  onPick: (hex: string) => void;
  mini?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLORS12.map((c) => {
        const sel = selectedHex.toLowerCase() === c.hex.toLowerCase();
        return (
          <button
            key={c.id}
            type="button"
            title={c.label}
            aria-label={c.label}
            onClick={() => onPick(c.hex)}
            style={{ backgroundColor: c.hex }}
            className={`${mini ? 'w-8 h-8 rounded-xl' : 'w-11 h-11 rounded-2xl'} border-[3px] border-[#33272A] shadow-[0_3px_0_rgba(51,39,42,0.8)] transition-transform hover:-translate-y-0.5 flex items-center justify-center font-black text-white text-sm ${
              sel ? 'ring-[3px] ring-[#33272A] ring-offset-2' : ''
            }`}
          >
            {sel ? (
              <span className={c.hex === '#FFF8F0' || c.hex === '#FFE03A' ? 'text-[#33272A]' : 'text-white'}>
                ✓
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function EditorTabs({
  cfg,
  activeTab,
  onSelectTab,
  onChange,
  onPresent,
}: EditorTabsProps) {
  const toggleAcc = (id: AccessoryId) => {
    onChange(
      (prev) => {
        const has = prev.acc.includes(id);
        return { ...prev, acc: has ? prev.acc.filter((a) => a !== id) : [...prev.acc, id] };
      },
      'acc_' + id,
      5
    );
  };

  const toggleDecal = (id: DecalId) => {
    onChange(
      (prev) => {
        const has = prev.decals.includes(id);
        return { ...prev, decals: has ? prev.decals.filter((d) => d !== id) : [...prev.decals, id] };
      },
      'decal_' + id,
      7
    );
  };

  const paintModeMeta = PAINT_MODES.find((m) => m.id === cfg.paint.mode) || PAINT_MODES[0];

  return (
    <div className="clay-card overflow-hidden">
      {/* Tab Rail */}
      <div className="flex gap-1.5 p-2.5 overflow-x-auto border-b-[3px] border-[#33272A] bg-[#FBF1DE]">
        {TABS.map((t) => {
          const on = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTab(t.id)}
              style={on ? { backgroundColor: t.color, color: '#fff' } : undefined}
              className={`disp font-extrabold text-xs px-3 py-1.5 rounded-full border-2 border-[#33272A] whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-transform hover:-translate-y-0.5 ${
                on ? 'shadow-[0_2px_0_rgba(51,39,42,0.85)]' : 'bg-white text-[#33272A]'
              }`}
            >
              <span>{t.emoji}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Panel */}
      <div className="p-4 h-[320px] overflow-y-auto space-y-3">
        {activeTab === 'chassis' && (
          <>
            <p className="text-xs font-extrabold text-[#8A7468]">
              Etapa 1 — Escolha o esqueleto e suspensão do carrinho.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {CHASSIS_CAT.map((o) => (
                <PartCard
                  key={o.id}
                  thumbKey={'ch_' + o.id}
                  label={o.label}
                  emoji={o.emoji}
                  selected={cfg.chassis === o.id}
                  onClick={() => onChange((p) => ({ ...p, chassis: o.id }), 'frame', 1)}
                />
              ))}
            </div>
          </>
        )}

        {activeTab === 'body' && (
          <>
            <p className="text-xs font-extrabold text-[#8A7468]">
              Etapa 2 — Todas as carrocerias têm vidros translúcidos com brilho diagonal e portas desenhadas com maçaneta!
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {BODY_CAT.map((o) => (
                <PartCard
                  key={o.id}
                  thumbKey={'bd_' + o.id}
                  label={o.label}
                  emoji={o.emoji}
                  selected={cfg.body === o.id}
                  onClick={() => onChange((p) => ({ ...p, body: o.id }), 'body', 2)}
                />
              ))}
            </div>
          </>
        )}

        {activeTab === 'wheels' && (
          <>
            <p className="text-xs font-extrabold text-[#8A7468]">
              Etapa 3 — Rodas com aro, raios coloridos, freio e parafuso central girando com o movimento!
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {WHEEL_CAT.map((o) => (
                <PartCard
                  key={o.id}
                  thumbKey={'wh_' + o.id}
                  label={o.label}
                  emoji={o.emoji}
                  selected={cfg.wheels.style === o.id}
                  onClick={() =>
                    onChange((p) => ({ ...p, wheels: { ...p.wheels, style: o.id } }), 'wheel_FL', 3)
                  }
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="disp font-extrabold text-xs">Tamanho das rodas</label>
              <input
                type="range"
                min={0.78}
                max={1.3}
                step={0.04}
                value={cfg.wheels.size}
                onChange={(e) =>
                  onChange((p) => ({ ...p, wheels: { ...p.wheels, size: +e.target.value } }), undefined, 3)
                }
                className="clay-range w-48"
              />
              <span className="disp text-xs font-extrabold tabular-nums">
                {Math.round(cfg.wheels.size * 100)}%
              </span>
            </div>
            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1.5">Cor do Aro</div>
              <ColorSwatches
                mini
                selectedHex={cfg.wheels.rim}
                onPick={(hex) => onChange((p) => ({ ...p, wheels: { ...p.wheels, rim: hex } }), undefined, 3)}
              />
            </div>
            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1.5">Cor dos Raios</div>
              <ColorSwatches
                mini
                selectedHex={cfg.wheels.spoke}
                onPick={(hex) => onChange((p) => ({ ...p, wheels: { ...p.wheels, spoke: hex } }), undefined, 3)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="disp text-xs font-extrabold text-[#5A4A4E]">Cor do Pneu:</span>
              {(
                [
                  ['#2E2E36', 'Preto'],
                  ['#6B6B75', 'Cinza'],
                  ['#4A3B32', 'Chocolate'],
                ] as const
              ).map(([hex, label]) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange((p) => ({ ...p, wheels: { ...p.wheels, tire: hex } }), undefined, 3)}
                  className={`disp text-xs font-extrabold px-3 py-1 rounded-full border-2 border-[#33272A] ${
                    cfg.wheels.tire === hex ? 'bg-[#9B5DE5] text-white' : 'bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}

        {activeTab === 'bumpers' && (
          <>
            <p className="text-xs font-extrabold text-[#8A7468]">
              Etapa 4 — Toque para instalar ou remover proteções.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {BUMPER_CAT.map((o) => (
                <PartCard
                  key={o.id}
                  thumbKey={'bp_' + o.id}
                  label={o.label}
                  emoji={o.emoji}
                  selected={cfg.bumpers[o.id]}
                  toggleBadge
                  onClick={() =>
                    onChange(
                      (p) => ({
                        ...p,
                        bumpers: { ...p.bumpers, [o.id]: !p.bumpers[o.id as BumperKey] },
                      }),
                      !cfg.bumpers[o.id] ? 'bump_' + o.id : undefined,
                      4
                    )
                  }
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="disp text-xs font-extrabold text-[#5A4A4E]">Estilo dianteiro:</span>
              {(
                [
                  ['bar', 'Barra'],
                  ['blade', 'Lâmina'],
                  ['tube', 'Tubo Duplo'],
                ] as [FrontBumperStyle, string][]
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    onChange((p) => ({ ...p, bumpers: { ...p.bumpers, frontStyle: id } }), 'bump_front', 4)
                  }
                  className={`disp text-xs font-extrabold px-3 py-1 rounded-full border-2 border-[#33272A] ${
                    cfg.bumpers.frontStyle === id ? 'bg-[#9B5DE5] text-white' : 'bg-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1.5">Cor das Proteções</div>
              <ColorSwatches
                mini
                selectedHex={cfg.bumpers.color}
                onPick={(hex) => onChange((p) => ({ ...p, bumpers: { ...p.bumpers, color: hex } }), undefined, 4)}
              />
            </div>
          </>
        )}

        {activeTab === 'accessories' && (
          <>
            <p className="text-xs font-extrabold text-[#8A7468]">
              Etapa 5 — Ligue e desligue os acessórios radicais!
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ACC_CAT.map((o) => (
                <PartCard
                  key={o.id}
                  thumbKey={'ac_' + o.id}
                  label={o.label}
                  emoji={o.emoji}
                  selected={cfg.acc.includes(o.id)}
                  toggleBadge
                  onClick={() => toggleAcc(o.id)}
                />
              ))}
            </div>
          </>
        )}

        {activeTab === 'colors' && (
          <>
            <p className="text-xs font-extrabold text-[#8A7468]">
              Etapa 6 — Escolha o estilo de pintura. O gerador de SEO lê automaticamente as cores escolhidas!
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PAINT_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onChange((p) => ({ ...p, paint: { ...p.paint, mode: m.id } }), undefined, 6, true)
                  }
                  className={`disp text-xs font-extrabold px-3 py-1 rounded-full border-2 border-[#33272A] ${
                    cfg.paint.mode === m.id ? 'bg-[#9B5DE5] text-white' : 'bg-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1.5">Cor Principal</div>
              <ColorSwatches
                selectedHex={cfg.paint.a}
                onPick={(hex) =>
                  onChange((p) => ({ ...p, paint: { ...p.paint, a: hex } }), undefined, 6, true)
                }
              />
            </div>
            {paintModeMeta.b && (
              <div>
                <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1.5">
                  Cor Secundária ({paintModeMeta.label})
                </div>
                <ColorSwatches
                  selectedHex={cfg.paint.b}
                  onPick={(hex) =>
                    onChange((p) => ({ ...p, paint: { ...p.paint, b: hex } }), undefined, 6, true)
                  }
                />
              </div>
            )}
          </>
        )}

        {activeTab === 'decals' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#E9FAF9] border-2 border-[#33272A] rounded-xl px-3 py-2">
              <p className="text-xs font-extrabold text-[#33272A]">
                Adesivos de rosto travados sempre em pé!
              </p>
              <button
                type="button"
                onClick={() => onChange((p) => ({ ...p, decalFlip180: !p.decalFlip180 }), undefined, 7)}
                className={`disp text-xs font-extrabold px-3 py-1 rounded-lg border-2 border-[#33272A] inline-flex items-center gap-1 ${
                  cfg.decalFlip180 ? 'bg-[#FF8A3D] text-white' : 'bg-white text-[#33272A]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{cfg.decalFlip180 ? 'Girado 180°' : 'Girar 180°'}</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DECAL_CAT.map((o) => (
                <PartCard
                  key={o.id}
                  thumbKey={'dc_' + o.id}
                  label={o.label}
                  emoji={o.emoji}
                  selected={cfg.decals.includes(o.id)}
                  toggleBadge
                  onClick={() => toggleDecal(o.id)}
                />
              ))}
            </div>
          </>
        )}

        {activeTab === 'final' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="disp text-xs font-extrabold text-[#5A4A4E] block mb-1">
                  Nome do carrinho
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={cfg.final.name}
                  onChange={(e) =>
                    onChange(
                      (p) => ({ ...p, final: { ...p.final, name: e.target.value.toUpperCase() } }),
                      undefined,
                      8,
                      false,
                      true
                    )
                  }
                  className="w-full disp font-extrabold text-sm px-3 py-2 border-[2.5px] border-[#33272A] rounded-xl bg-white"
                />
              </div>
              <div>
                <label className="disp text-xs font-extrabold text-[#5A4A4E] block mb-1">
                  Número
                </label>
                <input
                  type="text"
                  maxLength={2}
                  value={cfg.final.number}
                  onChange={(e) =>
                    onChange(
                      (p) => ({ ...p, final: { ...p.final, number: e.target.value.toUpperCase() } }),
                      undefined,
                      8,
                      false,
                      true
                    )
                  }
                  className="w-24 disp font-extrabold text-sm px-3 py-2 border-[2.5px] border-[#33272A] rounded-xl bg-white text-center tabular-nums"
                />
              </div>
            </div>

            {/* Cute Driver Mascot Selector */}
            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1.5">
                Motorista fofo acenando dentro do carrinho:
              </div>
              <div className="flex flex-wrap gap-2">
                {DRIVERS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChange((p) => ({ ...p, driver: d.id }), 'driver', 2)}
                    className={`disp font-extrabold text-xs px-3 py-1.5 rounded-xl border-2 border-[#33272A] inline-flex items-center gap-1.5 ${
                      cfg.driver === d.id ? 'bg-[#FFC93C] text-[#33272A]' : 'bg-white'
                    }`}
                  >
                    <span>{d.emoji}</span>
                    <span>{d.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Race Mode Selector */}
            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1.5">
                Modo Test Drive / Corrida Final na Ponte:
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['auto', '🎲 Às vezes (Surpresa)'],
                    ['race', '🏁 Sempre Corrida Final'],
                    ['solo', '🚗 Só Test Drive'],
                  ] as [RaceMode, string][]
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChange((p) => ({ ...p, raceMode: id }), undefined, 8, false, true)}
                    className={`disp font-extrabold text-xs px-3 py-1.5 rounded-xl border-2 border-[#33272A] ${
                      cfg.raceMode === id ? 'bg-[#F0453A] text-white' : 'bg-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Scenario picker duplicate for convenience */}
            <div>
              <div className="disp text-xs font-extrabold text-[#5A4A4E] mb-1.5">Cenário:</div>
              <div className="flex flex-wrap gap-2">
                {SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onChange((p) => ({ ...p, scenario: sc.id }), undefined, 8, false, true)}
                    className={`disp font-extrabold text-xs px-3 py-1.5 rounded-xl border-2 border-[#33272A] ${
                      cfg.scenario === sc.id ? 'bg-[#12B5B0] text-white' : 'bg-white'
                    }`}
                  >
                    {sc.emoji} {sc.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="flex flex-wrap gap-3">
              {(
                [
                  ['lights', '💡 Faróis acesos'],
                  ['shine', '✨ Brilho'],
                  ['fx', '⭐ Estrelinhas'],
                  ['flag', '🏁 Bandeira'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() =>
                    onChange(
                      (p) => ({ ...p, final: { ...p.final, [k]: !p.final[k] } }),
                      undefined,
                      8,
                      false,
                      true
                    )
                  }
                  className={`disp font-extrabold text-xs px-3 py-1.5 rounded-xl border-2 border-[#33272A] ${
                    cfg.final[k] ? 'bg-[#8FE03A] text-[#33272A]' : 'bg-[#EDE4D2] text-[#5A4A4E]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onPresent}
              className="clay-btn bg-[#FFC93C] text-[#33272A]"
            >
              Apresentar com Buzina e Faróis!
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
