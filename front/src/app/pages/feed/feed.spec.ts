import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { Feed } from './feed';
import { Post } from '../../core/models/post.model';

describe('Feed', () => {
  let fixture: ComponentFixture<Feed>;
  let httpMock: HttpTestingController;

  const posts: Post[] = [
    { id: 2, title: 'Article récent', content: 'Contenu 2', authorUsername: 'bob', topicId: 1, topicName: 'Java', createdAt: '2026-11-06T10:00:00' },
    { id: 1, title: 'Article ancien', content: 'Contenu 1', authorUsername: 'alice', topicId: 1, topicName: 'Java', createdAt: '2026-11-05T10:00:00' },
  ];

  // Requête du fil envoyée par la page (une seule à la fois)
  function feedRequest(): TestRequest {
    return httpMock.expectOne((req) => req.url.endsWith('/feed'));
  }

  function pageText(): string {
    return fixture.nativeElement.textContent;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Feed],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Feed);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('se crée', () => {
    expect(fixture.componentInstance).toBeTruthy();
    feedRequest().flush([]);
  });

  it('charge le fil du plus récent au plus ancien par défaut', () => {
    // Act
    const request = feedRequest();

    // Assert
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('sort')).toBe('desc');
    request.flush([]);
  });

  it('affiche une carte par article reçu', async () => {
    // Act
    feedRequest().flush(posts);
    await fixture.whenStable();

    // Assert
    const cards = fixture.nativeElement.querySelectorAll('app-post-card');
    expect(cards.length).toBe(2);
    expect(pageText()).toContain('Article récent');
    expect(pageText()).toContain('bob');
    expect(pageText()).toContain('06/11/2026');
  });

  it("affiche un message quand le fil est vide", async () => {
    // Act
    feedRequest().flush([]);
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Aucun article pour le moment');
  });

  it("affiche un message d'erreur quand le chargement échoue", async () => {
    // Act
    feedRequest().error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Impossible de charger les articles');
  });

  it("inverse le tri et recharge le fil au clic sur « Trier par »", async () => {
    // Arrange
    feedRequest().flush(posts);
    await fixture.whenStable();

    // Act
    fixture.nativeElement.querySelector('.feed_sort').click();
    const request = feedRequest();

    // Assert
    expect(request.request.params.get('sort')).toBe('asc');
    request.flush([...posts].reverse());
  });
});