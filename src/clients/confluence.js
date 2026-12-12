// Confluence client: page lookup by remote-link URL, mapped to staleness inputs.
import api, { route } from '@forge/api';

async function confluenceFetch(path) {
  const res = await api.asUser().requestConfluence(path);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`Confluence ${res.status}: ${String(body).slice(0, 300)}`);
    err.status = res.status;
    err.needsScope = res.status === 401 || res.status === 403;
    throw err;
  }
  return res.json();
}

export function pageIdFromUrl(url) {
  const m = String(url || '').match(/\/pages\/(\d+)/);
  return m ? m[1] : null;
}

function pageUrl(data) {
  const links = data._links || {};
  if (links.base && links.webui) return `${links.base}${links.webui}`;
  return links.webui;
}

// Returns domain doc shape or null when the URL is not a Confluence page / unreadable.
export async function getDocByUrl(url, linkedIssues = []) {
  const pageId = pageIdFromUrl(url);
  if (!pageId) return null;
  try {
    const data = await confluenceFetch(route`/wiki/rest/api/content/${pageId}?expand=version`);
    return {
      pageId: String(data.id || pageId),
      title: data.title || `Page ${pageId}`,
      url: pageUrl(data),
      lastUpdatedAt: data.version && data.version.when,
      linkedIssues,
    };
  } catch (e) {
    if (e && e.needsScope) throw e;
    return null;
  }
}
