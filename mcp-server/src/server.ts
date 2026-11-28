import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { SERVER_NAME, SERVER_VERSION } from './constants.js';
import { registerAnalyticsTools } from './tools/analytics.js';
import { registerExamTools } from './tools/exams.js';
import { registerSubmissionTools } from './tools/submissions.js';
import { registerResources } from './resources/index.js';
import { registerPrompts } from './prompts/index.js';

/**
 * Factory creating a configured Exam System MCP server instance
 * with all tools, resources, and prompts registered.
 */
export function createExamMcpServer(): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION
  });

  registerAnalyticsTools(server);
  registerExamTools(server);
  registerSubmissionTools(server);
  registerResources(server);
  registerPrompts(server);

  return server;
}
