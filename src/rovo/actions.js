// T04 spike handler. Replaced by domain wiring in T10.
// Log context for debugging; never use LLM-extracted inputs for auth
// (read payload.context instead) — see Rovo agent tutorial.
export async function blockersForEpic(payload) {
  const epicKey = payload && payload.epicKey;
  const moduleKey =
    payload && payload.context && payload.context.moduleKey ? payload.context.moduleKey : 'unknown';
  console.log(`ShipCheck spike blockersForEpic module=${moduleKey} epic=${epicKey || '(missing)'}`);
  if (!epicKey || typeof epicKey !== 'string') {
    return 'Missing epicKey. Ask the user for the epic key (for example PROJ-123), then retry.';
  }
  return `ShipCheck spike (T04): epic ${epicKey} requested via ${moduleKey}. Full domain checks land in T10.`;
}
