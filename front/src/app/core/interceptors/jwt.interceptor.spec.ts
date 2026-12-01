import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { jwtInterceptor } from './jwt.interceptor';
import { environment } from '../../../environments/environment';

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        // Le vrai intercepteur est branché, comme dans app.config.ts
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  // AuthService lit le token à sa création : on prépare le localStorage avant le premier appel HTTP
  function useToken(token: string): void {
    localStorage.setItem('mdd_token', token);
    http = TestBed.inject(HttpClient);
  }

  it("ajoute le token aux requêtes vers l'API", () => {
    // Arrange
    useToken('mon-token');

    // Act
    http.get(`${environment.apiUrl}/feed`).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/feed`);

    // Assert
    expect(request.request.headers.get('Authorization')).toBe('Bearer mon-token');
    request.flush([]);
  });

  it("n'ajoute pas de token quand l'utilisateur n'est pas connecté", () => {
    // Arrange
    http = TestBed.inject(HttpClient);

    // Act
    http.get(`${environment.apiUrl}/feed`).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/feed`);

    // Assert
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it("n'ajoute pas de token aux routes d'authentification", () => {
    // Arrange
    useToken('mon-token');

    // Act
    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/auth/login`);

    // Assert
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ token: 'x' });
  });

  it("n'envoie pas le token à un autre site que l'API", () => {
    // Arrange
    useToken('mon-token');

    // Act
    http.get('https://exemple.com/donnees').subscribe();
    const request = httpMock.expectOne('https://exemple.com/donnees');

    // Assert
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('déconnecte et redirige vers /login quand le back répond 401', () => {
    // Arrange
    useToken('token-expire');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    // Act
    http.get(`${environment.apiUrl}/feed`).subscribe({ error: () => {} });
    httpMock
      .expectOne(`${environment.apiUrl}/feed`)
      .flush({ message: 'Non authentifié' }, { status: 401, statusText: 'Unauthorized' });

    // Assert
    expect(localStorage.getItem('mdd_token')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('ne déconnecte pas quand la connexion est refusée (401 sur /auth/login)', () => {
    // Arrange
    useToken('token-existant');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    // Act
    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe({ error: () => {} });
    httpMock
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ message: 'Identifiant ou mot de passe incorrect' }, { status: 401, statusText: 'Unauthorized' });

    // Assert
    expect(localStorage.getItem('mdd_token')).toBe('token-existant');
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});