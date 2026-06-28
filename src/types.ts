export interface SubTask {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
  desc?: string;
}

export interface ScheduledTime {
  startTime: string;
  endTime: string;
  slotLabel: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  status: "Pending" | "In Progress" | "Completed" | "Overdue";
  durationMinutes: number; // Keep this but maybe also have estimatedHours
  estimatedHours?: number;
  priority: "High" | "Medium" | "Low";
  tags?: string[];
  category?: string;
  completionPercentage?: number;
  score?: number;
  reasoning?: string;
  scheduledTime?: ScheduledTime;
  subtasks?: SubTask[];
}

export interface Habit {
  id: string;
  title: string;
  frequency: "Daily" | "Weekly";
  streak: number;
  history: string[]; // Dates in format YYYY-MM-DD
}

export interface ChatMessage {
  id: string;
  sender: "user" | "coach";
  text: string;
  timestamp: string;
}

export interface AISchedulingSuggestion {
  startTime: string;
  endTime: string;
  label: string;
  reason: string;
  suitability: string;
}

export interface AIReschedulePlan {
  taskId: string;
  taskTitle: string;
  originalDue: string;
  recommendedTime: string;
  recommendedSlot: string;
  reasoning: string;
}
