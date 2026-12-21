import { Command } from "commander";
import { printBanner } from "./ui/banner.js";
import { checkEnvironment, requireApiKey } from "./config/env.js";
import { runQuery } from "./agent/run-query.js";
import { wakeUp } from "./commands/wakeup.js";
import { startChat } from "./commands/chat.js";
import { CliMode, parseCliMode } from "./agent/modes.js";

function parseMode(value: string): CliMode {
  const mode = parseCliMode(value);
  if (!mode) {
    throw new Error(`Invalid mode "${value}". Use agent, ask, or plan.`);
  }
  return mode;
}

export function createCli() {
  const program = new Command()
    .name("code-cli")
    .description("Learn the Claude Agent SDK through a Cursor-like CLI")
    .version("0.1.0");

  program
    .command("hello")
    .description("Print a greeting")
    .action(() => {
      console.log("Hello World");
    });

  program
    .command("banner")
    .description("Show the welcome banner")
    .action(() => {
      printBanner();
    });

  program
    .command("doctor")
    .description("Check environment is ready")
    .action(() => {
      checkEnvironment();
    });

  program
    .command("talk")
    .description("Send one shot prompt to the agent")
    .argument("<prompt>", "The prompt to send to the agent")
    .option("-v, --verbose", "Show verbose output")
    .action(async (prompt: string, opts: { verbose?: boolean }) => {
      requireApiKey();
      await runQuery(prompt, { verbose: opts.verbose });
    });

  program
    .command("wakeup")
    .description("Banner, preflight, mode picker, then chat")
    .action(async () => {
      await wakeUp();
    });

  program
    .command("chat")
    .description("Interactive streaming chat session")
    .option("-m, --mode <mode>", "agent | ask | plan", "agent")
    .option("-v, --verbose", "Show agent loop message types", false)
    .action(async (opts: { mode: string; verbose: boolean }) => {
      requireApiKey();
      await startChat({ mode: parseMode(opts.mode), verbose: opts.verbose });
    });

  program.action(() => {
    program.help();
  });

  return program;
}
