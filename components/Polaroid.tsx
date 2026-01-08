
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, Upload } from 'lucide-react';
import { ColorMarkup } from '../types';

interface PolaroidProps {
  imageSrc: string | null;
  onImageSelect: (file: File) => void;
  onMarkupsChange?: (markups: ColorMarkup[]) => void;
  status: string;
}

export const Polaroid: React.FC<PolaroidProps> = ({ imageSrc, onImageSelect, onMarkupsChange, status }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [markups, setMarkups] = useState<ColorMarkup[]>([]);
  const [samplePoint, setSamplePoint] = useState<{ x: number, y: number, rgb: string } | null>(null);

  // Analyze the image for automated markers
  useEffect(() => {
    if (!imageSrc) {
      setMarkups([]);
      setSamplePoint(null);
      if (onMarkupsChange) onMarkupsChange([]);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const w = 100;
      const h = Math.round((img.height / img.width) * w);
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      
      // Store canvas for the manual sampler
      canvasRef.current = canvas;

      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      let darkest = { val: 765, x: 0, y: 0, rgb: '' };
      let brightest = { val: -1, x: 0, y: 0, rgb: '' };
      let midtone = { diff: 765, x: 0, y: 0, rgb: '' };

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const sum = r + g + b;

          if (sum < darkest.val) {
            darkest = { val: sum, x, y, rgb: `${r},${g},${b}` };
          }
          if (sum > brightest.val) {
            brightest = { val: sum, x, y, rgb: `${r},${g},${b}` };
          }
          const mDiff = Math.abs(sum - 384);
          if (mDiff < midtone.diff) {
            midtone = { diff: mDiff, x, y, rgb: `${r},${g},${b}` };
          }
        }
      }

      const constrain = (val: number) => Math.min(Math.max(val, 2), 98);

      const newMarkups: ColorMarkup[] = [
        { type: 'SHADOW', x: constrain((darkest.x / w) * 100), y: constrain((darkest.y / h) * 100), rgb: darkest.rgb },
        { type: 'MID', x: constrain((midtone.x / w) * 100), y: constrain((midtone.y / h) * 100), rgb: midtone.rgb },
        { type: 'HIGHLIGHT', x: constrain((brightest.x / w) * 100), y: constrain((brightest.y / h) * 100), rgb: brightest.rgb },
      ];

      setMarkups(newMarkups);
      
      // Default sample point to center
      updateSamplePoint(50, 50);

      if (onMarkupsChange) onMarkupsChange(newMarkups);
    };
  }, [imageSrc, onMarkupsChange]);

  const updateSamplePoint = useCallback((pctX: number, pctY: number) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const x = Math.floor((pctX / 100) * canvas.width);
    const y = Math.floor((pctY / 100) * canvas.height);
    
    // Safety clamp
    const safeX = Math.min(Math.max(x, 0), canvas.width - 1);
    const safeY = Math.min(Math.max(y, 0), canvas.height - 1);

    const pixel = ctx.getImageData(safeX, safeY, 1, 1).data;
    setSamplePoint({
      x: pctX,
      y: pctY,
      rgb: `${pixel[0]},${pixel[1]},${pixel[2]}`
    });
  }, []);

  const handlePointerAction = (e: React.PointerEvent | PointerEvent) => {
    if (!containerRef.current || !imageSrc) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    const constrainedX = Math.min(Math.max(x, 0), 100);
    const constrainedY = Math.min(Math.max(y, 0), 100);
    
    updateSamplePoint(constrainedX, constrainedY);
  };

  const [isDragging, setIsDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!imageSrc) return;
    setIsDragging(true);
    handlePointerAction(e);
    // @ts-ignore
    e.target.releasePointerCapture(e.pointerId);
  };

  useEffect(() => {
    const handleGlobalPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        handlePointerAction(e);
      }
    };
    const handleGlobalPointerUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handleGlobalPointerMove);
    window.addEventListener('pointerup', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
    };
  }, [isDragging]);

  const handleUploadClick = (e: React.MouseEvent) => {
    // Only trigger upload if not clicking on the active image area to sample
    if (!imageSrc) {
      fileInputRef.current?.click();
    }
  };

  const triggerManualUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
  };

  const renderMarker = (m: { x: number, y: number, rgb: string, type: string }, index: number | string, isSample = false) => {
    const isFarRight = m.x > 70;
    const isFarLeft = m.x < 30;
    const isBottom = m.y > 80;
    
    let labelStyle: React.CSSProperties = {
       position: 'absolute',
       whiteSpace: 'nowrap',
       transform: 'none'
    };

    if (isFarRight) {
      labelStyle.right = '0';
      labelStyle.left = 'auto';
    } else if (isFarLeft) {
      labelStyle.left = '0';
      labelStyle.right = 'auto';
    } else {
      labelStyle.left = '50%';
      labelStyle.transform = 'translateX(-50%)';
    }

    if (isBottom) {
      labelStyle.bottom = '100%';
      labelStyle.marginBottom = '12px';
    } else {
      labelStyle.top = '100%';
      labelStyle.marginTop = '12px';
    }

    return (
      <div 
        key={index} 
        className={`absolute pointer-events-none z-10 transition-transform ${isDragging && isSample ? 'scale-110' : ''}`}
        style={{ left: `${m.x}%`, top: `${m.y}%` }}
      >
        <div className="w-8 h-8 absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
          <div className={`w-3 h-3 border-2 ${isSample ? 'border-yellow-400' : 'border-white'} shadow-[0_0_0_1px_black] z-20`}></div>
          <div className={`absolute w-full h-0.5 ${isSample ? 'bg-yellow-400' : 'bg-white'} border-y border-black z-10`}></div>
          <div className={`absolute h-full w-0.5 ${isSample ? 'bg-yellow-400' : 'bg-white'} border-x border-black z-10`}></div>
        </div>
        
        <div 
          className={`${isSample ? 'bg-yellow-500/80 text-black' : 'bg-black/50 text-white'} px-2 py-1 text-[10px] font-bold mono border border-white/30 shadow-md backdrop-blur-[2px]`}
          style={labelStyle}
        >
          {m.type}: {m.rgb}
        </div>
      </div>
    );
  };

  return (
    <div 
      className="relative group cursor-pointer"
      onClick={handleUploadClick}
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept="image/*"
      />

      <div className="bg-white p-6 pb-20 w-[380px] h-[480px] polaroid-shadow border-4 border-black transition-transform duration-300 hover:rotate-1">
        <div 
          ref={containerRef} 
          onPointerDown={handlePointerDown}
          className={`w-full h-full bg-[#f0f0f0] border-4 border-black overflow-hidden flex items-center justify-center relative touch-none ${imageSrc ? 'cursor-crosshair' : ''}`}
        >
          {imageSrc ? (
            <>
              <img 
                src={imageSrc} 
                alt="Reference" 
                className={`w-full h-full object-cover select-none ${status === 'ANALYZING' ? 'animate-pulse opacity-50' : ''}`}
                draggable={false}
              />
              
              {markups.map((m, i) => renderMarker(m, i))}
              {samplePoint && renderMarker({ ...samplePoint, type: 'SAMPLE' }, 'manual-sample', true)}
            </>
          ) : (
            <div className="text-center p-8 space-y-4">
              <Upload className="w-12 h-12 mx-auto text-black" />
              <p className="font-bold uppercase tracking-widest text-sm">Drop Reference Photo Here</p>
              <p className="text-xs uppercase opacity-50">OR CLICK TO UPLOAD</p>
            </div>
          )}
          
          {status === 'ANALYZING' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-20 pointer-events-none z-50">
              <div className="bg-white border-2 border-black p-2 font-bold uppercase text-xs animate-bounce">
                Analyzing Grain & Light...
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-between items-end">
          <div className="mono font-bold text-lg uppercase tracking-tighter">
            FIX IT IN POST
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); triggerManualUpload(); }}
            className="hover:scale-110 transition-transform"
          >
            <Camera className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};
