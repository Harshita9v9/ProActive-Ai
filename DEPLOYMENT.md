# Deployment Instructions: Proactive AI Companion

This guide outlines the steps to deploy the Proactive AI Companion, which consists of a Spring Boot backend, a React frontend, and integrates with Firebase, Gemini API, and Google Cloud Run.

## Prerequisites
- Google Cloud Platform (GCP) Account
- Firebase Project
- GitHub Account
- Docker installed locally
- Google Cloud SDK (\`gcloud\`) installed

---

## 1. Environment Variables

Both the backend and frontend require specific environment variables to function properly.

### Backend (Spring Boot) - \`application.yml\` or \`application.properties\`
\`\`\`properties
# Firebase
FIREBASE_CREDENTIALS_PATH=/path/to/firebase-adminsdk.json
FIREBASE_DATABASE_URL=https://<your-project>.firebaseio.com

# Gemini API
GEMINI_API_KEY=your_gemini_api_key_here

# Database (Cloud SQL / PostgreSQL)
SPRING_DATASOURCE_URL=jdbc:postgresql://<db_host>:<db_port>/<db_name>
SPRING_DATASOURCE_USERNAME=your_db_user
SPRING_DATASOURCE_PASSWORD=your_db_password
\`\`\`

### Frontend (React/Vite) - \`.env\`
\`\`\`env
VITE_API_BASE_URL=https://<your-cloud-run-backend-url>/api/v1
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
\`\`\`

*(Note: Sensitive keys like `GEMINI_API_KEY` should never be exposed in the frontend `.env`. They are handled by the Spring Boot backend).*

---

## 2. Dockerizing the Application

### Backend (\`Dockerfile\`)
\`\`\`dockerfile
FROM eclipse-temurin:17-jdk-alpine
VOLUME /tmp
COPY target/proactive-companion-0.0.1-SNAPSHOT.jar app.jar
ENTRYPOINT ["java","-jar","/app.jar"]
\`\`\`

### Frontend (\`Dockerfile\`)
\`\`\`dockerfile
# Build stage
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
\`\`\`

---

## 3. Deploying to Google Cloud Run

We use Cloud Run for a scalable, serverless deployment.

### Step 1: Build and Push Docker Images to Google Artifact Registry

\`\`\`bash
# Authenticate with Google Cloud
gcloud auth login
gcloud config set project <YOUR_PROJECT_ID>

# Build and Push Backend
gcloud builds submit --tag gcr.io/<YOUR_PROJECT_ID>/proactive-backend ./backend

# Build and Push Frontend
gcloud builds submit --tag gcr.io/<YOUR_PROJECT_ID>/proactive-frontend ./frontend
\`\`\`

### Step 2: Deploy to Cloud Run

\`\`\`bash
# Deploy Backend
gcloud run deploy proactive-backend \
  --image gcr.io/<YOUR_PROJECT_ID>/proactive-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=<YOUR_KEY>

# Deploy Frontend
gcloud run deploy proactive-frontend \
  --image gcr.io/<YOUR_PROJECT_ID>/proactive-frontend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars VITE_API_BASE_URL=<BACKEND_URL>
\`\`\`

---

## 4. Firebase Setup (Authentication & Firestore)

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Create a new project (or use an existing GCP project).
3. Enable **Authentication** (Google Sign-In, Email/Password).
4. Enable **Firestore Database**.
5. Generate a new Private Key from **Project Settings > Service Accounts** and save it as `firebase-adminsdk.json`.
6. Add this JSON file to your backend's resources (ensure it is added to `.gitignore` and not checked into version control).

---

## 5. Gemini API Setup

1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Create an API Key.
3. Inject this key into your Cloud Run backend environment variables as `GEMINI_API_KEY`.

---

## 6. CI/CD with GitHub Actions

Automate the build and deployment process using GitHub Actions.

Create `.github/workflows/deploy.yml`:

\`\`\`yaml
name: Deploy to Cloud Run

on:
  push:
    branches:
      - main

env:
  PROJECT_ID: \${{ secrets.GCP_PROJECT_ID }}
  REGION: us-central1
  BACKEND_IMAGE: gcr.io/\${{ secrets.GCP_PROJECT_ID }}/proactive-backend
  FRONTEND_IMAGE: gcr.io/\${{ secrets.GCP_PROJECT_ID }}/proactive-frontend

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v3

      - name: Google Cloud Auth
        uses: google-github-actions/auth@v1
        with:
          credentials_json: \${{ secrets.GCP_SA_KEY }}

      - name: Set up Cloud SDK
        uses: google-github-actions/setup-gcloud@v1

      - name: Configure Docker
        run: gcloud auth configure-docker

      # Backend Build & Deploy
      - name: Build Backend
        run: docker build -t \${{ env.BACKEND_IMAGE }} ./backend
      - name: Push Backend
        run: docker push \${{ env.BACKEND_IMAGE }}
      - name: Deploy Backend to Cloud Run
        run: |
          gcloud run deploy proactive-backend \
            --image \${{ env.BACKEND_IMAGE }} \
            --region \${{ env.REGION }} \
            --allow-unauthenticated

      # Frontend Build & Deploy
      - name: Build Frontend
        run: docker build -t \${{ env.FRONTEND_IMAGE }} ./frontend
      - name: Push Frontend
        run: docker push \${{ env.FRONTEND_IMAGE }}
      - name: Deploy Frontend to Cloud Run
        run: |
          gcloud run deploy proactive-frontend \
            --image \${{ env.FRONTEND_IMAGE }} \
            --region \${{ env.REGION }} \
            --allow-unauthenticated
\`\`\`

**Required GitHub Secrets:**
- `GCP_PROJECT_ID`: Your Google Cloud Project ID.
- `GCP_SA_KEY`: The JSON key for a Service Account with Cloud Run Admin, Artifact Registry Admin, and Service Account User roles.

---

## 7. Best Practices

1. **Secret Management**: Never commit `.env` files, API keys, or `firebase-adminsdk.json` to version control. Use Google Cloud Secret Manager for production secrets.
2. **Database Migrations**: Use Flyway or Liquibase in your Spring Boot application to manage schema changes reliably.
3. **CORS Configuration**: Ensure your Spring Boot backend explicitly allows CORS requests *only* from your frontend Cloud Run URL.
4. **Health Checks**: Implement `/actuator/health` in Spring Boot and configure Cloud Run to use it for liveness probes.
5. **Least Privilege**: The Service Account running the Cloud Run instances should only have the permissions it strictly needs (e.g., Firestore access, Secret Manager access).
6. **Cost Optimization**: Set a maximum instance limit on Cloud Run (`--max-instances=10`) to prevent unexpected billing spikes.
