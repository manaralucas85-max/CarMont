export type ChassisId = 'buggy' | 'monster' | 'race' | 'jeep' | 'pickup';
export type BodyId =
  | 'buggy'
  | 'monster'
  | 'sport'
  | 'jeep'
  | 'pickup'
  | 'futuristic'
  | 'rally'
  | 'race';
export type WheelStyleId =
  | 'monster'
  | 'offroad'
  | 'racing'
  | 'sport'
  | 'chrome'
  | 'color'
  | 'star'
  | 'glow';
export type PaintModeId =
  | 'single'
  | 'dual'
  | 'stripes'
  | 'gradient'
  | 'split'
  | 'hood'
  | 'roof';
export type BumperKey = 'front' | 'rear' | 'sides' | 'grille' | 'rollbar' | 'guards';
export type FrontBumperStyle = 'bar' | 'blade' | 'tube';
export type AccessoryId =
  | 'spoiler'
  | 'exhaust'
  | 'intake'
  | 'lightbar'
  | 'led'
  | 'siren'
  | 'antenna'
  | 'rack'
  | 'tanks'
  | 'badges'
  | 'flags';
export type DecalId =
  | 'flames'
  | 'bolt'
  | 'stars'
  | 'skull'
  | 'dino'
  | 'shark'
  | 'rocket'
  | 'number'
  | 'speed'
  | 'eyes'
  | 'smile'
  | 'buddy';
export type DriverId = 'dino' | 'bear' | 'cat' | 'chick' | 'racer';
export type ScenarioId = 'city' | 'beach' | 'snow' | 'christmas';
export type RaceMode = 'auto' | 'race' | 'solo';
export type TabId =
  | 'chassis'
  | 'body'
  | 'wheels'
  | 'bumpers'
  | 'accessories'
  | 'colors'
  | 'decals'
  | 'final';

export interface ColorDef {
  id: string;
  label: string;
  labelEn: string;
  hex: string;
}

export interface CarConfig {
  chassis: ChassisId;
  body: BodyId;
  wheels: {
    style: WheelStyleId;
    size: number;
    rim: string;
    spoke: string;
    tire: string;
  };
  bumpers: {
    front: boolean;
    rear: boolean;
    sides: boolean;
    grille: boolean;
    rollbar: boolean;
    guards: boolean;
    frontStyle: FrontBumperStyle;
    color: string;
  };
  acc: AccessoryId[];
  paint: {
    mode: PaintModeId;
    a: string;
    b: string;
  };
  decals: DecalId[];
  decalLockUpright: boolean;
  decalFlip180: boolean;
  driver: DriverId;
  scenario: ScenarioId;
  raceMode: RaceMode;
  final: {
    shine: boolean;
    lights: boolean;
    fx: boolean;
    flag: boolean;
    name: string;
    number: string;
  };
  lift: number;
}

export interface SavedVersion {
  id: string;
  name: string;
  cfg: CarConfig;
  createdAt: number;
}

export interface SavedEpisode {
  id: string;
  title: string;
  modelName: string;
  colorLabel: string;
  scenarioLabel: string;
  raceActive: boolean;
  tags: string;
  createdAt: number;
}

export interface ModelPreset {
  id: string;
  name: string;
  tag: string;
  cat: 'monster' | 'corrida' | 'aventura' | 'futuro';
  cfg: CarConfig;
}

export const PAL = {
  cream: '#FFF6E9',
  paper: '#FFFDF7',
  ink: '#33272A',
  ink2: '#5A4A4E',
  turq: '#12B5B0',
  turqL: '#1FC8C8',
  red: '#F0453A',
  yellow: '#FFC93C',
  orange: '#FF8A3D',
  lime: '#8FE03A',
  blue: '#2E7BFF',
  pink: '#FF6FB5',
  purple: '#9B5DE5',
  green: '#3BB273',
  amber: '#FFB020',
  danger: '#E5484D',
};

