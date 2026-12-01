import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UserService } from './user.service';
import { Profile } from '../models/profile.model';
import { environment } from '../../../environments/environment';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  const profile: Profile = { id: 1, email: 'alice@mdd.fr', username: 'alice', subscriptions: [] };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it("récupère le profil de l'utilisateur connecté", () => {
    // Arrange
    let result: Profile | undefined;

    // Act
    service.getProfile().subscribe((p) => (result = p));
    const request = httpMock.expectOne(`${environment.apiUrl}/me`);
    request.flush(profile);

    // Assert
    expect(request.request.method).toBe('GET');
    expect(result).toEqual(profile);
  });

  it('met à jour le profil avec un PUT', () => {
    // Arrange
    const update = { username: 'alice2', email: 'alice@mdd.fr' };

    // Act
    service.updateProfile(update).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/me`);
    request.flush({ ...profile, username: 'alice2' });

    // Assert
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(update);
  });
});