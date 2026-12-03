import { Injectable, signal } from '@angular/core';

import {
    addDoc,
    arrayUnion,
    collection,
    doc,
    getDocs,
    orderBy,
    getDoc,
    query,
    serverTimestamp,
    setDoc,
    updateDoc
} from 'firebase/firestore';

import { auth, db } from '../firebase';

// Estrutura de um cliente cadastrado
export interface ClienteCadastrado {
    id: string;
    nome: string;
    email: string;
    cpf: string;
    telefone: string;
    dataNascimento: string;
    observacoes: string;
}

// Dados recebidos do formulário
export type NovoCliente = Omit<ClienteCadastrado, 'id'>;

@Injectable({
    providedIn: 'root'
})
export class ClientesService {

    // Clientes carregados do Firestore
    private clientes = signal<ClienteCadastrado[]>([]);

    // Identifica a conta à qual os dados pertencem
    private usuarioDoCache: string | null = null;

    // =====================================
    // VERIFICAR PROFISSIONAL AUTENTICADO
    // =====================================

    private async obterUid(): Promise<string> {

        await auth.authStateReady();

        const uid = auth.currentUser?.uid;

        if (!uid) {
            this.usuarioDoCache = null;
            this.clientes.set([]);

            throw new Error(
                'Profissional não autenticado.'
            );
        }

        // Evitar misturar clientes de contas diferentes
        if (this.usuarioDoCache !== uid) {
            this.usuarioDoCache = uid;
            this.clientes.set([]);
        }

        return uid;
    }

    // =====================================
    // LISTAR CLIENTES EM MEMÓRIA
    // =====================================

    listar(): ClienteCadastrado[] {

        // Não apresentar dados de outra sessão
        if (
            !auth.currentUser ||
            auth.currentUser.uid !== this.usuarioDoCache
        ) {
            return [];
        }

        return this.clientes();
    }

    // =====================================
    // CARREGAR CLIENTES DO FIRESTORE
    // =====================================

    async carregar(): Promise<void> {

        const uid = await this.obterUid();

        const referencia = collection(
            db,
            'profissionais',
            uid,
            'clientes'
        );

        const consulta = query(
            referencia,
            orderBy('nome')
        );

        const resultado = await getDocs(consulta);

        const clientesCarregados: ClienteCadastrado[] =
            resultado.docs.map(documento => {

                const dados = documento.data();

                return {
                    id: documento.id,
                    nome: dados['nome'] ?? '',
                    email: dados['email'] ?? '',
                    cpf: dados['cpf'] ?? '',
                    telefone: dados['telefone'] ?? '',
                    dataNascimento: dados['dataNascimento'] ?? '',
                    observacoes: dados['observacoes'] ?? ''
                };
            });

        // Evitar atualizar a lista com dados de
        // uma conta que já saiu do aplicativo
        if (auth.currentUser?.uid !== uid) {
            return;
        }

        this.clientes.set(clientesCarregados);
    }

    // =====================================
    // ADICIONAR CLIENTE NO FIRESTORE
    // =====================================

