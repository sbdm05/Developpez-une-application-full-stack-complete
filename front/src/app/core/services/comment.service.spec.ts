import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CommentService } from './comment.service';
import { Comment } from '../models/comment.model';
import { environment } from '../../../environments/environment';

describe('CommentService', () => {
  let service: CommentService;
  let httpMock: HttpTestingController;

  const comment: Comment = { id: 1, content: 'Bravo', authorUsername: 'alice', createdAt: '2026-11-05T12:30:00' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CommentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it("récupère les commentaires d'un article", () => {
    // Arrange
    let result: Comment[] = [];

    // Act
    service.getByPost(7).subscribe((c) => (result = c));
    const request = httpMock.expectOne(`${environment.apiUrl}/posts/7/comments`);
    request.flush([comment]);

    // Assert
    expect(request.request.method).toBe('GET');
    expect(result).toEqual([comment]);
  });

  it('envoie un commentaire et renvoie le commentaire créé', () => {
    // Arrange
    let result: Comment | undefined;

    // Act
    service.create(7, { content: 'Bravo' }).subscribe((c) => (result = c));
    const request = httpMock.expectOne(`${environment.apiUrl}/posts/7/comments`);
    request.flush(comment);

    // Assert
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ content: 'Bravo' });
    expect(result).toEqual(comment);
  });
});