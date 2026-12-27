import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { AuthUser } from './auth.types';

function serviceWith(user: AuthUser | null) {
  localStorage.clear();
  if (user) {
    localStorage.setItem('admin_token', 'jeton');
    localStorage.setItem('admin_user', JSON.stringify(user));
  }
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return TestBed.inject(AuthService);
}

describe('AuthService', () => {
  afterEach(() => localStorage.clear());

  it('ne montre que les sections autorisées et ouvre la première', () => {
    const auth = serviceWith({ role: 'sales', permissions: ['orders.manage', 'users.view'] });
    expect(auth.sections().map((s) => s.path)).toEqual(['/orders', '/users']);
    expect(auth.homeUrl()).toBe('/orders');
    expect(auth.can('team.manage')).toBe(false);
  });

  it('garde les accès d\'un admin connecté avant l\'arrivée des permissions', () => {
    const auth = serviceWith({ role: 'admin' });
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.can('team.manage')).toBe(true);
  });

  it('refuse un compte client déjà enregistré', () => {
    expect(serviceWith({ role: 'client', permissions: [] }).isAuthenticated()).toBe(false);
  });

  it('refuse la connexion d\'un client sans garder ses jetons', () => {
    const auth = serviceWith(null);
    let error: Error | undefined;
    auth.login({ email: 'a@b.c', password: 'x' }).subscribe({ error: (e) => (error = e) });
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/auth/login'))
      .flush({ accessToken: 'jeton', user: { role: 'client', permissions: [] } });
    expect(error?.message).toContain('Accès refusé');
    expect(auth.getToken()).toBeNull();
  });
});
