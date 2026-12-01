import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { Subject } from 'rxjs';
import { MainLayout } from './main-layout';

describe('MainLayout', () => {
  let fixture: ComponentFixture<MainLayout>;
  let router: Router;
  // Largeur d'écran simulée : on décide nous-mêmes quand l'écran "passe en desktop"
  let breakpoint$: Subject<BreakpointState>;

  function burger(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('.main-header_burger');
  }

  beforeEach(async () => {
    localStorage.clear();
    breakpoint$ = new Subject<BreakpointState>();

    await TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [
        // Route "attrape-tout" : les clics sur les liens peuvent naviguer sans erreur
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BreakpointObserver, useValue: { observe: () => breakpoint$ } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MainLayout);
    router = TestBed.inject(Router);
    await fixture.whenStable();
  });

  afterEach(() => localStorage.clear());

  it('affiche les liens vers les articles, les thèmes et le profil', () => {
    // Act
    const hrefs = Array.from(fixture.nativeElement.querySelectorAll('.main-header_nav a')).map((a) =>
      (a as HTMLAnchorElement).getAttribute('href'),
    );

    // Assert
    expect(hrefs).toEqual(['/feed', '/topics', '/profile']);
  });

  it("déconnecte l'utilisateur et le renvoie à l'accueil", () => {
    // Arrange
    localStorage.setItem('mdd_token', 'token');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    // Act
    fixture.nativeElement.querySelector('.main-header_logout').click();

    // Assert
    expect(localStorage.getItem('mdd_token')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/']);
  });

  it('ouvre le menu mobile au clic sur le burger', async () => {
    // Act
    burger().click();
    await fixture.whenStable();

    // Assert
    expect(burger().getAttribute('aria-expanded')).toBe('true');
  });

  it('ferme le menu mobile après un clic sur un lien du menu', async () => {
    // Arrange
    burger().click();
    await fixture.whenStable();

    // Act
    fixture.nativeElement.querySelector('app-menu-side-nav .side-menu_link').click();
    await fixture.whenStable();

    // Assert
    expect(burger().getAttribute('aria-expanded')).toBe('false');
  });

  it("ferme le menu mobile quand l'écran repasse en largeur desktop", async () => {
    // Arrange
    burger().click();
    await fixture.whenStable();

    // Act
    breakpoint$.next({ matches: true, breakpoints: {} });
    await fixture.whenStable();

    // Assert
    expect(burger().getAttribute('aria-expanded')).toBe('false');
  });
});