import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import type { Environment } from './config/environment';
import { createApplication } from './bootstrap';
import { markShuttingDown, stopBackpressureMonitor } from './common/http/backpressure.hook';

async function bootstrap(): Promise<void> {
  const app = await createApplication();
  const config = app.get(ConfigService<Environment, true>);
  const logger = app.get(Logger);
  const port = Number(config.get('PORT', { infer: true }));

  const shutdownTimeoutMs = Number(process.env.SHUTDOWN_TIMEOUT_MS ?? 25_000);
  const drainDelayMs = Number(
    process.env.SHUTDOWN_DRAIN_DELAY_MS ?? (process.env.NODE_ENV === 'production' ? 3_000 : 0),
  );
  let shuttingDown = false;

  const gracefulShutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    markShuttingDown();
    logger.log(`Received ${signal}; marking readiness draining and closing server...`);

    const forceTimer = setTimeout(() => {
      logger.error(`Graceful shutdown timed out after ${shutdownTimeoutMs}ms; forcing exit`);
      process.exit(1);
    }, shutdownTimeoutMs);
    forceTimer.unref();

    try {
      if (drainDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, drainDelayMs));
      }
      await app.close();
      stopBackpressureMonitor();
      clearTimeout(forceTimer);
      logger.log('Graceful shutdown completed cleanly.');
      process.exit(0);
    } catch (error) {
      logger.error(`Error during graceful shutdown: ${(error as Error).message}`);
      clearTimeout(forceTimer);
      process.exit(1);
    }
  };

  process.once('SIGTERM', (sig) => void gracefulShutdown(sig));
  process.once('SIGINT', (sig) => void gracefulShutdown(sig));

  await app.listen(port, '0.0.0.0');
}

void bootstrap();
