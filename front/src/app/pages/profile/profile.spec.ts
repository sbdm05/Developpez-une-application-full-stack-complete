import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Profile } from './profile';
import { Profile as UserProfile } from '../../core/models/profile.model';
import { environment } from '../../../environments/environment';

describe('Profile', () => {
  let fixture: ComponentFixture<Profile>;
  let httpMock: HttpTestingController;

  const meUrl = `${environment.apiUrl}/me`;
  const profile: UserProfile = {
    id: 1,
    username: 'alice',
    email: 'alice@mdd.fr',
    subscriptions: [{ id: 1, name: 'Java', description: 'Le langage Java', subscribed: true }],
  };

  function field(controlName: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`[formcontrolname="${controlName}"]`);
  }

  function fill(controlName: string, value: string): void {
    field(controlName).value = value;
    field(controlName).dispatchEvent(new Event('input'));
  }

  function submit(): void {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
  }

  function pageText(): string {
    return fixture.nativeElement.textContent;
  }

  function unsubscribeButton(): HTMLButtonElement {
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    const found = buttons.find((b) => b.textContent?.includes('Se désabonner'));
    if (!found) {
      throw new Error('Bouton « Se désabonner » introuvable');
    }
    return found;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Profile);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  async function loadProfile(): Promise<void> {
    httpMock.expectOne(meUrl).flush(profile);
    await fixture.whenStable();
  }

  it('pré-remplit le formulaire et affiche les abonnements', async () => {
    // Act
    await loadProfile();

    // Assert
    expect(field('username').value).toBe('alice');
    expect(field('email').value).toBe('alice@mdd.fr');
    expect(field('password').value).toBe('');
    expect(pageText()).toContain('Java');
  });

  it("enregistre le profil sans envoyer de mot de passe s'il est vide", async () => {
    // Arrange
    await loadProfile();
    fill('username', 'alice2');

    // Act
    submit();
    const request = httpMock.expectOne(meUrl);
    request.flush({ ...profile, username: 'alice2' });
    await fixture.whenStable();

    // Assert
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ username: 'alice2', email: 'alice@mdd.fr' });
    expect(document.body.textContent).toContain('Profil mis à jour');
  });

  it('envoie le nouveau mot de passe quand il est saisi', async () => {
    // Arrange
    await loadProfile();
    fill('password', 'Nouveau1!');

    // Act
    submit();
    const request = httpMock.expectOne(meUrl);
    request.flush(profile);
    await fixture.whenStable();

    // Assert
    expect(request.request.body).toEqual({ username: 'alice', email: 'alice@mdd.fr', password: 'Nouveau1!' });
    expect(field('password').value).toBe('');
  });

  it("n'envoie rien quand le nouveau mot de passe est trop faible", async () => {
    // Arrange
    await loadProfile();
    fill('password', 'faible');

    // Act
    submit();
    await fixture.whenStable();

    // Assert
    httpMock.expectNone(meUrl);
    expect(pageText()).toContain('Le mot de passe doit contenir au moins 8 caractères');
  });

  it('affiche le message du back quand le nom est déjà utilisé (409)', async () => {
    // Arrange
    await loadProfile();

    // Act
    submit();
    httpMock
      .expectOne(meUrl)
      .flush({ status: 409, message: "Ce nom d'utilisateur est déjà utilisé" }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain("Ce nom d'utilisateur est déjà utilisé");
  });

  it('affiche sous le champ une erreur de validation du back (400)', async () => {
    // Arrange
    await loadProfile();

    // Act
    submit();
    httpMock.expectOne(meUrl).flush(
      { status: 400, message: 'Données invalides', errors: { email: "L'e-mail n'est pas valide" } },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain("L'e-mail n'est pas valide");
  });

  it("affiche un message quand le serveur est injoignable à l'enregistrement", async () => {
    // Arrange
    await loadProfile();

    // Act
    submit();
    httpMock.expectOne(meUrl).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Impossible de contacter le serveur');
  });

  it("se désabonne, retire la carte et affiche l'état vide", async () => {
    // Arrange
    await loadProfile();

    // Act
    unsubscribeButton().click();
    const request = httpMock.expectOne(`${environment.apiUrl}/topics/1/subscribe`);
    request.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    // Assert
    expect(request.request.method).toBe('DELETE');
    expect(fixture.nativeElement.querySelectorAll('app-topic-card').length).toBe(0);
    expect(pageText()).toContain("Vous n'êtes abonné à aucun thème");
  });

  it('garde la carte et affiche un message quand le désabonnement échoue', async () => {
    // Arrange
    await loadProfile();

    // Act
    unsubscribeButton().click();
    httpMock.expectOne(`${environment.apiUrl}/topics/1/subscribe`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(fixture.nativeElement.querySelectorAll('app-topic-card').length).toBe(1);
    expect(pageText()).toContain('Le désabonnement du thème « Java » a échoué');
  });

  it('affiche un message quand le profil ne peut pas être chargé', async () => {
    // Act
    httpMock.expectOne(meUrl).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Impossible de charger le profil');
  });
});