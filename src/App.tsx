import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Flag,
  Hammer,
  Play,
  Scale,
  Shuffle,
  Sparkles,
  Video,
  Volume2,
} from 'lucide-react';
import { CompareModal } from './components/CompareModal';
import { EditorTabs } from './components/EditorTabs';
import { ModelLibrary } from './components/ModelLibrary';
import { SeoModal } from './components/SeoModal';
import { DriveHudState, StudioViewport } from './components/StudioViewport';
import { TopNav } from './components/TopNav';
import { TutorialSidebar } from './components/TutorialSidebar';
import { VideoModal } from './components/VideoModal';
import { SoundKit } from './engine/sound';
import { StudioEngine, VideoExportOpts } from './engine/studioEngine';
import {
  CarConfig,
  ModelPreset,
  SavedEpisode,
  SavedVersion,
  ScenarioId,
  TabId,
  baseCfg,
  clamp,
  randomCfg,
} from './types/car';

interface ToastItem {
  id: number;
  msg: string;
  undo?: () => void;
}

const STORAGE_KEY = 'rcs_kids_v2';

function loadInitialState(): {
  cfg: CarConfig;
  step: number;
  versions: SavedVersion[];
  episodes: SavedEpisode[];
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { cfg: baseCfg(), step: 8, versions: [], episodes: [] };
    const parsed = JSON.parse(raw);
    const d = baseCfg();
    const c: CarConfig = {
      ...d,
      ...(parsed.cfg || {}),
      wheels: { ...d.wheels, ...(parsed.cfg?.wheels || {}) },
      bumpers: { ...d.bumpers, ...(parsed.cfg?.bumpers || {}) },
      paint: { ...d.paint, ...(parsed.cfg?.paint || {}) },
      final: { ...d.final, ...(parsed.cfg?.final || {}) },
      acc: Array.isArray(parsed.cfg?.acc) ? parsed.cfg.acc : d.acc,
      decals: Array.isArray(parsed.cfg?.decals) ? parsed.cfg.decals : d.decals,
    };
    return {
      cfg: c,
      step: clamp(parsed.step ?? 8, 0, 8),
      versions: Array.isArray(parsed.versions) ? parsed.versions.slice(0, 8) : [],
      episodes: Array.isArray(parsed.episodes) ? parsed.episodes.slice(0, 12) : [],
    };
  } catch {
    return { cfg: baseCfg(), step: 8, versions: [], episodes: [] };
  }
}

