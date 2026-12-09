// Forge KVS storage: EpicCheck cache, per-epic history, secrets.
// Patterns: https://developer.atlassian.com/platform/forge/storage-reference/kvs/
//   import { kvs } from '@forge/kvs'; kvs.get/set (strictly consistent reads);
//   kvs.setSecret/getSecret for credentials. Requires storage:app scope.
import { kvs } from '@forge/kvs';

const cacheKey = (epicKey) => `shipcheck:cache:${epicKey}`;
const historyKey = (epicKey) => `shipcheck:history:${epicKey}`;
const GITHUB_TOKEN_KEY = 'shipcheck:github-token';

export async function getCachedEpicCheck(epicKey, ttlSec, nowMs) {
  const entry = await kvs.get(cacheKey(epicKey));
  if (!entry || !entry.check || !entry.cachedAt) return null;
  const ageSec = ((nowMs || Date.now()) - Date.parse(entry.cachedAt)) / 1000;
  if (ageSec < 0 || ageSec >= (ttlSec || 600)) return null;
  return entry.check;
}

export async function setCachedEpicCheck(epicKey, check) {
  await kvs.set(cacheKey(epicKey), { check, cachedAt: new Date().toISOString() });
}

export async function getHistory(epicKey) {
  const entries = await kvs.get(historyKey(epicKey));
  return Array.isArray(entries) ? entries : [];
}

// Append one history entry (summary + created subtasks); capped at 20, newest last.
export async function appendHistory(epicKey, entry) {
  const entries = await getHistory(epicKey);
  entries.push(entry);
  const capped = entries.slice(-20);
  await kvs.set(historyKey(epicKey), capped);
  return capped;
}

export async function appendSubtaskHistory(epicKey, createdKeys, nowIso) {
  return appendHistory(epicKey, {
    checkedAt: nowIso || new Date().toISOString(),
    summary: { created: createdKeys.length },
    subtasksCreated: createdKeys,
  });
}

export async function invalidateCache(epicKey) {
  await kvs.delete(cacheKey(epicKey));
}

export async function setGithubToken(token) {
  if (!token || typeof token !== 'string') throw new Error('setGithubToken: token required');
  await kvs.setSecret(GITHUB_TOKEN_KEY, token);
}

export async function getGithubToken() {
  return (await kvs.getSecret(GITHUB_TOKEN_KEY)) || null;
}

export async function deleteGithubToken() {
  await kvs.deleteSecret(GITHUB_TOKEN_KEY);
}

const REPO_CONFIG_KEY = 'shipcheck:repo-config';

// Non-secret repo URL (regular KVS). Token stays in the secret store above.
export async function getRepoConfig() {
  return (await kvs.get(REPO_CONFIG_KEY)) || null;
}

export async function setRepoConfig(repositoryUrl) {
  await kvs.set(REPO_CONFIG_KEY, { repositoryUrl });
}

export async function deleteRepoConfig() {
  await kvs.delete(REPO_CONFIG_KEY);
}
