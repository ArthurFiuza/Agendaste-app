import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonAvatar,
  IonIcon,
  IonFooter,
  IonTabBar,
  IonTabButton,
  IonLabel
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  homeOutline,
  calendarOutline,
  calendarNumberOutline,
  timeOutline,
  gitNetworkOutline,
  personOutline,
  closeCircleOutline
} from 'ionicons/icons';
import {
  ClienteAuthService,
  ClienteLogado
} from '../../services/cliente-auth.service';
import {
  ClienteAgendamentosService,
  AgendamentoCliente
} from '../../services/cliente-agendamentos.service';

@Component({
  selector: 'app-dashboard-cliente',
  templateUrl: './dashboard-cliente.page.html',
  styleUrls: ['./dashboard-cliente.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonAvatar,
    IonIcon,
    IonFooter,
    IonTabBar,
    IonTabButton,
    IonLabel,
    CommonModule,
    FormsModule
  ]
})
export class DashboardClientePage implements OnInit {

  cliente: ClienteLogado | null = null;
  primeiroNome = signal<string>('Cliente');
  iniciais = signal<string>('C');

  proximoAgendamento = signal<AgendamentoCliente | null>(null);
  qtdProximos = signal<number>(0);
  carregando = signal<boolean>(true);

  constructor(
    private router: Router,
    private clienteAuthService: ClienteAuthService,
    private clienteAgendamentosService: ClienteAgendamentosService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({
      homeOutline,
      calendarOutline,
      calendarNumberOutline,
      timeOutline,
      gitNetworkOutline,
      personOutline,
      closeCircleOutline
    });
  }

  ngOnInit() {}

  ionViewWillEnter(): void {
    this.cliente = this.clienteAuthService.obterClienteAtual();

    if (!this.cliente) {
      this.router.navigate(['/login-cliente']);
      return;
    }

    const partes = (this.cliente.nome || '').trim().split(/\s+/).filter(Boolean);
    this.primeiroNome.set(partes[0] || 'Cliente');

    const pInit = partes[0]?.charAt(0) ?? '';
    const uInit = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
    this.iniciais.set((pInit + uInit).toUpperCase() || 'C');

    void this.carregarCompromissos();
  }

  async carregarCompromissos(): Promise<void> {
    if (!this.cliente) return;

    this.carregando.set(true);
    this.cdr.markForCheck();

    try {
      const agendamentos =
        await this.clienteAgendamentosService.carregarAgendamentos(
          this.cliente.cpf,
          this.cliente.email
        );

      const agora = new Date().getTime();
      const futuros = agendamentos.filter(item => {
        const d = new Date(`${item.data}T${item.horario}:00`).getTime();
        return d >= agora && item.status !== 'Cancelado';
      });

      this.qtdProximos.set(futuros.length);
      this.proximoAgendamento.set(futuros[0] || null);

    } catch (e) {
      console.error('Erro ao carregar agendamentos do cliente:', e);
    } finally {
      this.carregando.set(false);
      this.cdr.markForCheck();
    }
  }

  formatarDataExtenso(dataIso: string): string {
    if (!dataIso) return '';
    try {
      const [ano, mes, dia] = dataIso.split('-').map(Number);
      const data = new Date(ano, mes - 1, dia);
      const diaSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(data);
      const mesNome = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(data);

      const diaSemanaCap = diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1);
      return `${diaSemanaCap}, ${dia} de ${mesNome}`;
    } catch {
      return dataIso;
    }
  }

  selecionarEspecialidade(nome: string) {
    console.log('Especialidade selecionada:', nome);
  }

  navegar(rota: string) {
    this.router.navigate([rota]);
  }

  verDetalhes(agendamento?: AgendamentoCliente | null) {
    const alvo = agendamento || this.proximoAgendamento();
    if (alvo) {
      this.clienteAgendamentosService.definirAgendamentoSelecionado(alvo);
    }
    this.router.navigate(['/detalhes-agendamento']);
  }

}