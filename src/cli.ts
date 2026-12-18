import { Command } from "commander";
import { printBanner } from "./ui/banner.js";
import { checkEnvironment } from "./config/env.js";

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

  program.action(() => {
    program.help();
  });

  return program;
}
