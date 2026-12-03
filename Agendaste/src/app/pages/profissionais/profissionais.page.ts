import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { 
  IonContent, 
  IonHeader, 
  IonTitle, 
  IonToolbar,
  IonSearchbar,
  IonCard,
  IonCardContent,
  IonItem,
  IonAvatar,
  IonLabel,
  IonFooter,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonSpinner
} from '@ionic/angular';
import { 
  getFirestore, 
  doc, 
  getDoc
} from 'firebase/firestore';
import { addIcons } from 'ionicons';
import { 
  homeOutline, 
  calendarOutline, 
  gitNetworkOutline, 
  personOutline,
  timeOutline 
} from 'ionicons/icons';
import {
  ClienteAuthService,
  ClienteLogado
} from '../../services/cliente-auth.service';
import {
  ClienteAgendamentosService,
  AgendamentoCliente
} from '../../services/cliente-agendamentos.service';

export interface ProfissionalVinculado {
  uid: string;
  nome: string;
  iniciais: string;
  telefone: string;
  especialidade: string;
  ultimoAgendamento?: string;
  proximoAgendamento?: string;
}

@Component({
  selector: 'app-profissionais',
  templateUrl: './profissionais.page.html',
  styleUrls: ['./profissionais.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonSearchbar,
    IonCard,
    IonCardContent,
    IonItem,
    IonAvatar,
    IonLabel,
    IonFooter,
    IonTabBar,
    IonTabButton,
    IonIcon,
    IonSpinner
  ]
})
export class ProfissionalPage implements OnInit {
  private firestore = getFirestore();

  cliente: ClienteLogado | null = null;
  termoBusca: string = '';
  carregando: boolean = false;

  profissionais: ProfissionalVinculado[] = [];
  profissionaisFiltrados: ProfissionalVinculado[] = [];

  constructor(
    private router: Router,
    private clienteAuthService: ClienteAuthService,
    private clienteAgendamentosService: ClienteAgendamentosService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({ 
      homeOutline, 
      calendarOutline, 
      gitNetworkOutline, 
      personOutline,
      timeOutline 
    });
  }

  ngOnInit() {}

  ionViewWillEnter(): void {
    this.cliente = this.clienteAuthService.obterClienteAtual();

    if (!this.cliente) {
      this.router.navigate(['/login-cliente']);
      return;
    }

    void this.carregarProfissionaisDoCliente();
  }

  async carregarProfissionaisDoCliente(): Promise<void> {
    if (!this.cliente) return;

    this.carregando = true;
    this.cdr.markForCheck();

    try {
      // 1. Busca o documento do cliente no Firestore pelo CPF retornado pelo ClienteAuthService
      const cpfLimpo = this.cliente.cpf.replace(/\D/g, '');
      let clienteSnap = await getDoc(doc(this.firestore, `clientes/${this.cliente.cpf}`));

      if (!clienteSnap.exists() && cpfLimpo !== this.cliente.cpf) {
        clienteSnap = await getDoc(doc(this.firestore, `clientes/${cpfLimpo}`));
      }

      if (!clienteSnap.exists()) {
        this.profissionais = [];
        this.profissionaisFiltrados = [];
        return;
      }

      const dadosCliente = clienteSnap.data();
      const profissionaisIds: string[] = dadosCliente['profissionaisIds'] || [];

      if (profissionaisIds.length === 0) {
        this.profissionais = [];
        this.profissionaisFiltrados = [];
        return;
      }

      // 2. Reutiliza o ClienteAgendamentosService que você já tem no projeto
      let todosAgendamentos: AgendamentoCliente[] = [];
      try {
        todosAgendamentos = await this.clienteAgendamentosService.carregarAgendamentos(
          this.cliente.cpf,
          this.cliente.email
        );
      } catch (e) {
        console.warn('Não foi possível cruzar os agendamentos:', e);
      }

      const agora = new Date().getTime();

      // 3. Busca cada profissional individualmente pelo UID
      const promessas = profissionaisIds.map(async (uid) => {
        const profSnap = await getDoc(doc(this.firestore, `profissionais/${uid}`));

        if (!profSnap.exists()) return null;

        const profData = profSnap.data();
        const nomeProf = profData['nome'] || 'Profissional';

        // Filtra agendamentos deste profissional (excluindo cancelados) e ordena por data/hora
        const agProf = todosAgendamentos
          .filter(a => a.profissionalId === uid && a.status !== 'Cancelado')
          .sort((a, b) => {
            const tA = new Date(`${a.data}T${a.horario}:00`).getTime();
            const tB = new Date(`${b.data}T${b.horario}:00`).getTime();
            return tA - tB;
          });

        const passados = agProf.filter(a => new Date(`${a.data}T${a.horario}:00`).getTime() < agora);
        const futuros = agProf.filter(a => new Date(`${a.data}T${a.horario}:00`).getTime() >= agora);

        const ultimo = passados.length > 0
          ? `${this.formatarDataBR(passados[passados.length - 1].data)} às ${passados[passados.length - 1].horario}`
          : undefined;

        const proximo = futuros.length > 0
          ? `${this.formatarDataBR(futuros[0].data)} às ${futuros[0].horario}`
          : undefined;

        return {
          uid,
          nome: nomeProf,
          iniciais: this.gerarIniciais(nomeProf),
          telefone: profData['celular'] || '',
          especialidade: profData['especialidade'] || '',
          ultimoAgendamento: ultimo,
          proximoAgendamento: proximo
        } as ProfissionalVinculado;
      });

      const resultados = await Promise.all(promessas);
      this.profissionais = resultados.filter((p): p is ProfissionalVinculado => p !== null);
      this.profissionaisFiltrados = [...this.profissionais];

    } catch (erro) {
      console.error('Erro ao carregar profissionais do cliente:', erro);
    } finally {
      this.carregando = false;
      this.cdr.markForCheck();
    }
  }

  filtrarProfissionais(): void {
    const termo = this.termoBusca.toLowerCase().trim();
    
    if (!termo) {
      this.profissionaisFiltrados = [...this.profissionais];
      return;
    }

    this.profissionaisFiltrados = this.profissionais.filter(p =>
      p.nome.toLowerCase().includes(termo) || 
      p.telefone.includes(termo) ||
      p.especialidade.toLowerCase().includes(termo)
    );
  }

  navegar(rota: string): void {
    this.router.navigate([rota]);
  }

  private gerarIniciais(nome: string): string {
    const partes = nome.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'PR';
    if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
    
    const primeira = partes[0][0];
    const ultima = partes[partes.length - 1][0];
    return `${primeira}${ultima}`.toUpperCase();
  }

  private formatarDataBR(dataISO: string): string {
    if (!dataISO || !dataISO.includes('-')) return dataISO;
    const [ano, mes, dia] = dataISO.split('-');
    return `${dia}/${mes}/${ano}`;
  }
}