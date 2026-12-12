import { useCallback, useEffect, useState } from 'react';
import { releaseService } from '../services/releaseService';
import type {
  CreateReleaseInput,
  Release,
  UpdateReleaseInput,
} from '../types/release';

export function useReleases() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    releaseService
      .getAll()
      .then((data) => {
        if (mounted) {
          setReleases(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setError('Unable to load studio releases.');
          setIsLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const createRelease = useCallback(async (input: CreateReleaseInput) => {
    const created = await releaseService.create(input);
    setReleases((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateRelease = useCallback(async (id: string, patch: UpdateReleaseInput) => {
    const updated = await releaseService.update(id, patch);
    setReleases((prev) => prev.map((item) => (item.id === id ? updated : item)));
    return updated;
  }, []);

  const deleteRelease = useCallback(async (id: string) => {
    await releaseService.remove(id);
    setReleases((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const resetDemo = useCallback(async () => {
    const seeded = await releaseService.resetDemo();
    setReleases(seeded);
    return seeded;
  }, []);

  return {
    releases,
    isLoading,
    error,
    createRelease,
    updateRelease,
    deleteRelease,
    resetDemo,
  };
}
