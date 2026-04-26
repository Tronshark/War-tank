import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Settings, 
  LogOut, 
  Volume2, 
  Monitor, 
  Gamepad2, 
  ChevronLeft,
  ChevronRight,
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
  X,
  Target,
  MoveHorizontal,
  Move,
  Plus,
  Compass,
  Smartphone,
  User
} from 'lucide-react';

import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';

const TankModelViewer = ({ model, rotation }: { model: string; rotation: number }) => {
  const getBarrels = () => {
    switch (model) {
      case 'BASIC': return [{ x: 0, y: -20, z: 15, rot: 0 }];
      case 'DUAL': return [{ x: 0, y: -20, z: 15, rot: 0 }, { x: 0, y: 20, z: 15, rot: 180 }];
      case 'FOUR': return [
        { x: 14, y: 0, z: 15, rot: 90 }, 
        { x: -14, y: 0, z: 15, rot: -90 },
        { x: 0, y: 14, z: 15, rot: 180 },
        { x: 0, y: -14, z: 15, rot: 0 }
      ];
      case 'EIGHT': return Array.from({ length: 8 }).map((_, i) => ({
        x: Math.sin(i * (Math.PI / 4)) * 16,
        y: Math.cos(i * (Math.PI / 4)) * 16,
        z: 15,
        rot: i * 45
      }));
      default: return [{ x: 0, y: -20, z: 15, rot: 0 }];
    }
  };

  return (
    <div className="relative w-48 h-48 [perspective:1000px] flex items-center justify-center">
      <motion.div
        style={{ transformStyle: 'preserve-3d', rotateY: rotation }}
        animate={{ rotateX: 30 }}
        className="relative w-24 h-24"
      >
        {/* Container for orientation correction - Rotates the entire tank to point right */}
        <div style={{ transform: 'rotateZ(90deg)', transformStyle: 'preserve-3d' }} className="w-full h-full relative">
          {/* Chassis - Main Body (Container only, removed background to hide bottom) */}
          <div 
            className="absolute inset-0 bg-transparent"
            style={{ transform: 'translateZ(0px)', transformStyle: 'preserve-3d' }}
          >
            
            {/* Top Plate */}
            <div className="absolute inset-0 bg-neutral-800 border-b-4 border-black/60 rounded-xl" style={{ transform: 'translateZ(12px)' }}>
              {/* Logo Emblem */}
              <div className="absolute inset-0 flex items-center justify-center opacity-40 mix-blend-overlay">
                <svg viewBox="0 0 100 100" className="w-8 h-8 rotate-90">
                  <rect x="20" y="35" width="60" height="30" rx="4" fill="#f97316" />
                  <circle cx="50" cy="50" r="12" fill="#ea580c" />
                  <rect x="50" y="47" width="30" height="6" rx="2" fill="#1c1917" />
                </svg>
              </div>
            </div>
            {/* Side Tracks */}
            <div className="absolute -left-5 top-1 bottom-1 w-5 bg-black border border-white/10 rounded-l-lg" style={{ transform: 'translateZ(6px) rotateY(-90deg)', transformOrigin: 'right' }} />
            <div className="absolute -right-5 top-1 bottom-1 w-5 bg-black border border-white/10 rounded-r-lg" style={{ transform: 'translateZ(6px) rotateY(90deg)', transformOrigin: 'left' }} />
          </div>

          {/* Turret */}
          <div 
            style={{ transformStyle: 'preserve-3d', transform: 'translateZ(18px)' }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 bg-neutral-700 border-2 border-orange-500/50 rounded-lg shadow-2xl"
          >
            {/* Top of Turret */}
            <div className="absolute inset-0 bg-neutral-700 border-b-2 border-black/40 rounded-lg" style={{ transform: 'translateZ(10px)' }}>
              {/* Turret Logo */}
              <div className="absolute inset-0 flex items-center justify-center scale-50 opacity-60">
                <svg viewBox="0 0 100 100" className="w-12 h-12 rotate-[-90deg]">
                  <rect x="20" y="35" width="60" height="30" rx="4" fill="#f97316" />
                  <circle cx="50" cy="50" r="10" fill="#ea580c" />
                </svg>
              </div>
            </div>
            
            {/* Barrels */}
            {getBarrels().map((b, i) => (
              <div 
                key={i}
                className="absolute left-1/2 top-1/2 w-2.5 h-16 bg-gradient-to-t from-orange-700 via-orange-500 to-orange-400 border border-black/40 rounded-full"
                style={{ 
                  transform: `translate(-50%, -50%) translate3d(${b.x}px, ${b.y}px, ${b.z}px) rotateZ(${b.rot || 0}deg)`,
                  boxShadow: b.y < 0 ? '0 -15px 30px rgba(249,115,22,0.5)' : 'none'
                }}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
import { GameState, GameSettings, Point, Tank, Bullet, Factory, Entity, PlayerUpgrades, TerrainType, Obstacle, TankModel, PowerUp, Flight, UserProfile, TankUpgrades, Road } from './types';
import { soundManager } from './services/soundService';
import { StatusBar, StatusBarAnimation } from '@capacitor/status-bar';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { Capacitor } from '@capacitor/core';

// --- Constants ---
const BASE_WORLD_WIDTH = 2000;
const BASE_WORLD_HEIGHT = 1500;
const PLAYER_SPEED = 3;
const ENEMY_SPEED = 1.5;
const BULLET_SPEED = 7;
const SHOOT_COOLDOWN = 500; // ms
const BASE_ENEMY_PRODUCTION_INTERVAL = 10000; // 10s
const FACTORY_HEALTH = 500;
const BULLET_DAMAGE = 20;
const ENEMY_SIZE = 20;
const PLAYER_SIZE = 25;
const PLAYER_BULLET_RANGE = 800;
const ENEMY_BULLET_RANGE = 300;

// --- Components ---


const GameLogo = ({ size = 64, showText = true, className = "", orientation = "vertical" }: { size?: number | 'small' | 'large', showText?: boolean, className?: string, orientation?: "vertical" | "horizontal" }) => {
  const pixelSize = typeof size === 'number' ? size : size === 'small' ? 32 : 120;
  const isHorizontal = orientation === "horizontal";
  return (
    <div className={`flex ${isHorizontal ? 'flex-row items-center gap-3 sm:gap-4' : 'flex-col items-center gap-1'} ${className}`}>
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative flex-shrink-0"
      >
        <svg width={pixelSize} height={pixelSize} viewBox="0 0 100 100" className="drop-shadow-[0_0_15px_rgba(249,115,22,0.5)]">
          {/* Tank Tracks */}
          <rect x="15" y="30" width="70" height="15" rx="4" fill="#1c1917" />
          <rect x="15" y="65" width="70" height="15" rx="4" fill="#1c1917" />
          {/* Tank Body */}
          <rect x="20" y="35" width="60" height="40" rx="8" fill="#f97316" />
          {/* Turret */}
          <circle cx="50" cy="55" r="18" fill="#ea580c" stroke="#1c1917" strokeWidth="2" />
          {/* Barrel */}
          <rect x="50" y="52" width="40" height="6" rx="2" fill="#1c1917" />
          {/* Highlights */}
          <rect x="25" y="40" width="10" height="5" rx="1" fill="rgba(255,255,255,0.2)" />
        </svg>
      </motion.div>
      {showText && size !== 'small' && (
        <div className={`flex flex-col leading-none ${isHorizontal ? 'items-start' : (pixelSize > 80 ? 'items-start' : 'items-center')}`}>
          <h1 className={`${pixelSize > 80 ? 'text-3xl sm:text-5xl' : (isHorizontal ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-3xl')} font-black text-white uppercase italic tracking-tighter leading-none`}>War <span className="text-orange-500">Tank</span></h1>
          <p className={`${pixelSize > 80 || isHorizontal ? 'text-[8px] sm:text-[10px]' : 'text-[7px]'} text-white/40 uppercase font-black tracking-[0.3em] mt-1`}>Factory Siege</p>
        </div>
      )}
    </div>
  );
};

const MainMenu = ({ onStart, onGarage, onOptions, onExit }: { onStart: () => void; onGarage: () => void; onOptions: () => void; onExit: () => void }) => (
  <div className="relative w-full h-screen bg-neutral-950 flex flex-col items-center justify-center overflow-y-auto p-4">
    {/* Procedural Offline Background - Desert Warzone Protocol */}
    <div className="absolute inset-0 z-0 bg-stone-900 overflow-hidden">
      {/* High-Contrast Desert Sun / Sandstorm Gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,#8b5e3c_0%,#4a3728_50%,#000000_100%)]" />
      
      {/* Bright Atmospheric Sunbeam Layer */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[200%] h-full bg-[conic-gradient(from_180deg_at_50%_0%,transparent_0deg,rgba(251,191,36,0.1)_170deg,rgba(251,191,36,0.2)_180deg,rgba(251,191,36,0.1)_190deg,transparent_360deg)] opacity-60 blur-2xl" />

      {/* Large Tactical Tank Silhouette - Bright Iron Giant Style */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.35] pointer-events-none scale-125 rotate-[-8deg] translate-y-12">
        <svg width="800" height="600" viewBox="0 0 800 600" fill="#fbbf24">
          {/* Detailed Hull and Turret with Highlights */}
          <path d="M120 440h560l40-120H80z" /> {/* Lower Hull */}
          <rect x="200" y="300" width="400" height="120" rx="20" /> {/* Main Chassis */}
          <rect x="100" y="440" width="600" height="90" rx="45" /> {/* Tread Guards */}
          <path d="M300 240h200l20-30H280z" /> {/* Command Turret Base */}
          <path d="M320 180h160l30 60H290z" /> {/* Main Turret */}
          <rect x="480" y="200" width="380" height="35" rx="5" /> {/* Massive Rail Cannon */}
          
          {/* Mechanical Details */}
          {[0,1,2,3,4,5,6].map(i => (
            <circle key={i} cx={140 + i * 85} cy={485} r="35" fill="#1a1a1a" stroke="#fbbf24" strokeWidth="4" />
          ))}
          <rect x="250" y="320" width="80" height="10" fill="#1a1a1a" rx="2" /> {/* Armor Plating */}
          <rect x="470" y="320" width="80" height="10" fill="#1a1a1a" rx="2" /> {/* Armor Plating */}
        </svg>
      </div>

      {/* Military Grid Pattern - Bright Reinforced Grid */}
      <div className="absolute inset-0 opacity-[0.25]" 
        style={{ 
          backgroundImage: `linear-gradient(rgba(251,191,36,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.5) 1px, transparent 1px)`,
          backgroundSize: '50px 50px' 
        }} 
      />

      {/* Dynamic Dust Particles (Procedural) */}
      <div className="absolute inset-0 opacity-40">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ x: Math.random() * 100 + '%', y: '110%', opacity: 0 }}
            animate={{ 
              y: '-10%', 
              x: (Math.random() * 100 - 10) + '%',
              opacity: [0, 1, 0] 
            }}
            transition={{ 
              duration: 5 + Math.random() * 10, 
              repeat: Infinity, 
              delay: Math.random() * 5 
            }}
            className="absolute w-1 h-1 bg-amber-200 rounded-full blur-[1px]"
          />
        ))}
      </div>

      {/* Atmospheric Fog and Lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.6)_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-amber-500/10" />
    </div>

    {/* Tactical Overlay UI elements */}
    <div className="absolute inset-0 z-0 opacity-20 pointer-events-none font-mono">
       <div className="absolute top-10 left-10 p-4 border-l border-t border-orange-500/40">
         <p className="text-[10px] text-orange-500 uppercase font-black tracking-widest animate-pulse">Scanning...</p>
         <p className="text-[8px] text-white/40 mt-1 uppercase">LOC: SEC-7.G // FRT-01</p>
       </div>
       <div className="absolute bottom-10 right-10 p-4 border-r border-b border-orange-500/40 text-right">
         <p className="text-[8px] text-white/40 uppercase">System Active // V1.0.8</p>
         <p className="text-[10px] text-orange-500 uppercase font-black mt-1">Ready for Deploy</p>
       </div>
    </div>

    {/* Background Pattern Overlay */}
    <div className="absolute inset-0 opacity-40 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-[radial-gradient(#f9731611_1px,transparent_1px)] bg-[length:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_48%,#f9731608_49%,#f9731608_51%,transparent_52%)] bg-[length:100px_100px]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-orange-500/20 to-transparent" />
    </div>

    {/* TOP RIGHT LOGO AND NAME */}
    <motion.div 
      initial={{ x: 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="absolute top-4 right-4 sm:top-8 sm:right-8 z-20 text-right"
    >
      <GameLogo size={48} orientation="horizontal" className="!items-center !justify-end" />
    </motion.div>

    <div className="relative z-10 flex flex-col items-center my-auto">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full max-w-md mt-2 sm:mt-4">
        <MenuButton icon={<Play size={18} />} label="Start" onClick={onStart} primary />
        <MenuButton icon={<ZapIcon size={18} />} label="Garage" onClick={onGarage} />
        <MenuButton icon={<Settings size={18} />} label="Options" onClick={onOptions} />
        <MenuButton icon={<LogOut size={18} />} label="Exit" onClick={onExit} />
      </div>
    </div>
  </div>
);

const MenuButton = ({ icon, label, onClick, primary = false }: { icon: any; label: string; onClick: () => void; primary?: boolean }) => (
  <motion.button
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    className={`flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-black uppercase tracking-[0.2em] text-[10px] sm:text-xs transition-all shadow-lg ${
      primary 
        ? 'bg-orange-500 text-white shadow-orange-500/20 hover:bg-orange-400 border border-orange-400/50' 
        : 'bg-black/60 text-white/90 hover:text-white hover:bg-black/80 border border-white/10 backdrop-blur-md hover:border-white/30'
    }`}
  >
    {icon}
    {label}
  </motion.button>
);

const FloatingControls = ({ settings, onMove, onFireChange }: { 
  settings: GameSettings; 
  onMove: (dir: Point) => void;
  onFireChange: (firing: boolean) => void;
}) => {
  const [joystick, setJoystick] = useState<{ active: boolean; base: Point; knob: Point } | null>(null);
  const [isFiring, setIsFiring] = useState(false);
  const joystickTouchId = useRef<number | null>(null);
  const fireTouchId = useRef<number | null>(null);

  const getPosInPixels = (pos: { x: number, y: number }) => {
    return {
      x: (pos.x / 100) * window.innerWidth,
      y: (pos.y / 100) * window.innerHeight
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    // Only handle if touch started on the overlay itself, not children UI
    if (e.target !== e.currentTarget) return;

    const joystickPx = getPosInPixels(settings.joystickPosition);
    const firePx = getPosInPixels(settings.fireButtonPosition);

    const distToJoystick = Math.sqrt(Math.pow(e.clientX - joystickPx.x, 2) + Math.pow(e.clientY - joystickPx.y, 2));
    const distToFire = Math.sqrt(Math.pow(e.clientX - firePx.x, 2) + Math.pow(e.clientY - firePx.y, 2));

    // Joystick: If touched within range or left half (to keep it easy)
    if (joystickTouchId.current === null && (distToJoystick < settings.joystickSize || e.clientX < window.innerWidth / 2)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      joystickTouchId.current = e.pointerId;
      setJoystick({
        active: true,
        base: joystickPx,
        knob: { x: 0, y: 0 }
      });
      
      // Initial move if touched away from center
      const dx = e.clientX - joystickPx.x;
      const dy = e.clientY - joystickPx.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxRadius = settings.joystickSize / 2;
      const clampedDist = Math.min(dist, maxRadius);
      const moveX = dist > 0 ? (dx / dist) * clampedDist : 0;
      const moveY = dist > 0 ? (dy / dist) * clampedDist : 0;
      
      setJoystick(prev => prev ? { ...prev, knob: { x: moveX, y: moveY } } : null);
      onMove({ x: moveX / maxRadius, y: moveY / maxRadius });
    } 
    // Fire Button: If touched within range or right half
    else if (fireTouchId.current === null && (distToFire < settings.fireButtonSize || e.clientX >= window.innerWidth / 2)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      fireTouchId.current = e.pointerId;
      setIsFiring(true);
      onFireChange(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerId === joystickTouchId.current) {
      const joystickPx = getPosInPixels(settings.joystickPosition);
      let dx = e.clientX - joystickPx.x;
      let dy = e.clientY - joystickPx.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxRadius = settings.joystickSize / 2;
      
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      
      setJoystick(prev => prev ? { ...prev, knob: { x: dx, y: dy } } : null);
      onMove({ x: dx / maxRadius, y: dy / maxRadius });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.pointerId === joystickTouchId.current) {
      joystickTouchId.current = null;
      setJoystick(null);
      onMove({ x: 0, y: 0 });
    } else if (e.pointerId === fireTouchId.current) {
      fireTouchId.current = null;
      setIsFiring(false);
      onFireChange(false);
    }
  };

  const joystickPx = getPosInPixels(settings.joystickPosition);
  const firePx = getPosInPixels(settings.fireButtonPosition);

  return (
    <div 
      className="absolute inset-0 z-40 touch-none select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Joystick Visual */}
      <div 
        className="absolute rounded-full border-2 border-white/10 bg-white/5 backdrop-blur-sm transition-opacity"
        style={{
          width: settings.joystickSize,
          height: settings.joystickSize,
          left: joystickPx.x,
          top: joystickPx.y,
          transform: 'translate(-50%, -50%)',
          opacity: joystick ? settings.joystickOpacity : settings.joystickOpacity * 0.3,
          pointerEvents: 'none'
        }}
      >
        <motion.div 
          className="absolute bg-orange-500 rounded-full shadow-[0_0_20px_rgba(249,115,22,0.4)]"
          style={{
            width: settings.joystickSize * 0.4,
            height: settings.joystickSize * 0.4,
            left: '50%',
            top: '50%',
            marginLeft: -(settings.joystickSize * 0.2),
            marginTop: -(settings.joystickSize * 0.2),
            x: joystick?.knob.x || 0,
            y: joystick?.knob.y || 0
          }}
        />
      </div>

      {/* Fire Button Visual */}
      <div 
        className={`absolute rounded-full border-2 flex items-center justify-center transition-all ${isFiring ? 'border-orange-500 bg-orange-500/40 scale-90' : 'border-white/10 bg-white/5'}`}
        style={{
          width: settings.fireButtonSize,
          height: settings.fireButtonSize,
          left: firePx.x,
          top: firePx.y,
          transform: 'translate(-50%, -50%)',
          opacity: settings.fireButtonOpacity,
          pointerEvents: 'none'
        }}
      >
        <Crosshair size={settings.fireButtonSize * 0.4} className={`${isFiring ? 'text-white' : 'text-orange-500/50'}`} />
      </div>
    </div>
  );
};

const ControlCalibrator = ({ settings, setSettings, onSave }: { 
  settings: GameSettings; 
  setSettings: (s: GameSettings) => void; 
  onSave: () => void;
}) => {
  const [activeElement, setActiveElement] = useState<'joystick' | 'fire' | 'tank' | null>(null);
  const pointers = useRef<Map<number, { x: number, y: number }>>(new Map());
  const initialDist = useRef<number | null>(null);
  const initialSize = useRef<number>(150);
  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && activeElement && activeElement !== 'tank') {
      const pts = Array.from(pointers.current.values()) as { x: number, y: number }[];
      initialDist.current = Math.sqrt(Math.pow(pts[0].x - pts[1].x, 2) + Math.pow(pts[0].y - pts[1].y, 2));
      initialSize.current = activeElement === 'joystick' ? settings.joystickSize : settings.fireButtonSize;
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !activeElement) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 1 && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const pctX = ((e.clientX - rect.left) / rect.width) * 100;
      const pctY = ((e.clientY - rect.top) / rect.height) * 100;
      const boundedX = Math.max(0, Math.min(100, pctX));
      const boundedY = Math.max(0, Math.min(100, pctY));

      if (activeElement === 'joystick') setSettings({ ...settings, joystickPosition: { x: boundedX, y: boundedY } });
      else if (activeElement === 'fire') setSettings({ ...settings, fireButtonPosition: { x: boundedX, y: boundedY } });
      else if (activeElement === 'tank') setSettings({ ...settings, tankAnchor: { x: boundedX, y: boundedY } });
    }

    if (pointers.current.size === 2 && initialDist.current !== null && activeElement !== 'tank') {
      const pts = Array.from(pointers.current.values()) as { x: number, y: number }[];
      const currentDist = Math.sqrt(Math.pow(pts[0].x - pts[1].x, 2) + Math.pow(pts[0].y - pts[1].y, 2));
      const scale = currentDist / initialDist.current;
      const newSize = Math.max(50, Math.min(400, initialSize.current * scale));
      if (activeElement === 'joystick') setSettings({ ...settings, joystickSize: newSize });
      else if (activeElement === 'fire') setSettings({ ...settings, fireButtonSize: newSize });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) initialDist.current = null;
  };

  return (
    <div ref={containerRef} className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-xl overflow-hidden touch-none" onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
      <div className="absolute inset-y-0 left-1/2 w-[1px] bg-white/5 z-0" />
      <div className="absolute inset-x-0 top-1/2 h-[1px] bg-white/5 z-0" />
      
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 text-white/5 font-black text-6xl uppercase tracking-tighter select-none pointer-events-none text-center">Controls<br/>Zone</div>
      <div className="absolute top-1/2 left-3/4 -translate-y-1/2 text-white/5 font-black text-6xl uppercase tracking-tighter select-none pointer-events-none text-center">Combat<br/>Zone</div>

      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-[310]">
        <div className="bg-neutral-900/95 p-2 px-4 rounded-2xl border border-white/10 shadow-2xl flex items-center gap-4">
          <button 
            onClick={(e) => { 
              e.stopPropagation();
              setSettings({ 
                ...settings, 
                joystickSize: 150, joystickOpacity: 0.7, joystickPosition: { x: 25, y: 75 },
                fireButtonSize: 100, fireButtonOpacity: 0.7, fireButtonPosition: { x: 80, y: 70 },
                tankAnchor: { x: 50, y: 50 }
              });
              setActiveElement(null);
            }}
            className="py-1.5 px-4 bg-white/5 text-white/60 font-black uppercase tracking-widest text-[8px] rounded-lg border border-white/10 hover:bg-white/10 transition-colors"
          >
            Reset
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onSave(); setActiveElement(null); }}
            className="py-1.5 px-4 bg-orange-500 text-white font-black uppercase tracking-widest text-[8px] rounded-lg shadow-lg hover:bg-orange-400 transition-colors"
          >
            Save & Exit
          </button>
        </div>

        <AnimatePresence>
          {activeElement && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="bg-neutral-900/95 p-3 rounded-xl border border-white/10 shadow-xl w-48 space-y-2 text-center">
              <span className="text-[7px] text-white/40 uppercase font-black tracking-widest block">
                {activeElement === 'joystick' ? 'Joystick' : activeElement === 'fire' ? 'Fire' : 'Tank'} Settings
              </span>
              {(activeElement === 'joystick' || activeElement === 'fire') && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[7px] text-orange-500 font-bold">
                    <span>Opacity</span>
                    <span>{Math.round((activeElement === 'joystick' ? settings.joystickOpacity : settings.fireButtonOpacity) * 100)}%</span>
                  </div>
                  <input type="range" min="0.1" max="1" step="0.1" value={activeElement === 'joystick' ? settings.joystickOpacity : settings.fireButtonOpacity} onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (activeElement === 'joystick') setSettings({ ...settings, joystickOpacity: val });
                    else setSettings({ ...settings, fireButtonOpacity: val });
                  }} onPointerDown={(e) => e.stopPropagation()} className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500" />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className={`absolute border-2 rounded-full flex flex-col items-center justify-center transition-all ${activeElement === 'joystick' ? 'border-orange-500 bg-orange-500/20 z-20 scale-105 shadow-[0_0_30px_rgba(249,115,22,0.4)]' : 'border-white/10 bg-white/5 z-10'}`} style={{ width: settings.joystickSize, height: settings.joystickSize, left: `${settings.joystickPosition.x}%`, top: `${settings.joystickPosition.y}%`, transform: 'translate(-50%, -50%)', opacity: settings.joystickOpacity, touchAction: 'none' }} onPointerDown={(e) => { e.stopPropagation(); setActiveElement('joystick'); handlePointerDown(e); }} onPointerMove={handlePointerMove}>
        <div className="w-1/3 h-1/3 bg-orange-500/50 rounded-full" />
        <span className={`absolute -top-6 text-[7px] font-black uppercase tracking-widest whitespace-nowrap transition-colors ${activeElement === 'joystick' ? 'text-orange-500' : 'text-white/40'}`}>Joystick Position</span>
      </div>

      <div className={`absolute border-2 rounded-full flex flex-col items-center justify-center transition-all ${activeElement === 'fire' ? 'border-orange-500 bg-orange-500/20 z-20 scale-105 shadow-[0_0_30px_rgba(249,115,22,0.4)]' : 'border-white/10 bg-white/5 z-10'}`} style={{ width: settings.fireButtonSize, height: settings.fireButtonSize, left: `${settings.fireButtonPosition.x}%`, top: `${settings.fireButtonPosition.y}%`, transform: 'translate(-50%, -50%)', opacity: settings.fireButtonOpacity, touchAction: 'none' }} onPointerDown={(e) => { e.stopPropagation(); setActiveElement('fire'); handlePointerDown(e); }} onPointerMove={handlePointerMove}>
        <Crosshair size={settings.fireButtonSize * 0.4} className={`transition-colors ${activeElement === 'fire' ? 'text-orange-500' : 'text-orange-500/30'}`} />
        <span className={`absolute -top-6 text-[7px] font-black uppercase tracking-widest whitespace-nowrap transition-colors ${activeElement === 'fire' ? 'text-orange-500' : 'text-white/40'}`}>Fire Position</span>
      </div>

      <div className={`absolute border-2 rounded-xl flex flex-col items-center justify-center transition-all ${activeElement === 'tank' ? 'border-orange-500 bg-orange-500/20 z-20 scale-105 shadow-[0_0_30px_rgba(249,115,22,0.4)]' : 'border-white/10 bg-white/5 z-10'}`} style={{ width: 80, height: 80, left: `${settings.tankAnchor.x}%`, top: `${settings.tankAnchor.y}%`, transform: 'translate(-50%, -50%)', touchAction: 'none', cursor: 'move' }} onPointerDown={(e) => { e.stopPropagation(); setActiveElement('tank'); handlePointerDown(e); }} onPointerMove={handlePointerMove}>
        <div className="relative">
          <div className="w-8 h-10 bg-orange-500 rounded-sm" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-orange-600 rounded-full border border-white/20" />
          <div className="absolute top-1 w-1 h-6 bg-orange-700 left-1/2 -translate-x-1/2 rounded-full" />
        </div>
        <span className={`absolute -top-6 text-[7px] font-black uppercase tracking-widest whitespace-nowrap transition-colors ${activeElement === 'tank' ? 'text-orange-500' : 'text-white/40'}`}>Tank Anchor</span>
      </div>
    </div>
  );
};

const OptionsMenu = ({ 
  settings, 
  setSettings, 
  userProfile, 
  setUserProfile, 
  onBack,
}: { 
  settings: GameSettings; 
  setSettings: (s: GameSettings) => void; 
  userProfile: UserProfile;
  setUserProfile: (p: UserProfile) => void;
  onBack: () => void;
}) => {
  const [calibrating, setCalibrating] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user] = useAuthState(auth);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Sign in failed", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setAuthError("Sign-in window was closed. Please try again.");
      } else if (err.code === 'auth/cancelled-popup-request') {
        setAuthError("Multiple sign-in attempts detected.");
      } else if (err.code === 'auth/popup-blocked') {
        setAuthError("Popup was blocked by your browser. Please allow popups for this site.");
      } else {
        setAuthError("Authentication failed. Please check your connection.");
      }
    }
  };

  const ProfileIndicator = () => (
    <button 
      onClick={() => setIsProfileModalOpen(true)}
      className="absolute top-4 right-4 flex items-center justify-center w-10 h-10 bg-orange-500 rounded-full border-2 border-white/20 shadow-lg hover:scale-105 transition-transform overflow-hidden z-50"
    >
      {userProfile.profilePic ? (
        <img src={userProfile.profilePic} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <span className="text-white font-black text-xl leading-none">
          {userProfile.username ? userProfile.username[0].toUpperCase() : '?'}
        </span>
      )}
    </button>
  );

  const ProfileModal = () => {
    const [newName, setNewName] = useState(userProfile.username);
    const [newPic, setNewPic] = useState(userProfile.profilePic || '');

    const defaultPics = [
      'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2Y5NzMxNiIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNTAiIHI9IjMwIiBmaWxsPSIjZWE1ODBjIi8+PC9zdmc+',
      'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzM0ZDgyZiIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNTAiIHI9IjMwIiBmaWxsPSIjMTRhNzI0Ii8+PC9zdmc+',
      'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzNkOGJlZiIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNTAiIHI9IjMwIiBmaWxsPSIjMWQ0ZWQ4Ii8+PC9zdmc+',
      'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2E4NWRhNyIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNTAiIHI9IjMwIiBmaWxsPSIjNmIwNGFhIi8+PC9zdmc+',
      'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2VmNDQ0NCIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNTAiIHI9IjMwIiBmaWxsPSIjYjkxYzFjIi8+PC9zdmc+'
    ];

    const handleSave = async () => {
      const updatedProfile = { ...userProfile, username: newName || 'Soldier', profilePic: newPic };
      setUserProfile(updatedProfile);
      localStorage.setItem('war-tank-profile', JSON.stringify(updatedProfile));
      if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), updatedProfile, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
      }
      setIsProfileModalOpen(false);
    };

    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
      >
        <motion.div 
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          className="w-full max-w-3xl bg-neutral-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[90vh]"
        >
          {/* Left Side */}
          <div className="hidden md:flex md:w-1/3 bg-orange-600/10 border-r border-white/5 flex-col items-center justify-center p-8 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-orange-500/10 to-transparent" />
            <User size={80} className="text-orange-500 mb-6 relative z-10" />
            <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter relative z-10">User <span className="text-orange-500">Profile</span></h2>
            <p className="text-white/40 text-[10px] uppercase tracking-widest font-black mt-2 relative z-10">Command Identity</p>
          </div>

          {/* Right Side */}
          <div className="flex-1 p-6 sm:p-8 space-y-6">
            <div className="flex justify-between items-center md:hidden mb-4">
              <h2 className="text-xl font-black text-white uppercase italic tracking-tighter">User <span className="text-orange-500">Profile</span></h2>
              <button onClick={() => setIsProfileModalOpen(false)} className="text-white/40 hover:text-white transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <button 
              onClick={() => setIsProfileModalOpen(false)} 
              className="hidden md:absolute md:top-6 md:right-6 text-white/40 hover:text-white transition-colors p-2"
            >
              <X size={24} />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-white/40 uppercase tracking-widest px-2">Identification</label>
                  <input 
                    type="text" 
                    value={newName} 
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-bold outline-none focus:border-orange-500 transition-colors"
                    placeholder="Enter Username"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-white/40 uppercase tracking-widest px-2">Combat Avatar</label>
                  <div className="flex flex-wrap gap-2 px-2">
                    {defaultPics.map((url, i) => (
                      <button 
                        key={i}
                        onClick={() => setNewPic(url)}
                        className={`w-10 h-10 rounded-lg overflow-hidden border-2 transition-all ${newPic === url ? 'border-orange-500 scale-110' : 'border-transparent opacity-50 hover:opacity-100 hover:scale-105'}`}
                      >
                        <img src={url} alt={`Avatar ${i}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-[10px] font-black text-white/40 uppercase tracking-widest px-2">Cloud Sync</label>
                {authError && <div className="text-red-500 text-[10px] font-black uppercase mb-2">{authError}</div>}
                {!user ? (
                  <button onClick={handleGoogleSignIn} className="w-full py-4 bg-white text-black font-black uppercase tracking-widest text-[10px] rounded-2xl flex items-center justify-center gap-3 shadow-xl">
                    Sync Account
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-2xl">
                      <p className="text-green-500 font-black text-[8px] uppercase">Linked: {user.email}</p>
                    </div>
                    <button onClick={() => signOut(auth)} className="text-red-500 font-black uppercase text-[8px]">Sign Out</button>
                  </div>
                )}
              </div>
            </div>

            <button onClick={handleSave} className="w-full py-4 bg-orange-500 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl">
              Save Settings
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  };

  return (
    <div className="w-full h-screen bg-neutral-950 flex flex-col items-center justify-center p-4 relative overflow-y-auto">
      <button 
        onClick={onBack} 
        className="absolute top-4 left-4 flex items-center gap-2 text-white/60 hover:text-white transition-colors bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 z-50"
      >
        <ChevronLeft size={16} />
        <span className="font-black uppercase tracking-widest text-[10px]">Back</span>
      </button>

      <ProfileIndicator />

      <AnimatePresence>
        {isProfileModalOpen && <ProfileModal />}
      </AnimatePresence>

      {calibrating && (
        <ControlCalibrator settings={settings} setSettings={setSettings} onSave={() => setCalibrating(false)} />
      )}
      
      {!calibrating && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-xl space-y-6 relative z-10">
          <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
            <div>
              <h3 className="text-white/40 text-[10px] font-black uppercase mb-4 tracking-widest flex items-center gap-2"><Trophy size={14}/> Difficulty Level</h3>
              <div className="grid grid-cols-3 gap-2">
                {['EASY', 'MEDIUM', 'HARD'].map((d) => (
                  <button key={d} onClick={() => setSettings({ ...settings, difficulty: d as any })} className={`py-3 rounded-xl font-black text-[10px] border transition-all ${settings.difficulty === d ? 'bg-orange-500 text-white border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.4)]' : 'bg-white/5 text-white/40 border-white/10 hover:bg-white/10'}`}>{d}</button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-white/40 text-[10px] font-black uppercase tracking-widest flex items-center gap-2"><Volume2 size={14}/> System Volume</h3>
              <input type="range" min="0" max="1" step="0.01" value={settings.volume} onChange={(e) => setSettings({ ...settings, volume: parseFloat(e.target.value) })} className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500" />
            </div>

            <div className="pt-4 border-t border-white/5">
              <button onClick={() => setCalibrating(true)} className="w-full py-4 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl flex items-center justify-center gap-3 border border-white/10 transition-all active:scale-[0.98]">
                <Move size={18} className="text-orange-500" /> 
                Customize Layout
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

const LevelSelect = ({ currentStage, onSelect, onBack }: { currentStage: number; onSelect: (level: number) => void; onBack: () => void }) => {
  const levels = Array.from({ length: 12 }, (_, i) => i + 1);
  
  return (
    <div className="w-full h-screen bg-neutral-950 flex flex-col items-center justify-center p-4 relative overflow-y-auto">
      <button 
        onClick={onBack} 
        className="absolute top-4 left-4 flex items-center gap-2 text-white/60 hover:text-white transition-colors bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 z-50"
      >
        <ChevronLeft size={16} />
        <span className="font-black uppercase tracking-widest text-[10px]">Back</span>
      </button>

      <div className="my-auto flex flex-col items-center w-full">
        <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tighter mb-4 sm:mb-6 italic">Select <span className="text-orange-500">Mission</span></h2>

        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 sm:gap-3 max-w-2xl w-full">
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
  </div>
);
};

const TutorialOverlay = ({ onComplete }: { onComplete: () => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
    >
      <div className="max-w-md space-y-8">
        <div className="space-y-4">
          <h2 className="text-4xl font-black text-white uppercase italic tracking-tighter">Tactical <span className="text-orange-500">Briefing</span></h2>
          <p className="text-white/60 uppercase tracking-widest text-xs leading-relaxed">Welcome Commander. Here are your field controls.</p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="w-20 h-20 mx-auto bg-white/5 rounded-full border border-white/10 flex items-center justify-center relative">
              <div className="absolute inset-0 border-2 border-orange-500/30 rounded-full animate-ping" />
              <div className="w-8 h-8 bg-orange-500 rounded-full" />
            </div>
            <div className="space-y-1">
              <p className="text-orange-500 font-black uppercase tracking-widest text-[10px]">Left Side</p>
              <p className="text-white font-black uppercase tracking-tighter text-sm italic">Movement</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="w-20 h-20 mx-auto bg-white/5 rounded-full border border-white/10 flex items-center justify-center relative">
              <div className="absolute inset-0 border-2 border-orange-500/30 rounded-full animate-ping" />
              <Crosshair className="text-orange-500" size={32} />
            </div>
            <div className="space-y-1">
              <p className="text-orange-500 font-black uppercase tracking-widest text-[10px]">Right Side</p>
              <p className="text-white font-black uppercase tracking-tighter text-sm italic">Fire</p>
            </div>
          </div>
        </div>

        <button 
          onClick={onComplete}
          className="w-full py-4 bg-orange-500 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-[0_0_30px_rgba(249,115,22,0.3)] hover:bg-orange-400 transition-all active:scale-95"
        >
          Begin Mission
        </button>
      </div>
    </motion.div>
  );
};

const IntroCinematic = ({ onComplete }: { onComplete: () => void }) => {
  const [step, setStep] = useState(0);
  
  const subtitles = [
    "Welcome to war tank soldier,",
    "our enemy is preparing for war against us, we need to stop that.",
    "the mission is to destroy the enemies factroy asap,",
    "Your tank is ready to battle, good luck solider"
  ];

  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 4000),
      setTimeout(() => setStep(2), 8000),
      setTimeout(() => setStep(3), 12000),
      setTimeout(() => onComplete(), 16000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, [onComplete]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-neutral-950 flex flex-col items-center justify-center overflow-hidden"
    >
      {/* War Field Visual (CSS Pattern) */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff05_2px,transparent_2px)] bg-[length:60px_60px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(249,115,22,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(249,115,22,0.02)_1px,transparent_1px)] bg-[length:100px_100px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-transparent to-neutral-950" />
      </div>

      {/* Cinematic Animation */}
      <div className="relative w-full h-full flex items-center justify-center pointer-events-none">
        {/* Enemy Factories Appearing */}
        <AnimatePresence>
          {step >= 1 && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex gap-12 sm:gap-24"
            >
              {[1, 2, 3].map((i) => (
                <motion.div 
                  key={i}
                  initial={{ y: 0 }}
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="flex flex-col items-center gap-2"
                >
                  <div className="p-4 bg-red-900/40 border-2 border-red-500/50 rounded-lg backdrop-blur-sm relative">
                    <FactoryIcon className="text-red-500" size={40} />
                    <motion.div 
                      animate={{ opacity: [0, 1, 0] }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full shadow-[0_0_10px_red]"
                    />
                  </div>
                  <span className="text-[8px] font-black text-red-500 uppercase tracking-widest">Enemy Intel: Factory {i}</span>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Spawning Tanks Animation */}
        {step >= 2 && (
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
            {[1, 2, 3, 4, 5].map((i) => (
              <motion.div
                key={i}
                initial={{ x: -100 - i * 50, y: 150 + (i % 2 === 0 ? 50 : -50), opacity: 0 }}
                animate={{ x: window.innerWidth + 100, opacity: 1 }}
                transition={{ duration: 10, repeat: Infinity, delay: i * 0.5 }}
                className="absolute"
              >
                <div className="relative transform rotate-90">
                  <div className="w-8 h-8 bg-neutral-900 border border-red-500/50 rounded flex items-center justify-center">
                    <Target size={16} className="text-red-500/80" />
                  </div>
                  <motion.div 
                    animate={{ x: [0, 10, 0] }}
                    transition={{ duration: 0.2, repeat: Infinity }}
                    className="absolute -top-4 left-1/2 -translateX-1/2 text-[6px] font-black text-red-500 uppercase"
                  >
                    Hostile
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Subtitles Bar */}
      <div className="absolute bottom-12 left-0 right-0 px-8 flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div 
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.8 }}
            className="text-center px-6 py-3 bg-black/60 backdrop-blur-md border border-white/10 rounded-full max-w-2xl"
          >
            <p className="text-white font-black uppercase text-[10px] sm:text-base tracking-widest italic leading-tight">
              {subtitles[step]}
            </p>
          </motion.div>
        </AnimatePresence>
        
        {/* Skip Prompt */}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          whileHover={{ opacity: 1 }}
          onClick={onComplete}
          className="mt-6 text-[8px] font-black text-white uppercase tracking-[0.5em] hover:text-orange-500 transition-colors"
        >
          [ Skip Briefing ]
        </motion.button>
      </div>

      {/* Scanline Effect */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_rgba(0,0,0,0.4)_100%),linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.02),rgba(0,255,0,0.01),rgba(0,0,118,0.02))] bg-[length:100%_100%,100%_4px,3px_100%] z-50 opacity-40" />
    </motion.div>
  );
};

const Garage = ({ upgrades, onUpgrade, onToggleAbility, onBack }: { upgrades: PlayerUpgrades; onUpgrade: (type: string) => void; onToggleAbility: (type: 'autoFire' | 'autoHeal' | 'autoAim') => void; onBack: () => void }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [modelRotation, setModelRotation] = useState(0);
  const currentTank = upgrades.selectedTank;

  // Reset rotation when changing tanks
  useEffect(() => {
    setModelRotation(0);
  }, [currentIndex]);

  const tanks = [
    { 
      id: 'BASIC', label: 'Lince', ability: 'Standard Front Fire', cost: 0, icon: <Target size={32} />,
      stats: { power: 30, speed: 60, utility: 20 }
    },
    { 
      id: 'DUAL', label: 'KV-11', ability: 'Bi-Directional Fire', cost: 1000, icon: <MoveHorizontal size={32} />,
      stats: { power: 55, speed: 65, utility: 45 }
    },
    { 
      id: 'FOUR', label: 'T-49 Land Battleship', ability: 'OMNI 4-Way Pulse', cost: 2500, icon: <Plus size={32} />,
      stats: { power: 75, speed: 55, utility: 70 }
    },
    { 
      id: 'EIGHT', label: 'P-1000', ability: 'Hyper 8-Way Blast', cost: 5000, icon: <Compass size={32} />,
      stats: { power: 90, speed: 50, utility: 95 }
    },
  ];

  // Set initial index to current tank
  useEffect(() => {
    const idx = tanks.findIndex(t => t.id === currentTank);
    if (idx !== -1) setCurrentIndex(idx);
  }, [currentTank]);

  const displayedTankInfo = tanks[currentIndex];
  const stats = upgrades.tankStats[displayedTankInfo.id as TankModel];
  const isUnlocked = upgrades.unlockedTanks.includes(displayedTankInfo.id as TankModel);

  const nextTank = () => setCurrentIndex((prev) => (prev + 1) % tanks.length);
  const prevTank = () => setCurrentIndex((prev) => (prev - 1 + tanks.length) % tanks.length);

  const upgradeItems = [
    { id: 'damage', label: 'Damage', icon: <Sword size={12} />, cost: (stats.damage - 19) * 100, current: stats.damage },
    { id: 'speed', label: 'Speed', icon: <ZapIcon size={12} />, cost: Math.round((stats.speed - 2.9) * 500), current: stats.speed.toFixed(1) },
    { id: 'cooldown', label: 'Reload', icon: <RotateCw size={12} />, cost: Math.round((501 - stats.cooldown) * 2), current: (1000 / stats.cooldown).toFixed(1) + ' r' },
    { id: 'armor', label: 'Armor', icon: <ShieldCheck size={12} />, cost: (stats.armor - 99) * 5, current: stats.armor },
  ];

  return (
    <div className="w-full h-screen bg-neutral-950 flex flex-col items-center relative overflow-hidden font-sans">
      {/* Background Decorative Glows */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-orange-500/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-500/5 blur-[120px] rounded-full" />
      </div>

      {/* Persistent Header - Absolute to save height */}
      <div className="absolute top-0 left-0 w-full flex items-center justify-between p-3 sm:p-4 z-[100] pointer-events-none">
        <button 
          onClick={onBack} 
          className="flex items-center gap-2 text-white/40 hover:text-white transition-all bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-full border border-white/10 pointer-events-auto backdrop-blur-sm group"
        >
          <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-black uppercase tracking-widest text-[10px] italic">Exit</span>
        </button>

        <div className="flex items-center gap-2 bg-neutral-900/80 px-4 py-1.5 rounded-full border border-white/10 pointer-events-auto backdrop-blur-sm shadow-xl">
          <Coins className="text-orange-500" size={16} />
          <span className="text-sm font-black text-white italic tracking-tighter">{upgrades.credits.toLocaleString()}</span>
        </div>
      </div>

      {/* Main Tactical Console */}
      <div className="w-full h-full flex flex-col items-center justify-center px-2 sm:px-6 py-6 sm:py-8">
        <div className="relative w-full max-w-7xl h-full flex items-center">
          {/* Navigation Arrows - Using larger hitboxes */}
          <button 
            onClick={prevTank}
            className="absolute left-[-1.5rem] sm:left-[-3rem] z-[110] p-4 text-white/20 hover:text-orange-500 transition-all hover:scale-125"
          >
            <ChevronLeft size={48} strokeWidth={3} />
          </button>
          <button 
            onClick={nextTank}
            className="absolute right-[-1.5rem] sm:right-[-3rem] z-[110] p-4 text-white/20 hover:text-orange-500 transition-all hover:scale-125"
          >
            <ChevronRight size={48} strokeWidth={3} />
          </button>

          <AnimatePresence mode="wait">
            <motion.div
              key={displayedTankInfo.id}
              initial={{ opacity: 0, scale: 0.98, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 1.02, filter: 'blur(10px)' }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="w-full h-full bg-neutral-900/40 border border-white/10 rounded-2xl sm:rounded-[2.5rem] flex flex-row p-2 sm:p-6 backdrop-blur-md relative overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              {/* Internal Vignette */}
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-transparent to-black/40" />

              {/* Left Section: Platform Focus */}
              <div className="flex-[1.1] flex flex-col h-full relative z-10 pr-2 sm:pr-6">
                {/* Status Bar */}
                <div className="flex justify-between items-center mb-2">
                  <div className="flex flex-col">
                    <h3 className="text-sm sm:text-xl font-black text-white italic uppercase tracking-tighter leading-none">
                      {displayedTankInfo.label}
                    </h3>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button
                      disabled={displayedTankInfo.id === currentTank || (!isUnlocked && upgrades.credits < displayedTankInfo.cost)}
                      onClick={(e) => { e.stopPropagation(); onUpgrade(displayedTankInfo.id); }}
                      className={`group/btn relative px-2 py-1 sm:px-3 sm:py-1.5 rounded-md text-[7px] sm:text-[9px] font-black uppercase tracking-widest border transition-all flex items-center gap-1.5 ${
                        displayedTankInfo.id === currentTank 
                          ? 'bg-orange-500/10 text-orange-500 border-orange-500/30 cursor-default'
                          : isUnlocked
                            ? 'bg-white text-black hover:bg-orange-500 hover:text-white border-white'
                            : upgrades.credits >= displayedTankInfo.cost
                              ? 'bg-orange-500 text-white hover:bg-orange-400 border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.4)]'
                              : 'bg-neutral-800 text-white/10 border-white/5 cursor-not-allowed'
                      }`}
                    >
                      {displayedTankInfo.id === currentTank && (
                        <div className="w-1 h-1 bg-orange-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(249,115,22,1)]" />
                      )}
                      
                      {displayedTankInfo.id === currentTank 
                        ? 'Selected' 
                        : isUnlocked 
                          ? 'Select Unit' 
                          : displayedTankInfo.cost}

                      {!isUnlocked && upgrades.credits >= displayedTankInfo.cost && (
                        <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white/20 opacity-40 group-hover/btn:animate-shine" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Platform Visualization */}
                <div className="flex-1 flex items-center justify-center relative select-none cursor-grab active:cursor-grabbing">
                  {/* Visual Background Accent */}
                  <div className="absolute w-2/3 h-2/3 bg-orange-500/5 blur-[80px] rounded-full" />
                  
                  <motion.div 
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.1}
                    onDrag={(_, info) => {
                      setModelRotation(prev => prev + info.delta.x * 0.5);
                    }}
                    className="z-10 origin-center scale-75 sm:scale-90 lg:scale-100"
                  >
                    <TankModelViewer 
                      model={displayedTankInfo.id} 
                      rotation={modelRotation} 
                    />
                  </motion.div>
                </div>

                {/* Auto Ability Controls */}
                <div className={`mt-auto pb-2 sm:pb-4 transition-opacity duration-300 ${!isUnlocked ? 'opacity-20 grayscale pointer-events-none' : 'opacity-100'}`}>
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    {[
                      { id: 'autoAim' as const, label: 'Aim', cost: 2000, icon: <RotateCw size={10} />, purchased: stats.autoAimPurchased, enabled: stats.autoAim },
                      { id: 'autoHeal' as const, label: 'Heal', cost: 3000, icon: <ZapIcon size={10} />, purchased: stats.autoHealPurchased, enabled: stats.autoHeal },
                      { id: 'autoFire' as const, label: 'Fire', cost: 4000, icon: <Crosshair size={10} />, purchased: stats.autoFirePurchased, enabled: stats.autoFire },
                    ].map((item) => (
                      <button
                        key={item.id}
                        disabled={!item.purchased && upgrades.credits < item.cost}
                        onClick={() => item.purchased ? onToggleAbility(item.id) : onUpgrade(item.id)}
                        className={`flex flex-col items-center justify-center gap-0.5 py-1 sm:py-1.5 px-1 rounded-lg border transition-all ${
                          item.purchased 
                            ? item.enabled 
                              ? 'bg-orange-500 text-white border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.4)]'
                              : 'bg-white/5 text-white/40 border-white/10 hover:bg-neutral-800'
                            : upgrades.credits >= item.cost
                              ? 'bg-orange-500/10 text-orange-500 border-orange-500/30 hover:bg-orange-500 hover:text-white'
                              : 'bg-neutral-900/50 text-white/5 border-white/5 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 scale-90 sm:scale-100">
                          {React.cloneElement(item.icon as React.ReactElement, { size: 10 })}
                          <span className="text-[6px] sm:text-[7px] font-black uppercase tracking-widest">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {item.purchased ? (
                            <div className={`w-1 h-1 rounded-full ${item.enabled ? 'bg-white animate-pulse' : 'bg-white/20'}`} />
                          ) : (
                            <Coins size={6} className="text-orange-500/60" />
                          )}
                          <span className="text-[7px] sm:text-[8px] font-black tracking-tighter">
                            {item.purchased ? (item.enabled ? 'ACTIVE' : 'IDLE') : `${item.cost}`}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Section: Tuning Protocol */}
              <div className="flex-1 flex flex-col h-full pl-2 sm:pl-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-3 bg-orange-500 rounded-full" />
                    <h4 className="text-[7px] sm:text-[9px] font-black text-white/30 uppercase tracking-[0.3em]">Performance Tuning</h4>
                  </div>
                </div>

                <div className={`grid grid-cols-1 gap-1 flex-1 overflow-y-auto pr-1 custom-scrollbar ${!isUnlocked ? 'opacity-10 grayscale pointer-events-none' : ''}`}>
                  {upgradeItems.map((item) => {
                    const purchased = (item as any).purchased;
                    const canAfford = upgrades.credits >= item.cost;
                    
                    return (
                      <div key={item.id} className="bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 rounded-lg p-2 flex items-center justify-between transition-all group/item">
                        <div className="flex items-center gap-2.5">
                          <div className={`p-1.5 rounded-md transition-colors ${purchased ? 'bg-green-500/10 text-green-500/60' : 'bg-neutral-800 text-orange-500/60 group-hover/item:text-orange-500'}`}>
                            {React.cloneElement(item.icon as React.ReactElement, { size: 10 })}
                          </div>
                          <div>
                            <p className="text-[8px] sm:text-[9px] font-black text-white/80 uppercase leading-none">{item.label}</p>
                            <p className="text-[6px] text-white/20 font-black tracking-widest mt-0.5">{item.current}</p>
                          </div>
                        </div>
                        
                        <button
                          disabled={purchased || !canAfford}
                          onClick={(e) => { e.stopPropagation(); onUpgrade(item.id); }}
                          className={`min-w-[50px] py-1.5 rounded-md font-black uppercase tracking-widest text-[7px] transition-all ${
                            purchased
                              ? 'bg-green-500/10 text-green-500 border border-green-500/20'
                              : canAfford 
                                ? 'bg-orange-500/20 text-orange-500 border border-orange-500/40 hover:bg-orange-500 hover:text-white' 
                                : 'bg-white/[0.02] text-white/10'
                          }`}
                        >
                          {purchased ? 'FULL' : `C:${item.cost}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
                
                {!isUnlocked && (
                  <div className="absolute inset-0 flex items-center justify-center p-8 pointer-events-none">
                    <div className="flex flex-col items-center opacity-40">
                      <Lock size={24} className="text-white/20 mb-2" />
                      <p className="text-[8px] font-black text-white uppercase tracking-[0.4em]">Unit Connection Severed</p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

const TacticalOverlay = ({ visible }: { visible: boolean }) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="fixed top-0 left-0 right-0 z-[100] h-6 sm:h-8 bg-gradient-to-b from-black/80 to-transparent pointer-events-none flex items-center justify-between px-4 sm:px-8"
        >
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse" />
              <span className="text-[8px] font-black text-white/40 uppercase tracking-[0.2em]">Signal Link Active</span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              <div className="w-1 h-1 bg-blue-500 rounded-full" />
              <span className="text-[8px] font-black text-white/40 uppercase tracking-[0.2em]">Grid: 44.20N 12.5E</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2">
                <div className="w-12 h-1 bg-white/10 rounded-full overflow-hidden">
                   <motion.div 
                    initial={{ width: "30%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 3, ease: "linear" }}
                    className="h-full bg-orange-500" 
                   />
                </div>
                <span className="text-[8px] font-black text-white/40 uppercase tracking-[0.2em]">System Sync</span>
             </div>
             <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.3em]">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Game = ({ settings, setSettings, stage, upgrades, onGameOver, onVictory, onReward, onRestart, onBack, isTouchDevice }: { 
  settings: GameSettings; 
  setSettings: (s: GameSettings) => void;
  stage: number; 
  upgrades: PlayerUpgrades;
  onGameOver: () => void; 
  onVictory: () => void;
  onReward: (amount: number) => void;
  onRestart: () => void;
  onBack: () => void;
  isTouchDevice: boolean;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [showTacticalOverlay, setShowTacticalOverlay] = useState(true);
  const [calibrating, setCalibrating] = useState(false);
  const overlayTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      // Re-push state to keep the back-button trap active
      window.history.pushState({ noBackExitsApp: true }, '');
      setIsPaused(true);
    };

    // Push initial trap state
    window.history.pushState({ noBackExitsApp: true }, '');
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    const showOverlayAction = () => {
      setShowTacticalOverlay(true);
      if (overlayTimer.current) clearTimeout(overlayTimer.current);
      overlayTimer.current = setTimeout(() => setShowTacticalOverlay(false), 3000);
    };

    showOverlayAction();
    
    const handleFocus = () => {
      if (isTouchDevice) {
        showOverlayAction();
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      if (overlayTimer.current) clearTimeout(overlayTimer.current);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isTouchDevice]);
  const isFiring = useRef(false);
  
  // Viewport dimensions (the visible area)
  const [viewportSize, setViewportSize] = useState({ width: window.innerWidth, height: window.innerHeight - 60 });
  const viewportRef = useRef(viewportSize);
  
  const VIEWPORT_WIDTH = viewportSize.width;
  const VIEWPORT_HEIGHT = viewportSize.height;

  // Terrain Type based on stage
  const terrain: TerrainType = useMemo(() => {
    const types: TerrainType[] = ['GRASSLAND', 'DESERT', 'SNOW', 'HILLS'];
    return types[(stage - 1) % types.length];
  }, [stage]);

  useEffect(() => {
    viewportRef.current = viewportSize;
  }, [viewportSize]);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setViewportSize({ width, height });
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // World size increases with stage
  const WORLD_WIDTH = BASE_WORLD_WIDTH + (stage - 1) * 600;
  const WORLD_HEIGHT = BASE_WORLD_HEIGHT + (stage - 1) * 400;
  const ENEMY_PRODUCTION_INTERVAL = Math.max(3000, BASE_ENEMY_PRODUCTION_INTERVAL - (stage - 1) * 1000);

  // Camera state
  const camera = useRef({ x: 0, y: 0 });

  // Refs for high-performance game logic (avoids React state lag)
  const currentTankStats = upgrades.tankStats[upgrades.selectedTank];
  const playerRef = useRef<Tank>({
    id: 'player',
    x: 100,
    y: 100,
    rotation: 0,
    health: currentTankStats.armor,
    maxHealth: currentTankStats.armor,
    type: 'player',
    speed: currentTankStats.speed,
    cooldown: currentTankStats.cooldown,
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
  const powerUpsRef = useRef<PowerUp[]>([]);
  const flightRef = useRef<Flight | null>(null);
  const lastHitTimeRef = useRef<number>(0);
  const nextFlightTimeRef = useRef<number>(Date.now() + 30000); // First flight after 30s

  const triggerHaptic = useCallback((duration: number) => {
    if (settings.hapticIntensity > 0 && navigator.vibrate) {
      // Scale duration by intensity (simple approach)
      const scaledDuration = duration * settings.hapticIntensity;
      if (scaledDuration > 0) {
        navigator.vibrate(scaledDuration);
      }
    }
  }, [settings.hapticIntensity]);
  
  // Sync upgrades to player ref
  useEffect(() => {
    const stats = upgrades.tankStats[upgrades.selectedTank];
    playerRef.current.speed = stats.speed;
    playerRef.current.cooldown = stats.cooldown;
    playerRef.current.maxHealth = stats.armor;
    // If health is full or near full, keep it synced with max health
    if (playerRef.current.health > stats.armor) {
      playerRef.current.health = stats.armor;
    }
  }, [upgrades]);

  // State for HUD only (updated periodically)
  const [hudState, setHudState] = useState({
    playerHealth: currentTankStats.armor,
    playerMaxHealth: currentTankStats.armor,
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
    powerUpsRef.current = [];
    setHudState(prev => ({ ...prev, factoriesCount: initialFactories.length }));
  }, [stage]); // Only re-run when stage changes

  const obstacles = useRef<Obstacle[]>([]);
  const roadsRef = useRef<Road[]>([]);
  
  // Generate random obstacles based on stage
  useEffect(() => {
    const newObstacles: Obstacle[] = [];
    const count = 15 + stage * 5;
    const types: ('BUILDING' | 'TREE' | 'ROCK' | 'FRUIT_TREE')[] = 
      terrain === 'GRASSLAND' ? ['BUILDING', 'TREE', 'FRUIT_TREE', 'ROCK'] :
      terrain === 'DESERT' ? ['BUILDING', 'ROCK', 'ROCK', 'ROCK'] :
      terrain === 'SNOW' ? ['BUILDING', 'ROCK', 'TREE', 'TREE'] :
      ['BUILDING', 'ROCK', 'TREE', 'ROCK'];

    for (let i = 0; i < count; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      const w = type === 'BUILDING' ? 80 + Math.random() * 100 : 40 + Math.random() * 40;
      const h = type === 'BUILDING' ? 80 + Math.random() * 100 : 40 + Math.random() * 40;
      
      // Ensure obstacles don't spawn too close to player start or factories
      let x, y;
      let tooClose;
      do {
        tooClose = false;
        x = 400 + Math.random() * (WORLD_WIDTH - 800);
        y = 200 + Math.random() * (WORLD_HEIGHT - 400);
        
        // Check player start
        if (Math.sqrt((x - 100)**2 + (y - 100)**2) < 200) tooClose = true;
        
        // Check factories
        factoriesRef.current.forEach(f => {
          if (Math.sqrt((x - f.x)**2 + (y - f.y)**2) < 150) tooClose = true;
        });
      } while (tooClose);

      newObstacles.push({
        id: `obs-${i}-${Date.now()}`,
        x, y, w, h,
        type,
        health: type === 'BUILDING' ? 100 : 30,
        maxHealth: type === 'BUILDING' ? 100 : 30,
      });
    }
    obstacles.current = newObstacles;

    // Generate Roads connecting buildings and factories
    const newRoads: Road[] = [];
    const buildings = newObstacles.filter(o => o.type === 'BUILDING');
    const factories = factoriesRef.current;
    
    // Connect each building to the nearest factory or other building
    const nodes = [...buildings.map(b => ({ x: b.x + b.w/2, y: b.y + b.h/2, id: b.id })), 
                   ...factories.map(f => ({ x: f.x, y: f.y, id: f.id }))];
    
    nodes.forEach((node, i) => {
      let nearest = null;
      let minDist = Infinity;
      nodes.forEach((other, j) => {
        if (i === j) return;
        const dist = Math.sqrt((node.x - other.x)**2 + (node.y - other.y)**2);
        if (dist < minDist) {
          minDist = dist;
          nearest = other;
        }
      });

      if (nearest && minDist < 600) {
        newRoads.push({
          id: `road-${i}-${nearest.id}`,
          startX: node.x,
          startY: node.y,
          endX: nearest.x,
          endY: nearest.y,
          width: 30
        });
      }
    });
    roadsRef.current = newRoads;
  }, [stage, terrain, WORLD_WIDTH, WORLD_HEIGHT]); // Re-run if world size or terrain changes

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

  const createDust = (x: number, y: number, rotation: number) => {
    if (settings.quality === 'low') return;
    if (Math.random() > 0.5) return;
    
    const backX = x - Math.cos(rotation) * 20;
    const backY = y - Math.sin(rotation) * 20;
    
    particlesRef.current.push({
      x: backX + (Math.random() - 0.5) * 30,
      y: backY + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 1,
      vy: (Math.random() - 0.5) * 1,
      life: 0.4,
      color: terrain === 'SNOW' ? 'rgba(255,255,255,0.4)' : terrain === 'DESERT' ? 'rgba(194,178,128,0.4)' : 'rgba(100,100,100,0.2)',
      size: Math.random() * 10 + 5,
    });
  };

  const createMuzzleFlash = (x: number, y: number, rotation: number) => {
    if (settings.quality === 'low') return;
    const flashX = x + Math.cos(rotation) * 40;
    const flashY = y + Math.sin(rotation) * 40;
    
    particlesRef.current.push({
      x: flashX,
      y: flashY,
      vx: Math.cos(rotation) * 2,
      vy: Math.sin(rotation) * 2,
      life: 0.15,
      color: '#fbbf24',
      size: 20,
    });
  };

  const checkCollision = (x: number, y: number, radius: number) => {
    for (const obs of obstacles.current) {
      if (x + radius > obs.x && x - radius < obs.x + obs.w &&
          y + radius > obs.y && y - radius < obs.y + obs.h) {
        return obs;
      }
    }
    return null;
  };

  const drawTank = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rotation: number,
    size: number,
    color: string,
    trackColor: string,
    time: number,
    isMoving: boolean,
    model: string = 'BASIC',
    barrelRotation?: number
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    // Treads (Tracks)
    const trackW = size * 0.25;
    const trackL = size * 1.1;
    ctx.fillStyle = '#1a1a1a';
    
    // Left Track
    ctx.fillRect(-trackL/2, -size*0.45, trackL, trackW);
    // Right Track
    ctx.fillRect(-trackL/2, size*0.45 - trackW, trackL, trackW);

    // Moving Chain Wheels / Segments
    if (isMoving) {
      const offset = (time * 0.2) % 10;
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      for (let i = -trackL/2; i < trackL/2; i += 10) {
        const pos = i + offset;
        if (pos > trackL/2) continue;
        // Left
        ctx.beginPath();
        ctx.moveTo(pos, -size*0.45);
        ctx.lineTo(pos, -size*0.45 + trackW);
        ctx.stroke();
        // Right
        ctx.beginPath();
        ctx.moveTo(pos, size*0.45 - trackW);
        ctx.lineTo(pos, size*0.45);
        ctx.stroke();
      }
    }

    // Main Body
    ctx.fillStyle = color;
    // Base
    ctx.fillRect(-size/2, -size/3, size, size/1.5);
    
    // Camo Pattern (Simple)
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(-size/4, -size/4, size/2, size/2);
    ctx.fillRect(size/8, size/8, size/4, size/4);

    // Turret Base
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, size/3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hatch
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, size/6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore(); // Restore from body rotation

    // Turret & Barrels (Independent Rotation)
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(barrelRotation ?? rotation);

    // Turret Base (Redraw if needed or just draw here)
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, size/3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hatch
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, size/6, 0, Math.PI * 2);
    ctx.fill();

    // Barrels
    ctx.fillStyle = color;
    const drawBarrel = (angle: number) => {
      ctx.save();
      ctx.rotate(angle);
      // Barrel Tube
      ctx.fillRect(0, -size*0.1, size*0.8, size*0.2);
      // Muzzle Brake
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(size*0.7, -size*0.12, size*0.15, size*0.24);
      ctx.restore();
    };

    if (model === 'BASIC') {
      drawBarrel(0);
    } else if (model === 'DUAL') {
      drawBarrel(0);
      drawBarrel(Math.PI);
    } else if (model === 'FOUR') {
      for (let i = 0; i < 4; i++) drawBarrel(i * Math.PI / 2);
    } else if (model === 'EIGHT') {
      for (let i = 0; i < 8; i++) drawBarrel(i * Math.PI / 4);
    }

    ctx.restore();
  };

  const handleShoot = useCallback(() => {
    if (isPaused) return;
    const now = Date.now();
    const p = playerRef.current;
    const currentTankStats = upgrades.tankStats[upgrades.selectedTank];
    if (now - p.lastShot < p.cooldown) return;

    soundManager.playShoot();
    
    const createBullet = (angle: number) => ({
      id: `bullet-${now}-${Math.random()}`,
      x: p.x + Math.cos(angle) * 30,
      y: p.y + Math.sin(angle) * 30,
      rotation: angle,
      health: 1,
      maxHealth: 1,
      type: 'bullet' as const,
      ownerId: 'player',
      speed: BULLET_SPEED,
      range: PLAYER_BULLET_RANGE,
      distanceTraveled: 0,
    });

    const newBullets: Bullet[] = [];
    const model = upgrades.selectedTank;
    const shootRotation = p.barrelRotation ?? p.rotation;

    if (model === 'BASIC') {
      newBullets.push(createBullet(shootRotation));
      createMuzzleFlash(p.x, p.y, shootRotation);
    } else if (model === 'DUAL') {
      newBullets.push(createBullet(shootRotation));
      newBullets.push(createBullet(shootRotation + Math.PI));
      createMuzzleFlash(p.x, p.y, shootRotation);
      createMuzzleFlash(p.x, p.y, shootRotation + Math.PI);
    } else if (model === 'FOUR') {
      for (let i = 0; i < 4; i++) {
        const angle = shootRotation + (i * Math.PI / 2);
        newBullets.push(createBullet(angle));
        createMuzzleFlash(p.x, p.y, angle);
      }
    } else if (model === 'EIGHT') {
      for (let i = 0; i < 8; i++) {
        const angle = shootRotation + (i * Math.PI / 4);
        newBullets.push(createBullet(angle));
        createMuzzleFlash(p.x, p.y, angle);
      }
    }

    bulletsRef.current.push(...newBullets);
    playerRef.current.lastShot = now;
    triggerHaptic(20); // Short haptic for firing
  }, [isPaused, upgrades.selectedTank, upgrades.tankStats, triggerHaptic]);

  // Input Handling (Keyboard & Mouse)
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = true;
      if (e.code === 'Numpad0') keysPressed.current['numpad0'] = true;

      if (key === 'escape') {
        setIsPaused(prev => !prev);
      }

      updateJoystickFromKeys();
      updateFiringFromKeys();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = false;
      if (e.code === 'Numpad0') keysPressed.current['numpad0'] = false;

      updateJoystickFromKeys();
      updateFiringFromKeys();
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

    const updateFiringFromKeys = () => {
      isFiring.current = !!(
        keysPressed.current[' '] || 
        keysPressed.current['control'] || 
        keysPressed.current['numpad0']
      );
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [setIsPaused]);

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
      const vWidth = viewportRef.current.width;
      const vHeight = viewportRef.current.height;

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
      const currentStats = upgrades.tankStats[upgrades.selectedTank];
      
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

      // Auto-Rotate Barrel Logic (Auto Aim)
      let barrelRotation = newRotation;
      if (currentStats.autoAim) {
        let nearestEnemy: any = null;
        let minDist = PLAYER_BULLET_RANGE;
        
        enemiesRef.current.forEach(e => {
          const d = Math.sqrt((e.x - newX)**2 + (e.y - newY)**2);
          if (d < minDist) {
            minDist = d;
            nearestEnemy = e;
          }
        });

        if (nearestEnemy) {
          barrelRotation = Math.atan2(nearestEnemy.y - newY, nearestEnemy.x - newX);
        }
      }

      playerRef.current = { ...p, x: newX, y: newY, rotation: newRotation, barrelRotation };

      if (speedMag > 0.1) {
        createDust(newX, newY, newRotation);
      }

      // --- Auto Fire Logic ---
      if (currentStats.autoFire) {
        const now = Date.now();
        if (now - p.lastShot > p.cooldown) {
          const model = upgrades.selectedTank;
          const barrelAngles = [0];
          if (model === 'DUAL') barrelAngles.push(Math.PI);
          else if (model === 'FOUR') barrelAngles.push(Math.PI/2, Math.PI, -Math.PI/2);
          else if (model === 'EIGHT') {
            for (let i = 1; i < 8; i++) barrelAngles.push(i * Math.PI / 4);
          }

          const targetEnemy = enemiesRef.current.find(e => {
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > PLAYER_BULLET_RANGE) return false;
            
            const angleToEnemy = Math.atan2(dy, dx);
            
            return barrelAngles.some(barrelAngle => {
              const baseRotation = p.barrelRotation ?? p.rotation;
              let angleDiff = angleToEnemy - (baseRotation + barrelAngle);
              while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              return Math.abs(angleDiff) < 0.25;
            });
          });

          if (targetEnemy) {
            handleShoot();
          }
        }
      }

      // --- Auto Heal Logic ---
      if (currentStats.autoHeal && playerRef.current.health < playerRef.current.maxHealth) {
        if (Date.now() - lastHitTimeRef.current > 5000) {
          playerRef.current.health = Math.min(playerRef.current.maxHealth, playerRef.current.health + 0.1 * dt);
        }
      }

      // --- Continuous Fire Logic ---
      if (isFiring.current) {
        handleShoot();
      }

      // --- Flight & Air Drop Logic ---
      if (!flightRef.current && Date.now() > nextFlightTimeRef.current) {
        // Spawn flight
        const side = Math.floor(Math.random() * 4);
        let startX, startY, targetX, targetY;
        if (side === 0) { // Top
          startX = Math.random() * WORLD_WIDTH; startY = -200;
          targetX = Math.random() * WORLD_WIDTH; targetY = WORLD_HEIGHT + 200;
        } else if (side === 1) { // Bottom
          startX = Math.random() * WORLD_WIDTH; startY = WORLD_HEIGHT + 200;
          targetX = Math.random() * WORLD_WIDTH; targetY = -200;
        } else if (side === 2) { // Left
          startX = -200; startY = Math.random() * WORLD_HEIGHT;
          targetX = WORLD_WIDTH + 200; targetY = Math.random() * WORLD_HEIGHT;
        } else { // Right
          startX = WORLD_WIDTH + 200; startY = Math.random() * WORLD_HEIGHT;
          targetX = -200; targetY = Math.random() * WORLD_HEIGHT;
        }
        
        const dropX = WORLD_WIDTH * 0.2 + Math.random() * WORLD_WIDTH * 0.6;
        const dropY = WORLD_HEIGHT * 0.2 + Math.random() * WORLD_HEIGHT * 0.6;

        // Calculate target to ensure it passes through drop point
        const dx = dropX - startX;
        const dy = dropY - startY;
        const mag = Math.sqrt(dx * dx + dy * dy);
        targetX = startX + (dx / mag) * (WORLD_WIDTH + WORLD_HEIGHT); // Far enough to exit
        targetY = startY + (dy / mag) * (WORLD_WIDTH + WORLD_HEIGHT);

        flightRef.current = {
          id: 'flight-' + Date.now(),
          x: startX,
          y: startY,
          targetX,
          targetY,
          speed: 4, // Slower flight
          rotation: Math.atan2(targetY - startY, targetX - startX),
          dropped: false,
          dropPoint: { x: dropX, y: dropY }
        };
      }

      if (flightRef.current) {
        const f = flightRef.current;
        f.x += Math.cos(f.rotation) * f.speed * dt;
        f.y += Math.sin(f.rotation) * f.speed * dt;

        // Check for drop
        if (!f.dropped) {
          const distToDrop = Math.sqrt((f.x - f.dropPoint.x) ** 2 + (f.y - f.dropPoint.y) ** 2);
          if (distToDrop < 50) {
            f.dropped = true;
            powerUpsRef.current.push({
              id: 'airdrop-' + Date.now(),
              x: f.dropPoint.x,
              y: f.dropPoint.y,
              type: 'AIRDROP',
              value: 500 // Money point
            });
          }
        }

        // Remove flight if out of bounds
        if (f.x < -300 || f.x > WORLD_WIDTH + 300 || f.y < -300 || f.y > WORLD_HEIGHT + 300) {
          flightRef.current = null;
          nextFlightTimeRef.current = Date.now() + 60000 + Math.random() * 60000; // Next flight in 1-2 mins
        }
      }

      // Update Camera based on Tank Anchor (Customizable position on screen)
      camera.current.x = newX - vWidth * (settings.tankAnchor.x / 100);
      camera.current.y = newY - vHeight * (settings.tankAnchor.y / 100);
      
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
        const hitObs = checkCollision(b.x, b.y, 5);
        const withinRange = b.range ? (b.distanceTraveled || 0) < b.range : true;
        
        if (hitObs) {
          createExplosion(b.x, b.y, hitObs.type === 'BUILDING' ? '#888' : '#4a3', 3);
          // Only player bullets damage obstacles
          if (b.ownerId === 'player') {
            hitObs.health -= upgrades.tankStats[upgrades.selectedTank].damage;
          }
        }
        
        return inBounds && !hitObs && withinRange;
      });

      // Remove destroyed obstacles and handle drops
      const remainingObstacles: Obstacle[] = [];
      obstacles.current.forEach(obs => {
        if (obs.health <= 0) {
          // Drop loot (30% chance for buildings/trees)
          if ((obs.type === 'BUILDING' || obs.type === 'TREE' || obs.type === 'FRUIT_TREE') && Math.random() < 0.3) {
            const dropType = Math.random() < 0.6 ? 'COIN' : 'HEALTH';
            powerUpsRef.current.push({
              id: `loot-${Date.now()}-${Math.random()}`,
              x: obs.x + obs.w / 2,
              y: obs.y + obs.h / 2,
              type: dropType,
              value: dropType === 'HEALTH' ? 20 : 50
            });
          }
        } else {
          remainingObstacles.push(obs);
        }
      });
      obstacles.current = remainingObstacles;

      // Update Particles
      particlesRef.current = particlesRef.current.map(p => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        life: p.life - 0.02 * dt,
      })).filter(p => p.life > 0);

      // Update Factories & Spawn Enemies
      factoriesRef.current = factoriesRef.current.map(f => {
        const difficultyIntervals = { EASY: 1.5, MEDIUM: 1, HARD: 0.5 };
        const interval = f.productionInterval * difficultyIntervals[settings.difficulty];
        const newTimer = f.productionTimer + deltaTime;
        
        if (newTimer >= interval) {
          soundManager.playProduction();
          const enemyId = `enemy-${Date.now()}-${Math.random()}`;
          
          const difficultyScale = stage === 1 ? 0.5 : 1.0;
          const healthScale = settings.difficulty === 'EASY' ? 0.7 : settings.difficulty === 'HARD' ? 1.5 : 1.0;
          const enemyHealth = (40 + (stage - 1) * 20) * difficultyScale * healthScale;
          const enemySpeed = (ENEMY_SPEED + (stage - 1) * 0.2) * difficultyScale;

          enemiesRef.current.push({
            id: enemyId,
            x: f.x,
            y: f.y,
            rotation: Math.PI / 2, // Facing down (towards entrance)
            health: enemyHealth,
            maxHealth: enemyHealth,
            type: 'enemy',
            speed: enemySpeed,
            cooldown: SHOOT_COOLDOWN * 2,
            lastShot: 0,
            isExitingFactory: true, // New flag to handle entrance logic
          });
          return { ...f, productionTimer: 0 };
        }
        return { ...f, productionTimer: newTimer };
      });

      // Update Enemies (AI & Collision)
      enemiesRef.current = enemiesRef.current.map(e => {
        let nx = e.x;
        let ny = e.y;
        let nRotation = e.rotation;
        let nIsExiting = e.isExitingFactory;
        let nLastShot = e.lastShot;

        // 1. Movement & AI
        if (nIsExiting) {
          ny += 2 * dt; // Move down towards exit
          const isOut = factoriesRef.current.every(f => {
            const dx = nx - f.x;
            const dy = ny - f.y;
            return Math.sqrt(dx * dx + dy * dy) > 75;
          });
          if (isOut) nIsExiting = false;
          nRotation = Math.PI / 2;
        } else {
          const dx = playerRef.current.x - nx;
          const dy = playerRef.current.y - ny;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          let targetRotation = Math.atan2(dy, dx);
          if (settings.difficulty === 'EASY') {
            targetRotation += Math.sin(Date.now() * 0.001) * 0.5;
          } else if (settings.difficulty === 'MEDIUM') {
            targetRotation += Math.sin(Date.now() * 0.002) * 0.1;
          }
          nRotation = targetRotation;

          if (dist > 150) {
            const moveX = Math.cos(targetRotation) * e.speed * dt;
            const moveY = Math.sin(targetRotation) * e.speed * dt;
            if (!checkCollision(nx + moveX, ny, 20)) nx += moveX;
            if (!checkCollision(nx, ny + moveY, 20)) ny += moveY;
            createDust(nx, ny, nRotation);
          }

          // 2. Shooting
          const now = Date.now();
          const shootCooldown = settings.difficulty === 'HARD' ? SHOOT_COOLDOWN : SHOOT_COOLDOWN * 2;
          if (now - nLastShot > shootCooldown && dist < 350) {
            const finalRotation = settings.difficulty === 'HARD' ? Math.atan2(dy, dx) : targetRotation;
            const bullet: Bullet = {
              id: `bullet-enemy-${now}-${Math.random()}`,
              x: nx + Math.cos(finalRotation) * 30,
              y: ny + Math.sin(finalRotation) * 30,
              rotation: finalRotation,
              health: 1,
              maxHealth: 1,
              type: 'bullet',
              ownerId: e.id,
              speed: BULLET_SPEED,
              range: ENEMY_BULLET_RANGE,
              distanceTraveled: 0,
            };
            bulletsRef.current.push(bullet);
            createMuzzleFlash(nx, ny, finalRotation);
            nLastShot = now;
            nRotation = finalRotation;
          }
        }

        // 3. Overlap Prevention (with other enemies)
        enemiesRef.current.forEach(other => {
          if (other.id !== e.id) {
            const edx = nx - other.x;
            const edy = ny - other.y;
            const edist = Math.sqrt(edx * edx + edy * edy);
            if (edist < 45 && edist > 0) {
              const push = (45 - edist) * 0.1;
              nx += (edx / edist) * push;
              ny += (edy / edist) * push;
            }
          }
        });

        return { ...e, x: nx, y: ny, rotation: nRotation, isExitingFactory: nIsExiting, lastShot: nLastShot };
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
              health -= upgrades.tankStats[upgrades.selectedTank].damage;
              createExplosion(b.x, b.y, '#ef4444');
              return false;
            }
          }
          return true;
        });
        if (health <= 0) {
          createExplosion(e.x, e.y, '#ef4444', 30);
          const rewardMultiplier = settings.difficulty === 'EASY' ? 0.5 : settings.difficulty === 'HARD' ? 2 : 1;
          onReward(Math.round(50 * rewardMultiplier)); // Reward for enemy kill
          
          // Random Health Pack Drop (20% chance)
          if (Math.random() < 0.2) {
            powerUpsRef.current.push({
              id: `hp-${Date.now()}-${Math.random()}`,
              x: e.x,
              y: e.y,
              type: 'HEALTH',
              value: 30
            });
          }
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
              health -= upgrades.tankStats[upgrades.selectedTank].damage;
              createExplosion(b.x, b.y, '#f97316');
              return false;
            }
          }
          return true;
        });
        if (health <= 0) {
          createExplosion(f.x, f.y, '#f97316', 50);
          const rewardMultiplier = settings.difficulty === 'EASY' ? 0.5 : settings.difficulty === 'HARD' ? 2 : 1;
          onReward(Math.round(250 * rewardMultiplier)); // Reward for factory destruction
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
              lastHitTimeRef.current = Date.now();
              createExplosion(b.x, b.y, '#22c55e');
              triggerHaptic(100); // Stronger haptic for being hit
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
          playerRef.current.health = playerRef.current.maxHealth;
          playerRef.current.x = 100;
          playerRef.current.y = 100;
          velocity.current = { x: 0, y: 0 };
          invulnerableUntil.current = Date.now() + 2000; // 2s invulnerability
        } else {
          onGameOver();
        }
      }
      if (factoriesRef.current.length === 0 && enemiesRef.current.length === 0) onVictory();

      // Power-up Collection
      powerUpsRef.current = powerUpsRef.current.filter(pu => {
        const dist = Math.sqrt((pu.x - playerRef.current.x) ** 2 + (pu.y - playerRef.current.y) ** 2);
        if (dist < 40) {
          if (pu.type === 'HEALTH') {
            playerRef.current.health = Math.min(playerRef.current.maxHealth, playerRef.current.health + pu.value);
            soundManager.playProduction();
          } else if (pu.type === 'COIN') {
            onReward(pu.value);
            soundManager.playProduction();
          } else if (pu.type === 'AIRDROP') {
            playerRef.current.health = playerRef.current.maxHealth;
            onReward(pu.value);
            soundManager.playProduction();
          }
          return false;
        }
        return true;
      });

      // Draw
      ctx.clearRect(0, 0, vWidth, vHeight);
      
      // Draw Terrain Background (Outside World)
      const terrainColors = {
        GRASSLAND: '#244d24', // Mossy border green
        DESERT: '#3a2a1a',
        SNOW: '#2a2a3a',
        HILLS: '#2a3a2a'
      };
      ctx.fillStyle = terrainColors[terrain];
      ctx.fillRect(0, 0, vWidth, vHeight);

      ctx.save();
      ctx.translate(-camera.current.x, -camera.current.y);

      // Draw World Floor
      const floorColors = {
        GRASSLAND: '#3d6d3d', // Brighter green for CoC feel
        DESERT: '#c2b280',
        SNOW: '#e0e0f0',
        HILLS: '#4d5d4d'
      };
      ctx.fillStyle = floorColors[terrain];
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Checkered pattern for Grassland (CoC style)
      if (terrain === 'GRASSLAND') {
        ctx.fillStyle = '#346134'; // Slightly darker square
        const tileSize = 100;
        for (let x = 0; x < WORLD_WIDTH; x += tileSize) {
          for (let y = 0; y < WORLD_HEIGHT; y += tileSize) {
            if ((Math.floor(x / tileSize) + Math.floor(y / tileSize)) % 2 === 0) {
              ctx.fillRect(x, y, tileSize, tileSize);
            }
          }
        }
      }

      // Draw Roads
      const roadColor = terrain === 'DESERT' ? '#b5a378' : terrain === 'SNOW' ? '#bcd' : '#6b5a45';
      ctx.strokeStyle = roadColor;
      ctx.lineWidth = 35;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      roadsRef.current.forEach(road => {
        // Main path
        ctx.beginPath();
        ctx.moveTo(road.startX, road.startY);
        ctx.lineTo(road.endX, road.endY);
        ctx.stroke();
        
        // Road texture/wear
        if (settings.quality !== 'low') {
          ctx.strokeStyle = terrain === 'DESERT' ? '#c2b280' : terrain === 'SNOW' ? '#fff' : '#7b6a55';
          ctx.lineWidth = 2;
          ctx.setLineDash([15, 30]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = roadColor;
          ctx.lineWidth = 35;
        }

        // Road border/dirt transition
        if (settings.quality === 'high') {
          ctx.globalAlpha = 0.3;
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 42;
          ctx.stroke();
          ctx.globalAlpha = 1.0;
          ctx.strokeStyle = roadColor;
          ctx.lineWidth = 35;
        }
      });

      // Draw Hill Features
      if (terrain === 'HILLS') {
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        for (let i = 0; i < 10; i++) {
          const hx = (Math.sin(i * 456.789) * 0.5 + 0.5) * WORLD_WIDTH;
          const hy = (Math.cos(i * 123.456) * 0.5 + 0.5) * WORLD_HEIGHT;
          ctx.beginPath();
          ctx.ellipse(hx, hy, 200, 100, Math.PI / 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Desert Dunes
      if (terrain === 'DESERT') {
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        for (let i = 0; i < 15; i++) {
          const dx = (Math.sin(i * 789.123) * 0.5 + 0.5) * WORLD_WIDTH;
          const dy = (Math.cos(i * 321.654) * 0.5 + 0.5) * WORLD_HEIGHT;
          ctx.beginPath();
          ctx.arc(dx, dy, 150, 0, Math.PI, true);
          ctx.fill();
        }
      }

      // Draw Snow Patches
      if (terrain === 'SNOW') {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        for (let i = 0; i < 20; i++) {
          const sx = (Math.sin(i * 159.357) * 0.5 + 0.5) * WORLD_WIDTH;
          const sy = (Math.cos(i * 753.951) * 0.5 + 0.5) * WORLD_HEIGHT;
          ctx.beginPath();
          ctx.arc(sx, sy, 100 + Math.random() * 100, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Grid
      if (settings.quality !== 'low') {
        ctx.strokeStyle = terrain === 'SNOW' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i < WORLD_WIDTH; i += 100) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, WORLD_HEIGHT); ctx.stroke();
        }
        for (let i = 0; i < WORLD_HEIGHT; i += 100) {
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(WORLD_WIDTH, i); ctx.stroke();
        }
      }

      // Draw Outside Decorations (Mountains/Trees)
      // Mountains
      for (let i = -2000; i < WORLD_WIDTH + 2000; i += 600) {
        const h = 300 + Math.sin(i) * 200;
        ctx.fillStyle = terrain === 'SNOW' ? '#fff' : '#1a1a1a';
        // Top
        ctx.beginPath();
        ctx.moveTo(i, -100);
        ctx.lineTo(i + 300, -100 - h);
        ctx.lineTo(i + 600, -100);
        ctx.fill();
        // Bottom
        ctx.beginPath();
        ctx.moveTo(i, WORLD_HEIGHT + 100);
        ctx.lineTo(i + 300, WORLD_HEIGHT + 100 + h);
        ctx.lineTo(i + 600, WORLD_HEIGHT + 100);
        ctx.fill();
      }

      // Random rocks outside
      ctx.fillStyle = terrain === 'SNOW' ? '#fff' : '#4a4a4a';
      for (let i = 0; i < 40; i++) {
        const rx = (Math.sin(i * 765.432) * 0.5 + 0.5) * (WORLD_WIDTH + 2000) - 1000;
        const ry = i % 2 === 0 ? -150 - Math.random() * 400 : WORLD_HEIGHT + 150 + Math.random() * 400;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 20, ry - 15);
        ctx.lineTo(rx + 40, ry);
        ctx.lineTo(rx + 20, ry + 20);
        ctx.closePath();
        ctx.fill();
      }

      // Random trees outside
      ctx.fillStyle = terrain === 'SNOW' ? '#fff' : '#1b5e20';
      for (let i = 0; i < 50; i++) {
        const tx = (Math.sin(i * 123.456) * 0.5 + 0.5) * (WORLD_WIDTH + 2000) - 1000;
        const ty = i % 2 === 0 ? -200 - Math.random() * 300 : WORLD_HEIGHT + 200 + Math.random() * 300;
        ctx.beginPath();
        ctx.arc(tx, ty, 20 + Math.random() * 30, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clash of Clans Style Bushes (Unplayable Area Decorations)
      for (let i = 0; i < 120; i++) {
        let bx, by;
        // Distribute around 4 sides
        if (i < 30) { // Top
          bx = (Math.sin(i * 543.21) * 0.5 + 0.5) * (WORLD_WIDTH + 1000) - 500;
          by = -120 - Math.random() * 200;
        } else if (i < 60) { // Bottom
          bx = (Math.sin(i * 543.21) * 0.5 + 0.5) * (WORLD_WIDTH + 1000) - 500;
          by = WORLD_HEIGHT + 120 + Math.random() * 200;
        } else if (i < 90) { // Left
          bx = -120 - Math.random() * 200;
          by = (Math.sin(i * 543.21) * 0.5 + 0.5) * (WORLD_HEIGHT + 1000) - 500;
        } else { // Right
          bx = WORLD_WIDTH + 120 + Math.random() * 200;
          by = (Math.sin(i * 543.21) * 0.5 + 0.5) * (WORLD_HEIGHT + 1000) - 500;
        }
        
        // Complex bush shape (cluster of round leaves)
        const baseColor = terrain === 'SNOW' ? '#e0e0e0' : '#1a471a';
        const topColor = terrain === 'SNOW' ? '#ffffff' : '#2e7d32';
        
        ctx.fillStyle = baseColor;
        // Main body of bush
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.arc(bx - 12, by + 4, 15, 0, Math.PI * 2);
        ctx.arc(bx + 12, by + 4, 15, 0, Math.PI * 2);
        ctx.arc(bx, by - 6, 14, 0, Math.PI * 2);
        ctx.fill();

        // Highlight layer for depth
        if (settings.quality !== 'low') {
          ctx.fillStyle = topColor;
          ctx.beginPath();
          ctx.arc(bx - 4, by - 4, 8, 0, Math.PI * 2);
          ctx.arc(bx + 6, by - 2, 6, 0, Math.PI * 2);
          ctx.fill();
          
          // Little berries or flowers (like CoC)
          if (terrain === 'GRASSLAND' && (i % 5 === 0)) {
            ctx.fillStyle = i % 10 === 0 ? '#ff5252' : '#ffd740';
            ctx.beginPath();
            ctx.arc(bx + 8, by - 8, 3, 0, Math.PI * 2);
            ctx.arc(bx - 10, by + 8, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Grass tufts outside
      if (terrain === 'GRASSLAND') {
        ctx.fillStyle = '#2e7d32';
        for (let i = 0; i < 100; i++) {
          const gx = (Math.sin(i * 987.654) * 0.5 + 0.5) * (WORLD_WIDTH + 2000) - 1000;
          const gy = i % 2 === 0 ? -100 - Math.random() * 400 : WORLD_HEIGHT + 100 + Math.random() * 400;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx - 5, gy - 15);
          ctx.lineTo(gx, gy - 5);
          ctx.lineTo(gx + 5, gy - 15);
          ctx.lineTo(gx, gy);
          ctx.fill();
        }
      }

      // Draw Snow Fall
      if (terrain === 'SNOW') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (let i = 0; i < 100; i++) {
          const sx = (Math.sin(time * 0.001 + i) * 0.5 + 0.5) * WORLD_WIDTH;
          const sy = ((time * 0.1 + i * 100) % (WORLD_HEIGHT + 400)) - 200;
          ctx.beginPath();
          ctx.arc(sx, sy, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw World Border
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Draw Obstacles
      obstacles.current.forEach(obs => {
        const healthPct = obs.health / obs.maxHealth;
        ctx.save();

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        if (obs.type === 'BUILDING') {
          ctx.fillRect(obs.x + 5, obs.y + 5, obs.w, obs.h);
        } else {
          ctx.beginPath();
          ctx.ellipse(obs.x + obs.w/2 + 5, obs.y + obs.h - 5, obs.w/2, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (obs.type === 'BUILDING') {
          // Crooked effect for damaged buildings
          if (healthPct < 0.4) {
            ctx.translate(obs.x + obs.w/2, obs.y + obs.h/2);
            ctx.rotate((Math.sin(obs.x + time * 0.001) * 0.02)); // Subtle lean
            ctx.translate(-(obs.x + obs.w/2), -(obs.y + obs.h/2));
          }

          // Main Body
          const colorVal = Math.floor(68 * Math.max(0.4, healthPct));
          ctx.fillStyle = `rgb(${colorVal}, ${colorVal}, ${colorVal})`;
          ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
          
          // Texture (Bricks/Panels)
          if (settings.quality !== 'low') {
            ctx.strokeStyle = 'rgba(0,0,0,0.1)';
            ctx.lineWidth = 1;
            for (let by = obs.y + 5; by < obs.y + obs.h; by += 12) {
              ctx.beginPath();
              ctx.moveTo(obs.x, by);
              ctx.lineTo(obs.x + obs.w, by);
              ctx.stroke();
              // Vertical lines for bricks
              for (let bx = obs.x + (by % 24 === 0 ? 10 : 20); bx < obs.x + obs.w; bx += 20) {
                ctx.beginPath();
                ctx.moveTo(bx, by);
                ctx.lineTo(bx, by + 12);
                ctx.stroke();
              }
            }
          }

          ctx.strokeStyle = '#222';
          ctx.lineWidth = 2;
          ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
          
          // Roof
          ctx.fillStyle = `rgb(${colorVal - 30}, ${colorVal - 30}, ${colorVal - 30})`;
          ctx.beginPath();
          ctx.moveTo(obs.x - 8, obs.y + 5);
          ctx.lineTo(obs.x + obs.w/2, obs.y - 25);
          ctx.lineTo(obs.x + obs.w + 8, obs.y + 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          
          // Roof Detail (Water Tank or Chimney)
          if (obs.w > 60) {
            ctx.fillStyle = '#455a64';
            ctx.fillRect(obs.x + 15, obs.y - 20, 15, 20);
            ctx.strokeRect(obs.x + 15, obs.y - 20, 15, 20);
          }

          // Door
          ctx.fillStyle = '#3e2723';
          ctx.fillRect(obs.x + obs.w/2 - 12, obs.y + obs.h - 30, 24, 30);
          ctx.strokeRect(obs.x + obs.w/2 - 12, obs.y + obs.h - 30, 24, 30);
          // Door Handle
          ctx.fillStyle = '#ffd700';
          ctx.beginPath();
          ctx.arc(obs.x + obs.w/2 + 6, obs.y + obs.h - 15, 2, 0, Math.PI * 2);
          ctx.fill();

          // Windows
          ctx.fillStyle = healthPct < 0.3 ? '#111' : '#81d4fa';
          for (let wx = 15; wx < obs.w - 15; wx += 30) {
            for (let wy = 15; wy < obs.h - 40; wy += 30) {
              const seed = (wx * 13 + wy * 7 + obs.x) % 100;
              if (healthPct * 100 > seed) {
                ctx.fillRect(obs.x + wx, obs.y + wy, 15, 15);
                ctx.strokeStyle = 'rgba(255,255,255,0.4)';
                ctx.strokeRect(obs.x + wx, obs.y + wy, 15, 15);
                
                // Reflection
                ctx.fillStyle = 'rgba(255,255,255,0.3)';
                ctx.beginPath();
                ctx.moveTo(obs.x + wx, obs.y + wy);
                ctx.lineTo(obs.x + wx + 15, obs.y + wy + 15);
                ctx.lineTo(obs.x + wx, obs.y + wy + 15);
                ctx.fill();
                ctx.fillStyle = healthPct < 0.3 ? '#111' : '#81d4fa';
              }
            }
          }

          // AC Units / Vents
          if (settings.quality !== 'low' && obs.h > 80) {
            ctx.fillStyle = '#90a4ae';
            ctx.fillRect(obs.x + obs.w - 20, obs.y + 40, 15, 15);
            ctx.strokeStyle = '#455a64';
            ctx.strokeRect(obs.x + obs.w - 20, obs.y + 40, 15, 15);
            // Fan detail
            ctx.beginPath();
            ctx.arc(obs.x + obs.w - 12.5, obs.y + 47.5, 5, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Cracks
          if (healthPct < 0.8) {
            ctx.strokeStyle = 'rgba(0,0,0,0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(obs.x + obs.w * 0.2, obs.y);
            ctx.lineTo(obs.x + obs.w * 0.4, obs.y + obs.h * 0.3);
            if (healthPct < 0.5) {
              ctx.moveTo(obs.x + obs.w, obs.y + obs.h * 0.6);
              ctx.lineTo(obs.x + obs.w * 0.6, obs.y + obs.h * 0.8);
            }
            ctx.stroke();
          }
        } else if (obs.type === 'TREE' || obs.type === 'FRUIT_TREE') {
          // Sway animation
          const sway = Math.sin(time * 0.001 + obs.x) * 0.05;
          ctx.translate(obs.x + obs.w/2, obs.y + obs.h);
          ctx.rotate(sway);
          ctx.translate(-(obs.x + obs.w/2), -(obs.y + obs.h));

          // Trunk
          ctx.fillStyle = '#5d4037';
          ctx.fillRect(obs.x + obs.w/2 - 6, obs.y + obs.h - 25, 12, 25);
          // Trunk Texture
          ctx.strokeStyle = '#3e2723';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.w/2 - 2, obs.y + obs.h - 20);
          ctx.lineTo(obs.x + obs.w/2 - 2, obs.y + obs.h - 5);
          ctx.stroke();
          
          // Branches
          ctx.strokeStyle = '#3e2723';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.w/2, obs.y + obs.h - 20);
          ctx.lineTo(obs.x + obs.w/2 - 18, obs.y + obs.h - 45);
          ctx.moveTo(obs.x + obs.w/2, obs.y + obs.h - 20);
          ctx.lineTo(obs.x + obs.w/2 + 18, obs.y + obs.h - 45);
          ctx.stroke();

          // Canopy (Organic Shape with Multiple Layers)
          const baseLeafColor = terrain === 'SNOW' ? '#fff' : healthPct < 0.5 ? '#4a4a2a' : '#2e7d32';
          const darkLeafColor = terrain === 'SNOW' ? '#e0e0e0' : healthPct < 0.5 ? '#3a3a1a' : '#1b5e20';
          const lightLeafColor = terrain === 'SNOW' ? '#f5f5f5' : healthPct < 0.5 ? '#5a5a3a' : '#4caf50';
          
          // Layer 1 (Darker/Bottom/Wider)
          ctx.fillStyle = darkLeafColor;
          ctx.beginPath();
          ctx.arc(obs.x + obs.w/2 - 12, obs.y + obs.h/2 + 8, obs.w/2.4, 0, Math.PI * 2);
          ctx.arc(obs.x + obs.w/2 + 12, obs.y + obs.h/2 + 8, obs.w/2.4, 0, Math.PI * 2);
          ctx.arc(obs.x + obs.w/2, obs.y + obs.h/2 + 12, obs.w/2.2, 0, Math.PI * 2);
          ctx.fill();

          // Layer 2 (Main)
          ctx.fillStyle = baseLeafColor;
          ctx.beginPath();
          ctx.arc(obs.x + obs.w/2, obs.y + obs.h/2 - 5, obs.w/2.1, 0, Math.PI * 2);
          ctx.arc(obs.x + obs.w/2 - 8, obs.y + obs.h/2 - 12, obs.w/2.5, 0, Math.PI * 2);
          ctx.arc(obs.x + obs.w/2 + 8, obs.y + obs.h/2 - 12, obs.w/2.5, 0, Math.PI * 2);
          ctx.fill();

          // Layer 3 (Highlights)
          if (settings.quality !== 'low') {
            ctx.fillStyle = lightLeafColor;
            ctx.beginPath();
            ctx.arc(obs.x + obs.w/2 - 10, obs.y + obs.h/2 - 15, obs.w/5, 0, Math.PI * 2);
            ctx.arc(obs.x + obs.w/2 + 5, obs.y + obs.h/2 - 20, obs.w/6, 0, Math.PI * 2);
            ctx.fill();
          }
          
          if (obs.type === 'FRUIT_TREE' && healthPct > 0.4) {
            ctx.fillStyle = '#d32f2f'; // Fruits
            for (let f = 0; f < 8; f++) {
              const fx = obs.x + 12 + ((f * 23 + obs.x) % (obs.w - 24));
              const fy = obs.y + 12 + ((f * 31 + obs.y) % (obs.h - 45));
              ctx.beginPath();
              ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
              ctx.fill();
              // Highlight on fruit
              ctx.fillStyle = 'rgba(255,255,255,0.4)';
              ctx.beginPath();
              ctx.arc(fx - 1.5, fy - 1.5, 1.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#d32f2f';
            }
          }
        } else if (obs.type === 'ROCK') {
          ctx.fillStyle = '#757575';
          ctx.beginPath();
          ctx.moveTo(obs.x, obs.y + obs.h);
          ctx.lineTo(obs.x + obs.w * 0.2, obs.y + obs.h * 0.3);
          ctx.lineTo(obs.x + obs.w * 0.5, obs.y);
          ctx.lineTo(obs.x + obs.w * 0.8, obs.y + obs.h * 0.4);
          ctx.lineTo(obs.x + obs.w, obs.y + obs.h);
          ctx.fill();
          // Rock detail
          ctx.strokeStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.w * 0.5, obs.y);
          ctx.lineTo(obs.x + obs.w * 0.5, obs.y + obs.h);
          ctx.stroke();
        }

        ctx.restore();
      });

      // Draw Factories
      factoriesRef.current.forEach(f => {
        ctx.save();
        ctx.translate(f.x, f.y);
        
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(-45, -45, 115, 115);

        // Base structure
        ctx.fillStyle = '#37474f';
        ctx.fillRect(-50, -50, 100, 100);
        
        // Industrial Details
        ctx.fillStyle = '#263238';
        ctx.fillRect(-40, -40, 35, 35); // Loading dock
        ctx.fillRect(15, 15, 30, 30); // Vent
        
        // Cooling Tower (Curved structure)
        ctx.fillStyle = '#455a64';
        ctx.beginPath();
        ctx.moveTo(-45, 10);
        ctx.bezierCurveTo(-55, 10, -55, 45, -45, 45);
        ctx.lineTo(-25, 45);
        ctx.bezierCurveTo(-15, 45, -15, 10, -25, 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#263238';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pipes
        ctx.strokeStyle = '#546e7a';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(-50, 25);
        ctx.lineTo(-25, 25);
        ctx.lineTo(-25, 50);
        ctx.stroke();
        // Pipe Joints
        ctx.fillStyle = '#263238';
        ctx.fillRect(-29, 21, 8, 8);

        ctx.strokeStyle = '#263238';
        ctx.lineWidth = 4;
        ctx.strokeRect(-50, -50, 100, 100);

        // Chimneys
        ctx.fillStyle = '#455a64';
        // Left Chimney
        ctx.beginPath();
        ctx.moveTo(-45, -50);
        ctx.lineTo(-42, -95);
        ctx.lineTo(-18, -95);
        ctx.lineTo(-15, -50);
        ctx.fill();
        ctx.fillStyle = '#f44336'; // Red band
        ctx.fillRect(-41, -88, 20, 6);
        
        // Right Chimney
        ctx.fillStyle = '#455a64';
        ctx.beginPath();
        ctx.moveTo(15, -50);
        ctx.lineTo(18, -95);
        ctx.lineTo(42, -95);
        ctx.lineTo(45, -50);
        ctx.fill();
        ctx.fillStyle = '#f44336'; // Red band
        ctx.fillRect(19, -88, 22, 6);
        
        // Smoke particles (More voluminous)
        if (settings.quality !== 'low' && Math.random() > 0.7) {
          const smokeX = f.x - 30 + Math.random() * 60;
          const smokeY = f.y - 95;
          createExplosion(smokeX, smokeY, '#bbb', 1.5);
          if (Math.random() > 0.5) createExplosion(smokeX + 10, smokeY - 10, '#999', 1);
        }

        // Warning lights
        const pulse = (Math.sin(time * 0.005) + 1) / 2;
        ctx.fillStyle = `rgba(255, 0, 0, ${pulse})`;
        ctx.beginPath();
        ctx.arc(0, -30, 6, 0, Math.PI * 2);
        ctx.fill();
        // Glow
        ctx.shadowBlur = 15 * pulse;
        ctx.shadowColor = 'red';
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Health bar
        ctx.fillStyle = '#000';
        ctx.fillRect(-50, -115, 100, 8);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-50, -115, (f.health / f.maxHealth) * 100, 8);

        // Production Display (Integrated into factory wall)
        const productionProgress = 1 - (f.productionTimer / f.productionInterval);
        const timeLeft = Math.ceil(f.productionTimer / 1000);
        
        // Digital Screen Background
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(-40, 55, 80, 25);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.strokeRect(-40, 55, 80, 25);
        
        // Progress Bar (Inside Screen)
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-35, 72, 70, 4);
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(-35, 72, productionProgress * 70, 4);
        
        // Timer Text (Digital Font Style)
        ctx.fillStyle = '#60a5fa';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`DEPLOY: ${timeLeft}s`, 0, 68);
        
        ctx.restore();
      });

      // Draw Enemies
      enemiesRef.current.forEach(e => {
        drawTank(ctx, e.x, e.y, e.rotation, ENEMY_SIZE, '#ef4444', '#991b1b', time, e.speed > 0.1);
        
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
        const speedMag = Math.sqrt(velocity.current.x ** 2 + velocity.current.y ** 2);
        drawTank(ctx, drawP.x, drawP.y, drawP.rotation, PLAYER_SIZE, '#f97316', '#c2410c', time, speedMag > 0.1, upgrades.selectedTank, drawP.barrelRotation);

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

      // Draw Power-ups
      powerUpsRef.current.forEach(pu => {
        ctx.save();
        ctx.translate(pu.x, pu.y);
        
        // Floating animation
        const floatY = Math.sin(time * 0.005) * 5;
        ctx.translate(0, floatY);
        
        if (pu.type === 'HEALTH') {
          // Glow
          const glow = (Math.sin(time * 0.01) + 1) / 2;
          ctx.shadowBlur = 10 + glow * 10;
          ctx.shadowColor = '#22c55e';
          
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.roundRect(-15, -15, 30, 30, 5);
          ctx.fill();
          
          ctx.fillStyle = '#fff';
          // Cross
          ctx.fillRect(-10, -3, 20, 6);
          ctx.fillRect(-3, -10, 6, 20);
        } else if (pu.type === 'COIN') {
          // Glow
          const glow = (Math.sin(time * 0.01) + 1) / 2;
          ctx.shadowBlur = 10 + glow * 10;
          ctx.shadowColor = '#fbbf24';
          
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2;
          ctx.stroke();
          
          ctx.fillStyle = '#d97706';
          ctx.font = 'bold 16px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('$', 0, 0);
        } else if (pu.type === 'AIRDROP') {
          // Crate visual
          ctx.fillStyle = '#795548';
          ctx.fillRect(-20, -20, 40, 40);
          ctx.strokeStyle = '#3e2723';
          ctx.lineWidth = 3;
          ctx.strokeRect(-20, -20, 40, 40);
          
          // Parachute
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(0, -30, 25, Math.PI, 0);
          ctx.fill();
          
          // Crate details
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('SUPPLY', 0, 5);
        }
        ctx.restore();
      });

      // Draw Flight
      if (flightRef.current) {
        const f = flightRef.current;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rotation);
        
        // Airplane body
        ctx.fillStyle = '#90a4ae';
        ctx.beginPath();
        ctx.moveTo(40, 0);
        ctx.lineTo(-40, -15);
        ctx.lineTo(-40, 15);
        ctx.closePath();
        ctx.fill();
        
        // Wings
        ctx.fillStyle = '#607d8b';
        ctx.fillRect(-10, -50, 20, 100);
        
        // Tail
        ctx.fillRect(-40, -20, 10, 40);
        
        ctx.restore();
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(update);
    };

    animationFrameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationFrameId);
  }, [stage, onGameOver, onVictory, isPaused, upgrades]);

  return (
    <div 
      className="w-full h-screen bg-neutral-900 flex flex-col overflow-hidden relative"
    >
      {/* HUD - Single Top Bar (Floating) */}
      <div className="absolute top-0 left-0 right-0 h-14 bg-black/40 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-6 z-50">
        <div className="flex items-center gap-6">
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
      <div ref={containerRef} className="absolute inset-0 overflow-hidden">
        <canvas 
          ref={canvasRef} 
          width={VIEWPORT_WIDTH} 
          height={VIEWPORT_HEIGHT} 
          className="bg-neutral-950 block w-full h-full"
        />

        {/* Tactical Status Overlay (Simulated System Bar) */}
        <TacticalOverlay visible={showTacticalOverlay} />

        {/* Minimap Overlay */}
        <AnimatePresence>
          {isMapOpen && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, x: 20, y: -20 }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, x: 20, y: -20 }}
              drag
              dragMomentum={false}
              className="absolute top-20 right-4 w-72 h-56 bg-black/90 backdrop-blur-xl border border-white/20 rounded-2xl overflow-hidden z-50 shadow-2xl cursor-move touch-none"
            >
              <div className="relative w-full h-full p-2 flex flex-col">
                <div className="flex items-center justify-between px-3 py-1 mb-1 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-black text-white/60 uppercase tracking-widest">Tactical Map</span>
                  </div>
                  <button 
                    onClick={() => setIsMapOpen(false)}
                    className="p-1 hover:bg-white/10 rounded-md text-white/40 hover:text-white transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
                
                <div className="relative flex-1 bg-neutral-900/50 rounded-xl overflow-hidden border border-white/5">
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
                  {/* Flight on minimap */}
                  {flightRef.current && (
                    <div 
                      className="absolute w-3 h-3 bg-blue-400 rounded-full animate-pulse"
                      style={{ 
                        left: `${(flightRef.current.x / WORLD_WIDTH) * 100}%`, 
                        top: `${(flightRef.current.y / WORLD_HEIGHT) * 100}%`,
                        transform: 'translate(-50%, -50%)'
                      }}
                    />
                  )}
                  {/* Airdrops on minimap */}
                  {powerUpsRef.current.filter(pu => pu.type === 'AIRDROP').map(pu => (
                    <div 
                      key={pu.id}
                      className="absolute w-3 h-3 bg-yellow-400 border border-white/50"
                      style={{ 
                        left: `${(pu.x / WORLD_WIDTH) * 100}%`, 
                        top: `${(pu.y / WORLD_HEIGHT) * 100}%`,
                        transform: 'translate(-50%, -50%)'
                      }}
                    />
                  ))}
                  {/* Obstacles on minimap */}
                  {obstacles.current.map((obs, i) => (
                    <div 
                      key={i}
                      className={`absolute ${obs.type === 'BUILDING' ? 'bg-neutral-600' : 'bg-green-800/40'}`}
                      style={{ 
                        left: `${(obs.x / WORLD_WIDTH) * 100}%`, 
                        top: `${(obs.y / WORLD_HEIGHT) * 100}%`,
                        width: `${(obs.w / WORLD_WIDTH) * 100}%`,
                        height: `${(obs.h / WORLD_HEIGHT) * 100}%`,
                      }}
                    />
                  ))}
                </div>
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
                className="w-full max-w-2xl bg-neutral-900 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10 items-center">
                  {/* Left Side: Info */}
                  <div className="text-center sm:text-left">
                    <div className="mb-6">
                      <h2 className="text-3xl sm:text-4xl font-black text-white uppercase italic tracking-tighter leading-none">Tactical <span className="text-orange-500">Pause</span></h2>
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
                          className="flex flex-col items-center justify-center gap-2 p-3 bg-white/5 text-white/60 font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-white/10 transition-all border border-white/10"
                        >
                          <RotateCcw size={20} className="mb-1" /> Restart
                        </button>

                        <button 
                          onClick={onBack}
                          className="flex flex-col items-center justify-center gap-2 p-3 bg-white/5 text-white/60 font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-white/10 transition-all border border-white/10"
                        >
                          <Home size={20} className="mb-1" /> Menu
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Feedback & Audio */}
                  <div className="space-y-4">
                    <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2 text-white/60">
                          <Volume2 size={16} />
                          <span className="text-[10px] font-black uppercase tracking-widest">Audio Level</span>
                        </div>
                        <span className="text-orange-500 font-black text-[10px]">{Math.round(settings.volume * 100)}%</span>
                      </div>
                      <input 
                        type="range" min="0" max="1" step="0.01" 
                        value={settings.volume} 
                        onChange={(e) => setSettings({ ...settings, volume: parseFloat(e.target.value) })}
                        className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                      />
                    </div>

                    <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2 text-white/60">
                          <Smartphone size={16} />
                          <span className="text-[10px] font-black uppercase tracking-widest">Haptic Feedback</span>
                        </div>
                        <span className="text-orange-500 font-black text-[10px]">{Math.round(settings.hapticIntensity * 100)}%</span>
                      </div>
                      <input 
                        type="range" min="0" max="1" step="0.01" 
                        value={settings.hapticIntensity} 
                        onChange={(e) => setSettings({ ...settings, hapticIntensity: parseFloat(e.target.value) })}
                        className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                      />
                    </div>

                    <button 
                      onClick={() => setCalibrating(true)}
                      className="w-full py-4 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white font-black uppercase tracking-widest text-[9px] rounded-2xl transition-all flex items-center justify-center gap-3 border border-white/10"
                    >
                      <Move size={16} className="text-orange-500" /> Customize Controls
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Controls - Only on Touch Devices */}
        {isTouchDevice && (
          <FloatingControls 
            settings={settings}
            onMove={(dir) => { joystickDir.current = dir; }}
            onFireChange={(firing) => { isFiring.current = firing; }}
          />
        )}

        {/* Control Calibrator Overlay */}
        <AnimatePresence>
          {calibrating && (
            <ControlCalibrator settings={settings} setSettings={setSettings} onSave={() => setCalibrating(false)} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const GameOver = ({ onRestart, type }: { onRestart: () => void; type: 'VICTORY' | 'GAMEOVER' }) => (
  <div className="w-full h-screen bg-black/90 flex flex-col items-center justify-center p-4 z-50 overflow-hidden">
    <motion.div 
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="text-center max-w-lg w-full"
    >
      {type === 'VICTORY' ? (
        <>
          <Trophy size={60} className="sm:w-20 sm:h-20 text-yellow-500 mx-auto mb-3 sm:mb-4" />
          <h2 className="text-2xl sm:text-5xl font-black text-white uppercase italic tracking-tighter mb-1">Mission Accomplished</h2>
          <p className="text-yellow-200/60 uppercase tracking-widest text-[9px] sm:text-sm mb-4 sm:mb-8">All factories neutralized. Region secured.</p>
        </>
      ) : (
        <>
          <Skull size={60} className="sm:w-20 sm:h-20 text-red-500 mx-auto mb-3 sm:mb-4" />
          <h2 className="text-2xl sm:text-5xl font-black text-white uppercase italic tracking-tighter mb-1">Mission Failed</h2>
          <p className="text-red-200/60 uppercase tracking-widest text-[9px] sm:text-sm mb-4 sm:mb-8">Tank destroyed. Enemy factory remains operational.</p>
        </>
      )}
      
      <button 
        onClick={onRestart}
        className="px-8 py-3 bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl hover:bg-neutral-200 transition-all shadow-xl active:scale-95"
      >
        Return to Base
      </button>
    </motion.div>
  </div>
);

export default function App() {
  const [gameState, setGameState] = useState<GameState>('INTRO');
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('war-tank-profile');
    return saved ? JSON.parse(saved) : { username: '' };
  });
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [user] = useAuthState(auth);

  // Sync with Firestore
  useEffect(() => {
    if (!user) return;
    const userPath = `users/${user.uid}`;
    const unsub = onSnapshot(doc(db, userPath), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.username) {
          const profile = { username: data.username, profilePic: data.profilePic };
          setUserProfile(profile);
          localStorage.setItem('war-tank-profile', JSON.stringify(profile));
        }
        if (data.stats) {
          setUpgrades(data.stats);
          localStorage.setItem('war-tank-upgrades', JSON.stringify(data.stats));
        }
        if (data.settings) {
          setSettings(data.settings);
          localStorage.setItem('war-tank-settings', JSON.stringify(data.settings));
        }
      } else {
        // Initial sync to cloud if they just signed in
        const initData = { 
          ...userProfile, 
          stats: upgrades, 
          settings: settings,
          lastPlayed: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        setDoc(doc(db, userPath), initData, { merge: true }).catch(error => {
          handleFirestoreError(error, OperationType.WRITE, userPath);
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, userPath);
    });
    return () => unsub();
  }, [user]);

  const [showTutorial, setShowTutorial] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  const [stage, setStage] = useState(1);
  const [maxStage, setMaxStage] = useState(1);
  const [isPortrait, setIsPortrait] = useState(false);

  // Immersive Mode Logic for Smart Phones
  useEffect(() => {
    const handleFocus = () => {
      // Small delay to ensure browser handles system UI first
      setTimeout(() => {
        if (isTouchDevice && document.fullscreenElement === null) {
          // Attempt to re-enter fullscreen on focus if it was dropped
          document.documentElement.requestFullscreen().catch(() => {});
        }
      }, 500);
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [isTouchDevice]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  }, []);
  const [settings, setSettings] = useState<GameSettings>({
    volume: 0.8,
    quality: 'high',
    joystickSize: 150,
    joystickOpacity: 0.7,
    joystickPosition: { x: 25, y: 75 },
    fireButtonSize: 100,
    fireButtonOpacity: 0.7,
    fireButtonPosition: { x: 80, y: 70 },
    tankAnchor: { x: 50, y: 50 },
    difficulty: 'MEDIUM',
    hapticIntensity: 0.5,
  });

  const [upgrades, setUpgrades] = useState<PlayerUpgrades>({
    credits: 0,
    unlockedTanks: ['BASIC'],
    selectedTank: 'BASIC',
    tankStats: {
      BASIC: { damage: 20, speed: 3, cooldown: 500, armor: 100, autoFire: false, autoHeal: false, autoAim: false, autoFirePurchased: false, autoHealPurchased: false, autoAimPurchased: false },
      DUAL: { damage: 25, speed: 3.2, cooldown: 450, armor: 150, autoFire: false, autoHeal: false, autoAim: false, autoFirePurchased: false, autoHealPurchased: false, autoAimPurchased: false },
      FOUR: { damage: 30, speed: 2.8, cooldown: 400, armor: 200, autoFire: false, autoHeal: false, autoAim: false, autoFirePurchased: false, autoHealPurchased: false, autoAimPurchased: false },
      EIGHT: { damage: 35, speed: 2.5, cooldown: 350, armor: 300, autoFire: false, autoHeal: false, autoAim: false, autoFirePurchased: false, autoHealPurchased: false, autoAimPurchased: false },
    },
    difficultyProgress: {
      EASY: 1,
      MEDIUM: 1,
      HARD: 1
    }
  });

  // Load persistence
  useEffect(() => {
    const savedUpgrades = localStorage.getItem('war-tank-upgrades');
    if (savedUpgrades) {
      try {
        const parsed = JSON.parse(savedUpgrades);
        setUpgrades(prev => ({
          ...prev,
          ...parsed,
          difficultyProgress: parsed.difficultyProgress || prev.difficultyProgress
        }));
      } catch (e) {
        console.error('Failed to load upgrades', e);
      }
    }

    const savedSettings = localStorage.getItem('war-tank-settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings(prev => ({
          ...prev,
          ...parsed
        }));
      } catch (e) {
        console.error('Failed to load settings', e);
      }
    }
  }, []);

  // Check for first-time cinematic
  useEffect(() => {
    const hasSeenIntro = localStorage.getItem('war-tank-intro-seen');
    if (hasSeenIntro) {
      if (!userProfile.username) {
        setShowOnboarding(true);
      }
      setGameState('MENU');
    }
  }, [userProfile.username]);

  const handleToggleAbility = (type: 'autoFire' | 'autoHeal' | 'autoAim') => {
    setUpgrades(prev => {
      const currentTank = prev.selectedTank;
      const stats = { ...prev.tankStats[currentTank] };
      
      if (stats[`${type}Purchased` as keyof TankUpgrades]) {
        stats[type] = !stats[type];
        return {
          ...prev,
          tankStats: {
            ...prev.tankStats,
            [currentTank]: stats
          }
        };
      }
      return prev;
    });
  };

  const completeIntro = () => {
    const hasSeenIntro = localStorage.getItem('war-tank-intro-seen');
    if (!hasSeenIntro) {
      localStorage.setItem('war-tank-intro-seen', 'true');
    }
    if (!userProfile.username) {
      setShowOnboarding(true);
    }
    setGameState('MENU');
  };

  const completeTutorial = () => {
    localStorage.setItem('war-tank-tutorial-seen', 'true');
    setShowTutorial(false);
  };

  // Sync stage with difficulty
  useEffect(() => {
    const currentProgress = upgrades.difficultyProgress[settings.difficulty];
    setMaxStage(currentProgress);
    setStage(currentProgress);
  }, [settings.difficulty]);

  // Save persistence + cloud sync
  useEffect(() => {
    localStorage.setItem('war-tank-upgrades', JSON.stringify(upgrades));
    if (user) {
    const userPath = `users/${user.uid}`;
    setDoc(doc(db, userPath), { stats: upgrades, updatedAt: serverTimestamp() }, { merge: true }).catch(error => {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    });
    }
  }, [upgrades, user]);

  useEffect(() => {
    localStorage.setItem('war-tank-settings', JSON.stringify(settings));
    if (user) {
    const userPath = `users/${user.uid}`;
    setDoc(doc(db, userPath), { settings: settings, updatedAt: serverTimestamp() }, { merge: true }).catch(error => {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    });
    }
  }, [settings, user]);

  const handleUpgrade = (type: string) => {
    setUpgrades(prev => {
      let cost = 0;
      let next = { ...prev };
      const currentTank = prev.selectedTank;
      const stats = { ...prev.tankStats[currentTank] };
      
      if (type === 'damage') {
        cost = (stats.damage - 19) * 100;
        if (prev.credits >= cost) {
          stats.damage += 5;
          next.credits -= cost;
        }
      } else if (type === 'speed') {
        cost = Math.round((stats.speed - 2.9) * 500);
        if (prev.credits >= cost) {
          stats.speed += 0.2;
          next.credits -= cost;
        }
      } else if (type === 'cooldown') {
        cost = Math.round((501 - stats.cooldown) * 2);
        if (prev.credits >= cost && stats.cooldown > 100) {
          stats.cooldown -= 50;
          next.credits -= cost;
        }
      } else if (type === 'armor') {
        cost = (stats.armor - 99) * 5;
        if (prev.credits >= cost) {
          stats.armor += 50;
          next.credits -= cost;
        }
      } else if (type === 'autoFire') {
        cost = 4000;
        if (prev.credits >= cost && !stats.autoFirePurchased) {
          stats.autoFirePurchased = true;
          stats.autoFire = true;
          next.credits -= cost;
        }
      } else if (type === 'autoHeal') {
        cost = 3000;
        if (prev.credits >= cost && !stats.autoHealPurchased) {
          stats.autoHealPurchased = true;
          stats.autoHeal = true;
          next.credits -= cost;
        }
      } else if (type === 'autoAim') {
        cost = 2000;
        if (prev.credits >= cost && !stats.autoAimPurchased) {
          stats.autoAimPurchased = true;
          stats.autoAim = true;
          next.credits -= cost;
        }
      } else if (['BASIC', 'DUAL', 'FOUR', 'EIGHT'].includes(type)) {
        const model = type as TankModel;
        const tankCosts: Record<TankModel, number> = {
          BASIC: 0,
          DUAL: 1000,
          FOUR: 2500,
          EIGHT: 5000
        };
        
        if (prev.unlockedTanks.includes(model)) {
          next.selectedTank = model;
        } else if (prev.credits >= tankCosts[model]) {
          next.unlockedTanks = [...prev.unlockedTanks, model];
          next.credits -= tankCosts[model];
          next.selectedTank = model;
        }
        return next;
      }
      
      next.tankStats = {
        ...prev.tankStats,
        [currentTank]: stats
      };
      
      return next;
    });
  };

  // Immersive Mode Management (Auto-hide status bar after 3s)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let hideTimeout: any;

    const manageImmersiveMode = async () => {
      try {
        // Ensure the app content extends under the status bar to prevent layout jumps
        await StatusBar.setOverlaysWebView({ overlay: true });
        await StatusBar.hide({ animation: StatusBarAnimation.Fade });
      } catch (e) {
        console.log('StatusBar error:', e);
      }
    };

    const scheduleHide = () => {
      if (hideTimeout) clearTimeout(hideTimeout);
      hideTimeout = setTimeout(async () => {
        await StatusBar.hide({ animation: StatusBarAnimation.Fade });
      }, 2000);
    };

    // Initial setup
    manageImmersiveMode();

    // Listen for focus or resize events (triggered when notification bar is pulled down)
    window.addEventListener('focus', scheduleHide);
    window.addEventListener('resize', scheduleHide);
    
    // Also check periodically during gameplay to ensure it stays hidden
    const interval = setInterval(() => {
      if (gameState === 'PLAYING') {
        StatusBar.hide({ animation: StatusBarAnimation.Fade });
      }
    }, 2000);

    return () => {
      window.removeEventListener('focus', scheduleHide);
      window.removeEventListener('resize', scheduleHide);
      if (hideTimeout) clearTimeout(hideTimeout);
      clearInterval(interval);
    };
  }, [gameState]);

  // Orientation detection
  useEffect(() => {
    const initMobileExperience = async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          // Lock to landscape
          await ScreenOrientation.lock({ orientation: 'landscape' });
        } catch (e) {
          console.log('Orientation lock error:', e);
        }
      }
    };

    initMobileExperience();

    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const requestLandscape = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        await ScreenOrientation.lock({ orientation: 'landscape' });
        await StatusBar.hide();
      } else {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        if (screen.orientation && (screen.orientation as any).lock) {
          await (screen.orientation as any).lock('landscape');
        }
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
    // Attempt to close app on native platform or window.close
    if (Capacitor.isNativePlatform()) {
      (window as any).App?.exitApp();
    }
    window.close();
    // Fallback if browser prevents closing
    window.location.href = "about:blank";
    setGameState('MENU');
  };

  const handleVictory = () => {
    const next = stage + 1;
    setUpgrades(prev => {
      const newProgress = { 
        ...prev.difficultyProgress, 
        [settings.difficulty]: Math.max(prev.difficultyProgress[settings.difficulty], next) 
      };
      return { ...prev, difficultyProgress: newProgress };
    });
    setMaxStage(prev => Math.max(prev, next));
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
        {gameState === 'INTRO' && (
          <IntroCinematic onComplete={completeIntro} />
        )}

        {gameState === 'MENU' && (
          <motion.div key="menu" exit={{ opacity: 0 }}>
            <MainMenu 
              onStart={() => setGameState('LEVEL_SELECT')} 
              onGarage={() => setGameState('GARAGE')}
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
              userProfile={userProfile}
              setUserProfile={setUserProfile}
              onBack={() => setGameState('MENU')} 
            />
          </motion.div>
        )}

        {gameState === 'PLAYING' && (
          <motion.div key="game" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Game 
              settings={settings} 
              setSettings={setSettings}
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
              isTouchDevice={isTouchDevice}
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

        {gameState === 'GARAGE' && (
          <motion.div key="garage" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Garage 
              upgrades={upgrades} 
              onUpgrade={handleUpgrade} 
              onToggleAbility={handleToggleAbility}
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
          <motion.div key="victory" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-screen bg-black/90 flex flex-col items-center justify-center p-4 z-50 overflow-hidden">
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center max-w-lg w-full">
              <Trophy size={60} className="sm:w-20 sm:h-20 text-yellow-500 mx-auto mb-3 sm:mb-4" />
              <h2 className="text-2xl sm:text-5xl font-black text-white uppercase italic tracking-tighter mb-1">Stage {stage} Clear</h2>
              <p className="text-yellow-200/60 uppercase tracking-widest text-[9px] sm:text-sm mb-4 sm:mb-8">Factories neutralized. Next sector awaits.</p>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button 
                  onClick={nextStage}
                  className="flex items-center justify-center gap-2 px-8 py-3 bg-orange-500 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-orange-400 transition-colors shadow-lg"
                >
                  Next Mission <ArrowRight size={16} />
                </button>
                <button 
                  onClick={resetGame}
                  className="px-8 py-3 bg-white/10 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-white/20 transition-colors border border-white/10"
                >
                  Return to Base
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTutorial && <TutorialOverlay onComplete={completeTutorial} />}
      </AnimatePresence>

      {/* Onboarding Overlay */}
      <AnimatePresence>
        {showOnboarding && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              className="w-full max-w-4xl bg-neutral-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[95vh] overflow-y-auto sm:overflow-hidden"
            >
              {/* Left Side: Onboarding Content */}
              <div className="flex-1 p-6 sm:p-10 flex flex-col justify-center text-center md:text-left space-y-6">
                <div className="space-y-3">
                  <div>
                    <h2 className="text-3xl sm:text-5xl font-black text-white uppercase italic tracking-tighter leading-none">Commander <span className="text-orange-500">ID</span></h2>
                    <p className="text-white/40 text-[9px] uppercase tracking-[0.3em] font-black mt-2">Personnel Registration Section</p>
                  </div>
                </div>

                <div className="space-y-4 max-w-sm mx-auto md:mx-0">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-white/30 uppercase tracking-[0.2em] px-2 block">Enter Combat Name</label>
                    <input 
                      type="text"
                      value={userProfile.username}
                      onChange={(e) => {
                        const newName = e.target.value;
                        setUserProfile({ ...userProfile, username: newName });
                      }}
                      placeholder="COMM_NAME_HERE"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-black uppercase tracking-widest text-sm outline-none focus:border-orange-500 focus:bg-white/10 transition-all font-mono"
                      autoFocus
                    />
                  </div>
                  
                  <button 
                    disabled={!userProfile.username.trim()}
                    onClick={() => {
                      const profile = { ...userProfile, username: userProfile.username.trim() };
                      localStorage.setItem('war-tank-profile', JSON.stringify(profile));
                      setShowOnboarding(false);
                      if (user) {
                        const userPath = `users/${user.uid}`;
                        setDoc(doc(db, userPath), profile, { merge: true }).catch(error => {
                          handleFirestoreError(error, OperationType.WRITE, userPath);
                        });
                      }
                    }}
                    className="w-full py-5 bg-orange-500 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-[0_10px_40px_rgba(249,115,22,0.4)] hover:bg-orange-400 disabled:opacity-20 disabled:grayscale disabled:cursor-not-allowed transition-all active:scale-95 group"
                  >
                    Confirm Registration <ArrowRight size={16} className="inline ml-2 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Right Side: Account Sync / Recovery */}
              <div className="md:w-[350px] bg-white/5 p-6 sm:p-10 border-t md:border-t-0 md:border-l border-white/5 flex flex-col justify-center items-center text-center space-y-6">
                <div className="space-y-3">
                  <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center text-blue-400 mx-auto border border-blue-500/30">
                    <RotateCw size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white uppercase italic tracking-tighter">Existing <span className="text-blue-500">Commander?</span></h3>
                    <p className="text-white/40 text-[8px] uppercase tracking-widest font-black mt-1">Account Recovery Protocol</p>
                  </div>
                  <p className="text-white/60 text-[9px] uppercase tracking-widest font-bold leading-relaxed">
                    Sign in to restore your rank, credits, and hangar.
                  </p>
                </div>

                {!user ? (
                  <button 
                    onClick={async () => {
                      const provider = new GoogleAuthProvider();
                      try {
                        await signInWithPopup(auth, provider);
                        // The useEffect in App will handle closing onboarding if user data is found
                        // But we also want to explicitly close if they sign in here
                      } catch (err) {
                        console.error("Sign in failed", err);
                      }
                    }}
                    className="w-full py-5 bg-white text-black font-black uppercase tracking-widest text-xs rounded-2xl flex items-center justify-center gap-3 hover:bg-neutral-200 transition-all active:scale-95 shadow-xl"
                  >
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                      <RotateCw size={14} className="text-white" />
                    </div>
                    Sign In with Google
                  </button>
                ) : (
                  <div className="w-full p-4 bg-green-500/10 border border-green-500/20 rounded-3xl space-y-4">
                    <div className="flex flex-col items-center gap-2">
                      <ShieldCheck size={32} className="text-green-500" />
                      <div>
                        <p className="text-green-500 font-black text-[10px] uppercase tracking-widest">Identity Verified</p>
                        <p className="text-white/60 text-[8px] font-bold truncate max-w-[200px]">{user.email}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        setShowOnboarding(false);
                      }}
                      className="w-full py-3 bg-green-500 text-white font-black uppercase tracking-widest text-[9px] rounded-xl hover:bg-green-400 transition-colors"
                    >
                      Continue with Account
                    </button>
                  </div>
                )}
                
                <p className="text-white/20 text-[8px] uppercase tracking-widest font-black absolute bottom-8">Secure Connection Active</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