export const COLORS12: ColorDef[] = [
  { id: 'ferrari', label: 'Vermelho Ferrari', labelEn: 'Ferrari Red', hex: '#E8262D' },
  { id: 'electric', label: 'Azul Elétrico', labelEn: 'Electric Blue', hex: '#2E7BFF' },
  { id: 'neon', label: 'Amarelo Neon', labelEn: 'Neon Yellow', hex: '#FFE03A' },
  { id: 'lime', label: 'Verde Limão', labelEn: 'Lime Green', hex: '#8FE03A' },
  { id: 'orange', label: 'Laranja', labelEn: 'Orange', hex: '#FF8A3D' },
  { id: 'pink', label: 'Rosa Pink', labelEn: 'Hot Pink', hex: '#FF6FB5' },
  { id: 'purple', label: 'Roxo', labelEn: 'Purple', hex: '#9B5DE5' },
  { id: 'black', label: 'Preto', labelEn: 'Black', hex: '#3A3A42' },
  { id: 'white', label: 'Branco', labelEn: 'White', hex: '#FFF8F0' },
  { id: 'silver', label: 'Prata', labelEn: 'Silver', hex: '#C9CFD8' },
  { id: 'gold', label: 'Dourado', labelEn: 'Gold', hex: '#F2C14E' },
  { id: 'turquoise', label: 'Turquesa', labelEn: 'Turquoise', hex: '#1FC8C8' },
];

export const PAINT_MODES: { id: PaintModeId; label: string; labelEn: string; b: boolean }[] = [
  { id: 'single', label: 'Uma Cor', labelEn: 'Solid Color', b: false },
  { id: 'dual', label: 'Duas Cores', labelEn: 'Two-Tone', b: true },
  { id: 'stripes', label: 'Faixas Laterais', labelEn: 'Side Stripes', b: true },
  { id: 'gradient', label: 'Gradiente', labelEn: 'Gradient', b: true },
  { id: 'split', label: 'Pintura Dividida', labelEn: 'Split Paint', b: true },
  { id: 'hood', label: 'Capô Diferente', labelEn: 'Contrast Hood', b: true },
  { id: 'roof', label: 'Teto Diferente', labelEn: 'Contrast Roof', b: true },
];

export const CHASSIS_CAT: { id: ChassisId; label: string; emoji: string }[] = [
  { id: 'buggy', label: 'Chassi de Buggy', emoji: '🛺' },
  { id: 'monster', label: 'Chassi Monster Truck', emoji: '🛻' },
  { id: 'race', label: 'Chassi de Corrida', emoji: '🏎️' },
  { id: 'jeep', label: 'Chassi de Jipe Radical', emoji: '🚙' },
  { id: 'pickup', label: 'Chassi de Caminhonete', emoji: '🛻' },
];

export const BODY_CAT: { id: BodyId; label: string; labelEn: string; emoji: string }[] = [
  { id: 'buggy', label: 'Buggy', labelEn: 'Buggy', emoji: '🛺' },
  { id: 'monster', label: 'Monster Truck', labelEn: 'Monster Truck', emoji: '🛻' },
  { id: 'sport', label: 'Carro Esportivo', labelEn: 'Sports Car', emoji: '🏎️' },
  { id: 'jeep', label: 'Jipe Off-Road', labelEn: 'Off-Road Jeep', emoji: '🚙' },
  { id: 'pickup', label: 'Caminhonete', labelEn: 'Pickup Truck', emoji: '🛻' },
  { id: 'futuristic', label: 'Carro Futurista', labelEn: 'Futuristic Car', emoji: '🛸' },
  { id: 'rally', label: 'Carro de Rally', labelEn: 'Rally Car', emoji: '🚗' },
  { id: 'race', label: 'Carro de Corrida', labelEn: 'Race Car', emoji: '🏁' },
];

export const WHEEL_CAT: { id: WheelStyleId; label: string; emoji: string }[] = [
  { id: 'monster', label: 'Pneus Gigantes', emoji: '🛞' },
  { id: 'offroad', label: 'Pneus Off-Road', emoji: '🛞' },
  { id: 'racing', label: 'Pneus de Corrida', emoji: '🛞' },
  { id: 'sport', label: 'Rodas Esportivas', emoji: '🛞' },
  { id: 'chrome', label: 'Rodas Cromadas', emoji: '✨' },
  { id: 'color', label: 'Rodas Coloridas', emoji: '🌈' },
  { id: 'star', label: 'Rodas Estrela', emoji: '⭐' },
  { id: 'glow', label: 'Rodas Luminosas', emoji: '💡' },
];

