export type GameState = 'MENU' | 'OPTIONS' | 'PLAYING' | 'GAMEOVER' | 'VICTORY';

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
}

export interface Tank extends Entity {
  speed: number;
  cooldown: number;
  lastShot: number;
  lives?: number;
}

export interface Factory extends Entity {
  productionTimer: number;
  productionInterval: number;
}
