import mongoose from 'mongoose';
import { ApiError } from '../middleware/errorMiddleware.js';
import { Release } from '../models/Release.js';
import { createSeedReleases } from '../utils/seedReleases.js';
import {
  nextCatalogCode,
  validateCreateRelease,
  validateUpdateRelease,
} from '../utils/validateRelease.js';

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function ensureObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'INVALID_ID', 'The provided release id is not a valid MongoDB id.');
  }
}

/**
 * Seed the demo catalog only when the collection is empty, so restarts do not
 * duplicate records.
 */
export async function ensureDemoData() {
  const count = await Release.estimatedDocumentCount();
  if (count === 0) {
    await Release.insertMany(createSeedReleases());
    console.log('[seed] Demo catalog inserted (7 releases).');
  }
}

export const getHealth = (_req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
};

export const listReleases = asyncHandler(async (_req, res) => {
  const releases = await Release.find().sort({ targetDate: 1, createdAt: 1 });
  res.json({ data: releases });
});

export const getRelease = asyncHandler(async (req, res) => {
  ensureObjectId(req.params.id);
  const release = await Release.findById(req.params.id);
  if (!release) {
    throw new ApiError(404, 'NOT_FOUND', 'Release not found.');
  }
  res.json({ data: release });
});

export const createRelease = asyncHandler(async (req, res) => {
  const data = validateCreateRelease(req.body);

  if (!data.catalogCode) {
    const existing = await Release.find().select('catalogCode');
    data.catalogCode = nextCatalogCode(existing);
  }

  const release = await Release.create(data);
  res.status(201).json({ data: release });
});

export const updateRelease = asyncHandler(async (req, res) => {
  ensureObjectId(req.params.id);
  const patch = validateUpdateRelease(req.body);

  const release = await Release.findById(req.params.id);
  if (!release) {
    throw new ApiError(404, 'NOT_FOUND', 'Release not found.');
  }

  // Assign only provided fields so partial updates preserve the rest.
  Object.assign(release, patch);
  await release.save();
  res.json({ data: release });
});

export const deleteRelease = asyncHandler(async (req, res) => {
  ensureObjectId(req.params.id);
  const deleted = await Release.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'NOT_FOUND', 'Release not found.');
  }
  res.status(204).send();
});

export const resetDemo = asyncHandler(async (_req, res) => {
  // This endpoint deletes every release, so never expose it in production.
  if (process.env.NODE_ENV === 'production') {
    throw new ApiError(403, 'FORBIDDEN', 'The demo reset endpoint is disabled in production.');
  }

  await Release.deleteMany({});
  const releases = await Release.insertMany(createSeedReleases());
  res.json({ data: releases });
});
