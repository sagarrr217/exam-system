#!/usr/bin/env node
import express from 'express';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { getDatabaseLocationSummary, prisma } from './config/db.js';
import { SERVER_NAME, SERVER_VERSION } from './constants.js';
import { createExamMcpServer } from './server.js';

function printHelp(): void {
  console.error(`${SERVER_NAME} v${SERVER_VERSION}

Usage:
  node dist/index.js           Run over stdio transport (default for desktop/IDE MCP clients)
  node dist/index.js --http    Run over Streamable HTTP transport on /mcp
  node dist/index.js --help    Show this help message

Environment Variables:
  DATABASE_URL   Optional Prisma SQLite URL (defaults to ../backend/prisma/dev.db)
  TRANSPORT      'stdio' (default) or 'http'
  MCP_PORT       Port for Streamable HTTP mode (default: 3100)
  HOST           Bind host for Streamable HTTP mode (default: 127.0.0.1)`);
}

async function runStdio(): Promise<void> {
  const server = createExamMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[${SERVER_NAME}] running via stdio (DB: ${getDatabaseLocationSummary()})`);
}

async function runHttp(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'healthy',
      server: SERVER_NAME,
      version: SERVER_VERSION,
      transport: 'streamable-http'
    });
  });

  app.post('/mcp', async (req, res) => {
    const server = createExamMcpServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true
    });

    res.on('close', () => {
      transport.close().catch((err) => {
        console.error('Error closing StreamableHTTP transport:', err);
      });
      server.close().catch((err) => {
        console.error('Error closing MCP server instance:', err);
      });
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error('Error handling MCP HTTP request:', error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal server error' },
          id: null
        });
      }
    }
  });

  const port = parseInt(process.env.MCP_PORT || process.env.PORT || '3100', 10);
  const host = process.env.HOST || '127.0.0.1';

  app.listen(port, host, () => {
    console.error(
      `[${SERVER_NAME}] Streamable HTTP listening at http://${host}:${port}/mcp (DB: ${getDatabaseLocationSummary()})`
    );
  });
}

async function shutdown(signal: string): Promise<void> {
  console.error(`[${SERVER_NAME}] received ${signal}, disconnecting database...`);
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  if (args.has('--help') || args.has('-h')) {
    printHelp();
    await prisma.$disconnect();
    return;
  }

  const useHttp = args.has('--http') || process.env.TRANSPORT === 'http';
  if (useHttp) {
    await runHttp();
  } else {
    await runStdio();
  }
}

main().catch(async (error) => {
  console.error(`[${SERVER_NAME}] Fatal startup error:`, error);
  await prisma.$disconnect();
  process.exit(1);
});
