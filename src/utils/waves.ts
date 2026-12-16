import {
  Brick,
  BrickType,
  BrickArchitectureRole,
  PowerUpType,
  BossEntity,
  CambodiaLandmarkId,
} from '../types/game';

const PALETTE = {
  cyan: { color: '#00f0ff', glow: 'rgba(0, 240, 255, 0.85)' },
  pink: { color: '#ff2e7a', glow: 'rgba(255, 46, 122, 0.85)' },
  green: { color: '#39ff14', glow: 'rgba(57, 255, 20, 0.85)' },
  yellow: { color: '#f5c542', glow: 'rgba(245, 197, 66, 0.9)' },
  purple: { color: '#bc13fe', glow: 'rgba(188, 19, 254, 0.85)' },
  orange: { color: '#ff6b1a', glow: 'rgba(255, 107, 26, 0.85)' },
  red: { color: '#ff1e42', glow: 'rgba(255, 30, 66, 0.85)' },
  gold: { color: '#ffd700', glow: 'rgba(255, 215, 0, 0.95)' },
  relic: { color: '#ffb800', glow: 'rgba(255, 198, 45, 0.98)' },
  armored: { color: '#e2d9c8', glow: 'rgba(245, 226, 190, 0.85)' },
  phase: { color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.9)' },
};

export interface WaveMeta {
  title: string;
  subtitle: string;
  landmarkId: CambodiaLandmarkId;
  landmarkLabel: string;
  isBoss: boolean;
}

const LANDMARK_CYCLE: Array<{
  landmarkId: CambodiaLandmarkId;
  landmarkLabel: string;
  titlePrefix: string;
  subtitle: string;
}> = [
  {
    landmarkId: 'angkorWat',
    landmarkLabel: 'ANGKOR WAT',
    titlePrefix: 'ANGKOR WAT PRANG',
    subtitle: 'SIEM REAP • FIVE LOTUS TOWERS & SACRED MOAT',
  },
  {
    landmarkId: 'bayon',
    landmarkLabel: 'BAYON TEMPLE',
    titlePrefix: 'BAYON SANCTUARY',
    subtitle: 'ANGKOR THOM • GUARDIAN STONE TOWERS',
  },
  {
    landmarkId: 'independence',
    landmarkLabel: 'VIMEAN EKAREACH',
    titlePrefix: 'INDEPENDENCE MONUMENT',
    subtitle: 'PHNOM PENH • LOTUS STUPA & CRIMSON LANTERNS',
  },
  {
    landmarkId: 'royalPalace',
    landmarkLabel: 'ROYAL PALACE',
    titlePrefix: 'ROYAL PALACE SPIRES',
    subtitle: 'CHAKTOMUK • GILDED THRONE HALL PAVILION',
  },
  {
    landmarkId: 'phnomPenh',
    landmarkLabel: 'PHNOM PENH SKYLINE',
    titlePrefix: 'MEKONG SKYLINE TOWERS',
    subtitle: 'VATTANAC DRAGON TOWER & MODERN CITADEL',
  },
  {
    landmarkId: 'banteaySrei',
    landmarkLabel: 'BANTEAY SREI',
    titlePrefix: 'BANTEAY SREI CITADEL',
    subtitle: 'PINK SANDSTONE • CARVED KHMER SANCTUARY',
  },
];

export function isBossWave(wave: number): boolean {
  return wave % 5 === 0;
}

function getNonBossStageIndex(wave: number): number {
  const bossesBefore = Math.floor((wave - 1) / 5);
  return Math.max(0, wave - 1 - bossesBefore) % LANDMARK_CYCLE.length;
}

export function getWaveTitle(wave: number): WaveMeta {
  if (isBossWave(wave)) {
    const bossNum = Math.floor(wave / 5);
    return {
      title: `WARNING // ANGKOR GUARDIAN MK-${bossNum}`,
      subtitle: 'FOUR-FACED BAYON SENTINEL AWAKENED',
      landmarkId: 'angkorGuardian',
      landmarkLabel: 'ANGKOR SANCTUM',
      isBoss: true,
    };
  }

  const stage = LANDMARK_CYCLE[getNonBossStageIndex(wave)];
  const waveTag = wave < 10 ? `0${wave}` : `${wave}`;
  return {
    title: `WAVE ${waveTag} // ${stage.titlePrefix}`,
    subtitle: stage.subtitle,
    landmarkId: stage.landmarkId,
    landmarkLabel: stage.landmarkLabel,
    isBoss: false,
  };
}

export function getWaveLandmark(wave: number): CambodiaLandmarkId {
  return getWaveTitle(wave).landmarkId;
}

export const BOSS_WAVE_TOP_OFFSET = 190;

