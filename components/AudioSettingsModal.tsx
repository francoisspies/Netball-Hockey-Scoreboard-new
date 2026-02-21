
import React, { useState, useEffect } from 'react';
import { X, Volume2, Save, Shield, Activity, Bell } from 'lucide-react';
import { GameSettings } from '../types';

interface AudioSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
}

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  const [soundType, setSoundType] = useState(settings.soundType);

  useEffect(() => { if (isOpen) setSoundType(settings.soundType); }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({ ...settings, soundType });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-sm overflow-hidden shadow-2xl">
         <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h3 className="text-lg font-ui font-bold text-white flex items-center space-x-2 uppercase">
            <Volume2 size={18} className="text-cyan-400" />
            <span>Buzzer Sound</span>
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={24} /></button>
        </div>
        <div className="p-6 grid grid-cols-1 gap-3">
             <label className={`cursor-pointer border rounded-lg p-3 flex items-center justify-between transition-colors ${soundType === 'whistle-netball' ? 'bg-cyan-900/30 border-cyan-500 text-white' : 'border-gray-700 text-gray-400 hover:bg-gray-800'}`}>
                <div className="flex items-center space-x-3">
                    <Shield size={18} />
                    <span className="font-bold">Netball Whistle</span>
                </div>
                <input type="radio" name="sound" className="hidden" checked={soundType === 'whistle-netball'} onChange={() => setSoundType('whistle-netball')} />
                {soundType === 'whistle-netball' && <div className="w-2 h-2 rounded-full bg-cyan-400"></div>}
              </label>

              <label className={`cursor-pointer border rounded-lg p-3 flex items-center justify-between transition-colors ${soundType === 'whistle-hockey' ? 'bg-cyan-900/30 border-cyan-500 text-white' : 'border-gray-700 text-gray-400 hover:bg-gray-800'}`}>
                <div className="flex items-center space-x-3">
                    <Activity size={18} />
                    <span className="font-bold">Hockey Whistle</span>
                </div>
                <input type="radio" name="sound" className="hidden" checked={soundType === 'whistle-hockey'} onChange={() => setSoundType('whistle-hockey')} />
                {soundType === 'whistle-hockey' && <div className="w-2 h-2 rounded-full bg-cyan-400"></div>}
              </label>
              
              <label className={`cursor-pointer border rounded-lg p-3 flex items-center justify-between transition-colors ${soundType === 'whistle-short' ? 'bg-cyan-900/30 border-cyan-500 text-white' : 'border-gray-700 text-gray-400 hover:bg-gray-800'}`}>
                <div className="flex items-center space-x-3">
                    <Bell size={18} />
                    <span className="font-bold">Short Whistle</span>
                </div>
                <input type="radio" name="sound" className="hidden" checked={soundType === 'whistle-short'} onChange={() => setSoundType('whistle-short')} />
                {soundType === 'whistle-short' && <div className="w-2 h-2 rounded-full bg-cyan-400"></div>}
              </label>

              <label className={`cursor-pointer border rounded-lg p-3 flex items-center justify-between transition-colors ${soundType === 'buzzer' ? 'bg-cyan-900/30 border-cyan-500 text-white' : 'border-gray-700 text-gray-400 hover:bg-gray-800'}`}>
                <div className="flex items-center space-x-3">
                    <Volume2 size={18} />
                    <span className="font-bold">Electric Buzzer</span>
                </div>
                <input type="radio" name="sound" className="hidden" checked={soundType === 'buzzer'} onChange={() => setSoundType('buzzer')} />
                {soundType === 'buzzer' && <div className="w-2 h-2 rounded-full bg-cyan-400"></div>}
              </label>
        </div>
        <div className="p-4 border-t border-gray-800 bg-black/40">
           <button onClick={handleSave} className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-lg font-bold uppercase tracking-widest text-sm flex items-center justify-center space-x-2 shadow-lg active:scale-95 transition-transform">
             <Save size={16} /> <span>Set Audio</span>
           </button>
        </div>
      </div>
    </div>
  );
};
