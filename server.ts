import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory Task storage
let tasks = [
  {
    id: "task-1",
    title: "Draft Q3 Engineering Plan",
    description: "Write up the primary objectives, key results, and resource allocations for the upcoming quarter. Needs review by Sarah before submission.",
    priority: "High",
    status: "Pending",
    dueDate: new Date(Date.now() + 86400000).toISOString(),
    durationMinutes: 90,
    tags: ["Planning", "Q3"],
    category: "Work"
  },
  {
    id: "task-2",
    title: "Complete AWS Certification Module 4",
    description: "Review IAM policies, VPC peering, and complete the practice quiz.",
    priority: "Medium",
    status: "Pending",
    dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
    durationMinutes: 120,
    tags: ["Learning", "AWS"],
    category: "Personal"
  },
  {
    id: "task-3",
    title: "Review PR #428 - Dashboard UI",
    description: "Check the new metrics cards and ensure the chart animations are smooth. Verify accessibility.",
    priority: "High",
    status: "Completed",
    dueDate: new Date(Date.now() - 86400000).toISOString(),
    durationMinutes: 45,
    tags: ["Code Review"],
    category: "Work",
    completionPercentage: 100
  }
];

// Tasks API Endpoints
app.get("/api/tasks", (req, res) => {
  res.json({ tasks });
});

app.post("/api/tasks", (req, res) => {
  const newTask = {
    ...req.body,
    id: `task-${Date.now()}-${Math.random().toString(36).substring(2,9)}`,
  };
  tasks.push(newTask);
  res.status(201).json({ task: newTask });
});

app.put("/api/tasks/:id", (req, res) => {
  const index = tasks.findIndex(t => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: "Task not found" });
  }
  tasks[index] = { ...tasks[index], ...req.body };
  res.json({ task: tasks[index] });
});

app.delete("/api/tasks/:id", (req, res) => {
  tasks = tasks.filter(t => t.id !== req.params.id);
  res.json({ success: true });
});

