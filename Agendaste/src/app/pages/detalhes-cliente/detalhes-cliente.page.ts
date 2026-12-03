
import {
  Component,
  computed,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  ActivatedRoute,
  Router
} from '@angular/router';

import {
  IonContent,
  IonButton,
  IonIcon,
  IonSpinner,
  IonLabel,
  IonInput,
  IonTextarea,
  IonToast
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import { arrowBackOutline, createOutline } from 'ionicons/icons';

import {
  ClientesService,
  ClienteCadastrado
} from '../../services/clientes.service';
import { FirebaseError } from 'firebase/app';

@Component({
  selector: 'app-detalhes-cliente',
  templateUrl: './detalhes-cliente.page.html',
  styleUrls: ['./detalhes-cliente.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    IonLabel,
    IonInput,
    IonTextarea,
    IonToast
  ]
})
export class DetalhesClientePage {

  cliente = signal<ClienteCadastrado | null>(null);

  carregando = signal(true);
  erro = signal('');
  editando = signal(false);
  salvando = signal(false);
  mensagemToast = signal('');
  toastAberto = signal(false);

  formulario = {
    nome: '',
    email: '',
    telefone: '',
    dataNascimento: '',
    observacoes: ''
  };

  iniciais = computed(() => {
    const nome = this.cliente()?.nome?.trim() || '';

    if (!nome) {
      return '?';
    }

    const partes = nome.split(/\s+/);

    const primeira = partes[0].charAt(0);

    const ultima = partes.length > 1
      ? partes[partes.length - 1].charAt(0)
      : '';

    return (primeira + ultima).toUpperCase();
  });

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private clientesService: ClientesService
  ) {
    addIcons({ arrowBackOutline, createOutline });
  }

  ionViewWillEnter(): void {
    void this.carregarCliente();
  }

  async carregarCliente(): Promise<void> {

    this.carregando.set(true);
    this.erro.set('');
    this.cliente.set(null);

    const clienteId =
      this.route.snapshot.paramMap.get('id');

    if (!clienteId) {
      this.erro.set('Cliente não identificado.');
      this.carregando.set(false);
      return;
    }

    try {

      const dados =
        await this.clientesService.obterPorId(clienteId);

      this.cliente.set(dados);

    } catch (erro) {

      console.error(
        'Erro ao carregar detalhes do cliente:',
        erro
      );

      this.erro.set(
        'Não foi possível carregar os dados do cliente.'
      );

    } finally {
      this.carregando.set(false);
    }
  }

  formatarCpf(cpf: string): string {

    if (!cpf) {
      return 'Não informado';
    }

    const numeros = cpf.replace(/\D/g, '');

    if (numeros.length !== 11) {
      return cpf;
    }

    return numeros.replace(
      /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
      '$1.$2.$3-$4'
    );
  }

  abrirEdicao(): void {
    const dados = this.cliente();

    if (!dados) {
      return;
    }

    this.formulario = {
      nome: dados.nome,
      email: dados.email,
      telefone: dados.telefone,
      dataNascimento: dados.dataNascimento,
      observacoes: dados.observacoes
    };

    this.editando.set(true);
  }

  cancelarEdicao(): void {
    this.editando.set(false);
  }

  async salvarEdicao(): Promise<void> {
    const dados = this.cliente();

    if (!dados || this.salvando()) {
      return;
    }

    const nome = this.formulario.nome.trim();
    const email = this.formulario.email.trim();
    const telefone = this.formulario.telefone.trim();

    if (!nome) {
      this.exibirMensagem('Informe o nome do cliente.');
      return;
    }

    if (!email) {
      this.exibirMensagem('Informe o e-mail do cliente.');
      return;
    }

    if (telefone) {
      const numerosTelefone = telefone.replace(/\D/g, '');
      if (numerosTelefone.length !== 10 && numerosTelefone.length !== 11) {
        this.exibirMensagem('Informe um telefone válido com DDD.');
        return;
      }
    }

    this.salvando.set(true);

    try {
      await this.clientesService.atualizar(dados.id, {
        nome,
        email,
        telefone,
        dataNascimento: this.formulario.dataNascimento,
        observacoes: this.formulario.observacoes
      });

      this.cliente.set({
        ...dados,
        nome,
        email: email.toLowerCase(),
        telefone,
        dataNascimento: this.formulario.dataNascimento,
        observacoes: this.formulario.observacoes.trim()
      });

      this.editando.set(false);
      this.exibirMensagem('Dados do cliente atualizados!');
    } catch (erro) {
      console.error('Erro ao atualizar cliente:', erro);
      const mensagem = erro instanceof FirebaseError
        ? `Não foi possível atualizar: ${erro.code}`
        : 'Não foi possível atualizar os dados do cliente.';
      this.exibirMensagem(mensagem);
    } finally {
      this.salvando.set(false);
    }
  }

  private exibirMensagem(mensagem: string): void {
    this.mensagemToast.set(mensagem);
    this.toastAberto.set(true);
  }

  voltar(): void {
    this.router.navigateByUrl('/profissional/clientes');
  }
}
