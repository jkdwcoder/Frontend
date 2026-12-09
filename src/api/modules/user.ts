import { withDataSource } from '@/api/adapter';
import { httpRequest } from '@/api/client';
import { mockDb } from '@/mock/db';
import type { UserAccount, UserProfile } from '@/types/models';

export const userApi = {
  getProfile(): Promise<{ user: UserAccount; profile: UserProfile }> {
    return withDataSource(
      async () => {
        const [user, profile] = await Promise.all([
          mockDb.getUser(),
          mockDb.getProfile(),
        ]);
        return { user, profile };
      },
      () => httpRequest('/user/profile')
    );
  },

  updateProfile(
    patch: Partial<UserProfile>,
    nickname?: string
  ): Promise<{ user: UserAccount; profile: UserProfile }> {
    return withDataSource(
      () => mockDb.updateProfile(patch, nickname),
      () =>
        httpRequest('/user/profile', {
          method: 'PATCH',
          body: JSON.stringify({ ...patch, nickname }),
        })
    );
  },
};
