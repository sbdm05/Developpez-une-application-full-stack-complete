import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PostService } from './post.service';
import { Post } from '../models/post.model';
import { environment } from '../../../environments/environment';

describe('PostService', () => {
  let service: PostService;
  let httpMock: HttpTestingController;

  const post: Post = {
    id: 1,
    title: 'Titre',
    content: 'Contenu',
    authorUsername: 'alice',
    topicId: 1,
    topicName: 'Java',
    createdAt: '2026-11-05T12:30:00',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PostService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('récupère le fil avec le tri demandé', () => {
    // Arrange
    let result: Post[] = [];

    // Act
    service.getFeed('asc').subscribe((posts) => (result = posts));
    const request = httpMock.expectOne((req) => req.url === `${environment.apiUrl}/feed`);
    request.flush([post]);

    // Assert
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('sort')).toBe('asc');
    expect(result).toEqual([post]);
  });

  it('récupère un article par son id', () => {
    // Arrange
    let result: Post | undefined;

    // Act
    service.getById(1).subscribe((p) => (result = p));
    const request = httpMock.expectOne(`${environment.apiUrl}/posts/1`);
    request.flush(post);

    // Assert
    expect(request.request.method).toBe('GET');
    expect(result).toEqual(post);
  });

  it("envoie le nouvel article et renvoie l'article créé", () => {
    // Arrange
    const newPost = { topicId: 1, title: 'Titre', content: 'Contenu' };
    let result: Post | undefined;

    // Act
    service.create(newPost).subscribe((p) => (result = p));
    const request = httpMock.expectOne(`${environment.apiUrl}/posts`);
    request.flush(post);

    // Assert
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(newPost);
    expect(result?.id).toBe(1);
  });
});