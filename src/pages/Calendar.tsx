import React, { useState } from 'react';
import { Card, CardContent } from '../components/ui/card';
import { CalendarDays, Clock, Activity, Coffee, Moon, Heart, Sparkles, AlertTriangle } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';

export default function Calendar() {
  const days = Array.from({ length: 7 }).map((_, i) => addDays(new Date(), i));
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisData, setAnalysisData] = useState<any>(null);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setAnalysisData(null);
    try {
      const res = await fetch('/api/gemini/analyze-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schedule: [
            { day: 'Today', events: [{ time: '10:00 AM', name: 'Deep Work Block' }] }
          ]
        })
      });
      const data = await res.json();
      setAnalysisData(data);
    } catch (e) {
      console.error(e);
      setAnalysisData({ error: 'Failed to analyze schedule' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6 animate-fadeIn pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Calendar</h1>
          <p className="text-slate-400 mt-1">Schedule your focus blocks and events.</p>
        </div>
        <Button onClick={handleAnalyze} disabled={isAnalyzing} className="gap-2 bg-indigo-600 hover:bg-indigo-700">
          <Sparkles size={16} /> {isAnalyzing ? "Analyzing Schedule..." : "Analyze Schedule"}
        </Button>
      </div>

      {analysisData && !analysisData.error && (
        <Card className={cn(
          "bg-slate-900/50 border animate-fadeIn",
          analysisData["Burnout Detected"] ? "border-rose-500/30" : "border-indigo-500/30"
        )}>
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <Activity className={analysisData["Burnout Detected"] ? "text-rose-400" : "text-emerald-400"} />
              <h2 className="text-lg font-bold text-white">
                Schedule Analysis {analysisData["Burnout Detected"] && <span className="text-rose-400 ml-2 text-sm uppercase tracking-wider font-semibold flex items-center inline-flex gap-1"><AlertTriangle size={14}/> Burnout Risk Detected</span>}
              </h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                <h4 className="text-emerald-400 font-semibold mb-2 flex items-center gap-2 text-sm uppercase tracking-wider"><Coffee size={14}/> Breaks</h4>
                <ul className="space-y-1">
                  {analysisData.Breaks?.map((item: string, i: number) => (
                    <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                      <span className="text-emerald-500 mt-0.5">•</span> {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                <h4 className="text-amber-400 font-semibold mb-2 flex items-center gap-2 text-sm uppercase tracking-wider"><CalendarDays size={14}/> Task Rescheduling</h4>
                <ul className="space-y-1">
                  {analysisData["Task Rescheduling"]?.map((item: string, i: number) => (
                    <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                      <span className="text-amber-500 mt-0.5">•</span> {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                <h4 className="text-indigo-400 font-semibold mb-2 flex items-center gap-2 text-sm uppercase tracking-wider"><Moon size={14}/> Sleep Improvement</h4>
                <ul className="space-y-1">
                  {analysisData["Sleep Improvement"]?.map((item: string, i: number) => (
                    <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                      <span className="text-indigo-500 mt-0.5">•</span> {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                <h4 className="text-rose-400 font-semibold mb-2 flex items-center gap-2 text-sm uppercase tracking-wider"><Heart size={14}/> Work-Life Balance</h4>
                <ul className="space-y-1">
                  {analysisData["Work-Life Balance"]?.map((item: string, i: number) => (
                    <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                      <span className="text-rose-500 mt-0.5">•</span> {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {analysisData?.error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg text-center">
          {analysisData.error}
        </div>
      )}
      
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
        {days.map((date, i) => (
          <Card key={i} className={`min-h-[400px] ${i === 0 ? 'border-indigo-500/50 bg-indigo-500/5' : ''}`}>
            <div className="p-3 border-b border-slate-800/60 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">{format(date, 'EEE')}</p>
              <p className={`text-xl font-bold mt-1 ${i === 0 ? 'text-indigo-400' : 'text-slate-200'}`}>{format(date, 'd')}</p>
            </div>
            <div className="p-2 space-y-2">
              {i === 0 && (
                <div className="bg-slate-800/60 rounded p-2 text-xs border border-slate-700/50">
                  <div className="flex items-center gap-1.5 text-indigo-400 font-medium mb-1">
                    <Clock size={12} /> 10:00 AM
                  </div>
                  <p className="text-slate-300">Deep Work Block</p>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
