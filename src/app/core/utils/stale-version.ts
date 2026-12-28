import { NavigationError } from '@angular/router';

const RELOADED_AT = 'admin_reloaded_at';
const RETRY_DELAY = 30_000;

/** Messages de Chrome, Firefox et Safari quand un fichier d'une page n'existe plus. */
export function isMissingChunk(error: unknown): boolean {
  return /dynamically imported module|importing a module script failed/i.test((error as Error)?.message ?? '');
}

/**
 * Chaque mise en ligne remplace les fichiers de l'admin : un onglet ouvert avant demande
 * alors une page qui n'existe plus. On recharge à l'adresse voulue pour prendre la nouvelle
 * version, une seule fois par période pour ne pas boucler si le serveur est en panne.
 */
export function reloadOnStaleVersion(
  { error, url }: Pick<NavigationError, 'error' | 'url'>,
  load: (url: string) => void = (target) => window.location.assign(target)
): void {
  if (!isMissingChunk(error)) return;
  const last = Number(sessionStorage.getItem(RELOADED_AT));
  if (Date.now() - last < RETRY_DELAY) return;
  sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  load(url);
}
