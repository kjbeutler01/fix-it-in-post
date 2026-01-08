
import React from 'react';
import { ColorMarkup } from '../types';

interface ColorPaletteProps {
  markups: ColorMarkup[];
  visible: boolean;
}

export const ColorPalette: React.FC<ColorPaletteProps> = ({ markups, visible }) => {
  if (!visible || markups.length === 0) return null;

  return (
    <div className="bg-white border-4 border-black p-4 w-[380px] polaroid-shadow transition-all duration-500 animate-in fade-in slide-in-from-top-4">
      <div className="flex items-center justify-between mb-4 border-b-2 border-black pb-2">
        <h4 className="font-bold uppercase tracking-tighter text-sm">Tonal Analysis</h4>
        <span className="mono text-[10px] opacity-40 uppercase">Sampled RGB</span>
      </div>
      
      <div className="grid grid-cols-3 gap-4">
        {markups.map((m, i) => (
          <div key={i} className="space-y-2">
            <div 
              className="aspect-square border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-transform hover:scale-105"
              style={{ backgroundColor: `rgb(${m.rgb})` }}
            />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-0.5">{m.type}</span>
              <span className="mono text-[11px] font-bold leading-tight">{m.rgb}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
