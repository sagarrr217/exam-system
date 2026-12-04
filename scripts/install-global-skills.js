const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const repos = [
  'anthropics/skills',
  'openai/skills',
  'microsoft/skills',
  'google-gemini/gemini-skills',
  'apify/agent-skills',
  'arjun988/blender-skills',
  'alirezarezvani/claude-skills',
  'NVIDIA/skills'
];

async function installRepo(repo) {
  return new Promise((resolve) => {
    console.log(`\n========================================`);
    console.log(`🚀 Starting Global Install: ${repo}`);
    console.log(`========================================`);

    const start = Date.now();
    const child = spawn('npx.cmd', ['skills', 'add', repo, '-g', '--all'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (d) => {
      const str = d.toString();
      stdout += str;
      // print progress lines
      const lines = str.split('\n').filter(l => l.includes('Installing') || l.includes('Found') || l.includes('Done') || l.includes('Cloning') || l.includes('✓'));
      if (lines.length > 0) {
        process.stdout.write(lines.slice(0, 3).join('\n') + '\n');
      }
    });

    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });

    child.on('close', (code) => {
      const elapsed = Math.round((Date.now() - start) / 1000);
      console.log(`\n🏁 Finished ${repo} (Exit Code: ${code}) in ${elapsed}s`);
      resolve({ repo, code, stdout, stderr, elapsed });
    });

    child.on('error', (err) => {
      console.error(`❌ Error running installer for ${repo}:`, err);
      resolve({ repo, code: -1, error: err.message });
    });
  });
}

async function run() {
  console.log(`Starting automated batch installation of ${repos.length} repositories globally...`);
  const results = [];
  for (const repo of repos) {
    const res = await installRepo(repo);
    results.push(res);
  }

  console.log(`\n========================================`);
  console.log(`🎉 ALL INSTALLATIONS COMPLETED SUMMARY`);
  console.log(`========================================`);
  for (const r of results) {
    console.log(`- ${r.repo}: ${r.code === 0 ? '✅ SUCCESS' : '⚠️ Exit ' + r.code} (${r.elapsed || 0}s)`);
  }
}

run().catch(console.error);
