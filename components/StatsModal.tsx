
import React, { useState, useEffect } from 'react';
import { X, Trash2, Trophy, Calendar, Hash, Save, History, Check, User } from 'lucide-react';
import { GameStat, GameSettings } from '../types';

const formatPhaseName = (phase: string) => {
  if (phase === 'END_GAME') return 'FINAL SCORE';
  return phase.replace(/_/g, ' ');
};

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: GameStat[];
  onDelete: (id: string) => void;
  onClear: () => void;
  onSaveCurrent: () => void;
  settings: GameSettings;
  onUpdateSettings: (newSettings: GameSettings) => void;
  onShowDailyRecord: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  isOpen,
  onClose,
  history = [],
  onDelete,
  onClear,
  onSaveCurrent,
  settings,
  onUpdateSettings,
  onShowDailyRecord,
}) => {
  const [copied, setCopied] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  
  // Reset states when modal closes
  useEffect(() => {
      if (!isOpen) {
          setShowClearConfirm(false);
      }
  }, [isOpen]);

  if (!isOpen) return null;

  const safeHistory = Array.isArray(history) ? history : [];

  const generateCSV = () => {
    const headers = ['Date', 'Home Team', 'Home Score', 'Guest Team', 'Guest Score', 'Status'];
    const rows = safeHistory.map(stat => [
      new Date(stat.timestamp).toLocaleString().replace(',', ''),
      `"${stat.homeConfig.name.replace(/"/g, '""')}"`,
      stat.homeConfig.score,
      `"${stat.guestConfig.name.replace(/"/g, '""')}"`,
      stat.guestConfig.score,
      formatPhaseName(stat.finalPhase)
    ]);
    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  };

  const handleCopyCSV = async () => {
    const csv = generateCSV();
    try {
      await navigator.clipboard.writeText(csv);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) { alert('Failed to copy.'); }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-xl p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[85vh] relative">
        <div className="flex justify-between items-center p-6 border-b border-gray-800 flex-shrink-0 bg-gradient-to-r from-gray-900 to-black">
          <div className="flex items-center space-x-3">
            <History className="text-cyan-400" size={24} />
            <h3 className="text-xl font-ui font-bold text-white uppercase tracking-tighter">Match Records</h3>
          </div>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-white transition-colors"><X size={28} /></button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-4 bg-black/60 border-b border-gray-800 flex flex-col space-y-3 sticky top-0 z-10 backdrop-blur-md">
            <button onClick={onSaveCurrent} className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-4 rounded-xl font-bold text-xs uppercase tracking-[0.2em] flex items-center justify-center space-x-3 transition-all active:scale-95 shadow-lg">
              <Save size={18} /> <span>Record Final Result</span>
            </button>
            <div className="grid grid-cols-2 gap-3">
                <button onClick={handleCopyCSV} disabled={safeHistory.length === 0} className={`flex items-center justify-center space-x-2 p-3 rounded-xl border transition-all text-[10px] font-bold uppercase tracking-widest disabled:opacity-30 ${copied ? 'bg-green-900/40 border-green-500 text-green-400' : 'bg-gray-800 border-gray-700 text-gray-400'}`}>
                  {copied ? <Check size={16} /> : <Hash size={16} />} <span>{copied ? 'Copied' : 'Export CSV'}</span>
                </button>
                <button onClick={() => setShowClearConfirm(true)} disabled={safeHistory.length === 0} className="flex items-center justify-center space-x-2 bg-red-900/10 border border-red-900/30 text-red-500 p-3 rounded-xl transition-all text-[10px] font-bold uppercase tracking-widest disabled:opacity-20">
                  <Trash2 size={16} /> <span>Clear All</span>
                </button>
            </div>
            
            <button onClick={onShowDailyRecord} className="w-full bg-gray-800 hover:bg-gray-700 text-yellow-500 border border-yellow-500/30 py-3 rounded-xl font-bold text-xs uppercase tracking-[0.2em] flex items-center justify-center space-x-3 transition-all active:scale-95 shadow-lg mt-1">
               <Trophy size={18} />
               <span>Show Daily Record Overlay</span>
            </button>
            
            <div className="mt-2 bg-gray-800/50 p-3 rounded-xl border border-gray-700/50 flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Auto-Popup at Halftime</span>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                        type="checkbox" 
                        checked={settings.autoShowDailyRecord !== false} 
                        onChange={(e) => onUpdateSettings({ ...settings, autoShowDailyRecord: e.target.checked })} 
                        className="sr-only peer" 
                    />
                    <div className="w-9 h-5 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-yellow-600"></div>
                </label>
            </div>
          </div>

          <div className="p-4 bg-black/20">
            {safeHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-700 space-y-6 opacity-20">
                <Trophy size={64} /> <p className="text-xs uppercase font-black tracking-[0.3em]">No Match Records Found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {[...safeHistory].reverse().map((stat) => (
                  <div key={stat.id} className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-4 shadow-xl">
                    <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-800/50">
                      <div className="flex items-center space-x-2 text-[10px] text-gray-500 font-black uppercase tracking-widest">
                        <Calendar size={14} className="text-cyan-600" />
                        <span>{new Date(stat.timestamp).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short', hour12: false })}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                          <button onClick={() => onDelete(stat.id)} className="p-1.5 text-gray-600 hover:text-red-500 rounded-lg transition-colors"><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center flex-1 min-w-0 gap-3">
                         <div className="w-10 h-10 rounded-xl bg-gray-800 border border-white/5 flex items-center justify-center flex-shrink-0 overflow-hidden">
                            {stat.homeConfig.logoUrl ? <img src={stat.homeConfig.logoUrl} className="w-full h-full object-cover" /> : <User size={12} className="opacity-20" />}
                         </div>
                         <div className="flex flex-col items-start justify-center min-w-0">
                            <p className="text-[10px] text-gray-200 font-bold uppercase truncate">{stat.homeConfig.name}</p>
                            {stat.homeConfig.score > stat.guestConfig.score && (
                                <span className="text-[9px] text-green-500 font-bold uppercase tracking-wider">Win by {Math.abs(stat.homeConfig.score - stat.guestConfig.score)}</span>
                            )}
                         </div>
                      </div>
                      <div className="flex items-center justify-center px-2">
                        <span className="font-led text-xl text-yellow-400 tracking-widest">{stat.homeConfig.score}</span>
                        <span className="text-gray-600 px-1.5">-</span>
                        <span className="font-led text-xl text-yellow-400 tracking-widest">{stat.guestConfig.score}</span>
                      </div>
                      <div className="flex items-center flex-1 justify-end min-w-0 gap-3">
                         <div className="flex flex-col items-end justify-center min-w-0">
                            <p className="text-[10px] text-gray-200 font-bold uppercase truncate text-right">{stat.guestConfig.name}</p>
                            {stat.guestConfig.score > stat.homeConfig.score && (
                                <span className="text-[9px] text-green-500 font-bold uppercase tracking-wider text-right">Win by {Math.abs(stat.homeConfig.score - stat.guestConfig.score)}</span>
                            )}
                         </div>
                         <div className="w-10 h-10 rounded-xl bg-gray-800 border border-white/5 flex items-center justify-center flex-shrink-0 overflow-hidden">
                            {stat.guestConfig.logoUrl ? <img src={stat.guestConfig.logoUrl} className="w-full h-full object-cover" /> : <User size={12} className="opacity-20" />}
                         </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {showClearConfirm && (
          <div className="absolute inset-0 z-[300] bg-black/90 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-gray-800 border border-red-900/50 rounded-3xl p-8 text-center space-y-4 max-w-xs shadow-2xl">
                <Trash2 size={48} className="text-red-500 mx-auto" />
                <h4 className="text-white font-black uppercase tracking-tighter text-xl">Wipe History?</h4>
                <p className="text-gray-400 text-[10px] leading-relaxed uppercase font-bold tracking-widest">Permanent action. No recovery possible.</p>
                <div className="grid grid-cols-2 gap-3 pt-4">
                    <button onClick={() => setShowClearConfirm(false)} className="py-3 bg-gray-700 text-white rounded-xl font-bold uppercase text-[10px] tracking-widest transition-colors">Abort</button>
                    <button onClick={() => { onClear(); setShowClearConfirm(false); }} className="py-3 bg-red-600 text-white rounded-xl font-bold uppercase text-[10px] tracking-widest transition-colors shadow-lg shadow-red-900/40">Confirm</button>
                </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