export const BUMPER_CAT: { id: BumperKey; label: string; emoji: string }[] = [
  { id: 'front', label: 'Para-choque Dianteiro', emoji: '🛡️' },
  { id: 'rear', label: 'Para-choque Traseiro', emoji: '🛡️' },
  { id: 'sides', label: 'Proteções Laterais', emoji: '🪵' },
  { id: 'grille', label: 'Grade Protetora', emoji: '🥅' },
  { id: 'rollbar', label: 'Santo-Antônio', emoji: '🌈' },
  { id: 'guards', label: 'Protetores de Rodas', emoji: '🌙' },
];

export const ACC_CAT: { id: AccessoryId; label: string; emoji: string }[] = [
  { id: 'spoiler', label: 'Aerofólio Gigante', emoji: '🪽' },
  { id: 'exhaust', label: 'Escapamento Duplo', emoji: '💨' },
  { id: 'intake', label: 'Entrada de Ar', emoji: '🌀' },
  { id: 'lightbar', label: 'Faróis Extras', emoji: '🔦' },
  { id: 'led', label: 'Luzes de LED', emoji: '💡' },
  { id: 'siren', label: 'Sirene Decorativa', emoji: '🚨' },
  { id: 'antenna', label: 'Antena', emoji: '📡' },
  { id: 'rack', label: 'Bagageiro', emoji: '🧳' },
  { id: 'tanks', label: 'Tanques Decorativos', emoji: '🛢️' },
  { id: 'badges', label: 'Adesivos Mini', emoji: '🔘' },
  { id: 'flags', label: 'Bandeirinhas', emoji: '🎏' },
];

export const DECAL_CAT: { id: DecalId; label: string; emoji: string }[] = [
  { id: 'flames', label: 'Chamas', emoji: '🔥' },
  { id: 'bolt', label: 'Raios', emoji: '⚡' },
  { id: 'stars', label: 'Estrelas', emoji: '⭐' },
  { id: 'skull', label: 'Caveirinha', emoji: '💀' },
  { id: 'dino', label: 'Dinossauro', emoji: '🦖' },
  { id: 'shark', label: 'Tubarão', emoji: '🦈' },
  { id: 'rocket', label: 'Foguete', emoji: '🚀' },
  { id: 'number', label: 'Número de Corrida', emoji: '🔢' },
  { id: 'speed', label: 'Velocidade', emoji: '💨' },
  { id: 'eyes', label: 'Olhos Divertidos', emoji: '👀' },
  { id: 'smile', label: 'Sorrisão', emoji: '😄' },
  { id: 'buddy', label: 'Personagem', emoji: '🐙' },
];

export const DRIVERS: {
  id: DriverId;
  label: string;
  labelEn: string;
  emoji: string;
  skin: string;
  accent: string;
}[] = [
  { id: 'dino', label: 'Dinozinho', labelEn: 'Baby Dino', emoji: '🦖', skin: '#67D15A', accent: '#FFC93C' },
  { id: 'bear', label: 'Ursinho', labelEn: 'Teddy Bear', emoji: '🐻', skin: '#C88E5B', accent: '#F0453A' },
  { id: 'cat', label: 'Gatinho', labelEn: 'Kitty', emoji: '🐱', skin: '#FFB570', accent: '#FF6FB5' },
  { id: 'chick', label: 'Pintinho', labelEn: 'Chicky', emoji: '🐥', skin: '#FFE047', accent: '#FF8A3D' },
  { id: 'racer', label: 'Piloto Estrela', labelEn: 'Star Racer', emoji: '🧑‍🚀', skin: '#FFE0BD', accent: '#2E7BFF' },
];

export const SCENARIOS: {
  id: ScenarioId;
  label: string;
  labelEn: string;
  emoji: string;
  sky: string;
  accent: string;
  desc: string;
}[] = [
  {
    id: 'city',
    label: 'Cidade Colorida',
    labelEn: 'Sunny City',
    emoji: '🏙️',
    sky: '#BEEBFF',
    accent: '#2E7BFF',
    desc: 'Prédios fofos, semáforos, nuvens e pista larga!',
  },
  {
    id: 'beach',
    label: 'Praia Tropical',
    labelEn: 'Tropical Beach',
    emoji: '🏖️',
    sky: '#9EE8FF',
    accent: '#FF8A3D',
    desc: 'Areia dourada, mar brilhante, coqueiros e guarda-sóis!',
  },
  {
    id: 'snow',
    label: 'Neve Polar',
    labelEn: 'Snowy Peaks',
    emoji: '❄️',
    sky: '#D8EEFF',
    accent: '#1FC8C8',
    desc: 'Flocos caindo, boneco de neve, pinheiros e cristais!',
  },
  {
    id: 'christmas',
    label: 'Natal Mágico',
    labelEn: 'Magical Christmas',
    emoji: '🎄',
    sky: '#20315B',
    accent: '#E8262D',
    desc: 'Árvore iluminada, presentes, bengalas doces e pisca-pisca!',
  },
];

