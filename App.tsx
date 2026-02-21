
import { useState, useEffect, useRef, memo, useCallback } from 'react';
import { Play, Pause, SkipForward, Volume2, VolumeX, User, Settings2, RotateCcw, AlertTriangle, ShieldCheck, BarChart2, CheckCircle2, X as CloseIcon, MoreHorizontal, Timer, Megaphone } from 'lucide-react';
import { GamePhase, TeamConfig, GameSettings, SettingsProfile, GameStat, SponsorPreset } from './types';
import { DotMatrix } from './components/DotMatrix';
import { TeamConfigModal } from './components/TeamConfigModal';
import { SettingsModal } from './components/SettingsModal';
import { ActivationScreen } from './components/ActivationScreen';
import { StatsModal } from './components/StatsModal';
import { DurationModal } from './components/DurationModal';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { AdSettingsModal } from './components/AdSettingsModal';

// --- CONSTANTS ---
const STORAGE_KEYS = {
  SETTINGS: 'netball_pro_settings',
  HOME_TEAM: 'netball_pro_home_team',
  GUEST_TEAM: 'netball_pro_guest_team',
  PROFILES: 'netball_pro_profiles',
  GAME_HISTORY: 'netball_pro_game_history',
  FIRST_LAUNCH: 'netball_pro_install_date',
  ACTIVATED: 'netball_pro_is_activated',
  ACTIVATION_DATE: 'netball_pro_activation_date',
  DEVICE_ID: 'netball_pro_device_id',
  TEAM_LIBRARY: 'netball_pro_team_library',
  SPONSOR_LIBRARY: 'netball_pro_sponsor_library',
};

const TRIAL_MINUTES = 30;
const TRIAL_MS = TRIAL_MINUTES * 60 * 1000;
const LICENSE_MONTHS = 4;
const LICENSE_MS = LICENSE_MONTHS * 30 * 24 * 60 * 60 * 1000; 

const INITIAL_SETTINGS: GameSettings = {
  quarterLength: 15,
  breakLength: 2,
  halftimeLength: 5,
  soundType: 'whistle-netball',
  scoreScale: 1.0,   
  logoSizeScale: 1.0,
  teamNameScale: 1.0,
  timerScale: 1.0,
  timerX: 0,
  timerY: 0,
  homeScoreX: 0,
  homeScoreY: 0,
  guestScoreX: 0,
  guestScoreY: 0,
  middleFrameScale: 1.0,
  middleFrameX: 0,
  middleFrameY: 0,
  homeLogoX: 0,
  homeLogoY: 0,
  guestLogoX: 0,
  guestLogoY: 0,
  settingsIconX: 50, 
  settingsIconY: 50,
  speakerIconX: 94,
  speakerIconY: 92,
  favoriteGroups: [],
  settingsModalOpacity: 0.0,
  bgOpacity: 1.0,
  autoShowDailyRecord: true,
  showAds: false,
  sponsorQueue: [{ id: 'init', text: 'WELCOME TO THE GAME' }],
  adTextColor: '#fbbf24',
  adScrollSpeed: 30, // Default mid-range
  adFontSize: 30,
  adFontFamily: 'font-led',
  adHeight: 56,
  adPositionY: 0,
};

const INITIAL_TEAM_CONFIG = (name: string, color: string): TeamConfig => ({
  name,
  color,
  textColor: '#ffffff',
  logoUrl: null,
  logoCrop: { x: 0, y: 0, scale: 1 },
  score: 0,
});

const generateExpectedKey = (deviceId: string): string => {
  const cleanId = (deviceId || '').toUpperCase().replace(/[^0-9A-F]/g, '');
  let sum = 0;
  for (let i = 0; i < cleanId.length; i++) sum += cleanId.charCodeAt(i);
  const part1 = (sum * 7).toString().slice(0, 4).padStart(4, '1');
  const part2 = parseInt(cleanId.slice(0, 4), 16).toString().slice(0, 5).padStart(5, '2');
  const part3 = parseInt(cleanId.slice(4, 8), 16).toString().slice(0, 5).padStart(5, '3');
  const part4 = "88"; 
  return (part1 + part2 + part3 + part4).slice(0, 16);
};

const generateSafeId = () => Date.now().toString(36) + Math.random().toString(36).substring(2, 10);

// --- ICONS ---
const Whistle = ({ size = 24, className = "" }: { size?: number, className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M10 2a2 2 0 0 1 2 2v2h4.5a3.5 3.5 0 1 1 0 7H14a2 2 0 0 1 0-4h2.5a1.5 1.5 0 1 0 0-3H12v6.5a4.5 4.5 0 1 1-9 0V8.5a.5.5 0 0 1 .5-.5H8V4a2 2 0 0 1 2-2Z" />
  </svg>
);

// --- UTILS ---
const TeamLogoHeader = memo(({ config, onClick, size = 'normal', overrideSizeClass, disabled = false }: { config: TeamConfig, onClick: () => void, size?: 'normal' | 'small', overrideSizeClass?: string, disabled?: boolean }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [innerSize, setInnerSize] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect) setInnerSize(entry.contentRect.width);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const scale = innerSize ? innerSize / 256 : 1;
  const defaultSizeClasses = size === 'small' 
    ? "w-10 h-10 sm:w-16 sm:h-16 md:w-20 md:h-20" 
    : "w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-28 lg:h-28";
  
  const sizeClasses = overrideSizeClass || defaultSizeClasses;

  return (
    <div onClick={disabled ? undefined : onClick} className={`relative group select-none transition-transform z-10 ${disabled ? '' : 'cursor-pointer active:scale-95'}`}>
      <div className={`${sizeClasses} rounded-2xl bg-gradient-to-br from-gray-700 to-gray-900 shadow-xl border border-gray-950 flex items-center justify-center ${disabled ? '' : 'group-hover:border-cyan-500/30'} transition-all`}>
        <div ref={containerRef} className="w-[calc(100%-6px)] h-[calc(100%-6px)] bg-black rounded-xl overflow-hidden relative flex items-center justify-center border border-white/5">
          {config.logoUrl ? (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}>
               <div className="w-[256px] h-[256px] relative flex items-center justify-center">
                 <img src={config.logoUrl} alt={config.name} className="max-w-none origin-center drop-shadow-md" style={{ transform: `translate(${config.logoCrop.x}px, ${config.logoCrop.y}px) scale(${config.logoCrop.scale})` }} />
               </div>
            </div>
          ) : (
            <User size={innerSize * 0.4} className="text-gray-600 opacity-50" />
          )}
        </div>
      </div>
    </div>
  );
});

