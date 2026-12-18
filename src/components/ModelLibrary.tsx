import { useEffect, useState } from 'react';
import { BODY_CAT, DRIVERS, MODELS, ModelPreset, SCENARIOS, WHEEL_CAT } from '../types/car';
import { ThumbLab } from '../engine/studioEngine';

interface ModelLibraryProps {
  onLoadModel: (model: ModelPreset) => void;
  onSurprise: () => void;
}

function ModelThumb({ id, bg, name }: { id: string; bg: string; name: string }) {
  const key = 'model_' + id;
  const [url, setUrl] = useState<string>(() => ThumbLab.cache.get(key) || '');

  useEffect(() => {
    if (ThumbLab.cache.has(key)) {
      setUrl(ThumbLab.cache.get(key)!);
      return;
    }
    let alive = true;
    ThumbLab.request(key, (u) => {
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [key]);

  return (
    <div
      style={{ background: `radial-gradient(90% 90% at 50% 30%, ${bg}25, ${bg}50)` }}
      className="h-32 border-b-[3px] border-[#33272A] flex items-center justify-center overflow-hidden"
    >
      {url ? (
        <img src={url} alt={name} className="w-full h-full object-contain transition-transform hover:scale-105" />
      ) : (
        <span className="text-4xl">🚗</span>
      )}
    </div>
  );
}

export function ModelLibrary({ onLoadModel, onSurprise }: ModelLibraryProps) {
  const [filter, setFilter] = useState<'todos' | ModelPreset['cat']>('todos');
  const [search, setSearch] = useState('');

  const list = MODELS.filter(
    (m) =>
      (filter === 'todos' || m.cat === filter) &&
      m.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section id="modelos" className="max-w-[1440px] mx-auto px-4 md:px-6 pt-10 pb-12 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-[#33272A]">
            Garagem de <span className="text-[#12B5B0]">Modelos</span>
          </h2>
          <p className="text-sm font-bold text-[#7B6961]">
            15 carrinhos prontos com motorista e cenário sugerido — clique para montar ao vivo!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['todos', 'Todos'],
              ['monster', 'Monster'],
              ['corrida', 'Corrida'],
              ['aventura', 'Aventura'],
              ['futuro', 'Futuro'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`disp font-extrabold text-xs px-3 py-1.5 rounded-full border-2 border-[#33272A] ${
                filter === id ? 'bg-[#9B5DE5] text-white' : 'bg-white text-[#33272A]'
              }`}
            >
              {lbl}
            </button>
          ))}
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar modelo..."
            className="disp text-xs font-bold px-3 py-1.5 rounded-xl border-2 border-[#33272A] bg-white w-44"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {list.map((m) => {
          const bodyLabel = BODY_CAT.find((b) => b.id === m.cfg.body)?.label || m.cfg.body;
          const wheelLabel = WHEEL_CAT.find((w) => w.id === m.cfg.wheels.style)?.label || '';
          const driver = DRIVERS.find((d) => d.id === m.cfg.driver);
          const sc = SCENARIOS.find((s) => s.id === m.cfg.scenario);
          return (
            <article key={m.id} className="clay-card overflow-hidden flex flex-col">
              <ModelThumb id={m.id} bg={m.cfg.paint.a} name={m.name} />
              <div className="p-3.5 flex flex-col gap-2 flex-1">
                <h3 className="disp font-extrabold text-base leading-tight text-[#33272A]">
                  {m.name}
                </h3>
                <p className="text-xs font-bold text-[#7B6961] leading-snug">
                  {m.tag}
                </p>
                <div className="text-[11px] font-bold text-[#5A4A4E]">
                  {bodyLabel} · {wheelLabel} · {driver?.emoji} {sc?.emoji}
                </div>
                <button
                  type="button"
                  onClick={() => onLoadModel(m)}
                  className="clay-btn bg-[#FFC93C] text-xs mt-auto w-full py-1.5"
                >
                  Montar este
                </button>
              </div>
            </article>
          );
        })}

        <button
          type="button"
          onClick={onSurprise}
          className="border-[3px] border-dashed border-[#33272A] rounded-[20px] bg-[#FFF9EC] p-6 flex flex-col items-center justify-center text-center gap-2 hover:bg-[#FFC93C]/40 transition-colors"
        >
          <span className="text-4xl">🎲</span>
          <span className="disp font-extrabold text-lg text-[#33272A]">Sortear Carrinho!</span>
          <span className="text-xs font-bold text-[#7B6961]">
            Sorteia cor, modelo, motorista, cenário e já gera o SEO!
          </span>
        </button>
      </div>
    </section>
  );
}
