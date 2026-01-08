
import React, { useState } from 'react';
import { CheckCircle2, Send, Loader2 } from 'lucide-react';
import { WorkflowStep, FollowUpInteraction } from '../types';
import { refineStep } from '../services/geminiService';
import { Button } from './Button';

interface StepCardProps {
  number: number;
  data: WorkflowStep;
  icon: React.ReactNode;
  hideAsk?: boolean;
}

export const StepCard: React.FC<StepCardProps> = ({ number, data, icon, hideAsk = false }) => {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState<FollowUpInteraction[]>([]);
  const [loading, setLoading] = useState(false);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || loading) return;

    setLoading(true);
    try {
      const answer = await refineStep(
        data.title, 
        question, 
        `${data.description} ${data.details.join(' ')}`
      );
      setHistory(prev => [...prev, { question, answer }]);
      setQuestion('');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border-4 border-black p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] transition-all flex flex-col">
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="bg-black text-white w-10 h-10 flex items-center justify-center font-bold text-xl">
            {number}
          </div>
          <h3 className="text-2xl font-bold uppercase tracking-tighter">{data.title}</h3>
        </div>
        {icon}
      </div>
      
      <p className="text-lg font-medium mb-6 border-l-4 border-black pl-4">
        {data.description}
      </p>

      <ul className="space-y-3 mb-8">
        {data.details.map((detail, idx) => (
          <li key={idx} className="flex items-start gap-3 text-sm mono">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{detail}</span>
          </li>
        ))}
      </ul>

      {/* Refinement History - We keep this in export as it provides value */}
      {history.length > 0 && (
        <div className="space-y-4 mb-8">
          {history.map((item, idx) => (
            <div key={idx} className="bg-black text-white p-4 border-2 border-black">
              <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Q: {item.question}</p>
              <p className="text-xs mono">{item.answer}</p>
            </div>
          ))}
        </div>
      )}

      {/* Ask Questions Section - Hidden during export */}
      {!hideAsk && (
        <div className="mt-auto pt-8 border-t-2 border-black border-dashed no-print">
          <h4 className="text-xs font-bold uppercase tracking-widest mb-4">Ask Questions</h4>
          <form onSubmit={handleAsk} className="flex gap-2">
            <input 
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Need more details on this step?..."
              className="flex-1 bg-white border-2 border-black px-3 py-2 text-xs mono focus:outline-none focus:ring-2 focus:ring-black"
            />
            <Button 
              type="submit" 
              disabled={loading || !question.trim()}
              className="px-4 py-2 flex items-center justify-center min-w-[100px]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className="text-[10px]">REFINE</span>}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
};
