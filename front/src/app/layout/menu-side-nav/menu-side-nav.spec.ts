import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MenuSideNav } from './menu-side-nav';

// Composant vide servant de cible aux liens : la navigation aboutit au lieu d'échouer
@Component({ template: '' })
class PageVide {}

describe('MenuSideNav', () => {
  let fixture: ComponentFixture<MenuSideNav>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuSideNav],
      providers: [
        provideRouter([
          { path: 'feed', component: PageVide },
          { path: 'topics', component: PageVide },
          { path: 'profile', component: PageVide },
        ]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MenuSideNav);
    await fixture.whenStable();
  });

  it('affiche les liens vers les articles, les thèmes et le profil', () => {
    // Act
    const hrefs = Array.from(fixture.nativeElement.querySelectorAll('a')).map((a) =>
      (a as HTMLAnchorElement).getAttribute('href'),
    );

    // Assert
    expect(hrefs).toEqual(['/feed', '/topics', '/profile']);
  });

  it('prévient le parent quand on clique sur « Se déconnecter »', () => {
    // Arrange
    const logoutSpy = vi.fn();
    fixture.componentInstance.logout.subscribe(logoutSpy);

    // Act
    fixture.nativeElement.querySelector('.side-menu_logout').click();

    // Assert
    expect(logoutSpy).toHaveBeenCalledOnce();
  });

  it('prévient le parent quand on clique sur un lien, et navigue vers sa page', async () => {
    // Arrange
    const navigateSpy = vi.fn();
    fixture.componentInstance.navigate.subscribe(navigateSpy);

    // Act
    fixture.nativeElement.querySelector('.side-menu_link').click();
    await fixture.whenStable(); // attend la fin de la navigation avant la fin du test

    // Assert
    expect(navigateSpy).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/feed');
  });
});