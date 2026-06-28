import React, { useState, useMemo } from 'react';
import { useProactiveData } from '../hooks/useProactiveData';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Plus, Check, Clock, Flame, Sparkles, Search, Filter, Tag, Pencil, Trash2, X, Brain, LifeBuoy } from 'lucide-react';
import { cn } from '../lib/utils';
import { Task } from '../types';

export default function Tasks() {
  const { tasks, toggleTaskStatus, addTask, updateTask, deleteTask } = useProactiveData();
  
  // State for search & filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  
  // State for Form & Breakdown
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isBreakingDown, setIsBreakingDown] = useState(false);
  const [breakdownData, setBreakdownData] = useState<any>(null);

  // State for Coach
  const [coachTask, setCoachTask] = useState<Task | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachAdvice, setCoachAdvice] = useState<any>(null);
  
  const [isScheduling, setIsScheduling] = useState(false);
  const [scheduleData, setScheduleData] = useState<any>(null);

  // State for Recovery
  const [isRecovering, setIsRecovering] = useState<string | null>(null);
  const [recoveryData, setRecoveryData] = useState<any>(null);
  
  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [category, setCategory] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [status, setStatus] = useState<'Pending' | 'In Progress' | 'Completed' | 'Overdue'>('Pending');
  const [completionPercentage, setCompletionPercentage] = useState('');

  const openForm = (task?: Task) => {
    setBreakdownData(null);
    if (task) {
      setEditingTask(task);
      setTitle(task.title);
      setDescription(task.description || '');
      setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
      setEstimatedHours(task.estimatedHours ? String(task.estimatedHours) : (task.durationMinutes ? String(task.durationMinutes / 60) : ''));
      setPriority(task.priority);
      setCategory(task.category || '');
      setTagsInput(task.tags ? task.tags.join(', ') : '');
      setStatus(task.status as any);
      setCompletionPercentage(task.completionPercentage !== undefined ? String(task.completionPercentage) : (task.status === 'Completed' ? '100' : '0'));
    } else {
      setEditingTask(null);
      setTitle('');
      setDescription('');
      setDueDate(new Date().toISOString().split('T')[0]);
      setEstimatedHours('');
      setPriority('Medium');
      setCategory('');
      setTagsInput('');
      setStatus('Pending');
      setCompletionPercentage('0');
    }
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingTask(null);
    setBreakdownData(null);
  };

  const handleBreakdown = async () => {
    if (!title.trim()) return;
    setIsBreakingDown(true);
    setBreakdownData(null);
    try {
      const res = await fetch('/api/gemini/breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: `${title} ${description ? '- ' + description : ''}` })
      });
      const data = await res.json();
      setBreakdownData(data);
      if (data.totalEstimatedMinutes) {
        setEstimatedHours((data.totalEstimatedMinutes / 60).toFixed(1));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsBreakingDown(false);
    }
  };

  const getCoachAdvice = async (task: Task) => {
    setCoachTask(task);
    setCoachAdvice(null);
    setCoachLoading(true);
    try {
      const res = await fetch('/api/gemini/expert-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: task.title,
          deadline: task.dueDate,
          importance: task.priority,
          estimatedTime: task.estimatedHours ? `${task.estimatedHours} hours` : `${task.durationMinutes} minutes`,
          calendarAvailability: "Unknown (Assume standard working hours)",
          productivityPattern: "Morning person, needs breaks every 90 mins"
        })
      });
      const data = await res.json();
      setCoachAdvice(data);
    } catch (e) {
      console.error(e);
      setCoachAdvice({ error: "Failed to load advice" });
    } finally {
      setCoachLoading(false);
    }
  };

  const handleAIPrioritize = async () => {
    setIsScheduling(true);
    setScheduleData(null);
    try {
      const activeTasks = tasks.filter(t => t.status !== 'Completed');
      const res = await fetch('/api/gemini/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: activeTasks.map(t => ({ title: t.title, priority: t.priority, estimatedHours: t.estimatedHours })),
          deadlines: activeTasks.map(t => ({ title: t.title, dueDate: t.dueDate })),
          calendarEvents: [],
          workingHours: "09:00 - 17:00",
          energyLevel: "High in morning, low in afternoon",
          habits: ["Read 30 mins", "Exercise"]
        })
      });
      const data = await res.json();
      setScheduleData(data);
    } catch (e) {
      console.error(e);
      setScheduleData({ error: "Failed to generate schedule" });
    } finally {
      setIsScheduling(false);
    }
  };

  const handleRecovery = async (task: Task) => {
    setIsRecovering(task.id);
    setRecoveryData(null);
    try {
      const remainingTasks = tasks.filter(t => t.id !== task.id && t.status !== 'Completed');
      const res = await fetch('/api/gemini/recovery-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missedTask: { title: task.title, description: task.description, estimatedHours: task.estimatedHours },
          remainingTasks: remainingTasks.map(t => ({ title: t.title, priority: t.priority })),
          availableTime: "4 hours"
        })
      });
      const data = await res.json();
      setRecoveryData({ ...data, taskTitle: task.title });
    } catch (e) {
      console.error(e);
      setRecoveryData({ error: "Failed to generate recovery plan" });
    } finally {
      setIsRecovering(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const taskData: Partial<Task> = {
      title,
      description,
      dueDate: new Date(dueDate).toISOString(),
      priority,
      status,
      category,
      tags: tagsInput.split(',').map(t => t.trim()).filter(Boolean),
      estimatedHours: estimatedHours ? parseFloat(estimatedHours) : undefined,
      durationMinutes: estimatedHours ? parseFloat(estimatedHours) * 60 : 30,
      completionPercentage: parseInt(completionPercentage) || 0
    };

    if (editingTask) {
      updateTask({ ...editingTask, ...taskData } as Task);
    } else {
      addTask(taskData);
    }
    closeForm();
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this task?")) {
      deleteTask(id);
    }
  };

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesPriority = filterPriority === 'All' || task.priority === filterPriority;
      const matchesStatus = filterStatus === 'All' || task.status === filterStatus;
      return matchesSearch && matchesPriority && matchesStatus;
    });
  }, [tasks, searchQuery, filterPriority, filterStatus]);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6 animate-fadeIn pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Task Management</h1>
          <p className="text-slate-400 mt-1">Organize, track, and conquer your goals.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={handleAIPrioritize} disabled={isScheduling} variant="outline" className="gap-2 text-indigo-400 border-indigo-500/30 hover:bg-indigo-500/10">
            <Sparkles size={16} /> {isScheduling ? "Generating..." : "AI Prioritize"}
          </Button>
          <Button onClick={() => openForm()} className="gap-2 bg-indigo-600 hover:bg-indigo-700">
            <Plus size={16} /> New Task
          </Button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Search tasks..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
        <div className="flex gap-4">
          <select 
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="All">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select 
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>

      {isFormOpen && (
        <Card className="border-indigo-500/50 shadow-lg shadow-indigo-500/10 mb-6">
          <CardContent className="p-6 relative">
            <button onClick={closeForm} className="absolute top-4 right-4 text-slate-500 hover:text-white">
              <X size={20} />
            </button>
            <h2 className="text-xl font-semibold mb-6">{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Title *</label>
                  <input required type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
                </div>
                
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Description</label>
                  <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Due Date *</label>
                  <input required type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Estimated Hours</label>
                  <input type="number" step="0.1" min="0" value={estimatedHours} onChange={e => setEstimatedHours(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" placeholder="e.g. 1.5" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Priority</label>
                  <select value={priority} onChange={e => setPriority(e.target.value as any)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Status</label>
                  <select value={status} onChange={e => setStatus(e.target.value as any)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Category</label>
                  <input type="text" value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" placeholder="e.g. Work, Personal" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Tags (comma separated)</label>
                  <input type="text" value={tagsInput} onChange={e => setTagsInput(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" placeholder="frontend, urgent" />
                </div>

                {status === 'In Progress' && (
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase">Completion %</label>
                    <div className="flex items-center gap-4">
                      <input type="range" min="0" max="100" value={completionPercentage} onChange={e => setCompletionPercentage(e.target.value)} className="flex-1 accent-indigo-500" />
                      <span className="text-sm font-medium w-12 text-right">{completionPercentage}%</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 flex justify-between gap-3 border-t border-slate-800/50 mt-6">
                <Button type="button" variant="ghost" className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 gap-2" onClick={handleBreakdown} disabled={isBreakingDown || !title}>
                  <Brain size={16} />
                  {isBreakingDown ? 'Analyzing...' : 'AI Breakdown'}
                </Button>
                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">{editingTask ? 'Save Changes' : 'Create Task'}</Button>
                </div>
              </div>
            </form>

            {breakdownData && (
              <div className="mt-6 p-4 bg-slate-900/50 border border-indigo-500/30 rounded-lg animate-fadeIn">
                <h4 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-3">AI Breakdown Suggestion</h4>
                
                <div className="space-y-4">
                  <div>
                    <h5 className="text-xs font-semibold text-slate-400 mb-2">Subtasks</h5>
                    <ul className="space-y-2">
                      {breakdownData.subtasks?.map((st: any, i: number) => (
                        <li key={i} className="flex items-center gap-3 text-sm text-slate-300 bg-slate-800/50 px-3 py-2 rounded">
                          <span className="text-indigo-400 font-mono text-xs w-6">{st.order}.</span>
                          <span className="flex-1">{st.name}</span>
                          <span className="text-xs text-slate-500 font-mono">{st.durationMinutes}m</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  {breakdownData.suggestedBreaks && breakdownData.suggestedBreaks.length > 0 && (
                    <div>
                      <h5 className="text-xs font-semibold text-slate-400 mb-2">Suggested Breaks</h5>
                      <ul className="space-y-1">
                        {breakdownData.suggestedBreaks.map((b: string, i: number) => (
                          <li key={i} className="text-sm text-slate-400 flex items-center gap-2">
                            <Sparkles size={12} className="text-indigo-400" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-2 flex justify-between items-center border-t border-slate-800/50">
                    <span className="text-xs text-slate-400">Total Est. Time: <strong className="text-slate-300">{breakdownData.totalEstimatedMinutes}m</strong></span>
                    <Button size="sm" variant="outline" className="h-8 text-xs bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border-indigo-500/20" onClick={() => {
                      if (breakdownData.totalEstimatedMinutes) {
                        setEstimatedHours((breakdownData.totalEstimatedMinutes / 60).toFixed(1));
                      }
                    }}>
                      Apply Total Time
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {coachTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <Card className="w-full max-w-2xl bg-slate-900 border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-indigo-950/30">
              <div className="flex items-center gap-2 text-indigo-400">
                <Brain size={20} />
                <h3 className="font-semibold text-white">Expert Coach Analysis</h3>
              </div>
              <button onClick={() => setCoachTask(null)} className="text-slate-500 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <div className="mb-6 pb-6 border-b border-slate-800/50">
                <h4 className="text-lg font-medium text-slate-200 mb-1">{coachTask.title}</h4>
                <p className="text-sm text-slate-400">{coachTask.description || "No description provided."}</p>
              </div>

              {coachLoading ? (
                <div className="py-12 flex flex-col items-center justify-center text-indigo-400 animate-pulse">
                  <Brain size={48} className="mb-4 opacity-50" />
                  <p className="text-sm font-medium uppercase tracking-widest">Analyzing Task & Schedule...</p>
                </div>
              ) : coachAdvice?.error ? (
                <div className="py-8 text-center text-rose-400">
                  <p>{coachAdvice.error}</p>
                </div>
              ) : coachAdvice ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                      <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Priority Score</p>
                      <p className="text-xl font-mono text-indigo-400">{coachAdvice["Priority Score"]}/10</p>
                    </div>
                    <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                      <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Urgency</p>
                      <p className={cn("text-xl font-mono", coachAdvice.Urgency === 'High' ? 'text-red-400' : coachAdvice.Urgency === 'Low' ? 'text-emerald-400' : 'text-amber-400')}>{coachAdvice.Urgency}</p>
                    </div>
                    <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                      <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Rec. Start</p>
                      <p className="text-lg font-mono text-slate-200">{coachAdvice["Recommended Start Time"]}</p>
                    </div>
                    <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                      <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Rec. Finish</p>
                      <p className="text-lg font-mono text-slate-200">{coachAdvice["Recommended Finish Time"]}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Reasoning</h5>
                      <p className="text-sm text-slate-300 leading-relaxed bg-slate-800/30 p-4 rounded-lg border border-slate-800/50">{coachAdvice.Reason}</p>
                    </div>
                    <div>
                      <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Estimated Risk</h5>
                      <p className="text-sm text-slate-300 leading-relaxed bg-slate-800/30 p-4 rounded-lg border border-slate-800/50">{coachAdvice["Estimated Risk"]}</p>
                    </div>
                    <div>
                      <h5 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-2">Strategic Recommendations</h5>
                      <p className="text-sm text-slate-300 leading-relaxed bg-indigo-900/10 p-4 rounded-lg border border-indigo-500/20">{coachAdvice.Recommendations}</p>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="p-4 border-t border-slate-800 flex justify-end">
              <Button onClick={() => setCoachTask(null)} variant="outline">Close Analysis</Button>
            </div>
          </Card>
        </div>
      )}

      {scheduleData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <Card className="w-full max-w-2xl bg-slate-900 border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-indigo-950/30">
              <div className="flex items-center gap-2 text-indigo-400">
                <Sparkles size={20} />
                <h3 className="font-semibold text-white">AI Optimal Schedule</h3>
              </div>
              <button onClick={() => setScheduleData(null)} className="text-slate-500 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-6">
              {scheduleData.error ? (
                <div className="text-rose-400 text-center py-4">{scheduleData.error}</div>
              ) : (
                <>
                  <div>
                    <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Time Blocks</h5>
                    <div className="space-y-2">
                      {scheduleData["Time Blocks"]?.map((block: any, i: number) => (
                        <div key={i} className="flex gap-4 p-3 bg-slate-800/50 rounded-lg border border-slate-700/50 items-center">
                          <span className="text-indigo-400 font-mono text-sm w-32 shrink-0">{block.time}</span>
                          <span className="text-slate-300 font-medium">{block.activity}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                      <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Priority Focus</h5>
                      <ul className="space-y-1">
                        {scheduleData.Priority?.map((p: string, i: number) => (
                          <li key={i} className="text-sm text-amber-400 flex items-center gap-2">
                            <Flame size={14} /> {p}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                      <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Deep Work</h5>
                      <ul className="space-y-1">
                        {scheduleData["Deep Work Sessions"]?.map((p: string, i: number) => (
                          <li key={i} className="text-sm text-indigo-400 flex items-center gap-2">
                            <Brain size={14} /> {p}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                      <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Breaks</h5>
                      <ul className="space-y-1">
                        {scheduleData.Breaks?.map((p: string, i: number) => (
                          <li key={i} className="text-sm text-emerald-400 flex items-center gap-2">
                            <Clock size={14} /> {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="p-4 border-t border-slate-800 flex justify-end">
              <Button onClick={() => setScheduleData(null)} variant="outline">Close Schedule</Button>
            </div>
          </Card>
        </div>
      )}

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.length === 0 && !isFormOpen && (
          <div className="text-center py-12 bg-slate-900/30 rounded-xl border border-slate-800/50">
            <p className="text-slate-400">No tasks found matching your criteria.</p>
            <Button variant="outline" className="mt-4" onClick={() => { setSearchQuery(''); setFilterPriority('All'); setFilterStatus('All'); }}>Clear Filters</Button>
          </div>
        )}

        {filteredTasks.map(task => (
          <Card key={task.id} className={cn(
            "transition-colors group",
            task.status === 'Completed' ? "bg-slate-900/30 border-slate-800/50" : "bg-slate-900/80 hover:border-slate-700"
          )}>
            <CardContent className="p-5">
              <div className="flex items-start gap-4">
                <button 
                  onClick={() => toggleTaskStatus(task.id)}
                  className={cn(
                    "mt-0.5 w-6 h-6 rounded-md flex items-center justify-center border-2 transition-colors flex-shrink-0",
                    task.status === 'Completed' ? "bg-emerald-500 border-emerald-500 text-slate-900" : "border-slate-600 hover:border-indigo-400 text-transparent"
                  )}
                >
                  <Check size={16} className="stroke-[3]" />
                </button>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className={cn(
                        "text-base font-semibold transition-colors",
                        task.status === 'Completed' ? "text-slate-500 line-through" : "text-slate-100"
                      )}>
                        {task.title}
                      </h3>
                      {task.category && (
                        <span className="text-xs font-medium text-indigo-400 uppercase tracking-wider mt-1 block">{task.category}</span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {task.status === 'Overdue' && (
                        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-2" onClick={() => handleRecovery(task)} disabled={isRecovering === task.id}>
                          <LifeBuoy size={14} /> {isRecovering === task.id ? 'Loading...' : 'Recovery Plan'}
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 px-2" onClick={() => getCoachAdvice(task)}>
                        <Brain size={14} /> Coach
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-white" onClick={() => openForm(task)}>
                        <Pencil size={14} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-400 hover:bg-red-500/10" onClick={() => handleDelete(task.id)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>

                  {task.description && (
                    <p className="text-sm text-slate-400 mt-2 line-clamp-2">{task.description}</p>
                  )}
                  
                  {task.status === 'In Progress' && task.completionPercentage !== undefined && (
                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-1.5 flex-1 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${task.completionPercentage}%` }} />
                      </div>
                      <span className="text-xs text-slate-400 font-medium">{task.completionPercentage}%</span>
                    </div>
                  )}
                  
                  <div className="flex flex-wrap items-center gap-3 mt-4">
                    <span className={cn(
                      "text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded flex items-center gap-1",
                      task.status === 'Completed' ? "bg-slate-800 text-slate-500" :
                      task.priority === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                      task.priority === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      'bg-slate-800/80 text-slate-400 border border-slate-700'
                    )}>
                      {task.priority === 'High' && <Flame size={10} />}
                      {task.priority}
                    </span>
                    
                    <span className={cn(
                      "text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded flex items-center gap-1 border",
                      task.status === 'Pending' ? "bg-slate-800/50 text-slate-400 border-slate-700" :
                      task.status === 'In Progress' ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" :
                      task.status === 'Overdue' ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                      "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                    )}>
                      {task.status}
                    </span>

                    {task.estimatedHours && (
                      <span className="text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 text-slate-400">
                        <Clock size={12} /> {task.estimatedHours}h
                      </span>
                    )}

                    {task.tags && task.tags.length > 0 && (
                      <div className="flex items-center gap-1.5 ml-auto">
                        <Tag size={12} className="text-slate-500" />
                        {task.tags.map(tag => (
                          <span key={tag} className="text-[10px] font-medium bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recovery Plan Modal */}
      {recoveryData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <Card className="w-full max-w-2xl bg-slate-900 border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-rose-950/30">
              <div className="flex items-center gap-2 text-rose-400">
                <LifeBuoy size={20} />
                <h3 className="font-semibold text-white">Recovery Plan</h3>
              </div>
              <button onClick={() => setRecoveryData(null)} className="text-slate-500 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-6">
              {recoveryData.error ? (
                <div className="text-rose-400 text-center py-4">{recoveryData.error}</div>
              ) : (
                <>
                  <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                    <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Strategy for "{recoveryData.taskTitle}"</h5>
                    <p className="text-sm text-slate-300 leading-relaxed">{recoveryData["Recovery Plan"]}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                      <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Tag size={14} /> Redistributed Work
                      </h5>
                      <ul className="space-y-2">
                        {recoveryData["Redistributed Work"]?.map((item: string, i: number) => (
                          <li key={i} className="text-sm text-indigo-300 flex items-start gap-2">
                            <span className="text-indigo-500 mt-0.5">•</span> {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                      <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Clock size={14} /> Realistic Schedule
                      </h5>
                      <ul className="space-y-2">
                        {recoveryData["Realistic Schedule"]?.map((item: string, i: number) => (
                          <li key={i} className="text-sm text-emerald-300 flex items-start gap-2">
                            <span className="text-emerald-500 mt-0.5">•</span> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="p-4 border-t border-slate-800 flex justify-end">
              <Button onClick={() => setRecoveryData(null)} variant="outline">Close Plan</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
