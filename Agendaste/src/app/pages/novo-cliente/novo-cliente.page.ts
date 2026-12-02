import {
  Component,
  ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  IonContent,
  IonButton,
  IonInput,
  IonTextarea,
  IonIcon,
  IonToast,
  ToastController
} from '@ionic/angular';

import { FirebaseError } from 'firebase/app';

import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';

import {
  ClientesService
} from '../../services/clientes.service';

@Component({
  selector: 'app-novo-cliente',
  templateUrl: './novo-cliente.page.html',
  styleUrls: ['./novo-cliente.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonContent,
    IonButton,
    IonInput,
    IonTextarea,
    IonIcon,
    IonToast
  ]
})
export class NovoClientePage {

  nome = '';
  email = '';
  cpf = '';
  telefone = '';
  dataNascimento = '';
  observacoes = '';

  mensagem = '';
  toastAberto = false;

  // Controlar salvamento
  salvando = false;

  constructor(
    private router: Router,
    private clientesService: ClientesService,
    private toastController: ToastController,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({
      arrowBackOutline
    });
  }

  // =====================================
  // FORMATAR CPF: 000.000.000-00
  // =====================================

  formatarCpf(evento: Event): void {
    const eventoInput = evento as CustomEvent<{
      value?: string | null;
    }>;

    const numeros = (
      eventoInput.detail.value ?? ''
    )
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

  // =====================================
  // VALIDAR CPF
  // =====================================

  private validarCpf(cpf: string): boolean {
    const limpo = cpf.replace(/\D/g, '');

    if (limpo.length !== 11) {
      return false;
    }

    // Bloquear sequências repetidas
    if (/^(\d)\1{10}$/.test(limpo)) {
      return false;
    }

    let soma = 0;
    for (let i = 0; i < 9; i++) {
      soma += parseInt(limpo.charAt(i), 10) * (10 - i);
    }

    let resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) {
      resto = 0;
    }

    if (resto !== parseInt(limpo.charAt(9), 10)) {
      return false;
    }

    soma = 0;
    for (let i = 0; i < 10; i++) {
      soma += parseInt(limpo.charAt(i), 10) * (11 - i);
    }

    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) {
      resto = 0;
    }

    if (resto !== parseInt(limpo.charAt(10), 10)) {
      return false;
    }

    return true;
  }

  // =====================================
  // FORMATAR DATA: DD/MM/AAAA
  // =====================================

  formatarDataNascimento(evento: Event): void {

    const eventoInput = evento as CustomEvent<{
      value?: string | null;
    }>;

    const numeros = (
      eventoInput.detail.value ?? ''
    )
      .replace(/\D/g, '')
      .slice(0, 8);

    let data = numeros.slice(0, 2);

    if (numeros.length > 2) {
      data += '/' + numeros.slice(2, 4);
    }

    if (numeros.length > 4) {
      data += '/' + numeros.slice(4, 8);
    }

    this.dataNascimento = data;
  }

  // =====================================
  // VALIDAR DATA DE NASCIMENTO
  // =====================================

  private dataValida(data: string): boolean {

    const partes =
      /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(data);

    if (!partes) {
      return false;
    }

    const dia = Number(partes[1]);
    const mes = Number(partes[2]);
    const ano = Number(partes[3]);

    const nascimento = new Date(
      ano,
      mes - 1,
      dia
    );

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    return (
      nascimento.getFullYear() === ano &&
      nascimento.getMonth() === mes - 1 &&
      nascimento.getDate() === dia &&
      nascimento <= hoje
    );
  }

  // =====================================
  // SALVAR CLIENTE NO FIRESTORE
  // =====================================

  async salvarCliente(): Promise<void> {

    // Evitar múltiplos cadastros
    if (this.salvando) {
      return;
    }

    // Validar campos obrigatórios
    if (
      !this.nome.trim() ||
      !this.email.trim() ||
      !this.cpf.trim() ||
      !this.telefone.trim()
    ) {

      this.exibirMensagem(
        'Preencha nome, e-mail, CPF e telefone.'
      );

      return;
    }

    // Validar nome
    if (this.nome.trim().length < 3) {

      this.exibirMensagem(
        'Digite um nome válido.'
      );

      return;
    }

    // Validar e-mail
    const emailValido =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailValido.test(this.email.trim())) {

      this.exibirMensagem(
        'Digite um e-mail válido.'
      );

      return;
    }

    // Validar CPF
    if (!this.validarCpf(this.cpf)) {

      this.exibirMensagem(
        'Informe um CPF válido.'
      );

      return;
    }

    // Validar telefone
    const numerosTelefone =
      this.telefone.replace(/\D/g, '');

    if (
      numerosTelefone.length !== 10 &&
      numerosTelefone.length !== 11
    ) {

      this.exibirMensagem(
        'Digite um telefone válido.'
      );

      return;
    }

    // Validar data, quando informada
    if (
      this.dataNascimento &&
      !this.dataValida(this.dataNascimento)
    ) {

      this.exibirMensagem(
        'Informe uma data de nascimento válida.'
      );

      return;
    }

    // Iniciar salvamento
    this.salvando = true;
    this.cdr.markForCheck();

    try {

      // Salvar cliente no Cloud Firestore
      await this.clientesService.adicionar({

        nome: this.nome.trim(),

        email: this.email
          .trim()
          .toLowerCase(),

        cpf: this.cpf.trim(),

        telefone: this.telefone.trim(),

        dataNascimento: this.dataNascimento,

        observacoes: this.observacoes.trim()

      });

      // Confirmar cadastro
      const toast = await this.toastController.create({
        message: 'Cliente cadastrado com sucesso!',
        duration: 2500,
        position: 'bottom',
        color: 'success'
      });

      await toast.present();

      // Voltar à lista após salvar
      await this.router.navigateByUrl(
        '/profissional/clientes'
      );

    } catch (erro) {

      console.error(
        'Erro ao cadastrar cliente:',
        erro
      );

      if (
        erro instanceof FirebaseError &&
        erro.code === 'permission-denied'
      ) {

        this.exibirMensagem(
          'Sem permissão para cadastrar clientes. Verifique as regras do Firestore.'
        );

      } else {

        this.exibirMensagem(
          'Não foi possível salvar o cliente. Tente novamente.'
        );

      }

    } finally {

      this.salvando = false;
      this.cdr.markForCheck();

    }
  }

  // =====================================
  // VOLTAR À LISTA
  // =====================================

  voltar(): void {

    this.router.navigateByUrl(
      '/profissional/clientes'
    );
  }

  // =====================================
  // MENSAGENS DE ERRO
  // =====================================

  private exibirMensagem(texto: string): void {

    this.mensagem = texto;
    this.toastAberto = true;

    this.cdr.markForCheck();
  }
}
