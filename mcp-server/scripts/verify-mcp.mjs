import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mcpRoot = path.resolve(__dirname, '..');
const serverEntry = path.resolve(mcpRoot, 'dist/index.js');

async function verifyStdio() {
  console.log('--- Verifying stdio transport (spawned from OS temp dir) ---');
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [serverEntry],
    cwd: os.tmpdir(),
    stderr: 'pipe'
  });

  const client = new Client({ name: 'mcp-verifier', version: '1.0.0' });
  await client.connect(transport);

  try {
    const toolsResult = await client.listTools();
    const toolNames = toolsResult.tools.map((t) => t.name);
    assert.equal(toolNames.length, 15, `Expected 15 tools, got ${toolNames.length}`);
    console.log(`✓ Listed ${toolNames.length} tools`);

    const resourcesResult = await client.listResources();
    const resourceUris = resourcesResult.resources.map((r) => r.uri);
    assert.ok(resourceUris.includes('exam://schema/question-types'));
    assert.ok(resourceUris.includes('exam://dashboard/summary'));
    console.log(`✓ Listed ${resourceUris.length} static/dynamic resources`);

    const templatesResult = await client.listResourceTemplates();
    assert.ok(
      templatesResult.resourceTemplates.some((t) => t.uriTemplate === 'exam://exams/{examId}')
    );
    console.log('✓ Listed exam://exams/{examId} resource template');

    const promptsResult = await client.listPrompts();
    assert.equal(promptsResult.prompts.length, 3);
    console.log(`✓ Listed ${promptsResult.prompts.length} prompts`);

    const schemaResource = await client.readResource({ uri: 'exam://schema/question-types' });
    const parsedSpec = JSON.parse(schemaResource.contents[0].text);
    assert.equal(parsedSpec.types.length, 7);
    console.log('✓ Read exam://schema/question-types (7 question types)');

    const summaryResource = await client.readResource({ uri: 'exam://dashboard/summary' });
    const parsedSummary = JSON.parse(summaryResource.contents[0].text);
    assert.equal(typeof parsedSummary.totalExams, 'number');
    console.log(`✓ Read exam://dashboard/summary (totalExams=${parsedSummary.totalExams})`);

    const promptData = await client.getPrompt({
      name: 'author_exam_from_topic',
      arguments: { subject: 'Computer Science', topic: 'Graphs', difficulty: 'medium' }
    });
    assert.ok(promptData.messages.length >= 1);
    console.log('✓ Resolved author_exam_from_topic prompt');

    // Read-only tool checks
    const overview = await client.callTool({
      name: 'exam_get_dashboard_overview',
      arguments: { response_format: 'json' }
    });
    assert.ok(!overview.isError, 'exam_get_dashboard_overview returned error');
    assert.ok(overview.structuredContent?.stats);
    console.log('✓ Called exam_get_dashboard_overview');

    const examsList = await client.callTool({
      name: 'exam_list_exams',
      arguments: { limit: 10, response_format: 'json' }
    });
    assert.ok(!examsList.isError);
    console.log(`✓ Called exam_list_exams (found ${examsList.structuredContent?.total ?? 0})`);

    const firstExamId = examsList.structuredContent?.exams?.[0]?.id;
    if (firstExamId) {
      const details = await client.callTool({
        name: 'exam_get_exam_details',
        arguments: { examId: firstExamId, includeAnswerKey: false, response_format: 'json' }
      });
      assert.ok(!details.isError);
      assert.equal(
        details.structuredContent.questions[0]?.options?.[0]?.isCorrect,
        undefined,
        'Answer key must be redacted when includeAnswerKey=false'
      );

      const examRes = await client.readResource({ uri: `exam://exams/${firstExamId}` });
      assert.ok(examRes.contents[0].text.includes(firstExamId));

      const csvRes = await client.callTool({
        name: 'exam_export_results_csv',
        arguments: { examId: firstExamId }
      });
      assert.ok(!csvRes.isError);
      assert.ok(csvRes.content[0].text.startsWith('Student ID,'));
      console.log('✓ Verified exam_get_exam_details, exam://exams/{examId}, and CSV export');
    }

    const studentsRes = await client.callTool({
      name: 'exam_list_students',
      arguments: { limit: 10, response_format: 'json' }
    });
    assert.ok(!studentsRes.isError);
    console.log(`✓ Called exam_list_students (total=${studentsRes.structuredContent?.total ?? 0})`);

    const submissionsRes = await client.callTool({
      name: 'exam_list_submissions',
      arguments: { limit: 10, response_format: 'json' }
    });
    assert.ok(!submissionsRes.isError);
    const firstAttemptId = submissionsRes.structuredContent?.submissions?.[0]?.attemptId;
    if (firstAttemptId) {
      const auditRes = await client.callTool({
        name: 'exam_get_submission_audit',
        arguments: { attemptId: firstAttemptId, response_format: 'json' }
      });
      assert.ok(!auditRes.isError);
      console.log('✓ Called exam_get_submission_audit');
    }

    const pendingRes = await client.callTool({
      name: 'exam_list_pending_grading',
      arguments: { limit: 10, response_format: 'json' }
    });
    assert.ok(!pendingRes.isError);
    console.log('✓ Called exam_list_pending_grading');

    const alertsRes = await client.callTool({
      name: 'exam_get_proctoring_alerts',
      arguments: { onlyExceededThreshold: false, limit: 10, response_format: 'json' }
    });
    assert.ok(!alertsRes.isError);
    console.log('✓ Called exam_get_proctoring_alerts');

    // Write + cleanup round-trip test
    const createRes = await client.callTool({
      name: 'exam_create_exam',
      arguments: {
        title: '__MCP_VERIFY_TEMP_EXAM__',
        subject: 'Verification',
        durationMinutes: 30,
        questions: [
          {
            text: '2 + 2 equals?',
            type: 'NUMERICAL',
            marks: 5,
            options: [{ text: '4', isCorrect: true }]
          }
        ]
      }
    });
    assert.ok(!createRes.isError, `Create failed: ${createRes.content?.[0]?.text}`);
    const tempExamId = createRes.structuredContent.examId;

    const addQRes = await client.callTool({
      name: 'exam_add_questions',
      arguments: {
        examId: tempExamId,
        questions: [
          {
            text: 'The Earth orbits the Sun.',
            type: 'TRUE_FALSE',
            marks: 5,
            options: [
              { text: 'True', isCorrect: true },
              { text: 'False', isCorrect: false }
            ]
          }
        ]
      }
    });
    assert.ok(!addQRes.isError);
    assert.equal(addQRes.structuredContent.totalMarks, 10);

    const publishRes = await client.callTool({
      name: 'exam_set_publish_status',
      arguments: { examId: tempExamId, isPublished: true }
    });
    assert.ok(!publishRes.isError);
    assert.equal(publishRes.structuredContent.isPublished, true);

    const dupRes = await client.callTool({
      name: 'exam_duplicate_exam',
      arguments: { examId: tempExamId, newTitle: '__MCP_VERIFY_TEMP_COPY__' }
    });
    assert.ok(!dupRes.isError);
    const dupExamId = dupRes.structuredContent.newExamId;

    // Guardrail check: confirm: false must abort
    const abortDel = await client.callTool({
      name: 'exam_delete_exam',
      arguments: { examId: tempExamId, confirm: false }
    });
    assert.equal(abortDel.isError, true);

    // Clean up both temporary exams
    const del1 = await client.callTool({
      name: 'exam_delete_exam',
      arguments: { examId: tempExamId, confirm: true }
    });
    const del2 = await client.callTool({
      name: 'exam_delete_exam',
      arguments: { examId: dupExamId, confirm: true }
    });
    assert.ok(!del1.isError && !del2.isError);
    console.log('✓ Verified create -> add_questions -> publish -> duplicate -> delete round-trip & cleanup');
  } finally {
    await client.close();
  }
}

