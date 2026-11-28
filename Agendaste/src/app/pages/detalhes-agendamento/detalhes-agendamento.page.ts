import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonBackButton,
  IonButton,
  IonToast,
  ToastController
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';
import {
  ClienteAgendamentosService,
  AgendamentoCliente
} from '../../services/cliente-agendamentos.service';

interface DetalhesAgendamento {
  profissional: string;
  especialidade: string;
  status: string;
  statusClass: string;
  dataHora: string;
  local: string;
  observacoes: string;
}

@Component({
  selector: 'app-detalhes-agendamento',
  templateUrl: './detalhes-agendamento.page.html',
  styleUrls: ['./detalhes-agendamento.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonToast,
    CommonModule,
    FormsModule
  ]
})
export class DetalhesAgendamentoPage implements OnInit {

  itemOriginal: AgendamentoCliente | null = null;

  agendamento: DetalhesAgendamento = {
    profissional: 'Dr(a). Profissional',
    especialidade: 'Atendimento Especializado',
    status: 'Pendente',
    statusClass: 'status-pendente',
    dataHora: 'Data a confirmar',
    local: 'Consultório Principal',
    observacoes: 'Trazer documento com foto.'
  };

  iniciaisProfissional: string = 'P';
  cancelando: boolean = false;
  toastAberto: boolean = false;
  mensagemToast: string = '';

  constructor(
    private router: Router,
    private clienteAgendamentosService: ClienteAgendamentosService,
    private toastController: ToastController,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({
      arrowBackOutline
    });
  }

  ngOnInit() {}

  ionViewWillEnter(): void {
    const selecionado = this.clienteAgendamentosService.agendamentoSelecionado();

    if (!selecionado) {
      this.router.navigate(['/agendamentos-cliente']);
      return;
    }

    this.itemOriginal = selecionado;
    this.agendamento = {
      profissional: selecionado.profissional,
      especialidade: selecionado.especialidade,
      status: selecionado.status,
      statusClass: selecionado.statusClass,
      dataHora: selecionado.dataHora,
      local: selecionado.local,
      observacoes: selecionado.observacoes || 'Nenhuma observação informada.'
    };

    const partes = (selecionado.profissional || '').trim().split(/\s+/).filter(Boolean);
    const pInit = partes[0]?.charAt(0) ?? '';
    const uInit = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
    this.iniciaisProfissional = (pInit + uInit).toUpperCase() || 'P';

    this.cdr.markForCheck();
  }

  remarcar(): void {
    this.exibirToast('Para remarcar, entre em contato diretamente com o profissional.');
  }

  async cancelarAgendamento(): Promise<void> {
    if (!this.itemOriginal || this.cancelando) return;

    if (this.agendamento.status === 'Cancelado') {
      this.exibirToast('Este agendamento já está cancelado.');
      return;
    }

    this.cancelando = true;
    this.cdr.markForCheck();

    try {
      await this.clienteAgendamentosService.cancelarAgendamento(this.itemOriginal);

      this.agendamento.status = 'Cancelado';
      this.agendamento.statusClass = 'status-cancelado';

      const toast = await this.toastController.create({
        message: 'Agendamento cancelado com sucesso!',
        duration: 2500,
        position: 'bottom',
        color: 'success'
      });
      await toast.present();

    } catch (e) {
      console.error('Erro ao cancelar agendamento:', e);
      this.exibirToast('Não foi possível cancelar o agendamento.');
    } finally {
      this.cancelando = false;
      this.cdr.markForCheck();
    }
  }

  private exibirToast(texto: string): void {
    this.mensagemToast = texto;
    this.toastAberto = true;
    this.cdr.markForCheck();
  }

}