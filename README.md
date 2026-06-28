# Proactive AI Companion

A production-ready AI Productivity Assistant designed to proactively help users plan, prioritize, schedule, and complete tasks before deadlines are missed.

## Features

- **Authentication:** Secure user login via Firebase Auth.
- **Dashboard:** Centralized hub for daily overview, quick add, and AI reminders.
- **AI Task Prioritization:** Context-aware task sorting using Gemini API.
- **AI Schedule Generation:** Auto-blocking tasks into a daily timeline.
- **Smart Rescheduling & Recovery:** AI-driven recovery plans when tasks are missed or overdue.
- **Productivity Analytics:** Deep insights into focus hours, task completion, and habit streaks.
- **AI Coach:** Context-aware chatbot offering motivational and strategic productivity advice.
- **Burnout Detection:** Schedule analysis that detects high-stress patterns and suggests breaks.
- **Calendar Sync:** Integration with Google Calendar API (demonstrated in Spring Boot mock module).
- **Dark Mode / Premium UI:** Modern, responsive design using TailwindCSS and Lucide React.

## Architecture

This project is built using a modern full-stack TypeScript architecture:
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Recharts, and Lucide React.
- **Backend:** Express (Node.js) acting as an API gateway and static file server.
- **AI Engine:** Google Gen AI SDK (`@google/genai`) integrating with Gemini 3.5 Flash for rapid, structured AI reasoning.
- **Database:** Firebase Firestore (for client-side/server-side state persistence) and mock integrations.
- *(Note: The hackathon documentation references a Spring Boot module, which is documented in `/src/data/springBootCode.ts` and `DEPLOYMENT.md` for team reference, but this repository contains the full-stack Node.js reference implementation.)*

## Incremental Breakdown

### 1. Folder Structure
- `/src/components`: Reusable UI elements (cards, buttons, icons).
- `/src/pages`: Top-level route components (Dashboard, Tasks, Calendar, Analytics).
- `/src/hooks`: Custom React hooks (`useProactiveData` for state management).
- `/src/data`: Mock data and architectural hackathon documents.
- `/server.ts`: The Express backend entry point that handles all `/api/gemini/*` endpoints.

### 2. Database Schema (Firestore)
- **Users Collection:** `{ uid, email, preferences, createdAt }`
- **Tasks Collection:** `{ title, description, estimatedHours, priority, status, dueDate, scheduledTime }`
- **Habits Collection:** `{ title, frequency, currentStreak, bestStreak }`

### 3. Backend (Express API)
Located in `server.ts`. It provides several AI endpoints:
- `POST /api/gemini/prioritize`
- `POST /api/gemini/schedule`
- `POST /api/gemini/reminders`
- `POST /api/gemini/analyze-schedule`
- `POST /api/gemini/recovery-plan`
- `POST /api/gemini/analytics-recommendations`
- `POST /api/gemini/coach`

### 4. Frontend (React)
Powered by Vite and styled with Tailwind CSS. It uses React Router for navigation (`/`, `/tasks`, `/calendar`, `/analytics`, `/docs`). Components communicate with the backend API to hydrate the UI with AI insights.

### 5. AI Prompts
Prompts are defined in `server.ts` and use `responseSchema` to guarantee structured JSON output from the Gemini model. This ensures the React frontend can reliably parse and render the AI responses (e.g., arrays of tasks, strings for recovery plans).

### 6. API Integration
The frontend uses standard `fetch` API calls to the Express backend. The backend securely holds the `GEMINI_API_KEY` and communicates with the `@google/genai` SDK.

### 7. Deployment
Deployable via Docker and Google Cloud Run. See `DEPLOYMENT.md` for Google Cloud Run and GitHub Actions CI/CD instructions.

### 8. Testing
Unit testing can be implemented using Jest and React Testing Library. To ensure build stability, run:
\`\`\`bash
npm run lint
npm run build
\`\`\`

## Getting Started

### Prerequisites
- Node.js (v18+)
- Gemini API Key

### Installation

1. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

2. Set up environment variables:
   Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`:
   \`\`\`env
   GEMINI_API_KEY=your_api_key_here
   \`\`\`

3. Start the development server:
   \`\`\`bash
   npm run dev
   \`\`\`

4. Build for production:
   \`\`\`bash
   npm run build
   npm start
   \`\`\`

## Docker Support

Build and run using Docker:
\`\`\`bash
docker build -t proactive-companion .
docker run -p 3000:3000 -e GEMINI_API_KEY=your_key proactive-companion
\`\`\`
Or use Docker Compose:
\`\`\`bash
docker-compose up --build
\`\`\`
