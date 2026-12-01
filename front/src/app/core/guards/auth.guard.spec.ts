import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  // Le guard n'utilise ni la route ni l'état : des objets vides suffisent
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  // Un guard fonctionnel utilise inject() : on l'exécute dans le contexte d'injection du test
  function runGuard() {
    return TestBed.runInInjectionContext(() => authGuard(route, state));
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => localStorage.clear());

  it('laisse passer un utilisateur connecté', () => {
    // Arrange
    localStorage.setItem('mdd_token', 'token');

    // Act
    const result = runGuard();

    // Assert
    expect(result).toBe(true);
  });

  it('redirige un visiteur non connecté vers /login', () => {
    // Act
    const result = runGuard();

    // Assert
    const router = TestBed.inject(Router);
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });
});