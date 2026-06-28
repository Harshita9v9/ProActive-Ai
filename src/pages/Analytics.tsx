import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Button } from '../components/ui/button';
import { Sparkles, Brain, Flame, Activity, CheckCircle, AlertTriangle, ArrowRight, Target, Clock, CalendarDays, TrendingUp } from 'lucide-react';
import { useProactiveData } from '../hooks/useProactiveData';
import { cn } from '../lib/utils';

const weeklyData = [
  { name: 'Mon', tasks: 4, focus: 2, streak: 3 },
  { name: 'Tue', tasks: 7, focus: 4, streak: 4 },
  { name: 'Wed', tasks: 5, focus: 3, streak: 5 },
  { name: 'Thu', tasks: 8, focus: 5, streak: 6 },
  { name: 'Fri', tasks: 12, focus: 6, streak: 7 },
  { name: 'Sat', tasks: 3, focus: 1, streak: 7 },
  { name: 'Sun', tasks: 6, focus: 2, streak: 8 },
];

const deadlineData = [
  { name: 'On Time', value: 85 },
  { name: 'Late', value: 10 },
  { name: 'Missed', value: 5 },
];

const COLORS = ['#10b981', '#f59e0b', '#f43f5e'];

export default function Analytics() {
  const { tasks, habits } = useProactiveData();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisData, setAnalysisData] = useState<any>(null);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setAnalysisData(null);
    try {
      const res = await fetch('/api/gemini/analytics-recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metrics: { weeklyData, deadlineData, habits: habits.length, tasks: tasks.length } })
      });
      const data = await res.json();
      setAnalysisData(data);
    } catch (e) {
      console.error(e);
      setAnalysisData({ error: "Failed to fetch analysis" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6 animate-fadeIn pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Productivity Analytics</h1>
          <p className="text-slate-400 mt-1">Detailed insights into your workflow, focus, and habits.</p>
        </div>
        <Button onClick={handleAnalyze} disabled={isAnalyzing} className="gap-2 bg-indigo-600 hover:bg-indigo-700">
          <Sparkles size={16} /> {isAnalyzing ? "Generating Insights..." : "AI Recommendations"}
        </Button>
      </div>
      
      {analysisData && !analysisData.error && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
          <Card className="md:col-span-3 bg-gradient-to-r from-indigo-900/40 to-slate-900 border-indigo-500/30">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <Brain className="text-indigo-400" size={24} /> 
                <h3 className="text-lg font-bold text-white">AI Coach Recommendations</h3>
              </div>
              <p className="text-slate-300 italic mb-4">"{analysisData.Summary}"</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-900/50 p-4 rounded-lg border border-emerald-500/20">
                  <h4 className="text-emerald-400 font-semibold mb-2 flex items-center gap-2 text-sm uppercase tracking-wider">
                    <CheckCircle size={14} /> Positive Insights
                  </h4>
                  <ul className="space-y-1">
                    {analysisData.Insights?.map((item: string, i: number) => (
                      <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                        <span className="text-emerald-500 mt-0.5">•</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="bg-slate-900/50 p-4 rounded-lg border border-amber-500/20">
                  <h4 className="text-amber-400 font-semibold mb-2 flex items-center gap-2 text-sm uppercase tracking-wider">
                    <TrendingUp size={14} /> Areas for Improvement
                  </h4>
                  <ul className="space-y-1">
                    {analysisData.Improvements?.map((item: string, i: number) => (
                      <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                        <span className="text-amber-500 mt-0.5">•</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {analysisData?.error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg text-center">
          {analysisData.error}
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Task Completion - Area Chart */}
        <Card className="col-span-1 md:col-span-2 bg-slate-900/50 border-slate-800">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle className="text-indigo-400" size={18} /> Task Completion (Weekly)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#f8fafc' }}
                  itemStyle={{ color: '#818cf8' }}
                />
                <Area type="monotone" dataKey="tasks" stroke="#818cf8" strokeWidth={3} fillOpacity={1} fill="url(#colorTasks)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Focus Hours - Bar Chart */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="text-amber-400" size={18} /> Focus Hours
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#f8fafc' }}
                  cursor={{ fill: '#1e293b' }}
                />
                <Bar dataKey="focus" fill="#fbbf24" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Habit Streaks - Line Chart */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Flame className="text-rose-400" size={18} /> Habit Streaks
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#f8fafc' }}
                />
                <Line type="monotone" dataKey="streak" stroke="#fb7185" strokeWidth={3} dot={{ fill: '#fb7185', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Deadline Success Rate - Pie Chart */}
        <Card className="col-span-1 md:col-span-2 lg:col-span-1 bg-slate-900/50 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="text-emerald-400" size={18} /> Deadline Success Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64 flex flex-row items-center">
            <ResponsiveContainer width="60%" height="100%">
              <PieChart>
                <Pie
                  data={deadlineData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {deadlineData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#f8fafc' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-[40%] flex flex-col justify-center space-y-3">
              {deadlineData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2 text-sm text-slate-300">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  {entry.name}: <span className="font-semibold text-white">{entry.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Weekly Productivity Score */}
        <Card className="col-span-1 md:col-span-2 lg:col-span-1 bg-gradient-to-br from-indigo-900/40 to-purple-900/40 border-indigo-500/30 flex flex-col justify-center items-center p-8">
          <h3 className="text-slate-400 font-semibold uppercase tracking-widest text-sm mb-4">Weekly Score</h3>
          <div className="relative">
            <svg className="w-40 h-40 transform -rotate-90">
              <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-800" />
              <circle 
                cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="8" fill="transparent" 
                strokeDasharray={440} strokeDashoffset={440 - (440 * 85) / 100}
                className="text-indigo-400 transition-all duration-1000 ease-in-out" 
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold text-white">85</span>
              <span className="text-xs text-indigo-300 font-medium">Excellent</span>
            </div>
          </div>
          <p className="text-slate-300 text-center mt-6 text-sm">
            You are in the top 10% of productive users this week. Keep up the momentum!
          </p>
        </Card>

      </div>
    </div>
  );
}
