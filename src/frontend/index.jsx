import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, { Text, Button, Link, Checkbox, Stack, Inline, SectionMessage, Textfield, TextArea, Spinner, Lozenge, useProductContext } from '@forge/react';
import { invoke } from '@forge/bridge';

// ShipCheck issue panel (T07; tokens T13). Data: resolver getEpicSignals -> EpicCheck.
// DESIGN.md tokens map to Atlassian Design System equivalents in-product:
//   --ship-teal (primary actions, ADH primary) · --ship-ink (default text)
//   --ship-muted (Text color=subtle) · --ship-line (ADH borders via components)
//   --ship-amber (Lozenge warning / SectionMessage warning)
//   --ship-red (Lozenge error / SectionMessage error) — never color alone:
//   every signal also carries a text label (kind, age, counts).
// Spacing: 8pt grid via space.100/200 (4pt space.050 for tight stacks).
// Motion: component defaults only (120ms-class transitions); legible static.
// Demo states for rehearsal (no fake data on the normal path):
//   ?shipcheckState=loading|empty|error|noperm|fixture

const DEMO_CHECK = {
  epicKey: 'PROJ-42',
  checkedAt: '2026-12-10T12:00:00.000Z',
  blockers: [
    { kind: 'PR_UNREVIEWED', key: 'PR-881', url: 'https://example.com/pull/881', ageHrs: 52, owner: 'Ana', evidence: 'Open 52h without approval, linked to PROJ-7; reviewers requested: Ana' },
    { kind: 'BUG_OWNERLESS', key: 'PROJ-119', url: '/browse/PROJ-119', ageHrs: 144, evidence: 'Bug with no assignee for 144h' },
  ],
  staleDocs: [
    { pageId: '111', title: 'Spec Q2', url: '/wiki/spaces/Y/pages/111', lastUpdated: '2026-10-30T12:00:00.000Z', shippedSince: 3, diffHint: '3 linked issues shipped since last edit (first: PROJ-9)' },
  ],
  ownerSuggestions: [
    { issueKey: 'PROJ-119', suggestedAccountId: 'acc-priya', suggestedDisplayName: 'Priya', confidence: 0.83, reasons: ['reviewed 2 linked PRs', 'touched 3 linked issues'] },
  ],
  subtasksCreated: [],
  queryKey: null,
  cacheTtl: 600,
  truncated: false,
};

function demoState() {
  try {
    return new URLSearchParams(window.location.search).get('shipcheckState');
  } catch (e) {
    return null;
  }
}