    async adicionar(
        cliente: NovoCliente
    ): Promise<void> {

        const uid = await this.obterUid();

        const referencia = collection(
            db,
            'profissionais',
            uid,
            'clientes'
        );

        const cpfLimpo = (cliente.cpf || '').replace(/\D/g, '');
        const emailLimpo = cliente.email.trim().toLowerCase();
        const cpfFormatado = cliente.cpf.trim();

        // 1. Salvar na subcoleção do profissional
        const documento = await addDoc(referencia, {
            nome: cliente.nome.trim(),
            email: emailLimpo,
            cpf: cpfLimpo,
            cpfFormatado,
            telefone: cliente.telefone.trim(),
            dataNascimento: cliente.dataNascimento,
            observacoes: cliente.observacoes.trim(),
            profissionalId: uid,
            criadoEm: serverTimestamp()
        });

        // 2. Salvar/atualizar na coleção raiz 'clientes/{cpf}'
        //    Permite login do cliente via email + CPF e suporta múltiplos profissionais
        if (cpfLimpo) {
            await setDoc(
                doc(db, 'clientes', cpfLimpo),
                {
                    id: cpfLimpo,
                    cpf: cpfLimpo,
                    cpfFormatado,
                    nome: cliente.nome.trim(),
                    email: emailLimpo,
                    telefone: cliente.telefone.trim(),
                    dataNascimento: cliente.dataNascimento,
                    observacoes: cliente.observacoes.trim(),
                    profissionaisIds: arrayUnion(uid),
                    atualizadoEm: serverTimestamp()
                },
                { merge: true }
            );
        }

        // Atualizar também a lista em memória
        if (auth.currentUser?.uid === uid) {

            const novoCliente: ClienteCadastrado = {
                id: documento.id,
                nome: cliente.nome.trim(),
                email: emailLimpo,
                cpf: cpfLimpo,
                telefone: cliente.telefone.trim(),
                dataNascimento: cliente.dataNascimento,
                observacoes: cliente.observacoes.trim()
            };

            this.clientes.update(clientes =>
                [...clientes, novoCliente].sort(
                    (a, b) => a.nome.localeCompare(
                        b.nome,
                        'pt-BR'
                    )
                )
            );
        }
    }


    // =====================================
    // BUSCAR CLIENTE PELO ID
    // =====================================

    async obterPorId(
        clienteId: string
    ): Promise<ClienteCadastrado | null> {

        if (!clienteId) {
            return null;
        }

        const uid = await this.obterUid();

        const referencia = doc(
            db,
            'profissionais',
            uid,
            'clientes',
            clienteId
        );

        const documento = await getDoc(referencia);

        // Garantir que a sessão continua sendo
        // a do profissional que fez a consulta
        if (auth.currentUser?.uid !== uid) {
            throw new Error('Sessão alterada.');
        }

        if (!documento.exists()) {
            return null;
        }

        const dados = documento.data();

        return {
            id: documento.id,
            nome: dados['nome'] ?? '',
            email: dados['email'] ?? '',
            cpf: dados['cpf'] ?? '',
            telefone: dados['telefone'] ?? '',
            dataNascimento: dados['dataNascimento'] ?? '',
            observacoes: dados['observacoes'] ?? ''
        };
    }

    // =====================================
    // ATUALIZAR CLIENTE NO FIRESTORE
    // =====================================

    async atualizar(
        clienteId: string,
        dados: Omit<ClienteCadastrado, 'id' | 'cpf'>
    ): Promise<void> {

        const uid = await this.obterUid();

        const documentoAtual = await this.obterPorId(clienteId);

        if (!documentoAtual) {
            throw new Error('Cliente não encontrado.');
        }

        const dadosAtualizados = {
            nome: dados.nome.trim(),
            email: dados.email.trim().toLowerCase(),
            telefone: dados.telefone.trim(),
            dataNascimento: dados.dataNascimento,
            observacoes: dados.observacoes.trim()
        };

        const referenciaSubcolecao = doc(
            db,
            'profissionais',
            uid,
            'clientes',
            clienteId
        );

        await updateDoc(referenciaSubcolecao, dadosAtualizados);

        if (documentoAtual.cpf) {
            await setDoc(
                doc(db, 'clientes', documentoAtual.cpf),
                {
                    ...dadosAtualizados,
                    cpf: documentoAtual.cpf,
                    cpfFormatado: documentoAtual.cpf,
                    atualizadoEm: serverTimestamp()
                },
                { merge: true }
            );
        }

        if (auth.currentUser?.uid === uid) {
            const clienteAtualizado: ClienteCadastrado = {
                id: clienteId,
                cpf: documentoAtual.cpf,
                ...dadosAtualizados
            };

            this.clientes.update(clientes =>
                clientes
                    .map(cliente =>
                        cliente.id === clienteId
                            ? clienteAtualizado
                            : cliente
                    )
                    .sort((a, b) =>
                        a.nome.localeCompare(b.nome, 'pt-BR')
                    )
            );
        }
    }

}
