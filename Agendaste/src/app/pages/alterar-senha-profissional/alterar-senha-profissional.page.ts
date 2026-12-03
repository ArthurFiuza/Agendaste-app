import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonInput,
  IonInputPasswordToggle,
  IonButton,
  IonSpinner,
  IonIcon
} from '@ionic/angular';
import { FirebaseError } from 'firebase/app';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword
} from 'firebase/auth';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';

import { auth } from '../../firebase';

@Component({
  selector: 'app-alterar-senha-profissional',
  templateUrl: './alterar-senha-profissional.page.html',
  styleUrls: ['./alterar-senha-profissional.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonContent,
    IonInput,
    IonInputPasswordToggle,
    IonButton,
    IonSpinner,
    IonIcon
  ]
})
export class AlterarSenhaProfissionalPage {

  senhaAtual = '';
  novaSenha = '';
  confirmarSenha = '';

  salvando = signal(false);
  mensagem = signal('');
  erro = signal('');

  constructor(private router: Router) { 
     addIcons({ arrowBackOutline });
  }

  async alterarSenha(): Promise<void> {

    if (this.salvando()) return;

    this.erro.set('');
    this.mensagem.set('');

    // Validar campos obrigatórios
    if (
      !this.senhaAtual ||
      !this.novaSenha ||
      !this.confirmarSenha
    ) {
      this.erro.set('Preencha todos os campos.');
      return;
    }

    // Validar tamanho da nova senha
    if (this.novaSenha.length < 8) {
      this.erro.set(
        'A nova senha deve ter pelo menos 8 caracteres.'
      );
      return;
    }

    // Confirmar nova senha
    if (this.novaSenha !== this.confirmarSenha) {
      this.erro.set('As novas senhas não coincidem.');
      return;
    }

    // Evitar reutilização imediata da senha atual
    if (this.novaSenha === this.senhaAtual) {
      this.erro.set(
        'A nova senha deve ser diferente da atual.'
      );
      return;
    }

    // Verificar usuário autenticado
    const usuario = auth.currentUser;

    if (!usuario || !usuario.email) {
      this.erro.set(
        'Sessão inválida. Faça login novamente.'
      );
      return;
    }

    this.salvando.set(true);

    try {

      // Criar credencial com a senha atual
      const credencial = EmailAuthProvider.credential(
        usuario.email,
        this.senhaAtual
      );

      // Verificar a senha atual no Firebase
      await reauthenticateWithCredential(
        usuario,
        credencial
      );

      // Atualizar senha no Firebase
      await updatePassword(
        usuario,
        this.novaSenha
      );

      // Limpar os campos
      this.senhaAtual = '';
      this.novaSenha = '';
      this.confirmarSenha = '';

      this.mensagem.set(
        'Sua senha foi alterada com sucesso!'
      );

    } catch (erro: unknown) {

      if (erro instanceof FirebaseError) {

        switch (erro.code) {

          case 'auth/wrong-password':
          case 'auth/invalid-credential':
            this.erro.set(
              'A senha atual está incorreta.'
            );
            break;

          case 'auth/weak-password':
          case 'auth/password-does-not-meet-requirements':
            this.erro.set(
              'A nova senha não atende aos requisitos de segurança.'
            );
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

          case 'auth/requires-recent-login':
            this.erro.set(
              'Sua sessão expirou. Faça login novamente.'
            );
            break;

          default:
            this.erro.set(
              'Não foi possível alterar a senha. Tente novamente.'
            );
        }

      } else {
        this.erro.set(
          'Ocorreu um erro inesperado.'
        );
      }

    } finally {
      this.salvando.set(false);
    }
  }

  voltar(): void {
    this.router.navigateByUrl('/profissional/perfil');
  }
}
