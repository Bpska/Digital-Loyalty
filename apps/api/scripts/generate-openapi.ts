import 'reflect-metadata';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { createApplication } from '../src/bootstrap';

async function generate(): Promise<void> {
  const app = await createApplication();
  await app.init();
  const config = new DocumentBuilder()
    .setTitle('Logisaar Platform API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  const outputDirectory = resolve(process.cwd(), '../../packages/contracts');
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(resolve(outputDirectory, 'openapi.json'), `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  await app.close();
}

void generate();
