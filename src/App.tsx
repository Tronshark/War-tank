import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Settings, 
  LogOut, 
  Volume2, 
  Monitor, 
  Gamepad2, 
  ChevronLeft, 
  Trophy, 
  Skull,
  Crosshair,
  Factory as FactoryIcon,
  Shield,
  Zap,
  ArrowRight,
  RotateCw,
  Heart,
  Pause,
  PlayCircle,
  Coins,
  Sword,
  ShieldCheck,
  Zap as ZapIcon,
  Lock,
  RotateCcw,
  Home,
  Map as MapIcon,
  X
} from 'lucide-react';
import { GameState, GameSettings, Point, Tank, Bullet, Factory, Entity, PlayerUpgrades } from './types';
import { soundManager } from './services/soundService';

// --- Constants ---
const BASE_CANVAS_WIDTH = 1200;
const BASE_CANVAS_HEIGHT = 800;
const PLAYER_SPEED = 3;
const ENEMY_SPEED = 1.5;
const BULLET_SPEED = 7;
const SHOOT_COOLDOWN = 500; // ms
const BASE_ENEMY_PRODUCTION_INTERVAL = 10000; // 10s
const FACTORY_HEALTH = 500;
const TANK_HEALTH = 100;
const BULLET_DAMAGE = 20;
const ENEMY_SIZE = 20;
const PLAYER_SIZE = 25;
const PLAYER_BULLET_RANGE = 800;
const ENEMY_BULLET_RANGE = 300;

// --- Components ---

const Joystick = ({ 
  settings, 
  onMove 
}: { 
  settings: GameSettings; 
  onMove: (dir: Point) => void 
}) => {
  const [active, setActive] = useState(false);
  const [pos, setPos] = useState<Point>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const touchId = useRef<number | null>(null);

  const handleStart = (e: React.TouchEvent | React.MouseEvent) => {
    if ('touches' in e) {
      const touch = e.touches[0];
      touchId.current = touch.identifier;
    }
    setActive(true);
    updatePos(e);
  };

  const handleMove = useCallback((e: TouchEvent | MouseEvent) => {
    if (!active) return;
    updatePos(e);
  }, [active]);

  const handleEnd = useCallback((e: TouchEvent | MouseEvent) => {
    if ('touches' in e) {
      // Check if the touch that started the joystick is still active
      const stillActive = Array.from(e.touches).some(t => t.identifier === touchId.current);
      if (stillActive) return;
    }
    setActive(false);
    touchId.current = null;
    setPos({ x: 0, y: 0 });
    onMove({ x: 0, y: 0 });
  }, [onMove]);

  const updatePos = (e: any) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    let clientX = 0;
    let clientY = 0;

    if (e.touches) {
      // Find the specific touch that started the joystick
      const touch = Array.from(e.touches as TouchList).find(t => t.identifier === touchId.current) || e.touches[0];
      clientX = touch.clientX;
      clientY = touch.clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    let dx = clientX - centerX;
    let dy = clientY - centerY;
    
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxRadius = settings.joystickSize / 2;
    
    if (distance > maxRadius) {
      dx = (dx / distance) * maxRadius;
      dy = (dy / distance) * maxRadius;
    }

    setPos({ x: dx, y: dy });
    onMove({ x: dx / maxRadius, y: dy / maxRadius });
  };

  useEffect(() => {
    if (active) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);
      window.addEventListener('touchmove', handleMove);
      window.addEventListener('touchend', handleEnd);
    }
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [active, handleMove, handleEnd]);

  return (
    <div 
      ref={containerRef}
      className="fixed touch-none select-none"
      style={{ 
        bottom: `${settings.joystickPosition.y}px`, 
        left: `${settings.joystickPosition.x}px`,
        width: settings.joystickSize,
        height: settings.joystickSize,
        opacity: settings.joystickOpacity,
      }}
      onMouseDown={handleStart}
      onTouchStart={handleStart}
    >
      <div className="w-full h-full rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center relative">
        <motion.div 
          className="w-1/2 h-1/2 rounded-full bg-white/60 shadow-lg"
          animate={{ x: pos.x, y: pos.y }}
          transition={{ type: 'spring', damping: 15, stiffness: 200 }}
        />
      </div>
    </div>
  );
};

