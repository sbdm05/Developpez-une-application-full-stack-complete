import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Feed } from './feed';

describe('Feed', () => {
  let fixture: ComponentFixture<Feed>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Feed],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Feed);
    httpMock = TestBed.inject(HttpTestingController);
  });

  // Après chaque test : aucune requête inattendue ne doit rester en attente
  afterEach(() => httpMock.verify());

  it('se crée', () => {
    expect(fixture.componentInstance).toBeTruthy();
    httpMock.expectOne((req) => req.url.endsWith('/feed')).flush([]);
  });

  it('charge le fil du plus récent au plus ancien par défaut', () => {
    // Arrange : la page a déjà lancé sa requête à sa création

    // Act
    const request = httpMock.expectOne((req) => req.url.endsWith('/feed'));

    // Assert
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('sort')).toBe('desc');
    request.flush([]);
  });
});