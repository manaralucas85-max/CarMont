import { useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  ACC_CAT,
  BODY_CAT,
  CarConfig,
  CHASSIS_CAT,
  COLORS12,
  DRIVERS,
  PAINT_MODES,
  SCENARIOS,
  SavedVersion,
  WHEEL_CAT,
} from '../types/car';
import { ThumbLab } from '../engine/studioEngine';

interface CompareModalProps {
  open: boolean;
  currentCfg: CarConfig;
  versions: SavedVersion[];
  onClose: () => void;
  onLoadCfg: (cfg: CarConfig) => void;
  onDeleteVersion: (id: string) => void;
}

function describeRows(c: CarConfig): [string, string][] {
  const lab = <T extends { id: string; label: string }>(cat: T[], id: string) =>
    cat.find((x) => x.id === id)?.label || id;
  const col = (h: string) => COLORS12.find((x) => x.hex.toLowerCase() === h.toLowerCase())?.label || h;
  return [
    ['Chassi', lab(CHASSIS_CAT, c.chassis)],
    ['Carroceria', lab(BODY_CAT, c.body)],
    ['Motorista', lab(DRIVERS, c.driver)],
    ['Cenário', lab(SCENARIOS, c.scenario)],
    ['Rodas', lab(WHEEL_CAT, c.wheels.style)],
    ['Pintura', lab(PAINT_MODES, c.paint.mode)],
    ['Cores', `${col(c.paint.a)} + ${col(c.paint.b)}`],
    ['Acessórios', c.acc.map((a) => lab(ACC_CAT, a)).join(', ') || '—'],
    ['Número', c.final.number],
  ];
}

export function CompareModal({
  open,
  currentCfg,
  versions,
  onClose,
  onLoadCfg,
  onDeleteVersion,
}: CompareModalProps) {
  const [selA, setSelA] = useState<string>('current');
  const [selB, setSelB] = useState<string>(versions[versions.length - 1]?.id || 'current');

  const getCfg = (id: string) =>
    id === 'current' ? currentCfg : versions.find((v) => v.id === id)?.cfg || currentCfg;

  const cfgA = useMemo(() => getCfg(selA), [selA, currentCfg, versions]);
  const cfgB = useMemo(() => getCfg(selB), [selB, currentCfg, versions]);

  const imgA = useMemo(() => (open ? ThumbLab.modelURL(cfgA) : ''), [open, cfgA]);
  const imgB = useMemo(() => (open ? ThumbLab.modelURL(cfgB) : ''), [open, cfgB]);

  if (!open) return null;

  const rowsA = describeRows(cfgA);
  const rowsB = describeRows(cfgB);

  const renderCol = (id: string, cfg: CarConfig, img: string, rows: [string, string][], other: [string, string][]) => (
    <div className="border-[2.5px] border-[#33272A] rounded-2xl bg-white p-3 space-y-2">
      <div className="h-32 rounded-xl bg-[#FFF6E9] flex items-center justify-center overflow-hidden">
        {img ? <img src={img} alt={cfg.final.name} className="w-full h-full object-contain" /> : <span>🚗</span>}
      </div>
      <h4 className="disp font-extrabold text-base text-[#33272A]">{cfg.final.name}</h4>
      <div className="space-y-1 text-xs font-bold">
        {rows.map(([k, v], i) => (
          <div
            key={k}
            className={`flex justify-between gap-2 px-2 py-1 rounded-lg ${
              v !== other[i][1] ? 'bg-[#FFF1C2]' : ''
            }`}
          >
            <span className="text-[#8A7468]">{k}</span>
            <span className="text-[#33272A] text-right">{v}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={() => {
            onLoadCfg(JSON.parse(JSON.stringify(cfg)));
            onClose();
          }}
          className="clay-btn bg-[#1FC8C8] text-white text-xs py-1.5 flex-1"
        >
          Usar este
        </button>
        {id !== 'current' && (
          <button
            type="button"
            onClick={() => onDeleteVersion(id)}
            aria-label="Excluir versão"
            className="clay-btn text-xs py-1.5 px-2.5 bg-[#FFE5E5] text-[#F0453A]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33272A]/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative bg-[#FFFDF7] border-[4px] border-[#33272A] rounded-[24px] shadow-[0_10px_0_rgba(51,39,42,0.9)] w-full max-w-3xl max-h-[92vh] overflow-y-auto p-5 md:p-6 space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F0453A] text-white border-[2.5px] border-[#33272A] flex items-center justify-center shadow-[0_3px_0_rgba(51,39,42,0.85)]"
        >
          <X className="w-4 h-4" />
        </button>
        <div>
          <h3 className="text-2xl font-extrabold text-[#33272A]">Comparar Versões</h3>
          <p className="text-sm font-bold text-[#7B6961]">
            As diferenças entre os dois carrinhos ficam destacadas em amarelo.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <select
            value={selA}
            onChange={(e) => setSelA(e.target.value)}
            className="disp font-bold text-xs px-3 py-2 border-2 border-[#33272A] rounded-xl bg-white"
          >
            <option value="current">Carrinho atual</option>
            {versions.map((v, i) => (
              <option key={v.id} value={v.id}>
                Versão {i + 1} — {v.name}
              </option>
            ))}
          </select>
          <select
            value={selB}
            onChange={(e) => setSelB(e.target.value)}
            className="disp font-bold text-xs px-3 py-2 border-2 border-[#33272A] rounded-xl bg-white"
          >
            <option value="current">Carrinho atual</option>
            {versions.map((v, i) => (
              <option key={v.id} value={v.id}>
                Versão {i + 1} — {v.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {renderCol(selA, cfgA, imgA, rowsA, rowsB)}
          {renderCol(selB, cfgB, imgB, rowsB, rowsA)}
        </div>
      </div>
    </div>
  );
}
