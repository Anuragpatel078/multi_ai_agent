# AgentVerse

**[Open the web app](https://d1kpm7hvfo5pg2.cloudfront.net/) · [Check the API gateway](https://d25nzmbkpdgo49.cloudfront.net/) · [View deployments](https://github.com/Anuragpatel078/multi_ai_agent/actions/workflows/deploy.yml)**

AgentVerse brings eight AI agents into one chat interface. Ask a question, generate a small website and preview it, or upload a PDF and ask about a specific passage. Choose an agent yourself or let **Auto** route the request.

The React frontend and five Node.js services run on AWS. LangGraph handles routing, MongoDB stores conversations, and Redis keeps recent messages, sessions and rate limits.

[Try it](#try-it) · [Agents and credits](#agents-and-credits) · [Architecture](#architecture) · [Local setup](#local-setup) · [API](#api) · [AWS deployment](#aws-deployment) · [Troubleshooting](#troubleshooting)

## Try it

1. Open [AgentVerse](https://d1kpm7hvfo5pg2.cloudfront.net/) and select **Continue with Google**.
2. Choose **Coding** and ask *Build a study timer with start, pause and reset buttons. Put the HTML, CSS and JavaScript in separate files.*
3. Open **Preview** to try the timer. Use the file tabs to inspect and copy the generated code. On mobile, tap **View Code** first.

For a different task, attach a text-based PDF and ask *Which deadlines does this document mention? Put them in a table.* You can also dictate a prompt in browsers that support speech recognition.

> [!TIP]
> The [gateway URL](https://d25nzmbkpdgo49.cloudfront.net/) returns JSON. Use the web app link for the chat interface. If the page is blank, see [frontend build settings](#frontend-build-settings).

## Agents and credits

New accounts start with **100 credits**. The table shows the cost of a billable response and the per-user request limit for each agent.

| Agent | Example request | Credits | Requests/min |
| --- | --- | ---: | ---: |
| Chat | Explain how a Redis cache works. | 1 | 20 |
| Search | Find recent announcements about a topic and summarize them. | 1 | 15 |
| Coding | Review this function or generate a multi-file project. | 3 | 5 |
| PDF | Create a downloadable revision guide about databases. | 3 | 5 |
| PPT | Create a PowerPoint presentation about renewable energy. | 3 | 5 |
| Image | Draw a mountain observatory at sunset. | 3 | 5 |
| Image analysis | Attach a chart and ask which quarter grew fastest. | 2 | 5 |
| PDF Q&A | Attach a report and ask what changed between two years. | 3 | 5 |

**Auto** uses the selected agent’s cost and limit. A single PDF or image attachment takes priority over the selected mode. The upload limit is **20 MiB**. The PDF and Image buttons generate new files, while attachments trigger analysis.

- **Conversation history** stays in MongoDB. Redis caches the last 20 messages per conversation for 24 hours.
- **Code previews** use a sandboxed iframe for HTML projects. The desktop viewer uses Monaco, and the mobile viewer supports syntax highlighting.
- **Downloads** use signed S3 links. PDF and image links expire after 10 minutes, and PowerPoint links expire after 24 hours.
- **Billing** uses Razorpay. Starter adds 500 credits for ₹199 and Pro adds 1,000 credits for ₹499. A verified purchase sets a 30-day plan expiry.

The [credit costs](backend/services/auth/controllers/auth.controller.js), [rate limits](backend/services/agent/config/agentlimit.js) and [plan definitions](backend/services/billing/config/Plans.js) live in the backend.

## Architecture

```mermaid
flowchart TD
    UI["React · Vite · Redux Toolkit"] --> GW["Express API gateway"]
    GW --> Auth["Auth"]
    GW --> Chat["Chat"]
    GW --> Agent["Agent · LangGraph"]
    GW --> Billing["Billing"]
    Auth --> Firebase["Firebase Authentication"]
    Billing --> Razorpay["Razorpay"]
    Billing -->|Apply credits| Auth
    Agent -->|Deduct credits| Auth
    Agent -->|Read and save messages| Chat
    Auth --> DB[(MongoDB)]
    Chat --> DB
    Billing --> DB
    GW --> Redis[(Redis)]
    Auth --> Redis
    Agent --> Redis
    Agent --> Providers["Groq · Gemini · Tavily · Pollinations"]
    Agent --> Qdrant[(Qdrant)]
    Agent --> S3["S3 downloads"]
```

The gateway reads the session cookie, checks Redis and forwards the user ID to the internal services. The [router](backend/services/agent/graph/router.js) checks for an attachment, then an explicit agent choice, then asks the model to classify the prompt. The [graph](backend/services/agent/graph/graph.js) applies the rate limit before running the selected agent.

### How a request is handled

The [model configuration](backend/services/agent/config/llmModel.js) uses `openai/gpt-oss-120b` through Groq for text and routing. Gemini handles uploaded images.

- **Search** retrieves results with Tavily and passes them to Chat to write the answer.
- **PDF Q&A** extracts text, splits it into chunks, embeds them with `gemini-embedding-001` and retrieves five relevant chunks from Qdrant. The agent requests deletion of the temporary collection after answering. Attach the PDF again for another document lookup.
- **File generation** turns model output into downloadable documents with PDFKit and PptxGenJS. The image agent expands the prompt before requesting an image from Pollinations.

### Repository map

| Directory | Local port | Responsibilities |
| --- | ---: | --- |
| [frontend](frontend/) | 5173 | React, Vite, Tailwind CSS, Redux Toolkit, Axios and the code viewer |
| [backend/gateway](backend/gateway/) | 8000 | CORS, sessions and service routing |
| [backend/services/auth](backend/services/auth/) | 8001 | Firebase ID tokens, seven-day sessions, plans and credits |
| [backend/services/chat](backend/services/chat/) | 8002 | Conversations, ownership checks and saved messages |
| [backend/services/agent](backend/services/agent/) | 8003 | LangChain, LangGraph, file uploads, model calls and generated files |
| [backend/services/billing](backend/services/billing/) | 8004 | Razorpay orders and payment verification |
| [backend/shared](backend/shared/) | — | Shared Redis client |
| [backend/test](backend/test/) | — | Node.js tests for conversation access and persistence |

## Local setup

Use **Node.js 24** with npm, MongoDB and Redis. Docker Compose can start Redis using the included [Compose file](backend/docker-compose.yml). For basic chat, configure Firebase Google sign-in and a Groq API key. The other providers are listed below.

### 1. Clone and install

Run these commands from your projects directory. The backend root and each service have separate dependency lists.

```bash
git clone https://github.com/Anuragpatel078/multi_ai_agent.git
cd multi_ai_agent

npm --prefix frontend ci
npm --prefix backend ci
npm --prefix backend/gateway ci
npm --prefix backend/services/auth ci
npm --prefix backend/services/chat ci
npm --prefix backend/services/agent ci
npm --prefix backend/services/billing ci
```

### 2. Configure the environment

Create each file at the path shown. Replace the example values with your own configuration. Keep private keys and `.env` files out of Git.

**`frontend/.env`**

```dotenv
VITE_SERVER_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
VITE_RAZORPAY_KEY_ID=your_razorpay_test_key_id
```

Enable Google sign-in in Firebase Authentication and add `localhost` to the authorized domains. If you use your own Firebase project, update the web app configuration in [frontend/utils/firebase.js](frontend/utils/firebase.js) and set the same project ID in the auth service.

**`backend/gateway/.env`**

```dotenv
PORT=8000
FRONTEND_URL=http://localhost:5173
REDIS_URL=redis://localhost:6379
AUTH_SERVICE=http://localhost:8001
CHAT_SERVICE=http://localhost:8002
AGENT_SERVICE=http://localhost:8003
BILLING_SERVICE=http://localhost:8004
```

**`backend/services/auth/.env`**

```dotenv
PORT=8001
MONGODB_URI=mongodb://127.0.0.1:27017/agentverse
REDIS_URL=redis://localhost:6379
FIREBASE_PROJECT_ID=your_firebase_project_id
```

**`backend/services/chat/.env`**

```dotenv
PORT=8002
MONGODB_URI=mongodb://127.0.0.1:27017/agentverse
```

**`backend/services/agent/.env`**

```dotenv
PORT=8003
MONGODB_URI=mongodb://127.0.0.1:27017/agentverse
REDIS_URL=redis://localhost:6379
AUTH_SERVICE=http://localhost:8001
CHAT_SERVICE=http://localhost:8002
GROQ_API_KEY=your_groq_api_key
```

Add these variables to the agent service for the features you want to use.

| Feature | Additional agent variables |
| --- | --- |
| Web search | `TAVILY_API_KEY` |
| Image analysis | `GOOGLE_API_KEY` |
| PDF Q&A | `GOOGLE_API_KEY`, `QDRANT_URL` and `QDRANT_API_KEY` for an authenticated Qdrant instance |
| S3 file downloads | `AWS_REGION`, `AWS_BUCKET_NAME`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` |

**`backend/services/billing/.env`**

```dotenv
PORT=8004
MONGODB_URI=mongodb://127.0.0.1:27017/agentverse
AUTH_SERVICE=http://localhost:8001
RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_secret
```

Use the same Razorpay key ID on the frontend and backend. Only the billing service needs the secret. You can leave the billing service stopped while testing basic chat.

### 3. Start the app

Start MongoDB separately. If you use the included Compose file, run `docker compose -f backend/docker-compose.yml up -d` from the repository root to start Redis.

Run each command in its own terminal from the repository root.

```bash
npm --prefix backend/services/auth run dev
npm --prefix backend/services/chat run dev
npm --prefix backend/services/agent run dev
npm --prefix backend/services/billing run dev
npm --prefix backend/gateway run dev
npm --prefix frontend run dev
```

Open [localhost:5173](http://localhost:5173/) and check the [local gateway](http://localhost:8000/). Keep the browser and gateway on the same hostname for local testing.

### 4. Run checks

```bash
npm --prefix backend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

The [chat tests](backend/test/chat.test.js) cover invalid requests, access to another user’s conversation, and saving and reloading messages. The production frontend build goes to `frontend/dist/`.

## API

Use the [deployed gateway](https://d25nzmbkpdgo49.cloudfront.net/) or `http://localhost:8000`. Send a Firebase ID token to the login route and include the resulting `session` cookie on subsequent requests. The [Axios client](frontend/utils/axios.js) sets `withCredentials: true`.

| Method | Gateway path | Purpose |
| --- | --- | --- |
| GET | `/` | Check gateway reachability |
| POST | `/api/auth/login` | Exchange `{ "token": "<Firebase ID token>" }` for a session |
| GET | `/api/me` | Read the current user, plan and credit balance |
| GET | `/api/auth/logout` | End the session |
| GET | `/api/chat/create-conversation` | Create a conversation and return its `_id` |
| GET | `/api/chat/get-conversations` | List the user’s conversations |
| GET | `/api/chat/get-messages/:conversationId` | Read a conversation in chronological order |
| POST | `/api/chat/update-conversation` | Update a title using `id` and `title` |
| POST | `/api/chat/save-message` | Save a message in a conversation |
| POST | `/api/agent/chat` | Route a prompt and save both sides of the exchange |
| POST | `/api/billing/create` | Create a Razorpay order for a selected plan |
| POST | `/api/billing/verify` | Verify the payment and apply credits |

### Example agent request

After signing in, use the `_id` returned by `GET /api/chat/create-conversation` as `conversationId` in `POST /api/agent/chat`.

```json
{
  "conversationId": "67c811d50c3e763a88a031c1",
  "agent": "coding",
  "prompt": "Create a responsive study timer using HTML, CSS and JavaScript."
}
```

Send JSON for text prompts. For uploads, send `multipart/form-data` with the same fields and a single `file`. The response can contain `answer`, `images`, `artifacts` and the remaining `credits`.

## AWS deployment

| Component | Deployment |
| --- | --- |
| [Web app](https://d1kpm7hvfo5pg2.cloudfront.net/) | React build hosted on Amazon S3 and served through CloudFront |
| [API gateway](https://d25nzmbkpdgo49.cloudfront.net/) | CloudFront → Application Load Balancer → Express gateway |
| Backend | Five Docker images in Amazon ECR, deployed on ECS Fargate with Service Connect |
| [GitHub Actions](https://github.com/Anuragpatel078/multi_ai_agent/actions/workflows/deploy.yml) | Deployment workflow triggered by pushes to `main` |

The [deployment workflow](.github/workflows/deploy.yml) expects existing AWS resources. It builds images from the `backend/` context, pushes them to ECR, requests new ECS deployments, builds the frontend, syncs it to S3 and invalidates CloudFront.

- **ECR repositories** are `gateway`, `auth-service`, `chat-service`, `agent-service` and `billing-service`.
- **ECS runtime settings** belong in each service’s task configuration. Use Service Connect names such as `http://auth:8001` and `http://chat:8002` for internal calls. Set the gateway’s `FRONTEND_URL` to the frontend origin without a trailing slash.
- **Storage** should use separate buckets for the frontend and generated files. The workflow uses `aws s3 sync --delete`, so objects outside the frontend build can be removed from its destination.

### GitHub Actions settings

The workflow reads these repository secrets.

| Purpose | Secret names |
| --- | --- |
| AWS credentials and region | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_ACCOUNT_ID` |
| ECS cluster and services | `ECS_CLUSTER`, `GATEWAY_SERVICE`, `AUTH_SERVICE`, `CHAT_SERVICE`, `AGENT_SERVICE`, `BILLING_SERVICE` |
| Frontend hosting | `S3_BUCKET_NAME`, `CLOUDFRONT_DISTRIBUTION_ID` |

The five service secrets above hold **ECS service names**. The similarly named variables in the gateway’s environment hold **internal HTTP URLs**.

### Frontend build settings

[Vite reads client variables at build time](https://vite.dev/guide/env-and-mode). The current workflow runs `npm run build` without mapping the three frontend values below. Before deploying, create the three repository variables under **Settings → Secrets and variables → Actions → Variables** and use this configuration for the **Build frontend** step.

```yaml
- name: Build frontend
  working-directory: frontend
  env:
    VITE_SERVER_URL: ${{ vars.VITE_SERVER_URL }}
    VITE_FIREBASE_API_KEY: ${{ vars.VITE_FIREBASE_API_KEY }}
    VITE_RAZORPAY_KEY_ID: ${{ vars.VITE_RAZORPAY_KEY_ID }}
  run: npm run build
```

For this deployment, `VITE_SERVER_URL` is `https://d25nzmbkpdgo49.cloudfront.net`. Add `d1kpm7hvfo5pg2.cloudfront.net` to Firebase Authentication’s authorized domains. Only put browser-visible values in `VITE_*` variables.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Blank page with `auth/invalid-api-key` | Check the Firebase web API key at build time, rebuild and publish the frontend. |
| Production requests go to localhost or the frontend domain | Check `VITE_SERVER_URL` and confirm CloudFront serves the rebuilt `index.html`. |
| `401` from `/api/me` | Expected before sign-in. After login, check the session cookie and the exact CORS origin. |
| `402` or `429` from the agent route | Check the credit balance or wait for the `Retry-After` interval. |
| `404` on login | Check that the auth task uses the `auth-service` image and port 8001. |
| `503` on agent requests | Check the agent container logs, Redis URL, MongoDB connection and port 8003. |

## Contributing

Run the checks above and open a pull request with the change and a short test description. For deployment issues, include the failing route and status code. Remove tokens, cookies and private keys from logs before sharing them.

Built by [Anurag Patel](https://github.com/Anuragpatel078).
