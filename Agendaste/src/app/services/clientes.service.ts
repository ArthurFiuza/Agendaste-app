
import { Injectable, signal } from '@angular/core';

import {
    addDoc,
    arrayUnion,
    collection,
    doc,
    getDocs,
    orderBy,
    query,
    serverTimestamp,
    setDoc
} from 'firebase/firestore';

import { auth, db } from '../firebase';

// Estrutura de um cliente cadastrado
export interface ClienteCadastrado {
    id: number;
    nome: string;
    email: string;
    cpf: string;
    telefone: string;
    dataNascimento: string;
    observacoes: string;
}

@Injectable({
    providedIn: 'root'
})
export class ClientesService {

    private clientes = signal<ClienteCadastrado[]>([]);
    private proximoId = 1000;

    constructor() { }

    // Listar clientes cadastrados
    listar(): ClienteCadastrado[] {
        return this.clientes();
    }

    // Adicionar novo cliente
    adicionar(cliente: Omit<ClienteCadastrado, 'id'>): void {

        const novoCliente: ClienteCadastrado = {
            id: this.proximoId++,
            ...cliente
        };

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
            resultado.docs.map((documento: any) => {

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

        // ==========================================
        // 1. Salvar na subcoleção do profissional
        //    profissionais/{uid}/clientes/{docId}
        // ==========================================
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

        // ==========================================
        // 2. Salvar/atualizar na coleção RAIZ 'clientes/{cpf}'
        //    Este é o documento que permite o LOGIN do cliente.
        //    Usa merge:true para não sobrescrever clientes já
        //    cadastrados por outro profissional — apenas
        //    acumula o ID do novo profissional no array.
        // ==========================================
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
                    // Array de IDs de profissionais que cadastraram este cliente
                    // arrayUnion garante que não haverá duplicatas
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
}
