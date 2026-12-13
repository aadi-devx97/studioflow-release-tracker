import { useCallback, useEffect, useState } from 'react';
import {
  releaseService,
  ReleaseStorageError,
  type ReleaseStorageErrorCode,
} from '../services/releaseService';
import type {
  CreateReleaseInput,
  Release,
  UpdateReleaseInput,
} from '../types/release';

function extractErrorInfo(
  err: unknown,
  fallbackMessage: string,
): { message: string; code: ReleaseStorageErrorCode | null } {
  if (err instanceof ReleaseStorageError) {
    return { message: err.message, code: err.code };
  }
  if (err instanceof Error && err.message) {
    return { message: err.message, code: null };
  }
  return { message: fallbackMessage, code: null };
}

export function useReleases() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<ReleaseStorageErrorCode | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  // Retry is an explicit user action: show the loading state and re-run the read.
  const reload = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setErrorCode(null);
    setLoadAttempt((attempt) => attempt + 1);
  }, []);

  useEffect(() => {
    let active = true;
    releaseService
      .getAll()
      .then((data) => {
        if (!active) return;
        setReleases(data);
        setError(null);
        setErrorCode(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const info = extractErrorInfo(err, 'Unable to load studio releases.');
        setError(info.message);
        setErrorCode(info.code);
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const clearActionError = useCallback(() => {
    setActionError(null);
  }, []);

  const createRelease = useCallback(async (input: CreateReleaseInput) => {
    try {
      const created = await releaseService.create(input);
      setReleases((prev) => [created, ...prev]);
      setActionError(null);
      return created;
    } catch (err: unknown) {
      const info = extractErrorInfo(err, 'Unable to create release.');
      setActionError(info.message);
      throw err;
    }
  }, []);

  const updateRelease = useCallback(async (id: string, patch: UpdateReleaseInput) => {
    try {
      const updated = await releaseService.update(id, patch);
      setReleases((prev) => prev.map((item) => (item.id === id ? updated : item)));
      setActionError(null);
      return updated;
    } catch (err: unknown) {
      const info = extractErrorInfo(err, 'Unable to update release.');
      setActionError(info.message);
      throw err;
    }
  }, []);

  const deleteRelease = useCallback(async (id: string) => {
    try {
      await releaseService.remove(id);
      setReleases((prev) => prev.filter((item) => item.id !== id));
      setActionError(null);
    } catch (err: unknown) {
      const info = extractErrorInfo(err, 'Unable to delete release.');
      setActionError(info.message);
      throw err;
    }
  }, []);

  const resetDemo = useCallback(async () => {
    try {
      const seeded = await releaseService.resetDemo();
      setReleases(seeded);
      setError(null);
      setErrorCode(null);
      setActionError(null);
      return seeded;
    } catch (err: unknown) {
      const info = extractErrorInfo(err, 'Unable to restore demo catalog.');
      setActionError(info.message);
      throw err;
    }
  }, []);

  return {
    releases,
    isLoading,
    error,
    errorCode,
    actionError,
    clearActionError,
    reload,
    createRelease,
    updateRelease,
    deleteRelease,
    resetDemo,
  };
}
