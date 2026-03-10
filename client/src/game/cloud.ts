import type { GameState } from './types';
import { createPersistedSnapshot, sanitizeState } from './storage';

export interface CloudSave {
  state: GameState;
  updatedAt: string;
}

async function parseJsonResponse(res: Response) {
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export async function fetchCloudSave(): Promise<CloudSave | null> {
  const res = await fetch('/api/game/save', {
    credentials: 'include',
  });

  if (res.status === 401) {
    throw new Error('로그인 세션이 만료되었습니다.');
  }

  const data = await parseJsonResponse(res);
  if (!res.ok) {
    throw new Error(data?.error || '클라우드 저장을 불러오지 못했습니다.');
  }

  if (!data?.save) {
    return null;
  }

  const state = sanitizeState(data.save.state);
  if (!state) {
    throw new Error('서버 저장 데이터가 올바르지 않습니다.');
  }

  return {
    state,
    updatedAt: data.save.updatedAt,
  };
}

export async function saveCloudSave(state: GameState): Promise<CloudSave> {
  const snapshot = createPersistedSnapshot(state);
  const res = await fetch('/api/game/save', {
    method: 'PUT',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ state: snapshot }),
  });

  const data = await parseJsonResponse(res);
  if (!res.ok) {
    throw new Error(data?.error || '클라우드 저장에 실패했습니다.');
  }

  const parsed = sanitizeState(data?.save?.state);
  if (!parsed) {
    throw new Error('클라우드 저장 응답이 올바르지 않습니다.');
  }

  return {
    state: parsed,
    updatedAt: data.save.updatedAt,
  };
}

export async function deleteCloudSave(): Promise<void> {
  try {
    const res = await fetch('/api/game/save', {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!res.ok && res.status !== 204) {
      const data = await parseJsonResponse(res);
      throw new Error(data?.error || '클라우드 저장 삭제에 실패했습니다.');
    }
  } catch (error) {
    throw new Error(getErrorMessage(error, '클라우드 저장 삭제에 실패했습니다.'));
  }
}
