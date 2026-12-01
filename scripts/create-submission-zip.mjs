import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_ZIP = path.join(ROOT_DIR, 'sweety-submission.zip');

const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.pglite-data',
  '.pglite-qa',
  'dist',
  'coverage',
  '.git',
]);

function shouldExclude(entryName) {
  if (EXCLUDED_DIRS.has(entryName)) return true;
  if (entryName === '.env' || (entryName.startsWith('.env.') && entryName !== '.env.example')) {
    return true;
  }
  if (entryName.endsWith('.log') || entryName.endsWith('.zip')) {
    return true;
  }
  if (entryName === '.DS_Store' || entryName === 'Thumbs.db') {
    return true;
  }
  return false;
}

function copyCleanTree(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  let fileCount = 0;

  for (const entry of entries) {
    if (shouldExclude(entry.name)) continue;

    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      fileCount += copyCleanTree(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      fileCount += 1;
    }
  }
  return fileCount;
}

const tempStageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sweety-clean-'));
const stageProjectDir = path.join(tempStageRoot, 'sweety-blood-glucose-tracker');

try {
  const copiedFiles = copyCleanTree(ROOT_DIR, stageProjectDir);

  if (fs.existsSync(OUTPUT_ZIP)) {
    fs.unlinkSync(OUTPUT_ZIP);
  }

  if (process.platform === 'win32') {
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `$ProgressPreference = 'SilentlyContinue'; Compress-Archive -Path '${stageProjectDir}' -DestinationPath '${OUTPUT_ZIP}' -CompressionLevel Optimal`,
      ],
      { stdio: 'inherit' }
    );
  } else {
    execFileSync('zip', ['-rq', OUTPUT_ZIP, 'sweety-blood-glucose-tracker'], {
      cwd: tempStageRoot,
      stdio: 'inherit',
    });
  }

  const sizeKb = (fs.statSync(OUTPUT_ZIP).size / 1024).toFixed(1);
  // eslint-disable-next-line no-console
  console.log(`\nClean submission archive created: ${OUTPUT_ZIP}`);
  // eslint-disable-next-line no-console
  console.log(`Files packaged: ${copiedFiles} | Size: ${sizeKb} KB`);
  // eslint-disable-next-line no-console
  console.log('Excluded: node_modules/, .env files, .pglite-data/, dist/, coverage/, *.log, *.zip');
} finally {
  fs.rmSync(tempStageRoot, { recursive: true, force: true });
}