export function generateBricksForWave(wave: number, canvasWidth: number, topOffset = 100): Brick[] {
  const bricks: Brick[] = [];

  // Wave 5, 10, etc. are Boss waves: Khmer temple gateway pillars flank the Guardian Boss
  if (isBossWave(wave)) {
    const bossPerimeterCols = 8;
    const padding = 8;
    const arenaMargin = 30;
    const usableWidth = canvasWidth - arenaMargin * 2;
    const brickWidth = (usableWidth - (bossPerimeterCols - 1) * padding) / bossPerimeterCols;
    const brickHeight = 18;

    for (let c = 0; c < bossPerimeterCols; c++) {
      if (c === 3 || c === 4) continue; // Temple archway gap for Angkor Guardian Boss
      const x = arenaMargin + c * (brickWidth + padding);
      const y = topOffset;
      const isOuterSpire = c === 0 || c === bossPerimeterCols - 1;
      bricks.push({
        id: `boss-guard-${c}`,
        x,
        y,
        width: brickWidth,
        height: brickHeight,
        type: 'armored',
        hitsRequired: 2,
        currentHits: 0,
        color: isOuterSpire ? PALETTE.yellow.color : PALETTE.armored.color,
        glowColor: isOuterSpire ? PALETTE.yellow.glow : PALETTE.armored.glow,
        scoreValue: 200,
        architecturalRole: isOuterSpire ? 'spire' : 'gate',
      });
    }
    return bricks;
  }

  const stageIdx = getNonBossStageIndex(wave);
  const padding = 6;
  const marginTop = topOffset;
  const brickHeight = 22;

  let cols = 11;
  let grid: string[] = [];

  switch (stageIdx) {
    case 0: // Angkor Wat 5-Tower Lotus Silhouette & Reflection Moat
      cols = 11;
      grid = [
        '     R     ',
        '    YYY    ',
        '  Y YYY Y  ',
        ' YYYYYYYYY ',
        'Y A ERE A Y',
        'YYYY B YYYY',
        'CCCCCCCCCCC',
      ];
      break;

    case 1: // Bayon Temple Towers & Smiling Stone Galleries
      cols = 11;
      grid = [
        '  R  R  R  ',
        ' YYY Y YYY ',
        ' AAA Y AAA ',
        ' YEE R EEY ',
        ' GGGGGGGGG ',
        '  A S S A  ',
        ' CCCCCCCCC ',
      ];
      break;

    case 2: // Independence Monument (Vimean Ekareach) Tiered Lotus Stupa
      cols = 11;
      grid = [
        '     R     ',
        '    PPP    ',
        '   PYEYP   ',
        '  PP A PP  ',
        ' PPP E PPP ',
        '  AA R AA  ',
        ' YYYYYYYYY ',
        '  C  B  C  ',
      ];
      break;

    case 3: // Royal Palace Soaring Multi-Tiered Roofs & Nagas
      cols = 11;
      grid = [
        '     R     ',
        '   Y Y Y   ',
        '  YYYYYYY  ',
        ' S A E A S ',
        'PYYYYYYYYYP',
        ' AA  B  AA ',
        ' GGGGGGGGG ',
      ];
      break;

    case 4: // Phnom Penh Skyline (Vattanac Dragon Tower + Canadia + Mekong Towers)
      cols = 11;
      grid = [
        '  R        ',
        ' CC   R    ',
        ' CCC  YY  A',
        ' CCA PYY AA',
        'CEEA PYYEGA',
        'CAAA PYYGGA',
        'CCSS BBBGGG',
      ];
      break;

    default: // Banteay Srei Pink Sandstone Citadel
      cols = 11;
      grid = [
        ' P   R   P ',
        'PPP AAA PPP',
        ' S E B E S ',
        'PPYYYYYYYPP',
        ' A S R S A ',
        'PPPPPPPPPPP',
      ];
      break;
  }

  const rows = grid.length;
  const arenaMargin = 22;
  const usableWidth = canvasWidth - arenaMargin * 2;
  const brickWidth = (usableWidth - (cols - 1) * padding) / cols;

  const powerUpTypes: PowerUpType[] = ['multiball', 'widePaddle', 'slowMotion', 'laser', 'life', 'shield'];

  for (let r = 0; r < rows; r++) {
    const rowStr = grid[r];
    for (let c = 0; c < rowStr.length; c++) {
      if (c >= cols) continue;
      const char = rowStr[c];
      if (char === ' ') continue;

      let type: BrickType = 'normal';
      let hits = 1;
      let color = PALETTE.cyan.color;
      let glow = PALETTE.cyan.glow;
      let score = 100;
      let powerUp: PowerUpType | undefined = undefined;
      let isPhased = false;
      let shardsDrop = 1;
      let architecturalRole: BrickArchitectureRole | undefined = undefined;

      // Determine subtle architectural carving role from row & character
      if (r === 0) architecturalRole = 'spire';
      else if (r <= 2) architecturalRole = 'roof';
      else if (r === rows - 1) architecturalRole = 'pillar';

      // Power-up chance
      if (Math.random() < 0.22) {
        powerUp = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
      }

      switch (char) {
        case 'C':
          type = 'normal';
          color = PALETTE.cyan.color;
          glow = PALETTE.cyan.glow;
          score = 100;
          break;
        case 'P':
          type = 'normal';
          color = PALETTE.pink.color;
          glow = PALETTE.pink.glow;
          score = 120;
          break;
        case 'G':
          type = 'normal';
          color = PALETTE.green.color;
          glow = PALETTE.green.glow;
          score = 140;
          break;
        case 'Y':
          type = 'normal';
          color = PALETTE.yellow.color;
          glow = PALETTE.yellow.glow;
          score = 150;
          architecturalRole = r <= 2 ? 'spire' : 'tower';
          break;
        case 'A': // Carved Khmer Sandstone Armored Block (3 HP)
          type = 'armored';
          hits = 3;
          color = PALETTE.armored.color;
          glow = PALETTE.armored.glow;
          score = 300;
          shardsDrop = 3;
          architecturalRole = 'gate';
          break;
        case 'E': // Festive Lantern / Explosive Core
          type = 'explosive';
          color = PALETTE.red.color;
          glow = PALETTE.red.glow;
          score = 250;
          shardsDrop = 2;
          break;
        case 'B': // Bonus Lotus Shrine Brick
          type = 'bonus';
          color = PALETTE.purple.color;
          glow = PALETTE.purple.glow;
          score = 500;
          powerUp = 'multiball';
          shardsDrop = 4;
          architecturalRole = 'gate';
          break;
        case 'S': // Phase / Guardian Shield Brick
          type = 'phase';
          color = PALETTE.phase.color;
          glow = PALETTE.phase.glow;
          score = 350;
          isPhased = true;
          shardsDrop = 3;
          architecturalRole = 'tower';
          break;
        case 'R': // Angkor Sacred Temple Relic (Golden Blessing)
          type = 'templeRelic';
          hits = wave === 1 ? 1 : 2;
          color = PALETTE.relic.color;
          glow = PALETTE.relic.glow;
          score = 450;
          shardsDrop = 5;
          architecturalRole = 'spire';
          if (!powerUp) {
            powerUp = Math.random() < 0.5 ? 'shield' : 'widePaddle';
          }
          break;
      }

      const x = arenaMargin + c * (brickWidth + padding);
      const y = marginTop + r * (brickHeight + padding);

      bricks.push({
        id: `brick-${wave}-${r}-${c}-${Math.random()}`,
        x,
        y,
        width: brickWidth,
        height: brickHeight,
        type,
        hitsRequired: hits,
        currentHits: 0,
        color,
        glowColor: glow,
        scoreValue: score,
        powerUpDrop: powerUp,
        isPhased,
        phaseTimer: Math.random() * 2,
        shardsDrop,
        architecturalRole,
      });
    }
  }

  // Patrolling Golden Apsara / Naga Carrier drone brick in wave >= 2
  if (wave >= 2 && Math.random() < 0.6) {
    const carrierWidth = 52;
    const carrierHeight = 20;
    bricks.push({
      id: `gold-carrier-${wave}-${Date.now()}`,
      x: arenaMargin + 20,
      // Patrol below the brick formation so the HUD never hides the carrier.
      y: marginTop + rows * (brickHeight + padding) + 6,
      width: carrierWidth,
      height: carrierHeight,
      type: 'goldCarrier',
      hitsRequired: 1,
      currentHits: 0,
      color: PALETTE.gold.color,
      glowColor: PALETTE.gold.glow,
      scoreValue: 1000,
      powerUpDrop: 'multiball',
      vx: 1.8,
      shardsDrop: 15,
      architecturalRole: 'spire',
    });
  }

  return bricks;
}

