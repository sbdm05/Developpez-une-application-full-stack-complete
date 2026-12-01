import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenuSideNav } from './menu-side-nav';

describe('MenuSideNav', () => {
  let fixture: ComponentFixture<MenuSideNav>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuSideNav],
      providers: [provideRouter([])],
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

  it('prévient le parent quand on clique sur un lien', () => {
    // Arrange
    const navigateSpy = vi.fn();
    fixture.componentInstance.navigate.subscribe(navigateSpy);

    // Act
    fixture.nativeElement.querySelector('.side-menu_link').click();

    // Assert
    expect(navigateSpy).toHaveBeenCalledOnce();
  });
});