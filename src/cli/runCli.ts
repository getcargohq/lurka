import type { CliEnvironment } from '../types';
import { parseCommand } from './arguments';
import { runCheck } from './check';
import { CHECK_HELP, GENERAL_HELP } from './help';
import { CLI_VERSION } from './version';

/** The whole command line: parses the words and runs the command, answering the exit code. */
export async function runCli(argv: string[], environment: CliEnvironment): Promise<number> {
  const command = parseCommand(argv);
  const { writeOut, writeError } = environment.output;
  if (command.outcome === 'version') {
    writeOut(`${CLI_VERSION}\n`);
    return 0;
  }
  if (command.outcome === 'help') {
    writeOut(command.topic === 'check' ? CHECK_HELP : GENERAL_HELP);
    return 0;
  }
  if (command.outcome === 'notParsed') {
    writeError(`${command.message}\n`);
    return 2;
  }
  return runCheck(command.request, environment);
}
