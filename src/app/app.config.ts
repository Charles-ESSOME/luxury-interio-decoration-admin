import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { reloadOnStaleVersion } from './core/utils/stale-version';
import { errorInterceptor } from './core/interceptors/error.interceptor';

/** Bordeaux du logo LUNÉA comme couleur principale de PrimeNG. */
const LuneaPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#FBF3F5',
      100: '#F5E1E6',
      200: '#E8BDC7',
      300: '#D18C9C',
      400: '#A9445E',
      500: '#6B0A24',
      600: '#58071D',
      700: '#470416',
      800: '#3A000C',
      900: '#28000A',
      950: '#1A0006',
    }
  }
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withNavigationErrorHandler((error) => reloadOnStaleVersion(error))),
    provideAnimationsAsync(),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    providePrimeNG({
      theme: {
        preset: LuneaPreset,
        // Suit le bouton clair/sombre de l'admin plutôt que le réglage du système
        options: { darkModeSelector: '[data-theme="dark"]' }
      },
      ripple: true
    }),
    MessageService
  ]
};