async function verifyHttp() {
  console.log('\n--- Verifying Streamable HTTP transport ---');
  const testPort = '3199';
  const child = spawn(process.execPath, [serverEntry, '--http'], {
    cwd: mcpRoot,
    env: { ...process.env, MCP_PORT: testPort, HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    // Wait until /health responds
    const healthUrl = `http://127.0.0.1:${testPort}/health`;
    let healthy = false;
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(healthUrl);
        if (res.ok) {
          healthy = true;
          break;
        }
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    assert.ok(healthy, 'HTTP MCP server did not become healthy in time');
    console.log('✓ HTTP /health responded 200');

    const transport = new StreamableHTTPClientTransport(
      new URL(`http://127.0.0.1:${testPort}/mcp`)
    );
    const client = new Client({ name: 'mcp-http-verifier', version: '1.0.0' });
    await client.connect(transport);
    try {
      const tools = await client.listTools();
      assert.equal(tools.tools.length, 15);
      const overview = await client.callTool({
        name: 'exam_get_dashboard_overview',
        arguments: { response_format: 'json' }
      });
      assert.ok(!overview.isError);
      console.log('✓ Verified Streamable HTTP listTools & exam_get_dashboard_overview');
    } finally {
      await client.close();
    }
  } finally {
    child.kill('SIGTERM');
  }
}

await verifyStdio();
await verifyHttp();
console.log('\nAll MCP server verification checks passed.');
