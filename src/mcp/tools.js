// MCP tool surface (rovo:mcp in manifest.yml references the same action
// modules). This module is the reviewer-visible mapping: MCP tool name ->
// action key -> handler. Handlers live once in src/rovo/actions.js.
import { blockersForEpic, staleDocsForEpic, suggestOwner } from '../rovo/actions.js';

export const MCP_TOOL_ACTIONS = Object.freeze({
  blockersForEpic: 'blockersForEpic',
  staleDocsForEpic: 'staleDocsForEpic',
  ownerSuggestions: 'ownerSuggestions',
});

// External MCP endpoint: https://mcp.atlassian.com/forge/<appId UUID>
// where <appId> is the UUID portion of manifest app.id
// (ari:cloud:ecosystem::app/<uuid>). External exposure is disabled by
// default; a site admin enables each tool under Connected apps.
export function mcpEndpoint(appId) {
  const raw = String(appId || '');
  const uuid = raw.replace(/^ari:cloud:ecosystem::app\//, '');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid)) {
    throw new Error('mcpEndpoint: expected an app UUID or ari:cloud:ecosystem::app/<uuid>');
  }
  if (uuid === '00000000-0000-0000-0000-000000000000') {
    throw new Error('mcpEndpoint: placeholder app ID — replace manifest app.id after forge login/register');
  }
  return `https://mcp.atlassian.com/forge/${uuid}`;
}

export { blockersForEpic, staleDocsForEpic, suggestOwner };
export default { blockersForEpic, staleDocsForEpic, suggestOwner };