const TeamNameDisplay = memo(({ config, scale = 1.0, align = 'center', className = "" }: { config: TeamConfig, scale?: number, align?: 'left' | 'right' | 'center', className?: string }) => {
  const textAlignClass = align === 'left' ? 'text-left' : align === 'right' ? 'text-right' : 'text-center';
  const scaleFactor = Math.max(0.4, Math.min(1.0, 10 / (config.name.length || 1)));
  const minSize = 0.5 * scale;
  const prefSize = 2.4 * scaleFactor * scale;
  const maxSize = 1.8 * scale;
  
  return (
    <h2 className={`font-team uppercase tracking-tighter truncate leading-none drop-shadow-md ${textAlignClass} ${className}`} style={{ color: config.textColor, fontSize: `clamp(${minSize}rem, ${prefSize}vmin, ${maxSize}rem)`, textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}>
      {config.name}
    </h2>
  );
});

// Sponsor Marquee Component - Native HTML Marquee Version for better Android compatibility
const SponsorMarquee = memo(({ settings }: { settings: GameSettings }) => {
  const queue = settings.sponsorQueue || [];
  
  // Convert speed (1-60) to marquee scrollamount (approx 1-30 px/frame)
  const scrollAmount = Math.max(2, Math.floor((settings.adScrollSpeed || 30) / 2));
  
  // Calculate specific media height (Bar Height - 2px for border - 2px for safety)
  const mediaHeight = Math.max(10, (settings.adHeight || 56) - 4);

  return (
    <div className="w-full h-full bg-black relative overflow-hidden flex items-center">
       {/* @ts-ignore */}
       <marquee
         behavior="scroll"
         direction="left"
         scrollamount={scrollAmount}
         style={{
             color: settings.adTextColor || '#fbbf24', 
             fontFamily: settings.adFontFamily === 'font-led' ? '"Jersey 10", monospace' : 
                         settings.adFontFamily === 'font-ui' ? '"Chakra Petch", sans-serif' : 
                         settings.adFontFamily === 'font-team' ? '"Oswald", sans-serif' : 'sans-serif',
             fontSize: `${settings.adFontSize || 30}px`,
             height: '100%',
             width: '100%',
             display: 'block', // marquee is block level
             whiteSpace: 'nowrap'
         }} 
       >
          <div className="h-full flex items-center w-max px-4">
            {queue.length === 0 ? (
                <span className="mx-20 font-bold tracking-widest opacity-50 whitespace-nowrap">WELCOME TO THE GAME</span>
            ) : (
                queue.map((item, index) => (
                    <div key={`${item.id}-${index}`} className="flex items-center mx-12 h-full space-x-4">
                        {item.mediaUrl && (
                            <div className="flex items-center justify-center" style={{ height: '100%' }}>
                                {item.mediaType === 'video' ? (
                                    <video 
                                        src={item.mediaUrl} 
                                        muted autoPlay loop playsInline 
                                        className="block" 
                                        style={{ height: `${mediaHeight}px`, width: 'auto', objectFit: 'contain' }}
                                    />
                                ) : (
                                    <img 
                                        src={item.mediaUrl} 
                                        className="block" 
                                        alt="sponsor" 
                                        style={{ height: `${mediaHeight}px`, width: 'auto', objectFit: 'contain' }}
                                    />
                                )}
                            </div>
                        )}
                        {item.text && (
                            <span className="whitespace-nowrap pt-1 leading-none">{item.text}</span>
                        )}
                    </div>
                ))
            )}
          </div>
       {/* @ts-ignore */}
       </marquee>
    </div>
  );
});

export default function App() {
  const loadFromStorage = <T,>(key: string, defaultValue: T): T => {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return defaultValue;
      const parsed = JSON.parse(saved);
      if (Array.isArray(defaultValue)) return Array.isArray(parsed) ? (parsed as unknown as T) : defaultValue;
      if (typeof defaultValue === 'object' && defaultValue !== null) {
        const merged = { ...defaultValue };
        const parsedObj = parsed as Record<string, any>;
        Object.keys(defaultValue).forEach(k => {
           if (parsedObj[k] !== undefined && parsedObj[k] !== null) merged[k as keyof T] = parsedObj[k];
        });
        return merged;
      }
      return (parsed !== null && typeof parsed === typeof defaultValue) ? (parsed as unknown as T) : defaultValue;
    } catch (e) { return defaultValue; }
  };

  const [isActivated, setIsActivated] = useState<boolean>(() => loadFromStorage(STORAGE_KEYS.ACTIVATED, false));
  const [activationDate, setActivationDate] = useState<number | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVATION_DATE);
    return saved ? parseInt(saved) : null;
  });
  const [installDate] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.FIRST_LAUNCH);
    if (saved) return parseInt(saved);
    const now = Date.now();
    localStorage.setItem(STORAGE_KEYS.FIRST_LAUNCH, now.toString());
    return now;
  });
  const [deviceId] = useState<string>(() => {
    let id = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
    if (!id) {
      id = Array.from({length: 8}, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
      localStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
    }
    return id;
  });

  const [settings, setSettings] = useState<GameSettings>(() => loadFromStorage(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS));
  const [phase, setPhase] = useState<GamePhase>(GamePhase.PRE_GAME);
  const [timeLeft, setTimeLeft] = useState((settings.quarterLength || 15) * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [homeTeam, setHomeTeam] = useState<TeamConfig>(() => loadFromStorage(STORAGE_KEYS.HOME_TEAM, INITIAL_TEAM_CONFIG('HOME', '#ef4444'))); 
  const [guestTeam, setGuestTeam] = useState<TeamConfig>(() => loadFromStorage(STORAGE_KEYS.GUEST_TEAM, INITIAL_TEAM_CONFIG('GUEST', '#eab308')));
  const [profiles, setProfiles] = useState<SettingsProfile[]>(() => loadFromStorage(STORAGE_KEYS.PROFILES, []));
  const [gameHistory, setGameHistory] = useState<GameStat[]>(() => loadFromStorage(STORAGE_KEYS.GAME_HISTORY, []));
  const [teamLibrary, setTeamLibrary] = useState<TeamConfig[]>(() => loadFromStorage(STORAGE_KEYS.TEAM_LIBRARY, []));
  const [sponsorLibrary, setSponsorLibrary] = useState<SponsorPreset[]>(() => loadFromStorage(STORAGE_KEYS.SPONSOR_LIBRARY, []));
  
  const [modalOpen, setModalOpen] = useState<'home' | 'guest' | 'settings' | 'reset' | 'history' | 'duration' | 'audio' | 'license' | 'ads' | null>(null);
  const [showSaveToast, setShowSaveToast] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showHalftimePopup, setShowHalftimePopup] = useState(false);
  
  const touchStartRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const hasAutoSavedRef = useRef(false);

  const isLicenseExpired = isActivated && activationDate && (Date.now() - activationDate > LICENSE_MS);
  const isTrialExpired = !isActivated && (Date.now() - installDate > TRIAL_MS);
  const mustActivate = isTrialExpired || isLicenseExpired;

  const saveToStorage = useCallback((key: string, data: any) => {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.warn(`Storage quota exceeded for ${key}.`, e);
    }
  }, []);

  useEffect(() => saveToStorage(STORAGE_KEYS.ACTIVATED, isActivated), [isActivated, saveToStorage]);
  useEffect(() => { if (activationDate) saveToStorage(STORAGE_KEYS.ACTIVATION_DATE, activationDate); }, [activationDate, saveToStorage]);

  useEffect(() => saveToStorage(STORAGE_KEYS.SETTINGS, settings), [settings, saveToStorage]);
  useEffect(() => saveToStorage(STORAGE_KEYS.HOME_TEAM, homeTeam), [homeTeam, saveToStorage]);
  useEffect(() => saveToStorage(STORAGE_KEYS.GUEST_TEAM, guestTeam), [guestTeam, saveToStorage]);
  useEffect(() => saveToStorage(STORAGE_KEYS.PROFILES, profiles), [profiles, saveToStorage]);
  useEffect(() => saveToStorage(STORAGE_KEYS.GAME_HISTORY, gameHistory), [gameHistory, saveToStorage]);
  useEffect(() => saveToStorage(STORAGE_KEYS.TEAM_LIBRARY, teamLibrary), [teamLibrary, saveToStorage]);
  useEffect(() => saveToStorage(STORAGE_KEYS.SPONSOR_LIBRARY, sponsorLibrary), [sponsorLibrary, saveToStorage]);

  useEffect(() => {
    if (phase === GamePhase.HALFTIME) {
      if (settings.autoShowDailyRecord !== false) {
        setShowHalftimePopup(true);
      }
    } else {
      setShowHalftimePopup(false);
    }
  }, [phase, settings.autoShowDailyRecord]);

  const handleActivation = (key: string) => {
    if (key.replace(/\s/g, '') === generateExpectedKey(deviceId)) {
      setActivationDate(Date.now());
      setIsActivated(true);
      setModalOpen(null);
      return true;
    }
    return false;
  };

  const handleSaveCurrentGame = useCallback(async () => {
    const newStat: GameStat = { 
      id: generateSafeId(), 
      timestamp: Date.now(), 
      homeConfig: { ...homeTeam }, 
      guestConfig: { ...guestTeam }, 
      finalPhase: phase 
    };
    const updatedHistory = Array.isArray(gameHistory) ? [...gameHistory, newStat] : [newStat];
    setGameHistory(updatedHistory);
    setShowSaveToast(true);
    setTimeout(() => setShowSaveToast(false), 3000);
    if (navigator.vibrate) navigator.vibrate([50, 30, 50]);
  }, [homeTeam, guestTeam, phase, gameHistory]);

  const handleSaveToLibrary = useCallback((team: TeamConfig) => {
    if (!team.name || team.name.trim() === '') return;
    setTeamLibrary(prev => {
        const normalizedName = team.name.trim().toLowerCase();
        const filtered = prev.filter(t => t.name.trim().toLowerCase() !== normalizedName);
        return [{ ...team, score: 0 }, ...filtered].slice(0, 50); 
    });
  }, []);

  const handleDeleteFromLibrary = useCallback((name: string) => {
    setTeamLibrary(prev => prev.filter(t => t.name !== name));
  }, []);

  const handleSaveSponsorToLibrary = useCallback((name: string, currentSettings: GameSettings) => {
     const preset: SponsorPreset = {
        id: generateSafeId(), 
        name,
        queue: currentSettings.sponsorQueue, // Save the queue explicitly
        settings: {
           adScrollSpeed: currentSettings.adScrollSpeed,
           adHeight: currentSettings.adHeight,
           adPositionY: currentSettings.adPositionY,
           adTextColor: currentSettings.adTextColor,
           adFontFamily: currentSettings.adFontFamily,
           adFontSize: currentSettings.adFontSize,
        }
     };
     setSponsorLibrary(prev => [...prev, preset]);
  }, []);

  const handleDeleteSponsorFromLibrary = useCallback((id: string) => {
    setSponsorLibrary(prev => prev.filter(s => s.id !== id));
  }, []);

  useEffect(() => {
    if (phase === GamePhase.END_GAME && !hasAutoSavedRef.current) { 
      handleSaveCurrentGame(); 
      hasAutoSavedRef.current = true; 
    }
    if (phase === GamePhase.PRE_GAME || phase === GamePhase.START_DELAY) hasAutoSavedRef.current = false;
  }, [phase, handleSaveCurrentGame]);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContext) audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current?.state === 'suspended') audioCtxRef.current.resume();
  };

  const playSound = () => {
    if (isMuted || !audioCtxRef.current) return;
    try {
      const ctx = audioCtxRef.current;
      const now = ctx.currentTime;
      if (settings.soundType === 'whistle-netball' || settings.soundType === 'whistle-hockey') {
        const isHockey = settings.soundType === 'whistle-hockey';
        const duration = 1.5;
        const baseFreq = isHockey ? 3500 : 2800;
        const modFreq = isHockey ? 75 : 55;
        const osc = ctx.createOscillator();
        const mainGain = ctx.createGain();
        osc.connect(mainGain); mainGain.connect(ctx.destination);
        const modOsc = ctx.createOscillator();
        const modGain = ctx.createGain();
        modOsc.connect(modGain); modGain.connect(mainGain.gain);
        osc.type = 'sine'; osc.frequency.setValueAtTime(baseFreq, now);
        modOsc.type = 'square'; modOsc.frequency.setValueAtTime(modFreq, now);
        mainGain.gain.setValueAtTime(0, now); mainGain.gain.linearRampToValueAtTime(0.5, now + 0.08);
        mainGain.gain.setValueAtTime(0.5, now + duration - 0.1); mainGain.gain.linearRampToValueAtTime(0, now + duration);
        modGain.gain.setValueAtTime(0.25, now);
        osc.start(now); modOsc.start(now); osc.stop(now + duration); modOsc.stop(now + duration);
      } else {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        if (settings.soundType.startsWith('whistle')) {
             osc.type = 'triangle'; osc.frequency.setValueAtTime(2500, now);
             osc.frequency.linearRampToValueAtTime(2000, now + 0.4);
             gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(0.5, now + 0.05);
             gain.gain.linearRampToValueAtTime(0, now + 0.4);
             osc.start(now); osc.stop(now + 0.4);
        } else {
             osc.type = 'square'; osc.frequency.setValueAtTime(150, now);
             gain.gain.setValueAtTime(0.5, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
             osc.start(now); osc.stop(now + 1.5);
        }
      }
    } catch (e) {}
  };

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const toggleTimer = () => {
    initAudio();
    if (!isRunning && phase === GamePhase.PRE_GAME) { setPhase(GamePhase.START_DELAY); setTimeLeft(10); setIsRunning(true); }
    else setIsRunning(!isRunning);
  };

  const advanceFromCurrentPhase = () => {
     const current = phaseRef.current;
     let nextPhase = current, nextDuration = 0;
     const q = (settings.quarterLength || 15) * 60, b = (settings.breakLength || 2) * 60, h = (settings.halftimeLength || 5) * 60;
     switch (current) {
      case GamePhase.PRE_GAME: case GamePhase.START_DELAY: nextPhase = GamePhase.Q1; nextDuration = q; break;
      case GamePhase.Q1: nextPhase = GamePhase.Q1_BREAK; nextDuration = b; break;
      case GamePhase.Q1_BREAK: nextPhase = GamePhase.Q2; nextDuration = q; break;
      case GamePhase.Q2: nextPhase = GamePhase.HALFTIME; nextDuration = h; break;
      case GamePhase.HALFTIME: nextPhase = GamePhase.Q3; nextDuration = q; break;
      case GamePhase.Q3: nextPhase = GamePhase.Q3_BREAK; nextDuration = b; break;
      case GamePhase.Q3_BREAK: nextPhase = GamePhase.Q4; nextDuration = q; break;
      case GamePhase.Q4: nextPhase = GamePhase.END_GAME; nextDuration = 0; break;
      case GamePhase.END_GAME: nextPhase = GamePhase.PRE_GAME; nextDuration = q; break;
    }
    return { nextPhase, nextDuration };
  };

  useEffect(() => {
    let interval: any;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            playSound();
            if (phaseRef.current === GamePhase.START_DELAY) { setPhase(GamePhase.Q1); return (settings.quarterLength || 15) * 60; }
            const { nextPhase, nextDuration } = advanceFromCurrentPhase();
            setPhase(nextPhase); if (nextPhase === GamePhase.END_GAME) setIsRunning(false);
            return nextDuration; 
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft, settings.quarterLength]);

  const adjustScore = (team: 'home' | 'guest', delta: number) => {
    if (team === 'home') setHomeTeam(p => ({ ...p, score: Math.max(0, (p.score || 0) + delta) }));
    else setGuestTeam(p => ({ ...p, score: Math.max(0, (p.score || 0) + delta) }));
  };

  const getPeriodDisplay = () => {
    const StackedText = ({ top, bottom }: { top: string, bottom: string }) => (
      <div className="flex flex-col items-center justify-center leading-[0.85] py-1">
        <span>{top}</span>
        <span>{bottom}</span>
      </div>
    );
    switch (phase) {
      case GamePhase.Q1: return '1';
      case GamePhase.Q2: return '2';
      case GamePhase.Q3: return '3';
      case GamePhase.Q4: return '4';
      case GamePhase.Q1_BREAK: return <StackedText top="BREAK" bottom="1" />;
      case GamePhase.Q3_BREAK: return <StackedText top="BREAK" bottom="2" />;
      case GamePhase.HALFTIME: return <StackedText top="HALF" bottom="TIME" />;
      case GamePhase.END_GAME: return <StackedText top="FINAL" bottom="SCORE" />;
      case GamePhase.START_DELAY: return <StackedText top="GET" bottom="READY" />;
      default: return '0';
    }
  };

  const renderHistoryItem = (stat: GameStat) => {
    const margin = Math.abs(stat.homeConfig.score - stat.guestConfig.score);
    const isDraw = stat.homeConfig.score === stat.guestConfig.score;
    const isHomeWin = stat.homeConfig.score > stat.guestConfig.score;

    return (
      <div key={stat.id} className="shrink-0 bg-gradient-to-b from-gray-900/80 to-black py-3 md:py-2 px-4 relative overflow-hidden group border-b border-gray-800/30 md:border-none">
          <div className="flex items-center justify-between px-1 md:px-2">
            {/* Far Left Timer - Hidden on Mobile */}
            <div className="hidden md:flex items-center justify-start w-32 shrink-0 opacity-60 mr-2 gap-2 pl-2">
                <span className="text-lg text-gray-400 font-mono font-bold">{new Date(stat.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: false})}</span>
                {isDraw && <span className="text-xs text-gray-500 font-bold">DRAW</span>}
            </div>

            <div className="flex items-center justify-between flex-1 min-w-0">
                {/* Home */}
                <div className="flex items-center justify-end flex-1 min-w-0 gap-2 md:gap-3">
                    {isHomeWin && (
                        <span className="text-[9px] md:text-xs text-green-400 font-bold uppercase whitespace-nowrap">Win by {margin}</span>
                    )}
                    <span className="text-xl md:text-2xl text-white font-bold uppercase truncate text-right leading-none tracking-tight">{stat.homeConfig.name}</span>
                    <span className={`text-3xl md:text-4xl font-led leading-none ${isHomeWin ? 'text-green-400' : 'text-gray-500'}`}>{stat.homeConfig.score}</span>
                </div>
                
                {/* Fixed Divider Width */}
                <div className="w-6 md:w-10 flex flex-col items-center justify-center opacity-30">
                    <div className="w-[2px] h-6 md:h-8 bg-white"></div>
                </div>

                {/* Guest */}
                <div className="flex items-center justify-start flex-1 min-w-0 gap-2 md:gap-3">
                    <span className={`text-3xl md:text-4xl font-led leading-none ${!isHomeWin && !isDraw ? 'text-green-400' : 'text-gray-500'}`}>{stat.guestConfig.score}</span>
                    <span className="text-xl md:text-2xl text-white font-bold uppercase truncate text-left leading-none tracking-tight">{stat.guestConfig.name}</span>
                    {!isHomeWin && !isDraw && (
                        <span className="text-[9px] md:text-xs text-green-400 font-bold uppercase whitespace-nowrap">Win by {margin}</span>
                    )}
                </div>
            </div>
            
            {/* Balancing Spacer - Hidden on Mobile */}
            <div className="hidden md:block w-32 shrink-0 ml-2"></div>
          </div>
      </div>
    );
  };

  const trialMinutesRemaining = Math.ceil(Math.max(0, TRIAL_MS - (Date.now() - installDate)) / (1000 * 60));

  if (mustActivate) return <ActivationScreen deviceId={deviceId} onActivate={handleActivation} onClose={undefined} />;

  return (
    <div 
      className="h-full w-full flex flex-col overflow-hidden relative font-ui select-none text-white pb-[env(safe-area-inset-bottom)]"
      style={{ backgroundColor: `rgba(0, 0, 0, ${settings.bgOpacity ?? 1.0})` }}
    >
      {!isActivated && (
        <div className="bg-yellow-600/20 border-b border-yellow-600/30 text-[9px] py-1 px-4 text-center font-bold tracking-widest text-yellow-500 flex items-center justify-center flex-shrink-0 z-50">
          <ShieldCheck size={10} className="mr-1" />
          <span>TRIAL PERIOD: {trialMinutesRemaining} MINUTES REMAINING</span>
          <button onClick={() => setModalOpen('license')} className="ml-4 px-2 py-0.5 bg-yellow-500 text-black rounded-[2px] text-[8px] font-black uppercase">Activate</button>
        </div>
      )}

      {/* HEADER SECTION - BROADCAST LAYOUT (NAMES BELOW LOGOS) */}
      <div className="w-full pt-4 md:pt-6 px-4 flex flex-col items-center bg-gradient-to-b from-gray-900/50 to-transparent pb-4 flex-shrink-0 relative z-20">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-center space-x-2 md:space-x-8">
          
          {/* HOME TEAM - LEFT SIDE */}
          <div className="flex flex-col items-center justify-center flex-1 min-w-0 gap-1 md:gap-2"
               style={{ transform: `translate(${settings.homeLogoX || 0}px, ${settings.homeLogoY || 0}px) scale(${settings.logoSizeScale || 1.0})` }}>
            <TeamLogoHeader config={homeTeam} onClick={() => setModalOpen('home')} size="normal" />
            <TeamNameDisplay config={homeTeam} scale={settings.teamNameScale} align="center" className="w-full text-center" />
          </div>
          
          {/* CENTER: TIMER */}
          <div className="flex flex-col items-center justify-center shrink-0" 
               style={{ transform: `translate(${settings.timerX || 0}px, ${settings.timerY || 0}px) scale(${settings.timerScale || 1.0})` }}>
            <div className="relative group">
              <DotMatrix 
                value={Math.floor(timeLeft / 60).toString().padStart(2, '0') + ':' + (timeLeft % 60).toString().padStart(2, '0')} 
                color={phase.includes('BREAK') || phase === 'HALFTIME' ? '#facc15' : '#ef4444'} 
                size="lg" 
                className="z-10 relative drop-shadow-[0_0_20px_rgba(239,68,68,0.4)] border-white/40"
              />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center space-x-8 bg-black/80 px-6 py-3 rounded-full border border-white/10 backdrop-blur-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-[100]">
                <button onClick={() => setModalOpen('reset')} className="text-gray-500 hover:text-cyan-400 active:scale-95 transition-all"><RotateCcw size={24} /></button>
                <button onClick={toggleTimer} className="text-white hover:text-cyan-400 active:scale-95 transition-all">
                  {isRunning ? <Pause size={24} className="fill-current" /> : <Play size={24} className="fill-current" />}
                </button>
                <button onClick={() => { const { nextPhase, nextDuration } = advanceFromCurrentPhase(); setPhase(nextPhase); setTimeLeft(nextDuration); setIsRunning(false); }} className="text-gray-500 hover:text-cyan-400 active:scale-95 transition-all"><SkipForward size={24} /></button>
              </div>
            </div>
          </div>

          {/* GUEST TEAM - RIGHT SIDE */}
          <div className="flex flex-col items-center justify-center flex-1 min-w-0 gap-1 md:gap-2"
               style={{ transform: `translate(${settings.guestLogoX || 0}px, ${settings.guestLogoY || 0}px) scale(${settings.logoSizeScale || 1.0})` }}>
            <TeamLogoHeader config={guestTeam} onClick={() => setModalOpen('guest')} size="normal" />
            <TeamNameDisplay config={guestTeam} scale={settings.teamNameScale} align="center" className="w-full text-center" />
          </div>
        </div>
      </div>

      {/* HALFTIME MATCH HISTORY POPUP (FULLSCREEN) */}
      {showHalftimePopup && (
        <div className="absolute inset-0 z-[200] animate-in slide-in-from-bottom-4 fade-in duration-300 flex flex-col bg-black/60 backdrop-blur-sm">
            {/* Main Content Container with Margin */}
            <div className="flex-1 bg-black/95 border border-yellow-500/30 rounded-none md:rounded-3xl overflow-hidden shadow-2xl flex flex-col relative md:m-4">
               
               {/* Close Button (Floating) */}
               <button onClick={() => setShowHalftimePopup(false)} className="absolute top-4 right-[11px] z-50 text-white/50 hover:text-white transition-colors bg-black/40 p-2 rounded-full border border-white/10 hover:bg-red-900/50">
                  <CloseIcon size={24} />
               </button>
               
               {/* Fullscreen Header - Replaces "Daily Match Record" with Timer */}
               <div className="flex py-2 md:py-6 items-center justify-center px-4 md:px-6 border-b border-yellow-500/20 bg-gradient-to-r from-transparent via-yellow-900/20 to-transparent relative shrink-0">
                  <div className="flex items-center justify-center">
                      <div className="scale-[1.0] md:scale-[1.25] origin-center shrink-0 relative z-0">
                        <DotMatrix 
                          value={Math.floor(timeLeft / 60).toString().padStart(2, '0') + ':' + (timeLeft % 60).toString().padStart(2, '0')} 
                          color="#facc15" 
                          size="lg" 
                        />
                      </div>
                  </div>
               </div>

               <div className="flex-1 flex flex-col relative overflow-hidden bg-transparent">
                  {/* Current Game Halftime Display - Static if Halftime */}
                  {phase === GamePhase.HALFTIME && (
                     <div className="w-full relative shrink-0 z-20 pb-4 bg-black/40 shadow-2xl">
                        {/* Badge on border */}
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-yellow-500 text-black text-lg md:text-2xl font-team font-bold px-12 py-2 rounded-full uppercase tracking-widest z-50 border-4 border-black leading-none shadow-lg transform hover:scale-105 transition-transform cursor-default whitespace-nowrap">
                          Halftime
                        </div>
                        
                        <div className="flex flex-col items-center justify-center space-y-1 w-full pt-[60px] pb-0">
                           
                           {/* Main Content Row - Stretched fit */}
                           <div className="flex items-center justify-center w-full px-1 md:px-8 gap-2 md:gap-4 lg:gap-8">
                              
                              {/* Home Team */}
                              <div className="flex flex-col items-center justify-center space-y-2 -translate-x-[20px] -translate-y-[50px] md:translate-x-[75px] md:-translate-y-[50px]">
                                 <div className="relative group">
                                    {/* Halved Logo Size */}
                                    <TeamLogoHeader config={homeTeam} onClick={() => {}} overrideSizeClass="w-14 h-14 md:w-20 md:h-20 lg:w-28 lg:h-28" />
                                 </div>
                                 <span className="text-sm md:text-sm lg:text-lg text-white font-black uppercase tracking-tighter text-center leading-tight whitespace-normal w-24 md:w-48 lg:w-64 drop-shadow-md">{homeTeam.name}</span>
                              </div>

                              {/* Scores */}
                              <div className="flex flex-col items-center justify-center shrink-0 -translate-y-[43px] md:-translate-y-[33px]">
                                  <div className="flex items-center justify-center">
                                       {/* Fixed Width Container for Home Score */}
                                       <div className="w-16 md:w-40 lg:w-[320px] flex justify-end -translate-x-[10px] md:translate-x-0">
                                            <div className="relative">
                                                <span className="text-6xl md:text-8xl lg:text-[12rem] font-led text-yellow-400 leading-none no-shadow-[0_0_15px_rgba(250,204,21,0.6)]">{homeTeam.score}</span>
                                            </div>
                                       </div>
                                       
                                       {/* Fixed Position Separator */}
                                       <div className="h-8 md:h-16 lg:h-[94px] w-0.5 md:w-2 bg-yellow-500/30 rounded-full mx-2 md:mx-4 lg:mx-10 shrink-0 transform translate-y-[6px] md:-translate-y-[1px]"></div>
                                       
                                       {/* Fixed Width Container for Guest Score */}
                                       <div className="w-16 md:w-40 lg:w-[320px] flex justify-start translate-x-[10px] md:translate-x-0">
                                          <span className="text-6xl md:text-8xl lg:text-[12rem] font-led text-yellow-400 leading-none no-shadow-[0_0_15px_rgba(250,204,21,0.6)]">{guestTeam.score}</span>
                                       </div>
                                  </div>
                              </div>

                              {/* Guest Team */}
                              <div className="flex flex-col items-center justify-center space-y-2 translate-x-[20px] -translate-y-[50px] md:-translate-x-[75px] md:-translate-y-[50px]">
                                 <div className="relative group">
                                    {/* Halved Logo Size */}
                                    <TeamLogoHeader config={guestTeam} onClick={() => {}} overrideSizeClass="w-14 h-14 md:w-20 md:h-20 lg:w-28 lg:h-28" />
                                 </div>
                                 <span className="text-sm md:text-sm lg:text-lg text-white font-black uppercase tracking-tighter text-center leading-tight whitespace-normal w-24 md:w-48 lg:w-64 drop-shadow-md">{guestTeam.name}</span>
                              </div>

                           </div>
                        </div>
                     </div>
                  )}

                  {/* Scrolling History List */}
                  <div className={`flex-1 relative overflow-hidden bg-transparent z-10 ${phase === GamePhase.HALFTIME ? '-mt-[100px]' : ''}`}>
                      {/* Only show if we have history */}
                      {gameHistory.length > 0 ? (
                          <div className="h-full w-full">
                              {/* @ts-ignore */}
                              <marquee
                                  behavior="scroll"
                                  direction="up"
                                  scrollamount="3"
                                  style={{ height: '100%', width: '100%' }}
                              >
                                  <div className="flex flex-col space-y-px">
                                      {[...gameHistory].reverse().map(renderHistoryItem)}
                                  </div>
                              {/* @ts-ignore */}
                              </marquee>
                          </div>
                      ) : (
                          <div className="h-full w-full flex flex-col items-center justify-center opacity-40">
                              {phase !== GamePhase.HALFTIME && <BarChart2 size={48} className="text-gray-500 mb-4" />}
                              <p className="text-sm text-gray-500 font-bold uppercase tracking-widest">No match records yet</p>
                          </div>
                      )}
                  </div>
               </div>

               {/* Sponsor Window in Popup */}
               {settings.showAds && (
                 <div 
                    className="absolute left-0 w-full bg-black/95 border-t border-gray-800 z-50 flex items-stretch shrink-0"
                    style={{ 
                      bottom: 0,
                      height: `${settings.adHeight || 56}px`
                    }}
                 >
                     <div className="bg-red-700 px-4 md:px-6 flex items-center justify-center shrink-0 border-r border-red-800 z-20 shadow-xl">
                        <span className="text-white font-black uppercase tracking-[0.15em] text-xs md:text-sm">Sponsor</span>
                     </div>
                     <div className="flex-1 overflow-hidden relative flex items-center h-full bg-black">
                         <SponsorMarquee settings={settings} />
                     </div>
                 </div>
               )}
            </div>
        </div>
      )}

      {/* SCORES ROW */}
      <div className="flex-1 grid grid-cols-[1fr_auto_1fr] w-full px-2 md:px-4 overflow-visible relative items-center gap-1 md:gap-4">
        <div className="flex items-center justify-center relative">
          <div style={{ transform: `translate(${settings.homeScoreX || 0}px, ${settings.homeScoreY || 0}px)` }} className="overflow-visible z-10">
            <div className="relative inline-flex flex-col items-center" style={{ transform: `scale(${(settings.scoreScale || 1.0) * 0.95})` }}>
              <button className="absolute -top-40 w-full h-40 z-20 outline-none rounded-t-3xl" onClick={() => adjustScore('home', 1)} />
              <DotMatrix 
                value={homeTeam.score || 0} color="#facc15" size="xl" minDigits={1} 
                onTouchEnd={(e) => { const diff = touchStartRef.current! - e.changedTouches[0].clientY; adjustScore('home', Math.abs(diff) > 30 ? (diff > 0 ? 1 : -1) : 0); }} 
                onTouchStart={(e) => { touchStartRef.current = e.targetTouches[0].clientY; }} 
              />
              <button className="absolute -bottom-40 w-full h-40 z-20 outline-none rounded-b-3xl" onClick={() => adjustScore('home', -1)} />
            </div>
          </div>
        </div>
        
        <div className={`flex items-center justify-center relative transition-all duration-300 z-20`}>
          <div className="flex flex-col items-center justify-center text-center mx-1 md:mx-2 w-auto min-w-[3.5rem] md:min-w-[10rem] relative" style={{ transform: `translate(${settings.middleFrameX || 0}px, ${settings.middleFrameY || 0}px) scale(${settings.middleFrameScale || 1.0})` }}>
              <div className={`absolute z-[60] left-1/2 -translate-x-1/2 transition-all duration-300 flex items-center justify-center top-[-30px] w-full h-8 ${isMenuOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                <button onClick={() => setIsMenuOpen(true)} className="flex flex-col items-center justify-center text-white/30 hover:text-cyan-400 transition-colors group">
                  <MoreHorizontal size={24} className="group-hover:scale-110 transition-transform" />
                </button>
              </div>
              <span className="font-ui text-white/60 text-[10px] tracking-[0.6em] uppercase font-black mb-1 drop-shadow-lg">QUARTER</span>
              <div className="font-ui text-green-400 leading-none select-none font-bold text-center w-full drop-shadow-[0_0_15px_rgba(74,222,128,0.8)] text-3xl md:text-6xl tracking-wider">
                {getPeriodDisplay()}
              </div>
          </div>
        </div>

        <div className="flex items-center justify-center relative">
          <div style={{ transform: `translate(${settings.guestScoreX || 0}px, ${settings.guestScoreY || 0}px)` }} className="overflow-visible z-10">
            <div className="relative inline-flex flex-col items-center" style={{ transform: `scale(${(settings.scoreScale || 1.0) * 0.95})` }}>
              <button className="absolute -top-40 w-full h-40 z-20 outline-none rounded-t-3xl" onClick={() => adjustScore('guest', 1)} />
              <DotMatrix 
                value={guestTeam.score || 0} color="#facc15" size="xl" minDigits={1} 
                onTouchEnd={(e) => { const diff = touchStartRef.current! - e.changedTouches[0].clientY; adjustScore('guest', Math.abs(diff) > 30 ? (diff > 0 ? 1 : -1) : 0); }} 
                onTouchStart={(e) => { touchStartRef.current = e.targetTouches[0].clientY; }} 
              />
              <button className="absolute -bottom-40 w-full h-40 z-20 outline-none rounded-b-3xl" onClick={() => adjustScore('guest', -1)} />
            </div>
          </div>
        </div>
      </div>

      {/* SPONSOR TICKER */}
      {settings.showAds && (
        <div 
           className="absolute left-0 w-full bg-black/95 border-y border-gray-800 z-50 flex items-stretch transition-all duration-300"
           style={{ 
             bottom: `${settings.adPositionY || 0}px`,
             height: `${settings.adHeight || 56}px`
           }}
        >
            <div className="bg-red-700 px-4 md:px-6 flex items-center justify-center shrink-0 border-r border-red-800 z-20 shadow-xl">
               <span className="text-white font-black uppercase tracking-[0.15em] text-xs md:text-sm">Sponsor</span>
            </div>
            <div className="flex-1 overflow-hidden relative flex items-center h-full bg-black">
                <SponsorMarquee settings={settings} />
            </div>
        </div>
      )}

      {/* BOTTOM DOCKED MENU */}
      <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] transition-all duration-500 ease-out transform ${isMenuOpen ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-24 opacity-0 scale-95 pointer-events-none'} w-[96%] max-w-screen-md`}>
        <div className="bg-gray-900/95 backdrop-blur-2xl p-4 rounded-3xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.5)] w-full flex flex-col gap-4">
            
            {/* ROW 1 */}
            <div className="flex items-center justify-between md:justify-around gap-2">
                <button onClick={() => { setModalOpen('settings'); setIsMenuOpen(false); }} className="flex flex-col items-center space-y-1 group flex-1">
                  <div className="p-3 bg-gray-800 rounded-2xl group-hover:bg-cyan-600 transition-colors text-white border border-white/5 shadow-lg"><Settings2 size={20} /></div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 group-hover:text-white truncate w-full text-center">Screen</span>
                </button>
                <button onClick={() => { setModalOpen('history'); setIsMenuOpen(false); }} className="flex flex-col items-center space-y-1 group flex-1">
                   <div className="p-3 bg-gray-800 rounded-2xl group-hover:bg-cyan-600 transition-colors text-white border border-white/5 shadow-lg"><BarChart2 size={20} /></div>
                   <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 group-hover:text-white truncate w-full text-center">Scores</span>
                </button>
                 <button onClick={() => { setModalOpen('duration'); setIsMenuOpen(false); }} className="flex flex-col items-center space-y-1 group flex-1">
                   <div className="p-3 bg-gray-800 rounded-2xl group-hover:bg-cyan-600 transition-colors text-white border border-white/5 shadow-lg"><Timer size={20} /></div>
                   <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 group-hover:text-white truncate w-full text-center">Time</span>
                </button>
                <button onClick={() => { setModalOpen('audio'); setIsMenuOpen(false); }} className="flex flex-col items-center space-y-1 group flex-1">
                   <div className="p-3 bg-gray-800 rounded-2xl group-hover:bg-cyan-600 transition-colors text-white border border-white/5 shadow-lg"><Whistle size={20} /></div>
                   <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 group-hover:text-white truncate w-full text-center">Whistle</span>
                </button>
                 <button onClick={() => setIsMuted(!isMuted)} className="flex flex-col items-center space-y-1 group flex-1">
                   <div className={`p-3 rounded-2xl transition-colors text-white border border-white/5 shadow-lg ${isMuted ? 'bg-red-900/50 text-red-400' : 'bg-gray-800 group-hover:bg-cyan-600'}`}>
                     {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                   </div>
                   <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 group-hover:text-white truncate w-full text-center">{isMuted ? 'Muted' : 'Sound'}</span>
                </button>
            </div>

            {/* Separator Line */}
            <div className="w-full h-px bg-white/5"></div>

            {/* ROW 2 */}
            <div className="flex items-center justify-between md:justify-around gap-2">
                 <button onClick={() => { setModalOpen('ads'); setIsMenuOpen(false); }} className="flex flex-col items-center space-y-1 group flex-1">
                   <div className="p-3 bg-gray-800 rounded-2xl group-hover:bg-cyan-600 transition-colors text-white border border-white/5 shadow-lg"><Megaphone size={20} /></div>
                   <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 group-hover:text-white truncate w-full text-center">Sponsor</span>
                </button>

                 <button onClick={() => { setModalOpen('license'); setIsMenuOpen(false); }} className="flex flex-col items-center space-y-1 group flex-1">
                   <div className="p-3 bg-gray-800 rounded-2xl group-hover:bg-cyan-600 transition-colors text-white border border-white/5 shadow-lg"><ShieldCheck size={20} /></div>
                   <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 group-hover:text-white truncate w-full text-center">License</span>
                </button>

                <button onClick={() => setIsMenuOpen(false)} className="flex flex-col items-center space-y-1 group flex-1">
                   <div className="p-3 bg-gray-800/50 hover:bg-red-900/50 rounded-2xl transition-colors text-gray-400 hover:text-white border border-white/5 shadow-lg">
                      <CloseIcon size={20} />
                   </div>
                   <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 group-hover:text-white truncate w-full text-center">Close</span>
                </button>
            </div>
        </div>
      </div>

      {showSaveToast && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 bg-cyan-600/95 text-white px-6 py-3 rounded-full flex items-center space-x-3 shadow-2xl animate-in slide-in-from-bottom-4 z-[100] border border-cyan-400/50 backdrop-blur-md">
          <CheckCircle2 size={18} /> <span className="text-[10px] font-black uppercase tracking-widest">Match Data Recorded</span>
        </div>
      )}

      <TeamConfigModal 
        isOpen={modalOpen === 'home'} 
        onClose={() => setModalOpen(null)} 
        team="home" 
        currentConfig={homeTeam} 
        onSave={(d) => setHomeTeam(p => ({ ...p, ...d }))} 
        savedTeams={teamLibrary}
        onSaveToLibrary={handleSaveToLibrary}
        onDeleteFromLibrary={handleDeleteFromLibrary}
      />
      <TeamConfigModal 
        isOpen={modalOpen === 'guest'} 
        onClose={() => setModalOpen(null)} 
        team="guest" 
        currentConfig={guestTeam} 
        onSave={(d) => setGuestTeam(p => ({ ...p, ...d }))} 
        savedTeams={teamLibrary}
        onSaveToLibrary={handleSaveToLibrary}
        onDeleteFromLibrary={handleDeleteFromLibrary}
      />
      <SettingsModal 
        isOpen={modalOpen === 'settings'} onClose={() => setModalOpen(null)} currentSettings={settings} profiles={profiles} 
        onSave={(s) => setSettings(s)} onSaveProfile={(name) => setProfiles(prev => [...prev, { id: generateSafeId(), profileName: name, createdAt: Date.now(), settings, homeTeam, guestTeam }])} 
        onDeleteProfile={(id) => setProfiles(prev => prev.filter(p => p.id !== id))} onLoadProfile={(p) => { setSettings(p.settings); setHomeTeam(p.homeTeam); setGuestTeam(p.guestTeam); }}
      />
      <StatsModal 
        isOpen={modalOpen === 'history'} 
        onClose={() => setModalOpen(null)} 
        history={gameHistory} 
        onDelete={(id) => setGameHistory(prev => prev.filter(g => g.id !== id))} 
        onClear={() => setGameHistory([])} 
        onSaveCurrent={handleSaveCurrentGame} 
        settings={settings} 
        onUpdateSettings={(newSettings) => setSettings(newSettings)}
        onShowDailyRecord={() => { setShowHalftimePopup(true); setModalOpen(null); }}
      />
      <DurationModal isOpen={modalOpen === 'duration'} onClose={() => setModalOpen(null)} settings={settings} onSave={(s) => setSettings(s)} />
      <AudioSettingsModal isOpen={modalOpen === 'audio'} onClose={() => setModalOpen(null)} settings={settings} onSave={(s) => setSettings(s)} />
      <AdSettingsModal 
        isOpen={modalOpen === 'ads'} 
        onClose={() => setModalOpen(null)} 
        settings={settings} 
        onSave={(s) => setSettings(s)}
        savedSponsors={sponsorLibrary}
        onSaveSponsor={handleSaveSponsorToLibrary}
        onDeleteSponsor={handleDeleteSponsorFromLibrary}
      />
      
      {modalOpen === 'license' && (
        <ActivationScreen 
          deviceId={deviceId} 
          onActivate={handleActivation} 
          onClose={() => setModalOpen(null)}
          isActivated={isActivated}
          activationDate={activationDate}
          licenseMs={LICENSE_MS}
        />
      )}

      {modalOpen === 'reset' && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/98 backdrop-blur-md">
          <div className="bg-gray-900 border border-red-900/50 rounded-3xl p-8 text-center space-y-6 max-w-xs w-full shadow-2xl">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto" />
            <h3 className="text-2xl font-bold uppercase tracking-tighter">New Game?</h3>
            <p className="text-gray-500 text-[10px] uppercase font-bold tracking-widest leading-relaxed">This will reset current scores and time to defaults.</p>
            <button onClick={() => { setIsRunning(false); setPhase(GamePhase.PRE_GAME); setTimeLeft((settings.quarterLength || 15) * 60); setHomeTeam(prev => ({ ...prev, score: 0 })); setGuestTeam(prev => ({ ...prev, score: 0 })); setModalOpen(null); }} className="w-full py-5 bg-red-600 text-white font-black rounded-2xl uppercase tracking-widest shadow-xl active:scale-95 transition-all">Reset Scoreboard</button>
            <button onClick={() => setModalOpen(null)} className="w-full py-4 bg-gray-800 text-gray-300 font-bold rounded-2xl active:scale-95 transition-all uppercase tracking-widest text-[10px]">Go Back</button>
          </div>
        </div>
      )}
    </div>
  );
}
