import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PostCreate } from './post-create';
import { Topic } from '../../core/models/topic.model';
import { environment } from '../../../environments/environment';

describe('PostCreate', () => {
  let fixture: ComponentFixture<PostCreate>;
  let httpMock: HttpTestingController;
  let router: Router;

  const topics: Topic[] = [
    { id: 1, name: 'Java', description: 'Le langage Java', subscribed: true },
    { id: 2, name: 'Angular', description: 'Le framework Angular', subscribed: false },
  ];

  function fill(controlName: string, value: string): void {
    const field: HTMLInputElement = fixture.nativeElement.querySelector(`[formcontrolname="${controlName}"]`);
    field.value = value;
    field.dispatchEvent(new Event('input'));
  }

  function submit(): void {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
  }

  function pageText(): string {
    return fixture.nativeElement.textContent;
  }

  // Ouvre la liste déroulante puis clique sur l'option (les options s'affichent hors de la page, dans le document)
  async function selectTopic(name: string): Promise<void> {
    fixture.nativeElement.querySelector('.mat-mdc-select-trigger').click();
    await fixture.whenStable();
    const options: HTMLElement[] = Array.from(document.querySelectorAll('mat-option'));
    options.find((option) => option.textContent?.includes(name))?.click();
    await fixture.whenStable();
  }

  async function fillValidForm(): Promise<void> {
    await selectTopic('Angular');
    fill('title', 'Mon article');
    fill('content', 'Le contenu de mon article');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PostCreate],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PostCreate);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);

    // La page charge les thèmes à sa création
    httpMock.expectOne(`${environment.apiUrl}/topics`).flush(topics);
    await fixture.whenStable();
  });

  afterEach(() => httpMock.verify());

  it("propose tous les thèmes dans la liste déroulante", async () => {
    // Act
    fixture.nativeElement.querySelector('.mat-mdc-select-trigger').click();
    await fixture.whenStable();

    // Assert
    const options = Array.from(document.querySelectorAll('mat-option')).map((o) => o.textContent?.trim());
    expect(options).toEqual(['Java', 'Angular']);
  });

  it("n'envoie rien et affiche les erreurs si le formulaire est vide", async () => {
    // Act
    submit();
    await fixture.whenStable();

    // Assert
    httpMock.expectNone(`${environment.apiUrl}/posts`);
    expect(pageText()).toContain('Le thème est obligatoire');
    expect(pageText()).toContain('Le titre est obligatoire');
    expect(pageText()).toContain('Le contenu est obligatoire');
  });

  it("crée l'article puis redirige vers sa page de détail", async () => {
    // Arrange
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await fillValidForm();

    // Act
    submit();
    const request = httpMock.expectOne(`${environment.apiUrl}/posts`);
    request.flush({
      id: 42,
      title: 'Mon article',
      content: 'Le contenu de mon article',
      authorUsername: 'alice',
      topicId: 2,
      topicName: 'Angular',
      createdAt: '2026-12-01T10:00:00',
    });

    // Assert
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ topicId: 2, title: 'Mon article', content: 'Le contenu de mon article' });
    expect(navigateSpy).toHaveBeenCalledWith(['/posts', 42]);
  });

  it('affiche sous le champ une erreur de validation renvoyée par le back (400)', async () => {
    // Arrange
    await fillValidForm();

    // Act
    submit();
    httpMock.expectOne(`${environment.apiUrl}/posts`).flush(
      { status: 400, message: 'Données invalides', errors: { title: 'Le titre est obligatoire' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Le titre est obligatoire');
  });

  it('affiche un message quand le serveur est injoignable', async () => {
    // Arrange
    await fillValidForm();

    // Act
    submit();
    httpMock.expectOne(`${environment.apiUrl}/posts`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Impossible de contacter le serveur');
  });
});

describe('PostCreate – chargement des thèmes en échec', () => {
  it('affiche un message quand les thèmes ne peuvent pas être chargés', async () => {
    // Arrange
    await TestBed.configureTestingModule({
      imports: [PostCreate],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(PostCreate);
    const httpMock = TestBed.inject(HttpTestingController);

    // Act
    httpMock.expectOne(`${environment.apiUrl}/topics`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(fixture.nativeElement.textContent).toContain('Impossible de charger les thèmes');
    httpMock.verify();
  });
});