const GameLogo = ({ size = 'large' }: { size?: 'small' | 'large' }) => (
  <motion.div 
    initial={{ scale: 0.8, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    className={`flex flex-col items-center justify-center ${size === 'large' ? 'mb-6' : 'scale-50 -mx-8'}`}
  >
    <div className="relative">
      {/* Gear Background */}
      <motion.svg 
        viewBox="0 0 100 100" 
        className={`${size === 'large' ? 'w-32 h-32' : 'w-16 h-16'} text-orange-500/20`}
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
      >
        <path 
          fill="currentColor" 
          d="M50 0l5 15h10l-5 10 5 15-15-5-10 10-10-10-15 5 5-15-5-10h10l5-15z" 
          transform="translate(0,0)"
        />
      </motion.svg>
      
      {/* Tank Silhouette */}
      <div className="absolute inset-0 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className={`${size === 'large' ? 'w-20 h-20' : 'w-10 h-10'} text-orange-500 drop-shadow-[0_0_15px_rgba(249,115,22,0.5)]`}>
          {/* Tank Body */}
          <rect x="25" y="40" width="50" height="35" rx="5" fill="currentColor" />
          {/* Tracks */}
          <rect x="20" y="65" width="60" height="15" rx="8" fill="#171717" />
          <rect x="20" y="35" width="60" height="15" rx="8" fill="#171717" />
          {/* Turret */}
          <circle cx="50" cy="50" r="18" fill="#c2410c" />
          {/* Barrel */}
          <rect x="50" y="45" width="40" height="10" rx="2" fill="#c2410c" />
        </svg>
      </div>
    </div>
    
    {size === 'large' && (
      <div className="mt-4 text-center">
        <h1 className="text-6xl font-black text-white tracking-tighter italic uppercase drop-shadow-2xl leading-none">
          War <span className="text-orange-500">Tank</span>
        </h1>
        <div className="flex items-center justify-center gap-2 mt-1">
          <div className="h-[1px] w-8 bg-orange-500/40" />
          <p className="text-orange-200/60 font-mono text-[10px] tracking-[0.3em] uppercase">Factory Siege</p>
          <div className="h-[1px] w-8 bg-orange-500/40" />
        </div>
      </div>
    )}
  </motion.div>
);

const MainMenu = ({ onStart, onUpgrades, onOptions, onExit }: { onStart: () => void; onUpgrades: () => void; onOptions: () => void; onExit: () => void }) => (
  <div className="relative w-full h-screen bg-neutral-900 flex flex-col items-center justify-center overflow-hidden p-4">
    {/* Background Tank Image */}
    <div className="absolute inset-0 opacity-40">
      <img 
        src="https://images.unsplash.com/photo-1599423300746-b62533397364?auto=format&fit=crop&q=80&w=1920" 
        alt="War Tank Background" 
        className="w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-transparent to-neutral-900" />
    </div>

    <div className="relative z-10 flex flex-col items-center">
      <GameLogo size="large" />
      
      <div className="grid grid-cols-2 gap-3 w-full max-w-md mt-4">
        <MenuButton icon={<Play size={18} />} label="Start" onClick={onStart} primary />
        <MenuButton icon={<ZapIcon size={18} />} label="Upgrades" onClick={onUpgrades} />
        <MenuButton icon={<Settings size={18} />} label="Options" onClick={onOptions} />
        <MenuButton icon={<LogOut size={18} />} label="Exit" onClick={onExit} />
      </div>
    </div>
  </div>
);

const MenuButton = ({ icon, label, onClick, primary = false }: { icon: any; label: string; onClick: () => void; primary?: boolean }) => (
  <motion.button
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-black uppercase tracking-widest text-xs transition-all ${
      primary 
        ? 'bg-orange-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.3)] hover:bg-orange-400' 
        : 'bg-white/5 text-white/80 hover:bg-white/10 border border-white/10 backdrop-blur-sm'
    }`}
  >
    {icon}
    {label}
  </motion.button>
);

const OptionsMenu = ({ settings, setSettings, onBack }: { settings: GameSettings; setSettings: (s: GameSettings) => void; onBack: () => void }) => (
  <div className="w-full h-screen bg-neutral-950 flex items-center justify-center p-4 relative overflow-hidden">
    <button 
      onClick={onBack} 
      className="absolute top-4 left-4 flex items-center gap-2 text-white/60 hover:text-white transition-colors bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 z-50"
    >
      <ChevronLeft size={16} />
      <span className="font-black uppercase tracking-widest text-[10px]">Back</span>
    </button>

    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-3xl bg-neutral-900 border border-white/10 rounded-2xl p-6 shadow-2xl grid grid-cols-2 gap-8"
    >
      <div className="space-y-6">
        <h2 className="text-2xl font-black text-white uppercase tracking-tight italic">Tactical <span className="text-orange-500">Settings</span></h2>
        
        {/* Volume */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-orange-500">
            <Volume2 size={16} />
            <span className="text-[10px] font-black uppercase tracking-widest">Audio Volume</span>
          </div>
          <input 
            type="range" min="0" max="1" step="0.1" 
            value={settings.volume} 
            onChange={(e) => setSettings({ ...settings, volume: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
        </div>

        {/* Quality */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-orange-500">
            <Monitor size={16} />
            <span className="text-[10px] font-black uppercase tracking-widest">Visual Quality</span>
          </div>
          <div className="flex gap-2">
            {(['low', 'medium', 'high'] as const).map((q) => (
              <button
                key={q}
                onClick={() => setSettings({ ...settings, quality: q })}
                className={`flex-1 py-1.5 rounded-md font-black uppercase text-[10px] tracking-widest transition-all ${
                  settings.quality === q ? 'bg-orange-500 text-white' : 'bg-neutral-800 text-white/40 hover:bg-neutral-700'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-orange-500">
          <Gamepad2 size={16} />
          <span className="text-[10px] font-black uppercase tracking-widest">Joystick Calibration</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[9px] text-white/40 uppercase font-black tracking-widest">Size</label>
            <input 
              type="range" min="80" max="200" 
              value={settings.joystickSize} 
              onChange={(e) => setSettings({ ...settings, joystickSize: parseInt(e.target.value) })}
              className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] text-white/40 uppercase font-black tracking-widest">Opacity</label>
            <input 
              type="range" min="0.1" max="1" step="0.1" 
              value={settings.joystickOpacity} 
              onChange={(e) => setSettings({ ...settings, joystickOpacity: parseFloat(e.target.value) })}
              className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] text-white/40 uppercase font-black tracking-widest">X Pos</label>
            <input 
              type="range" min="20" max="400" 
              value={settings.joystickPosition.x} 
              onChange={(e) => setSettings({ ...settings, joystickPosition: { ...settings.joystickPosition, x: parseInt(e.target.value) } })}
              className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] text-white/40 uppercase font-black tracking-widest">Y Pos</label>
            <input 
              type="range" min="20" max="400" 
              value={settings.joystickPosition.y} 
              onChange={(e) => setSettings({ ...settings, joystickPosition: { ...settings.joystickPosition, y: parseInt(e.target.value) } })}
              className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
          </div>
        </div>
        <button 
          onClick={onBack}
          className="w-full mt-4 py-3 bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl hover:bg-neutral-200 transition-colors"
        >
          Save & Return
        </button>
      </div>
    </motion.div>
  </div>
);

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
}

