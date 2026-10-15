import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import type { Environment } from './config/environment';
import { createApplication } from './bootstrap';

async function bootstrap(): Promise<void> {
  const app = await createApplication();
  const config = app.get(ConfigService<Environment, true>);
  const port = Number(config.get('PORT', { infer: true }));
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
