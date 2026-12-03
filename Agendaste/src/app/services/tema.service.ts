import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class TemaService {
  private readonly chavePreferencia = 'agendaste_tema_escuro';
  private readonly document = inject(DOCUMENT);
  readonly temaEscuro = signal(false);

  constructor() {
    const janela = this.document.defaultView;
    const preferenciaSalva = janela?.localStorage.getItem(this.chavePreferencia);
    const temaEscuro = preferenciaSalva === null || preferenciaSalva === undefined
      ? janela?.matchMedia('(prefers-color-scheme: dark)').matches ?? false
      : preferenciaSalva === 'true';

    this.definirTema(temaEscuro, false);
  }

  definirTema(escuro: boolean, salvarPreferencia = true): void {
    this.temaEscuro.set(escuro);
    this.document.body.classList.toggle('dark', escuro);
    this.document.documentElement.classList.toggle('dark', escuro);

    if (salvarPreferencia) {
      this.document.defaultView?.localStorage.setItem(
        this.chavePreferencia,
        String(escuro)
      );
    }
  }

  alternarTema(): void {
    this.definirTema(!this.temaEscuro());
  }
}
