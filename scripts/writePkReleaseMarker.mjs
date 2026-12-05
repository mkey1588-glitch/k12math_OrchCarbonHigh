import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.env.PK_MARKER_OUT_DIR ?? 'dist');
const MARKER_DIR = path.join(DIST_DIR, '.well-known');
const MARKER_FILE = path.join(MARKER_DIR, 'pk-release.json');

if (process.env.VERCEL_ENV !== 'production') {
  fs.rmSync(MARKER_FILE, { force: true });
  process.exit(0);
}

const sourceCommit = (process.env.VERCEL_GIT_COMMIT_SHA ?? '').trim().toLowerCase();
const deploymentId = (process.env.VERCEL_DEPLOYMENT_ID ?? '').trim();
const rawUrl = (process.env.VERCEL_URL ?? '').trim();
const host = rawUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
const deploymentUrl = host ? `https://${host}` : '';

if (!/^[0-9a-f]{40}$/.test(sourceCommit)) {
  throw new Error(
    `Invalid or missing VERCEL_GIT_COMMIT_SHA for production marker: "${sourceCommit}"`
  );
}
if (!/^dpl_[A-Za-z0-9]+$/.test(deploymentId)) {
  throw new Error(
    `Invalid or missing VERCEL_DEPLOYMENT_ID for production marker: "${deploymentId}"`
  );
}
if (!/^https:\/\/[^/\s]+$/.test(deploymentUrl)) {
  throw new Error(`Invalid or missing VERCEL_URL for production marker: "${rawUrl}"`);
}

const marker = {
  schemaVersion: 1,
  repositoryUrl: 'https://github.com/mkey1588-glitch/k12math_OrchCarbonHigh',
  productionUrl: 'https://k12math-orchcarbonhigh.vercel.app/',
  sourceCommit,
  deploymentId,
  deploymentUrl,
};

fs.mkdirSync(MARKER_DIR, { recursive: true });
fs.writeFileSync(MARKER_FILE, `${JSON.stringify(marker, null, 2)}\n`, 'utf8');
