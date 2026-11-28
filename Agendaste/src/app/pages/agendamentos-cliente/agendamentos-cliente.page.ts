import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonFooter,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  homeOutline,
  calendarNumberOutline,
  gitNetworkOutline,
  personOutline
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
  selector: 'app-agendamentos-cliente',
  templateUrl: './agendamentos-cliente.page.html',
  styleUrls: ['./agendamentos-cliente.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonFooter,
    IonTabBar,
    IonTabButton,
    IonIcon,
    IonLabel,
    CommonModule,
    FormsModule
  ]
})
export class AgendamentosClientePage implements OnInit {

  abaSelecionada: 'proximos' | 'historico' = 'proximos';

  cliente: ClienteLogado | null = null;
  agendamentosProximos: AgendamentoCliente[] = [];
  agendamentosHistorico: AgendamentoCliente[] = [];
  carregando: boolean = false;

  constructor(
    private router: Router,
    private clienteAuthService: ClienteAuthService,
    private clienteAgendamentosService: ClienteAgendamentosService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({
      homeOutline,
      calendarNumberOutline,
      gitNetworkOutline,
      personOutline
    });
  }

  ngOnInit() {}

  ionViewWillEnter(): void {
    this.cliente = this.clienteAuthService.obterClienteAtual();

    if (!this.cliente) {
      this.router.navigate(['/login-cliente']);
      return;
    }

    void this.carregarAgendamentos();
  }

  async carregarAgendamentos(): Promise<void> {
    if (!this.cliente) return;

    this.carregando = true;
    this.cdr.markForCheck();

    try {
      const todos = await this.clienteAgendamentosService.carregarAgendamentos(
        this.cliente.cpf,
        this.cliente.email
      );

      const agora = new Date().getTime();

      // Próximos: Ativos e data futura ou hoje
      this.agendamentosProximos = todos.filter(item => {
        const itemDataHora = new Date(`${item.data}T${item.horario}:00`).getTime();
        return itemDataHora >= agora && item.status !== 'Cancelado';
      });

      // Histórico: Concluídos, Cancelados ou que já passaram
      this.agendamentosHistorico = todos.filter(item => {
        const itemDataHora = new Date(`${item.data}T${item.horario}:00`).getTime();
        return itemDataHora < agora || item.status === 'Cancelado';
      });

    } catch (e) {
      console.error('Erro ao buscar agendamentos do cliente:', e);
    } finally {
      this.carregando = false;
      this.cdr.markForCheck();
    }
  }

  navegar(rota: string) {
    this.router.navigate([rota]);
  }

  verDetalhes(item: AgendamentoCliente) {
    this.clienteAgendamentosService.definirAgendamentoSelecionado(item);
    this.router.navigate(['/detalhes-agendamento']);
  }

}