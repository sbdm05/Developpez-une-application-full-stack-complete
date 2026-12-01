import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { appConfig } from './app.config';

describe('appConfig', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
  });

  it("règle la langue de l'application sur le français", () => {
    // Act
    const locale = TestBed.inject(LOCALE_ID);

    // Assert
    expect(locale).toBe('fr');
  });

  it('configure les icônes pour utiliser la police Material Symbols', () => {
    // Act
    const fontSetClass = TestBed.inject(MatIconRegistry).getDefaultFontSetClass();

    // Assert
    expect(fontSetClass).toContain('material-symbols-outlined');
  });
});