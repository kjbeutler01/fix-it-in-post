
import React, { useState } from 'react';
import { LightingElement } from '../types';
import { Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';

interface LightingDiagramProps {
  elements: LightingElement[];
  forceExpand?: boolean;
}

export const LightingDiagram: React.FC<LightingDiagramProps> = ({ elements, forceExpand = false }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const effectiveExpanded = isExpanded || forceExpand;

  // Helper to calculate rotation so the element "faces" the subject at (50, 50)
  const getRotation = (el: LightingElement) => {
    if (el.type === 'subject' || el.type === 'camera') return 0;
    
    const dx = 50 - el.x;
    const dy = 50 - el.y;
    // atan2 returns angle in radians from positive X axis
    const angleRad = Math.atan2(dy, dx);
    const angleDeg = angleRad * (180 / Math.PI);
    
    // For our components:
    // Light (Triangle): flat part (bottom) now has the bulb, so it needs to face subject (-90)
    // Softbox: bulb is at BOTTOM (-90 deg)
    // Bounces: horizontal bar (front is top/bottom) (0 deg)
    
    if (el.type === 'light' || el.type === 'softbox') {
      return angleDeg - 90;
    }

    if (el.type === 'bounce_white' || el.type === 'bounce_black') {
      return angleDeg;
    }

    return 0;
  };

  return (
    <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col overflow-hidden transition-all duration-300">
      {/* Header / Toggle Button */}
      <button 
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex justify-between items-center p-6 bg-white hover:bg-black hover:text-white transition-colors group no-print"
      >
        <div className="flex items-center gap-4">
          <span className="text-[10px] mono bg-black text-white px-2 py-1 group-hover:bg-white group-hover:text-black transition-colors">MAP 01</span>
          <h3 className="text-xl font-bold uppercase tracking-tighter">Estimated Top-Down Lighting Map</h3>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] mono uppercase font-bold opacity-60">
            {effectiveExpanded ? 'Collapse' : 'Expand Blueprint'}
          </span>
          {effectiveExpanded ? <ChevronUp className="w-6 h-6" /> : <ChevronDown className="w-6 h-6" />}
        </div>
      </button>

      {/* Static Header for Print/Export (Always visible if expanded or forced) */}
      <div className={`hidden ${effectiveExpanded ? 'print:flex' : ''} justify-between items-center p-6 border-b-4 border-black`}>
        <div className="flex items-center gap-4">
          <span className="text-[10px] mono bg-black text-white px-2 py-1">MAP 01</span>
          <h3 className="text-xl font-bold uppercase tracking-tighter">Estimated Top-Down Lighting Map</h3>
        </div>
      </div>

      {/* Expandable Content */}
      <div className={`transition-all duration-500 ease-in-out ${effectiveExpanded ? 'max-h-[1000px] opacity-100 p-8 pt-0' : 'max-h-0 opacity-0 overflow-hidden'}`}>
        <div className="flex flex-col items-center border-t-2 border-black border-dashed pt-8">
          <div className="relative w-full aspect-square max-w-[400px] border-2 border-black border-dashed bg-[#f9f9f9] overflow-hidden shadow-inner">
            {/* Grid Lines */}
            <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 pointer-events-none opacity-10">
              {[...Array(16)].map((_, i) => (
                <div key={i} className="border border-black"></div>
              ))}
            </div>

            {/* Elements */}
            {elements.map((el, i) => {
              const isSubject = el.type === 'subject';
              const isCamera = el.type === 'camera';
              const isLight = el.type === 'light';
              const isSoftbox = el.type === 'softbox';
              const isBounceWhite = el.type === 'bounce_white';
              const isBounceBlack = el.type === 'bounce_black';

              const rotation = getRotation(el);

              const displayLabel = (isSoftbox && !el.label.toUpperCase().includes('SOFTBOX')) 
                ? `SOFTBOX | ${el.label}` 
                : el.label;

              return (
                <div 
                  key={i} 
                  className="absolute flex flex-col items-center justify-center -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${el.x}%`, top: `${el.y}%` }}
                >
                  <div style={{ transform: `rotate(${rotation}deg)` }} className="transition-transform duration-700">
                    {isSubject && (
                      <div className="w-12 h-12 rounded-full border-4 border-black flex items-center justify-center bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                        <div className="w-4 h-4 rounded-full bg-black"></div>
                      </div>
                    )}
                    
                    {isCamera && (
                      <div className="w-10 h-8 border-4 border-black bg-white flex items-center justify-center relative">
                        <div className="absolute -top-3 w-4 h-2 bg-black"></div>
                        <div className="w-2 h-2 rounded-full bg-black"></div>
                      </div>
                    )}

                    {isLight && (
                      <div className="flex flex-col items-center">
                        <div className="w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-b-[20px] border-b-black"></div>
                        <div className="bg-white border-2 border-black rounded-full p-0.5 -mt-2 z-10">
                          <Lightbulb className="w-3 h-3 text-black fill-current" />
                        </div>
                      </div>
                    )}

                    {isSoftbox && (
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-10 border-4 border-black bg-white relative shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                            <div className="absolute bottom-[-10px] left-1/2 -translate-x-1/2 bg-white border-2 border-black rounded-full p-0.5">
                              <Lightbulb className="w-3 h-3 text-black fill-current" />
                            </div>
                        </div>
                      </div>
                    )}

                    {isBounceWhite && (
                      <div className="w-14 h-4 border-2 border-black bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"></div>
                    )}

                    {isBounceBlack && (
                      <div className="w-14 h-4 bg-black shadow-[2px_2px_0px_0px_rgba(255,255,255,0.5)]"></div>
                    )}
                  </div>

                  <span className="mt-2 text-[9px] font-bold uppercase mono bg-white px-1 border border-black whitespace-nowrap z-20">
                    {displayLabel}
                  </span>
                </div>
              );
            })}

            {/* Center Cross */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none opacity-20">
              <div className="absolute top-1/2 left-0 w-full h-0.5 bg-black"></div>
              <div className="absolute left-1/2 top-0 h-full w-0.5 bg-black"></div>
            </div>
          </div>

          <div className="mt-8 w-full text-[10px] mono text-gray-500 uppercase grid grid-cols-2 md:grid-cols-3 gap-4 border-t border-black/10 pt-6">
            <span className="flex items-center gap-2">● Subject</span>
            <span className="flex items-center gap-2">■ Camera</span>
            <span className="flex items-center gap-2">▲ Hard Light</span>
            <span className="flex items-center gap-2">▭ Softbox</span>
            <span className="flex items-center gap-2">□ White Bounce</span>
            <span className="flex items-center gap-2">⬛ Negative Fill</span>
          </div>
        </div>
      </div>
    </div>
  );
};
