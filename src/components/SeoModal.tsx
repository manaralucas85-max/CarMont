import { useMemo, useState } from 'react';
import { Check, Copy, Shuffle, Trash2, X } from 'lucide-react';
import { CarConfig, SavedEpisode } from '../types/car';
import { SeoLang, generateKidsSeo } from '../utils/seoGenerator';

interface SeoModalProps {
  open: boolean;
  cfg: CarConfig;
  episodes: SavedEpisode[];
  onClose: () => void;
  onRandomizeEpisode: () => void;
  onSaveEpisode: (ep: SavedEpisode) => void;
  onDeleteEpisode: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function SeoModal({
  open,
  cfg,
  episodes,
  onClose,
  onRandomizeEpisode,
  onSaveEpisode,
  onDeleteEpisode,
  onNotify,
}: SeoModalProps) {
  const [lang, setLang] = useState<SeoLang>('pt');
  const [dur, setDur] = useState(90);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const seo = useMemo(() => generateKidsSeo(cfg, lang, dur), [cfg, lang, dur]);

  if (!open) return null;

  const copy = async (text: string, key: string, msg = 'Copiado para a área de transferência!') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedKey(key);
    onNotify(msg);
    setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1800);
  };

  const copyAll = () => {
    const full = `TÍTULO:\n${seo.titles[0]}\n\nDESCRIÇÃO:\n${seo.description}\n\nTAGS:\n${seo.tags}\n\nTHUMBNAIL:\n${seo.thumbnailText} — ${seo.thumbnailTip}`;
    copy(full, 'all', 'Pacote SEO completo copiado!');
  };

  const saveCurrent = () => {
    onSaveEpisode({
      id: 'ep_' + Date.now(),
      title: seo.titles[0],
      modelName: seo.modelPt,
      colorLabel: seo.colorAPt,
      scenarioLabel: seo.scenarioPt,
      raceActive: seo.raceIncluded,
      tags: seo.tags,
      createdAt: Date.now(),
    });
    onNotify('Episódio salvo no histórico!');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33272A]/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative bg-[#FFFDF7] border-[4px] border-[#33272A] rounded-[24px] shadow-[0_10px_0_rgba(51,39,42,0.9)] w-full max-w-4xl max-h-[92vh] overflow-y-auto p-5 md:p-6 space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F0453A] text-white border-[2.5px] border-[#33272A] flex items-center justify-center shadow-[0_3px_0_rgba(51,39,42,0.85)]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="pr-10 space-y-1">
          <h3 className="text-2xl font-extrabold text-[#33272A]">
            SEO Procedural — Canal Kids
          </h3>
          <p className="text-sm font-bold text-[#7B6961]">
            Lendo ao vivo: <strong>{seo.modelPt}</strong> ·{' '}
            <strong>{seo.colorAPt}</strong>
            {cfg.paint.mode !== 'single' ? ` + ${seo.colorBPt}` : ''} ·{' '}
            <strong>{seo.driverPt}</strong> · <strong>{seo.scenarioPt}</strong>
            {seo.raceIncluded ? ' · Corrida Final' : ' · Solo'}
          </p>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 bg-[#FBF1DE] border-[2.5px] border-[#33272A] rounded-2xl p-3">
          <div className="flex items-center gap-1">
            {(
              [
                ['pt', 'PT-BR'],
                ['en', 'EN-US'],
                ['bi', 'Bilíngue'],
              ] as [SeoLang, string][]
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLang(id)}
                className={`disp text-xs font-extrabold px-3 py-1 rounded-lg border-2 border-[#33272A] ${
                  lang === id ? 'bg-[#2E7BFF] text-white' : 'bg-white text-[#33272A]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs font-extrabold text-[#5A4A4E]">
            <span>Duração dos capítulos:</span>
            <input
              type="range"
              min={30}
              max={600}
              step={15}
              value={dur}
              onChange={(e) => setDur(+e.target.value)}
              className="clay-range w-28"
            />
            <span className="tabular-nums">{Math.floor(dur / 60)}:{String(dur % 60).padStart(2, '0')}</span>
          </div>

          <div className="flex flex-wrap gap-2 ml-auto">
            <button
              type="button"
              onClick={onRandomizeEpisode}
              className="clay-btn bg-[#FF6FB5] text-white text-xs py-1.5 px-3"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Sortear Episódio
            </button>
            <button
              type="button"
              onClick={copyAll}
              className="clay-btn bg-[#FFC93C] text-xs py-1.5 px-3"
            >
              {copiedKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Copiar Tudo
            </button>
            <button
              type="button"
              onClick={saveCurrent}
              className="clay-btn bg-[#8FE03A] text-xs py-1.5 px-3"
            >
              Salvar Episódio
            </button>
          </div>
        </div>

        {/* Titles */}
        <div className="space-y-2">
          <h4 className="disp font-extrabold text-sm text-[#5A4A4E]">
            Opções de Título (alto clique infantil)
          </h4>
          <div className="space-y-2">
            {seo.titles.map((t, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 bg-white border-2 border-[#33272A] rounded-xl px-3.5 py-2"
              >
                <span className="text-sm font-bold text-[#33272A]">{t}</span>
                <button
                  type="button"
                  onClick={() => copy(t, `t_${i}`)}
                  className="disp text-xs font-extrabold px-2.5 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFF6E9] hover:bg-[#FFC93C] shrink-0 inline-flex items-center gap-1"
                >
                  {copiedKey === `t_${i}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedKey === `t_${i}` ? 'OK' : 'Copiar'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Thumbnail Concept */}
        <div className="bg-[#FFF4D6] border-2 border-[#33272A] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="disp font-extrabold text-sm text-[#33272A]">
              Ideia de Thumbnail: “{seo.thumbnailText}”
            </div>
            <p className="text-xs font-bold text-[#5A4A4E] mt-0.5">{seo.thumbnailTip}</p>
          </div>
          <button
            type="button"
            onClick={() => copy(`${seo.thumbnailText} — ${seo.thumbnailTip}`, 'thumb')}
            className="clay-btn bg-white text-xs py-1.5 px-3"
          >
            {copiedKey === 'thumb' ? 'Copiado!' : 'Copiar Dica'}
          </button>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h4 className="disp font-extrabold text-sm text-[#5A4A4E]">
              Descrição com Capítulos Automáticos
            </h4>
            <button
              type="button"
              onClick={() => copy(seo.description, 'desc')}
              className="disp text-xs font-extrabold px-3 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFF6E9] hover:bg-[#FFC93C] inline-flex items-center gap-1"
            >
              {copiedKey === 'desc' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'desc' ? 'Copiado!' : 'Copiar Descrição'}
            </button>
          </div>
          <textarea
            readOnly
            rows={8}
            value={seo.description}
            className="w-full text-xs font-semibold leading-relaxed p-3 rounded-xl border-2 border-[#33272A] bg-white text-[#33272A] resize-y"
          />
        </div>

        {/* Tags */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="disp font-extrabold text-sm text-[#5A4A4E]">
              Tags para YouTube{' '}
              <span className="tabular-nums text-[#12B5B0]">({seo.tagsLength}/500 caracteres)</span>
            </h4>
            <button
              type="button"
              onClick={() => copy(seo.tags, 'tags')}
              className="disp text-xs font-extrabold px-3 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFF6E9] hover:bg-[#FFC93C] inline-flex items-center gap-1"
            >
              {copiedKey === 'tags' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'tags' ? 'Copiado!' : 'Copiar Tags'}
            </button>
          </div>
          <div className="text-xs font-bold p-3 rounded-xl border-2 border-[#33272A] bg-white text-[#33272A]">
            {seo.tags}
          </div>
        </div>

        {/* Hashtags */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#E9FAF9] border-2 border-[#33272A] rounded-xl px-3.5 py-2.5">
          <span className="text-xs font-extrabold text-[#12B5B0] break-all">{seo.hashtags}</span>
          <button
            type="button"
            onClick={() => copy(seo.hashtags, 'hash')}
            className="disp text-xs font-extrabold px-2.5 py-1 rounded-lg border-2 border-[#33272A] bg-white hover:bg-[#FFC93C] shrink-0"
          >
            {copiedKey === 'hash' ? 'OK' : 'Copiar Hashtags'}
          </button>
        </div>

        {/* Saved Episodes History */}
        {episodes.length > 0 && (
          <div className="space-y-2 pt-2 border-t-2 border-[#E8DDCA]">
            <h4 className="disp font-extrabold text-sm text-[#5A4A4E]">
              Histórico de Episódios Salvos ({episodes.length})
            </h4>
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {episodes.map((ep) => (
                <div
                  key={ep.id}
                  className="flex items-center justify-between gap-3 bg-white border-2 border-[#33272A] rounded-xl px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#33272A] truncate">{ep.title}</div>
                    <div className="font-bold text-[#7B6961]">
                      {ep.modelName} · {ep.colorLabel} · {ep.scenarioLabel}
                      {ep.raceActive ? ' · Corrida' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copy(`${ep.title}\n\n${ep.tags}`, ep.id)}
                      className="px-2 py-1 rounded-lg border-2 border-[#33272A] bg-[#FFF6E9] font-extrabold"
                    >
                      {copiedKey === ep.id ? 'OK' : 'Copiar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEpisode(ep.id)}
                      aria-label="Excluir episódio"
                      className="p-1 rounded-lg border-2 border-[#33272A] bg-[#FFE5E5] text-[#F0453A]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
