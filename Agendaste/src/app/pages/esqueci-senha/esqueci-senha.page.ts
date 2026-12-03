import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonInput,
  IonButton,
  IonSpinner
} from '@ionic/angular';

import { Router } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../firebase';

@Component({
  selector: 'app-esqueci-senha',
  templateUrl: './esqueci-senha.page.html',
  styleUrls: ['./esqueci-senha.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonContent,
    IonInput,
    IonButton,
    IonSpinner
  ]
})
export class EsqueciSenhaPage {

  email = '';

  enviando = signal(false);
  mensagem = signal('');
  erro = signal('');

  constructor(private router: Router) { }

  async enviarLink(): Promise<void> {
    if (this.enviando()) return;

    const emailInformado = this.email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInformado)) {
      this.erro.set('Informe um e-mail válido.');
      return;
    }

    this.enviando.set(true);
    this.erro.set('');
    this.mensagem.set('');

    try {
      auth.languageCode = 'pt-BR';

      await sendPasswordResetEmail(
        auth,
        emailInformado
      );

      this.mensagem.set(
        'Se existir uma conta vinculada a este e-mail, ' +
        'você receberá um link para redefinir sua senha.'
      );

    } catch (erro: unknown) {

      if (erro instanceof FirebaseError) {
        switch (erro.code) {

          case 'auth/user-not-found':
            this.mensagem.set(
              'Se existir uma conta vinculada a este e-mail, ' +
              'você receberá um link para redefinir sua senha.'
            );
            break;

          case 'auth/invalid-email':
            this.erro.set('O e-mail informado é inválido.');
            break;

          case 'auth/too-many-requests':
            this.erro.set(
              'Muitas tentativas. Tente novamente mais tarde.'
            );
            break;

          case 'auth/network-request-failed':
            this.erro.set(
              'Verifique sua conexão com a internet.'
            );
            break;

          default:
            this.erro.set(
              'Não foi possível enviar o link. Tente novamente.'
            );
        }
      } else {
        this.erro.set(
          'Ocorreu um erro inesperado. Tente novamente.'
        );
      }

    } finally {
      this.enviando.set(false);
    }
  }

  voltarLogin(): void {
    this.router.navigateByUrl('/login');
  }
}
