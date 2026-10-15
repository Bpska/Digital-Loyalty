import fs from 'fs';
import path from 'path';

const projectOutput = JSON.parse(
  fs.readFileSync(
    'C:/Users/bpska/.gemini/antigravity-ide/brain/7c48ce28-ee22-495c-8117-f91ed5311a5d/.system_generated/steps/497/output.txt',
    'utf-8'
  )
);

const screensOutput = JSON.parse(
  fs.readFileSync(
    'C:/Users/bpska/.gemini/antigravity-ide/brain/7c48ce28-ee22-495c-8117-f91ed5311a5d/.system_generated/steps/503/output.txt',
    'utf-8'
  )
);

const project = projectOutput.projects.find(p => p.name.includes('10758126497968694329')) || projectOutput.projects[0];
const screens = screensOutput.screens || [];

console.log(`Found project: ${project.title} (${project.name}) with ${screens.length} screens.`);

const baseDirs = [
  path.resolve('design'),
  path.resolve('mobile/customer_app/design'),
];

for (const baseDir of baseDirs) {
  fs.mkdirSync(path.join(baseDir, 'screens'), { recursive: true });
  fs.mkdirSync(path.join(baseDir, 'html'), { recursive: true });
}

// Save design context
const designContext = {
  projectTitle: project.title,
  projectId: project.name,
  designTheme: project.designTheme,
  designMd: project.designTheme?.designMd,
  totalScreens: screens.length,
};

for (const baseDir of baseDirs) {
  fs.writeFileSync(
    path.join(baseDir, 'design_context.json'),
    JSON.stringify(designContext, null, 2)
  );
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '_')
    .replace(/^-+|-+$/g, '');
}

async function downloadFile(url, dest) {
  if (!url) return;
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`Failed to download ${url}: ${res.statusText}`);
    return;
  }
  const arrayBuffer = await res.arrayBuffer();
  fs.writeFileSync(dest, Buffer.from(arrayBuffer));
}

// Download assets
async function run() {
  const screenEntries = [];

  for (let i = 0; i < screens.length; i++) {
    const s = screens[i];
    const nn = String(i + 1).padStart(2, '0');
    const slug = slugify(s.title || `screen_${i + 1}`);
    const pngName = `${nn}_${slug}.png`;
    const htmlName = `${nn}_${slug}.html`;

    console.log(`[${i + 1}/${screens.length}] Processing ${s.title}...`);

    for (const baseDir of baseDirs) {
      const pngPath = path.join(baseDir, 'screens', pngName);
      const htmlPath = path.join(baseDir, 'html', htmlName);

      if (s.screenshot?.downloadUrl) {
        await downloadFile(s.screenshot.downloadUrl, pngPath);
      }
      if (s.htmlCode?.downloadUrl) {
        await downloadFile(s.htmlCode.downloadUrl, htmlPath);
      }
    }

    screenEntries.push({
      index: i + 1,
      nn,
      id: s.name.split('/').pop(),
      title: s.title,
      slug,
      pngName,
      htmlName,
      width: s.width,
      height: s.height,
    });
  }

  console.log('All screens and HTML downloaded successfully.');
}

run().catch(console.error);
