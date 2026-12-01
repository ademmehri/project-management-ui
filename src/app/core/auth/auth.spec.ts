import { describe, expect, it } from 'vitest';

import { environment } from '../../../environments/environment';
import { isBackendUrl } from '../interceptors/auth.interceptor';
import { readValidSession, StoredSession } from './auth.service';

const session: StoredSession = {
  token: 'jwt',
  expiresAt: '2030-01-01T00:00:00Z',
  user: {
    id: 1,
    username: 'dev',
    role: 'DEVELOPER',
    employeeId: 3,
    displayName: 'Dev',
    assignmentRole: 'DEVELOPER'
  }
};

describe('readValidSession', () => {
  it('restaure une session non expirée', () => {
    expect(readValidSession(JSON.stringify(session), Date.parse('2029-12-31T00:00:00Z'))).toEqual(session);
  });

  it('ignore une session expirée', () => {
    expect(readValidSession(JSON.stringify(session), Date.parse('2030-01-02T00:00:00Z'))).toBeNull();
  });

  it('ignore un contenu absent ou corrompu', () => {
    expect(readValidSession(null)).toBeNull();
    expect(readValidSession('{pas du json')).toBeNull();
    expect(readValidSession(JSON.stringify({ ...session, token: '' }))).toBeNull();
  });
});

describe('isBackendUrl', () => {
  it('cible les trois API du backend', () => {
    expect(isBackendUrl(`${environment.apiUrl}/projects`)).toBe(true);
    expect(isBackendUrl(environment.graphqlUrl)).toBe(true);
    expect(isBackendUrl(environment.soapUrl)).toBe(true);
  });

  it('ignore les autres domaines (le jeton ne fuit pas)', () => {
    expect(isBackendUrl('https://cdn.example.com/lib.js')).toBe(false);
  });
});
