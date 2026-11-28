
import { Injectable, signal } from '@angular/core';

export type StatusAgendamento =
    | 'Pendente'
    | 'Confirmado'
    | 'Concluído'
    | 'Cancelado';

export type TipoServico =
    | 'Consulta'
    | 'Retorno'
    | 'Exame';

export interface Agendamento {
    id: number;
    clienteId: number;
    clienteNome: string;
    clienteEmail?: string;
    clienteCpf?: string;
    clienteTelefone?: string;
    profissionalId?: string;
    profissionalNome?: string;
    especialidade?: string;
    local?: string;
    tipoServico: TipoServico;
    data: string;
    horario: string;
    status: StatusAgendamento;
}

export type NovoAgendamento = Omit<Agendamento, 'id' | 'status'>;

@Injectable({
    providedIn: 'root'
})
export class AgendamentosService {

    private agendamentos = signal<Agendamento[]>([]);

    private proximoId = 1;

    // Retornar agendamentos
    listar(): Agendamento[] {
        return this.agendamentos();
    }

    // Carregar os agendamentos do Firestore
    async carregar(): Promise<void> {

        const uid = await this.obterUid();

        const referencia = collection(
            db,
            'profissionais',
            uid,
            'agendamentos'
        );

        const resultado = await getDocs(referencia);

        const agendamentos: Agendamento[] =
            resultado.docs.map((documento: any) => {

                const dados = documento.data();

                return {
                    id: documento.id,
                    clienteId: dados['clienteId'] ?? '',
                    clienteNome: dados['clienteNome'] ?? '',
                    tipoServico: dados['tipoServico'] as TipoServico,
                    data: dados['data'] ?? '',
                    horario: dados['horario'] ?? '',
                    status: dados['status'] as StatusAgendamento
                };
            });

        agendamentos.sort((a, b) =>
            `${a.data}T${a.horario}`.localeCompare(
                `${b.data}T${b.horario}`
            )
        );

        // Não mostrar dados se o usuário mudou
        if (auth.currentUser?.uid !== uid) {
            return;
        }

        this.agendamentos.set(agendamentos);
    }

    // Verificar horários ocupados
    horarioOcupado(
        data: string,
        horario: string
    ): boolean {

        return this.agendamentos().some(agendamento =>
            agendamento.data === data &&
            agendamento.horario === horario &&
            agendamento.status !== 'Cancelado'
        );
    }

    // Criar agendamento
    criar(
        dados: Omit<Agendamento, 'id' | 'status'>
    ): boolean {

        if (this.horarioOcupado(dados.data, dados.horario)) {
            return false;
        }

        const novoAgendamento: Agendamento = {
            ...dados,
            id: this.proximoId++,
            status: 'Pendente'
        };

        this.agendamentos.update(agendamentos => [
            ...agendamentos,
            novoAgendamento
        ]);

        const uid = await this.obterUid();

        // Um documento por data e horário
        const idAgendamento =
            `${dados.data}_${dados.horario}`;

        const referencia = doc(
            db,
            'profissionais',
            uid,
            'agendamentos',
            idAgendamento
        );

        const refGlobal = doc(
            db,
            'agendamentos',
            `${uid}_${dados.data}_${dados.horario}`
        );

        const dadosAgendamento = {
            clienteId: dados.clienteId,
            clienteNome: dados.clienteNome,
            clienteEmail: (dados.clienteEmail ?? '').trim().toLowerCase(),
            clienteCpf: (dados.clienteCpf ?? '').replace(/\D/g, ''),
            clienteTelefone: dados.clienteTelefone ?? '',
            profissionalId: uid,
            profissionalNome: dados.profissionalNome ?? '',
            especialidade: dados.especialidade ?? '',
            local: dados.local ?? 'Consultório Principal',
            tipoServico: dados.tipoServico,
            data: dados.data,
            horario: dados.horario,
            status: 'Pendente' as StatusAgendamento,
            criadoEm: serverTimestamp()
        };

        // Verificar e reservar de forma transacional
        const criado = await runTransaction(
            db,
            async (transacao: any) => {

                const existente =
                    await transacao.get(referencia);

                // Horário já reservado
                if (existente.exists()) {
                    return false;
                }

                transacao.set(referencia, dadosAgendamento);
                transacao.set(refGlobal, {
                    id: `${uid}_${dados.data}_${dados.horario}`,
                    ...dadosAgendamento
                });

                return true;
            }
        );

        // Atualizar memória se a gravação funcionou
        if (
            criado &&
            auth.currentUser?.uid === uid
        ) {

            this.agendamentos.update(atuais => [
                ...atuais,
                {
                    id: idAgendamento,
                    ...dados,
                    status: 'Pendente'
                }
            ]);
        }

        return criado;
    }
}
