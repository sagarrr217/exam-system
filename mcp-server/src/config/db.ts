import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve paths relative to compiled dist/config/db.js or src/config/db.ts -> mcp-server root -> repo root
const mcpServerRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(mcpServerRoot, '..');
const backendPrismaDir = path.resolve(repoRoot, 'backend/prisma');
const backendEnvPath = path.resolve(repoRoot, 'backend/.env');
const mcpEnvPath = path.resolve(mcpServerRoot, '.env');

// Load optional .env files without writing anything to stdout
if (fs.existsSync(mcpEnvPath)) {
  dotenv.config({ path: mcpEnvPath });
}
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
}

/**
 * Resolve SQLite DATABASE_URL to an absolute path so the MCP server works
 * reliably regardless of which working directory the MCP client spawns it from.
 */
export function resolveDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL?.trim();

  if (!configured) {
    const defaultDb = path.resolve(backendPrismaDir, 'dev.db');
    return `file:${defaultDb.replace(/\\/g, '/')}`;
  }

  if (configured.startsWith('file:./') || configured.startsWith('file:../')) {
    const relPath = configured.slice('file:'.length);
    const resolved = path.resolve(backendPrismaDir, relPath);
    return `file:${resolved.replace(/\\/g, '/')}`;
  }

  return configured;
}

const resolvedDatabaseUrl = resolveDatabaseUrl();
process.env.DATABASE_URL = resolvedDatabaseUrl;

const globalForPrisma = globalThis as unknown as {
  examMcpPrisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.examMcpPrisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolvedDatabaseUrl
      }
    },
    log: ['error']
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.examMcpPrisma = prisma;
}

export function getDatabaseLocationSummary(): string {
  return resolvedDatabaseUrl;
}
