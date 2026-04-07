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
  Heart
} from 'lucide-react';
import { GameState, GameSettings, Point, Tank, Bullet, Factory, Entity } from './types';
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

  const handleStart = (e: React.TouchEvent | React.MouseEvent) => {
    setActive(true);
    updatePos(e);
  };

  const handleMove = useCallback((e: TouchEvent | MouseEvent) => {
    if (!active) return;
    updatePos(e);
  }, [active]);

  const handleEnd = useCallback(() => {
    setActive(false);
    setPos({ x: 0, y: 0 });
    onMove({ x: 0, y: 0 });
  }, [onMove]);

  const updatePos = (e: any) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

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

const MainMenu = ({ onStart, onOptions, onExit }: { onStart: () => void; onOptions: () => void; onExit: () => void }) => (
  <div className="relative w-full h-screen bg-neutral-900 flex flex-col items-center justify-center overflow-hidden">
    {/* Background Tank Image (Placeholder with styling) */}
    <div className="absolute inset-0 opacity-40">
      <img 
        src="https://images.unsplash.com/photo-1599423300746-b62533397364?auto=format&fit=crop&q=80&w=1920" 
        alt="War Tank Background" 
        className="w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-transparent to-neutral-900" />
    </div>

    <motion.div 
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="relative z-10 text-center mb-12"
    >
      <h1 className="text-8xl font-black text-white tracking-tighter italic uppercase drop-shadow-2xl">
        War <span className="text-orange-500">Tank</span>
      </h1>
      <p className="text-orange-200/60 font-mono tracking-widest uppercase mt-2">Factory Siege Protocol</p>
    </motion.div>

    <div className="relative z-10 flex flex-col gap-4 w-64">
      <MenuButton icon={<Play size={20} />} label="Start Mission" onClick={onStart} primary />
      <MenuButton icon={<Settings size={20} />} label="Options" onClick={onOptions} />
      <MenuButton icon={<LogOut size={20} />} label="Exit Game" onClick={onExit} />
    </div>
  </div>
);

const MenuButton = ({ icon, label, onClick, primary = false }: { icon: any; label: string; onClick: () => void; primary?: boolean }) => (
  <motion.button
    whileHover={{ scale: 1.05, x: 10 }}
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    className={`flex items-center gap-3 px-6 py-4 rounded-lg font-bold uppercase tracking-wider transition-colors ${
      primary 
        ? 'bg-orange-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.4)] hover:bg-orange-400' 
        : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'
    }`}
  >
    {icon}
    {label}
  </motion.button>
);