function ageLabel(hrs) {
  if (hrs == null) return '';
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function buildShipReport(check, createdKeys) {
  const lines = [`## ShipCheck — ${check.epicKey} (${check.checkedAt})`, ''];
  lines.push(`### Blockers (${(check.blockers || []).length})`);
  for (const b of check.blockers || []) {
    lines.push(`- [${b.key}](${b.url || ''}) — ${b.evidence}`);
  }
  lines.push('', `### Stale docs (${(check.staleDocs || []).length})`);
  for (const d of check.staleDocs || []) {
    lines.push(`- [${d.title}](${d.url || ''}) — ${d.diffHint} (last edited ${d.lastUpdated})`);
  }
  lines.push('', `### Ownership (${(check.ownerSuggestions || []).length})`);
  for (const o of check.ownerSuggestions || []) {
    lines.push(`- ${o.issueKey} → ${o.suggestedDisplayName || o.suggestedAccountId} (${Math.round(o.confidence * 100)}%): ${o.reasons.join(', ')}`);
  }
  const created = createdKeys && createdKeys.length ? createdKeys : check.subtasksCreated || [];
  if (created.length) {
    lines.push('', `Created subtasks: ${created.join(', ')}`);
  }
  lines.push('', `Teamwork Graph query: ${check.queryKey || 'native join (Teamwork Graph read pending registration)'}`);
  return lines.join('\n');
}

const App = () => {
  const context = useProductContext();
  const contextKey = context && context.extension && context.extension.issue && context.extension.issue.key;
  const demo = demoState();

  const [epicKey, setEpicKey] = useState('');
  const [check, setCheck] = useState(demo === 'fixture' ? DEMO_CHECK : null);
  const [error, setError] = useState(
    demo === 'error' ? { message: 'Could not read this epic right now. Retry in a moment.' } : null
  );
  const [needsScope, setNeedsScope] = useState(demo === 'noperm');
  const [loading, setLoading] = useState(demo !== 'fixture' && demo !== 'error' && demo !== 'noperm');
  const [selected, setSelected] = useState({});
  const [detail, setDetail] = useState(null);
  const [assignees, setAssignees] = useState({});
  const [confirming, setConfirming] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createResult, setCreateResult] = useState(null);
  const [showRepo, setShowRepo] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [repoToken, setRepoToken] = useState('');
  const [repoHasToken, setRepoHasToken] = useState(false);
  const [repoMsg, setRepoMsg] = useState(null);
  const [historyLine, setHistoryLine] = useState(null);
  const [reportText, setReportText] = useState(null);
  const [copyMsg, setCopyMsg] = useState(null);

  const load = useCallback(
    (key, force) => {
      if (!key) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      setNeedsScope(false);
      invoke('getEpicSignals', { epicKey: key, force: Boolean(force) })
        .then((res) => {
          if (res && res.error === 'NEEDS_SCOPE') {
            setNeedsScope(true);
            setError({ message: res.message });
            setCheck(null);
          } else if (res && res.error) {
            setError({ message: res.message || res.error });
            setCheck(null);
          } else {
            setCheck(res);
            const sel = {};
            (res.blockers || []).forEach((b) => { sel[b.key] = true; });
            setSelected(sel);
            invoke('getHistory', { epicKey: res.epicKey })
              .then((h) => {
                const entries = (h && h.entries) || [];
                if (entries.length > 1) {
                  const prev = entries[entries.length - 2];
                  const s = prev.summary || {};
                  setHistoryLine(
                    `Previous check ${prev.checkedAt}: ${s.blockers || 0} blockers, ${s.staleDocs || 0} stale docs.`
                  );
                } else {
                  setHistoryLine(null);
                }
              })
              .catch(() => setHistoryLine(null));
          }
        })
        .catch(() => setError({ message: 'Could not reach ShipCheck. Retry in a moment.' }))
        .finally(() => setLoading(false));
    },
    []
  );

  useEffect(() => {
    if (demo) return;
    if (contextKey) {
      setEpicKey(contextKey);
      load(contextKey, false);
    } else {
      setLoading(false);
    }
  }, [contextKey, demo, load]);

  useEffect(() => {
    if (demo) return;
    invoke('getRepoConfig')
      .then((r) => {
        if (r) {
          setRepoUrl(r.repositoryUrl || '');
          setRepoHasToken(Boolean(r.hasToken));
        }
      })
      .catch(() => {});
  }, [demo]);

  const saveRepo = () => {
    invoke('saveRepoConfig', { repositoryUrl: repoUrl, token: repoToken || undefined })
      .then((r) => {
        if (r && r.ok) {
          setRepoHasToken(Boolean(r.hasToken));
          setRepoToken('');
          setRepoMsg('Saved. Re-check to refresh PR signals.');
        } else {
          setRepoMsg((r && r.message) || 'Could not save repo config.');
        }
      })
      .catch(() => setRepoMsg('Could not save repo config. Retry in a moment.'));
  };

  const removeRepo = () => {
    invoke('deleteRepoConfig')
      .then(() => {
        setRepoUrl('');
        setRepoToken('');
        setRepoHasToken(false);
        setRepoMsg('Removed. Core checks keep working without a repo.');
      })
      .catch(() => setRepoMsg('Remove failed. Retry in a moment.'));
  };

  const toggle = (key, val) => setSelected((s) => ({ ...s, [key]: val }));
  const selectedBlockers = ((check && check.blockers) || []).filter((b) => selected[b.key]);
  const totalToClear = check ? (check.blockers || []).length + (check.staleDocs || []).length : 0;

  const doCreate = () => {
    if (!check) return;
    const selections = selectedBlockers.map((b) => {
      const suggestion = (check.ownerSuggestions || []).find((o) => o.issueKey === b.key);
      const assigneeAccountId =
        assignees[b.key] || (suggestion && suggestion.suggestedAccountId) || (b.kind === 'QA_MISSING' ? b.owner : null) || null;
      const summary =
        b.kind === 'PR_UNREVIEWED' ? `Review ${b.key}` : b.kind === 'BUG_OWNERLESS' ? `Assign owner for ${b.key}` : `Add QA for ${b.key}`;
      return { kind: b.kind, key: b.key, summary, assigneeAccountId };
    });
    setCreating(true);
    invoke('createFollowups', { epicKey: check.epicKey, selections })
      .then((res) => {
        setCreateResult(res);
        setConfirming(false);
        if (res && res.created && res.created.length > 0) load(check.epicKey, true);
      })
      .catch(() => setCreateResult({ created: [], errors: [{ message: 'Create failed. Retry in a moment.' }] }))
      .finally(() => setCreating(false));
  };

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignItems="center">
        <Text>✓ ShipCheck</Text>
        {check && <Text color="subtle">{check.epicKey}</Text>}
        <Button appearance="subtle" onClick={() => load(epicKey || contextKey, true)}>Re-check</Button>
      </Inline>

      {!contextKey && demo !== 'fixture' && (
        <Stack space="space.100">
          <Text color="subtle">Open ShipCheck on an epic, or enter an epic key:</Text>
          <Textfield label="Epic key" value={epicKey} onChange={(e) => setEpicKey(e.target.value)} placeholder="PROJ-123" />
          <Button appearance="primary" onClick={() => load(epicKey, false)}>Check epic</Button>
        </Stack>
      )}

      {loading && (
        <Inline space="space.100" alignItems="center">
          <Spinner size="small" />
          <Text color="subtle">Checking blockers, docs, and owners…</Text>
        </Inline>
      )}

      {needsScope && (
        <SectionMessage appearance="warning" title="Permission needed">
          <Text>ShipCheck needs permission to read this epic. Ask a Jira admin to approve the app scopes, then retry.</Text>
        </SectionMessage>
      )}

      {error && !needsScope && (
        <SectionMessage appearance="error" title="Could not check this epic">
          <Text>{error.message} </Text>
          <Button appearance="subtle" onClick={() => load(epicKey || contextKey, true)}>Retry</Button>
        </SectionMessage>
      )}

      {check && !loading && (
        <Stack space="space.200">
          {check.truncated && (
            <SectionMessage appearance="warning" title="Showing partial results">
              <Text>This epic is large; ShipCheck checked the first items. Re-check after archiving stale issues for a full pass.</Text>
            </SectionMessage>
          )}

          {totalToClear === 0 ? (
            <Text>Nothing blocking — re-check after standup. Linked docs and owners look clear for {check.epicKey}.</Text>
          ) : (
            <Text>{totalToClear} thing{totalToClear === 1 ? '' : 's'} to clear before ship.</Text>
          )}

          <Stack space="space.100">
            <Inline space="space.100" alignItems="center">
              <Text>Blockers</Text>
              {(check.blockers || []).length > 0 ? (
                <Lozenge appearance="error">{(check.blockers || []).length} to clear</Lozenge>
              ) : (
                <Text color="subtle">0</Text>
              )}
            </Inline>
            {(check.blockers || []).map((b) => (
              <Stack key={b.key} space="space.050">
                <Inline space="space.100" alignItems="center">
                  <Checkbox label={b.key} isChecked={Boolean(selected[b.key])} onChange={(e) => toggle(b.key, e.target.checked)} />
                  <Link href={b.url}>{b.key}</Link>
                  <Text>{b.kind === 'PR_UNREVIEWED' ? `unreviewed · ${ageLabel(b.ageHrs)}` : b.kind === 'BUG_OWNERLESS' ? `ownerless · ${ageLabel(b.ageHrs)}` : 'missing QA'}</Text>
                  {b.owner && <Text color="subtle">{b.owner}</Text>}
                  <Button appearance="subtle" onClick={() => setDetail({ title: b.key, lines: [b.evidence, b.url ? `Open: ${b.key}` : ''], blocker: b })}>Why?</Button>
                </Inline>
              </Stack>
            ))}
            {(check.blockers || []).length === 0 && <Text color="subtle">No blockers.</Text>}
            {check.prSignalsConnected !== true && (
              <Text color="subtle">PR review signals appear after connecting a repo (optional, below once live).</Text>
            )}
          </Stack>

          <Stack space="space.100">
            <Inline space="space.100" alignItems="center">
              <Text>Stale docs</Text>
              {(check.staleDocs || []).length > 0 ? (
                <Lozenge appearance="warning">{(check.staleDocs || []).length} stale</Lozenge>
              ) : (
                <Text color="subtle">0</Text>
              )}
            </Inline>
            {(check.staleDocs || []).map((d) => (
              <Inline key={d.pageId} space="space.100" alignItems="center">
                <Link href={d.url}>{d.title}</Link>
                <Text color="subtle">{d.diffHint}</Text>
                <Button appearance="subtle" onClick={() => setDetail({ title: d.title, lines: [d.diffHint, `Last edited: ${d.lastUpdated}`] })}>Why?</Button>
              </Inline>
            ))}
            {(check.staleDocs || []).length === 0 && <Text color="subtle">No stale docs.</Text>}
          </Stack>

          <Stack space="space.100">
            <Text>Ownership ({(check.ownerSuggestions || []).length})</Text>
            {(check.ownerSuggestions || []).map((o) => (
              <Text key={o.issueKey}>
                {o.issueKey} → {o.suggestedDisplayName || o.suggestedAccountId} ({Math.round(o.confidence * 100)}%) · {o.reasons.join(', ')}
              </Text>
            ))}
            {(check.ownerSuggestions || []).length === 0 && <Text color="subtle">No suggestions.</Text>}
          </Stack>

          {detail && (
            <Stack space="space.100">
              <Text>{detail.title}</Text>
              {detail.lines.filter(Boolean).map((line, i) => (
                <Text key={i} color="subtle">{line}</Text>
              ))}
              {detail.blocker && detail.blocker.kind === 'BUG_OWNERLESS' && (
                <Textfield
                  label="Assignee accountId (editable)"
                  value={
                    assignees[detail.blocker.key] ||
                    (((check.ownerSuggestions || []).find((o) => o.issueKey === detail.blocker.key) || {}).suggestedAccountId) ||
                    ''
                  }
                  onChange={(e) => setAssignees((a) => ({ ...a, [detail.blocker.key]: e.target.value }))}
                  placeholder="accountId or leave blank"
                />
              )}
              <Button appearance="subtle" onClick={() => setDetail(null)}>Close</Button>
            </Stack>
          )}

          {confirming ? (
            <Stack space="space.100">
              <Text>Confirm creating {selectedBlockers.length} subtask{selectedBlockers.length === 1 ? '' : 's'} on {check.epicKey}?</Text>
              <Inline space="space.100">
                <Button appearance="primary" isDisabled={creating} onClick={doCreate}>Confirm create</Button>
                <Button appearance="subtle" onClick={() => setConfirming(false)}>Cancel</Button>
              </Inline>
            </Stack>
          ) : (
            <Stack space="space.050">
              <Inline space="space.100" alignItems="center">
                <Button appearance="primary" isDisabled={selectedBlockers.length === 0 || creating} onClick={() => setConfirming(true)}>
                  Create subtasks ({selectedBlockers.length})
                </Button>
                {creating && <Text color="subtle">Creating…</Text>}
              </Inline>
              {selectedBlockers.length > 20 && (
                <Text color="subtle">Too many selected — ShipCheck creates at most 20 at once. Deselect some gaps.</Text>
              )}
            </Stack>
          )}
          {createResult && (
            <Stack space="space.050">
              {(createResult.created || []).map((c) => (
                <Text key={c.key}>Created {c.key}{c.url ? ` (${c.url})` : ''} for {c.forKey}</Text>
              ))}
              {(createResult.errors || []).map((e, i) => (
                <Text key={i} color="subtle">{e.forKey ? `${e.forKey}: ` : ''}{e.message || String(e)}</Text>
              ))}
            </Stack>
          )}
          <Inline space="space.100" alignItems="center">
            <Button
              appearance="subtle"
              onClick={() => {
                const createdKeys = (createResult && createResult.created || []).map((c) => c.key);
                const md = buildShipReport(check, createdKeys);
                setReportText(md);
                if (navigator.clipboard && navigator.clipboard.writeText) {
                  navigator.clipboard
                    .writeText(md)
                    .then(() => setCopyMsg('Ship report copied.'))
                    .catch(() => setCopyMsg('Copy blocked — select the report below to copy manually.'));
                } else {
                  setCopyMsg('Select the report below to copy manually.');
                }
              }}
            >
              Copy ship report
            </Button>
            {copyMsg && <Text color="subtle">{copyMsg}</Text>}
          </Inline>
          {reportText && (
            <TextArea label="Ship report (markdown)" value={reportText} onChange={(e) => setReportText(e.target.value)} />
          )}
          {historyLine && <Text color="subtle">{historyLine}</Text>}
          <Text color="subtle">
            Last checked {check.checkedAt}{check.fromCache ? ' (cached)' : ''}{check.queryKey ? ` · TWG ${check.queryKey.slice(0, 8)}…${check.twgChildKeys ? ` (${check.twgChildKeys.length} ${check.twgChildKeys.length === 1 ? 'child' : 'children'})` : ''}` : ''}
          </Text>
        </Stack>
      )}

      <Stack space="space.100">
        <Button appearance="subtle" onClick={() => setShowRepo((s) => !s)}>
          {showRepo ? 'Hide repo connection' : 'Connect repo (optional)'}
        </Button>
        {showRepo && (
          <Stack space="space.100">
            <Text color="subtle">Mirror open pull requests into ShipCheck blockers. Token is stored per-site and never shown. Core checks work without this.</Text>
            <Textfield label="Repository URL" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/owner/repo" />
            <Textfield
              label={repoHasToken ? 'GitHub token (saved — enter to replace)' : 'GitHub token (optional)'}
              value={repoToken}
              onChange={(e) => setRepoToken(e.target.value)}
              placeholder="Paste token (never shown again)"
            />
            <Inline space="space.100">
              <Button appearance="primary" onClick={saveRepo}>Save repo</Button>
              <Button appearance="subtle" onClick={removeRepo}>Remove</Button>
            </Inline>
            {repoMsg && <Text color="subtle">{repoMsg}</Text>}
          </Stack>
        )}
      </Stack>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
