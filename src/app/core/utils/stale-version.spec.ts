import { reloadOnStaleVersion } from './stale-version';

describe('reloadOnStaleVersion', () => {
  const missing = new TypeError('Failed to fetch dynamically imported module: https://admin/chunk-ABC.js');
  const visited: string[] = [];
  const load = (url: string) => visited.push(url);

  beforeEach(() => {
    sessionStorage.clear();
    visited.length = 0;
  });

  it('recharge la page voulue, une seule fois de suite', () => {
    reloadOnStaleVersion({ error: missing, url: '/orders' }, load);
    reloadOnStaleVersion({ error: missing, url: '/orders' }, load);
    expect(visited).toEqual(['/orders']);
  });

  it('ignore les autres erreurs de navigation', () => {
    reloadOnStaleVersion({ error: new Error('autre'), url: '/orders' }, load);
    expect(visited).toEqual([]);
  });
});
