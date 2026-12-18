import chalk from "chalk";
import boxen from "boxen";
import figlet from "figlet";

export function printBanner() {
  const title = figlet.textSync("code-cli", { font: "Standard" });
  const panel = boxen(
    chalk.cyan("Learn the Claude Agent SDK through code cli platform\n") +
      chalk.dim("Production Ready project"),
    { padding: 1, borderColor: "cyan" },
  );

  console.log(title);
  console.log(panel);
}
