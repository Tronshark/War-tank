export type GameState = 'MENU' | 'OPTIONS' | 'PLAYING' | 'GAMEOVER' | 'VICTORY' | 'LEVEL_SELECT' | 'GARAGE';

export type TankModel = 'BASIC' | 'DUAL' | 'FOUR' | 'EIGHT';

export interface PlayerUpgrades {
  damage: number;
  speed: number;
  cooldown: number;
  armor: number;
  credits: number;
  unlockedTanks: TankModel[];
  selectedTank: TankModel;
}

export interface GameSettings {
  volume: number;
  quality: 'low' | 'medium' | 'high';
  joystickSize: number;
  joystickOpacity: number;
  joystickPosition: { x: number; y: number };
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

export interface Tank extends Entity {
  speed: number;
  cooldown: number;
  lastShot: number;
  lives?: number;
}

export type TerrainType = 'GRASSLAND' | 'DESERT' | 'SNOW' | 'HILLS';

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'BUILDING' | 'TREE' | 'ROCK' | 'FRUIT_TREE';
  health: number;
  maxHealth: number;
}

export interface Factory extends Entity {
  productionTimer: number;
  productionInterval: number;
}
