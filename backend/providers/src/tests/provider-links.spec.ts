// Linking lifecycle (B6, unlinking, account id).
import { randomBytes } from 'crypto';
import { of, throwError, Observable } from 'rxjs';
import { ProvidersService } from '../providers.service';

describe('provider links', () => {
  let reply: () => Observable<unknown>;
  let sent: string[];
  let emitted: { pattern: string; data: any }[];
  let saved: any[];
  let deleted: any[];
  let affected: number;
  let service: ProvidersService;

  beforeEach(() => {
    process.env.TOKENS_ENCRYPTION_KEY = randomBytes(32).toString('base64');
    process.env.NESTSV_PROVIDERS_CALLBACK_REDIRECT = 'http://localhost:8080/app/services';
    sent = [];
    emitted = [];
    saved = [];
    deleted = [];
    affected = 1;
    const repository = {
      findOne: async () => null,
      save: async (value: any) => (saved.push(value), value),
      delete: async (criteria: any) => (deleted.push(criteria), { affected }),
    };
    const nats = {
      send: (pattern: string) => (sent.push(pattern), reply()),
      emit: (pattern: string, data: any) => (emitted.push({ pattern, data }), of(undefined)),
    };
    service = new ProvidersService(repository as any, nats as any);
  });

  const callback = () =>
    service.addProviderCallback({ provider: 'google', code: 'code', state: 'state', userId: 7 });

  it('stores the link once the provider has exchanged the code, then redirects with ?linked=', async () => {
    reply = () => of({ userId: 7, accessToken: 'a', refreshToken: 'r', accountId: 'jane@gmail.com' });
    const redirect = await callback();
    expect(sent).toEqual(['provider.google.add.callback']);
    expect(saved[0]).toMatchObject({ provider: 'google', userId: 7, accessToken: 'a', accountId: 'jane@gmail.com' });
    expect(emitted.map((e) => e.pattern)).toEqual(['provider.google.add.callback.success']);
    expect(redirect).toBe('http://localhost:8080/app/services?linked=google');
  });

  it('redirects with ?error= and stores nothing when the exchange fails', async () => {
    reply = () => throwError(() => new Error('invalid_grant'));
    const redirect = await callback();
    expect(saved).toHaveLength(0);
    expect(emitted).toHaveLength(0);
    expect(redirect).toBe('http://localhost:8080/app/services?error=google');
  });

  it('removes the link of this user and provider only', async () => {
    await expect(service.removeProvider({ provider: 'github', userId: 7 })).resolves.toMatch(/disconnected/);
    expect(deleted).toEqual([{ provider: 'github', userId: 7 }]);
  });

  it('reports a missing link', async () => {
    affected = 0;
    await expect(service.removeProvider({ provider: 'github', userId: 7 })).rejects.toThrow(/No github account/);
  });
});
