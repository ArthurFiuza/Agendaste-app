
import {
  Component,
  computed,
  signal
} from '@angular/core';

import {
  ActivatedRoute,
  Router
} from '@angular/router';

import {
  IonContent,
  IonButton,
  IonIcon,
  IonSpinner
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';

import {
  ClientesService,
  ClienteCadastrado
} from '../../services/clientes.service';

@Component({
  selector: 'app-detalhes-cliente',
  templateUrl: './detalhes-cliente.page.html',
  styleUrls: ['./detalhes-cliente.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner
  ]
})
export class DetalhesClientePage {

  cliente = signal<ClienteCadastrado | null>(null);

  carregando = signal(true);
  erro = signal('');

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
    addIcons({ arrowBackOutline });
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

  voltar(): void {
    this.router.navigateByUrl('/profissional/clientes');
  }
}