export function createBossForWave(wave: number, canvasWidth: number, topOffset = BOSS_WAVE_TOP_OFFSET): BossEntity {
  const bossNum = Math.floor(wave / 5);
  const baseHp = 120 + bossNum * 40;

  const width = 160;
  const height = 65;
  const x = (canvasWidth - width) / 2;
  const y = topOffset - 5;

  // 3 orbiting sacred relic shield nodes
  const shieldNodes = [
    { id: 'shield-0', angle: 0, radius: 95, hp: 12, maxHp: 12, color: '#f5b82e' },
    { id: 'shield-1', angle: (Math.PI * 2) / 3, radius: 95, hp: 12, maxHp: 12, color: '#00f0ff' },
    { id: 'shield-2', angle: (Math.PI * 4) / 3, radius: 95, hp: 12, maxHp: 12, color: '#ff2e7a' },
  ];

  return {
    id: `boss-wave-${wave}`,
    name: `ANGKOR GUARDIAN MK-${bossNum}`,
    x,
    y,
    width,
    height,
    hp: baseHp,
    maxHp: baseHp,
    phase: 1,
    vx: 1.8,
    color: '#f5b82e',
    laserWarningTimer: 3.5,
    laserFiringTimer: 0,
    laserX: x + width / 2,
    laserWidth: 32,
    attackCooldown: 2.8,
    shieldNodes,
  };
}
