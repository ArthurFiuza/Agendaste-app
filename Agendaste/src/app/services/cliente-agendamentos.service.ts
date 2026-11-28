import { Injectable, signal } from '@angular/core';
import {
  collection,
  collectionGroup,
  doc,
  getDocs,
  query,
  updateDoc,
  where
} from 'firebase/firestore';
import { db } from '../firebase';

export interface AgendamentoCliente {
  id: string;
  profissionalId: string;
  profissional: string;
  especialidade: string;
  servico: string;
  data: string;
  horario: string;
  dataHora: string;
  status: string;
  statusClass: 'status-confirmado' | 'status-pendente' | 'status-cancelado';
  local: string;
  observacoes: string;
  clienteNome: string;
  clienteEmail: string;
  clienteCpf: string;
}

@Injectable({
  providedIn: 'root'
})
export class ClienteAgendamentosService {

  private readonly CHAVE_AGENDAMENTO_SEL = 'agendaste_agendamento_selecionado';

  // Agendamento selecionado para exibição na tela de detalhes
  agendamentoSelecionado = signal<AgendamentoCliente | null>(
    this.carregarSelecionadoStorage()
  );

  private carregarSelecionadoStorage(): AgendamentoCliente | null {
    try {
      const salvo = sessionStorage.getItem(this.CHAVE_AGENDAMENTO_SEL);
      if (salvo) {
        return JSON.parse(salvo);
      }
    } catch {
      sessionStorage.removeItem(this.CHAVE_AGENDAMENTO_SEL);
    }
    return null;
  }

  definirAgendamentoSelecionado(agendamento: AgendamentoCliente | null): void {
    this.agendamentoSelecionado.set(agendamento);
    if (agendamento) {
      sessionStorage.setItem(
        this.CHAVE_AGENDAMENTO_SEL,
        JSON.stringify(agendamento)
      );
    } else {
      sessionStorage.removeItem(this.CHAVE_AGENDAMENTO_SEL);
    }
  }

  // ==========================================
  // CARREGAR AGENDAMENTOS DO CLIENTE
  // Suporta múltiplos agendamentos com profissionais diferentes.
  // A busca é feita pelo CPF e/ou email do cliente.
  // O cliente pode ter agendamentos com vários profissionais e ver todos.
  // ==========================================
  async carregarAgendamentos(
    cpf: string,
    email?: string
  ): Promise<AgendamentoCliente[]> {
    const cpfLimpo = (cpf || '').replace(/\D/g, '');
    const emailLimpo = (email || '').trim().toLowerCase();

    // Mapa para evitar duplicatas (mesma coleção e collectionGroup podem retornar o mesmo doc)
    const mapaAgendamentos = new Map<string, AgendamentoCliente>();

    // ==========================================
    // ESTRATÉGIA 1: Coleção global 'agendamentos' por CPF
    // Esta é a fonte principal — todos os agendamentos são
    // espelhados aqui quando criados pelo profissional
    // ==========================================
    if (cpfLimpo) {
      try {
        const qCpf = query(
          collection(db, 'agendamentos'),
          where('clienteCpf', '==', cpfLimpo)
        );
        const snapshot = await getDocs(qCpf);
        snapshot.docs.forEach((docSnap: any) => {
          const item = this.converterParaAgendamento(docSnap.id, docSnap.data());
          mapaAgendamentos.set(item.id, item);
        });
      } catch (e) {
        console.warn('[ClienteAgendamentos] Query por CPF na raiz falhou:', e);
      }
    }

    // ==========================================
    // ESTRATÉGIA 2: Coleção global por email
    // Para agendamentos onde o CPF pode não estar preenchido
    // ==========================================
    if (emailLimpo) {
      try {
        const qEmail = query(
          collection(db, 'agendamentos'),
          where('clienteEmail', '==', emailLimpo)
        );
        const snapshot = await getDocs(qEmail);
        snapshot.docs.forEach((docSnap: any) => {
          const item = this.converterParaAgendamento(docSnap.id, docSnap.data());
          if (!mapaAgendamentos.has(item.id)) {
            mapaAgendamentos.set(item.id, item);
          }
        });
      } catch (e) {
        console.warn('[ClienteAgendamentos] Query por email na raiz falhou:', e);
      }
    }

    // ==========================================
    // ESTRATÉGIA 3: CollectionGroup nas subcoleções dos profissionais
    // Fallback para garantir que nenhum agendamento seja perdido.
    // profissionais/{uid}/agendamentos — busca em todos os profissionais
    // ==========================================
    try {
      if (cpfLimpo) {
        const qSubCpf = query(
          collectionGroup(db, 'agendamentos'),
          where('clienteCpf', '==', cpfLimpo)
        );
        const snapshot = await getDocs(qSubCpf);
        snapshot.docs.forEach((docSnap: any) => {
          const item = this.converterParaAgendamento(docSnap.id, docSnap.data());
          if (!mapaAgendamentos.has(item.id)) {
            mapaAgendamentos.set(item.id, item);
          }
        });
      }
    } catch (e) {
      console.warn('[ClienteAgendamentos] CollectionGroup por CPF falhou:', e);
    }

    try {
      if (emailLimpo) {
        const qSubEmail = query(
          collectionGroup(db, 'agendamentos'),
          where('clienteEmail', '==', emailLimpo)
        );
        const snapshot = await getDocs(qSubEmail);
        snapshot.docs.forEach((docSnap: any) => {
          const item = this.converterParaAgendamento(docSnap.id, docSnap.data());
          if (!mapaAgendamentos.has(item.id)) {
            mapaAgendamentos.set(item.id, item);
          }
        });
      }
    } catch (e) {
      console.warn('[ClienteAgendamentos] CollectionGroup por email falhou:', e);
    }

    const lista = Array.from(mapaAgendamentos.values());

    // Ordenar cronologicamente (mais próximos primeiro)
    lista.sort((a, b) => {
      const dataA = `${a.data}T${a.horario}`;
      const dataB = `${b.data}T${b.horario}`;
      return dataA.localeCompare(dataB);
    });

    return lista;
  }

