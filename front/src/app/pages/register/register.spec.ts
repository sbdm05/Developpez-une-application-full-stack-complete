import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Register } from './register';
import { environment } from '../../../environments/environment';

describe('Register', () => {
  let fixture: ComponentFixture<Register>;
  let httpMock: HttpTestingController;
  let router: Router;

  function fill(controlName: string, value: string): void {
    const input: HTMLInputElement = fixture.nativeElement.querySelector(`[formcontrolname="${controlName}"]`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function submit(): void {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
  }

  function pageText(): string {
    return fixture.nativeElement.textContent;
  }

  function fillValidForm(): void {
    fill('username', 'alice');
    fill('email', 'alice@mdd.fr');
    fill('password', 'Secret1!');
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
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
    httpMock.expectNone(`${environment.apiUrl}/auth/register`);
    expect(pageText()).toContain("Le nom d'utilisateur est obligatoire");
    expect(pageText()).toContain("L'e-mail est obligatoire");
    expect(pageText()).toContain('Le mot de passe est obligatoire');
  });

  it("refuse un e-mail invalide et un mot de passe trop faible", async () => {
    // Arrange
    fill('username', 'alice');
    fill('email', 'pas-un-email');
    fill('password', 'faible');

    // Act
    submit();
    await fixture.whenStable();

    // Assert
    httpMock.expectNone(`${environment.apiUrl}/auth/register`);
    expect(pageText()).toContain("L'e-mail n'est pas valide");
    expect(pageText()).toContain('Le mot de passe doit contenir au moins 8 caractères');
  });

  it("crée le compte, connecte l'utilisateur et redirige vers le fil", () => {
    // Arrange
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fillValidForm();

    // Act
    submit();
    const request = httpMock.expectOne(`${environment.apiUrl}/auth/register`);
    request.flush({ token: 'token-alice' });

    // Assert
    expect(request.request.body).toEqual({ username: 'alice', email: 'alice@mdd.fr', password: 'Secret1!' });
    expect(localStorage.getItem('mdd_token')).toBe('token-alice');
    expect(navigateSpy).toHaveBeenCalledWith(['/feed']);
  });

  it("affiche le message du back si l'e-mail est déjà utilisé (409)", async () => {
    // Arrange
    fillValidForm();

    // Act
    submit();
    httpMock
      .expectOne(`${environment.apiUrl}/auth/register`)
      .flush({ status: 409, message: 'Cet e-mail est déjà utilisé' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Cet e-mail est déjà utilisé');
  });

  it('affiche sous le champ une erreur de validation renvoyée par le back (400)', async () => {
    // Arrange
    fillValidForm();

    // Act
    submit();
    httpMock.expectOne(`${environment.apiUrl}/auth/register`).flush(
      { status: 400, message: 'Données invalides', errors: { username: "Le nom d'utilisateur est obligatoire" } },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain("Le nom d'utilisateur est obligatoire");
  });

  it('affiche un message quand le serveur est injoignable', async () => {
    // Arrange
    fillValidForm();

    // Act
    submit();
    httpMock.expectOne(`${environment.apiUrl}/auth/register`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Impossible de contacter le serveur');
  });
});