import React, { useState, useEffect } from 'react';
import { useProactiveData } from '../hooks/useProactiveData';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { CheckCircle2, Clock, Repeat, Flame, Sparkles, Plus, Calendar as CalendarIcon, Play, Square, BrainCircuit, Activity, Check } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const completionData = [
  { name: 'Mon', tasks: 4 },
  { name: 'Tue', tasks: 7 },
  { name: 'Wed', tasks: 5 },
  { name: 'Thu', tasks: 8 },
  { name: 'Fri', tasks: 12 },
  { name: 'Sat', tasks: 3 },
  { name: 'Sun', tasks: 6 },
];

export default function Dashboard() {
  const { tasks, habits, addTask, toggleTaskStatus } = useProactiveData();
  const [newTaskTitle, setNewTaskTitle] = useState('');
  
  const pendingTasks = tasks.filter(t => t.status !== 'Completed');
  const completedTasks = tasks.filter(t => t.status === 'Completed');
  const highPriorityTasks = pendingTasks.filter(t => t.priority === 'High');
  
  // Timer state
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(25 * 60);

  // Reminders state
  const [reminders, setReminders] = useState<any[]>([]);
  const [isLoadingReminders, setIsLoadingReminders] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(time => time - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setTimerActive(false);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addTask({
      title: newTaskTitle,
      description: "",
      priority: "Medium",
      dueDate: new Date().toISOString(),
      durationMinutes: 30
    });
    setNewTaskTitle('');
  };

  const productivityScore = Math.min(100, Math.round((completedTasks.length / (tasks.length || 1)) * 100) + 15);

  const upcomingDeadlines = pendingTasks.slice(0, 3);
  const days = Array.from({ length: 7 }).map((_, i) => addDays(new Date(), i));

  const handleGetReminders = async () => {
    setIsLoadingReminders(true);
    setReminders([]);
    try {
      const res = await fetch('/api/gemini/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: pendingTasks.map(t => ({ title: t.title, priority: t.priority, dueDate: t.dueDate })),
          currentTime: format(new Date(), 'p')
        })
      });
      const data = await res.json();
      if (data.reminders) setReminders(data.reminders);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingReminders(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Dashboard</h1>
          <p className="text-slate-400 mt-1">Here's your productivity overview for {format(new Date(), 'EEEE, MMMM d')}.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button onClick={handleGetReminders} disabled={isLoadingReminders} variant="outline" className="gap-2 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10">
            <BrainCircuit size={16} /> {isLoadingReminders ? "Thinking..." : "AI Reminders"}
          </Button>
          <form onSubmit={handleQuickAdd} className="flex items-center gap-2 bg-slate-900/50 p-1.5 rounded-lg border border-slate-800">
            <input 
              type="text" 
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Quick add task..." 
              className="bg-transparent border-none outline-none text-sm px-3 text-white placeholder:text-slate-500 w-64"
            />
            <Button size="sm" type="submit" className="h-8 gap-1"><Plus size={14} /> Add</Button>
          </form>
        </div>
      </div>

      {reminders.length > 0 && (
        <Card className="bg-indigo-950/30 border-indigo-500/30">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <BrainCircuit className="text-indigo-400" size={20} /> Smart Reminders
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {reminders.map((rem, i) => (
                <div key={i} className="bg-slate-900/50 p-4 rounded-lg border border-slate-800 relative overflow-hidden">
                  <div className={`absolute top-0 left-0 w-1 h-full ${rem.urgencyLevel === 'High' ? 'bg-rose-500' : rem.urgencyLevel === 'Medium' ? 'bg-amber-500' : 'bg-indigo-500'}`}></div>
                  <h4 className="font-medium text-slate-200 mb-2">{rem.task}</h4>
                  <p className="text-sm text-slate-400 italic">"{rem.reminderMessage}"</p>
                  <span className={`inline-block mt-3 text-xs font-semibold px-2 py-1 rounded-full ${
                    rem.urgencyLevel === 'High' ? 'bg-rose-500/10 text-rose-400' :
                    rem.urgencyLevel === 'Medium' ? 'bg-amber-500/10 text-amber-400' :
                    'bg-indigo-500/10 text-indigo-400'
                  }`}>
                    {rem.urgencyLevel} Urgency
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-indigo-900/40 to-slate-900 border-indigo-500/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-indigo-300">Productivity Score</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <p className="text-4xl font-black text-white">{productivityScore}</p>
                  <p className="text-sm font-medium text-indigo-400">/ 100</p>
                </div>
              </div>
              <div className="w-12 h-12 rounded-full bg-indigo-500/20 flex items-center justify-center">
                <Activity className="text-indigo-400" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-400">Tasks Completed</p>
                <p className="text-3xl font-bold text-white mt-2">{completedTasks.length}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle2 className="text-emerald-400" size={20} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-400">High Priority</p>
                <p className="text-3xl font-bold text-red-400 mt-2">{highPriorityTasks.length}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                <Flame className="text-red-400" size={20} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Focus Timer */}
        <Card className="bg-slate-900/80 border-slate-700/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-400">Focus Timer</p>
                <p className="text-3xl font-mono font-bold text-white mt-2">
                  {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => setTimerActive(!timerActive)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${timerActive ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30' : 'bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30'}`}
                >
                  {timerActive ? <Square size={16} className="fill-current" /> : <Play size={16} className="fill-current ml-1" />}
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Content Column */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* AI Insights & Suggestions */}
          <Card className="border-indigo-500/30 bg-indigo-500/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2 text-indigo-300">
                <BrainCircuit size={18} /> ProActive AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="bg-slate-900/60 p-4 rounded-lg border border-slate-800">
                  <p className="text-sm text-slate-300">
                    <span className="font-semibold text-indigo-400">Optimization:</span> You have 3 high priority tasks. Consider grouping them into a 90-minute deep work block this morning while your focus score is historically highest.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Today's Tasks */}
            <Card>
              <CardHeader className="pb-3 border-b border-slate-800/60 mb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">Today's Tasks</CardTitle>
                  <Button variant="ghost" size="sm" className="text-xs h-7 text-indigo-400">View All</Button>
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="space-y-1">
                  {pendingTasks.slice(0, 5).map(task => (
                    <div key={task.id} className="flex items-start gap-3 p-2 hover:bg-slate-800/40 rounded-lg transition-colors group">
                      <button 
                        onClick={() => toggleTaskStatus(task.id)}
                        className="w-5 h-5 rounded border border-slate-600 mt-0.5 flex-shrink-0 flex items-center justify-center group-hover:border-indigo-500 text-transparent hover:text-indigo-400 transition-colors"
                      >
                        <Check size={14} className="stroke-[3]" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-200 truncate">{task.title}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-sm ${
                            task.priority === 'High' ? 'bg-red-500/20 text-red-400' :
                            task.priority === 'Medium' ? 'bg-amber-500/20 text-amber-400' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            {task.priority}
                          </span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1">
                            <Clock size={10} /> {task.durationMinutes}m
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {pendingTasks.length === 0 && (
                    <p className="text-sm text-slate-500 text-center py-6">All caught up for today!</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Upcoming Deadlines */}
            <Card>
              <CardHeader className="pb-3 border-b border-slate-800/60 mb-3">
                <CardTitle className="text-base font-semibold">Upcoming Deadlines</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="space-y-3">
                  {upcomingDeadlines.map((task, i) => (
                    <div key={task.id} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg border border-slate-800/80">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-200 truncate">{task.title}</p>
                        <p className={`text-xs mt-1 font-medium ${i === 0 ? 'text-red-400' : 'text-amber-400'}`}>
                          {i === 0 ? 'Due Today' : `Due in ${i + 1} days`}
                        </p>
                      </div>
                    </div>
                  ))}
                  {upcomingDeadlines.length === 0 && (
                    <p className="text-sm text-slate-500 text-center py-6">No immediate deadlines.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Task Completion Graph */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Weekly Output</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={completionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                    itemStyle={{ color: '#c7d2fe' }}
                  />
                  <Area type="monotone" dataKey="tasks" stroke="#818cf8" strokeWidth={2} fillOpacity={1} fill="url(#colorTasks)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

        </div>

        {/* Sidebar Column */}
        <div className="space-y-6">
          
          {/* Calendar Preview */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-800/60 mb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Calendar</CardTitle>
                <CalendarIcon size={16} className="text-slate-500" />
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="grid grid-cols-7 gap-1 text-center mb-2">
                {['M','T','W','T','F','S','S'].map((d, i) => (
                  <div key={i} className="text-[10px] font-bold text-slate-500">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {days.map((date, i) => (
                  <div 
                    key={i} 
                    className={`aspect-square flex items-center justify-center rounded text-sm font-medium ${
                      i === 0 
                        ? 'bg-indigo-600 text-white' 
                        : 'text-slate-300 hover:bg-slate-800 cursor-pointer'
                    }`}
                  >
                    {format(date, 'd')}
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                <div className="p-2 rounded bg-slate-900/80 border border-slate-800 text-xs flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  <span className="font-medium text-slate-300">10:00 AM</span>
                  <span className="text-slate-500 truncate">Deep Work Block</span>
                </div>
                <div className="p-2 rounded bg-slate-900/80 border border-slate-800 text-xs flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="font-medium text-slate-300">2:30 PM</span>
                  <span className="text-slate-500 truncate">Team Sync</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Priority Matrix */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-800/60 mb-3">
              <CardTitle className="text-base font-semibold">Priority Matrix</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="aspect-square bg-red-950/30 border border-red-900/50 rounded-lg p-3 flex flex-col">
                  <span className="text-[10px] font-bold text-red-500 uppercase tracking-wider mb-auto">Do First</span>
                  <span className="text-2xl font-bold text-white">{highPriorityTasks.length}</span>
                </div>
                <div className="aspect-square bg-indigo-950/30 border border-indigo-900/50 rounded-lg p-3 flex flex-col">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-auto">Schedule</span>
                  <span className="text-2xl font-bold text-white">{pendingTasks.filter(t => t.priority === 'Medium').length}</span>
                </div>
                <div className="aspect-square bg-emerald-950/30 border border-emerald-900/50 rounded-lg p-3 flex flex-col">
                  <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider mb-auto">Delegate</span>
                  <span className="text-2xl font-bold text-white">0</span>
                </div>
                <div className="aspect-square bg-slate-900/50 border border-slate-800 rounded-lg p-3 flex flex-col">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-auto">Eliminate</span>
                  <span className="text-2xl font-bold text-white">{pendingTasks.filter(t => t.priority === 'Low').length}</span>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}