export const TABS: { id: TabId; label: string; color: string; emoji: string }[] = [
  { id: 'chassis', label: 'Chassi', color: '#8D6E63', emoji: '🦴' },
  { id: 'body', label: 'Carroceria', color: PAL.red, emoji: '🚗' },
  { id: 'wheels', label: 'Rodas', color: PAL.ink, emoji: '🛞' },
  { id: 'bumpers', label: 'Proteções', color: PAL.orange, emoji: '🛡️' },
  { id: 'accessories', label: 'Acessórios', color: PAL.purple, emoji: '🪽' },
  { id: 'colors', label: 'Cores', color: PAL.pink, emoji: '🎨' },
  { id: 'decals', label: 'Adesivos', color: PAL.blue, emoji: '⚡' },
  { id: 'final', label: 'Final', color: PAL.turq, emoji: '🏁' },
];

export const STEP_META = [
  { n: 1, title: 'Chassi', tab: 'chassis' as TabId, color: '#FF8A3D', desc: 'Escolha o esqueleto reforçado que segura o carrinho!', adds: ['Chassi', 'Suspensão', 'Eixos'] },
  { n: 2, title: 'Carroceria', tab: 'body' as TabId, color: '#F0453A', desc: 'Encaixe a carroceria com vidros translúcidos e portas!', adds: ['Carroceria', 'Vidros reais', 'Portas'] },
  { n: 3, title: 'Rodas', tab: 'wheels' as TabId, color: '#33272A', desc: '4 rodas com aros, raios coloridos e parafuso central!', adds: ['4 Rodas', 'Raios', 'Parafuso'] },
  { n: 4, title: 'Proteções', tab: 'bumpers' as TabId, color: '#9B5DE5', desc: 'Proteja com para-choques, grades e barras.', adds: ['Para-choques', 'Grades', 'Barras'] },
  { n: 5, title: 'Acessórios', tab: 'accessories' as TabId, color: '#FF6FB5', desc: 'Aerofólio, escapamento, sirene e luzes radicais!', adds: ['Aerofólio', 'Luzes', 'Extras'] },
  { n: 6, title: 'Pintura', tab: 'colors' as TabId, color: '#12B5B0', desc: 'Misture cores vibrantes de massinha à vontade!', adds: ['Cor principal', 'Detalhes', 'Faixas'] },
  { n: 7, title: 'Adesivos', tab: 'decals' as TabId, color: '#2E7BFF', desc: 'Adesivos travados sempre em pé, prontos para brilhar!', adds: ['Rostos em pé', 'Números', 'Chamas'] },
  { n: 8, title: 'Revelação', tab: 'final' as TabId, color: '#FFB020', desc: 'Motorista acenando, faróis acesos e buzina BI-BII!', adds: ['Motorista', 'Buzina', 'Faróis'] },
];

export function baseCfg(): CarConfig {
  return {
    chassis: 'monster',
    body: 'monster',
    wheels: {
      style: 'monster',
      size: 1.12,
      rim: '#FFC93C',
      spoke: '#FF8A3D',
      tire: '#2E2E36',
    },
    bumpers: {
      front: true,
      rear: false,
      sides: false,
      grille: true,
      rollbar: false,
      guards: true,
      frontStyle: 'bar',
      color: '#FF8A3D',
    },
    acc: ['spoiler', 'lightbar', 'exhaust'],
    paint: { mode: 'single', a: '#1FC8C8', b: '#FFC93C' },
    decals: ['bolt'],
    decalLockUpright: true,
    decalFlip180: false,
    driver: 'dino',
    scenario: 'city',
    raceMode: 'auto',
    final: {
      shine: true,
      lights: true,
      fx: true,
      flag: true,
      name: 'MONSTER TRUCK EXTREME',
      number: '7',
    },
    lift: 0,
  };
}

