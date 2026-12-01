import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Login } from './login';
import { environment } from '../../../environments/environment';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let httpMock: HttpTestingController;
  let router: Router;

  // Remplit un champ du formulaire comme le ferait l'utilisateur
  function fill(controlName: string, value: string): void {
    const input: HTMLInputElement = fixture.nativeElement.querySelector(`[formcontrolname="${controlName}"]`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  // Soumet le formulaire (équivalent du clic sur "Se connecter")
  function submit(): void {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
  }

  function pageText(): string {
    return fixture.nativeElement.textContent;
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('se crée', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it("n'envoie rien et affiche les erreurs si le formulaire est vide", async () => {
    // Act
    submit();
    await fixture.whenStable();

    // Assert
    httpMock.expectNone(`${environment.apiUrl}/auth/login`);
    expect(pageText()).toContain("L'e-mail ou le nom d'utilisateur est obligatoire");
    expect(pageText()).toContain('Le mot de passe est obligatoire');
  });

  it('se connecte puis redirige vers le fil', () => {
    // Arrange
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fill('identifier', 'alice');
    fill('password', 'Secret1!');

    // Act
    submit();
    const request = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    request.flush({ token: 'token-alice' });

    // Assert
    expect(request.request.body).toEqual({ identifier: 'alice', password: 'Secret1!' });
    expect(localStorage.getItem('mdd_token')).toBe('token-alice');
    expect(navigateSpy).toHaveBeenCalledWith(['/feed']);
  });

  it('affiche le message du back quand les identifiants sont refusés', async () => {
    // Arrange
    fill('identifier', 'alice');
    fill('password', 'mauvais');

    // Act
    submit();
    httpMock
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ status: 401, message: 'Identifiant ou mot de passe incorrect' }, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Identifiant ou mot de passe incorrect');
    expect(localStorage.getItem('mdd_token')).toBeNull();
  });

  it('affiche un message quand le serveur est injoignable', async () => {
    // Arrange
    fill('identifier', 'alice');
    fill('password', 'Secret1!');

    // Act
    submit();
    httpMock.expectOne(`${environment.apiUrl}/auth/login`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Impossible de contacter le serveur');
  });
});