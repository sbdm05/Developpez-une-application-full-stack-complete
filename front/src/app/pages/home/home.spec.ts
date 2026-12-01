import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      // routerLink a besoin du routeur : on en fournit un, sans routes
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
  });

  it('se crée', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it("affiche les liens vers la connexion et l'inscription", () => {
    // Arrange
    const element: HTMLElement = fixture.nativeElement;

    // Act
    const hrefs = Array.from(element.querySelectorAll('a')).map((link) => link.getAttribute('href'));

    // Assert
    expect(hrefs).toEqual(['/login', '/register']);
  });
});