function mkModel(
  id: string,
  name: string,
  tag: string,
  cat: ModelPreset['cat'],
  o: {
    chassis?: ChassisId;
    body?: BodyId;
    lift?: number;
    wheels?: Partial<CarConfig['wheels']>;
    bumpers?: Partial<CarConfig['bumpers']>;
    acc?: AccessoryId[];
    paint?: Partial<CarConfig['paint']>;
    decals?: DecalId[];
    driver?: DriverId;
    scenario?: ScenarioId;
    final?: Partial<CarConfig['final']>;
  }
): ModelPreset {
  const c = baseCfg();
  if (o.chassis) c.chassis = o.chassis;
  if (o.body) c.body = o.body;
  if (o.lift !== undefined) c.lift = o.lift;
  if (o.wheels) Object.assign(c.wheels, o.wheels);
  if (o.bumpers) Object.assign(c.bumpers, o.bumpers);
  if (o.acc) c.acc = o.acc;
  if (o.paint) Object.assign(c.paint, o.paint);
  if (o.decals) c.decals = o.decals;
  if (o.driver) c.driver = o.driver;
  if (o.scenario) c.scenario = o.scenario;
  if (o.final) Object.assign(c.final, o.final);
  c.final.name = name;
  return { id, name, tag, cat, cfg: c };
}

