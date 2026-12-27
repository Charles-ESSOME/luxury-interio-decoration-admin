import { environment } from './environment.prod';

describe('environment.prod', () => {
  it("n'embarque pas une adresse d'API locale dans le build de production", () => {
    expect(environment.apiBaseUrl).toBe('/api');
  });
});
