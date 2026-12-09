// MCP tool surface (rovo:mcp in manifest.yml references the same action
// modules). This module is the reviewer-visible mapping: MCP tool name ->
// action key -> handler. Handlers live once in src/rovo/actions.js.
import { blockersForEpic, staleDocsForEpic, suggestOwner } from '../rovo/actions.js';

export const MCP_TOOL_ACTIONS = Object.freeze({
  blockersForEpic: 'blockersForEpic',
  staleDocsForEpic: 'staleDocsForEpic',
  ownerSuggestions: 'ownerSuggestions',
});

export { blockersForEpic, staleDocsForEpic, suggestOwner };
export default { blockersForEpic, staleDocsForEpic, suggestOwner };