export const MODELS: ModelPreset[] = [
  mkModel('monster-extreme', 'MONSTER TRUCK EXTREME', 'O gigante turquesa com rodas enormes e raios elétricos!', 'monster', {
    chassis: 'monster', body: 'monster', wheels: { style: 'monster', size: 1.12, rim: '#FFC93C', spoke: '#FF8A3D', tire: '#2E2E36' },
    bumpers: { front: true, grille: true, guards: true, frontStyle: 'bar', color: '#FF8A3D' },
    acc: ['spoiler', 'lightbar', 'exhaust'], paint: { mode: 'single', a: '#1FC8C8', b: '#FFC93C' },
    decals: ['bolt'], driver: 'dino', scenario: 'city', final: { number: '7' },
  }),
  mkModel('turbo-racing', 'TURBO RACING', 'Baixinho, vermelho e com faixas brancas de campeão.', 'corrida', {
    chassis: 'race', body: 'race', wheels: { style: 'racing', size: 0.95, rim: '#FFF8F0', spoke: '#E8262D' },
    bumpers: { front: true, grille: false, guards: false, frontStyle: 'blade', color: '#FFF8F0' },
    acc: ['spoiler', 'exhaust'], paint: { mode: 'stripes', a: '#E8262D', b: '#FFF8F0' },
    decals: ['number', 'speed'], driver: 'racer', scenario: 'city', final: { number: '23' }, lift: -0.04,
  }),
  mkModel('jungle-buggy', 'JUNGLE BUGGY', 'Explorador verde-limão pronto para a praia e aventura!', 'aventura', {
    chassis: 'buggy', body: 'buggy', wheels: { style: 'offroad', size: 1.08, rim: '#FFC93C', spoke: '#3A3A42' },
    bumpers: { front: true, rollbar: true, guards: false, grille: false, frontStyle: 'tube', color: '#3A3A42' },
    acc: ['lightbar', 'antenna', 'flags'], paint: { mode: 'dual', a: '#8FE03A', b: '#3A3A42' },
    decals: ['dino'], driver: 'dino', scenario: 'beach', final: { number: '12' },
  }),
  mkModel('fire-rocket', 'FIRE ROCKET', 'Um foguete vermelho-dourado sobre quatro rodas.', 'corrida', {
    chassis: 'race', body: 'sport', wheels: { style: 'sport', size: 0.96, rim: '#F2C14E', spoke: '#E8262D' },
    bumpers: { front: true, frontStyle: 'blade', grille: false, guards: false, color: '#F2C14E' },
    acc: ['spoiler', 'exhaust', 'intake'], paint: { mode: 'gradient', a: '#E8262D', b: '#F2C14E' },
    decals: ['rocket', 'flames'], driver: 'cat', scenario: 'beach', final: { number: '1' },
  }),
  mkModel('shark-attack', 'SHARK ATTACK', 'Azul elétrico com tubarão e olhinhos divertidos!', 'aventura', {
    chassis: 'jeep', body: 'futuristic', wheels: { style: 'glow', size: 1.0, rim: '#4DE3FF', spoke: '#2E7BFF' },
    bumpers: { front: true, frontStyle: 'blade', grille: false, guards: false, color: '#FFF8F0' },
    acc: ['spoiler', 'led'], paint: { mode: 'split', a: '#2E7BFF', b: '#FFF8F0' },
    decals: ['shark', 'eyes'], driver: 'bear', scenario: 'beach', final: { number: '55' },
  }),
  mkModel('dino-wheels', 'DINO WHEELS', 'Jipe roxo e verde com dinossauro a bordo. Rawr!', 'monster', {
    chassis: 'monster', body: 'jeep', wheels: { style: 'offroad', size: 1.15, rim: '#8FE03A', spoke: '#9B5DE5' },
    bumpers: { front: true, rollbar: true, guards: true, grille: true, frontStyle: 'bar', color: '#9B5DE5' },
    acc: ['lightbar', 'tanks'], paint: { mode: 'dual', a: '#8FE03A', b: '#9B5DE5' },
    decals: ['dino', 'stars'], driver: 'dino', scenario: 'city', final: { number: '88' },
  }),
  mkModel('rainbow-racer', 'RAINBOW RACER', 'Rally rosa-azul com estrelas e bandeirinhas!', 'corrida', {
    chassis: 'race', body: 'rally', wheels: { style: 'star', size: 1.0, rim: '#FFC93C', spoke: '#FF6FB5' },
    bumpers: { front: true, frontStyle: 'blade', grille: false, guards: false, color: '#FF6FB5' },
    acc: ['spoiler', 'flags', 'led'], paint: { mode: 'gradient', a: '#FF6FB5', b: '#2E7BFF' },
    decals: ['stars', 'number'], driver: 'cat', scenario: 'city', final: { number: '9' },
  }),
  mkModel('space-explorer', 'SPACE EXPLORER', 'Nave roxa cromada para explorar a neve estelar.', 'futuro', {
    chassis: 'jeep', body: 'futuristic', wheels: { style: 'chrome', size: 1.0, rim: '#C9CFD8', spoke: '#9B5DE5' },
    bumpers: { front: true, frontStyle: 'tube', grille: false, guards: false, color: '#C9CFD8' },
    acc: ['antenna', 'tanks', 'led', 'siren'], paint: { mode: 'gradient', a: '#9B5DE5', b: '#C9CFD8' },
    decals: ['rocket', 'stars'], driver: 'chick', scenario: 'snow', final: { number: '42' },
  }),
  mkModel('super-offroad', 'SUPER OFF-ROAD', 'Caminhonete laranja que encara qualquer pista!', 'aventura', {
    chassis: 'pickup', body: 'pickup', wheels: { style: 'offroad', size: 1.12, rim: '#FF8A3D', spoke: '#3A3A42' },
    bumpers: { front: true, rear: true, sides: true, guards: true, rollbar: true, grille: true, frontStyle: 'bar', color: '#3A3A42' },
    acc: ['rack', 'lightbar'], paint: { mode: 'hood', a: '#FF8A3D', b: '#3A3A42' },
    decals: ['speed'], driver: 'bear', scenario: 'city', final: { number: '21' },
  }),
  mkModel('lightning-speed', 'LIGHTNING SPEED', 'Amarelo neon com rodas-estrela e muita velocidade.', 'corrida', {
    chassis: 'race', body: 'sport', wheels: { style: 'star', size: 0.96, rim: '#FFE03A', spoke: '#3A3A42' },
    bumpers: { front: true, frontStyle: 'blade', grille: false, guards: false, color: '#3A3A42' },
    acc: ['spoiler', 'intake', 'exhaust'], paint: { mode: 'stripes', a: '#FFE03A', b: '#3A3A42' },
    decals: ['bolt', 'speed'], driver: 'chick', scenario: 'beach', final: { number: '99' },
  }),
  mkModel('pink-power', 'PINK POWER', 'Rally rosa sorridente com luzinhas e bandeirinhas.', 'aventura', {
    chassis: 'jeep', body: 'rally', wheels: { style: 'color', size: 1.0, rim: '#FF6FB5', spoke: '#FFF8F0' },
    bumpers: { front: true, frontStyle: 'tube', grille: false, guards: false, color: '#FFF8F0' },
    acc: ['flags', 'led', 'siren'], paint: { mode: 'dual', a: '#FF6FB5', b: '#FFF8F0' },
    decals: ['stars', 'smile', 'eyes'], driver: 'cat', scenario: 'city', final: { number: '3' },
  }),
  mkModel('natal-express', 'NATAL EXPRESS', 'Caminhonete festiva vermelha e verde para o Natal!', 'aventura', {
    chassis: 'pickup', body: 'pickup', wheels: { style: 'color', size: 1.08, rim: '#FFC93C', spoke: '#E8262D' },
    bumpers: { front: true, rear: true, rollbar: true, guards: true, grille: true, frontStyle: 'bar', color: '#FFC93C' },
    acc: ['rack', 'lightbar', 'flags'], paint: { mode: 'dual', a: '#E8262D', b: '#3BB273' },
    decals: ['stars', 'smile'], driver: 'bear', scenario: 'christmas', final: { number: '25' },
  }),
  mkModel('ice-machine', 'ICE MACHINE', 'Monster branco-azulado que brilha na neve polar!', 'monster', {
    chassis: 'monster', body: 'monster', wheels: { style: 'chrome', size: 1.16, rim: '#C9CFD8', spoke: '#2E7BFF' },
    bumpers: { front: true, grille: true, guards: true, frontStyle: 'tube', color: '#2E7BFF' },
    acc: ['lightbar', 'led'], paint: { mode: 'gradient', a: '#FFF8F0', b: '#2E7BFF' },
    decals: ['stars', 'speed'], driver: 'chick', scenario: 'snow', final: { number: '0' },
  }),
  mkModel('crazy-pickup', 'CRAZY PICKUP', 'Caminhonete maluca metade laranja, metade roxa!', 'aventura', {
    chassis: 'pickup', body: 'pickup', wheels: { style: 'color', size: 1.08, rim: '#8FE03A', spoke: '#9B5DE5' },
    bumpers: { front: true, rear: true, sides: true, frontStyle: 'bar', grille: false, guards: false, color: '#9B5DE5' },
    acc: ['siren', 'flags', 'exhaust', 'tanks'], paint: { mode: 'split', a: '#FF8A3D', b: '#9B5DE5' },
    decals: ['smile', 'eyes', 'buddy'], driver: 'dino', scenario: 'city', final: { number: '64' },
  }),
  mkModel('futuristic-x', 'FUTURISTIC X', 'Protótipo preto com neon turquesa do ano 3000.', 'futuro', {
    chassis: 'race', body: 'futuristic', wheels: { style: 'glow', size: 0.96, rim: '#1FC8C8', spoke: '#FFE03A' },
    bumpers: { front: true, frontStyle: 'blade', grille: false, guards: false, color: '#1FC8C8' },
    acc: ['led', 'spoiler', 'antenna'], paint: { mode: 'split', a: '#3A3A42', b: '#1FC8C8' },
    decals: ['rocket', 'speed'], driver: 'racer', scenario: 'christmas', final: { number: 'X' },
  }),
];

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
export const rndi = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

