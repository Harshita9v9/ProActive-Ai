export const SPRING_BOOT_FILES = [
  {
    path: "pom.xml",
    language: "xml",
    code: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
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
    </properties>
    
    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>
        <dependency>
            <groupId>com.google.firebase</groupId>
            <artifactId>firebase-admin</artifactId>
            <version>9.2.0</version>
        </dependency>
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>
    </dependencies>
</project>`
  },
  {
    path: "src/main/resources/application.properties",
    language: "properties",
    code: `spring.application.name=proactive-companion
server.port=8080

# Enable Java 21 Virtual Threads for high concurrency
spring.threads.virtual.enabled=true

# GCP Firebase Integration (Auth and Firestore)
spring.cloud.gcp.project-id=proactive-ai-companion
spring.cloud.gcp.firestore.enabled=true

# Google Gemini API
gemini.api.key=\${GEMINI_API_KEY}
gemini.api.url=https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent`
  },
  {
    path: "src/main/java/com/proactive/companion/ProactiveCompanionApplication.java",
    language: "java",
    code: `package com.proactive.companion;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ProactiveCompanionApplication {
    public static void main(String[] args) {
        SpringApplication.run(ProactiveCompanionApplication.class, args);
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/config/FirebaseConfig.java",
    language: "java",
    code: `package com.proactive.companion.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import org.springframework.context.annotation.Configuration;
import jakarta.annotation.PostConstruct;
import java.io.IOException;

@Configuration
public class FirebaseConfig {
    @PostConstruct
    public void init() throws IOException {
        if (FirebaseApp.getApps().isEmpty()) {
            FirebaseOptions options = FirebaseOptions.builder()
                .setCredentials(GoogleCredentials.getApplicationDefault())
                .build();
            FirebaseApp.initializeApp(options);
        }
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/security/FirebaseAuthenticationFilter.java",
    language: "java",
    code: `package com.proactive.companion.security;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
public class FirebaseAuthenticationFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            try {
                FirebaseToken decodedToken = FirebaseAuth.getInstance().verifyIdToken(token);
                UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                        decodedToken.getUid(), null, Collections.emptyList());
                SecurityContextHolder.getContext().setAuthentication(auth);
            } catch (Exception e) {
                SecurityContextHolder.clearContext();
            }
        }
        filterChain.doFilter(request, response);
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/config/SecurityConfig.java",
    language: "java",
    code: `package com.proactive.companion.config;

import com.proactive.companion.security.FirebaseAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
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
        http.csrf(AbstractHttpConfigurer::disable)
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
    path: "src/main/java/com/proactive/companion/entity/Task.java",
    language: "java",
    code: `package com.proactive.companion.entity;

import lombok.Data;
import java.time.Instant;
import java.util.List;

@Data
public class Task {
    private String id;
    private String userId;
    private String title;
    private String description;
    private String status;
    private String priority;
    private Double aiScore;
    private String aiReasoning;
    private Instant dueDate;
    private Integer durationMinutes;
    private Instant createdAt;
    private Instant completedAt;
    private String scheduleId;
    private List<Subtask> subtasks;
    
    @Data
    public static class Subtask {
        private String id;
        private String title;
        private String duration;
        private Boolean completed;
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/repository/TaskRepository.java",
    language: "java",
    code: `package com.proactive.companion.repository;

import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.CollectionReference;
import com.google.cloud.firestore.DocumentReference;
import com.google.firebase.cloud.FirestoreClient;
import com.proactive.companion.entity.Task;
import org.springframework.stereotype.Repository;

import java.util.concurrent.ExecutionException;
import java.util.UUID;

@Repository
public class TaskRepository {
    
    private Firestore getDb() {
        return FirestoreClient.getFirestore();
    }

    public Task saveTask(Task task) throws ExecutionException, InterruptedException {
        if (task.getId() == null) {
            task.setId(UUID.randomUUID().toString());
            task.setCreatedAt(java.time.Instant.now());
        }
        
        CollectionReference tasks = getDb()
                .collection("users")
                .document(task.getUserId())
                .collection("tasks");
        
        tasks.document(task.getId()).set(task).get(); // Blocks on Virtual Thread
        return task;
    }
    
    public Task getTask(String userId, String taskId) throws ExecutionException, InterruptedException {
        DocumentReference docRef = getDb()
                .collection("users")
                .document(userId)
                .collection("tasks")
                .document(taskId);
                
        return docRef.get().get().toObject(Task.class);
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/config/RestTemplateConfig.java",
    language: "java",
    code: `package com.proactive.companion.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

@Configuration
public class RestTemplateConfig {
    @Bean
    public RestTemplate restTemplate() {
        return new RestTemplate();
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/service/GeminiAIService.java",
    language: "java",
    code: `package com.proactive.companion.service;

import com.proactive.companion.dto.AIRequestDto;
import com.proactive.companion.dto.AIResponseDto;
import com.proactive.companion.util.PromptTemplates;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;

import java.util.Map;
import java.util.HashMap;

@Service
@Slf4j
@RequiredArgsConstructor
public class GeminiAIService implements IAIService {

    @Value("\${gemini.api.key}")
    private String apiKey;
    
    @Value("\${gemini.api.url}")
    private String apiUrl;

    private final RestTemplate restTemplate;
    private static final int MAX_RETRIES = 3;

    @Override
    public AIResponseDto prioritizeTasks(String userId, AIRequestDto request) {
        String prompt = String.format(PromptTemplates.TASK_PRIORITIZATION, request.getContext());
        return callGeminiWithRetry(prompt, "PrioritizeTasks");
    }

    @Override
    public AIResponseDto scheduleTasks(String userId, AIRequestDto request) {
        String prompt = String.format(PromptTemplates.SCHEDULE_GENERATION, request.getContext());
        return callGeminiWithRetry(prompt, "ScheduleTasks");
    }

    @Override
    public AIResponseDto coachInteraction(String userId, AIRequestDto request) {
        String prompt = String.format(PromptTemplates.PRODUCTIVITY_COACH, request.getContext(), request.getPrompt());
        return callGeminiWithRetry(prompt, "CoachInteraction");
    }

    @Override
    public AIResponseDto rescheduleTasks(String userId, AIRequestDto request) {
        String prompt = String.format(PromptTemplates.MISSED_DEADLINE_RECOVERY, request.getContext());
        return callGeminiWithRetry(prompt, "RescheduleTasks");
    }

    private AIResponseDto callGeminiWithRetry(String prompt, String action) {
        int attempt = 0;
        while (attempt < MAX_RETRIES) {
            try {
                return callGemini(prompt, action);
            } catch (Exception e) {
                attempt++;
                log.warn("Gemini API call failed (attempt {}/{}): {}", attempt, MAX_RETRIES, e.getMessage());
                if (attempt >= MAX_RETRIES) {
                    log.error("Max retries reached for Gemini API");
                    throw new RuntimeException("AI processing failed after " + MAX_RETRIES + " attempts", e);
                }
                try {
                    Thread.sleep(1000 * attempt); // Exponential backoff
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
            }
        }
        throw new RuntimeException("AI processing failed");
    }

    private AIResponseDto callGemini(String prompt, String action) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-goog-api-key", apiKey);

        // Escape quotes and newlines for JSON string
        String escapedPrompt = prompt.replace("\\\\", "\\\\\\\\").replace("\"", "\\\\\"").replace("\\n", "\\\\n");

        String requestBody = String.format("""
            {
                "contents": [{
                    "parts": [{"text": "%s"}]
                }],
                "generationConfig": {
                    "responseMimeType": "application/json"
                }
            }
            """, escapedPrompt);

        HttpEntity<String> entity = new HttpEntity<>(requestBody, headers);
        ResponseEntity<String> response = restTemplate.postForEntity(apiUrl, entity, String.class);
        
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("raw_response", response.getBody());
        
        return AIResponseDto.builder()
                .message("AI Response Processed")
                .metadata(metadata)
                .confidenceScore(0.95)
                .actionSuggested(action)
                .build();
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/service/TaskService.java",
    language: "java",
    code: `package com.proactive.companion.service;

import com.proactive.companion.entity.Task;
import com.proactive.companion.dto.TaskRequestDto;
import com.proactive.companion.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.ArrayList;
import java.util.concurrent.ExecutionException;

@Service
@RequiredArgsConstructor
public class TaskService implements ITaskService {
    private final TaskRepository taskRepository;

    @Override
    public Task createTask(String userId, TaskRequestDto dto) {
        Task task = new Task();
        task.setUserId(userId);
        task.setTitle(dto.getTitle());
        task.setDescription(dto.getDescription());
        task.setPriority(dto.getPriority());
        task.setDueDate(dto.getDueDate());
        task.setDurationMinutes(dto.getDurationMinutes());
        task.setStatus("Pending");
        try {
            return taskRepository.saveTask(task);
        } catch (ExecutionException | InterruptedException e) {
            throw new RuntimeException("Failed to save task to Firestore", e);
        }
    }
    
    @Override
    public Task getTask(String userId, String taskId) {
        try {
            return taskRepository.getTask(userId, taskId);
        } catch (ExecutionException | InterruptedException e) {
            throw new RuntimeException("Failed to fetch task from Firestore", e);
        }
    }

    @Override
    public List<Task> getAllTasks(String userId) {
        // Implementation for retrieving tasks
        return new ArrayList<>();
    }

    @Override
    public Task updateTask(String userId, String taskId, TaskRequestDto dto) {
        // Implementation for updating tasks
        return getTask(userId, taskId);
    }

    @Override
    public void deleteTask(String userId, String taskId) {
        // Implementation for deleting tasks
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/controller/TaskController.java",
    language: "java",
    code: `package com.proactive.companion.controller;

import com.proactive.companion.entity.Task;
import com.proactive.companion.dto.TaskRequestDto;
import com.proactive.companion.service.ITaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tasks")
@RequiredArgsConstructor
@Validated
public class TaskController {
    
    private final ITaskService taskService;

    @PostMapping
    public ResponseEntity<Task> createTask(
            @AuthenticationPrincipal String userId, 
            @Valid @RequestBody TaskRequestDto request) {
        return ResponseEntity.ok(taskService.createTask(userId, request));
    }
    
    @GetMapping
    public ResponseEntity<List<Task>> getAllTasks(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(taskService.getAllTasks(userId));
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<Task> getTask(
            @AuthenticationPrincipal String userId,
            @PathVariable String id) {
        return ResponseEntity.ok(taskService.getTask(userId, id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Task> updateTask(
            @AuthenticationPrincipal String userId,
            @PathVariable String id,
            @Valid @RequestBody TaskRequestDto request) {
        return ResponseEntity.ok(taskService.updateTask(userId, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(
            @AuthenticationPrincipal String userId,
            @PathVariable String id) {
        taskService.deleteTask(userId, id);
        return ResponseEntity.noContent().build();
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/exception/GlobalExceptionHandler.java",
    language: "java",
    code: `package com.proactive.companion.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.time.Instant;
import java.util.Map;
import java.util.LinkedHashMap;

@ControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleAll(Exception ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now());
        body.put("status", HttpStatus.INTERNAL_SERVER_ERROR.value());
        body.put("error", "Internal Server Error");
        body.put("message", ex.getMessage());
        
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/dto/TaskRequestDto.java",
    language: "java",
    code: `package com.proactive.companion.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.time.Instant;

@Data
public class TaskRequestDto {
    @NotBlank(message = "Title is required")
    private String title;
    
    private String description;
    
    @NotBlank(message = "Priority is required")
    private String priority;
    
    @NotNull(message = "Due date cannot be null")
    private Instant dueDate;
    
    @NotNull(message = "Duration is required")
    private Integer durationMinutes;
}`
  },
  {
    path: "src/main/java/com/proactive/companion/dto/AIRequestDto.java",
    language: "java",
    code: `package com.proactive.companion.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.util.List;

@Data
public class AIRequestDto {
    @NotBlank(message = "Prompt cannot be empty")
    private String prompt;
    
    private List<String> taskIds;
    private String context;
}`
  },
  {
    path: "src/main/java/com/proactive/companion/dto/AIResponseDto.java",
    language: "java",
    code: `package com.proactive.companion.dto;

import lombok.Builder;
import lombok.Data;
import java.util.Map;

@Data
@Builder
public class AIResponseDto {
    private String message;
    private Map<String, Object> metadata;
    private Double confidenceScore;
    private String actionSuggested;
}`
  },
  {
    path: "src/main/java/com/proactive/companion/service/ITaskService.java",
    language: "java",
    code: `package com.proactive.companion.service;

import com.proactive.companion.entity.Task;
import com.proactive.companion.dto.TaskRequestDto;
import java.util.List;

public interface ITaskService {
    Task createTask(String userId, TaskRequestDto dto);
    Task getTask(String userId, String taskId);
    List<Task> getAllTasks(String userId);
    Task updateTask(String userId, String taskId, TaskRequestDto dto);
    void deleteTask(String userId, String taskId);
}`
  },
  {
    path: "src/main/java/com/proactive/companion/service/IAIService.java",
    language: "java",
    code: `package com.proactive.companion.service;

import com.proactive.companion.dto.AIRequestDto;
import com.proactive.companion.dto.AIResponseDto;

public interface IAIService {
    AIResponseDto prioritizeTasks(String userId, AIRequestDto request);
    AIResponseDto scheduleTasks(String userId, AIRequestDto request);
    AIResponseDto coachInteraction(String userId, AIRequestDto request);
    AIResponseDto rescheduleTasks(String userId, AIRequestDto request);
}`
  },
  {
    path: "src/main/java/com/proactive/companion/controller/AIController.java",
    language: "java",
    code: `package com.proactive.companion.controller;

import com.proactive.companion.dto.AIRequestDto;
import com.proactive.companion.dto.AIResponseDto;
import com.proactive.companion.service.IAIService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
@Validated
public class AIController {

    private final IAIService aiService;

    @PostMapping("/prioritize")
    public ResponseEntity<AIResponseDto> prioritizeTasks(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody AIRequestDto request) {
        return ResponseEntity.ok(aiService.prioritizeTasks(userId, request));
    }

    @PostMapping("/schedule")
    public ResponseEntity<AIResponseDto> scheduleTasks(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody AIRequestDto request) {
        return ResponseEntity.ok(aiService.scheduleTasks(userId, request));
    }

    @PostMapping("/coach")
    public ResponseEntity<AIResponseDto> coach(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody AIRequestDto request) {
        return ResponseEntity.ok(aiService.coachInteraction(userId, request));
    }

    @PostMapping("/reschedule")
    public ResponseEntity<AIResponseDto> reschedule(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody AIRequestDto request) {
        return ResponseEntity.ok(aiService.rescheduleTasks(userId, request));
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/service/GoogleCalendarService.java",
    language: "java",
    code: `package com.proactive.companion.service;

import com.google.api.client.auth.oauth2.Credential;
import com.google.api.client.googleapis.auth.oauth2.GoogleCredential;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.client.util.DateTime;
import com.google.api.services.calendar.Calendar;
import com.google.api.services.calendar.model.Event;
import com.google.api.services.calendar.model.Events;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;

@Service
@Slf4j
public class GoogleCalendarService {

    private static final String APPLICATION_NAME = "Proactive AI Companion";
    private static final GsonFactory JSON_FACTORY = GsonFactory.getDefaultInstance();

    /**
     * Builds and returns an authorized Calendar client service.
     */
    private Calendar getCalendarService(String accessToken) throws GeneralSecurityException, IOException {
        Credential credential = new GoogleCredential().setAccessToken(accessToken);
        return new Calendar.Builder(GoogleNetHttpTransport.newTrustedTransport(), JSON_FACTORY, credential)
                .setApplicationName(APPLICATION_NAME)
                .build();
    }

    /**
     * Sync events for a specific calendar.
     */
    public List<Event> syncEvents(String accessToken, String calendarId, int maxResults) throws Exception {
        Calendar service = getCalendarService(accessToken);
        DateTime now = new DateTime(System.currentTimeMillis());
        Events events = service.events().list(calendarId)
                .setMaxResults(maxResults)
                .setTimeMin(now)
                .setOrderBy("startTime")
                .setSingleEvents(true)
                .execute();
        return events.getItems();
    }

    /**
     * Create a new calendar event with conflict detection.
     */
    public Event createEvent(String accessToken, String calendarId, Event event) throws Exception {
        Calendar service = getCalendarService(accessToken);
        
        // Basic Conflict Detection
        Events existingEvents = service.events().list(calendarId)
                .setTimeMin(event.getStart().getDateTime())
                .setTimeMax(event.getEnd().getDateTime())
                .execute();
                
        if (!existingEvents.getItems().isEmpty()) {
            log.warn("Conflict detected for event: {}", event.getSummary());
            throw new RuntimeException("Time slot is already occupied");
        }
        
        return service.events().insert(calendarId, event).execute();
    }

    /**
     * Delete an event by ID.
     */
    public void deleteEvent(String accessToken, String calendarId, String eventId) throws Exception {
        Calendar service = getCalendarService(accessToken);
        service.events().delete(calendarId, eventId).execute();
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/controller/CalendarController.java",
    language: "java",
    code: `package com.proactive.companion.controller;

import com.proactive.companion.service.GoogleCalendarService;
import com.google.api.services.calendar.model.Event;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/calendar")
@RequiredArgsConstructor
public class CalendarController {

    private final GoogleCalendarService calendarService;

    // NOTE: In production, the OAuth2 access token should be securely fetched from a token store 
    // using the authenticated userId. For demonstration, we receive it in the header.

    @GetMapping("/sync")
    public ResponseEntity<List<Event>> syncCalendar(
            @AuthenticationPrincipal String userId,
            @RequestHeader("X-Google-Access-Token") String accessToken) throws Exception {
            
        List<Event> events = calendarService.syncEvents(accessToken, "primary", 10);
        return ResponseEntity.ok(events);
    }

    @PostMapping("/events")
    public ResponseEntity<Event> createEvent(
            @AuthenticationPrincipal String userId,
            @RequestHeader("X-Google-Access-Token") String accessToken,
            @RequestBody Event eventRequest) throws Exception {
            
        Event createdEvent = calendarService.createEvent(accessToken, "primary", eventRequest);
        return ResponseEntity.ok(createdEvent);
    }
    
    @DeleteMapping("/events/{eventId}")
    public ResponseEntity<Void> deleteEvent(
            @AuthenticationPrincipal String userId,
            @RequestHeader("X-Google-Access-Token") String accessToken,
            @PathVariable String eventId) throws Exception {
            
        calendarService.deleteEvent(accessToken, "primary", eventId);
        return ResponseEntity.noContent().build();
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/util/PromptTemplates.java",
    language: "java",
    code: `package com.proactive.companion.util;

public final class PromptTemplates {
    
    private PromptTemplates() {}

    public static final String TASK_PRIORITIZATION = """
        You are an elite productivity AI. Analyze the provided tasks and prioritize them based on Eisenhower Matrix principles, impact, and urgency.
        
        Context:
        %s
        
        Instructions:
        1. Evaluate each task's priority (High, Medium, Low).
        2. Assign an aiScore (0.0 to 10.0) where 10 is critically urgent.
        3. Provide a concise 1-sentence reasoning.
        
        IMPORTANT: Your output MUST be a valid JSON object exactly matching this schema:
        {
          "prioritizedTasks": [
            {
              "taskId": "string",
              "priority": "string",
              "aiScore": 9.5,
              "aiReasoning": "string"
            }
          ]
        }
        """;

    public static final String TASK_BREAKDOWN = """
        You are an elite productivity AI. Break down the given complex task into 3-5 atomic, actionable subtasks.
        
        Task Details:
        %s
        
        Instructions:
        1. Ensure each subtask can be completed in 15-60 minutes.
        2. Use action-oriented verbs.
        
        IMPORTANT: Your output MUST be a valid JSON object exactly matching this schema:
        {
          "subtasks": [
            {
              "title": "string",
              "durationMinutes": 30
            }
          ]
        }
        """;

    public static final String SCHEDULE_GENERATION = """
        You are a master calendar scheduler AI. Organize the user's tasks into an optimal daily schedule.
        
        Context & Constraints:
        %s
        
        Instructions:
        1. Respect the user's preferred working hours.
        2. Group deep work tasks (High focus) in the morning or peak energy times.
        3. Insert 15-minute buffers between long tasks.
        
        IMPORTANT: Your output MUST be a valid JSON object exactly matching this schema:
        {
          "scheduleBlocks": [
            {
              "taskId": "string (or null for breaks)",
              "startTime": "HH:MM",
              "endTime": "HH:MM",
              "slotLabel": "string",
              "type": "Focus|Routine|Break|Buffer"
            }
          ]
        }
        """;

    public static final String PRODUCTIVITY_COACH = """
        You are an empathetic, high-performance productivity coach. Analyze the user's current status and message.
        
        Context (Tasks, Habits, Workload):
        %s
        
        User Message:
        %s
        
        Instructions:
        1. Acknowledge their feeling/situation.
        2. Provide 1 actionable, highly specific piece of advice.
        
        IMPORTANT: Your output MUST be a valid JSON object exactly matching this schema:
        {
          "coachResponse": "string",
          "actionSuggested": "string"
        }
        """;

    public static final String HABIT_ANALYSIS = """
        You are a behavioral psychology AI. Analyze the user's habit tracking history and streaks to identify patterns.
        
        Habit Data:
        %s
        
        Instructions:
        1. Identify any dropping momentum before a streak breaks.
        2. Suggest a micro-adjustment to make the habit easier to stick to.
        
        IMPORTANT: Your output MUST be a valid JSON object exactly matching this schema:
        {
          "analysis": "string",
          "trend": "Improving|Stagnating|Declining",
          "microAdjustment": "string"
        }
        """;

    public static final String CONTEXT_AWARE_REMINDER = """
        You are an intelligent nudging AI. The user has an upcoming task or calendar event. 
        
        Event Context:
        %s
        
        Instructions:
        1. Generate a friendly, non-intrusive reminder.
        2. Include a small preparatory tip (e.g., "Grab a glass of water before starting").
        
        IMPORTANT: Your output MUST be a valid JSON object exactly matching this schema:
        {
          "reminderTitle": "string",
          "reminderBody": "string",
          "prepTip": "string"
        }
        """;

    public static final String BURNOUT_DETECTION = """
        You are a wellbeing AI. Analyze the user's recent workload, focus minutes, and completion patterns to detect signs of burnout.
        
        User Workload Analytics:
        %s
        
        Instructions:
        1. Check for excessively long continuous focus blocks without breaks.
        2. If burnout signs are high, suggest a specific, mandatory recovery activity.
        
        IMPORTANT: Your output MUST be a valid JSON object exactly matching this schema:
        {
          "burnoutRiskLevel": "Low|Medium|High",
          "observations": ["string"],
          "recommendedIntervention": "string"
        }
        """;

    public static final String MISSED_DEADLINE_RECOVERY = """
        You are a strategic recovery AI. The user has missed one or more deadlines.
        
        Overdue Tasks:
        %s
        
        Instructions:
        1. Do not make the user feel guilty. Provide a blameless reset strategy.
        2. Propose a rescheduled timeline or a simplified version of the overdue tasks.
        
        IMPORTANT: Your output MUST be a valid JSON object exactly matching this schema:
        {
          "empathyStatement": "string",
          "recoveryStrategy": "string",
          "rescheduledProposals": [
            {
              "taskId": "string",
              "proposedDate": "YYYY-MM-DD",
              "proposedTime": "HH:MM"
            }
          ]
        }
        """;
}`
  },
  {
    path: "src/main/java/com/proactive/companion/config/SecurityConfig.java",
    language: "java",
    code: `package com.proactive.companion.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configure(http))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(authz -> authz
                .requestMatchers("/api/auth/**", "/api/public/**").permitAll()
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
            
        return http.build();
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/config/JwtAuthFilter.java",
    language: "java",
    code: `package com.proactive.companion.config;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayList;

@Component
@Slf4j
public class JwtAuthFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) 
            throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            try {
                FirebaseToken decodedToken = FirebaseAuth.getInstance().verifyIdToken(token);
                String uid = decodedToken.getUid();
                
                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        uid, null, new ArrayList<>());
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                
                SecurityContextHolder.getContext().setAuthentication(authentication);
            } catch (FirebaseAuthException e) {
                log.error("Firebase token verification failed", e);
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            } catch (IllegalArgumentException e) {
                // Ignore if Firebase Admin is not initialized during tests or local dev without creds
                log.warn("Firebase Admin SDK not initialized properly.");
            }
        }
        filterChain.doFilter(request, response);
    }
}`
  },
  {
    path: "src/main/java/com/proactive/companion/config/FirebaseConfig.java",
    language: "java",
    code: `package com.proactive.companion.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;
import java.io.FileInputStream;
import java.io.IOException;

@Configuration
public class FirebaseConfig {

    @PostConstruct
    public void initialize() {
        try {
            // Check if already initialized
            if (FirebaseApp.getApps().isEmpty()) {
                // Requires GOOGLE_APPLICATION_CREDENTIALS environment variable
                FirebaseOptions options = FirebaseOptions.builder()
                    .setCredentials(GoogleCredentials.getApplicationDefault())
                    .build();
                FirebaseApp.initializeApp(options);
            }
        } catch (IOException e) {
            // Note: In a production environment this should fail fast, 
            // but we suppress for the mock environment demonstration.
            System.err.println("Warning: Firebase credentials not found. Authentication will fail.");
        }
    }
}`
  }
];
