import { withDataSource } from '@/api/adapter';
import { httpRequest } from '@/api/client';
import { mockDb } from '@/mock/db';
import type { BrewRecord, Visibility } from '@/types/models';

export const recordApi = {
  create(
    input: Omit<
      BrewRecord,
      'id' | 'reviewStatus' | 'recordStatus' | 'deletedAt' | 'createdAt' | 'updatedAt'
    >
  ): Promise<BrewRecord> {
    return withDataSource(
      () => mockDb.createRecord(input),
      () =>
        httpRequest('/records', {
          method: 'POST',
          body: JSON.stringify(input),
        })
    );
  },

  listMine(userId: string, includeDeleted: boolean = false): Promise<BrewRecord[]> {
    return withDataSource(
      () => mockDb.listMyRecords(userId, includeDeleted),
      () => httpRequest(`/records/mine?includeDeleted=${includeDeleted}`)
    );
  },

  getDetail(id: string, userId: string | null): Promise<BrewRecord | null> {
    return withDataSource(
      () => mockDb.getRecordDetail(id, userId),
      () => httpRequest(`/records/${id}`)
    );
  },

  update(
    id: string,
    patch: { moodText?: string; images?: string[] }
  ): Promise<BrewRecord | null> {
    return withDataSource(
      () => mockDb.updateRecord(id, patch),
      () =>
        httpRequest(`/records/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        })
    );
  },

  switchVisibility(id: string, visibility: Visibility): Promise<BrewRecord | null> {
    return withDataSource(
      () => mockDb.switchRecordVisibility(id, visibility),
      () =>
        httpRequest(`/records/${id}/visibility`, {
          method: 'PATCH',
          body: JSON.stringify({ visibility }),
        })
    );
  },

  approveMock(id: string): Promise<BrewRecord | null> {
    return withDataSource(
      () => mockDb.approveMockRecord(id),
      () => httpRequest(`/records/${id}/approve`, { method: 'POST' })
    );
  },

  softDelete(id: string): Promise<BrewRecord | null> {
    return withDataSource(
      () => mockDb.softDeleteRecord(id),
      () => httpRequest(`/records/${id}`, { method: 'DELETE' })
    );
  },

  restore(id: string): Promise<BrewRecord | null> {
    return withDataSource(
      () => mockDb.restoreRecord(id),
      () => httpRequest(`/records/${id}/restore`, { method: 'POST' })
    );
  },
};
