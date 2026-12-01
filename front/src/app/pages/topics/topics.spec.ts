import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Topics } from './topics';
import { Topic } from '../../core/models/topic.model';
import { environment } from '../../../environments/environment';

describe('Topics', () => {
  let fixture: ComponentFixture<Topics>;
  let httpMock: HttpTestingController;

  const topics: Topic[] = [
    { id: 1, name: 'Java', description: 'Le langage Java', subscribed: true },
    { id: 2, name: 'Angular', description: 'Le framework Angular', subscribed: false },
  ];

  function pageText(): string {
    return fixture.nativeElement.textContent;
  }

  // Bouton d'une carte, retrouvé par son texte
  function button(label: string): HTMLButtonElement {
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    const found = buttons.find((b) => b.textContent?.includes(label));
    if (!found) {
      throw new Error(`Bouton « ${label} » introuvable`);
    }
    return found;
  }

  // Charge la page avec la liste de thèmes
  async function loadTopics(): Promise<void> {
    httpMock.expectOne(`${environment.apiUrl}/topics`).flush(topics);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Topics],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Topics);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('affiche les thèmes avec le bouton correspondant à leur état', async () => {
    // Act
    await loadTopics();

    // Assert
    expect(fixture.nativeElement.querySelectorAll('app-topic-card').length).toBe(2);
    expect(pageText()).toContain('Le framework Angular');
    expect(button('Déjà abonné').disabled).toBe(true);
    expect(button("S'abonner").disabled).toBe(false);
  });

  it("s'abonne à un thème et met à jour la carte sans recharger la liste", async () => {
    // Arrange
    await loadTopics();

    // Act
    button("S'abonner").click();
    const request = httpMock.expectOne(`${environment.apiUrl}/topics/2/subscribe`);
    request.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    // Assert
    expect(request.request.method).toBe('POST');
    expect(pageText()).not.toContain("S'abonner");
    // afterEach → verify() : aucun nouveau GET /topics n'a été envoyé (mise à jour locale)
  });

  it("affiche un message quand l'abonnement échoue, sans changer le bouton", async () => {
    // Arrange
    await loadTopics();

    // Act
    button("S'abonner").click();
    httpMock.expectOne(`${environment.apiUrl}/topics/2/subscribe`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain("L'abonnement au thème « Angular » a échoué");
    expect(button("S'abonner").disabled).toBe(false);
  });

  it('affiche un message quand le chargement des thèmes échoue', async () => {
    // Act
    httpMock.expectOne(`${environment.apiUrl}/topics`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Impossible de charger les thèmes');
  });
});