  // ==========================================
  // OBTER PRÓXIMO AGENDAMENTO ATIVO
  // ==========================================
  async obterProximoAgendamento(
    cpf: string,
    email?: string
  ): Promise<AgendamentoCliente | null> {
    const todos = await this.carregarAgendamentos(cpf, email);
    const agora = new Date().getTime();

    const futuros = todos.filter(item => {
      const dataItem = new Date(`${item.data}T${item.horario}:00`).getTime();
      return dataItem >= agora && item.status !== 'Cancelado';
    });

    return futuros[0] || null;
  }

  // ==========================================
  // CANCELAR AGENDAMENTO PELO CLIENTE
  // Atualiza tanto a coleção raiz quanto a subcoleção do profissional
  // ==========================================
  async cancelarAgendamento(agendamento: AgendamentoCliente): Promise<void> {

    // 1. Atualizar na coleção raiz 'agendamentos'
    try {
      const refGlobal = doc(db, 'agendamentos', agendamento.id);
      await updateDoc(refGlobal, {
        status: 'Cancelado'
      });
    } catch (e) {
      console.warn('[ClienteAgendamentos] Erro ao atualizar agendamento global:', e);
    }

    // 2. Atualizar na subcoleção do profissional, caso disponível
    if (agendamento.profissionalId && agendamento.data && agendamento.horario) {
      try {
        // O ID na subcoleção é formatado como {data}_{horario}
        const idProf = `${agendamento.data}_${agendamento.horario}`;
        const refProf = doc(
          db,
          'profissionais',
          agendamento.profissionalId,
          'agendamentos',
          idProf
        );
        await updateDoc(refProf, {
          status: 'Cancelado'
        });
      } catch (e) {
        console.warn('[ClienteAgendamentos] Erro ao atualizar agendamento do profissional:', e);
      }
    }

    // Atualizar no estado local se for o agendamento selecionado
    if (this.agendamentoSelecionado()?.id === agendamento.id) {
      this.definirAgendamentoSelecionado({
        ...agendamento,
        status: 'Cancelado',
        statusClass: 'status-cancelado'
      });
    }
  }

  // ==========================================
  // AUXILIARES DE CONVERSÃO E FORMATAÇÃO
  // ==========================================
  private converterParaAgendamento(
    id: string,
    dados: Record<string, any>
  ): AgendamentoCliente {
    const dataIso = dados['data'] || '';
    const horario = dados['horario'] || '';
    const status = (dados['status'] as string) || 'Pendente';

    let statusClass: AgendamentoCliente['statusClass'] = 'status-pendente';
    if (status === 'Confirmado') {
      statusClass = 'status-confirmado';
    } else if (status === 'Cancelado') {
      statusClass = 'status-cancelado';
    }

    return {
      id,
      profissionalId: dados['profissionalId'] || '',
      profissional: dados['profissionalNome'] || 'Profissional',
      especialidade: dados['especialidade'] || 'Atendimento Especializado',
      servico: dados['tipoServico'] || 'Consulta',
      data: dataIso,
      horario,
      dataHora: this.formatarDataHora(dataIso, horario),
      status,
      statusClass,
      local: dados['local'] || 'Consultório Principal',
      observacoes: dados['observacoes'] || '',
      clienteNome: dados['clienteNome'] || '',
      clienteEmail: dados['clienteEmail'] || '',
      clienteCpf: dados['clienteCpf'] || ''
    };
  }

  private formatarDataHora(dataIso: string, horario: string): string {
    if (!dataIso) return horario || 'Data a confirmar';

    try {
      const [ano, mes, dia] = dataIso.split('-').map(Number);
      const dataObj = new Date(ano, mes - 1, dia);

      const diaFormatado = String(dia).padStart(2, '0');
      const mesNome = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(dataObj);
      const mesCapitalizado = mesNome.charAt(0).toUpperCase() + mesNome.slice(1);

      return `${diaFormatado} ${mesCapitalizado} ${ano} - ${horario}`;
    } catch {
      return `${dataIso} - ${horario}`;
    }
  }
}
