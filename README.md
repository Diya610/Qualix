# Qualix

### Spot bugs before your users do.

Qualix is an AI-powered autonomous software testing platform that uses real browser automation and large language models (LLMs) to inspect web applications, execute testing workflows, and identify potential issues.

## Why Qualix?

Modern software development moves quickly, but testing is often still manual, repetitive, and time-consuming.

Qualix aims to make browser-based testing more efficient by combining Playwright automation with LLM-driven decision-making. It allows developers to define testing objectives in natural language and lets an autonomous agent interact with the application to complete them.

## 🚀 Live Demo

**Try Qualix:** https://qualix-v1ep.onrender.com

Qualix is an autonomous AI-powered browser testing platform that uses Playwright, LangGraph and Gemini to execute browser tasks, inspect web applications and generate test reports.

### Key Features

- **Open Source:** Self-hostable and released under the Apache License 2.0.
- **LLM Agnostic:** Supports multiple LLM providers, including OpenAI, Anthropic, Google, Ollama, and LM Studio.
- **Privacy Oriented:** Supports locally hosted models through Ollama and LM Studio, allowing execution without sending application data to external model providers.
- **Cross-Platform:** Runs on Windows, macOS, and Linux using Node.js.
- **Headless and Visible Execution:** Supports browser automation in server environments as well as visible browser sessions on local machines.
- **DOM-Driven Automation:** Uses a structured representation of the webpage DOM to understand and interact with UI elements without relying on vision models.
- **QA and RPA Workflows:** Designed for software testing, with support for repetitive browser-based tasks such as form filling and navigation.

## How It Works

Qualix uses a LangGraph state machine to coordinate the autonomous testing workflow.

The workflow consists of three main stages:

1. **Observe:** Captures the current browser state and converts the webpage into structured context.
2. **Decide:** Sends the observed context and testing objective to the configured LLM to determine the next action.
3. **Execute:** Performs the selected browser action and updates the state.

This cycle continues until the objective is completed or the configured recursion limit is reached.

## DOM Tree Representation

Qualix generates a simplified Abstract Syntax Tree (AST) from the live webpage DOM.

The resulting representation is compact and optimized for LLM processing.

It includes:

- Interactive and actionable elements prioritized in the tree.
- Relevant attributes such as type, name, placeholder, aria-label, role, value, selected, options, href, and src.
- Derived labels and contextual information from nearby semantic hints.
- Significant container ancestors to preserve the surrounding UI context.
- Deduplication and bounded output size to reduce prompt overhead.
- Normalized CSS class aliases to minimize noise from dynamically generated class names.
- Dropdown options serialized as value-label pairs to help the model select the correct option.

This approach provides the agent with structured information about the webpage while keeping model input concise.

## What Can Qualix Do?

The browser automation toolset supports:

- Click elements using HTML attributes such as ID, name, placeholder, aria-label, role, text, href, and tag.
- Fill individual form fields or multiple fields.
- Upload files.
- Select dropdown options.
- Press Enter.
- Navigate to URLs.
- Wait for dynamic webpage content to settle.
- Inspect captured network and browser console logs.
- Inspect transient UI messages.
- Send summary emails.
- Mark a testing objective as completed.

## Supported LLM Providers

Qualix supports the following providers through its model controller:

| Provider | Support |
|---|---|
| OpenAI | Supported |
| Anthropic | Supported |
| Google | Supported |
| Ollama | Supported |
| LM Studio | Supported |

The selected model must support native tool calling. If it does not, the application fails during startup rather than proceeding with an incompatible configuration.

## Requirements

Before running Qualix, ensure you have:

- Node.js 20 or newer
- npm
- A Playwright-compatible browser environment
- An API key for your selected cloud-based LLM provider, if applicable

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Diya610/Qualix.git
cd Qualix
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Install Playwright Browsers

```bash
npx playwright install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the project root.

Choose your LLM provider:

```env
LLM=google
```

Supported values:

```env
LLM=ollama
LLM=openai
LLM=anthropic
LLM=google
LLM=lmstudio
```

### 5. Configure Your Selected Provider

**Google**

```env
GOOGLE_API_KEY=your-google-api-key
LLM_MODEL=your-model-name
```

**OpenAI**

```env
OPENAI_API_KEY=your-openai-api-key
LLM_MODEL=gpt-4o
```

**Anthropic**

```env
ANTHROPIC_API_KEY=your-anthropic-api-key
LLM_MODEL=your-model-name
```

**Ollama**

Start the local Ollama server:

```bash
ollama serve
```

Configure:

```env
OLLAMA_BASE_URL=http://localhost:11434
LLM_MODEL=your-model-name
```

**LM Studio**

Start the local inference server through LM Studio and configure the required model and server settings.

```env
LLM_MODEL=your-local-model-name
```

Never commit your `.env.local` file or expose API keys publicly.

## Configuration

Qualix reads its runtime configuration from environment variables.

| Variable | Purpose |
|---|---|
| `LLM` | Selects the LLM provider |
| `LLM_MODEL` | Specifies the model |
| `OBJECTIVE` | Defines the task the agent should complete |
| `RECURSION_LIMIT` | Limits the number of workflow iterations |
| `HEADLESS` | Controls browser execution mode where supported |

Provider-specific credentials and configuration should be supplied through environment variables.

## Running Qualix

### Development Mode

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Run Compiled Application

```bash
npm start
```

## Webhook-Based Testing

Qualix includes webhook integration for triggering browser-based testing workflows from GitHub and GitLab push events.

The webhook runner processes incoming events and checks commit messages for a testing instruction.

Available endpoints:

```text
POST /webhooks/github
POST /webhooks/gitlab
POST /webhooks/gitlab/onprem
```

Start the webhook server:

```bash
npm run dev:webhook
```

Build and run the production version:

```bash
npm run build
npm run start:webhook
```

### Webhook Configuration

| Variable | Purpose |
|---|---|
| `WEBHOOK_PORT` | Webhook server port (default: 8787) |
| `GITHUB_WEBHOOK_SECRET` | GitHub signature validation |
| `GITLAB_WEBHOOK_TOKEN` | GitLab webhook token validation |
| `GITLAB_ONPREM_WEBHOOK_TOKEN` | Optional dedicated on-premise token |
| `GITLAB_ONPREM_BASE_URL` | Optional project URL allowlist |
| `HEADLESS` | Recommended for server environments |
| `RECURSION_LIMIT` | Optional agent loop limit |

Only push events are processed. Testing objectives are queued and executed sequentially to avoid multiple browser sessions interfering with each other.

## Project Structure

```text
Qualix/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   └── pages/
│   └── package.json
│
├── src/
│   ├── nodes/
│   │   ├── observeNode.ts
│   │   ├── decideNode.ts
│   │   └── executeNode.ts
│   ├── tools/
│   ├── tests/
│   ├── index.ts
│   ├── server.ts
│   ├── worker.ts
│   └── modelController.ts
│
├── OPERATING_ENVIRONMENTS/
├── .env.local
├── package.json
└── README.md
```

## Project Status

Qualix is an evolving project focused on making autonomous browser testing more accessible and practical.

Its architecture emphasizes:

- Explicit browser actions.
- Structured DOM-based observations.
- LLM-guided decision-making.
- Observable execution through logs.
- Flexible model provider integration.
- Self-hosted execution and privacy-conscious workflows.

## Contributing

Contributions, suggestions, and improvements are welcome.

If you find Qualix useful, consider starring the repository or sharing it with other developers.

## License

Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) for details.
