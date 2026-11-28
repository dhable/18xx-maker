#!/usr/bin/env node
import { CommanderError, program } from "commander";

import compile, { publish } from "#cli/compile-schemas";
import exportCommand from "#cli/exportCommand";
import print from "#cli/print";
import { UsageError } from "#cli/util";
import validate from "#cli/validate";
import version from "#cli/version";

program.version(version);
// Throw instead of exiting so every failure gets an exit code below
program.exitOverride();
// Add in commands
const compileCommand = program
  .command("compile")
  .description("compile 18xx Maker assets");
compileCommand.command("schemas", { isDefault: true }).action(compile);
compileCommand
  .command("publish")
  .description("write the schemas with their text to public/schemas")
  .action(publish);

program
  .command("validate")
  .description("validate any 18xx Maker json file")
  .arguments("<files...>")
  .action(validate);

// The options of export are also the `exports` field of a game file, which a
// flag overrides: they have no default here, see resolveExportOptions.
program
  .command("export")
  .description("export the PDF files of a game")
  .argument("[game]", "the id of a bundled game or the path of a game file")
  .option("--docs <pages>", "only these pages: map,tiles,cards,...")
  .option(
    "--layouts <layouts>",
    "all: a file for every layout of a sheet, or current",
  )
  .option(
    "--variation <n>",
    "only this map variation, or all for every one (0 is the first)",
  )
  .option("--config <file>", "a config file to export with")
  .option(
    "--assets <folder>",
    "a folder with icons, logos and trains folders of custom images (default: <game>.assets next to the game file)",
  )
  .option("--no-assets", "do not use custom images")
  .option("-o, --out <folder>", "the folder for the game folders", "render")
  .option("-j, --jobs <n>", "how many files to capture at the same time", "1")
  .option("-a, --all", "export all bundled games")
  .option("-d, --debug", "start the static server and then quit")
  .addHelpText(
    "after",
    '\nEvery option but --config, --assets, --out, --jobs, --all and --debug can also be set in the\n`exports` field of the game file, which is what they are when you do not give\nthem. What you give here wins over the game file: --layouts current turns off\n"layouts": "all".',
  )
  .action(exportCommand);

program
  .command("print")
  .description("print the PDF files of a bundled game (maker export)")
  .argument("[game]", "the id of the game to print", "1889")
  .option("-a, --all", "print all games")
  .option("-d, --debug", "start the static server and then quit")
  .action(print);

// Parse the arguments and away we go! Exit codes: 0 ok, 1 some documents
// failed (the commands set process.exitCode), 2 usage error or site not built
try {
  await program.parseAsync();
} catch (err) {
  if (err instanceof CommanderError) {
    // Commander already printed the message
    process.exitCode = err.exitCode === 0 ? 0 : 2;
  } else if (err instanceof UsageError) {
    console.error(err.message);
    process.exitCode = 2;
  } else {
    console.error(err);
    process.exitCode = 1;
  }
}