const OptionsMenu = ({ settings, setSettings, onBack }: { settings: GameSettings; setSettings: (s: GameSettings) => void; onBack: () => void }) => (
  <div className="w-full h-screen bg-neutral-950 flex items-center justify-center p-8">
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-2xl bg-neutral-900 border border-white/10 rounded-2xl p-8 shadow-2xl"
    >
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full text-white/60 transition-colors">
          <ChevronLeft size={24} />
        </button>
        <h2 className="text-3xl font-bold text-white uppercase tracking-tight">Tactical Settings</h2>
      </div>

      <div className="space-y-8">
        {/* Volume */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-orange-500">
            <Volume2 size={18} />
            <span className="text-xs font-bold uppercase tracking-widest">Audio Volume</span>
          </div>
          <input 
            type="range" min="0" max="1" step="0.1" 
            value={settings.volume} 
            onChange={(e) => setSettings({ ...settings, volume: parseFloat(e.target.value) })}
            className="w-full h-2 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
        </div>

        {/* Quality */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-orange-500">
            <Monitor size={18} />
            <span className="text-xs font-bold uppercase tracking-widest">Visual Quality</span>
          </div>
          <div className="flex gap-2">
            {(['low', 'medium', 'high'] as const).map((q) => (
              <button
                key={q}
                onClick={() => setSettings({ ...settings, quality: q })}
                className={`flex-1 py-2 rounded-md font-bold uppercase text-xs tracking-tighter transition-all ${
                  settings.quality === q ? 'bg-orange-500 text-white' : 'bg-neutral-800 text-white/40 hover:bg-neutral-700'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Joystick Customization */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-orange-500">
            <Gamepad2 size={18} />
            <span className="text-xs font-bold uppercase tracking-widest">Joystick Calibration</span>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] text-white/40 uppercase font-bold">Size</label>
              <input 
                type="range" min="80" max="200" 
                value={settings.joystickSize} 
                onChange={(e) => setSettings({ ...settings, joystickSize: parseInt(e.target.value) })}
                className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] text-white/40 uppercase font-bold">Opacity</label>
              <input 
                type="range" min="0.1" max="1" step="0.1" 
                value={settings.joystickOpacity} 
                onChange={(e) => setSettings({ ...settings, joystickOpacity: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] text-white/40 uppercase font-bold">Horizontal Pos</label>
              <input 
                type="range" min="20" max="400" 
                value={settings.joystickPosition.x} 
                onChange={(e) => setSettings({ ...settings, joystickPosition: { ...settings.joystickPosition, x: parseInt(e.target.value) } })}
                className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] text-white/40 uppercase font-bold">Vertical Pos</label>
              <input 
                type="range" min="20" max="400" 
                value={settings.joystickPosition.y} 
                onChange={(e) => setSettings({ ...settings, joystickPosition: { ...settings.joystickPosition, y: parseInt(e.target.value) } })}
                className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
            </div>
          </div>
        </div>
      </div>

      <button 
        onClick={onBack}
        className="w-full mt-12 py-4 bg-white text-black font-black uppercase tracking-widest rounded-xl hover:bg-neutral-200 transition-colors"
      >
        Save & Return
      </button>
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

const Game = ({ settings, stage, onGameOver, onVictory }: { settings: GameSettings; stage: number; onGameOver: () => void; onVictory: () => void }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Map size increases with stage
  const CANVAS_WIDTH = BASE_CANVAS_WIDTH + (stage - 1) * 400;
  const CANVAS_HEIGHT = BASE_CANVAS_HEIGHT + (stage - 1) * 300;
  const ENEMY_PRODUCTION_INTERVAL = Math.max(3000, BASE_ENEMY_PRODUCTION_INTERVAL - (stage - 1) * 1000);

  // Refs for high-performance game logic (avoids React state lag)
  const playerRef = useRef<Tank>({
    id: 'player',
    x: 100,
    y: 100,
    rotation: 0,
    health: TANK_HEALTH,
    maxHealth: TANK_HEALTH,
    type: 'player',
    speed: PLAYER_SPEED,
    cooldown: SHOOT_COOLDOWN,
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
      x: CANVAS_WIDTH - 150 - (i % 2 === 0 ? 0 : 300),
      y: 150 + (i * 200) % (CANVAS_HEIGHT - 300),
      rotation: 0,
      health: FACTORY_HEALTH + (stage - 1) * 100,
      maxHealth: FACTORY_HEALTH + (stage - 1) * 100,
      type: 'factory',
      productionTimer: i * 2000,
      productionInterval: ENEMY_PRODUCTION_INTERVAL,
    }));
    factoriesRef.current = initialFactories;
    setHudState(prev => ({ ...prev, factoriesCount: initialFactories.length }));
  }, [stage, CANVAS_WIDTH, CANVAS_HEIGHT, ENEMY_PRODUCTION_INTERVAL]);

  const obstacles = useRef<Obstacle[]>([]);
  
  // Generate random obstacles based on stage
  useEffect(() => {
    const newObstacles: Obstacle[] = [];
    const count = 5 + stage * 3;
    for (let i = 0; i < count; i++) {
      newObstacles.push({
        x: 300 + Math.random() * (CANVAS_WIDTH - 600),
        y: 100 + Math.random() * (CANVAS_HEIGHT - 200),
        w: 50 + Math.random() * 100,
        h: 50 + Math.random() * 100,
      });
    }
    obstacles.current = newObstacles;
  }, [stage, CANVAS_WIDTH, CANVAS_HEIGHT]);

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
    };

    bulletsRef.current.push(bullet);
    playerRef.current.lastShot = now;
  }, []);

  // Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const update = (time: number) => {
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

      newX = Math.max(20, Math.min(CANVAS_WIDTH - 20, newX));
      newY = Math.max(20, Math.min(CANVAS_HEIGHT - 20, newY));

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
      bulletsRef.current = bulletsRef.current.map(b => ({
        ...b,
        x: b.x + Math.cos(b.rotation) * b.speed * dt,
        y: b.y + Math.sin(b.rotation) * b.speed * dt,
      })).filter(b => {
        const inBounds = b.x > 0 && b.x < CANVAS_WIDTH && b.y > 0 && b.y < CANVAS_HEIGHT;
        const hitWall = checkCollision(b.x, b.y, 5);
        if (hitWall) createExplosion(b.x, b.y, '#666', 3);
        return inBounds && !hitWall;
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
          enemiesRef.current.push({
            id: enemyId,
            x: f.x,
            y: f.y,
            rotation: Math.PI,
            health: TANK_HEALTH + (stage - 1) * 20,
            maxHealth: TANK_HEALTH + (stage - 1) * 20,
            type: 'enemy',
            speed: ENEMY_SPEED + (stage - 1) * 0.2,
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
        if (now - e.lastShot > e.cooldown && dist < 400) {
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
          };
          bulletsRef.current.push(bullet);
          return { ...e, x: nx, y: ny, rotation, lastShot: now };
        }

        return { ...e, x: nx, y: ny, rotation };
      });

      // Collision Detection
      const nowTime = Date.now();
      
      // Bullet vs Enemy
      enemiesRef.current = enemiesRef.current.map(e => {
        let health = e.health;
        bulletsRef.current = bulletsRef.current.filter(b => {
          if (b.ownerId === 'player') {
            const dist = Math.sqrt((b.x - e.x) ** 2 + (b.y - e.y) ** 2);
            if (dist < 25) {
              health -= BULLET_DAMAGE;
              createExplosion(b.x, b.y, '#ef4444');
              return false;
            }
          }
          return true;
        });
        if (health <= 0) createExplosion(e.x, e.y, '#ef4444', 30);
        return { ...e, health };
      }).filter(e => e.health > 0);

      // Bullet vs Factory
      factoriesRef.current = factoriesRef.current.map(f => {
        let health = f.health;
        bulletsRef.current = bulletsRef.current.filter(b => {
          if (b.ownerId === 'player') {
            const dist = Math.sqrt((b.x - f.x) ** 2 + (b.y - f.y) ** 2);
            if (dist < 50) {
              health -= BULLET_DAMAGE;
              createExplosion(b.x, b.y, '#f97316');
              return false;
            }
          }
          return true;
        });
        if (health <= 0) createExplosion(f.x, f.y, '#f97316', 50);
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
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // Draw Grid
      if (settings.quality !== 'low') {
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1;
        for (let i = 0; i < CANVAS_WIDTH; i += 50) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_HEIGHT); ctx.stroke();
        }
        for (let i = 0; i < CANVAS_HEIGHT; i += 50) {
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(CANVAS_WIDTH, i); ctx.stroke();
        }
      }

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
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-40, -60, (f.health / f.maxHealth) * 80, 8);
        ctx.restore();
      });

      // Draw Enemies
      enemiesRef.current.forEach(e => {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rotation);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-20, -15, 40, 30); // Body
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(0, -5, 30, 10); // Turret
        ctx.restore();
        // Health bar
        ctx.fillStyle = '#222';
        ctx.fillRect(e.x - 20, e.y - 30, 40, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(e.x - 20, e.y - 30, (e.health / e.maxHealth) * 40, 4);
      });

      // Draw Player
      const drawP = playerRef.current;
      const isInvulnerable = Date.now() < invulnerableUntil.current;
      
      if (!isInvulnerable || Math.floor(Date.now() / 100) % 2 === 0) {
        ctx.save();
        ctx.translate(drawP.x, drawP.y);
        ctx.rotate(drawP.rotation);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-20, -15, 40, 30); // Body
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(0, -5, 30, 10); // Turret
        ctx.restore();
        // Health bar
        ctx.fillStyle = '#222';
        ctx.fillRect(drawP.x - 20, drawP.y - 30, 40, 4);
        ctx.fillStyle = isInvulnerable ? '#3b82f6' : '#22c55e';
        ctx.fillRect(drawP.x - 20, drawP.y - 30, (drawP.health / drawP.maxHealth) * 40, 4);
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

      animationFrameId = requestAnimationFrame(update);
    };

    animationFrameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationFrameId);
  }, [stage, onGameOver, onVictory]);

  return (
    <div className="w-full h-screen bg-neutral-900 flex items-center justify-center overflow-hidden relative">
      <canvas 
        ref={canvasRef} 
        width={CANVAS_WIDTH} 
        height={CANVAS_HEIGHT} 
        className="bg-neutral-950 shadow-2xl border border-white/5 max-w-full max-h-full object-contain"
      />
      
      {/* HUD */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-start pointer-events-none">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
            <Shield className="text-green-500" size={18} />
            <div className="w-48 h-2 bg-neutral-800 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-green-500"
                animate={{ width: `${(hudState.playerHealth / hudState.playerMaxHealth) * 100}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
            <Heart className="text-red-500 fill-red-500" size={18} />
            <div className="flex gap-1">
              {Array.from({ length: 3 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={false}
                  animate={{ 
                    scale: i < hudState.playerLives ? 1 : 0.8,
                    opacity: i < hudState.playerLives ? 1 : 0.2
                  }}
                  className="w-4 h-4"
                >
                  <Heart size={16} className={i < hudState.playerLives ? "text-red-500 fill-red-500" : "text-neutral-600"} />
                </motion.div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
            <FactoryIcon className="text-orange-500" size={18} />
            <span className="text-white font-bold text-sm uppercase tracking-widest">
              Factories: {hudState.factoriesCount}
            </span>
          </div>
        </div>

        <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-3">
          <Skull className="text-red-500" size={18} />
          <span className="text-white font-bold text-sm uppercase tracking-widest">
            Enemies: {hudState.enemiesCount}
          </span>
        </div>
      </div>

      {/* Minimap */}
      <div className="absolute top-24 right-6 w-48 h-32 bg-black/60 backdrop-blur-md border border-white/10 rounded-lg overflow-hidden pointer-events-none">
        <div className="relative w-full h-full">
          {/* Player on minimap */}
          <div 
            className="absolute w-2 h-2 bg-green-500 rounded-full shadow-[0_0_5px_#22c55e]"
            style={{ 
              left: `${(hudState.playerX / CANVAS_WIDTH) * 100}%`, 
              top: `${(hudState.playerY / CANVAS_HEIGHT) * 100}%`,
              transform: 'translate(-50%, -50%)'
            }}
          />
          {/* Factories on minimap */}
          {factoriesRef.current.map(f => (
            <div 
              key={f.id}
              className="absolute w-3 h-3 bg-orange-500 rounded-sm"
              style={{ 
                left: `${(f.x / CANVAS_WIDTH) * 100}%`, 
                top: `${(f.y / CANVAS_HEIGHT) * 100}%`,
                transform: 'translate(-50%, -50%)'
              }}
            />
          ))}
          {/* Enemies on minimap */}
          {enemiesRef.current.map(e => (
            <div 
              key={e.id}
              className="absolute w-1.5 h-1.5 bg-red-500 rounded-full"
              style={{ 
                left: `${(e.x / CANVAS_WIDTH) * 100}%`, 
                top: `${(e.y / CANVAS_HEIGHT) * 100}%`,
                transform: 'translate(-50%, -50%)'
              }}
            />
          ))}
          {/* Obstacles on minimap */}
          {obstacles.current.map((obs, i) => (
            <div 
              key={i}
              className="absolute bg-white/10"
              style={{ 
                left: `${(obs.x / CANVAS_WIDTH) * 100}%`, 
                top: `${(obs.y / CANVAS_HEIGHT) * 100}%`,
                width: `${(obs.w / CANVAS_WIDTH) * 100}%`,
                height: `${(obs.h / CANVAS_HEIGHT) * 100}%`,
              }}
            />
          ))}
        </div>
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] text-white/40 font-bold uppercase tracking-tighter">Tactical Map</div>
      </div>

      {/* Controls */}
      <Joystick 
        settings={settings} 
        onMove={(dir) => { joystickDir.current = dir; }} 
      />

      <button 
        onClick={handleShoot}
        className="fixed bottom-12 right-12 w-24 h-24 bg-orange-500/80 hover:bg-orange-500 rounded-full flex items-center justify-center border-4 border-white/20 shadow-2xl active:scale-90 transition-all group"
        style={{ opacity: settings.joystickOpacity }}
      >
        <Crosshair size={40} className="text-white group-active:rotate-45 transition-transform" />
      </button>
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
  const [isPortrait, setIsPortrait] = useState(false);
  const [settings, setSettings] = useState<GameSettings>({
    volume: 0.8,
    quality: 'high',
    joystickSize: 150,
    joystickOpacity: 0.7,
    joystickPosition: { x: 50, y: 50 },
  });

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
    setGameState('VICTORY');
  };

  const nextStage = () => {
    setStage(prev => prev + 1);
    setGameState('PLAYING');
  };

  const resetGame = () => {
    setStage(1);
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
              onStart={handleStart} 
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
              onGameOver={() => setGameState('GAMEOVER')} 
              onVictory={handleVictory} 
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
