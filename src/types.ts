export type GameState = 'INTRO' | 'MENU' | 'OPTIONS' | 'PLAYING' | 'GAMEOVER' | 'VICTORY' | 'LEVEL_SELECT' | 'GARAGE';

export type TankModel = 'BASIC' | 'DUAL' | 'FOUR' | 'EIGHT';

export interface TankUpgrades {
  damage: number;
  speed: number;
  cooldown: number;
  armor: number;
  autoFire: boolean;
  autoHeal: boolean;
  autoAim: boolean;
  autoFirePurchased: boolean;
  autoHealPurchased: boolean;
  autoAimPurchased: boolean;
}

export interface UserProfile {
  username: string;
  profilePic?: string;
  uid?: string;
}

export interface PlayerUpgrades {
  credits: number;
  unlockedTanks: TankModel[];
  selectedTank: TankModel;
  tankStats: Record<TankModel, TankUpgrades>;
  difficultyProgress: Record<Difficulty, number>;
  stageStars?: Record<string, number>;
  missions?: { id: string; title: string; target: number; progress: number; reward: number; claimed?: boolean }[];
  lastDailyMissionDate?: string;
  tankSkins?: Record<string, string>;
}

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface GameSettings {
  volume: number;
  quality: 'low' | 'medium' | 'high';
  joystickSize: number;
  joystickOpacity: number;
  joystickPosition: { x: number; y: number };
  fireButtonSize: number;
  fireButtonOpacity: number;
  fireButtonPosition: { x: number; y: number };
  tankAnchor: { x: number; y: number };
  difficulty: Difficulty;
  hapticIntensity: number;
  showMinimap?: boolean;
  aimAssist?: boolean;
  lowHpWarning?: boolean;
  musicEnabled?: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  x: number;
  y: number;
  rotation: number;
  health: number;
  maxHealth: number;
  type: 'player' | 'enemy' | 'factory' | 'bullet';
}

export interface Bullet extends Entity {
  ownerId: string;
  speed: number;
  range?: number;
  distanceTraveled?: number;
}

export type EnemyKind = 'NORMAL' | 'SNIPER' | 'RAMMER' | 'BOSS';

export interface Tank extends Entity {
  speed: number;
  cooldown: number;
  lastShot: number;
  barrelRotation?: number;
  lives?: number;
  isExitingFactory?: boolean;
  enemyKind?: EnemyKind;
}

export type TerrainType = 'GRASSLAND' | 'DESERT' | 'SNOW' | 'HILLS';

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'BUILDING' | 'TREE' | 'ROCK' | 'FRUIT_TREE' | 'BARREL' | 'MUD' | 'WALL' | 'SANDBAG';
  health: number;
  maxHealth: number;
}

export interface Factory extends Entity {
  productionTimer: number;
  productionInterval: number;
}

export interface Road {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  width: number;
}

export interface PowerUp {
  id: string;
  x: number;
  y: number;
  type: 'HEALTH' | 'COIN' | 'AIRDROP' | 'SHIELD' | 'RAPID_FIRE' | 'SPEED' | 'EMP' | 'SPREAD' | 'EXPLOSIVE' | 'PIERCE';
  value: number;
}

export interface Flight {
  id: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  rotation: number;
  dropped: boolean;
  dropPoint: Point;
}
