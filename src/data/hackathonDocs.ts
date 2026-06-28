export interface CodeSnippet {
  fileName: string;
  language: string;
  code: string;
}

export interface DocSection {
  title: string;
  description: string;
  content: string;
  snippets?: CodeSnippet[];
}

export const ARCHITECTURE_SPEC = {
  title: "Complete Architecture Specification",
  overview: "This blueprint details a high-performance, production-quality, enterprise-grade architecture. It leverages Spring Boot 3, Java 21 (for modern thread-level concurrency via Virtual Threads), Firebase Firestore for real-time document storage, Firebase Authentication for secure identity management, and the Google Gemini API (gemini-3.5-flash) for intelligent scheduling, prioritization, and coaching.",
  diagram: `
  ┌────────────────────────────────────────────────────────────────────────────────────────┐
  │                                     CLIENT SIDE                                        │
  │                                                                                        │
  │     ┌────────────────────────────────────────────────────────────────────────────┐     │
  │     │                       React (Vite) + Tailwind CSS                          │     │
  │     └──────┬───────────────────────────────┬───────────────────────────────┬─────┘     │
  │            │ (OAuth / JWT)                 │ (Firestore SDK)               │ (REST API)│
  └────────────┼───────────────────────────────┼───────────────────────────────┼───────────┘
               ▼                               ▼                               ▼
  ┌────────────┼───────────────────────────────┼───────────────────────────────┼───────────┐
  │            ▼                               │                               │           │
  │  ┌───────────────────┐                     │                               ▼           │
  │  │     Firebase      │                     │                     ┌──────────────────┐  │
  │  │  Authentication   │                     │                     │    Cloud Run     │  │
  │  └───────────────────┘                     │                     │  (Spring Boot)   │  │
  │                                            │                     └───┬──────────┬───┘  │
  │                                            │                         │          │      │
  │                                            ▼                         │          │      │
  │                                  ┌───────────────────┐               │          │      │
  │                                  │     Firebase      │◄──────────────┘          │      │
  │                                  │ Firestore DB      │ (Admin SDK)              │      │
  │                                  └───────────────────┘                          ▼      │
  │                                                                       ┌────────────────┐  │
  │                                                                       │   Google AI    │  │
  │                                                                       │   Gemini API   │  │
  │                                                                       └────────────────┘  │
  │                                     CLOUD SERVICE                                      │
  └────────────────────────────────────────────────────────────────────────────────────────┘
  `,
  sections: [
    {
      title: "1. Spring Boot 3 & Java 21 Runtime",
      description: "The core backend is built on Spring Boot 3.4.x and Java 21, optimized for high throughput, scalability, and clean modular structures.",
      content: "We utilize Java 21 Virtual Threads (Project Loom) to achieve high concurrency without the high memory footprint of platform threads. By setting `spring.threads.virtual.enabled=true` in our application configurations, Spring Boot runs all web-request worker threads on top of Virtual Threads, freeing up system bottlenecks during long-running I/O processes (like waiting for Firebase Firestore database transactions or Google Gemini API responses).",
      snippets: [
        {
          fileName: "application.properties",
          language: "properties",
          code: `# Enable Java 21 Virtual Threads
spring.threads.virtual.enabled=true

# Server Configuration
server.port=8080
server.shutdown=graceful

# GCP Firebase / Firestore Integration
spring.cloud.gcp.project-id=proactive-ai-companion
spring.cloud.gcp.firestore.enabled=true

# Google Gemini / AI Client Keys (Loaded from secure secrets manager)
gemini.api.key=\${GEMINI_API_KEY}
`
        },
        {
          fileName: "pom.xml",
          language: "xml",
          code: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0">
    <modelVersion>4.0.0</modelVersion>
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.1</version>
    </parent>
    <groupId>com.proactive</groupId>
    <artifactId>companion</artifactId>
    <version>1.0.0-SNAPSHOT</version>
    <properties>
        <java.version>21</java.version>
        <spring-cloud-gcp.version>5.0.4</spring-cloud-gcp.version>
    </properties>
    <dependencies>
        <!-- Spring Boot Web Starter -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <!-- Firebase Firestore Admin SDK Integration -->
        <dependency>
            <groupId>com.google.firebase</groupId>
            <artifactId>firebase-admin</artifactId>
            <version>9.2.0</version>
        </dependency>
        <!-- Spring Boot Security (JWT Validation for Firebase Auth) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>
        <!-- Lombok to reduce boilerplates -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>
    </dependencies>
</project>`
        }
      ]
    },
    {
      title: "2. Secure Identity Handshake (Firebase Authentication)",
      description: "How identity is secured across the React client, Google Cloud Run backend, and Google Firestore Database.",
      content: "The system utilizes Firebase Authentication for Federated Identity (Google Sign-In, Email/Password). The client authenticates against Firebase directly and receives an ID Token (JWT). Every single HTTP call made to the Spring Boot backend contains this JWT in the 'Authorization: Bearer <TOKEN>' header. The Spring Boot Security filter chain intercepts this token, validates its signature using the official Firebase Public JWK keys, and populates the SecurityContext with the authenticated user UID.",
      snippets: [
        {
          fileName: "SecurityConfig.java",
          language: "java",
          code: `package com.proactive.companion.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final FirebaseAuthenticationFilter firebaseAuthFilter;

    public SecurityConfig(FirebaseAuthenticationFilter firebaseAuthFilter) {
        this.firebaseAuthFilter = firebaseAuthFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/public/**", "/actuator/health").permitAll()
                .anyRequest().authenticated()
            )
            .addFilterBefore(firebaseAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}`
        },
        {
          fileName: "FirebaseAuthenticationFilter.java",
          language: "java",
          code: `package com.proactive.companion.config;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class FirebaseAuthenticationFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws java.io.IOException, jakarta.servlet.ServletException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            try {
                FirebaseToken decodedToken = FirebaseAuth.getInstance().verifyIdToken(token);
                String uid = decodedToken.getUid();
                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(uid, null, null);
                SecurityContextHolder.getContext().setAuthentication(authentication);
            } catch (Exception e) {
                SecurityContextHolder.clearContext();
            }
        }
        filterChain.doFilter(request, response);
    }
}`
        }
      ]
    }
  ]
};

export const FOLDER_STRUCTURE_SPEC = {
  title: "Comprehensive Folder Structure",
  overview: "This maps out the complete production directory structure for both the Spring Boot backend and the React frontend to guarantee strict separation of concerns, clean modularity, and rapid developers onboarding.",
  sections: [
    {
      title: "Backend (Spring Boot Architecture)",
      description: "A highly robust Clean/Hexagonal modular layout separating Domain Entities, Ports, Security Configs, and REST Controllers.",
      content: `
      proactive-productivity-companion/
      ├── src/
      │   ├── main/
      │   │   ├── java/
      │   │   │   └── com/
      │   │   │       └── proactive/
      │   │   │           └── companion/
      │   │   │               ├── ProactiveCompanionApplication.java
      │   │   │               ├── config/          # Firebase, Security, Gemini configuration beans
      │   │   │               │   ├── FirebaseConfig.java
      │   │   │               │   ├── SecurityConfig.java
      │   │   │               │   └── WebMvcConfig.java
      │   │   │               ├── controller/      # REST API Controllers (User request boundaries)
      │   │   │               │   ├── TaskController.java
      │   │   │               │   ├── AIController.java
      │   │   │               │   └── HabitController.java
      │   │   │               ├── model/           # Data representation & database models
      │   │   │               │   ├── Task.java
      │   │   │               │   ├── Habit.java
      │   │   │               │   └── UserProfile.java
      │   │   │               ├── repository/      # Firestore connector classes / abstractions
      │   │   │               │   ├── TaskRepository.java
      │   │   │               │   └── HabitRepository.java
      │   │   │               └── service/         # CORE Services containing crucial business rules
      │   │   │                   ├── TaskService.java
      │   │   │                   ├── GeminiAIService.java
      │   │   │                   └── HabitService.java
      │   │   └── resources/
      │   │       ├── application.properties       # Main configuration settings
      │   │       └── firebase-service-account.json # Firestore Local development keys
      └── pom.xml                                # Maven dependencies manager
      `
    },
    {
      title: "Frontend (React + Vite Architecture)",
      description: "A beautifully organized folder tree with a bento components modular approach, layout dividers, styles, and custom hooks.",
      content: `
      src/
      ├── components/          # Reusable Atom & Organism level components
      │   ├── common/          # Global visual elements (Buttons, Inputs, Spinners)
      │   ├── dashboard/       # Dashboard bento layouts, stats widgets
      │   ├── scheduler/       # Task manager list, prioritization widgets
      │   ├── calendar/        # Hourly timeline view, calendar event cards
      │   ├── coach/           # AI Coach chat bubbles, prompt chips
      │   ├── habits/          # Habit tracking grid, streak progress loops
      │   └── devsuite/        # Architectural Specification documents UI
      ├── data/                # Static data and raw content (hackathon specifications)
      ├── hooks/               # Custom states and custom API listeners
      │   ├── useTasks.ts      # Core task list actions, smart rescheduling syncs
      │   ├── useHabits.ts     # Habit streaks, checking loops, and stats calculations
      │   └── useAICoach.ts    # AI chat agent hooks, sending and loading state rules
      ├── services/            # Client api proxy functions matching Spring Boot controllers
      │   └── api.ts
      ├── App.tsx              # Main application screen, layout containers
      ├── index.css            # Global CSS, imports Google fonts, Tailwind v4
      ├── main.tsx             # React SPA entry point mount
      └── types.ts             # Strict TypeScript models shared globally
      `
    }
  ]
};

export const API_DESIGN_SPEC = {
  title: "Robust REST API Contract",
  overview: "Here is the exact request-response contracts designed for communication between the React app and Spring Boot. All paths are prefixed with '/api/v1'.",
  sections: [
    {
      title: "1. Task Prioritizer API (POST /api/v1/ai/prioritize)",
      description: "Pipes raw tasks into the Gemini brain to calculate EisenHower matrix indexes and score rankings.",
      content: "Takes a raw list of user tasks with due dates, matches them against current priority guidelines, and responds with a sorted, scored array.",
      snippets: [
        {
          fileName: "TaskPrioritizationController.java",
          language: "java",
          code: `@RestController
@RequestMapping("/api/v1/ai")
public class AIController {

    private final GeminiAIService aiService;

    public AIController(GeminiAIService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/prioritize")
    public ResponseEntity<PrioritizationResponse> prioritizeTasks(
            @AuthenticationPrincipal String userId,
            @RequestBody PrioritizationRequest request) {
        // userId injected automatically from Bearer token
        PrioritizationResponse response = aiService.analyzeAndPrioritize(request.getTasks());
        return ResponseEntity.ok(response);
    }
}`
        },
        {
          fileName: "API Payload Contract (JSON)",
          language: "json",
          code: `// REQUEST PAYLOAD (POST /api/v1/ai/prioritize)
{
  "tasks": [
    {
      "id": "task-abc-123",
      "title": "Submit Pitch Presentation Slides",
      "dueDate": "2026-06-29T18:00:00Z"
    },
    {
      "id": "task-xyz-789",
      "title": "Clean apartment laundry room",
      "dueDate": "2026-07-01T20:00:00Z"
    }
  ]
}

// RESPONSE PAYLOAD
{
  "tasks": [
    {
      "id": "task-abc-123",
      "title": "Submit Pitch Presentation Slides",
      "priority": "High",
      "score": 9.5,
      "reasoning": "Direct impact on Hackathon final submission. Deadline is extremely close (less than 36 hours)."
    },
    {
      "id": "task-xyz-789",
      "title": "Clean apartment laundry room",
      "priority": "Low",
      "score": 3.2,
      "reasoning": "High flexibility with no immediate external dependencies or milestones."
    }
  ],
  "engine": "gemini-3.5-flash"
}`
        }
      ]
    },
    {
      title: "2. Task Breakdown Generator (POST /api/v1/ai/breakdown)",
      description: "Takes a massive task and generates clean, atomic sub-steps.",
      content: "Increases actionability of task management. Feeds task titles and descriptions into Gemini to receive structured subtask nodes.",
      snippets: [
        {
          fileName: "API Payload Contract (JSON)",
          language: "json",
          code: `// REQUEST PAYLOAD (POST /api/v1/ai/breakdown)
{
  "title": "Deploy Spring Boot app to Google Cloud Run",
  "description": "Configure Dockerfile, build artifact, push to Artifact Registry, and deploy container safely."
}

// RESPONSE PAYLOAD
{
  "subtasks": [
    {
      "title": "Draft Dockerfile with multi-stage build",
      "duration": "15m",
      "order": 1,
      "desc": "Create a Dockerfile that compiles with Maven on stage 1 and executes on light JRE on stage 2."
    },
    {
      "title": "Authenticate with GCP Artifact Registry",
      "duration": "10m",
      "order": 2,
      "desc": "Run gcloud auth configure-docker to secure local push credentials."
    },
    {
      "title": "Build and push container image",
      "duration": "20m",
      "order": 3,
      "desc": "Compile the Spring boot app, build the container, tag as v1.0.0 and push to Artifact registry."
    },
    {
      "title": "Execute gcloud run deploy command",
      "duration": "15m",
      "order": 4,
      "desc": "Configure CPU scaling, environment variables, memory limits (512MB) and deploy the container."
    }
  ]
}`
        }
      ]
    }
  ]
};

export const DATABASE_SCHEMA_SPEC = {
  title: "Firebase Firestore Database Schema",
  overview: "ProActive is designed using a multi-collection NoSQL architectural pattern optimized for high-concurrency, user isolation, and real-time synchronization. Unbounded lists are decoupled as subcollections, and pre-computed caches are leveraged to maintain sub-millisecond response rates under production loads.",
  sections: [
    {
      title: "1. Users Collection (/users/{userId})",
      description: "Root document managing core user profiles, local context configuration, and premium tiers.",
      content: `// DATA TYPE: Root Document Partition
{
  "uid": "String (Document ID)",
  "email": "String",
  "displayName": "String",
  "photoURL": "String | Null",
  "createdAt": "Timestamp (UTC ISO-8601)",
  "updatedAt": "Timestamp (UTC ISO-8601)",
  "preferences": {
    "workingHours": {
      "start": "String (HH:MM format, e.g. '08:30')",
      "end": "String (HH:MM format, e.g. '18:00')"
    },
    "timezone": "String (IANA time zone e.g. 'America/Los_Angeles')",
    "dailyFocusTargetMinutes": "Number (Minutes)",
    "notificationEnabled": "Boolean",
    "theme": "String ('dark' | 'light')"
  },
  "subscription": {
    "tier": "String ('Free' | 'Premium')",
    "status": "String ('Active' | 'Expired')"
  }
}

// RELATIONSHIPS:
// - 1:1 mapped to Firebase Authentication triggers.
// - Parent root node cascade-securing 6 downstream subcollections.

// EXAMPLE DOCUMENT:
{
  "uid": "usr_9J2xK8sL4p",
  "email": "harshita.12apr@gmail.com",
  "displayName": "Harshita",
  "photoURL": "https://lh3.googleusercontent.com/a/avatar_hash",
  "createdAt": "2026-06-28T12:00:00Z",
  "updatedAt": "2026-06-28T12:00:00Z",
  "preferences": {
    "workingHours": {
      "start": "08:30",
      "end": "18:00"
    },
    "timezone": "America/Los_Angeles",
    "dailyFocusTargetMinutes": 240,
    "notificationEnabled": true,
    "theme": "dark"
  },
  "subscription": {
    "tier": "Premium",
    "status": "Active"
  }
}

// SCALABILITY STRATEGY:
// Highly isolated. Keeps flat profile schema separated from dynamic user data to avoid loading thousands of tasks/history bytes on simple authentications.
`
    },
    {
      title: "2. Tasks Collection (/users/{userId}/tasks/{taskId})",
      description: "Subcollection capturing atomic milestones, subtasks, and intelligent cognitive scores.",
      content: `// DATA TYPE: User-Nested Subcollection
{
  "id": "String (UUID Document ID)",
  "userId": "String (Owner foreign key reference)",
  "title": "String",
  "description": "String",
  "status": "String ('Pending' | 'Completed' | 'Overdue')",
  "priority": "String ('High' | 'Medium' | 'Low')",
  "aiScore": "Number (0.0 to 10.0 prioritization scoring)",
  "aiReasoning": "String (Explaining prioritization placement)",
  "dueDate": "Timestamp (UTC ISO-8601)",
  "durationMinutes": "Number",
  "createdAt": "Timestamp (UTC)",
  "completedAt": "Timestamp | Null",
  "scheduleId": "String | Null (Assigned calendar block reference)",
  "subtasks": "Array of Map structures" [
    {
      "id": "String",
      "title": "String",
      "duration": "String (e.g. '30m')",
      "completed": "Boolean"
    }
  ]
}

// RELATIONSHIPS:
// - Belongs to a User (/users/{userId}).
// - Uniquely references scheduleId for calendar slot binding.

// EXAMPLE DOCUMENT:
{
  "id": "tsk_3a9e8d4c1b",
  "userId": "usr_9J2xK8sL4p",
  "title": "Design Cloud Storage Architecture",
  "description": "Analyze write/read distributions and plan NoSQL denormalization matrices.",
  "status": "Pending",
  "priority": "High",
  "aiScore": 9.2,
  "aiReasoning": "Direct dependency for tomorrow's dev review. Substantial complex task.",
  "dueDate": "2026-06-29T17:00:00Z",
  "durationMinutes": 120,
  "createdAt": "2026-06-28T12:05:00Z",
  "completedAt": null,
  "scheduleId": "sch_5f8g7h9j2k",
  "subtasks": [
    {
      "id": "sub_1",
      "title": "Define primary and composite index requirements",
      "duration": "45m",
      "completed": false
    },
    {
      "id": "sub_2",
      "title": "Draft JSON example documents for 7 collections",
      "duration": "75m",
      "completed": false
    }
  ]
}

// SCALABILITY STRATEGY:
// - Subtasks are nested as arrays in the Task document. This avoids additional document lookups for small atomic checkboxes that are consistently updated together.
// - Composite indexing on [userId, status, dueDate] prevents scan degradation as user datasets grow.
`
    },
    {
      title: "3. Schedules Collection (/users/{userId}/schedules/{scheduleId})",
      description: "Subcollection allocating hourly time-slots and locking focus blocks.",
      content: `// DATA TYPE: User-Nested Subcollection
{
  "id": "String (UUID Document ID)",
  "userId": "String (Owner reference)",
  "date": "String (YYYY-MM-DD format for O(1) daily queries)",
  "startTime": "Timestamp (UTC ISO-8601)",
  "endTime": "Timestamp (UTC ISO-8601)",
  "slotLabel": "String",
  "isLocked": "Boolean (Protects block from AI reshuffling)",
  "linkedTaskId": "String | Null (Associated task ID)",
  "type": "String ('Focus' | 'Routine' | 'Break' | 'Buffer')"
}

// RELATIONSHIPS:
// - Belongs to a User (/users/{userId}).
// - Binds 1:1 to a specific Task document via linkedTaskId.

// EXAMPLE DOCUMENT:
{
  "id": "sch_5f8g7h9j2k",
  "userId": "usr_9J2xK8sL4p",
  "date": "2026-06-28",
  "startTime": "2026-06-28T09:00:00Z",
  "endTime": "2026-06-28T11:00:00Z",
  "slotLabel": "Morning Deep Work Session",
  "isLocked": true,
  "linkedTaskId": "tsk_3a9e8d4c1b",
  "type": "Focus"
}

// SCALABILITY STRATEGY:
// - Partitioning schedules by 'date' as a string enables rapid queries.
// - Fetching a single day's agenda reads only 10-15 active documents rather than scanning the entire timeline database.
`
    },
    {
      title: "4. Habits Collection (/users/{userId}/habits/{habitId})",
      description: "Tracks micro-habits, progress journals, and high-watermark streaks.",
      content: `// DATA TYPE: User-Nested Subcollection
{
  "id": "String (UUID)",
  "userId": "String (Owner reference)",
  "title": "String",
  "frequency": "String ('Daily' | 'Weekly')",
  "streak": "Number (Active streak count)",
  "bestStreak": "Number (All-time high streak)",
  "createdAt": "Timestamp (UTC)",
  "history": "Array of Strings (Dates formatted YYYY-MM-DD)"
}

// RELATIONSHIPS:
// - Belongs to a User (/users/{userId}).

// EXAMPLE DOCUMENT:
{
  "id": "hab_7x9c2v5b4n",
  "userId": "usr_9J2xK8sL4p",
  "title": "Complete 4 Pomodoro focus intervals",
  "frequency": "Daily",
  "streak": 12,
  "bestStreak": 28,
  "createdAt": "2026-06-10T08:00:00Z",
  "history": [
    "2026-06-16",
    "2026-06-17",
    "2026-06-18",
    "2026-06-19",
    "2026-06-20",
    "2026-06-21",
    "2026-06-22",
    "2026-06-23",
    "2026-06-24",
    "2026-06-25",
    "2026-06-26",
    "2026-06-27"
  ]
}

// SCALABILITY STRATEGY:
// - Flattening completed dates inside a primitive array allows quick checking.
// - To prevent unbounded arrays from exceeding the 1MB document limit over years of logs, old history dates can be archived or bucketed into secondary subcollections annually.
`
    },
    {
      title: "5. Analytics Collection (/users/{userId}/analytics/{analyticsId})",
      description: "Aggregated time structures and performance metrics to render dashboard charts instantly.",
      content: `// DATA TYPE: User-Nested Subcollection (Interval Buckets)
{
  "id": "String (Bucket ID, e.g. 'week_2026_26')",
  "userId": "String (Owner reference)",
  "periodType": "String ('Daily' | 'Weekly' | 'Monthly')",
  "periodLabel": "String (Display name e.g. 'W26-2026')",
  "startDate": "Timestamp",
  "endDate": "Timestamp",
  "totalTasksCompleted": "Number",
  "totalFocusMinutes": "Number",
  "averageHabitCompletionRate": "Number (Percentage)",
  "priorityDistribution": {
    "high": "Number",
    "medium": "Number",
    "low": "Number"
  },
  "categoryEffortPercentage": {
    "coding": "Number",
    "architecture": "Number",
    "planning": "Number",
    "meetings": "Number"
  }
}

// RELATIONSHIPS:
// - Belongs to a User (/users/{userId}).
// - Computed by back-end triggers aggregating active Tasks and Habits records.

// EXAMPLE DOCUMENT:
{
  "id": "anl_week_2026_26",
  "userId": "usr_9J2xK8sL4p",
  "periodType": "Weekly",
  "periodLabel": "W26-2026",
  "startDate": "2026-06-22T00:00:00Z",
  "endDate": "2026-06-28T23:59:59Z",
  "totalTasksCompleted": 18,
  "totalFocusMinutes": 840,
  "averageHabitCompletionRate": 85.7,
  "priorityDistribution": {
    "high": 8,
    "medium": 7,
    "low": 3
  },
  "categoryEffortPercentage": {
    "coding": 50,
    "architecture": 30,
    "planning": 20
  }
}

// SCALABILITY STRATEGY:
// - Prevents high-cost queries. Instead of parsing hundreds of tasks to compute statistics dynamically during load time (which incurs massive read charges and high latency), static pre-calculated buckets are loaded in O(1) operations.
`
    },
    {
      title: "6. Notifications Collection (/users/{userId}/notifications/{notificationId})",
      description: "Dispatches smart reschedule triggers, streak notices, and real-time alerts.",
      content: `// DATA TYPE: User-Nested Subcollection
{
  "id": "String (UUID)",
  "userId": "String (Target user reference)",
  "title": "String",
  "body": "String",
  "type": "String ('AI_Reschedule' | 'Habit_Nudge' | 'Streak_Milestone' | 'System')",
  "status": "String ('Unread' | 'Read')",
  "createdAt": "Timestamp (UTC)",
  "actionPayload": {
    "taskId": "String | Null",
    "proposedSlot": "String | Null",
    "redirectPath": "String"
  }
}

// RELATIONSHIPS:
// - Belongs to a User (/users/{userId}).
// - Points back to a Task or Habit to allow deep-linking action triggers.

// EXAMPLE DOCUMENT:
{
  "id": "not_2k4m7n8b9v",
  "userId": "usr_9J2xK8sL4p",
  "title": "Smart Rescheduling Opportunity",
  "body": "You missed your 'Write pitch proposal' focus block today. Let Gemini reschedule this automatically to tomorrow's free slot?",
  "type": "AI_Reschedule",
  "status": "Unread",
  "createdAt": "2026-06-28T12:10:00Z",
  "actionPayload": {
    "taskId": "tsk_3a9e8d4c1b",
    "proposedSlot": "2026-06-29T10:00:00Z",
    "redirectPath": "/workspace?tab=calendar"
  }
}

// SCALABILITY STRATEGY:
// - Real-time client listeners only sync where [status == 'Unread']. This minimizes network traffic and Firestore bandwidth usage while maintaining instant notification feedback.
`
    },
    {
      title: "7. AIHistory Collection (/users/{userId}/aiHistory/{historyId})",
      description: "Chat exchanges, token logs, and snapshot inputs to sustain high-context AI Coach loops.",
      content: `// DATA TYPE: User-Nested Subcollection
{
  "id": "String (UUID)",
  "userId": "String (Owner reference)",
  "sessionId": "String (Allows multi-thread conversation paths)",
  "timestamp": "Timestamp (UTC)",
  "prompt": "String (User instruction)",
  "response": "String (Gemini answer)",
  "tokensUsed": {
    "input": "Number",
    "output": "Number"
  },
  "referencedContext": {
    "tasksCount": "Number",
    "activeHabitsCount": "Number"
  }
}

// RELATIONSHIPS:
// - Belongs to a User (/users/{userId}).

// EXAMPLE DOCUMENT:
{
  "id": "aih_8x4m2c6n7b",
  "userId": "usr_9J2xK8sL4p",
  "sessionId": "ses_default_chat_2026",
  "timestamp": "2026-06-28T12:15:00Z",
  "prompt": "I have been struggling with my habit streak for drinking water. Any advice?",
  "response": "Maintaining consistency can be tough during high-focus tasks! Since you are working intensely, try setting an hourly anchor. Since you have a focus session scheduled at 09:00, place a 1L bottle next to your desk right as that block starts. Make it a rule: *the task is only finished when the bottle is empty*.",
  "tokensUsed": {
    "input": 340,
    "output": 185
  },
  "referencedContext": {
    "tasksCount": 5,
    "activeHabitsCount": 3
  }
}

// SCALABILITY STRATEGY:
// - Conversational messages are grouped via 'sessionId' and queried using a cursor-based pagination model (sorting by timestamp descending). This ensures fast mobile client load times regardless of user history length.
`
    },
    {
      title: "8. Enterprise Security Rules (firestore.rules)",
      description: "Cascade security limits ensuring absolute cryptographic client-side isolation boundaries.",
      content: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Restrict all data access strictly to authenticated session owners
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      
      match /tasks/{taskId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /schedules/{scheduleId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /habits/{habitId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /analytics/{analyticsId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /notifications/{notificationId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /aiHistory/{historyId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}`
    }
  ]
};

export const DEVELOPMENT_ROADMAP_SPEC = {
  title: "Agile 3-Day Hackathon to Production Roadmap",
  overview: "A surgical, high-intensity project delivery timeline engineered to maximize feature impact and technical robustness under hackathon constraints.",
  phases: [
    {
      title: "Phase 1: Foundation & Auth (Day 1)",
      milestones: [
        "Provision GCP Infrastructure: Initialize Firebase project, enable Firestore DB, and activate Google Account Authentication.",
        "Scaffold Client & Server: Boot Spring Boot app (Java 21, virtual threads) and React SPA (Vite, Tailwind, Lucide Icons).",
        "Implement Secure JWT Auth Handshake: Connect Firebase login triggers in React and validate tokens in Spring Security."
      ],
      progress: 100,
      badge: "Completed"
    },
    {
      title: "Phase 2: Core Task Engines & AI Orchestrators (Day 2)",
      milestones: [
        "Task & Habit CRUD: Implement Firestore transactions, real-time syncs, and database updates for Tasks and Habits.",
        "AI Prioritization Engine: Bind the task list into Gemini-3.5-Flash to calculate urgency scores and sort schedules dynamically.",
        "AI Linear Task Breakdown: Create subtask generator endpoints using schema-guided JSON outputs to split massive goals.",
        "Productivity Calendar Loop: Render an interactive timeline interface that links scheduled blocks with user habits."
      ],
      progress: 100,
      badge: "Completed"
    },
    {
      title: "Phase 3: Rescheduling, Coaching & Final Pitch Deck (Day 3)",
      milestones: [
        "Smart Rescheduling Loop: Alert users of missed deadlines and trigger Gemini to safely adjust pending items.",
        "Interactive AI Coach chatbot: Connect the Gemini-3.5 chat session to give personalized productivity advice and streak reviews.",
        "Build Core Charts & Analytics: Hook up data visualizations to show weekly completion rates and habit streak metrics.",
        "Containerize & Deploy to Cloud Run: Package the compiled Spring Boot Jar with multi-stage Docker and deploy globally."
      ],
      progress: 80,
      badge: "Deploying"
    }
  ]
};