// Helper to get Gemini client
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// 1. AI Prioritization Endpoint
app.post("/api/gemini/prioritize", async (req, res) => {
  const { tasks } = req.body;
  if (!tasks || !Array.isArray(tasks)) {
    return res.status(400).json({ error: "Invalid tasks input" });
  }

  const ai = getGeminiClient();
  if (!ai) {
    // High-fidelity fallback for smooth hackathon testing when key is not loaded
    console.log("Using Mock AI for Prioritization (Key not configured)");
    const prioritized = tasks.map((task, idx) => {
      // Determine simulated priority based on due dates and keywords
      let priority = "Medium";
      let urgencyScore = 5;
      let impactScore = 5;
      let reasoning = `Highly recommended to focus on this slot. Staggered to prevent cognitive overload.`;

      const titleLower = (task.title || "").toLowerCase();
      if (titleLower.includes("exam") || titleLower.includes("deadline") || titleLower.includes("submit") || titleLower.includes("urgent")) {
        priority = "High";
        urgencyScore = 9;
        impactScore = 8;
        reasoning = `This task contains urgent keywords and has critical deadline constraints. Highly impactful.`;
      } else if (titleLower.includes("gym") || titleLower.includes("read") || titleLower.includes("sleep")) {
        priority = "Low";
        urgencyScore = 3;
        impactScore = 4;
        reasoning = `Routine wellness activity. Best scheduled as a low-cognitive transition task.`;
      } else {
        urgencyScore = Math.min(9, Math.max(1, 10 - idx * 2));
        impactScore = Math.min(9, Math.max(1, 4 + idx));
        priority = urgencyScore + impactScore > 13 ? "High" : (urgencyScore + impactScore > 8 ? "Medium" : "Low");
        reasoning = `AI analyzed task dependency. Balances your daily energy curve with upcoming deadline safety.`;
      }

      return {
        ...task,
        priority,
        score: urgencyScore * 0.6 + impactScore * 0.4,
        reasoning
      };
    });
    // Sort by priority (High, then Medium, then Low) and score descending
    prioritized.sort((a, b) => {
      const pMap: Record<string, number> = { High: 3, Medium: 2, Low: 1 };
      if (pMap[a.priority] !== pMap[b.priority]) {
        return pMap[b.priority] - pMap[a.priority];
      }
      return b.score - a.score;
    });
    return res.json({ tasks: prioritized, mode: "mocked" });
  }

  try {
    const prompt = `Analyze and prioritize the following user tasks:
${JSON.stringify(tasks, null, 2)}

Provide a prioritized list. For each task, assign a 'priority' (High, Medium, or Low), a 'score' (1-10 priority ranking based on EisenHower Matrix of urgency and impact), and a strategic 'reasoning' (1 sentence explaining why it is prioritized this way, focusing on deadline safety and cognitive workload).

Return the response STRICTLY as a JSON array matching the Schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  dueDate: { type: Type.STRING },
                  priority: { type: Type.STRING, description: "High, Medium, or Low" },
                  score: { type: Type.NUMBER, description: "A score from 1.0 to 10.0" },
                  reasoning: { type: Type.STRING }
                },
                required: ["id", "title", "priority", "score", "reasoning"]
              }
            }
          },
          required: ["tasks"]
        }
      }
    });

    const result = JSON.parse(response.text || '{"tasks":[]}');
    return res.json({ tasks: result.tasks, mode: "real" });
  } catch (error: any) {
    console.error("Gemini prioritization failed, returning fallback:", error);
    return res.status(500).json({ error: error.message });
  }
});

// 2. AI Scheduling Endpoint
app.post("/api/gemini/schedule", async (req, res) => {
  const { task, calendarEvents, workingHours } = req.body;
  if (!task) {
    return res.status(400).json({ error: "Task is required for scheduling" });
  }

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Scheduling");
    // Return mock suggested slots
    const options = [
      {
        startTime: "09:00",
        endTime: "10:30",
        label: "Morning Focus Window",
        reason: "Best for high-cognitive work. Your analytical energy peaks around this time.",
        suitability: "High (94%)"
      },
      {
        startTime: "14:00",
        endTime: "15:30",
        label: "Mid-Afternoon Sprint",
        reason: "Good secondary slot. Perfect to knock this out before the end-of-day rush.",
        suitability: "Medium (78%)"
      },
      {
        startTime: "16:00",
        endTime: "17:00",
        label: "Low Cognitive Cleanup",
        reason: "Useful for administrative work or simple tasks when fatigue sets in.",
        suitability: "Low (52%)"
      }
    ];
    return res.json({ suggestions: options, mode: "mocked" });
  }

  try {
    const prompt = `Given the task:
${JSON.stringify(task, null, 2)}

And the user's current scheduled events on this day:
${JSON.stringify(calendarEvents || [], null, 2)}

Working hours guidelines: ${JSON.stringify(workingHours || { start: "09:00", end: "17:00" })}

Recommend the top 3 best available time slots for this task today.
For each option, provide:
1. 'startTime' (HH:MM format)
2. 'endTime' (HH:MM format)
3. 'label' (e.g., 'Morning Focus Window', 'Afternoon Wrap-up')
4. 'reason' (Explaining why this slot matches the task's complexity, deadlines, and user energy curves)
5. 'suitability' (Percentage matching, e.g., 'High (90%)')

Return the response as a JSON object with a 'suggestions' array matching this schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  startTime: { type: Type.STRING },
                  endTime: { type: Type.STRING },
                  label: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  suitability: { type: Type.STRING }
                },
                required: ["startTime", "endTime", "label", "reason", "suitability"]
              }
            }
          },
          required: ["suggestions"]
        }
      }
    });

    const result = JSON.parse(response.text || '{"suggestions":[]}');
    return res.json({ suggestions: result.suggestions, mode: "real" });
  } catch (error: any) {
    console.error("Gemini scheduling failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// 3. AI Task Breakdown Endpoint
app.post("/api/gemini/breakdown", async (req, res) => {
  const { title, description } = req.body;
  if (!title) {
    return res.status(400).json({ error: "Task title is required" });
  }

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Task Breakdown");
    const subtasks = [
      { title: "Research & Outline Core Specs", duration: "30m", order: 1, desc: "Gather guidelines, analyze constraints, and draft an initial outline." },
      { title: "Draft First Working Implementation", duration: "45m", order: 2, desc: "Write primary modules, draft components, and check functionality." },
      { title: "Refine Design & Styling Details", duration: "30m", order: 3, desc: "Add polished colors, spacing, shadows, and smooth transitions." },
      { title: "Integrate Verification & Polish", duration: "15m", order: 4, desc: "Test edge cases, double check compiler errors, and run final checks." }
    ];
    return res.json({ subtasks, mode: "mocked" });
  }

  try {
    const prompt = `Break down the following complex task into 3 to 5 clear, actionable, linear subtasks:
Task Title: ${title}
Task Description: ${description || "No description provided"}

For each subtask, provide:
1. 'title' (Clear action phrase)
2. 'duration' (Estimated time, e.g. '30m', '1h')
3. 'order' (Integer sequence, starting at 1)
4. 'desc' (Brief, 1-sentence action details)

Return response as JSON object with a 'subtasks' array.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subtasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  order: { type: Type.INTEGER },
                  desc: { type: Type.STRING }
                },
                required: ["title", "duration", "order", "desc"]
              }
            }
          },
          required: ["subtasks"]
        }
      }
    });

    const result = JSON.parse(response.text || '{"subtasks":[]}');
    return res.json({ subtasks: result.subtasks, mode: "real" });
  } catch (error: any) {
    console.error("Gemini breakdown failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// 4. AI Smart Rescheduling Endpoint
app.post("/api/gemini/smart-reschedule", async (req, res) => {
  const { overdueTasks, availableSlots } = req.body;
  if (!overdueTasks || overdueTasks.length === 0) {
    return res.status(400).json({ error: "No overdue tasks to reschedule" });
  }

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Smart Rescheduling");
    const plans = overdueTasks.map((task: any, idx: number) => {
      const slot = (availableSlots && availableSlots[idx]) || { label: "Tomorrow Focus Slot", time: "10:00 - 11:30" };
      return {
        taskId: task.id,
        taskTitle: task.title,
        originalDue: task.dueDate || "Yesterday",
        recommendedTime: slot.time || "10:00 AM",
        recommendedSlot: slot.label || "Morning Focus Window",
        reasoning: "Rescheduled dynamically to prevent collision with upcoming milestone deadlines. Energy level optimal."
      };
    });
    return res.json({ rescheduledPlans: plans, mode: "mocked" });
  }

  try {
    const prompt = `We have overdue/uncompleted tasks that need proactive smart rescheduling:
Overdue Tasks: ${JSON.stringify(overdueTasks, null, 2)}
Upcoming Available Slots: ${JSON.stringify(availableSlots || [], null, 2)}

Construct a smart rescheduling plan. Match each overdue task to a recommended upcoming slot.
Provide a clear plan with:
1. 'taskId' (matching input task ID)
2. 'taskTitle' (matching input task title)
3. 'originalDue' (original due date)
4. 'recommendedTime' (suggested time window)
5. 'recommendedSlot' (name of slot)
6. 'reasoning' (Brief explanation of why this avoids collision, balances work, or handles dependency)

Return the response as a JSON object with a 'rescheduledPlans' array.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            rescheduledPlans: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  taskId: { type: Type.STRING },
                  taskTitle: { type: Type.STRING },
                  originalDue: { type: Type.STRING },
                  recommendedTime: { type: Type.STRING },
                  recommendedSlot: { type: Type.STRING },
                  reasoning: { type: Type.STRING }
                },
                required: ["taskId", "taskTitle", "originalDue", "recommendedTime", "recommendedSlot", "reasoning"]
              }
            }
          },
          required: ["rescheduledPlans"]
        }
      }
    });

    const result = JSON.parse(response.text || '{"rescheduledPlans":[]}');
    return res.json({ rescheduledPlans: result.rescheduledPlans, mode: "real" });
  } catch (error: any) {
    console.error("Gemini smart reschedule failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Expert Productivity Coach Endpoint
app.post("/api/gemini/expert-coach", async (req, res) => {
  const {
    task,
    deadline,
    importance,
    estimatedTime,
    calendarAvailability,
    productivityPattern
  } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Expert Coach");
    return res.json({
      "Priority Score": 8.5,
      "Urgency": "High",
      "Reason": "Mock reason: based on deadline and importance.",
      "Recommended Start Time": "09:00",
      "Recommended Finish Time": "10:30",
      "Estimated Risk": "Moderate",
      "Recommendations": "Focus completely in the morning."
    });
  }

  try {
    const prompt = `You are an expert productivity coach.
Input:
Task: ${task}
Deadline: ${deadline}
Importance: ${importance}
Estimated Time: ${estimatedTime}
Calendar Availability: ${JSON.stringify(calendarAvailability)}
User Productivity Pattern: ${productivityPattern}

Output JSON with the following keys:
- Priority Score (number)
- Urgency (string)
- Reason (string)
- Recommended Start Time (string)
- Recommended Finish Time (string)
- Estimated Risk (string)
- Recommendations (string)

Only return JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "Priority Score": { type: Type.NUMBER },
            "Urgency": { type: Type.STRING },
            "Reason": { type: Type.STRING },
            "Recommended Start Time": { type: Type.STRING },
            "Recommended Finish Time": { type: Type.STRING },
            "Estimated Risk": { type: Type.STRING },
            "Recommendations": { type: Type.STRING }
          },
          required: [
            "Priority Score",
            "Urgency",
            "Reason",
            "Recommended Start Time",
            "Recommended Finish Time",
            "Estimated Risk",
            "Recommendations"
          ]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return res.json(result);
  } catch (error: any) {
    console.error("Gemini expert coach failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Task Breakdown Endpoint
app.post("/api/gemini/breakdown", async (req, res) => {
  const { task } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Task Breakdown");
    return res.json({
      subtasks: [
        { name: "Mock Subtask 1", durationMinutes: 30, order: 1 },
        { name: "Mock Subtask 2", durationMinutes: 45, order: 2 }
      ],
      suggestedBreaks: ["Take a 5 minute break after Mock Subtask 1"],
      totalEstimatedMinutes: 75
    });
  }

  try {
    const prompt = `Break the following task into subtasks.
Estimate duration.
Arrange in logical order.
Suggest breaks.

Task:
${task}

Output JSON with the following keys:
- subtasks (array of objects with "name" (string), "durationMinutes" (number), "order" (number))
- suggestedBreaks (array of strings)
- totalEstimatedMinutes (number)

Only return JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "subtasks": {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  "name": { type: Type.STRING },
                  "durationMinutes": { type: Type.NUMBER },
                  "order": { type: Type.NUMBER }
                },
                required: ["name", "durationMinutes", "order"]
              }
            },
            "suggestedBreaks": {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            "totalEstimatedMinutes": { type: Type.NUMBER }
          },
          required: ["subtasks", "suggestedBreaks", "totalEstimatedMinutes"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return res.json(result);
  } catch (error: any) {
    console.error("Gemini breakdown failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Optimal Schedule Endpoint
app.post("/api/gemini/schedule", async (req, res) => {
  const { tasks, deadlines, calendarEvents, workingHours, energyLevel, habits } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Optimal Schedule");
    return res.json({
      "Time Blocks": [
        { time: "09:00 - 10:30", activity: "Deep Work: Project Alpha" },
        { time: "10:30 - 10:45", activity: "Break" },
        { time: "10:45 - 12:00", activity: "Habits & Emails" }
      ],
      "Priority": ["Project Alpha", "Emails"],
      "Breaks": ["10:30 - 10:45", "12:00 - 13:00"],
      "Deep Work Sessions": ["09:00 - 10:30"]
    });
  }

  try {
    const prompt = `Create an optimal schedule.
Input:
Tasks: ${JSON.stringify(tasks)}
Deadlines: ${JSON.stringify(deadlines)}
Calendar Events: ${JSON.stringify(calendarEvents)}
Working Hours: ${workingHours}
Energy Level: ${energyLevel}
Habits: ${JSON.stringify(habits)}

Output JSON with the following keys:
- Time Blocks (array of objects with "time" (string), "activity" (string))
- Priority (array of strings)
- Breaks (array of strings)
- Deep Work Sessions (array of strings)

Only return JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "Time Blocks": {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  "time": { type: Type.STRING },
                  "activity": { type: Type.STRING }
                },
                required: ["time", "activity"]
              }
            },
            "Priority": {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            "Breaks": {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            "Deep Work Sessions": {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["Time Blocks", "Priority", "Breaks", "Deep Work Sessions"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return res.json(result);
  } catch (error: any) {
    console.error("Gemini schedule failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Productivity Analysis Endpoint
app.post("/api/gemini/analyze-productivity", async (req, res) => {
  const { tasks, habits } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Productivity Analysis");
    return res.json({
      "Achievements": ["Completed 3 tasks.", "Kept up with morning routine."],
      "Weaknesses": ["Procrastinated in the afternoon.", "Did not finish high-priority task."],
      "Suggestions": ["Take a short break before starting deep work.", "Use the Pomodoro technique."],
      "Tomorrow's Plan": ["Focus on the high-priority task first thing in the morning."],
      "Motivational Message": "Great job today! You're making progress. Keep it up!",
      "Burnout Risk": "Low"
    });
  }

  try {
    const prompt = `Analyze today's productivity.
Input:
Tasks: ${JSON.stringify(tasks)}
Habits: ${JSON.stringify(habits)}

Provide:
Achievements
Weaknesses
Suggestions
Tomorrow's Plan
Motivational Message
Burnout Risk

Output JSON with the following keys:
- Achievements (array of strings)
- Weaknesses (array of strings)
- Suggestions (array of strings)
- Tomorrow's Plan (array of strings)
- Motivational Message (string)
- Burnout Risk (string)

Only return JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "Achievements": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Weaknesses": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Suggestions": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Tomorrow's Plan": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Motivational Message": { type: Type.STRING },
            "Burnout Risk": { type: Type.STRING }
          },
          required: [
            "Achievements",
            "Weaknesses",
            "Suggestions",
            "Tomorrow's Plan",
            "Motivational Message",
            "Burnout Risk"
          ]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return res.json(result);
  } catch (error: any) {
    console.error("Gemini analysis failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Context-Aware Reminders Endpoint
app.post("/api/gemini/reminders", async (req, res) => {
  const { tasks, currentTime } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Reminders");
    return res.json({
      reminders: [
        {
          task: "Sample Task",
          reminderMessage: "You should start this task now because your focus is peaking and the deadline is approaching.",
          urgencyLevel: "High"
        }
      ]
    });
  }

  try {
    const prompt = `Generate context-aware reminders for the following tasks based on the current time.
Avoid generic reminders. The reminder should explain WHY the user should start now.

Input:
Tasks: ${JSON.stringify(tasks)}
Current Time: ${currentTime}

Output JSON with the following keys:
- reminders (array of objects with "task" (string), "reminderMessage" (string), "urgencyLevel" (string))

Only return JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "reminders": {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  "task": { type: Type.STRING },
                  "reminderMessage": { type: Type.STRING },
                  "urgencyLevel": { type: Type.STRING }
                },
                required: ["task", "reminderMessage", "urgencyLevel"]
              }
            }
          },
          required: ["reminders"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return res.json(result);
  } catch (error: any) {
    console.error("Gemini reminders failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Analyze Schedule Endpoint
app.post("/api/gemini/analyze-schedule", async (req, res) => {
  const { schedule } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Schedule Analysis");
    return res.json({
      "Breaks": ["Consider adding a 15 min break at 11am.", "Step away from the screen for 5 mins in the afternoon."],
      "Task Rescheduling": ["Move low priority tasks to tomorrow."],
      "Sleep Improvement": ["Stop working at least 1 hour before bed."],
      "Work-Life Balance": ["Schedule 30 mins for a hobby."],
      "Burnout Detected": false
    });
  }

  try {
    const prompt = `Analyze the schedule.
Detect burnout.
Input:
Schedule: ${JSON.stringify(schedule)}

Suggest:
Breaks
Task Rescheduling
Sleep Improvement
Work-Life Balance

Output JSON with the following keys:
- Breaks (array of strings)
- Task Rescheduling (array of strings)
- Sleep Improvement (array of strings)
- Work-Life Balance (array of strings)
- Burnout Detected (boolean)

Only return JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "Breaks": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Task Rescheduling": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Sleep Improvement": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Work-Life Balance": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Burnout Detected": { type: Type.BOOLEAN }
          },
          required: [
            "Breaks",
            "Task Rescheduling",
            "Sleep Improvement",
            "Work-Life Balance",
            "Burnout Detected"
          ]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return res.json(result);
  } catch (error: any) {
    console.error("Gemini schedule analysis failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Recovery Plan Endpoint
app.post("/api/gemini/recovery-plan", async (req, res) => {
  const { missedTask, remainingTasks, availableTime } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Recovery Plan");
    return res.json({
      "Recovery Plan": "Break down the missed task into smaller chunks and tackle them first.",
      "Redistributed Work": ["Missed Task Part 1", "Remaining Task 1", "Missed Task Part 2"],
      "Realistic Schedule": ["09:00 - Missed Task Part 1", "10:00 - Remaining Task 1", "11:00 - Missed Task Part 2"]
    });
  }

  try {
    const prompt = `The user missed today's task.
Generate a recovery plan.
Redistribute remaining work.
Suggest a realistic schedule.

Input:
Missed Task: ${JSON.stringify(missedTask)}
Remaining Tasks: ${JSON.stringify(remainingTasks)}
Available Time: ${availableTime}

Output JSON with the following keys:
- Recovery Plan (string)
- Redistributed Work (array of strings)
- Realistic Schedule (array of strings)

Only return JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "Recovery Plan": { type: Type.STRING },
            "Redistributed Work": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Realistic Schedule": { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: [
            "Recovery Plan",
            "Redistributed Work",
            "Realistic Schedule"
          ]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return res.json(result);
  } catch (error: any) {
    console.error("Gemini recovery plan failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Analytics Recommendations Endpoint
app.post("/api/gemini/analytics-recommendations", async (req, res) => {
  const { metrics } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for Analytics Recommendations");
    return res.json({
      "Insights": ["You have been consistently hitting your focus hours.", "Deadline success rate is high, keep it up!"],
      "Improvements": ["Try to maintain habit streaks on weekends.", "Increase focus hours on Wednesdays."],
      "Summary": "Overall, a very productive week. Minor adjustments can lead to better consistency."
    });
  }

  try {
    const prompt = `Generate productivity analytics recommendations based on the following weekly metrics.
Input:
Metrics: ${JSON.stringify(metrics)}

Provide:
Insights (positive trends)
Improvements (areas to work on)
Summary (overall verdict)

Output JSON with the following keys:
- Insights (array of strings)
- Improvements (array of strings)
- Summary (string)

Only return JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "Insights": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Improvements": { type: Type.ARRAY, items: { type: Type.STRING } },
            "Summary": { type: Type.STRING }
          },
          required: ["Insights", "Improvements", "Summary"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return res.json(result);
  } catch (error: any) {
    console.error("Gemini analytics failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// 5. AI Coach Endpoint
app.post("/api/gemini/coach", async (req, res) => {
  const { messages, currentStats } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Chat messages are required" });
  }

  const ai = getGeminiClient();
  if (!ai) {
    console.log("Using Mock AI for AI Coach");
    const lastMsg = messages[messages.length - 1]?.text || "";
    let reply = "Hello! I am your ProActive Coach. Let's look at your day. You have 3 pending tasks, and your habit consistency is at 85%. What is holding you back from focus today?";
    
    const lastMsgLower = lastMsg.toLowerCase();
    if (lastMsgLower.includes("procrastinate") || lastMsgLower.includes("lazy") || lastMsgLower.includes("tired")) {
      reply = "Procrastination is often emotional regulation, not laziness. Break down the task into a single 5-minute step. Can you commit to just opening the document and typing one line? That builds the momentum you need!";
    } else if (lastMsgLower.includes("busy") || lastMsgLower.includes("overwhelmed")) {
      reply = "When overwhelmed, we must aggressively cut down scope. Use the EisenHower prioritizer tab in your panel right now to find the ONE task that has the highest urgency. Let's do that first, and reschedule the others.";
    } else if (lastMsgLower.includes("thank") || lastMsgLower.includes("great")) {
      reply = "You're very welcome! Keep up the incredible momentum. Let's conquer those tasks on time today!";
    }
    
    return res.json({ response: reply, mode: "mocked" });
  }

  try {
    // Format conversation history for Gemini
    const systemPrompt = `You are an elite, supportive, and action-oriented productivity coach called "ProActive Coach".
Your mission is to help users conquer procrastination, plan schedules, stick to daily habits, and organize life logically.
Your feedback must be concise, encouraging, grounded in neurological productivity science (e.g. dopamine pacing, temporal discounting, friction reduction), and conversational.
The user's current stats are: ${JSON.stringify(currentStats || { tasksCompletedToday: 2, currentStreak: 5, activeHabitsCount: 3 })}.`;

    const chatParts = messages.map(msg => ({
      role: msg.sender === "user" ? "user" : "model",
      parts: [{ text: msg.text }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { role: "user", parts: [{ text: "Hello, coach! Let's start." }] },
        ...chatParts
      ],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      }
    });

    return res.json({ response: response.text, mode: "real" });
  } catch (error: any) {
    console.error("Gemini Coach failed:", error);
    return res.status(500).json({ error: error.message });
  }
});

// Serve static assets or mount Vite dev server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Vite is running in Development mode");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving production static assets");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
