import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PostDetail } from './post-detail';
import { Post } from '../../core/models/post.model';
import { Comment } from '../../core/models/comment.model';
import { environment } from '../../../environments/environment';

describe('PostDetail', () => {
  let fixture: ComponentFixture<PostDetail>;
  let httpMock: HttpTestingController;

  const post: Post = {
    id: 7,
    title: 'Mon article',
    content: 'Le contenu complet',
    authorUsername: 'alice',
    topicId: 1,
    topicName: 'Java',
    createdAt: '2026-11-05T12:30:00',
  };
  const comments: Comment[] = [{ id: 1, content: 'Premier commentaire', authorUsername: 'bob', createdAt: '2026-11-05T13:00:00' }];

  const postUrl = `${environment.apiUrl}/posts/7`;
  const commentsUrl = `${environment.apiUrl}/posts/7/comments`;

  function pageText(): string {
    return fixture.nativeElement.textContent;
  }

  // Donne l'id à la page (comme le ferait le routeur) puis déclenche ngOnInit
  function openPage(id: string): void {
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
  }

  // Ouvre l'article 7 et répond aux deux requêtes
  async function openLoadedPage(): Promise<void> {
    openPage('7');
    httpMock.expectOne(postUrl).flush(post);
    httpMock.expectOne(commentsUrl).flush(comments);
    await fixture.whenStable();
  }

  function writeComment(text: string): void {
    const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector('[formcontrolname="content"]');
    textarea.value = text;
    textarea.dispatchEvent(new Event('input'));
  }

  function sendComment(): void {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PostDetail],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PostDetail);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it("affiche l'article et ses commentaires", async () => {
    // Act
    await openLoadedPage();

    // Assert
    expect(pageText()).toContain('Mon article');
    expect(pageText()).toContain('05/11/2026');
    expect(pageText()).toContain('Java');
    expect(pageText()).toContain('Premier commentaire');
  });

  it("affiche « Article introuvable » quand le back répond 404", async () => {
    // Act
    openPage('7');
    httpMock.expectOne(postUrl).flush({ message: 'Article introuvable' }, { status: 404, statusText: 'Not Found' });
    httpMock.expectOne(commentsUrl).flush([]);
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Article introuvable');
  });

  it("affiche « Article introuvable » sans appeler le back pour un id invalide", async () => {
    // Act
    openPage('abc');
    await fixture.whenStable();

    // Assert
    httpMock.expectNone(postUrl);
    expect(pageText()).toContain('Article introuvable');
  });

  it("affiche un message générique quand le chargement de l'article échoue", async () => {
    // Act
    openPage('7');
    httpMock.expectOne(postUrl).error(new ProgressEvent('error'));
    httpMock.expectOne(commentsUrl).flush([]);
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain("Impossible de charger l'article");
  });

  it("garde l'article affiché quand seuls les commentaires échouent", async () => {
    // Act
    openPage('7');
    httpMock.expectOne(postUrl).flush(post);
    httpMock.expectOne(commentsUrl).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Mon article');
    expect(pageText()).toContain('Impossible de charger les commentaires');
  });

  it('ajoute le commentaire envoyé à la fin de la liste et vide la zone de saisie', async () => {
    // Arrange
    await openLoadedPage();
    writeComment('Super article !');

    // Act
    sendComment();
    const request = httpMock.expectOne(commentsUrl);
    request.flush({ id: 2, content: 'Super article !', authorUsername: 'alice', createdAt: '2026-12-01T10:00:00' });
    await fixture.whenStable();

    // Assert
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ content: 'Super article !' });
    const items = fixture.nativeElement.querySelectorAll('.comment');
    expect(items.length).toBe(2);
    expect(items[1].textContent).toContain('Super article !');
    expect(fixture.nativeElement.querySelector('[formcontrolname="content"]').value).toBe('');
  });

  it("n'envoie pas un commentaire vide", async () => {
    // Arrange
    await openLoadedPage();

    // Act
    sendComment();
    await fixture.whenStable();

    // Assert
    httpMock.expectNone(commentsUrl);
    expect(pageText()).toContain('Le commentaire ne peut pas être vide');
  });

  it('affiche sous la zone de saisie une erreur de validation du back (400)', async () => {
    // Arrange
    await openLoadedPage();
    writeComment('   ');

    // Act
    sendComment();
    httpMock.expectOne(commentsUrl).flush(
      { status: 400, message: 'Données invalides', errors: { content: 'Le commentaire ne peut pas être vide' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Le commentaire ne peut pas être vide');
  });

  it("affiche un message quand le serveur est injoignable à l'envoi", async () => {
    // Arrange
    await openLoadedPage();
    writeComment('Super article !');

    // Act
    sendComment();
    httpMock.expectOne(commentsUrl).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Assert
    expect(pageText()).toContain('Impossible de contacter le serveur');
  });
});