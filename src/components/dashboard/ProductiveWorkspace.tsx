import React, { useState } from 'react';
import { Task, Habit, ChatMessage, AISchedulingSuggestion, AIReschedulePlan, SubTask } from '../../types';
import { 
  Plus, Trash2, Calendar as CalendarIcon, CheckSquare, Sparkles, Brain, Clock, 
  Send, Compass, HelpCircle, Activity, ChevronRight, CheckCircle2, AlertTriangle, RefreshCw, X
} from 'lucide-react';

interface WorkspaceProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  habits: Habit[];
  chatMessages: ChatMessage[];
  addTask: (taskData: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskStatus: (id: string) => void;
  updateTask: (updated: Task) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addHabit: (title: string, frequency: "Daily" | "Weekly") => void;
  deleteHabit: (id: string) => void;
  toggleHabitDate: (id: string, dateStr: string) => void;
  sendChatMessage: (text: string, responseText: string) => void;
  clearChat: () => void;
  authStatus: { isAuthenticated: boolean; user: any };
}

export default function ProductiveWorkspace({
  tasks,
  setTasks,
  habits,
  chatMessages,
  addTask,
  deleteTask,
  toggleTaskStatus,
  updateTask,
  toggleSubtask,
  addHabit,
  deleteHabit,
  toggleHabitDate,
  sendChatMessage,
  clearChat,
  authStatus
}: WorkspaceProps) {
  // Input fields state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskDue, setTaskDue] = useState("2026-06-28");
  const [taskDur, setTaskDur] = useState(60);

  const [habitTitle, setHabitTitle] = useState("");

  const [chatInput, setChatInput] = useState("");
  const [isCoachLoading, setIsCoachLoading] = useState(false);

  // Focus and AI details state
  const [selectedTask, setSelectedTask] = useState<Task | null>(tasks[0] || null);
  const [isPrioritizing, setIsPrioritizing] = useState(false);
  const [isBreakingDown, setIsBreakingDown] = useState(false);
  
  // Scheduling recommendation modal
  const [schedulingTask, setSchedulingTask] = useState<Task | null>(null);
  const [isScheduling, setIsScheduling] = useState(false);
  const [suggestedSlots, setSuggestedSlots] = useState<AISchedulingSuggestion[]>([]);

  // Rescheduling modal
  const [isReschedulingOverdue, setIsReschedulingOverdue] = useState(false);
  const [reschedulePlans, setReschedulePlans] = useState<AIReschedulePlan[]>([]);
  const [isRescheduleLoading, setIsRescheduleLoading] = useState(false);

  // Active view tabs
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<'priorities' | 'calendar' | 'habits' | 'coach' | 'analytics'>('priorities');

  // Working hours defaults
  const workingHours = { start: "09:00", end: "17:00" };

  // Calculate metrics
  const completedTasksCount = tasks.filter(t => t.status === "Completed").length;
  const pendingTasksCount = tasks.filter(t => t.status === "Pending").length;
  const overdueTasks = tasks.filter(t => t.status === "Overdue" || (t.status === "Pending" && new Date(t.dueDate) < new Date("2026-06-28")));
  const maxStreak = habits.length > 0 ? Math.max(...habits.map(h => h.streak)) : 0;

  // Handle Form submissions
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addTask({
      title: taskTitle,
      description: taskDesc,
      dueDate: taskDue,
      durationMinutes: Number(taskDur),
      priority: "Medium"
    });
    setTaskTitle("");
    setTaskDesc("");
    setTaskDur(60);
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    addHabit(habitTitle, "Daily");
    setHabitTitle("");
  };

  // 1. Call API: AI Prioritization
  const handleAIPrioritize = async () => {
    setIsPrioritizing(true);
    try {
      const response = await fetch("/api/gemini/prioritize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks })
      });
      const data = await response.json();
      if (data.tasks) {
        setTasks(data.tasks);
        // Refresh selected task reference with prioritized values
        if (selectedTask) {
          const fresh = data.tasks.find((t: Task) => t.id === selectedTask.id);
          if (fresh) setSelectedTask(fresh);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsPrioritizing(false);
    }
  };

  // 2. Call API: AI Task Breakdown
  const handleAIBreakdown = async (task: Task) => {
    if (!task) return;
    setIsBreakingDown(true);
    try {
      const response = await fetch("/api/gemini/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: task.title, description: task.description })
      });
      const data = await response.json();
      if (data.subtasks) {
        const formattedSubtasks: SubTask[] = data.subtasks.map((st: any) => ({
          id: `sub-${Date.now()}-${st.order}`,
          title: st.title,
          duration: st.duration,
          completed: false,
          desc: st.desc
        }));
        const updatedTask = { ...task, subtasks: formattedSubtasks };
        updateTask(updatedTask);
        setSelectedTask(updatedTask);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsBreakingDown(false);
    }
  };

  // 3. Call API: AI Scheduling
  const handleOpenScheduler = async (task: Task) => {
    setSchedulingTask(task);
    setIsScheduling(true);
    setSuggestedSlots([]);
    try {
      const calendarEvents = tasks
        .filter(t => t.scheduledTime && t.id !== task.id)
        .map(t => ({
          title: t.title,
          startTime: t.scheduledTime?.startTime,
          endTime: t.scheduledTime?.endTime
        }));

      const response = await fetch("/api/gemini/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, calendarEvents, workingHours })
      });
      const data = await response.json();
      if (data.suggestions) {
        setSuggestedSlots(data.suggestions);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsScheduling(false);
    }
  };

  const applyScheduledSlot = (slot: AISchedulingSuggestion) => {
    if (!schedulingTask) return;
    const updated = {
      ...schedulingTask,
      status: "Pending" as const, // Clear overdue if scheduled successfully for future
      scheduledTime: {
        startTime: slot.startTime,
        endTime: slot.endTime,
        slotLabel: slot.label
      }
    };
    updateTask(updated);
    if (selectedTask?.id === schedulingTask.id) setSelectedTask(updated);
    setSchedulingTask(null);
  };

  // 4. Call API: Smart Rescheduling
  const handleTriggerSmartReschedule = async () => {
    if (overdueTasks.length === 0) return;
    setIsRescheduleLoading(true);
    try {
      const availableSlots = [
        { label: "Morning Prime Productivity Window", time: "09:30 - 11:00" },
        { label: "Afternoon Focus Window", time: "14:30 - 15:30" },
        { label: "End-of-day Milestone Alignment", time: "16:00 - 17:00" }
      ];
      const response = await fetch("/api/gemini/smart-reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overdueTasks, availableSlots })
      });
      const data = await response.json();
      if (data.rescheduledPlans) {
        setReschedulePlans(data.rescheduledPlans);
        setIsReschedulingOverdue(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsRescheduleLoading(false);
    }
  };

  const applyReschedulePlans = () => {
    const updatedTasks = tasks.map(t => {
      const plan = reschedulePlans.find(p => p.taskId === t.id);
      if (plan) {
        const times = plan.recommendedTime.split("-").map(x => x.trim());
        return {
          ...t,
          status: "Pending" as const,
          dueDate: "2026-06-28", // Bring to today
          scheduledTime: {
            startTime: times[0] || "10:00",
            endTime: times[1] || "11:30",
            slotLabel: plan.recommendedSlot
          }
        };
      }
      return t;
    });
    setTasks(updatedTasks);
    setIsReschedulingOverdue(false);
    setReschedulePlans([]);
  };

  // 5. Call API: AI Coach Conversation
  const handleSendCoachMsg = async (overrideText?: string) => {
    const queryText = overrideText || chatInput;
    if (!queryText.trim()) return;

    setChatInput("");
    setIsCoachLoading(true);

    const stats = {
      completedTasksCount,
      pendingTasksCount,
      overdueTasksCount: overdueTasks.length,
      maxStreak
    };

    // Pre-insert user message visually for immediate snappy responsive feel
    const mockUserMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: "user",
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    // Construct request history array
    const updatedMessages = [
      ...chatMessages.map(m => ({ text: m.text, sender: m.sender })),
      { text: queryText, sender: "user" as const }
    ];

    try {
      const response = await fetch("/api/gemini/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages, currentStats: stats })
      });
      const data = await response.json();
      if (data.response) {
        sendChatMessage(queryText, data.response);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsCoachLoading(false);
    }
  };

  // Rapid prompt chips for quick hackathon tests
  const COACH_PROMPTS = [
    { title: "Defeat Procrastination", text: "Help me beat procrastination on my overdue security task." },
    { title: "Pace My Workload", text: "How should I structure my work hours to avoid cognitive fatigue?" },
    { title: "Align Daily Goals", text: "Give me an encouraging 1-sentence motivation speech for today." }
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl text-slate-800 flex flex-col h-full" id="proactive-active-workspace">
      
      {/* Top Banner Warning for Overdue / Smart rescheduling alerting */}
      {overdueTasks.length > 0 && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 bg-amber-500/10 text-amber-600 rounded-lg shrink-0">
              <AlertTriangle size={16} />
            </span>
            <div className="text-xs">
              <span className="font-bold text-amber-800">Proactive Scheduling Insight: </span>
              <span className="text-amber-700">You have {overdueTasks.length} task(s) with missed deadlines. Let's reschedule them safely.</span>
            </div>
          </div>
          <button
            onClick={handleTriggerSmartReschedule}
            disabled={isRescheduleLoading}
            className="flex items-center gap-1.5 px-3 py-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-sm transition-all whitespace-nowrap"
          >
            {isRescheduleLoading ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
            Smart Reschedule
          </button>
        </div>
      )}

      {/* Workspace Menu Bar */}
      <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold shadow-md shadow-indigo-200">
            P
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              ProActive Workspace
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Active Core Integration Mode" />
            </h3>
            <p className="text-[11px] text-slate-500">Welcome, {authStatus.user?.displayName || "Guest Professional"}</p>
          </div>
        </div>

        {/* Dynamic Navigation */}
        <div className="flex bg-slate-200/60 p-1 rounded-lg border border-slate-200 text-xs">
          <button
            onClick={() => setActiveWorkspaceTab('priorities')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
              activeWorkspaceTab === 'priorities' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Prioritizer
          </button>
          <button
            onClick={() => setActiveWorkspaceTab('calendar')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
              activeWorkspaceTab === 'calendar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Calendar
          </button>
          <button
            onClick={() => setActiveWorkspaceTab('habits')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
              activeWorkspaceTab === 'habits' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Habit Ring
          </button>
          <button
            onClick={() => setActiveWorkspaceTab('coach')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all flex items-center gap-1 ${
              activeWorkspaceTab === 'coach' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            AI Coach
          </button>
          <button
            onClick={() => setActiveWorkspaceTab('analytics')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
              activeWorkspaceTab === 'analytics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Analytics
          </button>
        </div>
      </div>

      {/* Grid Bento Dashboard Blocks */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Tab content 1: AI Prioritizer & Task Management */}
        {activeWorkspaceTab === 'priorities' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Task Add & List Controls (Left-Side) */}
            <div className="lg:col-span-7 space-y-5">
              
              {/* Add Task Form Block */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-5 shadow-sm">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                  <Plus size={14} className="text-indigo-600" /> Catalog New Task Block
                </h4>
                <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Task Title (e.g., Verify security API signatures)"
                      value={taskTitle}
                      onChange={e => setTaskTitle(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Task Description / Cognitive requirements..."
                      value={taskDesc}
                      onChange={e => setTaskDesc(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-1">DUE DATE</label>
                    <input
                      type="date"
                      value={taskDue}
                      onChange={e => setTaskDue(e.target.value)}
                      className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-1">DURATION (MINUTES)</label>
                    <select
                      value={taskDur}
                      onChange={e => setTaskDur(Number(e.target.value))}
                      className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      <option value={30}>30 mins</option>
                      <option value={60}>1 hour</option>
                      <option value={90}>1.5 hours</option>
                      <option value={120}>2 hours</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2 pt-1">
                    <button
                      type="submit"
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md shadow-indigo-100 transition-all flex items-center justify-center gap-1.5"
                    >
                      Add Task to Database
                    </button>
                  </div>
                </form>
              </div>

              {/* Task Catalog header */}
              <div className="flex justify-between items-center bg-white px-1">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Active Task Backlog</h4>
                  <p className="text-[11px] text-slate-500">Select any task to review subtasks or prompt AI scheduling suggestions.</p>
                </div>
                
                {/* AI prioritizing button */}
                <button
                  onClick={handleAIPrioritize}
                  disabled={isPrioritizing || tasks.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-md shadow-indigo-100 transition-all"
                >
                  <Sparkles size={13} className={isPrioritizing ? "animate-spin" : ""} />
                  {isPrioritizing ? "Calculating..." : "AI Prioritize List"}
                </button>
              </div>

              {/* Tasks List */}
              <div className="space-y-3">
                {tasks.map(t => {
                  const isSel = selectedTask?.id === t.id;
                  const scoreColor = t.score && t.score >= 8 ? 'text-emerald-600 bg-emerald-50' : (t.score && t.score >= 5 ? 'text-amber-600 bg-amber-50' : 'text-slate-600 bg-slate-50');
                  
                  return (
                    <div 
                      key={t.id}
                      onClick={() => setSelectedTask(t)}
                      className={`group border rounded-xl p-4 transition-all cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 ${
                        isSel ? 'border-indigo-600 bg-indigo-50/20 ring-1 ring-indigo-600' : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex gap-3 items-start flex-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTaskStatus(t.id);
                          }}
                          className={`mt-0.5 w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 transition-all ${
                            t.status === "Completed" ? "bg-indigo-600 border-indigo-600 text-white" : "border-slate-300 hover:border-indigo-600 bg-white"
                          }`}
                        >
                          {t.status === "Completed" && <CheckSquare size={12} />}
                        </button>

                        <div className="space-y-1">
                          <h5 className={`text-xs font-bold leading-tight ${t.status === "Completed" ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                            {t.title}
                          </h5>
                          {t.description && <p className="text-[10px] text-slate-500 line-clamp-1">{t.description}</p>}
                          
                          {/* Tags */}
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[9px] font-bold">
                            <span className={`px-1.5 py-0.5 rounded uppercase ${
                              t.priority === "High" ? "bg-red-50 text-red-600 border border-red-100" :
                              t.priority === "Medium" ? "bg-amber-50 text-amber-600 border border-amber-100" :
                              "bg-slate-50 text-slate-600 border border-slate-100"
                            }`}>
                              {t.priority}
                            </span>
                            <span className="flex items-center gap-1 text-slate-400">
                              <Clock size={10} /> {t.durationMinutes}m
                            </span>
                            <span className="text-slate-400">
                              Due: {t.dueDate}
                            </span>
                            {t.scheduledTime && (
                              <span className="bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded border border-emerald-100 flex items-center gap-1 font-semibold">
                                <CalendarIcon size={9} /> {t.scheduledTime.startTime} ({t.scheduledTime.slotLabel})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Score Badge and delete */}
                      <div className="flex items-center gap-3 self-end sm:self-center">
                        {t.score && (
                          <div className={`px-2 py-1 rounded-lg text-center ${scoreColor} border`}>
                            <div className="text-[8px] font-bold uppercase tracking-wider leading-none">AI Priority</div>
                            <div className="text-xs font-black">{t.score.toFixed(1)}</div>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenScheduler(t);
                            }}
                            className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors"
                            title="Plan with AI Scheduler"
                          >
                            <CalendarIcon size={14} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteTask(t.id);
                              if (selectedTask?.id === t.id) setSelectedTask(null);
                            }}
                            className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                            title="Delete Task"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {tasks.length === 0 && (
                  <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center text-slate-400">
                    <CheckSquare size={28} className="mx-auto mb-2 text-slate-300" />
                    <p className="text-xs font-medium">No tasks found. Try adding a new task block above!</p>
                  </div>
                )}
              </div>
            </div>

            {/* AI Focus Inspector panel (Right-Side) */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-slate-100 shadow-lg">
                <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
                  <h4 className="font-bold text-xs uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
                    <Brain size={14} /> AI Cognitive Inspector
                  </h4>
                  <span className="text-[10px] font-mono text-slate-500">Live Feedback</span>
                </div>

                {selectedTask ? (
                  <div className="space-y-4">
                    <div>
                      <h5 className="text-sm font-bold text-white mb-1">{selectedTask.title}</h5>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {selectedTask.description || "No description provided. Add details to get refined AI reasoning outputs."}
                      </p>
                    </div>

                    {selectedTask.reasoning && (
                      <div className="p-3 bg-indigo-950/40 border border-indigo-500/20 rounded-lg text-xs space-y-1">
                        <span className="font-bold text-indigo-400 flex items-center gap-1">
                          <Sparkles size={11} /> Why this priority?
                        </span>
                        <p className="text-slate-300 leading-relaxed text-[11px]">{selectedTask.reasoning}</p>
                      </div>
                    )}

                    {/* Linear Subtask breakdown container */}
                    <div className="border-t border-slate-800 pt-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-300">Intelligent Subtask Checklist</span>
                        <button
                          onClick={() => handleAIBreakdown(selectedTask)}
                          disabled={isBreakingDown}
                          className="px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600/50 disabled:opacity-50 text-indigo-300 text-[10px] font-bold rounded-md border border-indigo-500/30 transition-colors flex items-center gap-1"
                        >
                          <Sparkles size={10} className={isBreakingDown ? "animate-spin" : ""} />
                          {isBreakingDown ? "Analyzing..." : "Generate AI Breakdown"}
                        </button>
                      </div>

                      {/* Checklist nodes */}
                      {selectedTask.subtasks && selectedTask.subtasks.length > 0 ? (
                        <div className="space-y-2">
                          {selectedTask.subtasks.map(st => (
                            <div key={st.id} className="flex gap-2 items-start bg-slate-950 px-3 py-2 rounded-lg border border-slate-800/60">
                              <input
                                type="checkbox"
                                checked={st.completed}
                                onChange={() => toggleSubtask(selectedTask.id, st.id)}
                                className="mt-1 w-3.5 h-3.5 border border-slate-700 bg-transparent rounded cursor-pointer"
                              />
                              <div className="space-y-0.5">
                                <span className={`text-xs font-semibold block leading-tight ${st.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                                  {st.title}
                                </span>
                                {st.desc && <p className="text-[9px] text-slate-500 leading-tight">{st.desc}</p>}
                                <span className="inline-block text-[8px] bg-slate-900 text-slate-400 px-1 py-0.2 rounded font-bold uppercase">
                                  Est: {st.duration}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-slate-950 border border-slate-800 border-dashed rounded-lg text-center text-slate-500 text-[11px]">
                          Break this complex block into smaller sequential execution nodes to mitigate procrastination risks.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500 text-xs">
                    <Compass size={24} className="mx-auto mb-2 text-slate-600" />
                    Select any task card from the left list to run AI Inspector.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab content 2: Interactive Hourly Daily Calendar Timeline */}
        {activeWorkspaceTab === 'calendar' && (
          <div className="space-y-5">
            <div>
              <h4 className="font-bold text-slate-950 text-base">Daily Calendar Timeline</h4>
              <p className="text-xs text-slate-500 mt-0.5">Below is your target workspace schedule for June 28th. Check off tasks or map tasks directly to hourly windows.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Daily Timeline layout (Left 8 columns) */}
              <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden p-5 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2 mb-3">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock size={14} className="text-indigo-600" /> Work Hours Roadmap (09:00 - 17:00)
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Live Timeline sync</span>
                </div>

                <div className="space-y-2">
                  {[
                    { label: "09:00 - 10:30", key: "09:00", title: "Morning Prime Window" },
                    { label: "10:30 - 11:30", key: "10:30", title: "Morning Mid Window" },
                    { label: "11:30 - 13:00", key: "11:30", title: "Lunch / Cognitive Reset" },
                    { label: "13:00 - 14:30", key: "13:00", title: "Afternoon Prime Window" },
                    { label: "14:30 - 15:30", key: "14:30", title: "Afternoon Mid Window" },
                    { label: "15:30 - 17:00", key: "15:30", title: "End of day Recap" }
                  ].map(slot => {
                    // Match tasks scheduled for this approximate startTime
                    const matchedTasks = tasks.filter(t => t.scheduledTime && t.scheduledTime.startTime === slot.key);

                    return (
                      <div key={slot.key} className="flex gap-4 border-l-2 border-indigo-600/30 pl-4 py-2 hover:border-indigo-600 transition-all">
                        <div className="w-28 shrink-0 text-xs font-mono font-bold text-slate-600">{slot.label}</div>
                        <div className="flex-1 space-y-2">
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{slot.title}</div>
                          
                          {matchedTasks.length > 0 ? (
                            matchedTasks.map(t => (
                              <div key={t.id} className="bg-white border border-indigo-100 rounded-lg p-3 shadow-xs relative overflow-hidden flex justify-between items-center">
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-600" />
                                <div className="pl-2">
                                  <h6 className="text-xs font-bold text-slate-900 leading-tight">{t.title}</h6>
                                  <p className="text-[9px] text-slate-500 font-medium">Slot: {t.scheduledTime?.slotLabel} ({t.durationMinutes} minutes duration)</p>
                                </div>
                                <button
                                  onClick={() => {
                                    const updated = { ...t, scheduledTime: undefined };
                                    updateTask(updated);
                                  }}
                                  className="text-slate-400 hover:text-red-500 text-[10px] font-semibold"
                                >
                                  Clear Block
                                </button>
                              </div>
                            ))
                          ) : (
                            <div className="text-xs text-slate-400 italic py-1">No tasks mapped. Drag or Auto-Schedule tasks here.</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Unscheduled Backlog pool (Right 4 columns) */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div>
                  <h5 className="text-xs font-black uppercase tracking-wider text-slate-700">Unmapped Backlog</h5>
                  <p className="text-[10px] text-slate-500 mt-0.5">The following tasks do not have calendar blocks. Run AI Scheduler to book optimal slots.</p>
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {tasks.filter(t => !t.scheduledTime).map(t => (
                    <div key={t.id} className="border border-slate-200 rounded-lg p-3 hover:border-indigo-600 transition-all space-y-2">
                      <div className="text-xs font-bold text-slate-900 leading-tight">{t.title}</div>
                      <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                        <span className="text-[9px] text-slate-500 font-semibold uppercase">{t.priority} ({t.durationMinutes}m)</span>
                        <button
                          onClick={() => handleOpenScheduler(t)}
                          className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-[10px] font-bold rounded flex items-center gap-1 transition-colors"
                        >
                          <Sparkles size={10} /> Auto-Schedule
                        </button>
                      </div>
                    </div>
                  ))}

                  {tasks.filter(t => !t.scheduledTime).length === 0 && (
                    <div className="text-center py-6 text-slate-400 text-xs italic">
                      All active tasks are successfully mapped on the timeline!
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Tab content 3: Habit Streak Tracker */}
        {activeWorkspaceTab === 'habits' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h4 className="font-bold text-slate-950 text-base">Active Habits Streak board</h4>
                <p className="text-xs text-slate-500 mt-0.5">Track daily wellness habits. Successive completion days reinforce active streaks.</p>
              </div>

              {/* Add Habit inline Form */}
              <form onSubmit={handleAddHabit} className="flex gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  placeholder="Habit description (e.g. Drink 3L Water)"
                  value={habitTitle}
                  onChange={e => setHabitTitle(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-60"
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow transition-all shrink-0"
                >
                  Create
                </button>
              </form>
            </div>

            {/* Grid display habits */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {habits.map(h => {
                // Let's draw horizontal calendar ticks for the last 7 days ending today (June 28th)
                const days = [
                  { label: "Mon", date: "2026-06-22" },
                  { label: "Tue", date: "2026-06-23" },
                  { label: "Wed", date: "2026-06-24" },
                  { label: "Thu", date: "2026-06-25" },
                  { label: "Fri", date: "2026-06-26" },
                  { label: "Sat", date: "2026-06-27" },
                  { label: "Sun", date: "2026-06-28" }
                ];

                return (
                  <div key={h.id} className="bg-slate-50 border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <h5 className="text-xs font-bold text-slate-900 leading-tight">{h.title}</h5>
                        <button
                          onClick={() => deleteHabit(h.id)}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      {/* Streak readout */}
                      <div className="flex items-baseline gap-1.5 mt-1 mb-4">
                        <span className="text-2xl font-black text-indigo-600">{h.streak}</span>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Days active streak</span>
                      </div>
                    </div>

                    {/* Day ticks row */}
                    <div className="border-t border-slate-200/80 pt-4 mt-auto">
                      <div className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest">Last 7 Days Logging</div>
                      <div className="flex justify-between gap-1.5">
                        {days.map(d => {
                          const done = h.history.includes(d.date);
                          const isToday = d.date === "2026-06-28";
                          return (
                            <div key={d.date} className="flex flex-col items-center gap-1 flex-1">
                              <span className="text-[8px] font-bold text-slate-400">{d.label}</span>
                              <button
                                onClick={() => toggleHabitDate(h.id, d.date)}
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black transition-all border ${
                                  done 
                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' 
                                    : (isToday ? 'border-indigo-400 text-indigo-600 bg-white hover:bg-indigo-50/55' : 'border-slate-200 text-slate-400 bg-white hover:bg-slate-100')
                                }`}
                              >
                                {done ? "✓" : ""}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab content 4: ProActive AI Coach chat pane */}
        {activeWorkspaceTab === 'coach' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            
            {/* Left Prompt presets panel (4 columns) */}
            <div className="lg:col-span-4 space-y-4 flex flex-col">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4 h-full flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1">
                    <Brain size={14} className="text-indigo-600" /> AI Coach Diagnostics
                  </h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    The Coach analyzes your work profiles, active habits, and task deadlines dynamically to customize advice. Use rapid-focus chips below to test advice paths.
                  </p>
                </div>

                <div className="space-y-2 mt-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Interactive presets</span>
                  {COACH_PROMPTS.map((p, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setChatInput(p.text);
                        // Trigger immediate dispatch
                        setTimeout(() => handleSendCoachMsg(p.text), 100);
                      }}
                      className="w-full text-left px-3.5 py-2 bg-white border border-slate-200 hover:border-indigo-500 rounded-lg text-xs font-semibold text-slate-700 hover:text-indigo-600 transition-all flex items-center justify-between group"
                    >
                      <span>{p.title}</span>
                      <ChevronRight size={12} className="text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  ))}
                </div>

                <div className="border-t border-slate-200/80 pt-4 mt-6">
                  <button
                    onClick={clearChat}
                    className="w-full py-1.5 border border-dashed border-slate-300 hover:border-slate-400 text-slate-500 hover:text-slate-700 text-xs rounded-lg font-bold transition-all"
                  >
                    Clear Chat Logs
                  </button>
                </div>
              </div>
            </div>

            {/* Chat Frame (8 columns) */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-[420px] shadow-sm">
              <div className="bg-slate-900 border-b border-slate-800 p-4 flex justify-between items-center text-white">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold tracking-wide">PROACTIVE COACH CHANNEL</span>
                </div>
                <span className="text-[9px] bg-slate-800 border border-slate-700 text-slate-400 px-2 py-0.5 rounded font-mono uppercase">gemini-3.5-flash</span>
              </div>

              {/* Chat log view */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-950/20">
                {chatMessages.map(msg => (
                  <div 
                    key={msg.id}
                    className={`flex flex-col max-w-[85%] ${msg.sender === "user" ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                  >
                    <div className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      msg.sender === "user" 
                        ? 'bg-indigo-600 text-white rounded-tr-none shadow-sm' 
                        : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow-xs'
                    }`}>
                      {msg.text}
                    </div>
                    <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{msg.timestamp}</span>
                  </div>
                ))}
                
                {isCoachLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 p-2 italic mr-auto">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
                    <span>AI Coach writing strategies...</span>
                  </div>
                )}
              </div>

              {/* Chat Input controls */}
              <div className="p-3 border-t border-slate-200 bg-slate-50 flex gap-2">
                <input
                  type="text"
                  placeholder="Ask for feedback (e.g., Explain pomodoro techniques...)"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSendCoachMsg()}
                  className="flex-1 text-xs px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={() => handleSendCoachMsg()}
                  disabled={isCoachLoading || !chatInput.trim()}
                  className="p-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg shadow transition-colors shrink-0"
                >
                  <Send size={15} />
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Tab content 5: Productivity Analytics */}
        {activeWorkspaceTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch animate-fadeIn">
            
            {/* Visual SVG Completion Rate Chart (8 Columns) */}
            <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h5 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-1">Task Completion Velocity</h5>
                <p className="text-[11px] text-slate-500 mb-4">Historical tracking of task completion count trends over the last 6 days.</p>
              </div>

              {/* Custom SVG line Chart */}
              <div className="h-64 w-full relative bg-white border border-slate-200/80 rounded-lg p-4 flex flex-col justify-between shadow-xs">
                {/* SVG Graph rendering */}
                <div className="flex-1 relative">
                  <svg className="w-full h-full" viewBox="0 0 500 150" preserveAspectRatio="none">
                    {/* Grid lines */}
                    <line x1="0" y1="30" x2="500" y2="30" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="0" y1="70" x2="500" y2="70" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="0" y1="110" x2="500" y2="110" stroke="#f1f5f9" strokeWidth="1" />
                    
                    {/* Glowing Area under path */}
                    <path
                      d="M 20 130 Q 100 110 180 80 T 340 50 T 480 20 L 480 140 L 20 140 Z"
                      fill="url(#indigoGrad)"
                      opacity="0.15"
                    />

                    {/* SVG Line path */}
                    <path
                      d="M 20 130 Q 100 110 180 80 T 340 50 T 480 20"
                      fill="none"
                      stroke="#4f46e5"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {/* SVG Gradient declaration */}
                    <defs>
                      <linearGradient id="indigoGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#6366f1" />
                        <stop offset="100%" stopColor="#ffffff" />
                      </linearGradient>
                    </defs>

                    {/* Node points */}
                    <circle cx="20" cy="130" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.5" />
                    <circle cx="100" cy="113" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.5" />
                    <circle cx="180" cy="80" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.5" />
                    <circle cx="260" cy="62" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.5" />
                    <circle cx="340" cy="50" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.5" />
                    <circle cx="420" cy="35" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.5" />
                    <circle cx="480" cy="20" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.5" />
                  </svg>
                </div>

                {/* X Axis Labels */}
                <div className="flex justify-between items-center text-[9px] text-slate-400 font-bold mt-2 pt-2 border-t border-slate-100">
                  <span>Mon (22nd)</span>
                  <span>Tue (23rd)</span>
                  <span>Wed (24th)</span>
                  <span>Thu (25th)</span>
                  <span>Fri (26th)</span>
                  <span>Sat (27th)</span>
                  <span>Sun (Today)</span>
                </div>
              </div>
            </div>

            {/* Quick stats grid bento (4 Columns) */}
            <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">
              
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-white flex-1 flex flex-col justify-between shadow-md">
                <div>
                  <h6 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-1">Completed Rate</h6>
                  <p className="text-xs text-slate-400">Total processed actions ratio.</p>
                </div>
                <div className="my-4">
                  <div className="text-4xl font-black text-white">
                    {tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0}%
                  </div>
                  <div className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 mt-1">
                    <CheckCircle2 size={11} /> +12% increase since yesterday
                  </div>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="h-1.5 bg-indigo-500 rounded-full" 
                    style={{ width: `${tasks.length > 0 ? (completedTasksCount / tasks.length) * 100 : 0}%` }} 
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h6 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Active Streaks</h6>
                  <p className="text-xs text-slate-600">Continuous routine success days.</p>
                </div>
                <div className="my-3 flex items-baseline gap-2">
                  <span className="text-4xl font-black text-indigo-600">{maxStreak}</span>
                  <span className="text-xs font-semibold text-slate-500">Days consistent</span>
                </div>
                <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                  <Activity size={12} className="text-indigo-600" /> Grounded in daily wellness habit loops.
                </div>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* 6. MODAL: AI Automatic Scheduler Options Selection */}
      {isScheduling || (suggestedSlots.length > 0 && schedulingTask) ? (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-scaleUp space-y-5">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <span className="px-2 py-0.5 text-[9px] font-black bg-indigo-500/20 text-indigo-400 rounded border border-indigo-500/30 uppercase tracking-widest">AI Scheduler Slot Engine</span>
                <h4 className="text-base font-black text-white mt-1.5">Recommended Slots: {schedulingTask?.title}</h4>
              </div>
              <button 
                onClick={() => { setSchedulingTask(null); setSuggestedSlots([]); }}
                className="text-slate-500 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {isScheduling ? (
              <div className="py-8 text-center space-y-3">
                <RefreshCw size={28} className="animate-spin text-indigo-500 mx-auto" />
                <p className="text-xs text-slate-400">Gemini model is scanning calendar load density and working hours guidelines...</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">Select the best estimated time window. The AI selected these based on user historical cognitive scores and current gap schedules:</p>
                
                <div className="space-y-2.5">
                  {suggestedSlots.map((slot, idx) => (
                    <div 
                      key={idx}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 hover:border-indigo-500 hover:bg-slate-900/40 transition-all flex justify-between items-center group cursor-pointer"
                      onClick={() => applyScheduledSlot(slot)}
                    >
                      <div className="space-y-1.5 flex-1 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-white">{slot.startTime} - {slot.endTime}</span>
                          <span className="px-1.5 py-0.2 text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded font-bold uppercase tracking-wider">
                            Match: {slot.suitability}
                          </span>
                        </div>
                        <div className="text-[10px] font-bold text-slate-400">{slot.label}</div>
                        <p className="text-[11px] text-slate-300 leading-normal">{slot.reason}</p>
                      </div>
                      <button
                        className="p-1.5 bg-indigo-600 group-hover:bg-indigo-700 text-white rounded-lg opacity-80 group-hover:opacity-100 transition-all text-xs font-bold"
                      >
                        Book
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* 7. MODAL: AI Proactive Smart Rescheduling Alert */}
      {isReschedulingOverdue && reschedulePlans.length > 0 && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-xl w-full p-6 shadow-2xl animate-scaleUp space-y-5">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <span className="px-2.5 py-0.5 text-[9px] font-black bg-amber-500/20 text-amber-400 rounded border border-amber-500/30 uppercase tracking-widest">Smart Rescheduling Assistant</span>
                <h4 className="text-base font-black text-white mt-1.5">Overdue Tasks Realignment Plan</h4>
              </div>
              <button 
                onClick={() => { setIsReschedulingOverdue(false); setReschedulePlans([]); }}
                className="text-slate-500 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-400">The AI Coach detected deadline collisions. Here is the proposed non-conflicting plan to adjust your calendar layout:</p>
              
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {reschedulePlans.map((plan, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between items-start">
                      <h5 className="text-xs font-bold text-white">{plan.taskTitle}</h5>
                      <span className="text-[9px] font-mono text-red-400 bg-red-950/40 px-2 py-0.5 rounded border border-red-900/30">Missed Deadline</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-900 p-2 rounded border border-slate-800">
                      <div>
                        <span className="text-slate-500 block font-bold uppercase tracking-widest text-[8px]">Original Due</span>
                        <span className="text-slate-300 font-semibold">{plan.originalDue}</span>
                      </div>
                      <div>
                        <span className="text-indigo-400 block font-bold uppercase tracking-widest text-[8px]">New Slot Recommendation</span>
                        <span className="text-indigo-300 font-bold">{plan.recommendedTime} ({plan.recommendedSlot})</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-300 leading-relaxed italic pt-1 flex items-start gap-1">
                      <Sparkles size={11} className="text-indigo-400 shrink-0 mt-0.5" />
                      {plan.reasoning}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  onClick={() => { setIsReschedulingOverdue(false); setReschedulePlans([]); }}
                  className="px-4 py-2 hover:bg-slate-800 text-slate-300 text-xs font-bold rounded-lg transition-colors"
                >
                  Reject Proposal
                </button>
                <button
                  onClick={applyReschedulePlans}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-md shadow-indigo-900/40 transition-colors"
                >
                  Accept & Re-Align Timeline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
