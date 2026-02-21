
import React, { useState, useEffect } from 'react';
import { X, Clock, Save } from 'lucide-react';
import { GameSettings } from '../types';

interface DurationModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
}

export const DurationModal: React.FC<DurationModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const [localSettings, setLocalSettings] = useState<GameSettings>(settings);

  useEffect(() => {
    if (isOpen) setLocalSettings(settings);
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  const handleChange = (field: keyof GameSettings, value: string) => {
      const num = parseInt(value) || 1;
      setLocalSettings(prev => ({ ...prev, [field]: num }));
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-sm overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h3 className="text-lg font-ui font-bold text-white flex items-center space-x-2 uppercase">
            <Clock size={18} className="text-cyan-400" />
            <span>Game Timings</span>
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={24} /></button>
        </div>
        <div className="p-6 space-y-4">
           <div>
             <label className="block text-xs text-gray-400 mb-1 uppercase font-bold">Quarter Length (Min)</label>
             <input type="number" min="1" max="60" value={localSettings.quarterLength} onChange={(e) => handleChange('quarterLength', e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 text-white text-center font-ui focus:border-cyan-500 outline-none" />
           </div>
           <div>
             <label className="block text-xs text-gray-400 mb-1 uppercase font-bold">Break Length (Min)</label>
             <input type="number" min="1" max="30" value={localSettings.breakLength} onChange={(e) => handleChange('breakLength', e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 text-white text-center font-ui focus:border-cyan-500 outline-none" />
           </div>
           <div>
             <label className="block text-xs text-gray-400 mb-1 uppercase font-bold">Halftime Length (Min)</label>
             <input type="number" min="1" max="60" value={localSettings.halftimeLength} onChange={(e) => handleChange('halftimeLength', e.target.value)} className="w-full bg-black border border-gray-700 rounded p-3 text-white text-center font-ui focus:border-cyan-500 outline-none" />
           </div>
        </div>
        <div className="p-4 border-t border-gray-800 bg-black/40">
           <button onClick={handleSave} className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-lg font-bold uppercase tracking-widest text-sm flex items-center justify-center space-x-2 shadow-lg active:scale-95 transition-transform">
             <Save size={16} /> <span>Save Timings</span>
           </button>
        </div>
      </div>
    </div>
  );
};
