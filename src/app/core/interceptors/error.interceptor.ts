import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { MessageService } from 'primeng/api';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const messageService = inject(MessageService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMsg = 'Une erreur inattendue est survenue.';
      let summary = 'Erreur';

      if (error.error instanceof ErrorEvent) {
        // Erreur côté client
        errorMsg = error.error.message;
      } else {
        // Erreur côté serveur
        if (error.status === 400) {
          summary = 'Requête invalide';
          errorMsg = error.error?.message || 'Vérifiez les données du formulaire.';
        } else if (error.status === 401) {
           return throwError(() => error); // AuthInterceptor gère déjà les 401
        } else if (error.status === 403 || error.status === 409) {
          summary = 'Action impossible';
          errorMsg = error.error?.message || "Vous n'avez pas les droits nécessaires pour cette action.";
        } else if (error.status === 404) {
          summary = 'Introuvable';
          errorMsg = "La ressource demandée n'existe pas.";
        } else if (error.status >= 500) {
          summary = 'Erreur Serveur';
          errorMsg = "Le serveur a rencontré un problème. Réessayez plus tard.";
        }
      }

      // Si le backend renvoie un array de messages de validation (class-validator)
      if (Array.isArray(errorMsg)) {
         errorMsg = errorMsg.join(', ');
      }

      messageService.add({
        severity: 'error',
        summary: summary,
        detail: errorMsg,
        life: 5000 
      });

      return throwError(() => error);
    })
  );
};
