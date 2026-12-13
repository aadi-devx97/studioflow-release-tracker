import { API_BASE_URL } from '../config/api';
import {
  ALL_CHANNELS,
  type CreateReleaseInput,
  type Deliverable,
  MEDIUM_LABELS,
  type Release,
  STATUS_ORDER,
  type UpdateReleaseInput,
} from '../types/release';
import { isValidCalendarDate } from '../utils/releaseUtils';

const VALID_MEDIUMS = new Set<string>(Object.keys(MEDIUM_LABELS));
const VALID_STATUSES = new Set<string>(STATUS_ORDER);
const VALID_CHANNELS = new Set<string>(ALL_CHANNELS);

export type ReleaseStorageErrorCode =
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'SERVER_ERROR';

export class ReleaseStorageError extends Error {
  readonly code: ReleaseStorageErrorCode;
  readonly details: string[];

  constructor(code: ReleaseStorageErrorCode, message: string, details: string[] = []) {
    super(message);
    this.name = 'ReleaseStorageError';
    this.code = code;
    this.details = details;
  }
}

export interface ReleaseService {
  getAll(): Promise<Release[]>;
  create(input: CreateReleaseInput): Promise<Release>;
  update(id: string, patch: UpdateReleaseInput): Promise<Release>;
  remove(id: string): Promise<void>;
  resetDemo(): Promise<Release[]>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidDeliverable(value: unknown): value is Deliverable {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.label) &&
    typeof value.completed === 'boolean'
  );
}

export function isValidRelease(value: unknown): value is Release {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.catalogCode) &&
    isNonEmptyString(value.title) &&
    typeof value.medium === 'string' &&
    VALID_MEDIUMS.has(value.medium) &&
    typeof value.status === 'string' &&
    VALID_STATUSES.has(value.status) &&
    typeof value.lead === 'string' &&
    typeof value.targetDate === 'string' &&
    isValidCalendarDate(value.targetDate) &&
    Array.isArray(value.channels) &&
    value.channels.every((ch) => typeof ch === 'string' && VALID_CHANNELS.has(ch)) &&
    Array.isArray(value.aiTools) &&
    value.aiTools.every((tool) => typeof tool === 'string') &&
    Array.isArray(value.deliverables) &&
    value.deliverables.every(isValidDeliverable) &&
    typeof value.coverVariant === 'number' &&
    Number.isFinite(value.coverVariant) &&
    typeof value.notes === 'string' &&
    isNonEmptyString(value.createdAt) &&
    isNonEmptyString(value.updatedAt)
  );
}

function mapHttpError(status: number, body: unknown): ReleaseStorageError {
  const envelope = isRecord(body) && isRecord(body.error) ? body.error : null;
  const message =
    envelope && typeof envelope.message === 'string'
      ? envelope.message
      : `The StudioFlow API returned status ${status}.`;
  const details =
    envelope && Array.isArray(envelope.details)
      ? envelope.details.filter((item): item is string => typeof item === 'string')
      : [];

  if (status === 404) return new ReleaseStorageError('NOT_FOUND', message, details);
  if (status === 409) return new ReleaseStorageError('CONFLICT', message, details);
  if (status === 400) return new ReleaseStorageError('VALIDATION_ERROR', message, details);
  return new ReleaseStorageError('SERVER_ERROR', message, details);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
      ...init,
    });
  } catch {
    throw new ReleaseStorageError(
      'NETWORK_ERROR',
      'Cannot reach the StudioFlow API. Check that the backend is running and reachable.',
    );
  }

  if (!response.ok) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    throw mapHttpError(response.status, body);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ReleaseStorageError(
      'INVALID_RESPONSE',
      'The StudioFlow API returned a response that is not valid JSON.',
    );
  }

  if (!isRecord(body) || !('data' in body)) {
    throw new ReleaseStorageError(
      'INVALID_RESPONSE',
      'The StudioFlow API returned an unexpected response shape.',
    );
  }

  return body.data as T;
}

function assertRelease(value: unknown): Release {
  if (!isValidRelease(value)) {
    throw new ReleaseStorageError(
      'INVALID_RESPONSE',
      'The StudioFlow API returned release data that failed validation.',
    );
  }
  return value;
}

function assertReleaseList(value: unknown): Release[] {
  if (!Array.isArray(value) || !value.every(isValidRelease)) {
    throw new ReleaseStorageError(
      'INVALID_RESPONSE',
      'The StudioFlow API returned a release list that failed validation.',
    );
  }
  return value;
}

/** HTTP implementation of ReleaseService backed by the Express/MongoDB API. */
export const releaseService: ReleaseService = {
  async getAll(): Promise<Release[]> {
    return assertReleaseList(await request<unknown>('/releases'));
  },

  async create(input: CreateReleaseInput): Promise<Release> {
    const created = await request<unknown>('/releases', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return assertRelease(created);
  },

  async update(id: string, patch: UpdateReleaseInput): Promise<Release> {
    const updated = await request<unknown>(`/releases/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return assertRelease(updated);
  },

  async remove(id: string): Promise<void> {
    await request<void>(`/releases/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async resetDemo(): Promise<Release[]> {
    return assertReleaseList(
      await request<unknown>('/releases/reset-demo', { method: 'POST' }),
    );
  },
};
