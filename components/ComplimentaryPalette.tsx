
import React from 'react';
import { ColorMarkup } from '../types';

interface ComplimentaryPaletteProps {
  markups: ColorMarkup[];
  visible: boolean;
}

export const ComplimentaryPalette: React.FC<ComplimentaryPaletteProps> = ({ markups, visible }) => {
  if (!visible || markups.length === 0) return null;

  // Simple math to get the complement (255 - value)
  const getComplement = (rgbStr: string) => {
    const parts = rgbStr.split(',').map(Number);
    if (parts.length !== 3) return '255,255,255';
    const comp = parts.map(v => 255 - v);
    return comp.join(',');
  };

  const complements = markups.map(m => ({
    type: `COMP | ${m.type}`,
    rgb: getComplement(m.rgb)
  }));

  return (
    <div className="bg-white border-4 border-black p-4 w-[380px] polaroid-shadow transition-all duration-500 animate-in fade-in slide-in-from-top-6">
      <div className="flex items-center justify-between mb-4 border-b-2 border-black pb-2">
        <h4 className="font-bold uppercase tracking-tighter text-sm">Complimentary Accents</h4>
        <span className="mono text-[10px] opacity-40 uppercase">Inverse Logic</span>
      </div>
      
      <div className="grid grid-cols-3 gap-4">
        {complements.map((c, i) => (
          <div key={i} className="space-y-2">
            <div 
              className="aspect-square border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-transform hover:rotate-2"
              style={{ backgroundColor: `rgb(${c.rgb})` }}
            />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-0.5">{c.type}</span>
              <span className="mono text-[11px] font-bold leading-tight">{c.rgb}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-2 border-t border-black border-dashed">
        <p className="text-[9px] mono uppercase opacity-40 leading-tight">
          Suggested grading accents based on chromatic inversion of sampled reference pixels.
        </p>
      </div>
    </div>
  );
};