export function getColorMeta(hex: string): ColorDef {
  return COLORS12.find((c) => c.hex.toLowerCase() === hex.toLowerCase()) || {
    id: 'custom',
    label: hex,
    labelEn: hex,
    hex,
  };
}

export function randomCfg(preserveScenario = false, currentScenario: ScenarioId = 'city'): CarConfig {
  const c = baseCfg();
  const body = pick(BODY_CAT).id;
  c.body = body;
  const chMap: Record<BodyId, ChassisId> = {
    buggy: 'buggy',
    monster: 'monster',
    sport: 'race',
    jeep: 'jeep',
    pickup: 'pickup',
    futuristic: pick(['jeep', 'race']),
    rally: pick(['race', 'jeep']),
    race: 'race',
  };
  c.chassis = chMap[body];
  const wmap: Record<BodyId, WheelStyleId[]> = {
    buggy: ['offroad', 'sport'],
    monster: ['monster', 'offroad'],
    sport: ['sport', 'racing', 'star'],
    jeep: ['offroad', 'color'],
    pickup: ['offroad', 'color'],
    futuristic: ['glow', 'chrome'],
    rally: ['star', 'color', 'sport'],
    race: ['racing', 'sport'],
  };
  c.wheels.style = pick(wmap[body]);
  c.wheels.size = c.wheels.style === 'monster' ? 1.06 + Math.random() * 0.14 : 0.92 + Math.random() * 0.2;
  const pairs: [string, string][] = [
    ['#1FC8C8', '#FFC93C'],
    ['#E8262D', '#FFF8F0'],
    ['#2E7BFF', '#FFE03A'],
    ['#FF6FB5', '#9B5DE5'],
    ['#8FE03A', '#3A3A42'],
    ['#FF8A3D', '#2E7BFF'],
    ['#9B5DE5', '#1FC8C8'],
    ['#FFE03A', '#F0453A'],
    ['#3A3A42', '#1FC8C8'],
    ['#F2C14E', '#E8262D'],
  ];
  const pr = pick(pairs);
  c.paint.a = pr[0];
  c.paint.b = pr[1];
  c.paint.mode = pick(PAINT_MODES).id;
  c.wheels.rim = pick([pr[1], '#FFC93C', '#FFF8F0', '#1FC8C8']);
  c.wheels.spoke = pick([pr[0], '#FF8A3D', '#E8262D', '#2E7BFF', '#8FE03A']);
  c.bumpers.color = pick([pr[1], '#FF8A3D', '#3A3A42']);
  c.bumpers.front = true;
  c.bumpers.rear = Math.random() < 0.45;
  c.bumpers.sides = Math.random() < 0.3;
  c.bumpers.grille = Math.random() < 0.55;
  c.bumpers.rollbar = Math.random() < 0.35;
  c.bumpers.guards = Math.random() < 0.5;
  c.bumpers.frontStyle = pick(['bar', 'blade', 'tube']);
  const accPool = ACC_CAT.map((a) => a.id);
  c.acc = [];
  const nA = rndi(2, 4);
  while (c.acc.length < nA) {
    const a = pick(accPool);
    if (!c.acc.includes(a)) c.acc.push(a);
  }
  c.decals = [];
  const nD = rndi(1, 2);
  while (c.decals.length < nD) {
    const d = pick(DECAL_CAT).id;
    if (!c.decals.includes(d)) c.decals.push(d);
  }
  c.decalLockUpright = true;
  c.decalFlip180 = false;
  c.driver = pick(DRIVERS).id;
  c.scenario = preserveScenario ? currentScenario : pick(SCENARIOS).id;
  c.raceMode = 'auto';
  const bodyLabel = BODY_CAT.find((b) => b.id === body)?.label.toUpperCase() || 'CARRO';
  const adj = pick(['TURBO', 'RADICAL', 'VELOZ', 'MALUCO', 'SUPER', 'DOURADO', 'ESTELAR']);
  c.final.name = `${bodyLabel} ${adj}`.slice(0, 24);
  c.final.number = String(rndi(1, 99));
  c.final.lights = true;
  c.final.shine = true;
  c.final.fx = true;
  c.final.flag = Math.random() < 0.75;
  return c;
}

