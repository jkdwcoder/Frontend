import { withDataSource } from '@/api/adapter';
import { httpRequest, setApiAuthToken } from '@/api/client';
import { mockDb } from '@/mock/db';
import type { UserAccount, UserProfile } from '@/types/models';

export interface LoginResult {
  token: string;
  user: UserAccount;
  profile: UserProfile;
}

export const authApi = {
  async sendVerificationCode(phone: string): Promise<{ sent: boolean }> {
    return withDataSource(
      async () => ({ sent: phone.trim().length >= 6 }),
      () =>
        httpRequest<{ sent: boolean }>('/auth/sms-code', {
          method: 'POST',
          body: JSON.stringify({ phone }),
        })
    );
  },

  async loginWithPhone(phone: string, code: string): Promise<LoginResult> {
    const result = await withDataSource(
      async () => {
        if (code.trim().length < 4) {
          throw new Error('请输入有效验证码');
        }
        const user = await mockDb.getUser();
        const profile = await mockDb.getProfile();
        return {
          token: 'mock-jwt-token-u001',
          user: {
            ...user,
            phoneMasked:
              phone.length >= 7
                ? `${phone.slice(0, 3)} **** ${phone.slice(-4)}`
                : user.phoneMasked,
          },
          profile,
        };
      },
      () =>
        httpRequest<LoginResult>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ phone, code }),
        })
    );
    setApiAuthToken(result.token);
    return result;
  },

  async logout(): Promise<void> {
    await withDataSource(
      async () => undefined,
      () => httpRequest<void>('/auth/logout', { method: 'POST' })
    );
    setApiAuthToken(null);
  },

  async requestAccountDeletion(): Promise<UserAccount> {
    return withDataSource(
      () => mockDb.requestAccountDeletion(),
      () => httpRequest<UserAccount>('/auth/delete-account', { method: 'POST' })
    );
  },
};
