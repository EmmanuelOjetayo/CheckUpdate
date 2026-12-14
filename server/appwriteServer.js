import { Client, TablesDB, Storage, ID } from 'node-appwrite';
import { config } from './config.js';

export function getAppwriteServer() {
  const { endpoint, projectId, apiKey } = config.appwrite;
  if (!endpoint || !projectId || !apiKey) return null;
  const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
  return {
    // The CheckUpdate database is type "tablesdb" in Appwrite 2.8. Publishing
    // must use the TablesDB API (POST /tablesdb/{db}/tables/{table}/rows),
    // which requires the `rows.write` API key scope. The legacy Databases
    // createDocument endpoint (/databases/...) requires `documents.write`,
    // a different scope that this project's key does not grant.
    tablesDb: new TablesDB(client),
    storage: new Storage(client),
  };
}

export async function publishArticleToAppwrite(draft) {
  const aw = getAppwriteServer();
  if (!aw) {
    throw Object.assign(new Error('APPWRITE_API_KEY is not configured on server; cannot publish server-side'), { code: 'APPWRITE_SERVER_NOT_CONFIGURED' });
  }
  const { databaseId, newsCollectionId } = config.appwrite;
  const payload = {
    title: draft.headline,
    slug: draft.slug,
    summary: draft.summary || '',
    content: draft.contentHtml || '',
    image: draft.imageUrl || null,
    category: draft.category,
    author: draft.author || 'CheckUpdate AI Desk',
    applyLink: draft.applyLink || '',
    sponsored: false,
    views: 0,
  };
  return aw.tablesDb.createRow({
    databaseId,
    tableId: newsCollectionId,
    rowId: ID.unique(),
    data: payload,
  });
}
