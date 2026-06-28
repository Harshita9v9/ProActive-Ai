import React, { useState, useEffect, createContext, useContext } from 'react';
import { Task, Habit, ChatMessage } from '../types';
import { auth, googleProvider } from '../lib/firebase';
import { 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  signOut,
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';

// Pre-seeded tasks for the hackathon showcase
const INITIAL_TASKS: Task[] = [
  {
    id: "task-1",
    title: "Draft Spring Boot Firestore Controller",
    description: "Implement secure CRUD REST boundaries with virtual-threads performance filters.",
    dueDate: "2026-06-28",
    status: "Pending",
    durationMinutes: 90,
    priority: "High",
    score: 9.2,
    reasoning: "High cognitive core feature. Essential block for database synchronization pipeline.",
    scheduledTime: {
      startTime: "09:00",
      endTime: "10:30",
      slotLabel: "Morning Focus Window"
    },
    subtasks: [
      { id: "sub-1-1", title: "Set up @RestController annotations", duration: "15m", completed: true },
      { id: "sub-1-2", title: "Add Firebase Firestore Admin SDK dependencies", duration: "30m", completed: true },
      { id: "sub-1-3", title: "Construct POST /api/v1/tasks endpoint contract", duration: "45m", completed: false }
    ]
  },
  {
    id: "task-2",
    title: "Verify Security Filter Chain signatures",
    description: "Write integration tests verifying JWT verification utilizing official public JWKs.",
    dueDate: "2026-06-27",
    status: "Overdue",
    durationMinutes: 60,
    priority: "High",
    score: 8.8,
    reasoning: "Critical security requirement. Overdue by 1 day, requires immediate proactive smart rescheduling.",
    subtasks: [
      { id: "sub-2-1", title: "Mock FirebaseAuth validation response", duration: "30m", completed: false },
      { id: "sub-2-2", title: "Assert 401 unauthorized with expired tokens", duration: "30m", completed: false }
    ]
  },
  {
    id: "task-3",
    title: "Build Recharts interactive graphs",
    description: "Design pixel-perfect responsive metrics widgets visualizing weekly completion metrics.",
    dueDate: "2026-06-29",
    status: "Pending",
    durationMinutes: 45,
    priority: "Medium",
    score: 6.4,
    reasoning: "Aesthetic requirement. High impact on product pitch; medium deadline proximity."
  },
  {
    id: "task-4",
    title: "Read reactive-systems whitepaper",
    description: "Analyze backpressure and temporal decoupling rules for massive message streams.",
    dueDate: "2026-07-02",
    status: "Pending",
    durationMinutes: 120,
    priority: "Low",
    score: 3.1,
    reasoning: "Pure exploratory research. Low deadline priority, perfect for post-sprint transitions."
  }
];

const INITIAL_HABITS: Habit[] = [
  {
    id: "habit-1",
    title: "Deep Focus Session (90m)",
    frequency: "Daily",
    streak: 6,
    history: ["2026-06-22", "2026-06-23", "2026-06-24", "2026-06-25", "2026-06-26", "2026-06-27"]
  },
  {
    id: "habit-2",
    title: "Read 10 pages of Technical Docs",
    frequency: "Daily",
    streak: 3,
    history: ["2026-06-25", "2026-06-26", "2026-06-27"]
  },
  {
    id: "habit-3",
    title: "Midday Mobility Stretch (15m)",
    frequency: "Daily",
    streak: 0,
    history: ["2026-06-24", "2026-06-26"] // missed yesterday (27th)
  }
];

const INITIAL_CHAT: ChatMessage[] = [
  {
    id: "chat-1",
    sender: "coach",
    text: "Welcome back! I am your ProActive Coach. I have analyzed your system timeline for today, June 28th. You have 1 overdue critical security task, and an active deep-focus habit streak of 6 days. Let's make today a masterpiece. What is your primary focus block now?",
    timestamp: "11:44 AM"
  }
];

const ProactiveContext = createContext<any>(null);

export function ProactiveProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>([]);

  // Fetch tasks from backend
  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks');
      const data = await res.json();
      setTasks(data.tasks || []);
    } catch (e) {
      console.error("Failed to fetch tasks", e);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const [habits, setHabits] = useState<Habit[]>(() => {
    const saved = localStorage.getItem("proactive_habits");
    return saved ? JSON.parse(saved) : INITIAL_HABITS;
  });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("proactive_chat");
    return saved ? JSON.parse(saved) : INITIAL_CHAT;
  });

  const [authStatus, setAuthStatus] = useState<{
    isAuthenticated: boolean;
    user: { uid: string; email: string | null; displayName: string | null } | null;
  }>(() => {
    const saved = localStorage.getItem("proactive_auth");
    return saved ? JSON.parse(saved) : {
      isAuthenticated: false,
      user: null
    };
  });

  useEffect(() => {
    localStorage.setItem("proactive_auth", JSON.stringify(authStatus));
  }, [authStatus]);

  // Firebase Session Persistence
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        // Here you would typically get the JWT to pass to Spring Boot
        // const token = await firebaseUser.getIdToken();
        
        setAuthStatus({
          isAuthenticated: true,
          user: {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || 'ProActive User'
          }
        });
      } else {
        // Only reset if we were previously logged in via Firebase or we have no mock user
        setAuthStatus(prev => {
          if (prev.isAuthenticated && prev.user?.uid.startsWith('google-')) return prev;
          if (prev.isAuthenticated && prev.user?.uid.startsWith('user-')) return prev;
          return { isAuthenticated: false, user: null };
        });
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem("proactive_habits", JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    localStorage.setItem("proactive_chat", JSON.stringify(chatMessages));
  }, [chatMessages]);

  // Firebase Auth Controls
  const loginWithEmail = async (email: string, pass: string) => {
    if (!import.meta.env.VITE_FIREBASE_API_KEY) {
      // Fallback for demonstration since Firebase isn't provisioned yet
      setAuthStatus({
        isAuthenticated: true,
        user: { uid: `user-${Date.now()}`, email, displayName: email.split('@')[0] }
      });
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (error: any) {
      console.warn("Firebase email login bypassed. Using mock user.", error.message);
      // Fallback for demonstration
      setAuthStatus({
        isAuthenticated: true,
        user: { uid: `user-${Date.now()}`, email, displayName: email.split('@')[0] }
      });
    }
  };

  const loginWithGoogle = async () => {
    if (!import.meta.env.VITE_FIREBASE_API_KEY) {
      // Fallback for demonstration
      setAuthStatus({
        isAuthenticated: true,
        user: { uid: `google-${Date.now()}`, email: "google.user@gmail.com", displayName: "Google User" }
      });
      return;
    }

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.warn("Firebase Google login bypassed. Using mock user.", error.message);
      // Fallback for demonstration
      setAuthStatus({
        isAuthenticated: true,
        user: { uid: `google-${Date.now()}`, email: "google.user@gmail.com", displayName: "Google User" }
      });
    }
  };

  const logout = async () => {
    if (import.meta.env.VITE_FIREBASE_API_KEY) {
      try {
        await signOut(auth);
      } catch (error: any) {
        console.warn("Firebase signout bypassed.", error.message);
      }
    }
    setAuthStatus({ isAuthenticated: false, user: null });
  };

  // Task CRUD operations
  const addTask = async (taskData: Partial<Task>) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
      });
      const data = await res.json();
      setTasks(prev => [data.task, ...prev]);
    } catch (e) {
      console.error("Failed to add task", e);
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch (e) {
      console.error("Failed to delete task", e);
    }
  };

  const toggleTaskStatus = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    const nextStatus = task.status === "Completed" ? "Pending" : "Completed";
    const updated = { ...task, status: nextStatus };
    
    try {
      await fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
      setTasks(prev => prev.map(t => t.id === id ? updated : t));
    } catch (e) {
      console.error("Failed to toggle status", e);
    }
  };

  const updateTask = async (updated: Task) => {
    try {
      await fetch(`/api/tasks/${updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
    } catch (e) {
      console.error("Failed to update task", e);
    }
  };

  const toggleSubtask = async (taskId: string, subtaskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || !task.subtasks) return;
    
    const updatedSubtasks = task.subtasks.map(st => {
      if (st.id === subtaskId) {
        return { ...st, completed: !st.completed };
      }
      return st;
    });
    
    const updatedTask = { ...task, subtasks: updatedSubtasks };
    
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTask)
      });
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
    } catch (e) {
      console.error("Failed to toggle subtask", e);
    }
  };

  // Habit CRUD operations
  const addHabit = (title: string, frequency: "Daily" | "Weekly") => {
    const newHabit: Habit = {
      id: `habit-${Date.now()}`,
      title,
      frequency,
      streak: 0,
      history: []
    };
    setHabits(prev => [...prev, newHabit]);
  };

  const deleteHabit = (id: string) => {
    setHabits(prev => prev.filter(h => h.id !== id));
  };

  const toggleHabitDate = (id: string, dateStr: string) => {
    setHabits(prev => prev.map(h => {
      if (h.id === id) {
        const index = h.history.indexOf(dateStr);
        let nextHistory = [...h.history];
        if (index > -1) {
          nextHistory.splice(index, 1);
        } else {
          nextHistory.push(dateStr);
        }

        // Simple streak recalculator based on continuous dates backward from today (2026-06-28)
        let streak = 0;
        let checkDate = new Date("2026-06-28");
        while (true) {
          const checkStr = checkDate.toISOString().split('T')[0];
          if (nextHistory.includes(checkStr)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }

        return {
          ...h,
          history: nextHistory,
          streak
        };
      }
      return h;
    }));
  };

  // AI chat helpers
  const sendChatMessage = (text: string, responseText: string) => {
    const userMsg: ChatMessage = {
      id: `chat-usr-${Date.now()}`,
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    const coachMsg: ChatMessage = {
      id: `chat-coh-${Date.now() + 1}`,
      sender: "coach",
      text: responseText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatMessages(prev => [...prev, userMsg, coachMsg]);
  };

  const clearChat = () => {
    setChatMessages([
      {
        id: "chat-1",
        sender: "coach",
        text: "Chat history cleared. I'm ready to assist you in designing strategies to beat procrastination and planning your schedules. Ask me anything!",
        timestamp: "Now"
      }
    ]);
  };

  const value = {
    tasks,
    setTasks,
    habits,
    chatMessages,
    authStatus,
    loginWithEmail,
    loginWithGoogle,
    logout,
    addTask,
    deleteTask,
    toggleTaskStatus,
    updateTask,
    toggleSubtask,
    addHabit,
    deleteHabit,
    toggleHabitDate,
    sendChatMessage,
    clearChat
  };

  return (
    <ProactiveContext.Provider value={value}>
      {children}
    </ProactiveContext.Provider>
  );
}

export function useProactiveData() {
  const context = useContext(ProactiveContext);
  if (context === null) {
    throw new Error('useProactiveData must be used within a ProactiveProvider');
  }
  return context;
}

