
import React, { useState, useEffect } from 'react';
import { X, Maximize, Settings2, Save, Trash2, Plus, Minus, RefreshCw, Star, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Palette, Layout } from 'lucide-react';
import { GameSettings, SettingsProfile } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: GameSettings;
  profiles: SettingsProfile[];
  onSave: (settings: GameSettings) => void;
  onSaveProfile: (name: string, saveLandscape: boolean, savePortrait: boolean) => void;
  onDeleteProfile: (id: string) => void;
  onLoadProfile: (profile: SettingsProfile) => void;
}

interface NumericSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  isScale?: boolean;
  axis?: 'x' | 'y' | 'default';
  onChange: (val: number) => void;
}

const NumericSlider: React.FC<NumericSliderProps> = ({ 
  label, 
  value, 
  min, 
  max, 
  step = 1, 
  unit = '', 
  isScale = false,
  axis = 'default',
  onChange 
}) => {
  const safeValue = value ?? 0;
  const displayValue = isScale ? `${(safeValue * 100).toFixed(0)}%` : `${safeValue}${unit}`;
  
  const getDecreaseIcon = () => {
    if (axis === 'x') return <ArrowLeft size={14} />;
    if (axis === 'y') return <ArrowUp size={14} />;
    return <Minus size={14} />;
  };

  const getIncreaseIcon = () => {
    if (axis === 'x') return <ArrowRight size={14} />;
    if (axis === 'y') return <ArrowDown size={14} />;
    return <Plus size={14} />;
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-[10px] text-gray-400 uppercase font-bold">{label}</label>
        <span className="text-[10px] font-mono text-cyan-400">{displayValue}</span>
      </div>
      <div className="flex items-center space-x-2">
        <button 
          type="button"
          onClick={() => onChange(Number((Math.max(min, safeValue - step)).toFixed(2)))}
          className="p-2 bg-black hover:bg-gray-800 border border-gray-700 rounded text-gray-400 hover:text-cyan-400 transition-colors active:scale-95"
          title={axis === 'default' ? "Decrease" : (axis === 'x' ? "Move Left" : "Move Up")}
        >
          {getDecreaseIcon()}
        </button>
        <input 
          type="range" 
          min={min} 
          max={max} 
          step={step}
          value={safeValue} 
          onChange={(e) => onChange(parseFloat(e.target.value))} 
          className="flex-1 accent-cyan-500 h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer" 
        />
        <button 
          type="button"
          onClick={() => onChange(Number((Math.min(max, safeValue + step)).toFixed(2)))}
          className="p-2 bg-black hover:bg-gray-800 border border-gray-700 rounded text-gray-400 hover:text-cyan-400 transition-colors active:scale-95"
          title={axis === 'default' ? "Increase" : (axis === 'x' ? "Move Right" : "Move Down")}
        >
          {getIncreaseIcon()}
        </button>
      </div>
    </div>
  );
};

