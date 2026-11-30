import { Router } from 'express';
import { getBlogByNumericId, listBlogPosts } from '../../services/lib/content/blogPosts.js';
import { listMediaAssets } from '../../services/lib/media/mediaLibrary.js';
import { getCmsArray, getCmsObject } from '../../services/lib/content/cmsDocuments.js';
import { isOctoFileId, OctoFileError, readOctoPublicFile } from '../../services/lib/octoFiles.js';
import { sendRouteError } from '../middleware/httpErrors.js';
import { loadProjectPosts } from '../commandCenter/projectPosts.js';

export const publicContentRouter = Router();

publicContentRouter.get('/blogs', async (_req, res) => {
  try {
    const blogs = await listBlogPosts({ includeContent: false, publishedOnly: true });
    res.json({ ok: true, blogs });
  } catch (error) {
    sendRouteError(res, error);
  }
});

publicContentRouter.get('/blogs/:numericId', async (req, res) => {
  try {
    const numericId = Number(req.params.numericId);
    if (!Number.isFinite(numericId)) {
      res.status(400).json({ ok: false, code: 'VALIDATION', message: 'Invalid blog id.' });
      return;
    }
    const { blog } = await getBlogByNumericId(numericId);
    if (!blog.publishedAt) {
      res.status(404).json({ ok: false, code: 'NOT_FOUND', message: `Blog ${numericId} not found.` });
      return;
    }
    res.json({ ok: true, blog });
  } catch (error) {
    sendRouteError(res, error);
  }
});

/** The main portfolio's content documents (cms_documents, endtoend-engineer). Read-only, allowlisted. */
const PORTFOLIO_COLLECTIONS: Record<string, 'item' | 'items'> = {
  engineering_hero_content: 'item',
  engineering_about_content: 'item',
  engineering_projects: 'items',
  engineering_skills: 'items',
  engineering_skills_meta: 'item',
  relevant_experience_content: 'item',
  relevant_experience_rendered: 'item',
};

publicContentRouter.get('/portfolio/:collection', async (req, res) => {
  try {
    const wrapper = PORTFOLIO_COLLECTIONS[req.params.collection];
    if (!wrapper) {
      res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Unknown portfolio collection.' });
      return;
    }
    const key = `ete__${req.params.collection}`;
    const value = wrapper === 'items' ? await getCmsArray(key, [] as unknown[]) : await getCmsObject(key, null);
    res.set('cache-control', 'public, max-age=60').json({ ok: true, value });
  } catch (error) {
    sendRouteError(res, error);
  }
});

/** Posts from the owner's other projects (the command center), for the homepage strip and /blogs. Empty when unset. */
publicContentRouter.get('/project-posts', async (_req, res) => {
  try {
    const posts = await loadProjectPosts();
    res.set('cache-control', 'public, max-age=60').json({ ok: true, posts });
  } catch (error) {
    sendRouteError(res, error);
  }
});

publicContentRouter.get('/blog-categories', async (_req, res) => {
  try {
    const items = await getCmsArray('blog_categories', []);
    res.json({ ok: true, items });
  } catch (error) {
    sendRouteError(res, error);
  }
});

publicContentRouter.get('/doc/:collectionKey/array', async (req, res) => {
  try {
    const key = decodeURIComponent(req.params.collectionKey);
    const items = await getCmsArray(key, []);
    res.json({ ok: true, items });
  } catch (error) {
    sendRouteError(res, error);
  }
});

publicContentRouter.get('/doc/:collectionKey/object', async (req, res) => {
  try {
    const key = decodeURIComponent(req.params.collectionKey);
    const item = await getCmsObject(key, {});
    res.json({ ok: true, item });
  } catch (error) {
    sendRouteError(res, error);
  }
});

// Legacy proxy. New uploads store the stable public file URL from Octo publish.
publicContentRouter.get('/assets/:fileId', async (req, res) => {
  const fileId = req.params.fileId;
  if (!isOctoFileId(fileId)) {
    res.status(400).json({ ok: false, code: 'VALIDATION', message: 'Invalid file id.' });
    return;
  }
  try {
    const file = await readOctoPublicFile(fileId);
    if (!file) {
      res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Asset not found.' });
      return;
    }
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Length', String(file.bytes.length));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.end(file.bytes);
  } catch (error) {
    if (error instanceof OctoFileError) {
      const status = error.status >= 400 && error.status < 500 ? error.status : 502;
      res.status(status).json({ ok: false, code: 'STORAGE', message: error.message });
      return;
    }
    sendRouteError(res, error);
  }
});

publicContentRouter.get('/media', async (_req, res) => {
  try {
    const assets = await listMediaAssets();
    res.json({ ok: true, assets });
  } catch (error) {
    sendRouteError(res, error);
  }
});
