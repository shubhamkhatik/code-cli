# code-cli

A Cursor CLI-style interactive coding assistant built with TypeScript and the [Claude Agent SDK](https://www.npmjs.com/package/@anthropic-ai/claude-agent-sdk). It brings an agentic coding workflow directly to your terminal with three operating modes (`agent`, `ask`, and `plan`), streaming multi-turn chat, live mid-session mode switching, and one-shot prompt execution.

---

## Features

- **Three Operating Modes** — Switch between `agent`, `ask`, and `plan` modes at startup or mid-session.
- **Guided Startup (`wakeup`)** — Displays the ASCII welcome banner, validates your environment, renders color-coded mode panels, lets you pick a mode interactively, and drops straight into chat.
- **Interactive Streaming Chat (`chat`)** — Multi-turn terminal conversation backed by an async streaming input queue (`InputQueue`) and live spinner feedback.
- **One-Shot Prompts (`talk`)** — Send a single prompt directly to the agent without entering an interactive loop.
- **Mid-Session Slash Commands** — Switch modes (`/mode`), inspect context window usage (`/context`), list commands (`/help`), or quit (`/exit`).
- **Environment Preflight (`doctor`)** — Verifies Node.js version (`>= 20`) and checks that `ANTHROPIC_API_KEY` is configured.
- **Structured Agent Output** — Color-coded formatting for system init messages, context compaction notices, assistant text, tool calls, tool results, and final turn/cost summaries.

---

## The Three Modes

Modes control both the SDK `permissionMode` and the allowed/disallowed tool lists (defined in `src/agent/modes.ts` and `src/config/constants.ts`).

| Mode | SDK `permissionMode` | Allowed Tools | Disallowed Tools | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **`agent`** | `acceptEdits` | `Read`, `Edit`, `Write`, `Bash`, `Glob`, `Grep` | — | Full agent loop: read, edit, write files, and run commands |
| **`ask`** | `dontAsk` | `Read`, `Glob`, `Grep`, `WebSearch`, `WebFetch` | `Edit`, `Write`, `Bash` | Read-only exploration and Q&A without modifying files |
| **`plan`** | `plan` | `Read`, `Glob`, `Grep`, `WebSearch`, `WebFetch` | `Edit`, `Write`, `Bash` | Explore the codebase and propose a plan without applying edits |

---

## Prerequisites

- **Node.js** `>= 20`
- **pnpm** (`12.30.1` configured in `package.json`)
- **Anthropic API Key** (`ANTHROPIC_API_KEY`)

---

## Installation & Setup

1. **Install dependencies**

   ```bash
   pnpm install
   ```

2. **Configure environment variables**

   Create a `.env` file in the project root with your Anthropic API key:

   ```env
   ANTHROPIC_API_KEY=your_api_key_here
   ```

   > **Note:** `src/config/env.ts` loads `.env` via `dotenv/config`. There is currently no `.env.example` template in the repository root, so create `.env` directly.

3. **Verify your environment**

   ```bash
   pnpm dev doctor
   ```

4. **Build and run (optional compiled mode)**

   ```bash
   pnpm build
   pnpm start -- wakeup
   ```

---

## CLI Commands

Run commands in development with `pnpm dev <command>`, or against the compiled build with `pnpm start -- <command>` (or `node dist/index.js <command>`).

| Command | Description | Options |
| :--- | :--- | :--- |
| `wakeup` | Prints the banner, runs `doctor`, shows mode panels, opens the interactive mode picker, and starts `chat`. | — |
| `chat` | Starts an interactive streaming chat session. | `-m, --mode <mode>` (`agent` \| `ask` \| `plan`, default: `agent`)<br>`-v, --verbose` (show agent loop message types) |
| `talk <prompt>` | Sends a single one-shot prompt to the agent (runs in `agent` mode). | `-v, --verbose` (show verbose agent output) |
| `doctor` | Checks that Node.js is `>= 20` and `ANTHROPIC_API_KEY` is set. | — |
| `banner` | Displays the `figlet` + `boxen` welcome banner. | — |
| `hello` | Prints `Hello World`. | — |

### Usage Examples

```bash
# Recommended guided start (banner → preflight → mode picker → chat)
pnpm dev wakeup

# Start interactive chat directly in a specific mode
pnpm dev chat --mode agent
pnpm dev chat --mode ask
pnpm dev chat --mode plan

# Start chat with verbose SDK message logging
pnpm dev chat --mode plan --verbose

# Send a one-shot prompt
pnpm dev talk "Summarize the structure of src/"
pnpm dev talk "Find where modes are configured" --verbose

# Check environment readiness
pnpm dev doctor

# Show the welcome banner
pnpm dev banner
```

---

## In-Session Slash Commands

While inside an interactive `chat` session, you can use the following slash commands:

| Command | Description |
| :--- | :--- |
| `/mode agent\|ask\|plan` | Switch the active permission mode mid-session via `setPermissionMode()` |
| `/context` | Print context window usage as JSON (via `getContextUsage()`) |
| `/help` | Display the list of available slash commands |
| `/exit` | Close the input queue, terminate the session, and exit |

---

## Default Session Configuration

All modes share the following base SDK options defined in `src/agent/modes.ts`:

| Option | Value |
| :--- | :--- |
| `model` | `"Claude Haiku 5.5"` |
| `maxTurns` | `10` |
| `maxBudgetUsd` | `2.0` |
| `effort` | `"medium"` |
| `settingSources` | `["project"]` |

Each completed turn displays the final response along with turn count and cost (e.g., `Done · 3 turns · $0.0124`).

---

## Architecture & Flow

```mermaid
flowchart TD
    Entry["src/index.ts"] --> CLI["src/cli.ts (Commander)"]
    CLI --> Wakeup["commands/wakeup.ts"]
    CLI --> Chat["commands/chat.ts"]
    CLI --> Talk["agent/run-query.ts"]
    CLI --> Doctor["config/env.ts"]
    CLI --> Banner["ui/banner.ts"]

    Wakeup --> Banner
    Wakeup --> Doctor
    Wakeup --> Chat

    Chat --> Session["agent/create-session.ts"]
    Session --> Queue["agent/input-queue.ts"]
    Session --> Modes["agent/modes.ts"]
    Talk --> Modes

    Modes --> SDK["@anthropic-ai/claude-agent-sdk"]
    Queue --> SDK
    SDK --> Handler["agent/mesage-handler.ts"]
    Handler --> UI["ui/format.ts & ui/spinner.ts"]
```

### Project Structure

```text
code-cli/
├── src/
│   ├── index.ts                # CLI entrypoint
│   ├── cli.ts                  # Commander program & command definitions
│   ├── agent/
│   │   ├── create-session.ts   # Creates streaming-input SDK sessions
│   │   ├── input-queue.ts      # Bridges terminal input to SDK AsyncGenerator
│   │   ├── mesage-handler.ts   # Formats SDK messages (system, assistant, tools, result)
│   │   ├── modes.ts            # Mode definitions, tool lists, and base SDK options
│   │   ├── permissions.ts      # Standalone CanUseTool prompt helper (not wired into modes.ts)
│   │   └── run-query.ts        # One-shot query runner used by `talk`
│   ├── commands/
│   │   ├── chat.ts             # Interactive streaming chat loop & slash commands
│   │   └── wakeup.ts           # Guided startup: banner, doctor, mode picker, chat
│   ├── config/
│   │   ├── constants.ts        # CLI_MODES, MODE_DESCRIPTIONS, SLASH_COMMANDS
│   │   └── env.ts              # dotenv loading, Node >= 20 check, API key validation
│   └── ui/
│       ├── banner.ts           # figlet + boxen welcome banner
│       ├── format.ts           # chalk output helpers and truncate utility
│       └── spinner.ts          # ora loading spinner wrapper
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
└── tsconfig.json
```

---

## Tech Stack

- **Runtime & Language:** Node.js (`>= 20`), TypeScript (`^7.0.2`), ESM (`"type": "module"`)
- **AI SDK:** `@anthropic-ai/claude-agent-sdk` (`^0.3.351`)
- **CLI & Prompts:** `commander`, `@inquirer/prompts`
- **Terminal UI:** `chalk`, `boxen`, `figlet`, `ora`
- **Utilities:** `dotenv`, `execa`, `tsx`

---

## License

ISC (as declared in `package.json`).