export function rivalCfgFromPlayer(player: CarConfig): CarConfig {
  const c = baseCfg();
  const bodyChoices: BodyId[] = ['sport', 'race', 'rally', 'monster', 'pickup', 'futuristic'].filter(
    (b) => b !== player.body
  ) as BodyId[];
  c.body = pick(bodyChoices);
  c.chassis = c.body === 'monster' ? 'monster' : c.body === 'pickup' ? 'pickup' : 'race';
  const colorChoices = ['#E8262D', '#2E7BFF', '#FF8A3D', '#9B5DE5', '#8FE03A', '#FF6FB5'].filter(
    (hex) => hex.toLowerCase() !== player.paint.a.toLowerCase()
  );
  c.paint.a = pick(colorChoices);
  c.paint.b = '#FFC93C';
  c.paint.mode = 'stripes';
  c.wheels.style = c.body === 'monster' ? 'monster' : 'sport';
  c.wheels.size = c.body === 'monster' ? 1.05 : 0.96;
  c.wheels.rim = '#FFC93C';
  c.wheels.spoke = '#FFF8F0';
  c.acc = ['spoiler', 'exhaust'];
  c.decals = ['number', 'bolt'];
  c.driver = pick(DRIVERS.filter((d) => d.id !== player.driver)).id;
  c.final.lights = true;
  c.final.shine = true;
  c.final.fx = false;
  c.final.flag = false;
  c.final.name = 'RIVAL TURBO';
  c.final.number = player.final.number === '99' ? '10' : '99';
  return c;
}
