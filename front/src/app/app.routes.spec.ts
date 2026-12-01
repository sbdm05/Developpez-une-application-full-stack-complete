import { Route } from '@angular/router';
import { routes } from './app.routes';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

describe('routes', () => {
  // Toutes les routes, y compris les routes enfants du layout
  const allRoutes: Route[] = routes.flatMap((route) => [route, ...(route.children ?? [])]);

  it("protège l'accueil, la connexion et l'inscription avec guestGuard", () => {
    // Act
    const publicRoutes = routes.filter((r) => ['', 'login', 'register'].includes(r.path ?? '') && !r.children);

    // Assert
    expect(publicRoutes.length).toBe(3);
    publicRoutes.forEach((r) => expect(r.canActivate).toEqual([guestGuard]));
  });

  it('protège toutes les pages connectées avec authGuard, via le layout', () => {
    // Act
    const layout = routes.find((r) => r.children);
    const childPaths = layout?.children?.map((c) => c.path);

    // Assert
    expect(layout?.canActivate).toEqual([authGuard]);
    expect(childPaths).toEqual(['feed', 'topics', 'profile', 'posts/new', 'posts/:id']);
  });

  it('place posts/new avant posts/:id', () => {
    // Act
    const paths = allRoutes.map((r) => r.path);

    // Assert
    expect(paths.indexOf('posts/new')).toBeLessThan(paths.indexOf('posts/:id'));
  });

  it("renvoie toute URL inconnue vers l'accueil", () => {
    // Act
    const wildcard = routes.at(-1);

    // Assert
    expect(wildcard?.path).toBe('**');
    expect(wildcard?.redirectTo).toBe('');
  });

  it('charge un composant pour chaque route en lazy loading', async () => {
    // Arrange
    const lazyRoutes = allRoutes.filter((r) => r.loadComponent);

    // Act
    const components = await Promise.all(lazyRoutes.map((r) => r.loadComponent!()));

    // Assert
    expect(components.length).toBe(9);
    components.forEach((component) => expect(component).toBeTruthy());
  });
});