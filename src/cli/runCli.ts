import type { CliEnvironment } from '../types';
import { parseCommand } from './arguments';
import { runCheck } from './check';
import { checkHelp, generalHelp } from './help';
import { cliVersion } from './version';

/** The whole command line: parses the words and runs the command, answering the exit code. */
export async function runCli(argv: string[], environment: CliEnvironment): Promise<number> {
  const command = parseCommand(argv);
  const { writeOut, writeError } = environment.output;
  if (command.outcome === 'version') {
    writeOut(`${cliVersion}\n`);
    return 0;
  }
  if (command.outcome === 'help') {
    writeOut(command.topic === 'check' ? checkHelp : generalHelp);
    return 0;
  }
  if (command.outcome === 'notParsed') {
    writeError(`${command.message}\n`);
    return 2;
  }
  return runCheck(command.request, environment);
}
