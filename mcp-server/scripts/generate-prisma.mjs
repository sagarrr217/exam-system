import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mcpRoot = path.resolve(__dirname, '..');
const backendSchemaPath = path.resolve(mcpRoot, '../backend/prisma/schema.prisma');
const tempSchemaPath = path.resolve(mcpRoot, '.generated-schema.prisma');
const prismaCliEntry = path.resolve(mcpRoot, 'node_modules/prisma/build/index.js');

if (!fs.existsSync(backendSchemaPath)) {
  console.error(`Backend Prisma schema not found at: ${backendSchemaPath}`);
  process.exit(1);
}

if (!fs.existsSync(prismaCliEntry)) {
  console.error(`Prisma CLI not found at: ${prismaCliEntry}. Run npm install first.`);
  process.exit(1);
}

const rawSchema = fs.readFileSync(backendSchemaPath, 'utf8');
const outputDir = path.resolve(mcpRoot, 'node_modules/.prisma/client').replace(/\\/g, '/');

// Inject explicit output path into generator client block without modifying backend schema
const updatedSchema = rawSchema.replace(
  /generator\s+client\s*\{([\s\S]*?)\}/m,
  (match, inner) => {
    const cleanedInner = inner.replace(/^\s*output\s*=.*$/gm, '').trimEnd();
    return `generator client {\n${cleanedInner}\n  output   = "${outputDir}"\n}`;
  }
);

fs.writeFileSync(tempSchemaPath, updatedSchema, 'utf8');

try {
  execFileSync(process.execPath, [prismaCliEntry, 'generate', `--schema=${tempSchemaPath}`], {
    cwd: mcpRoot,
    stdio: 'inherit'
  });
} finally {
  if (fs.existsSync(tempSchemaPath)) {
    fs.unlinkSync(tempSchemaPath);
  }
}
