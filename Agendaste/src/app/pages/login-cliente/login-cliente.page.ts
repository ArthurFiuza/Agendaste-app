import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonIcon,
  IonLabel,
  IonInput,
  IonButton,
  IonToast
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  calendarNumberOutline,
  mailOutline,
  lockClosedOutline
} from 'ionicons/icons';
import { ClienteAuthService } from '../../services/cliente-auth.service';

@Component({
  selector: 'app-login-cliente',
  templateUrl: './login-cliente.page.html',
  styleUrls: ['./login-cliente.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonIcon,
    IonLabel,
    IonInput,
    IonButton,
    IonToast,
    CommonModule,
    FormsModule
  ]
})
export class LoginClientePage implements OnInit {

  email: string = '';
  cpf: string = '';

  mensagem: string = '';
  toastAberto: boolean = false;
  carregando: boolean = false;

  constructor(
    private router: Router,
    private clienteAuthService: ClienteAuthService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({
      calendarNumberOutline,
      mailOutline,
      lockClosedOutline
    });
  }

  ngOnInit() {}

  formatarCpf(evento: Event): void {
    const eventoInput = evento as CustomEvent<{
      value?: string | null;
    }>;

    const numeros = (eventoInput.detail.value ?? '')
      .replace(/\D/g, '')
      .slice(0, 11);

    let resultado = numeros;

    if (numeros.length > 3) {
      resultado = `${numeros.slice(0, 3)}.${numeros.slice(3)}`;
    }

    if (numeros.length > 6) {
      resultado = `${resultado.slice(0, 7)}.${numeros.slice(6)}`;
    }

    if (numeros.length > 9) {
      resultado = `${resultado.slice(0, 11)}-${numeros.slice(9, 11)}`;
    }

    this.cpf = resultado;
  }

  async entrar(): Promise<void> {
    if (this.carregando) {
      return;
    }

    const emailLimpo = this.email.trim();
    const cpfLimpo = this.cpf.replace(/\D/g, '');

    if (!emailLimpo || !cpfLimpo) {
      this.exibirMensagem('Preencha o e-mail e o CPF.');
      return;
    }

    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailValido.test(emailLimpo)) {
      this.exibirMensagem('Digite um e-mail válido.');
      return;
    }

    if (cpfLimpo.length !== 11) {
      this.exibirMensagem('Digite um CPF válido com 11 dígitos.');
      return;
    }

    this.carregando = true;
    this.cdr.markForCheck();

    try {
      await this.clienteAuthService.entrar(emailLimpo, cpfLimpo);
      await this.router.navigate(['/dashboard-cliente']);
    } catch (erro: any) {
      console.error('Erro no login do cliente:', erro);

      if (erro?.message === 'cliente-nao-cadastrado') {
        this.exibirMensagem('Cliente não cadastrado.');
      } else {
        this.exibirMensagem('Não foi possível realizar o login. Tente novamente.');
      }
    } finally {
      this.carregando = false;
      this.cdr.markForCheck();
    }
  }

  voltar(): void {
    this.router.navigate(['/login']);
  }

  private exibirMensagem(texto: string): void {
    this.mensagem = texto;
    this.toastAberto = true;
    this.cdr.markForCheck();
  }

}