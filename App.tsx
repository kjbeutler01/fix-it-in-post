
import React, { useState, useCallback, useRef } from 'react';
import { Aperture, Layers, Palette, Share2, RefreshCcw, AlertCircle, Copy, Check, Loader2, Download, Clock } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Polaroid } from './components/Polaroid';
import { StepCard } from './components/StepCard';
import { LightingDiagram } from './components/LightingDiagram';
import { ColorPalette } from './components/ColorPalette';
import { ComplimentaryPalette } from './components/ComplimentaryPalette';
import { Button } from './components/Button';
import { AppStatus, ImageAnalysis, FollowUpInteraction, ColorMarkup } from './types';
import { analyzeImage, refineStep } from './services/geminiService';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
  const [markups, setMarkups] = useState<ColorMarkup[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const exportRef = useRef<HTMLDivElement>(null);

  // Follow-up state for Social Media specifically
  const [socialQuestion, setSocialQuestion] = useState('');
  const [socialHistory, setSocialHistory] = useState<FollowUpInteraction[]>([]);
  const [socialLoading, setSocialLoading] = useState(false);

  const handleImageSelect = useCallback(async (file: File) => {
    setStatus(AppStatus.UPLOADING);
    setError(null);
    setCopied(false);
    setSocialHistory([]);
    setSocialQuestion('');

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      const dataOnly = base64.split(',')[1];
      setImageSrc(base64);
      
      try {
        setStatus(AppStatus.ANALYZING);
        const result = await analyzeImage(dataOnly);
        setAnalysis(result);
        setStatus(AppStatus.READY);
      } catch (err) {
        console.error(err);
        setError("Failed to analyze image. Ensure your API key is valid.");
        setStatus(AppStatus.ERROR);
      }
    };
    reader.onerror = () => {
      setError("Failed to read image file.");
      setStatus(AppStatus.ERROR);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleReset = () => {
    setImageSrc(null);
    setAnalysis(null);
    setMarkups([]);
    setStatus(AppStatus.IDLE);
    setError(null);
    setCopied(false);
    setSocialHistory([]);
  };

  const handleCopy = async () => {
    if (!analysis) return;
    
    const hashtags = analysis.socialMedia.hashtags.map(tag => `#${tag}`).join(' ');
    const fullText = `${analysis.socialMedia.caption}\n\n${hashtags}`;
    
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const exportToPDF = async () => {
    if (!exportRef.current || isExporting) return;
    
    // 1. Enter export state to trigger UI changes (hide banner, expand map, hide ask questions)
    setIsExporting(true);
    
    // Give React a frame to re-render with the updated visibility states
    setTimeout(async () => {
      try {
        window.scrollTo(0, 0);
        
        const element = exportRef.current;
        if (!element) return;

        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#808080',
          logging: false,
          // Ignore items with .no-print specifically during the canvas capture
          ignoreElements: (el) => el.classList.contains('no-print'),
        });

        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'px',
          format: [canvas.width / 2, canvas.height / 2]
        });

        pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width / 2, canvas.height / 2);
        pdf.save(`Fix-It-In-Post-Workflow-${Date.now()}.pdf`);
      } catch (err) {
        console.error('Export failed:', err);
        alert('PDF Export failed. Try using Browser Print (Cmd+P) as fallback.');
      } finally {
        setIsExporting(false);
      }
    }, 100); // Small delay for layout to settle
  };

  const handleSocialAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!analysis || !socialQuestion.trim() || socialLoading) return;

    setSocialLoading(true);
    try {
      const context = "Social Media Strategy";
      const originalData = `Caption: ${analysis.socialMedia.caption}. Hashtags: ${analysis.socialMedia.hashtags.join(', ')}. Crop: ${analysis.socialMedia.cropAdvice}.`;
      const answer = await refineStep(context, socialQuestion, originalData);
      setSocialHistory(prev => [...prev, { question: socialQuestion, answer }]);
      setSocialQuestion('');
    } catch (err) {
      console.error(err);
    } finally {
      setSocialLoading(false);
    }
  };

  return (
    <div ref={exportRef} className="min-h-screen flex flex-col items-center py-12 px-4 space-y-12 transition-colors duration-500">
      {/* Header - Hidden during export */}
      {!isExporting && (
        <header className="text-center space-y-2 no-print">
          <h1 className="text-6xl md:text-8xl font-black uppercase tracking-tighter text-black bg-white px-4 border-4 border-black inline-block shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            FIX IT IN POST
          </h1>
          <p className="mono font-bold text-black uppercase tracking-widest text-sm pt-4">
            Professional Workflow Deconstruction Engine
          </p>
        </header>
      )}

      {/* Main UI Area */}
      <main className="w-full max-w-6xl flex flex-col items-center lg:items-start lg:flex-row gap-16">
        
        {/* Left: Polaroid Sticky Column */}
        <div className={`lg:sticky lg:top-12 flex flex-col items-center space-y-8 ${isExporting ? 'w-[380px]' : ''}`}>
          <Polaroid 
            imageSrc={imageSrc} 
            onImageSelect={handleImageSelect} 
            onMarkupsChange={setMarkups}
            status={status} 
          />

          <ColorPalette markups={markups} visible={!!imageSrc} />
          <ComplimentaryPalette markups={markups} visible={!!imageSrc} />
          
          {!isExporting && status === AppStatus.READY && (
            <div className="w-full space-y-4 no-print">
              <Button onClick={handleReset} variant="secondary" className="w-full flex items-center justify-center gap-2">
                <RefreshCcw className="w-4 h-4" />
                New Reference
              </Button>
              <Button onClick={exportToPDF} className="w-full flex items-center justify-center gap-2">
                {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {isExporting ? "GENERATING..." : "EXPORT LOVELY PDF"}
              </Button>
            </div>
          )}

          {status === AppStatus.ERROR && (
            <div className="bg-black text-white p-4 border-4 border-white flex flex-col items-center text-center gap-4 max-w-[380px] no-print">
              <AlertCircle className="w-8 h-8 text-red-500" />
              <p className="font-bold uppercase text-xs">{error}</p>
              <Button onClick={handleReset} className="w-full">Retry</Button>
            </div>
          )}
        </div>

        {/* Right: Results Section */}
        <div className="flex-1 w-full space-y-12 pb-24">
          {!analysis && status === AppStatus.IDLE && (
            <div className="h-full flex items-center justify-center border-4 border-dashed border-black opacity-30 min-h-[400px]">
              <p className="font-bold uppercase text-2xl tracking-tighter">Workflow pending upload...</p>
            </div>
          )}

          {status === AppStatus.ANALYZING && (
            <div className="space-y-8 animate-pulse no-print">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-48 bg-white/20 border-4 border-black/10" />
              ))}
            </div>
          )}

          {analysis && status === AppStatus.READY && (
            <div className="space-y-12">
              <div className="space-y-12">
                <StepCard 
                  number={1} 
                  data={analysis.photography} 
                  icon={<Aperture className="w-8 h-8" />} 
                  hideAsk={isExporting}
                />
                <LightingDiagram 
                  elements={analysis.lightingSetup} 
                  forceExpand={isExporting} 
                />
              </div>

              <StepCard 
                number={2} 
                data={analysis.captureOne} 
                icon={<Layers className="w-8 h-8" />} 
                hideAsk={isExporting}
              />
              <StepCard 
                number={3} 
                data={analysis.photoshop} 
                icon={<Palette className="w-8 h-8" />} 
                hideAsk={isExporting}
              />
              
              {/* Social Media Final Step */}
              <div className="bg-black text-white border-4 border-white p-8 shadow-[8px_8px_0px_0px_rgba(255,255,255,0.5)]">
                <div className="flex items-center gap-4 mb-8">
                  <div className="bg-white text-black w-10 h-10 flex items-center justify-center font-bold text-xl">
                    4
                  </div>
                  <h3 className="text-2xl font-bold uppercase tracking-tighter">Social Ready</h3>
                  {!isExporting && (
                    <div className="ml-auto flex items-center gap-4 no-print">
                      <Button 
                        onClick={handleCopy} 
                        variant="secondary" 
                        className="px-4 py-2 flex items-center gap-2 text-xs"
                      >
                        {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                        {copied ? "COPIED" : "COPY POST"}
                      </Button>
                      <Share2 className="w-8 h-8" />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-bold uppercase text-xs text-white/50 mb-2">Crop Strategy</h4>
                      <p className="mono text-sm border-l-2 border-white pl-3">{analysis.socialMedia.cropAdvice}</p>
                    </div>
                    <div>
                      <h4 className="font-bold uppercase text-xs text-white/50 mb-2">The Blurb</h4>
                      <p className="mono text-sm bg-white/10 p-4 border border-white/20">{analysis.socialMedia.clientBlurb}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-bold uppercase text-xs text-white/50 mb-2">Caption</h4>
                      <p className="font-bold italic text-lg">{analysis.socialMedia.caption}</p>
                    </div>
                    <div>
                      <h4 className="font-bold uppercase text-xs text-white/50 mb-2">Tagging</h4>
                      <div className="flex flex-wrap gap-2">
                        {analysis.socialMedia.hashtags.map((tag, i) => (
                          <span key={i} className="bg-white text-black px-2 py-1 text-[10px] font-bold mono">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Posting Schedule Section */}
                <div className="mt-8 pt-8 border-t border-white/20">
                  <div className="flex items-center gap-3 mb-4">
                    <Clock className="w-5 h-5 text-white/50" />
                    <h4 className="text-sm font-bold uppercase tracking-widest text-white/50">Engagement Window</h4>
                  </div>
                  <div className="bg-white/5 p-4 border border-white/10">
                    <p className="mono text-sm italic">{analysis.socialMedia.bestTimeToPost}</p>
                  </div>
                </div>

                {/* Refinement History for Social */}
                {socialHistory.length > 0 && (
                  <div className="space-y-4 mb-8 border-t border-white/20 pt-8 mt-8">
                    {socialHistory.map((item, idx) => (
                      <div key={idx} className="bg-white text-black p-4 border-2 border-white">
                        <p className="text-[10px] uppercase font-bold text-gray-500 mb-1">Q: {item.question}</p>
                        <p className="text-xs mono">{item.answer}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Social Ask Questions */}
                {!isExporting && (
                  <div className="mt-8 pt-8 border-t-2 border-white border-dashed no-print">
                    <h4 className="text-xs font-bold uppercase tracking-widest mb-4">Ask Questions</h4>
                    <form onSubmit={handleSocialAsk} className="flex gap-2">
                      <input 
                        type="text"
                        value={socialQuestion}
                        onChange={(e) => setSocialQuestion(e.target.value)}
                        placeholder="Ask about crops, hashtags, or captions..."
                        className="flex-1 bg-black text-white border-2 border-white px-3 py-2 text-xs mono focus:outline-none focus:ring-2 focus:ring-white"
                      />
                      <Button 
                        type="submit" 
                        variant="secondary"
                        disabled={socialLoading || !socialQuestion.trim()}
                        className="px-4 py-2 flex items-center justify-center min-w-[100px]"
                      >
                        {socialLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className="text-[10px]">REFINE</span>}
                      </Button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Stark Footer */}
      <footer className="w-full border-t-8 border-black pt-8 pb-12 text-center">
        <p className="mono font-bold uppercase text-xs tracking-[0.5em] opacity-40">
          Precision Visual Engineering &copy; MMXXV
        </p>
      </footer>
    </div>
  );
};

export default App;
