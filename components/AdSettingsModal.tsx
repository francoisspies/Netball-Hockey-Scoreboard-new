
import React, { useState, useEffect } from 'react';
import { X, Megaphone, Save, Play, Upload, Trash2, Plus, Film, BookOpen, FileText } from 'lucide-react';
import { GameSettings, SponsorPreset, SponsorContent } from '../types';

interface AdSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
  savedSponsors: SponsorPreset[];
  onSaveSponsor: (name: string, settings: GameSettings) => void;
  onDeleteSponsor: (id: string) => void;
}

export const AdSettingsModal: React.FC<AdSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
  savedSponsors,
  onSaveSponsor,
  onDeleteSponsor,
}) => {
  const [localSettings, setLocalSettings] = useState<GameSettings>(settings);
  const [queue, setQueue] = useState<SponsorContent[]>(settings.sponsorQueue || []);
  
  // Input States
  const [inputText, setInputText] = useState('');
  const [inputMedia, setInputMedia] = useState<{ url: string, type: 'image' | 'video' } | null>(null);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Library States
  const [showLibrary, setShowLibrary] = useState(false);
  const [newSponsorName, setNewSponsorName] = useState('');

  // Only reset on Open to prevent overwriting WIP queue when savedSponsors prop updates
  useEffect(() => {
    if (isOpen) {
      setLocalSettings(settings);
      setQueue(settings.sponsorQueue || []);
    }
  }, [isOpen]); 

  if (!isOpen) return null;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    // Increased limit to 20MB
    if (file.size > 20 * 1024 * 1024) {
      setErrorMsg("File too large (Max 20MB)");
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setInputMedia({
        url: ev.target?.result as string,
        type: file.type.startsWith('video/') ? 'video' : 'image'
      });
      setIsProcessing(false);
    };
    reader.onerror = () => {
      setErrorMsg("Failed to load file");
      setIsProcessing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleAddEntry = () => {
    if (!inputText.trim() && !inputMedia) return;

    const newItem: SponsorContent = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2),
      text: inputText.trim() || undefined,
      mediaUrl: inputMedia?.url,
      mediaType: inputMedia?.type
    };

    setQueue(prev => [...prev, newItem]);
    
    // Reset inputs
    setInputText('');
    setInputMedia(null);
  };

  const handleRemoveEntry = (id: string) => {
    setQueue(prev => prev.filter(i => i.id !== id));
  };

  const handleSavePreset = () => {
      if (!newSponsorName.trim()) return;
      // We pass the current queue state
      const tempSettings = { ...localSettings, sponsorQueue: queue };
      onSaveSponsor(newSponsorName, tempSettings);
      setNewSponsorName('');
  };

  const loadPreset = (preset: SponsorPreset) => {
      // Direct load, no confirmation annoyance for better UX
      if (preset.queue && preset.queue.length > 0) {
          setQueue(preset.queue);
          setLocalSettings(prev => ({
              ...prev,
              ...preset.settings,
              showAds: true
          }));
      }
  };

  const handleSave = () => {
    onSave({
        ...localSettings,
        sponsorQueue: queue
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-lg overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-900 z-10">
          <h3 className="text-lg font-ui font-bold text-white flex items-center space-x-2 uppercase">
            <Megaphone size={18} className="text-cyan-400" />
            <span>Sponsor Settings</span>
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={24} /></button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          
          {/* Main Toggle */}
          <div className="flex items-center justify-between bg-black/40 p-3 rounded-lg border border-gray-800">
             <div className="flex flex-col">
              <span className="text-sm font-bold text-white uppercase tracking-wider">Show Sponsor Bar</span>
              <span className="text-[10px] text-gray-500 uppercase">Enable/Disable visibility</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={localSettings.showAds || false} 
                onChange={(e) => setLocalSettings(prev => ({ ...prev, showAds: e.target.checked }))} 
                className="sr-only peer" 
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
            </label>
          </div>

          {/* ADD NEW ENTRY SECTION */}
          <div className="space-y-3 bg-gray-800/30 p-4 rounded-xl border border-gray-700/50">
             <h4 className="text-[10px] text-cyan-400 uppercase font-bold tracking-widest border-b border-gray-700 pb-2 mb-2">Add New Entry</h4>
             
             {/* Text Input */}
             <div className="space-y-1">
                <label className="text-[10px] text-gray-400 uppercase font-bold">Text (Optional)</label>
                <input 
                  type="text" 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="E.g. Sponsored by Coke"
                  className="w-full bg-black/50 border border-gray-700 rounded p-2 text-white text-sm focus:border-cyan-500 outline-none"
                />
             </div>

             {/* Media Input */}
             <div className="space-y-1">
                <label className="text-[10px] text-gray-400 uppercase font-bold">Media (Optional)</label>
                <div className="flex items-center space-x-3">
                   {inputMedia ? (
                      <div className="relative w-20 h-20 bg-black border border-gray-600 rounded flex-shrink-0 flex items-center justify-center">
                         {inputMedia.type === 'video' ? (
                            <video src={inputMedia.url} className="w-full h-full object-contain" muted />
                         ) : (
                            <img src={inputMedia.url} className="w-full h-full object-contain" alt="preview" />
                         )}
                         <button onClick={() => setInputMedia(null)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"><X size={12} /></button>
                      </div>
                   ) : (
                      <label className="flex-1 cursor-pointer bg-black/50 border border-dashed border-gray-600 rounded h-20 flex flex-col items-center justify-center hover:bg-gray-800 transition-colors group">
                         <Upload size={20} className="text-gray-400 group-hover:text-cyan-400 transition-colors" />
                         <span className="text-[9px] text-gray-500 uppercase mt-1 font-bold group-hover:text-gray-300">{isProcessing ? 'Loading...' : 'Select Image/Video'}</span>
                         <input type="file" accept="image/*,video/mp4" className="hidden" onChange={handleFileSelect} disabled={isProcessing} />
                      </label>
                   )}
                </div>
                {errorMsg && <p className="text-[10px] text-red-500 font-bold mt-1">{errorMsg}</p>}
             </div>

             <button 
               onClick={handleAddEntry}
               disabled={(!inputText && !inputMedia) || isProcessing}
               className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 disabled:text-gray-500 text-white py-2.5 rounded font-bold uppercase text-xs tracking-widest flex items-center justify-center space-x-2 mt-2 transition-all active:scale-95"
             >
               <Plus size={16} /> <span>Add to Queue</span>
             </button>
          </div>

          {/* CURRENT QUEUE */}
          <div className="space-y-2">
             <div className="flex justify-between items-center">
                <label className="text-xs text-gray-400 uppercase font-bold">Current Queue</label>
                <span className="text-[10px] text-cyan-400 font-mono">{queue.length} Items</span>
             </div>
             
             <div className="max-h-64 overflow-y-auto space-y-3 pr-2 custom-scrollbar bg-black/20 p-3 rounded-lg border border-gray-800">
                {queue.length === 0 && (
                   <div className="flex flex-col items-center justify-center py-6 text-gray-600">
                      <Film size={24} className="mb-2 opacity-50" />
                      <p className="text-[10px] uppercase italic font-bold">Queue is empty</p>
                   </div>
                )}
                {queue.map((item, idx) => (
                   <div key={item.id} className="flex items-center space-x-3 bg-gray-800/50 p-2 rounded border border-gray-700 hover:border-gray-600 transition-colors">
                      <span className="text-[10px] text-gray-500 font-mono w-4">{idx + 1}.</span>
                      
                      {/* Thumbnail */}
                      <div className="w-12 h-12 bg-black border border-gray-600 rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                         {item.mediaUrl ? (
                            item.mediaType === 'video' ? <video src={item.mediaUrl} className="w-full h-full object-contain" muted /> : <img src={item.mediaUrl} className="w-full h-full object-contain" alt="thumbnail" />
                         ) : (
                            <FileText size={20} className="text-gray-600" />
                         )}
                      </div>

                      {/* Content Preview */}
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                         {item.text ? (
                            <p className="text-xs text-white truncate font-medium">{item.text}</p>
                         ) : (
                            <p className="text-[10px] text-gray-500 italic uppercase">Media Only</p>
                         )}
                         {item.mediaUrl && (
                             <div className="flex items-center mt-1">
                                <span className="text-[9px] bg-cyan-900/50 text-cyan-400 px-1.5 rounded uppercase font-bold tracking-wider">{item.mediaType}</span>
                             </div>
                         )}
                      </div>

                      <button onClick={() => handleRemoveEntry(item.id)} className="text-gray-500 hover:text-red-500 p-2 hover:bg-red-500/10 rounded transition-colors">
                         <Trash2 size={16} />
                      </button>
                   </div>
                ))}
             </div>
          </div>

          {/* GLOBAL STYLING */}
          <div className="border-t border-gray-800 pt-4 space-y-4">
             <h4 className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Global Styles</h4>
             
             <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="text-[10px] text-gray-400 uppercase font-bold mb-1 block">Font Family</label>
                    <select 
                      value={localSettings.adFontFamily || 'font-led'}
                      onChange={(e) => setLocalSettings(prev => ({...prev, adFontFamily: e.target.value}))}
                      className="w-full bg-black border border-gray-700 rounded p-1.5 text-white text-[10px] font-bold uppercase outline-none focus:border-cyan-500"
                    >
                      <option value="font-led">Digital LED</option>
                      <option value="font-ui">Sci-Fi UI</option>
                      <option value="font-team">Bold Impact</option>
                      <option value="sans-serif">Standard Sans</option>
                    </select>
                 </div>
                 <div>
                    <label className="text-[10px] text-gray-400 uppercase font-bold mb-1 block">Text Color</label>
                    <div className="flex items-center space-x-2 bg-black border border-gray-700 rounded p-1 h-[28px]">
                        <input 
                          type="color" 
                          value={localSettings.adTextColor || '#fbbf24'} 
                          onChange={(e) => setLocalSettings(prev => ({ ...prev, adTextColor: e.target.value }))}
                          className="h-full w-full bg-transparent border-none cursor-pointer"
                        />
                    </div>
                 </div>
             </div>

             <div className="space-y-1">
                 <div className="flex justify-between">
                    <label className="text-[10px] text-gray-400 uppercase font-bold">Font Size</label>
                    <span className="text-[10px] text-cyan-400 font-mono">{localSettings.adFontSize || 30}px</span>
                 </div>
                 <input 
                   type="range" min="12" max="100" 
                   value={localSettings.adFontSize || 30}
                   onChange={(e) => setLocalSettings(prev => ({...prev, adFontSize: parseInt(e.target.value)}))}
                   className="w-full accent-cyan-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                 />
             </div>
             
             <div className="space-y-1">
                 <div className="flex justify-between">
                    <label className="text-[10px] text-gray-400 uppercase font-bold">Scroll Speed</label>
                    <span className="text-[10px] text-cyan-400 font-mono">{localSettings.adScrollSpeed || 20}</span>
                 </div>
                 <input 
                   type="range" min="1" max="60" 
                   value={localSettings.adScrollSpeed || 20} 
                   onChange={(e) => setLocalSettings(prev => ({...prev, adScrollSpeed: parseInt(e.target.value)}))}
                   className="w-full accent-cyan-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                 />
             </div>

              <div className="space-y-1">
                 <div className="flex justify-between">
                    <label className="text-[10px] text-gray-400 uppercase font-bold">Bar Position Y</label>
                    <span className="text-[10px] text-cyan-400 font-mono">{localSettings.adPositionY || 0}px</span>
                 </div>
                 <input 
                   type="range" min="0" max="500" 
                   value={localSettings.adPositionY || 0} 
                   onChange={(e) => setLocalSettings(prev => ({...prev, adPositionY: parseInt(e.target.value)}))}
                   className="w-full accent-cyan-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                 />
             </div>
             
             <div className="space-y-1">
                 <div className="flex justify-between">
                    <label className="text-[10px] text-gray-400 uppercase font-bold">Bar Height</label>
                    <span className="text-[10px] text-cyan-400 font-mono">{localSettings.adHeight || 56}px</span>
                 </div>
                 <input 
                   type="range" min="30" max="300" 
                   value={localSettings.adHeight || 56} 
                   onChange={(e) => setLocalSettings(prev => ({...prev, adHeight: parseInt(e.target.value)}))}
                   className="w-full accent-cyan-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                 />
             </div>
          </div>
        </div>

        {/* Sponsor Library Section */}
        <div className="border-t border-gray-800 bg-black/20 p-4">
             <div className="flex items-center justify-between mb-3 cursor-pointer" onClick={() => setShowLibrary(!showLibrary)}>
                 <div className="flex items-center space-x-2 text-gray-300 hover:text-white transition-colors">
                     <BookOpen size={18} className="text-cyan-400" />
                     <span className="text-xs font-bold uppercase tracking-wider">Saved Sponsor Presets</span>
                 </div>
                 <div className="flex items-center space-x-2">
                    <span className="text-[10px] text-gray-500 font-bold uppercase">{showLibrary ? 'Hide' : 'Show'}</span>
                    <span className="text-[10px] bg-cyan-900/50 text-cyan-400 px-2 py-0.5 rounded-full font-mono">{savedSponsors.length}</span>
                 </div>
             </div>

             {showLibrary && (
                 <div className="space-y-4 animate-in slide-in-from-bottom-2 fade-in">
                     {/* Save Current */}
                     <div className="flex space-x-2 bg-gray-800/40 p-2 rounded-lg border border-gray-700">
                         <input 
                            type="text" 
                            placeholder="Preset Name (e.g. Finals Sponsors)" 
                            value={newSponsorName}
                            onChange={(e) => setNewSponsorName(e.target.value)}
                            className="flex-1 bg-black border border-gray-600 rounded px-2 py-1.5 text-xs text-white focus:border-cyan-500 outline-none"
                         />
                         <button 
                            onClick={handleSavePreset}
                            disabled={!newSponsorName.trim()}
                            className="bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-50 disabled:bg-gray-700 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
                         >
                            Save Setup
                         </button>
                     </div>

                     {/* List */}
                     <div className="max-h-32 overflow-y-auto space-y-2 custom-scrollbar pr-1">
                         {savedSponsors.length === 0 ? (
                             <div className="text-center text-[10px] text-gray-600 uppercase py-4 border border-dashed border-gray-800 rounded">
                                 No Saved Presets
                             </div>
                         ) : (
                             savedSponsors.map(sponsor => (
                                 <div key={sponsor.id} className="flex items-center justify-between bg-gray-800/40 rounded p-2 hover:bg-gray-800/80 transition-colors border border-transparent hover:border-gray-700">
                                     <button onClick={() => loadPreset(sponsor)} className="flex-1 text-left flex items-center space-x-2 group">
                                         <Play size={12} className="text-gray-500 group-hover:text-cyan-400" />
                                         <span className="text-xs font-bold text-gray-300 group-hover:text-white truncate">{sponsor.name}</span>
                                     </button>
                                     <button onClick={() => onDeleteSponsor(sponsor.id)} className="text-gray-500 hover:text-red-500 ml-2 p-1">
                                         <Trash2 size={12} />
                                     </button>
                                 </div>
                             ))
                         )}
                     </div>
                 </div>
             )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-800 bg-black/40 flex space-x-3">
           <button 
             onClick={handleSave} 
             disabled={isProcessing}
             className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 text-white py-3 rounded-lg font-bold uppercase tracking-widest text-sm flex items-center justify-center space-x-2 shadow-lg active:scale-95 transition-transform"
           >
             <Save size={16} /> <span>Save & Close</span>
           </button>
        </div>
      </div>
    </div>
  );
};
