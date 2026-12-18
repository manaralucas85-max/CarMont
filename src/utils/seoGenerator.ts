import {
  ACC_CAT,
  BODY_CAT,
  CarConfig,
  DECAL_CAT,
  DRIVERS,
  PAINT_MODES,
  SCENARIOS,
  WHEEL_CAT,
  getColorMeta,
} from '../types/car';

export type SeoLang = 'pt' | 'en' | 'bi';

export interface SeoPackage {
  modelPt: string;
  modelEn: string;
  colorAPt: string;
  colorAEn: string;
  colorBPt: string;
  colorBEn: string;
  scenarioPt: string;
  scenarioEn: string;
  driverPt: string;
  driverEn: string;
  paintModePt: string;
  raceIncluded: boolean;
  titles: string[];
  description: string;
  tags: string;
  tagsLength: number;
  hashtags: string;
  thumbnailText: string;
  thumbnailTip: string;
  chapters: string[];
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Procedural YouTube Kids SEO Generator reading the exact current/randomized
 * car model, colors, paint mode, wheels, driver mascot, decals, scenario, and race mode.
 */
export function generateKidsSeo(
  cfg: CarConfig,
  lang: SeoLang = 'pt',
  durationSec = 90
): SeoPackage {
  const body = BODY_CAT.find((b) => b.id === cfg.body) || BODY_CAT[0];
  const colorA = getColorMeta(cfg.paint.a);
  const colorB = getColorMeta(cfg.paint.b);
  const paintMode = PAINT_MODES.find((p) => p.id === cfg.paint.mode) || PAINT_MODES[0];
  const wheel = WHEEL_CAT.find((w) => w.id === cfg.wheels.style) || WHEEL_CAT[0];
  const driver = DRIVERS.find((d) => d.id === cfg.driver) || DRIVERS[0];
  const scenario = SCENARIOS.find((s) => s.id === cfg.scenario) || SCENARIOS[0];
  const decals = cfg.decals
    .map((id) => DECAL_CAT.find((d) => d.id === id)?.label)
    .filter(Boolean) as string[];
  const accs = cfg.acc
    .map((id) => ACC_CAT.find((a) => a.id === id)?.label)
    .filter(Boolean) as string[];
  const raceIncluded = cfg.raceMode !== 'solo';

  const colorPairPt = paintMode.b
    ? `${colorA.label} e ${colorB.label}`
    : colorA.label;
  const colorPairEn = paintMode.b
    ? `${colorA.labelEn} & ${colorB.labelEn}`
    : colorA.labelEn;

  const modelPt = body.label;
  const modelEn = body.labelEn;
  const raceHookPt = raceIncluded ? ' + CORRIDA FINAL na Ponte!' : ' com Buzina e Faróis!';
  const raceHookEn = raceIncluded ? ' + FINAL RACE on the Bridge!' : ' with Horn & Headlights!';

  const titlesPt = [
    `Montando o ${modelPt} ${colorPairPt} na ${scenario.label}${raceHookPt} | Desenho Infantil`,
    `${driver.emoji} ${driver.label} Montou um ${modelPt} ${colorA.label}! ${raceIncluded ? 'Quem Vai Vencer?' : 'Vem Ver!'}`,
    `Como Montar ${modelPt} de Massinha ${colorPairPt} (${scenario.label}) — Aprendendo Cores e Formas!`,
    `${modelPt} ${colorA.label} nº ${cfg.final.number}: Montagem + Test Drive na ${scenario.label}!`,
  ];

  const titlesEn = [
    `Building a ${colorPairEn} ${modelEn} in ${scenario.labelEn}${raceHookEn} | Kids Car Cartoon`,
    `${driver.emoji} ${driver.labelEn} Builds a ${colorA.labelEn} ${modelEn}! ${raceIncluded ? 'Who Wins?' : 'Watch Now!'}`,
    `Clay Art ${colorPairEn} ${modelEn} Assembly (${scenario.labelEn}) — Learn Colors & Vehicles!`,
  ];

  const titles =
    lang === 'en'
      ? titlesEn
      : lang === 'bi'
        ? [titlesPt[0], titlesEn[0], titlesPt[1], titlesEn[1]]
        : titlesPt;

  // Dynamic YouTube chapters scaled to video duration
  const marks: [number, string, string][] = [
    [0, 'Abertura do Estúdio', 'Studio Intro'],
    [0.08, 'Montando o Chassi e Suspensão', 'Chassis & Suspension'],
    [0.2, `Encaixando a Carroceria (${modelPt})`, `${modelEn} Body`],
    [0.32, `Rodas ${wheel.label} Coloridas`, 'Detailed Wheels'],
    [0.44, 'Para-choques e Acessórios', 'Bumpers & Accessories'],
    [0.56, `Pintura ${colorPairPt}`, `Painting ${colorPairEn}`],
    [0.66, `Adesivos em Pé + ${driver.label}`, `Stickers & ${driver.labelEn}`],
    [0.74, 'Faróis Acesos e Buzina BI-BII!', 'Headlights & Horn Reveal'],
    [0.82, raceIncluded ? `Corrida Final na ${scenario.label}!` : `Test Drive na ${scenario.label}!`, raceIncluded ? `Final Race — ${scenario.labelEn}!` : `Test Drive — ${scenario.labelEn}!`],
  ];

  const chapters = marks.map(([pct, ptLabel, enLabel]) => {
    const label = lang === 'en' ? enLabel : ptLabel;
    return `${fmtTime(pct * durationSec)} ${label}`;
  });

  const hashtagsPt = [
    '#CarrinhosParaCrianças',
    `#${modelPt.replace(/[^a-zA-Z0-9]/g, '')}`,
    `#Cor${colorA.label.split(' ')[0].replace(/[^a-zA-ZÀ-ú]/g, '')}`,
    `#${scenario.label.split(' ')[0].replace(/[^a-zA-ZÀ-ú]/g, '')}`,
    '#DesenhoInfantil',
    '#MontandoCarrinhos',
    '#CanalKids',
    raceIncluded ? '#CorridaDeCarros' : '#AprendendoCores',
  ];

  const hashtagsEn = [
    '#CarsForKids',
    `#${modelEn.replace(/[^a-zA-Z0-9]/g, '')}`,
    `#${colorA.labelEn.replace(/[^a-zA-Z0-9]/g, '')}Car`,
    `#${scenario.labelEn.replace(/[^a-zA-Z0-9]/g, '')}`,
    '#KidsCartoon',
    '#LearnColors',
    '#ToyCars',
    '#ClayAnimation',
  ];

  const hashtags = (lang === 'en' ? hashtagsEn : lang === 'bi' ? [...hashtagsPt.slice(0, 5), ...hashtagsEn.slice(0, 4)] : hashtagsPt).join(' ');

  const rawTagsPt = [
    `montando ${modelPt.toLowerCase()}`,
    `carrinho ${colorA.label.toLowerCase()}`,
    `${modelPt.toLowerCase()} ${colorPairPt.toLowerCase()}`,
    `desenho de carrinho para criancas`,
    `aprendendo as cores com carrinhos`,
    `carrinhos de massinha`,
    `video infantil ${scenario.label.toLowerCase()}`,
    `${driver.label.toLowerCase()} dirigindo`,
    `test drive infantil`,
    `buzina e farol de carrinho`,
    raceIncluded ? `corrida de carrinhos na ponte` : `montagem de carros kids`,
    `canal kids carros`,
    `brinquedos educativos`,
    ...decals.map((d) => `carrinho ${d.toLowerCase()}`),
  ];

  const rawTagsEn = [
    `${colorA.labelEn.toLowerCase()} ${modelEn.toLowerCase()}`,
    `building ${modelEn.toLowerCase()} for kids`,
    `learn colors with cars`,
    `clay car animation`,
    `kids car ${scenario.labelEn.toLowerCase()}`,
    `toy cars cartoon`,
    `car assembly for toddlers`,
    raceIncluded ? `kids car race bridge` : `car horn headlights`,
    `${driver.labelEn.toLowerCase()} driver`,
  ];

  const pool =
    lang === 'en' ? rawTagsEn : lang === 'bi' ? [...rawTagsPt, ...rawTagsEn] : rawTagsPt;

  // Enforce YouTube's strict 500-character tag limit cleanly
  const selectedTags: string[] = [];
  let len = 0;
  for (const tag of pool) {
    const clean = tag.replace(/,/g, '').trim();
    const addLen = clean.length + (selectedTags.length > 0 ? 2 : 0);
    if (len + addLen > 490) break;
    selectedTags.push(clean);
    len += addLen;
  }
  const tags = selectedTags.join(', ');

  const descPt = `${driver.emoji} Hoje no Radical Car Studio vamos montar um incrível ${modelPt} ${colorPairPt} (nº ${cfg.final.number}) com o motorista ${driver.label}!

Neste episódio super divertido na ${scenario.label}, as crianças aprendem cores, formas e partes do carrinho — com vidros translúcidos brilhantes, portas desenhadas, rodas ${wheel.label.toLowerCase()} com raios coloridos e parafuso central, buzina BI-BII e faróis acesos na revelação!${raceIncluded ? `\n\n🏁 NO FINAL TEM CORRIDA CONTRA O RIVAL! Será que o ${modelPt} ${colorA.label} vence na ponte arco-íris?` : ''}

🔧 PEÇAS DESTE EPISÓDIO:
• Modelo: ${modelPt}
• Pintura: ${paintMode.label} (${colorPairPt})
• Rodas: ${wheel.label} (${Math.round(cfg.wheels.size * 100)}%)
• Motorista: ${driver.label}
• Cenário: ${scenario.label}
${accs.length ? `• Acessórios: ${accs.join(', ')}\n` : ''}${decals.length ? `• Adesivos: ${decals.join(', ')}\n` : ''}
⏱️ CAPÍTULOS DO VÍDEO:
${chapters.join('\n')}

👍 Curtiu o carrinho? Deixe o like, se inscreva no canal e comente qual cor e cenário você quer no próximo episódio!

${hashtags}`;

  const descEn = `${driver.emoji} Today at Radical Car Studio we build an awesome ${colorPairEn} ${modelEn} (#${cfg.final.number}) driven by ${driver.labelEn}!

Set in ${scenario.labelEn}, kids learn colors, vehicle parts, and counting — featuring glossy translucent windows, real drawn doors, ${wheel.label.toLowerCase()} spinning rims, a glowing headlight & horn reveal!${raceIncluded ? `\n\n🏁 Watch the exciting FINAL RACE over the rainbow bridge!` : ''}

⏱️ CHAPTERS:
${chapters.join('\n')}

${hashtags}`;

  const description = lang === 'en' ? descEn : lang === 'bi' ? `${descPt}\n\n---\n\n${descEn}` : descPt;

  const thumbnailText = raceIncluded
    ? (lang === 'en' ? 'WHO WINS?' : 'QUEM VENCE?')
    : `${colorA.label.split(' ')[0].toUpperCase()}!`;

  const thumbnailTip = `Use fundo ${scenario.id === 'christmas' ? 'azul-escuro com luzes amarelas' : scenario.id === 'snow' ? 'azul-gelo bem claro' : scenario.id === 'beach' ? 'azul-turquesa e areia dourada' : 'céu azul vibrante'} para destacar o ${modelPt} ${colorA.label}. Mostre o motorista ${driver.label} acenando e texto curto em amarelo/branco com borda escura: "${thumbnailText}".`;

  return {
    modelPt,
    modelEn,
    colorAPt: colorA.label,
    colorAEn: colorA.labelEn,
    colorBPt: colorB.label,
    colorBEn: colorB.labelEn,
    scenarioPt: scenario.label,
    scenarioEn: scenario.labelEn,
    driverPt: driver.label,
    driverEn: driver.labelEn,
    paintModePt: paintMode.label,
    raceIncluded,
    titles,
    description,
    tags,
    tagsLength: tags.length,
    hashtags,
    thumbnailText,
    thumbnailTip,
    chapters,
  };
}