// Moved outside to prevent re-mounting on every render
const SettingsSection = ({ title, icon: Icon, children }: { title: string, icon: any, children?: React.ReactNode }) => (
  <div className="border border-gray-800 rounded-lg overflow-hidden bg-black/20 mb-6">
    <div className="w-full flex items-center justify-between p-4 bg-gray-900/50 border-b border-gray-800/50">
      <div className="flex items-center space-x-3 text-cyan-400">
        <Icon size={18} />
        <span className="font-ui text-sm font-bold uppercase tracking-wider">{title}</span>
      </div>
    </div>
    
    <div className="p-4 bg-black/10">
      {children}
    </div>
  </div>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  profiles,
  onSave: onSave,
  onSaveProfile,
  onDeleteProfile,
  onLoadProfile,
}) => {
  const [settings, setSettings] = useState<GameSettings>(currentSettings);
  const [newProfileName, setNewProfileName] = useState('');
  
  useEffect(() => {
    if (isOpen) {
      setSettings(currentSettings);
    }
    // Only sync when opening to prevent render loops while editing
  }, [isOpen]);

  if (!isOpen) return null;

  const updateSetting = (key: keyof GameSettings, val: any) => {
    const newSettings = { ...settings, [key]: val };
    setSettings(newSettings);
    onSave(newSettings);
  };

  const updateAllSettings = (newSettings: GameSettings) => {
    setSettings(newSettings);
    onSave(newSettings);
  };

  const handleApply = () => {
    onClose();
  };

  const handleAddProfile = () => {
    if (newProfileName.trim()) {
      onSaveProfile(newProfileName.trim(), true, true);
      setNewProfileName('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div 
        className={`border border-gray-700/50 rounded-xl w-full max-w-md overflow-hidden shadow-2xl max-h-[90vh] flex flex-col transition-colors duration-200 ${settings.settingsModalOpacity && settings.settingsModalOpacity > 0.05 ? 'backdrop-blur-md' : ''}`}
        style={{ backgroundColor: `rgba(17, 24, 39, ${settings.settingsModalOpacity ?? 0.0})` }}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-800/50 flex-shrink-0">
          <h3 className="text-xl font-ui font-bold text-white flex items-center space-x-2 uppercase tracking-tighter">
            <Settings2 size={20} className="text-cyan-400" />
            <span>Dashboard Settings</span>
          </h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="px-4 py-6 overflow-y-auto flex-1 custom-scrollbar">
          
          {/* 1. DISPLAY & BACKGROUND */}
          <SettingsSection title="Display & Background" icon={Palette}>
            <div className="space-y-6">
              <NumericSlider 
                label="Settings Menu Opacity"
                value={Math.round((settings.settingsModalOpacity ?? 0.0) * 100)}
                min={0}
                max={100}
                step={1}
                unit="%"
                onChange={(val) => updateSetting('settingsModalOpacity', val / 100)}
              />
            </div>
          </SettingsSection>
          
          {/* 2. PRESETS & PROFILES */}
          <SettingsSection title="Presets & Saved Profiles" icon={Star}>
            <div className="space-y-3">
              <div className="space-y-2">
                <input 
                  type="text" 
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder="Profile Name (e.g. Training)"
                  className="w-full bg-black/60 border border-gray-700 rounded px-3 py-2 text-white text-sm font-ui focus:border-cyan-500 focus:outline-none"
                />
                
                <button 
                  type="button"
                  onClick={handleAddProfile}
                  disabled={!newProfileName.trim()}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-30 disabled:hover:bg-cyan-600 text-white px-3 py-2 rounded transition-all flex items-center justify-center space-x-1 shadow-lg"
                >
                  <Plus size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Save Profile</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                {profiles.length === 0 ? (
                  <div className="text-center py-4 text-gray-500 text-[10px] uppercase font-bold tracking-widest border border-dashed border-gray-800 rounded">
                    No Saved Profiles Yet
                  </div>
                ) : (
                  profiles.map(p => (
                    <div key={p.id} className="bg-black/40 border border-gray-800 rounded-lg p-3 flex items-center justify-between group hover:border-cyan-900/50 transition-colors">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-gray-200">{p.profileName}</span>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="text-[9px] text-gray-600 uppercase font-mono">
                            {new Date(p.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button 
                          type="button"
                          onClick={() => onLoadProfile(p)}
                          className="p-1.5 text-cyan-400 hover:bg-cyan-400/10 rounded-md transition-all flex items-center space-x-1 border border-cyan-400/20"
                        >
                          <RefreshCw size={14} />
                          <span className="text-[9px] font-bold uppercase">Recall</span>
                        </button>
                        <button 
                          type="button"
                          onClick={() => onDeleteProfile(p.id)}
                          className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-md transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </SettingsSection>

          {/* 3. SIZING & SCALING */}
          <SettingsSection title="Sizing & Scaling" icon={Maximize}>
            <div className="space-y-6">
              <NumericSlider 
                label="Game Timer Scale"
                value={settings.timerScale}
                min={0.5}
                max={2.0}
                step={0.05}
                isScale={true}
                onChange={(val) => updateSetting('timerScale', val)}
              />
              <NumericSlider 
                label="Logo Box Scale"
                value={settings.logoSizeScale}
                min={0.5}
                max={2.0}
                step={0.05}
                isScale={true}
                onChange={(val) => updateSetting('logoSizeScale', val)}
              />
              <NumericSlider 
                label="Team Name Scale"
                value={settings.teamNameScale ?? 1.0}
                min={0.5}
                max={2.5}
                step={0.05}
                isScale={true}
                onChange={(val) => updateSetting('teamNameScale', val)}
              />
              <NumericSlider 
                label="Team Score Scale"
                value={settings.scoreScale}
                min={0.5}
                max={2.5}
                step={0.05}
                isScale={true}
                onChange={(val) => updateSetting('scoreScale', val)}
              />
              <NumericSlider 
                label="Quarter Box Scale"
                value={settings.middleFrameScale ?? 1.0}
                min={0.5}
                max={2.5}
                step={0.05}
                isScale={true}
                onChange={(val) => updateSetting('middleFrameScale', val)}
              />
            </div>
          </SettingsSection>

          {/* 4. LAYOUT & POSITIONS */}
          <SettingsSection title="Layout & Positions" icon={Layout}>
            <div className="space-y-8">
               {/* Main Elements */}
               <div className="space-y-4">
                  <h5 className="text-[10px] uppercase font-black text-gray-500 tracking-widest border-b border-gray-800 pb-1">Scoreboard Elements</h5>
                  <div className="grid grid-cols-1 gap-6">
                    <NumericSlider label="Game Timer (X)" value={settings.timerX} min={-150} max={150} unit="px" axis="x" onChange={(val) => updateSetting('timerX', val)} />
                    <NumericSlider label="Game Timer (Y)" value={settings.timerY} min={-150} max={150} unit="px" axis="y" onChange={(val) => updateSetting('timerY', val)} />
                    <div className="border-t border-gray-800/50"></div>
                    <NumericSlider label="Home Score (X)" value={settings.homeScoreX} min={-150} max={150} unit="px" axis="x" onChange={(val) => updateSetting('homeScoreX', val)} />
                    <NumericSlider label="Home Score (Y)" value={settings.homeScoreY} min={-150} max={150} unit="px" axis="y" onChange={(val) => updateSetting('homeScoreY', val)} />
                    <div className="border-t border-gray-800/50"></div>
                    <NumericSlider label="Guest Score (X)" value={settings.guestScoreX} min={-150} max={150} unit="px" axis="x" onChange={(val) => updateSetting('guestScoreX', val)} />
                    <NumericSlider label="Guest Score (Y)" value={settings.guestScoreY} min={-150} max={150} unit="px" axis="y" onChange={(val) => updateSetting('guestScoreY', val)} />
                    <div className="border-t border-gray-800/50"></div>
                    <NumericSlider label="Quarter Box (X)" value={settings.middleFrameX} min={-150} max={150} unit="px" axis="x" onChange={(val) => updateSetting('middleFrameX', val)} />
                    <NumericSlider label="Quarter Box (Y)" value={settings.middleFrameY} min={-150} max={150} unit="px" axis="y" onChange={(val) => updateSetting('middleFrameY', val)} />
                  </div>
               </div>
               
               {/* Team Logos */}
               <div className="space-y-4">
                  <h5 className="text-[10px] uppercase font-black text-gray-500 tracking-widest border-b border-gray-800 pb-1">Team Logos</h5>
                  <div className="grid grid-cols-1 gap-6">
                    <NumericSlider label="Home Logo (X)" value={settings.homeLogoX} min={-100} max={100} unit="px" axis="x" onChange={(val) => updateSetting('homeLogoX', val)} />
                    <NumericSlider label="Home Logo (Y)" value={settings.homeLogoY} min={-100} max={100} unit="px" axis="y" onChange={(val) => updateSetting('homeLogoY', val)} />
                    <div className="border-t border-gray-800/50"></div>
                    <NumericSlider label="Guest Logo (X)" value={settings.guestLogoX} min={-100} max={100} unit="px" axis="x" onChange={(val) => updateSetting('guestLogoX', val)} />
                    <NumericSlider label="Guest Logo (Y)" value={settings.guestLogoY} min={-100} max={100} unit="px" axis="y" onChange={(val) => updateSetting('guestLogoY', val)} />
                  </div>
               </div>

               {/* Settings Icon */}
               <div className="space-y-4">
                  <h5 className="text-[10px] uppercase font-black text-gray-500 tracking-widest border-b border-gray-800 pb-1">Menu Trigger</h5>
                  <div className="grid grid-cols-1 gap-6">
                    <NumericSlider label="Settings Button (X)" value={settings.settingsIconX} min={0} max={100} unit="%" axis="x" onChange={(val) => updateSetting('settingsIconX', val)} />
                    <NumericSlider label="Settings Button (Y)" value={settings.settingsIconY} min={0} max={100} unit="%" axis="y" onChange={(val) => updateSetting('settingsIconY', val)} />
                  </div>
               </div>

               <button 
                type="button"
                onClick={() => updateAllSettings({ ...settings, timerX: 0, timerY: 0, homeScoreX: 0, homeScoreY: 0, guestScoreX: 0, guestScoreY: 0, middleFrameX: 0, middleFrameY: 0, homeLogoX: 0, homeLogoY: 0, guestLogoX: 0, guestLogoY: 0, settingsIconX: 8, settingsIconY: 92, timerScale: 1.0, logoSizeScale: 1.0, scoreScale: 1.0, teamNameScale: 1.0, middleFrameScale: 1.0, bgOpacity: 1.0 })}
                className="w-full text-[10px] font-bold uppercase tracking-widest text-red-500 hover:text-red-400 transition-colors pt-4 border-t border-gray-800/50"
              >
                Reset All Positions & Sizes
              </button>
            </div>
          </SettingsSection>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800/50 flex justify-end bg-gray-900/40 flex-shrink-0">
          <button type="button" onClick={handleApply} className="flex items-center space-x-2 bg-cyan-600 hover:bg-cyan-500 text-white px-8 py-3 rounded font-ui font-bold transition-all shadow-lg active:scale-95 uppercase tracking-widest text-sm w-full md:w-auto">
            <Save size={18} />
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
};
