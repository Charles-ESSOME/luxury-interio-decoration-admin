import { Provider } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';

function frenchPaginator(): MatPaginatorIntl {
  const intl = new MatPaginatorIntl();
  intl.itemsPerPageLabel = 'Par page :';
  intl.nextPageLabel = 'Page suivante';
  intl.previousPageLabel = 'Page précédente';
  intl.getRangeLabel = (page, pageSize, length) =>
    length ? `${page * pageSize + 1} – ${Math.min((page + 1) * pageSize, length)} sur ${length}` : '0 sur 0';
  return intl;
}

/** À déclarer dans les pages : dans app.config, le paginateur alourdirait le chargement initial. */
export const FRENCH_PAGINATOR: Provider = { provide: MatPaginatorIntl, useFactory: frenchPaginator };