const LevelSelect = ({ currentStage, onSelect, onBack }: { currentStage: number; onSelect: (level: number) => void; onBack: () => void }) => {
  const levels = Array.from({ length: 12 }, (_, i) => i + 1);
  
  return (
    <div className="w-full h-screen bg-neutral-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <button 
        onClick={onBack} 
        className="absolute top-4 left-4 flex items-center gap-2 text-white/60 hover:text-white transition-colors bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 z-50"
      >
        <ChevronLeft size={16} />
        <span className="font-black uppercase tracking-widest text-[10px]">Back</span>
      </button>

      <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-6 italic">Select <span className="text-orange-500">Mission</span></h2>

      <div className="grid grid-cols-6 gap-3 max-w-2xl w-full">
        {levels.map((level) => {
          const isLocked = level > currentStage;
          return (
            <motion.button
              key={level}
              whileHover={!isLocked ? { scale: 1.05 } : {}}
              whileTap={!isLocked ? { scale: 0.95 } : {}}
              onClick={() => !isLocked && onSelect(level)}
              className={`relative aspect-square rounded-xl flex flex-col items-center justify-center border-2 transition-all ${
                isLocked 
                  ? 'bg-neutral-900 border-neutral-800 text-neutral-700 cursor-not-allowed' 
                  : level === currentStage 
                    ? 'bg-orange-500 border-white text-white shadow-[0_0_20px_rgba(249,115,22,0.4)]'
                    : 'bg-neutral-800 border-neutral-700 text-white hover:border-orange-500'
              }`}
            >
              <span className="text-xl font-black">{level}</span>
              {isLocked && <Lock size={12} className="mt-1" />}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

const UpgradeMenu = ({ upgrades, onUpgrade, onBack }: { upgrades: PlayerUpgrades; onUpgrade: (type: keyof PlayerUpgrades) => void; onBack: () => void }) => {
  const upgradeItems = [
    { id: 'damage', label: 'Damage', icon: <Sword size={18} />, cost: (upgrades.damage - 19) * 100, current: upgrades.damage },
    { id: 'speed', label: 'Speed', icon: <ZapIcon size={18} />, cost: Math.round((upgrades.speed - 2.9) * 500), current: upgrades.speed.toFixed(1) },
    { id: 'cooldown', label: 'Reload', icon: <RotateCw size={18} />, cost: Math.round((501 - upgrades.cooldown) * 2), current: (1000 / upgrades.cooldown).toFixed(1) + ' rps' },
    { id: 'armor', label: 'Armor', icon: <ShieldCheck size={18} />, cost: (upgrades.armor - 99) * 5, current: upgrades.armor },
  ];

  return (
    <div className="w-full h-screen bg-neutral-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <button 
        onClick={onBack} 
        className="absolute top-4 left-4 flex items-center gap-2 text-white/60 hover:text-white transition-colors bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 z-50"
      >
        <ChevronLeft size={16} />
        <span className="font-black uppercase tracking-widest text-[10px]">Back</span>
      </button>

      <div className="absolute top-4 right-4 flex items-center gap-2 bg-orange-500/10 px-4 py-2 rounded-full border border-orange-500/20">
        <Coins className="text-orange-500" size={18} />
        <span className="text-lg font-black text-white">{upgrades.credits}</span>
      </div>

      <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-6 italic">Tank <span className="text-orange-500">Upgrades</span></h2>

      <div className="grid grid-cols-2 gap-4 max-w-3xl w-full">
        {upgradeItems.map((item) => (
          <div key={item.id} className="bg-neutral-900 border border-white/10 rounded-2xl p-4 flex items-center gap-4">
            <div className="p-2 bg-orange-500/20 rounded-lg text-orange-500">
              {item.icon}
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-center mb-1">
                <h3 className="text-xs font-black text-white uppercase tracking-widest">{item.label}</h3>
                <span className="text-[9px] text-white/40 font-black uppercase tracking-widest">{item.current}</span>
              </div>
              <button
                disabled={upgrades.credits < item.cost}
                onClick={() => onUpgrade(item.id as keyof PlayerUpgrades)}
                className={`w-full py-2 rounded-lg font-black uppercase tracking-widest text-[10px] transition-all ${
                  upgrades.credits >= item.cost 
                    ? 'bg-orange-500 text-white hover:bg-orange-400' 
                    : 'bg-neutral-800 text-white/20 cursor-not-allowed'
                }`}
              >
                Upgrade ({item.cost})
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const Game = ({ settings, stage, upgrades, onGameOver, onVictory, onReward, onRestart, onBack }: { 
  settings: GameSettings; 
  stage: number; 
  upgrades: PlayerUpgrades;
  onGameOver: () => void; 
  onVictory: () => void;
  onReward: (amount: number) => void;
  onRestart: () => void;
  onBack: () => void;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  
  // Viewport dimensions (the visible area)
  const VIEWPORT_WIDTH = 1200;
  const VIEWPORT_HEIGHT = 800;

  // World size increases with stage
  const WORLD_WIDTH = BASE_CANVAS_WIDTH + (stage - 1) * 600;
  const WORLD_HEIGHT = BASE_CANVAS_HEIGHT + (stage - 1) * 400;
  const ENEMY_PRODUCTION_INTERVAL = Math.max(3000, BASE_ENEMY_PRODUCTION_INTERVAL - (stage - 1) * 1000);

  // Camera state
  const camera = useRef({ x: 0, y: 0 });

  // Refs for high-performance game logic (avoids React state lag)
  const playerRef = useRef<Tank>({
    id: 'player',
    x: 100,
    y: 100,
    rotation: 0,
    health: upgrades.armor,
    maxHealth: upgrades.armor,
    type: 'player',
    speed: upgrades.speed,
    cooldown: upgrades.cooldown,
    lastShot: 0,
    lives: 3,
  });
  const velocity = useRef<Point>({ x: 0, y: 0 });
  const targetRotation = useRef<number>(0);
  const invulnerableUntil = useRef<number>(0);
  
  const enemiesRef = useRef<Tank[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const factoriesRef = useRef<Factory[]>([]);
  
  // State for HUD only (updated periodically)
  const [hudState, setHudState] = useState({
    playerHealth: TANK_HEALTH,
    playerMaxHealth: TANK_HEALTH,
    playerLives: 3,
    factoriesCount: stage,
    enemiesCount: 0,
    playerX: 100,
    playerY: 100
  });

  // Initialize Factories
  useEffect(() => {
    const initialFactories: Factory[] = Array.from({ length: stage }).map((_, i) => ({
      id: `factory-${i}`,
      x: WORLD_WIDTH - 200 - (i % 2 === 0 ? 0 : 400),
      y: 200 + (i * 300) % (WORLD_HEIGHT - 400),
      rotation: 0,
      health: FACTORY_HEALTH + (stage - 1) * 100,
      maxHealth: FACTORY_HEALTH + (stage - 1) * 100,
      type: 'factory',
      productionTimer: i * 2000,
      productionInterval: ENEMY_PRODUCTION_INTERVAL,
    }));
    factoriesRef.current = initialFactories;
    setHudState(prev => ({ ...prev, factoriesCount: initialFactories.length }));
  }, [stage, WORLD_WIDTH, WORLD_HEIGHT, ENEMY_PRODUCTION_INTERVAL]);

  const obstacles = useRef<Obstacle[]>([]);
  
  // Generate random obstacles based on stage
  useEffect(() => {
    const newObstacles: Obstacle[] = [];
    const count = 10 + stage * 5;
    for (let i = 0; i < count; i++) {
      newObstacles.push({
        x: 400 + Math.random() * (WORLD_WIDTH - 800),
        y: 200 + Math.random() * (WORLD_HEIGHT - 400),
        w: 60 + Math.random() * 120,
        h: 60 + Math.random() * 120,
      });
    }
    obstacles.current = newObstacles;
  }, [stage, WORLD_WIDTH, WORLD_HEIGHT]);

  const joystickDir = useRef<Point>({ x: 0, y: 0 });
  const lastTime = useRef<number>(0);

  // Sound integration
  useEffect(() => {
    soundManager.setVolume(settings.volume);
    soundManager.startEngine();
    return () => soundManager.stopEngine();
  }, [settings.volume]);

  const createExplosion = (x: number, y: number, color: string, count = 10) => {
    soundManager.playExplosion();
    const newParticles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      newParticles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 1.0,
        color,
        size: Math.random() * 5 + 2,
      });
    }
    particlesRef.current.push(...newParticles);
  };

  const checkCollision = (x: number, y: number, radius: number) => {
    for (const obs of obstacles.current) {
      if (x + radius > obs.x && x - radius < obs.x + obs.w &&
          y + radius > obs.y && y - radius < obs.y + obs.h) {
        return true;
      }
    }
    return false;
  };

  const handleShoot = useCallback(() => {
    if (isPaused) return;
    const now = Date.now();
    const p = playerRef.current;
    if (now - p.lastShot < p.cooldown) return;

    soundManager.playShoot();
    const bullet: Bullet = {
      id: `bullet-${now}`,
      x: p.x + Math.cos(p.rotation) * 30,
      y: p.y + Math.sin(p.rotation) * 30,
      rotation: p.rotation,
      health: 1,
      maxHealth: 1,
      type: 'bullet',
      ownerId: 'player',
      speed: BULLET_SPEED,
      range: PLAYER_BULLET_RANGE,
      distanceTraveled: 0,
    };

    bulletsRef.current.push(bullet);
    playerRef.current.lastShot = now;
  }, [isPaused]);

  // Input Handling (Keyboard & Mouse)
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;
      updateJoystickFromKeys();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
      updateJoystickFromKeys();
    };

    const updateJoystickFromKeys = () => {
      let dx = 0;
      let dy = 0;
      if (keysPressed.current['w'] || keysPressed.current['arrowup']) dy -= 1;
      if (keysPressed.current['s'] || keysPressed.current['arrowdown']) dy += 1;
      if (keysPressed.current['a'] || keysPressed.current['arrowleft']) dx -= 1;
      if (keysPressed.current['d'] || keysPressed.current['arrowright']) dx += 1;

      // Normalize diagonal movement
      if (dx !== 0 && dy !== 0) {
        const length = Math.sqrt(dx * dx + dy * dy);
        dx /= length;
        dy /= length;
      }

      // Only override if keys are actually pressed or were just released
      joystickDir.current = { x: dx, y: dy };
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      // Only fire if not clicking on a button/HUD
      if (e.button === 0 && !(e.target instanceof HTMLButtonElement) && !(e.target as HTMLElement).closest('button')) {
        handleShoot();
      }
    };
    window.addEventListener('mousedown', handleMouseDown);
    return () => window.removeEventListener('mousedown', handleMouseDown);
  }, [handleShoot]);

  // Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const update = (time: number) => {
      if (isPaused) {
        soundManager.stopEngine();
        animationFrameId = requestAnimationFrame(update);
        return;
      }
      
      const deltaTime = time - lastTime.current;
      lastTime.current = time;
      
      // Cap delta time to avoid huge jumps after tab switch
      const dt = Math.min(deltaTime, 32) / 16.67; 

      // Update Engine Sound
      const speedMag = Math.sqrt(joystickDir.current.x ** 2 + joystickDir.current.y ** 2);
      soundManager.updateEngine(speedMag);

      // --- Smooth Player Movement ---
      const p = playerRef.current;
      
      // Acceleration/Friction for smoothness
      const accel = 0.2 * dt;
      const friction = 0.15 * dt;
      
      const targetVx = joystickDir.current.x * p.speed;
      const targetVy = joystickDir.current.y * p.speed;
      
      // Smoothly interpolate velocity
      velocity.current.x += (targetVx - velocity.current.x) * accel;
      velocity.current.y += (targetVy - velocity.current.y) * accel;
      
      // Apply friction when no input
      if (Math.abs(joystickDir.current.x) < 0.1) velocity.current.x *= (1 - friction);
      if (Math.abs(joystickDir.current.y) < 0.1) velocity.current.y *= (1 - friction);

      let newX = p.x + velocity.current.x * dt;
      let newY = p.y + velocity.current.y * dt;
      
      // Bounds & Obstacles
      if (checkCollision(newX, p.y, 20)) {
        newX = p.x;
        velocity.current.x = 0;
      }
      if (checkCollision(p.x, newY, 20)) {
        newY = p.y;
        velocity.current.y = 0;
      }

      newX = Math.max(20, Math.min(WORLD_WIDTH - 20, newX));
      newY = Math.max(20, Math.min(WORLD_HEIGHT - 20, newY));

      // Smooth Rotation
      if (speedMag > 0.1) {
        targetRotation.current = Math.atan2(joystickDir.current.y, joystickDir.current.x);
      }
      
      // Shortest path rotation interpolation
      let diff = targetRotation.current - p.rotation;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      const newRotation = p.rotation + diff * 0.15 * dt;

      playerRef.current = { ...p, x: newX, y: newY, rotation: newRotation };

      // Update Camera
      camera.current.x = newX - VIEWPORT_WIDTH / 2;
      camera.current.y = newY - VIEWPORT_HEIGHT / 2;
      
      // Clamp camera to world bounds
      camera.current.x = Math.max(0, Math.min(WORLD_WIDTH - VIEWPORT_WIDTH, camera.current.x));
      camera.current.y = Math.max(0, Math.min(WORLD_HEIGHT - VIEWPORT_HEIGHT, camera.current.y));
      
      // Sync HUD state periodically
      if (Math.floor(time / 100) !== Math.floor((time - deltaTime) / 100)) {
        setHudState({
          playerHealth: playerRef.current.health,
          playerMaxHealth: playerRef.current.maxHealth,
          playerLives: playerRef.current.lives || 0,
          factoriesCount: factoriesRef.current.length,
          enemiesCount: enemiesRef.current.length,
          playerX: playerRef.current.x,
          playerY: playerRef.current.y
        });
      }

      // Update Bullets
      bulletsRef.current = bulletsRef.current.map(b => {
        const dx = Math.cos(b.rotation) * b.speed * dt;
        const dy = Math.sin(b.rotation) * b.speed * dt;
        return {
          ...b,
          x: b.x + dx,
          y: b.y + dy,
          distanceTraveled: (b.distanceTraveled || 0) + Math.sqrt(dx * dx + dy * dy),
        };
      }).filter(b => {
        const inBounds = b.x > 0 && b.x < WORLD_WIDTH && b.y > 0 && b.y < WORLD_HEIGHT;
        const hitWall = checkCollision(b.x, b.y, 5);
        const withinRange = b.range ? (b.distanceTraveled || 0) < b.range : true;
        if (hitWall) createExplosion(b.x, b.y, '#666', 3);
        return inBounds && !hitWall && withinRange;
      });

      // Update Particles
      particlesRef.current = particlesRef.current.map(p => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        life: p.life - 0.02 * dt,
      })).filter(p => p.life > 0);

      // Update Factories & Spawn Enemies
      factoriesRef.current = factoriesRef.current.map(f => {
        const newTimer = f.productionTimer + deltaTime;
        if (newTimer >= f.productionInterval) {
          soundManager.playProduction();
          const enemyId = `enemy-${Date.now()}-${Math.random()}`;
          
          // Stage 1 enemies are much weaker and slower
          const difficultyScale = stage === 1 ? 0.5 : 1.0;
          const enemyHealth = (40 + (stage - 1) * 20) * difficultyScale;
          const enemySpeed = (ENEMY_SPEED + (stage - 1) * 0.2) * difficultyScale;

          enemiesRef.current.push({
            id: enemyId,
            x: f.x,
            y: f.y,
            rotation: Math.PI,
            health: enemyHealth,
            maxHealth: enemyHealth,
            type: 'enemy',
            speed: enemySpeed,
            cooldown: SHOOT_COOLDOWN * 2,
            lastShot: 0,
          });
          return { ...f, productionTimer: 0 };
        }
        return { ...f, productionTimer: newTimer };
      });

      // Update Enemies (AI)
      enemiesRef.current = enemiesRef.current.map(e => {
        const dx = playerRef.current.x - e.x;
        const dy = playerRef.current.y - e.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const rotation = Math.atan2(dy, dx);

        // Move towards player if far
        let nx = e.x;
        let ny = e.y;
        if (dist > 150) {
          const moveX = Math.cos(rotation) * e.speed * dt;
          const moveY = Math.sin(rotation) * e.speed * dt;
          
          if (!checkCollision(nx + moveX, ny, 20)) nx += moveX;
          if (!checkCollision(nx, ny + moveY, 20)) ny += moveY;
        }

        // Shoot at player
        const now = Date.now();
        if (now - e.lastShot > e.cooldown && dist < 200) {
          const bullet: Bullet = {
            id: `bullet-enemy-${now}-${Math.random()}`,
            x: e.x + Math.cos(rotation) * 30,
            y: e.y + Math.sin(rotation) * 30,
            rotation: rotation,
            health: 1,
            maxHealth: 1,
            type: 'bullet',
            ownerId: e.id,
            speed: BULLET_SPEED,
            range: ENEMY_BULLET_RANGE,
            distanceTraveled: 0,
          };
          bulletsRef.current.push(bullet);
          return { ...e, x: nx, y: ny, rotation, lastShot: now };
        }

        return { ...e, x: nx, y: ny, rotation };
      });

      // Collision Detection
      const nowTime = Date.now();
      
      // Bullet vs Bullet
      const playerBullets = bulletsRef.current.filter(b => b.ownerId === 'player');
      const enemyBullets = bulletsRef.current.filter(b => b.ownerId !== 'player');
      const bulletsToRemove = new Set<string>();
      
      playerBullets.forEach(pb => {
        enemyBullets.forEach(eb => {
          const dist = Math.sqrt((pb.x - eb.x) ** 2 + (pb.y - eb.y) ** 2);
          if (dist < 15) {
            bulletsToRemove.add(pb.id);
            bulletsToRemove.add(eb.id);
            createExplosion((pb.x + eb.x) / 2, (pb.y + eb.y) / 2, '#fbbf24', 5);
          }
        });
      });
      
      if (bulletsToRemove.size > 0) {
        bulletsRef.current = bulletsRef.current.filter(b => !bulletsToRemove.has(b.id));
      }
      
      // Bullet vs Enemy
      enemiesRef.current = enemiesRef.current.map(e => {
        let health = e.health;
        bulletsRef.current = bulletsRef.current.filter(b => {
          if (b.ownerId === 'player') {
            const dist = Math.sqrt((b.x - e.x) ** 2 + (b.y - e.y) ** 2);
            if (dist < 25) {
              health -= upgrades.damage;
              createExplosion(b.x, b.y, '#ef4444');
              return false;
            }
          }
          return true;
        });
        if (health <= 0) {
          createExplosion(e.x, e.y, '#ef4444', 30);
          onReward(50); // Reward for enemy kill
        }
        return { ...e, health };
      }).filter(e => e.health > 0);

      // Bullet vs Factory
      factoriesRef.current = factoriesRef.current.map(f => {
        let health = f.health;
        bulletsRef.current = bulletsRef.current.filter(b => {
          if (b.ownerId === 'player') {
            const dist = Math.sqrt((b.x - f.x) ** 2 + (b.y - f.y) ** 2);
            if (dist < 50) {
              health -= upgrades.damage;
              createExplosion(b.x, b.y, '#f97316');
              return false;
            }
          }
          return true;
        });
        if (health <= 0) {
          createExplosion(f.x, f.y, '#f97316', 50);
          onReward(250); // Reward for factory destruction
        }
        return { ...f, health };
      }).filter(f => f.health > 0);

      // Bullet vs Player
      const pState = playerRef.current;
      let pHealth = pState.health;
      
      bulletsRef.current = bulletsRef.current.filter(b => {
        if (b.ownerId !== 'player') {
          const dist = Math.sqrt((b.x - pState.x) ** 2 + (b.y - pState.y) ** 2);
          if (dist < 25) {
            if (nowTime > invulnerableUntil.current) {
              pHealth -= BULLET_DAMAGE;
              createExplosion(b.x, b.y, '#22c55e');
            }
            return false;
          }
        }
        return true;
      });
      playerRef.current.health = pHealth;

      // Check Win/Loss
      if (playerRef.current.health <= 0) {
        if (playerRef.current.lives && playerRef.current.lives > 1) {
          // Respawn
          playerRef.current.lives -= 1;
          playerRef.current.health = TANK_HEALTH;
          playerRef.current.x = 100;
          playerRef.current.y = 100;
          velocity.current = { x: 0, y: 0 };
          invulnerableUntil.current = Date.now() + 2000; // 2s invulnerability
        } else {
          onGameOver();
        }
      }
      if (factoriesRef.current.length === 0 && enemiesRef.current.length === 0) onVictory();

      // Draw
      ctx.clearRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
      
      ctx.save();
      ctx.translate(-camera.current.x, -camera.current.y);

      // Draw Grid
      if (settings.quality !== 'low') {
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1;
        for (let i = 0; i < WORLD_WIDTH; i += 100) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, WORLD_HEIGHT); ctx.stroke();
        }
        for (let i = 0; i < WORLD_HEIGHT; i += 100) {
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(WORLD_WIDTH, i); ctx.stroke();
        }
      }

      // Draw World Border
      ctx.strokeStyle = '#444';
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Draw Obstacles
      ctx.fillStyle = '#333';
      ctx.strokeStyle = '#444';
      ctx.lineWidth = 2;
      obstacles.current.forEach(obs => {
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
      });

      // Draw Factories
      factoriesRef.current.forEach(f => {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.fillStyle = '#444';
        ctx.fillRect(-40, -40, 80, 80);
        ctx.fillStyle = '#666';
        ctx.fillRect(-30, -30, 60, 60);
        // Health bar
        ctx.fillStyle = '#222';
        ctx.fillRect(-40, -60, 80, 8);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-40, -60, (f.health / f.maxHealth) * 80, 8);
        ctx.restore();
      });

      // Draw Enemies
      enemiesRef.current.forEach(e => {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rotation);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-ENEMY_SIZE/2, -ENEMY_SIZE*0.75/2, ENEMY_SIZE, ENEMY_SIZE*0.75);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(0, -ENEMY_SIZE*0.25/2, ENEMY_SIZE*0.75, ENEMY_SIZE*0.25);
        ctx.restore();
        // Health bar
        ctx.fillStyle = '#222';
        ctx.fillRect(e.x - ENEMY_SIZE/2, e.y - ENEMY_SIZE, ENEMY_SIZE, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(e.x - ENEMY_SIZE/2, e.y - ENEMY_SIZE, (e.health / e.maxHealth) * ENEMY_SIZE, 4);
      });

      // Draw Player
      const drawP = playerRef.current;
      const isInvulnerable = Date.now() < invulnerableUntil.current;
      
      if (!isInvulnerable || Math.floor(Date.now() / 100) % 2 === 0) {
        ctx.save();
        ctx.translate(drawP.x, drawP.y);
        ctx.rotate(drawP.rotation);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-PLAYER_SIZE/2, -PLAYER_SIZE*0.75/2, PLAYER_SIZE, PLAYER_SIZE*0.75);
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(0, -PLAYER_SIZE*0.25/2, PLAYER_SIZE*0.75, PLAYER_SIZE*0.25);
        ctx.restore();
        // Health bar
        ctx.fillStyle = '#222';
        ctx.fillRect(drawP.x - PLAYER_SIZE/2, drawP.y - PLAYER_SIZE*1.2, PLAYER_SIZE, 4);
        ctx.fillStyle = isInvulnerable ? '#3b82f6' : '#22c55e';
        ctx.fillRect(drawP.x - PLAYER_SIZE/2, drawP.y - PLAYER_SIZE*1.2, (drawP.health / drawP.maxHealth) * PLAYER_SIZE, 4);
      }

      // Draw Bullets
      bulletsRef.current.forEach(b => {
        ctx.fillStyle = b.ownerId === 'player' ? '#fbbf24' : '#ef4444';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Particles
      particlesRef.current.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      });

      ctx.restore();

      animationFrameId = requestAnimationFrame(update);
    };

    animationFrameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationFrameId);
  }, [stage, onGameOver, onVictory, isPaused]);

  return (
    <div className="w-full h-screen bg-neutral-900 flex flex-col overflow-hidden relative">
      {/* HUD - Single Top Bar */}
      <div className="h-12 bg-black/80 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 z-40 shrink-0">
        <div className="flex items-center gap-4">
          <GameLogo size="small" />
          
          <button 
            onClick={() => setIsPaused(!isPaused)}
            className="p-2 hover:bg-white/10 rounded-lg text-white transition-colors"
          >
            {isPaused ? <PlayCircle size={20} /> : <Pause size={20} />}
          </button>

          <div className="h-4 w-[1px] bg-white/10" />

          {/* Health */}
          <div className="flex items-center gap-2">
            <Shield className="text-green-500" size={14} />
            <div className="w-24 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-green-500"
                animate={{ width: `${(hudState.playerHealth / hudState.playerMaxHealth) * 100}%` }}
              />
            </div>
          </div>

          {/* Lives */}
          <div className="flex items-center gap-1.5 ml-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <motion.div
                key={i}
                animate={{ 
                  scale: i < hudState.playerLives ? 1 : 0.7,
                  opacity: i < hudState.playerLives ? 1 : 0.2
                }}
              >
                <Heart size={12} className={i < hudState.playerLives ? "text-red-500 fill-red-500" : "text-neutral-600"} />
              </motion.div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Stats */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <FactoryIcon className="text-orange-500" size={14} />
              <span className="text-white font-bold text-[10px] uppercase tracking-widest">F: {hudState.factoriesCount}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Skull className="text-red-500" size={14} />
              <span className="text-white font-bold text-[10px] uppercase tracking-widest">E: {hudState.enemiesCount}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Coins className="text-yellow-500" size={14} />
              <span className="text-white font-bold text-[10px] uppercase tracking-widest">{upgrades.credits}</span>
            </div>
          </div>

          <div className="h-4 w-[1px] bg-white/10" />

          {/* Map Toggle */}
          <button 
            onClick={() => setIsMapOpen(!isMapOpen)}
            className={`p-2 rounded-lg transition-colors ${isMapOpen ? 'bg-orange-500 text-white' : 'text-white/60 hover:bg-white/10'}`}
          >
            <MapIcon size={20} />
          </button>
        </div>
      </div>

      {/* Playable Area */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        <canvas 
          ref={canvasRef} 
          width={VIEWPORT_WIDTH} 
          height={VIEWPORT_HEIGHT} 
          className="bg-neutral-950 shadow-2xl border border-white/5 max-w-full max-h-full object-contain"
        />

        {/* Minimap Overlay */}
        <AnimatePresence>
          {isMapOpen && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, x: 20, y: -20 }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, x: 20, y: -20 }}
              className="absolute top-4 right-4 w-64 h-48 bg-black/90 backdrop-blur-xl border border-white/20 rounded-2xl overflow-hidden z-50 shadow-2xl"
            >
              <div className="relative w-full h-full p-2">
                <div className="relative w-full h-full bg-neutral-900/50 rounded-xl overflow-hidden">
                  {/* Player on minimap */}
                  <div 
                    className="absolute w-2.5 h-2.5 bg-green-500 rounded-full shadow-[0_0_10px_#22c55e] z-10"
                    style={{ 
                      left: `${(hudState.playerX / WORLD_WIDTH) * 100}%`, 
                      top: `${(hudState.playerY / WORLD_HEIGHT) * 100}%`,
                      transform: 'translate(-50%, -50%)'
                    }}
                  />
                  {/* Factories on minimap */}
                  {factoriesRef.current.map(f => (
                    <div 
                      key={f.id}
                      className="absolute w-4 h-4 bg-orange-500 rounded-sm border border-white/20"
                      style={{ 
                        left: `${(f.x / WORLD_WIDTH) * 100}%`, 
                        top: `${(f.y / WORLD_HEIGHT) * 100}%`,
                        transform: 'translate(-50%, -50%)'
                      }}
                    />
                  ))}
                  {/* Enemies on minimap */}
                  {enemiesRef.current.map(e => (
                    <div 
                      key={e.id}
                      className="absolute w-2 h-2 bg-red-500 rounded-full"
                      style={{ 
                        left: `${(e.x / WORLD_WIDTH) * 100}%`, 
                        top: `${(e.y / WORLD_HEIGHT) * 100}%`,
                        transform: 'translate(-50%, -50%)'
                      }}
                    />
                  ))}
                  {/* Obstacles on minimap */}
                  {obstacles.current.map((obs, i) => (
                    <div 
                      key={i}
                      className="absolute bg-white/5"
                      style={{ 
                        left: `${(obs.x / WORLD_WIDTH) * 100}%`, 
                        top: `${(obs.y / WORLD_HEIGHT) * 100}%`,
                        width: `${(obs.w / WORLD_WIDTH) * 100}%`,
                        height: `${(obs.h / WORLD_HEIGHT) * 100}%`,
                      }}
                    />
                  ))}
                </div>
                <button 
                  onClick={() => setIsMapOpen(false)}
                  className="absolute top-3 right-3 p-1 bg-black/40 rounded-md text-white/40 hover:text-white transition-colors"
                >
                  <X size={14} />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] text-white/40 font-black uppercase tracking-widest">Tactical Map</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pause Menu Overlay */}
        <AnimatePresence>
          {isPaused && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[100] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-sm bg-neutral-900 border border-white/10 rounded-3xl p-8 shadow-2xl text-center"
              >
                <div className="mb-8">
                  <h2 className="text-4xl font-black text-white uppercase italic tracking-tighter">Tactical <span className="text-orange-500">Pause</span></h2>
                  <p className="text-white/40 text-[10px] uppercase font-black tracking-widest mt-2">Mission Status: Suspended</p>
                </div>
                
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => setIsPaused(false)}
                    className="flex items-center justify-center gap-3 px-8 py-4 bg-orange-500 text-white font-black uppercase tracking-widest text-sm rounded-2xl hover:bg-orange-400 transition-all shadow-[0_0_20px_rgba(249,115,22,0.4)]"
                  >
                    <PlayCircle size={20} /> Resume Mission
                  </button>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => { setIsPaused(false); onRestart(); }}
                      className="flex flex-col items-center justify-center gap-2 p-4 bg-white/5 text-white/60 font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-white/10 transition-all border border-white/10"
                    >
                      <RotateCcw size={20} className="mb-1" /> Restart
                    </button>

                    <button 
                      onClick={onBack}
                      className="flex flex-col items-center justify-center gap-2 p-4 bg-white/5 text-white/60 font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-white/10 transition-all border border-white/10"
                    >
                      <Home size={20} className="mb-1" /> Menu
                    </button>
                  </div>

                  <button 
                    onClick={() => { if(confirm("Exit game?")) window.close(); }}
                    className="mt-2 py-3 text-red-500/40 hover:text-red-500 font-black uppercase tracking-widest text-[10px] transition-colors"
                  >
                    Terminate Protocol
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Controls - Only on Touch Devices */}
        {isTouchDevice && (
          <>
            <Joystick 
              settings={settings} 
              onMove={(dir) => { joystickDir.current = dir; }} 
            />

            <button 
              onMouseDown={(e) => { e.preventDefault(); handleShoot(); }}
              onTouchStart={(e) => { e.preventDefault(); handleShoot(); }}
              className="absolute bottom-12 right-12 w-24 h-24 bg-orange-500/80 hover:bg-orange-500 rounded-full flex items-center justify-center border-4 border-white/20 shadow-2xl active:scale-90 transition-all group z-40"
              style={{ opacity: settings.joystickOpacity }}
            >
              <Crosshair size={40} className="text-white group-active:rotate-45 transition-transform" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const GameOver = ({ onRestart, type }: { onRestart: () => void; type: 'VICTORY' | 'GAMEOVER' }) => (
  <div className="w-full h-screen bg-black/90 flex flex-col items-center justify-center p-8 z-50">
    <motion.div 
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="text-center"
    >
      {type === 'VICTORY' ? (
        <>
          <Trophy size={120} className="text-yellow-500 mx-auto mb-6" />
          <h2 className="text-7xl font-black text-white uppercase italic tracking-tighter mb-2">Mission Accomplished</h2>
          <p className="text-yellow-200/60 uppercase tracking-widest mb-12">All factories neutralized. Region secured.</p>
        </>
      ) : (
        <>
          <Skull size={120} className="text-red-500 mx-auto mb-6" />
          <h2 className="text-7xl font-black text-white uppercase italic tracking-tighter mb-2">Mission Failed</h2>
          <p className="text-red-200/60 uppercase tracking-widest mb-12">Tank destroyed. Enemy factory remains operational.</p>
        </>
      )}
      
      <button 
        onClick={onRestart}
        className="px-12 py-4 bg-white text-black font-black uppercase tracking-widest rounded-xl hover:bg-neutral-200 transition-colors"
      >
        Return to Base
      </button>
    </motion.div>
  </div>
);

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [stage, setStage] = useState(1);
  const [maxStage, setMaxStage] = useState(1);
  const [isPortrait, setIsPortrait] = useState(false);
  const [settings, setSettings] = useState<GameSettings>({
    volume: 0.8,
    quality: 'high',
    joystickSize: 150,
    joystickOpacity: 0.7,
    joystickPosition: { x: 50, y: 50 },
  });

  const [upgrades, setUpgrades] = useState<PlayerUpgrades>({
    damage: 20,
    speed: 3,
    cooldown: 500,
    armor: 100,
    credits: 0
  });

  // Load persistence
  useEffect(() => {
    const savedMaxStage = localStorage.getItem('war-tank-max-stage');
    if (savedMaxStage) setMaxStage(parseInt(savedMaxStage));

    const savedUpgrades = localStorage.getItem('war-tank-upgrades');
    if (savedUpgrades) setUpgrades(JSON.parse(savedUpgrades));

    const savedSettings = localStorage.getItem('war-tank-settings');
    if (savedSettings) setSettings(JSON.parse(savedSettings));
  }, []);

  // Save persistence
  useEffect(() => {
    localStorage.setItem('war-tank-max-stage', maxStage.toString());
  }, [maxStage]);

  useEffect(() => {
    localStorage.setItem('war-tank-upgrades', JSON.stringify(upgrades));
  }, [upgrades]);

  useEffect(() => {
    localStorage.setItem('war-tank-settings', JSON.stringify(settings));
  }, [settings]);

  const handleUpgrade = (type: keyof PlayerUpgrades) => {
    setUpgrades(prev => {
      let cost = 0;
      let next = { ...prev };
      
      if (type === 'damage') {
        cost = (prev.damage - 19) * 100;
        if (prev.credits >= cost) {
          next.damage += 5;
          next.credits -= cost;
        }
      } else if (type === 'speed') {
        cost = Math.round((prev.speed - 2.9) * 500);
        if (prev.credits >= cost) {
          next.speed += 0.2;
          next.credits -= cost;
        }
      } else if (type === 'cooldown') {
        cost = Math.round((501 - prev.cooldown) * 2);
        if (prev.credits >= cost && prev.cooldown > 100) {
          next.cooldown -= 50;
          next.credits -= cost;
        }
      } else if (type === 'armor') {
        cost = (prev.armor - 99) * 5;
        if (prev.credits >= cost) {
          next.armor += 50;
          next.credits -= cost;
        }
      }
      
      return next;
    });
  };

  // Orientation detection
  useEffect(() => {
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const requestLandscape = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      if (screen.orientation && (screen.orientation as any).lock) {
        await (screen.orientation as any).lock('landscape');
      }
    } catch (e) {
      console.log('Orientation lock not supported or failed:', e);
    }
  };

  const handleStart = async () => {
    await requestLandscape();
    setStage(1);
    setGameState('PLAYING');
  };

  const handleExit = () => {
    if (confirm("Are you sure you want to exit?")) {
      window.close();
      setGameState('MENU');
    }
  };

  const handleVictory = () => {
    const next = stage + 1;
    if (next > maxStage) {
      setMaxStage(next);
    }
    setGameState('VICTORY');
  };

  const nextStage = () => {
    const next = stage + 1;
    setStage(next);
    setGameState('PLAYING');
  };

  const resetGame = () => {
    setGameState('MENU');
  };

  return (
    <div className="w-full h-screen bg-black select-none overflow-hidden">
      {/* Portrait Warning */}
      <AnimatePresence>
        {isPortrait && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-neutral-950 flex flex-col items-center justify-center p-8 text-center"
          >
            <motion.div
              animate={{ rotate: 90 }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              className="mb-8 text-orange-500"
            >
              <RotateCw size={80} />
            </motion.div>
            <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-4">Landscape Mode Required</h2>
            <p className="text-white/60 uppercase tracking-widest text-sm max-w-xs">
              Please rotate your device to landscape for the optimal tactical experience.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {gameState === 'MENU' && (
          <motion.div key="menu" exit={{ opacity: 0 }}>
            <MainMenu 
              onStart={() => setGameState('LEVEL_SELECT')} 
              onUpgrades={() => setGameState('UPGRADES')}
              onOptions={() => setGameState('OPTIONS')} 
              onExit={handleExit}
            />
          </motion.div>
        )}

        {gameState === 'OPTIONS' && (
          <motion.div key="options" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}>
            <OptionsMenu 
              settings={settings} 
              setSettings={setSettings} 
              onBack={() => setGameState('MENU')} 
            />
          </motion.div>
        )}

        {gameState === 'PLAYING' && (
          <motion.div key="game" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Game 
              settings={settings} 
              stage={stage}
              upgrades={upgrades}
              onGameOver={() => setGameState('GAMEOVER')} 
              onVictory={handleVictory} 
              onReward={(amount) => setUpgrades(prev => ({ ...prev, credits: prev.credits + amount }))}
              onRestart={() => {
                setGameState('MENU');
                setTimeout(() => setGameState('PLAYING'), 50);
              }}
              onBack={() => setGameState('MENU')}
            />
          </motion.div>
        )}

        {gameState === 'LEVEL_SELECT' && (
          <motion.div key="level-select" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <LevelSelect 
              currentStage={maxStage} 
              onSelect={(level) => { setStage(level); setGameState('PLAYING'); }} 
              onBack={() => setGameState('MENU')} 
            />
          </motion.div>
        )}

        {gameState === 'UPGRADES' && (
          <motion.div key="upgrades" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <UpgradeMenu 
              upgrades={upgrades} 
              onUpgrade={handleUpgrade} 
              onBack={() => setGameState('MENU')} 
            />
          </motion.div>
        )}

        {gameState === 'GAMEOVER' && (
          <motion.div key="gameover" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <GameOver 
              type="GAMEOVER" 
              onRestart={resetGame} 
            />
          </motion.div>
        )}

        {gameState === 'VICTORY' && (
          <motion.div key="victory" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-screen bg-black/90 flex flex-col items-center justify-center p-8 z-50">
            <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
              <Trophy size={120} className="text-yellow-500 mx-auto mb-6" />
              <h2 className="text-7xl font-black text-white uppercase italic tracking-tighter mb-2">Stage {stage} Clear</h2>
              <p className="text-yellow-200/60 uppercase tracking-widest mb-12">Factories neutralized. Next sector awaits.</p>
              
              <div className="flex gap-4 justify-center">
                <button 
                  onClick={nextStage}
                  className="flex items-center gap-2 px-12 py-4 bg-orange-500 text-white font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 transition-colors"
                >
                  Next Mission <ArrowRight size={20} />
                </button>
                <button 
                  onClick={resetGame}
                  className="px-12 py-4 bg-white/10 text-white font-black uppercase tracking-widest rounded-xl hover:bg-white/20 transition-colors"
                >
                  Return to Base
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
