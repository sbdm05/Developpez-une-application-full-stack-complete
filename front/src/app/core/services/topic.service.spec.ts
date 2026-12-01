import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TopicService } from './topic.service';
import { Topic } from '../models/topic.model';
import { environment } from '../../../environments/environment';

describe('TopicService', () => {
  let service: TopicService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TopicService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('récupère tous les thèmes avec leur état d\'abonnement', () => {
    // Arrange
    const topics: Topic[] = [{ id: 1, name: 'Java', description: 'Le langage Java', subscribed: true }];
    let result: Topic[] = [];

    // Act
    service.getAll().subscribe((t) => (result = t));
    const request = httpMock.expectOne(`${environment.apiUrl}/topics`);
    request.flush(topics);

    // Assert
    expect(request.request.method).toBe('GET');
    expect(result).toEqual(topics);
  });

  it("s'abonne à un thème avec un POST sans corps", () => {
    // Act
    service.subscribeToTopic(3).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/topics/3/subscribe`);
    request.flush(null, { status: 204, statusText: 'No Content' });

    // Assert
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
  });

  it("se désabonne d'un thème avec un DELETE", () => {
    // Act
    service.unsubscribeFromTopic(3).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/topics/3/subscribe`);
    request.flush(null, { status: 204, statusText: 'No Content' });

    // Assert
    expect(request.request.method).toBe('DELETE');
  });
});