export default function App() {
  const initial = useRef(loadInitialState()).current;
  const [cfg, setCfg] = useState<CarConfig>(initial.cfg);
  const [step, setStep] = useState<number>(initial.step);
  const [activeTab, setActiveTab] = useState<TabId>('body');
  const [versions, setVersions] = useState<SavedVersion[]>(initial.versions);
  const [episodes, setEpisodes] = useState<SavedEpisode[]>(initial.episodes);

  const [buildActive, setBuildActive] = useState(false);
  const [buildStep, setBuildStep] = useState(1);
  const [autoRotate, setAutoRotate] = useState(false);
  const [spinWheels, setSpinWheels] = useState(false);
  const [bounceOn, setBounceOn] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [showReady, setShowReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const [driveHud, setDriveHud] = useState<DriveHudState>({
    driving: false,
    isRace: false,
    countdown: null,
    lap: 0,
    totalLaps: 2,
    turbo: false,
    status: '',
    winner: null,
  });

  const [seoOpen, setSeoOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [videoProgress, setVideoProgress] = useState<{
    recording: boolean;
    pct: number;
    elapsed: number;
    dur: number;
    stage: string;
    url?: string;
    sizeMb?: string;
    error?: string;
  }>({
    recording: false,
    pct: 0,
    elapsed: 0,
    dur: 30,
    stage: 'Pronto',
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(0);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StudioEngine | null>(null);

  const notify = useCallback((msg: string, undo?: () => void) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, msg, undo }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, undo ? 5500 : 3400);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ cfg, step, versions, episodes }));
      } catch {
        // ignore quota errors
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [cfg, step, versions, episodes]);

  // Initialize Three.js StudioEngine once
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new StudioEngine(mountRef.current, {
      onBuildProgress: (s) => {
        setBuildActive(true);
        setBuildStep(s);
      },
      onBuildFinish: () => {
        setBuildActive(false);
        setStep(8);
        setShowReady(true);
        notify('BI-BII! Faróis acesos e carrinho pronto!');
      },
      onDriveChange: (state) => {
        setDriveHud(state);
        if (!state.driving && state.winner === 'player') {
          notify('Vitória na Corrida Final! Que virada na ponte!');
        }
      },
      onContextLost: () => setContextLost(true),
      onVideoProgress: (info) => setVideoProgress(info),
    });
    engineRef.current = engine;

    const unlockAudio = () => {
      SoundKit.ensure();
      SoundKit.resume();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      engine.dispose();
      engineRef.current = null;
    };
  }, [notify]);

  const handleConfigChange = useCallback(
    (
      updater: (prev: CarConfig) => CarConfig,
      hintKey?: string,
      stepMin?: number,
      paintOnly = false,
      finalOnly = false
    ) => {
      setCfg((prev) => {
        const next = updater(prev);
        const nextStep = stepMin !== undefined ? Math.max(step, stepMin) : step;
        if (nextStep !== step) setStep(nextStep);
        const engine = engineRef.current;
        if (engine) {
          if (next.scenario !== prev.scenario) {
            engine.applyScenario(next.scenario);
          }
          if (paintOnly) {
            engine.updatePaint(next);
          } else if (finalOnly) {
            engine.updateFinal(next);
          } else {
            engine.rebuildCar(next, nextStep, hintKey);
          }
        }
        SoundKit.click();
        return next;
      });
    },
    [step]
  );

  const handleScenario = useCallback((id: ScenarioId) => {
    setCfg((prev) => {
      const next = { ...prev, scenario: id };
      engineRef.current?.applyScenario(id);
      if (engineRef.current) engineRef.current.cfg = next;
      SoundKit.click();
      return next;
    });
    const labels: Record<ScenarioId, string> = {
      city: 'Cidade Colorida',
      beach: 'Praia Tropical',
      snow: 'Neve Polar',
      christmas: 'Natal Mágico',
    };
    notify(`Cenário trocado para ${labels[id]}!`);
  }, [notify]);

  const handleSurprise = useCallback(() => {
    if (buildActive) return;
    const prevCfg = JSON.parse(JSON.stringify(cfg)) as CarConfig;
    const prevStep = step;
    const next = randomCfg();
    setCfg(next);
    setStep(8);
    engineRef.current?.applyScenario(next.scenario);
    engineRef.current?.rebuildCar(next, 8);
    engineRef.current?.triggerRevealReward();
    setShowReady(true);
    notify('Novo episódio sorteado! Abra o SEO Kids para copiar título e tags.', () => {
      setCfg(prevCfg);
      setStep(prevStep);
      engineRef.current?.applyScenario(prevCfg.scenario);
      engineRef.current?.rebuildCar(prevCfg, prevStep);
    });
  }, [buildActive, cfg, step, notify]);

  const handleLoadModel = useCallback(
    (model: ModelPreset) => {
      const prevCfg = JSON.parse(JSON.stringify(cfg)) as CarConfig;
      const next = JSON.parse(JSON.stringify(model.cfg)) as CarConfig;
      setCfg(next);
      setStep(8);
      setShowReady(false);
      engineRef.current?.applyScenario(next.scenario);
      engineRef.current?.rebuildCar(next, 8);
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => engineRef.current?.playAssembly(16), 450);
      notify(`${model.name} selecionado!`, () => {
        setCfg(prevCfg);
        engineRef.current?.applyScenario(prevCfg.scenario);
        engineRef.current?.rebuildCar(prevCfg, 8);
      });
    },
    [cfg, notify]
  );

  const handleJumpStep = useCallback((k: number) => {
    setStep(k);
    setShowReady(false);
    engineRef.current?.jumpToStep(k);
  }, []);

  const handleSaveVersion = useCallback(() => {
    const v: SavedVersion = {
      id: 'v_' + Date.now(),
      name: cfg.final.name,
      cfg: JSON.parse(JSON.stringify(cfg)),
      createdAt: Date.now(),
    };
    setVersions((prev) => [...prev.slice(-7), v]);
    SoundKit.pop();
    notify('Versão salva! Use Comparar para ver lado a lado.');
  }, [cfg, notify]);

  const handleStartVideo = useCallback((opts: VideoExportOpts, previewEl: HTMLElement | null) => {
    engineRef.current?.startVideoExport(opts, previewEl);
  }, []);

  const toggleSound = useCallback(() => {
    const next = !soundOn;
    setSoundOn(next);
    SoundKit.setMuted(!next);
    notify(next ? 'Som ligado' : 'Som desligado');
  }, [soundOn, notify]);

  const toggleRotate = useCallback(() => {
    setAutoRotate((v) => {
      if (engineRef.current) engineRef.current.showcase.rotate = !v;
      return !v;
    });
  }, []);

  const toggleSpin = useCallback(() => {
    setSpinWheels((v) => {
      if (engineRef.current) engineRef.current.showcase.spin = !v;
      return !v;
    });
  }, []);

  const toggleBounce = useCallback(() => {
    setBounceOn((v) => {
      if (engineRef.current) engineRef.current.showcase.bounce = !v;
      return !v;
    });
  }, []);

  const toggleLights = useCallback(() => {
    handleConfigChange(
      (p) => ({ ...p, final: { ...p.final, lights: !p.final.lights } }),
      undefined,
      8,
      false,
      true
    );
  }, [handleConfigChange]);

  return (
    <div id="top" className="min-h-screen bg-[#FFF6E9] text-[#33272A]">
      <TopNav onOpenSeo={() => setSeoOpen(true)} />

      {/* Compact Playful Hero Banner */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-6 pt-7 pb-5 text-center space-y-3">
        <p className="text-xs font-extrabold tracking-widest uppercase text-[#12B5B0]">
          Série de Montagem de Carrinhos · Canal Kids
        </p>
        <h1 className="text-4xl md:text-6xl font-extrabold leading-[1.02] text-[#33272A] text-balance">
          Radical <span className="inline-block bg-[#FFC93C] px-3 py-0.5 border-[3px] border-[#33272A] rounded-2xl shadow-[0_5px_0_rgba(51,39,42,0.85)]">Car</span> Studio
        </h1>
        <p className="text-sm md:text-base font-bold text-[#5A4A4E] max-w-2xl mx-auto">
          Monte carrinhos de massinha com vidros translúcidos, portas desenhadas, motorista fofo acenando,
          4 cenários trocáveis, corrida final na ponte e SEO procedural pronto para YouTube!
        </p>
        <div className="flex flex-wrap justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
              setTimeout(() => engineRef.current?.playAssembly(18), 400);
            }}
            className="clay-btn bg-[#FFC93C] text-[#33272A]"
          >
            <Hammer className="w-4 h-4" />
            Começar Montagem
          </button>
          <button
            type="button"
            onClick={() => {
              document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
              handleSurprise();
            }}
            className="clay-btn bg-[#FF6FB5] text-white"
          >
            <Shuffle className="w-4 h-4" />
            Sortear Episódio
          </button>
          <button
            type="button"
            onClick={() => setSeoOpen(true)}
            className="clay-btn bg-[#2E7BFF] text-white"
          >
            <Sparkles className="w-4 h-4" />
            SEO Procedural
          </button>
        </div>
      </section>

      <div className="checker-ribbon" />

      {/* Main Studio Workspace */}
      <main id="studio" className="max-w-[1440px] mx-auto px-4 md:px-6 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] gap-5 items-start">
          {/* Left: 3D Stage + Action Bar + Editor */}
          <div className="min-w-0 space-y-4">
            <StudioViewport
              mountRef={mountRef}
              carName={cfg.final.name}
              carNumber={cfg.final.number}
              step={step}
              buildActive={buildActive}
              buildStep={buildStep}
              lightsOn={cfg.final.lights}
              autoRotate={autoRotate}
              spinWheels={spinWheels}
              bounceOn={bounceOn}
              soundOn={soundOn}
              scenario={cfg.scenario}
              driverId={cfg.driver}
              driveHud={driveHud}
              showReady={showReady}
              contextLost={contextLost}
              onCamera={(p) => engineRef.current?.goCamera(p)}
              onZoom={(f) => engineRef.current?.zoomCamera(f)}
              onToggleRotate={toggleRotate}
              onToggleLights={toggleLights}
              onToggleSpin={toggleSpin}
              onToggleBounce={toggleBounce}
              onToggleSound={toggleSound}
              onHonk={() => engineRef.current?.honk()}
              onScenario={handleScenario}
              onSkipBuild={() => engineRef.current?.skipAssembly()}
              onEditName={() => setActiveTab('final')}
              onStartDrive={(forceRace) => {
                setShowReady(false);
                engineRef.current?.startDrive(forceRace);
              }}
              onOpenVideo={() => setVideoOpen(true)}
              onOpenSeo={() => setSeoOpen(true)}
              onCloseReady={() => setShowReady(false)}
            />

            {/* Primary Action Bar */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowReady(false);
                  if (buildActive) engineRef.current?.skipAssembly();
                  else engineRef.current?.playAssembly(18);
                }}
                className="clay-btn bg-[#FFC93C] text-[#33272A]"
              >
                <Play className="w-4 h-4 fill-current" />
                {buildActive ? 'Pular Montagem' : 'Montar Carrinho'}
              </button>

              <button
                type="button"
                disabled={buildActive}
                onClick={() => {
                  setShowReady(false);
                  if (driveHud.driving) engineRef.current?.stopDrive();
                  else engineRef.current?.startDrive();
                }}
                className={`clay-btn ${driveHud.driving ? 'bg-[#F0453A] text-white' : 'bg-[#12B5B0] text-white'}`}
              >
                <Flag className="w-4 h-4" />
                {driveHud.driving ? 'Parar' : 'Test Drive'}
              </button>

              <button
                type="button"
                disabled={buildActive || driveHud.driving}
                onClick={() => {
                  setShowReady(false);
                  engineRef.current?.startDrive(true);
                }}
                className="clay-btn bg-[#F0453A] text-white"
              >
                <Flag className="w-4 h-4" />
                Corrida Final
              </button>

              <button
                type="button"
                disabled={buildActive}
                onClick={() => engineRef.current?.honk()}
                className="clay-btn bg-[#FFFDF7] text-[#33272A]"
              >
                <Volume2 className="w-4 h-4" />
                BI-BII!
              </button>

              <button
                type="button"
                disabled={buildActive}
                onClick={handleSurprise}
                className="clay-btn bg-[#FF6FB5] text-white"
              >
                <Shuffle className="w-4 h-4" />
                Sortear
              </button>

              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                <button
                  type="button"
                  onClick={handleSaveVersion}
                  className="clay-btn text-xs py-1.5 px-3"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className="clay-btn text-xs py-1.5 px-3"
                >
                  <Scale className="w-3.5 h-3.5" />
                  Comparar ({versions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setVideoOpen(true)}
                  className="clay-btn bg-[#2E7BFF] text-white text-xs py-1.5 px-3"
                >
                  <Video className="w-3.5 h-3.5" />
                  Vídeo
                </button>
                <button
                  type="button"
                  onClick={() => setSeoOpen(true)}
                  className="clay-btn bg-[#9B5DE5] text-white text-xs py-1.5 px-3"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  SEO
                </button>
              </div>
            </div>

            <EditorTabs
              cfg={cfg}
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              onChange={handleConfigChange}
              onPresent={() => {
                setStep(8);
                engineRef.current?.applyStepInstant(8);
                engineRef.current?.triggerRevealReward();
                setShowReady(true);
              }}
            />
          </div>

          {/* Right: 8-Step Interactive Guide */}
          <TutorialSidebar
            cfg={cfg}
            step={step}
            buildActive={buildActive}
            buildStep={buildStep}
            onJumpStep={handleJumpStep}
            onReplayStep={() => engineRef.current?.replayStep(step)}
            onAutoPlay={() => {
              setShowReady(false);
              engineRef.current?.playAssembly(18);
            }}
            onSwapTab={(t) => setActiveTab(t)}
          />
        </div>
      </main>

      <ModelLibrary onLoadModel={handleLoadModel} onSurprise={handleSurprise} />

      <footer className="bg-[#33272A] text-[#FFF6E9] mt-8">
        <div className="checker-ribbon border-[#FFF6E9]" />
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="disp font-extrabold text-base">
              Radical Car Studio — Canal Kids
            </div>
            <p className="text-xs font-bold text-[#C9B8AE]">
              Estúdio 3D com Three.js · Motorista animado · 4 cenários · Corrida Final · SEO Procedural
            </p>
          </div>
          <div className="flex gap-1.5">
            {['#F0453A', '#FF8A3D', '#FFC93C', '#8FE03A', '#1FC8C8', '#2E7BFF', '#9B5DE5', '#FF6FB5'].map((c) => (
              <span key={c} style={{ backgroundColor: c }} className="w-3.5 h-3.5 rounded-full border-2 border-[#FFF6E9]" />
            ))}
          </div>
        </div>
      </footer>

      {/* Modals */}
      <SeoModal
        open={seoOpen}
        cfg={cfg}
        episodes={episodes}
        onClose={() => setSeoOpen(false)}
        onRandomizeEpisode={handleSurprise}
        onSaveEpisode={(ep) => setEpisodes((prev) => [ep, ...prev.slice(0, 11)])}
        onDeleteEpisode={(id) => setEpisodes((prev) => prev.filter((e) => e.id !== id))}
        onNotify={(msg) => notify(msg)}
      />

      <VideoModal
        open={videoOpen}
        progress={videoProgress}
        onClose={() => setVideoOpen(false)}
        onStart={handleStartVideo}
        onStop={() => engineRef.current?.stopVideoExport()}
      />

      <CompareModal
        open={compareOpen}
        currentCfg={cfg}
        versions={versions}
        onClose={() => setCompareOpen(false)}
        onLoadCfg={(next) => {
          setCfg(next);
          setStep(8);
          engineRef.current?.applyScenario(next.scenario);
          engineRef.current?.rebuildCar(next, 8);
          notify('Versão carregada!');
        }}
        onDeleteVersion={(id) => setVersions((prev) => prev.filter((v) => v.id !== id))}
      />

      {/* Toasts */}
      <div className="fixed left-4 bottom-4 z-50 flex flex-col gap-2 max-w-[90vw]">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-3 bg-[#33272A] text-[#FFF6E9] border-2 border-[#33272A] rounded-2xl px-4 py-2.5 text-xs font-extrabold shadow-[0_5px_0_rgba(51,39,42,0.3)]"
          >
            <span>{t.msg}</span>
            {t.undo && (
              <button
                type="button"
                onClick={() => {
                  t.undo?.();
                  setToasts((prev) => prev.filter((x) => x.id !== t.id));
                }}
                className="bg-[#FFC93C] text-[#33272A] px-2.5 py-0.5 rounded-lg border border-[#33272A]"
              >
                Desfazer
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
