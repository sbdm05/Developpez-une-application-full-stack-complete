import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let httpMock: HttpTestingController;

  // Le service lit le localStorage à sa création : on le crée APRÈS avoir préparé le localStorage
  function createService(): AuthService {
    return TestBed.inject(AuthService);
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("n'est pas connecté sans token enregistré", () => {
    // Act
    const service = createService();

    // Assert
    expect(service.isLoggedIn()).toBe(false);
    expect(service.getToken()).toBeNull();
  });

  it('relit le token déjà présent dans le localStorage', () => {
    // Arrange
    localStorage.setItem('mdd_token', 'token-existant');

    // Act
    const service = createService();

    // Assert
    expect(service.isLoggedIn()).toBe(true);
    expect(service.getToken()).toBe('token-existant');
  });

  it('envoie les identifiants et enregistre le token après la connexion', () => {
    // Arrange
    const service = createService();
    const credentials = { identifier: 'alice', password: 'Secret1!' };

    // Act
    service.login(credentials).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    request.flush({ token: 'nouveau-token' });

    // Assert
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(credentials);
    expect(localStorage.getItem('mdd_token')).toBe('nouveau-token');
    expect(service.isLoggedIn()).toBe(true);
  });

  it("enregistre le token après l'inscription", () => {
    // Arrange
    const service = createService();
    const newUser = { username: 'alice', email: 'alice@mdd.fr', password: 'Secret1!' };

    // Act
    service.register(newUser).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/auth/register`);
    request.flush({ token: 'token-inscription' });

    // Assert
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(newUser);
    expect(service.getToken()).toBe('token-inscription');
  });

  it("n'enregistre aucun token si la connexion est refusée", () => {
    // Arrange
    const service = createService();

    // Act
    service.login({ identifier: 'alice', password: 'mauvais' }).subscribe({ error: () => {} });
    httpMock
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ message: 'Identifiant ou mot de passe incorrect' }, { status: 401, statusText: 'Unauthorized' });

    // Assert
    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('mdd_token')).toBeNull();
  });

  it('efface le token à la déconnexion', () => {
    // Arrange
    localStorage.setItem('mdd_token', 'token-existant');
    const service = createService();

    // Act
    service.logout();

    // Assert
    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('mdd_token')).toBeNull();
  });
});