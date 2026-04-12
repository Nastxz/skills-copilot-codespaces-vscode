type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

/**
 * Minimal structured logger. Works in both Node.js (main process) and
 * the browser renderer. Set STREAMVAULT_LOG_LEVEL=debug for verbose output.
 */
export class Logger {
  private static globalLevel: LogLevel = 'info';

  static setLevel(level: LogLevel): void {
    Logger.globalLevel = level;
  }

  static forModule(moduleName: string): Logger {
    return new Logger(moduleName);
  }

  private constructor(private readonly moduleName: string) {}

  debug(message: string, data?: unknown): void {
    this.log('debug', message, data);
  }

  info(message: string, data?: unknown): void {
    this.log('info', message, data);
  }

  warn(message: string, data?: unknown): void {
    this.log('warn', message, data);
  }

  error(message: string, data?: unknown): void {
    this.log('error', message, data);
  }

  private log(level: LogLevel, message: string, data?: unknown): void {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[Logger.globalLevel]) return;
    const prefix = `[${new Date().toISOString()}] [${level.toUpperCase()}] [${this.moduleName}]`;
    const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
    if (data !== undefined) {
      fn(prefix, message, data);
    } else {
      fn(prefix, message);
    }
  }
}
