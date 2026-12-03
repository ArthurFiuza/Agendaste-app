import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { Injector, runInInjectionContext } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TemaService } from './tema.service';

describe('TemaService', () => {
  const criarServico = (): TemaService => {
    const injector = Injector.create({
      providers: [
        TemaService,
        { provide: DOCUMENT, useValue: document }
      ]
    });

    return runInInjectionContext(
      injector,
      () => injector.get(TemaService)
    );
  };

  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn()
    });
  });

  afterEach(() => {
    localStorage.removeItem('agendaste_tema_escuro');
    document.body.classList.remove('dark');
    document.documentElement.classList.remove('dark');
    vi.restoreAllMocks();
  });

  it('uses the system preference when no user preference is saved', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true
    } as MediaQueryList);

    const service = criarServico();

    expect(service.temaEscuro()).toBe(true);
    expect(document.body.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('uses and persists the saved preference', () => {
    localStorage.setItem('agendaste_tema_escuro', 'false');
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true
    } as MediaQueryList);

    const service = criarServico();

    expect(service.temaEscuro()).toBe(false);

    service.alternarTema();

    expect(service.temaEscuro()).toBe(true);
    expect(localStorage.getItem('agendaste_tema_escuro')).toBe('true');
    expect(document.body.classList.contains('dark')).toBe(true);
  });
});
