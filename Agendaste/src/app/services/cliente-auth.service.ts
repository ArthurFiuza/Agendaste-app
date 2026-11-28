import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where
} from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase';

export interface ClienteLogado {
  id: string;
  nome: string;
  email: string;
  cpf: string;
  cpfFormatado: string;
  telefone: string;
  dataNascimento?: string;
  observacoes?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ClienteAuthService {

  private readonly CHAVE_STORAGE = 'agendaste_cliente_logado';

  // Sinal com o cliente logado atual
  clienteAtual = signal<ClienteLogado | null>(this.carregarSessaoStorage());

  constructor(private router: Router) {}

  private carregarSessaoStorage(): ClienteLogado | null {
    try {
      const salvo = localStorage.getItem(this.CHAVE_STORAGE);
      if (salvo) {
        return JSON.parse(salvo);
      }
    } catch {
      localStorage.removeItem(this.CHAVE_STORAGE);
    }
    return null;
  }

  obterClienteAtual(): ClienteLogado | null {
    return this.clienteAtual();
  }

  estaAutenticado(): boolean {
    return this.clienteAtual() !== null;
  }

  // ==========================================
  // LOGIN DO CLIENTE COM EMAIL E CPF
  // O cliente NÃO usa Firebase Authentication.
  // A autenticação é feita verificando se existe
  // um documento no Firestore com o email e CPF
  // cadastrados por um profissional.
  // ==========================================
  async entrar(email: string, cpf: string): Promise<ClienteLogado> {
    const emailLimpo = email.trim().toLowerCase();
    const cpfLimpo = cpf.replace(/\D/g, '');

    if (!emailLimpo || !cpfLimpo) {
      throw new Error('campos-obrigatorios');
    }

    // Se houver sessão ativa de profissional no Firebase Auth, desloga
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch (e) {
        console.warn('Sessão prévia de profissional encerrada:', e);
      }
    }

    let dadosEncontrados: Record<string, any> | null = null;
    let clienteDocId = cpfLimpo;

    // ==========================================
    // ESTRATÉGIA 1: Busca direta por CPF na coleção raiz
    // Caminho: clientes/{cpf}
    // É a forma mais rápida — o CPF é a chave do documento
    // ==========================================
    try {
      const refDoc = doc(db, 'clientes', cpfLimpo);
      const snapDoc = await getDoc(refDoc);

      if (snapDoc.exists()) {
        const dados = snapDoc.data();
        const emailBanco = (dados['email'] || '').trim().toLowerCase();

        if (emailBanco === emailLimpo) {
          dadosEncontrados = dados;
          clienteDocId = snapDoc.id;
          console.log('[ClienteAuth] Cliente encontrado via busca direta por CPF.');
        } else {
          // CPF existe mas email não confere — credenciais inválidas
          throw new Error('cliente-nao-cadastrado');
        }
      }
    } catch (e: any) {
      if (e?.message === 'cliente-nao-cadastrado') {
        throw e;
      }
      console.warn('[ClienteAuth] Busca direta por CPF falhou:', e);
    }

    // ==========================================
    // ESTRATÉGIA 2: Busca na coleção raiz por email
    // Caminho: clientes (query where email == ...)
    // Fallback para clientes cadastrados antes do campo CPF como ID
    // ==========================================
    if (!dadosEncontrados) {
      try {
        const qEmail = query(
          collection(db, 'clientes'),
          where('email', '==', emailLimpo)
        );
        const snapEmail = await getDocs(qEmail);

        for (const docItem of snapEmail.docs) {
          const dados = docItem.data();
          const cpfBanco = (dados['cpf'] || '').replace(/\D/g, '');

          if (cpfBanco === cpfLimpo) {
            dadosEncontrados = dados;
            clienteDocId = docItem.id;
            console.log('[ClienteAuth] Cliente encontrado via query por email na raiz.');
            break;
          }
        }
      } catch (e) {
        console.warn('[ClienteAuth] Query por email na coleção raiz falhou:', e);
      }
    }

    // ==========================================
    // ESTRATÉGIA 3: Busca nas subcoleções dos profissionais
    // Caminho: profissionais/{uid}/clientes (collectionGroup)
    // Necessário para clientes ainda não migrados para a raiz
    // ==========================================
    if (!dadosEncontrados) {
      try {
        const qSub = query(
          collectionGroup(db, 'clientes'),
          where('email', '==', emailLimpo)
        );
        const snapSub = await getDocs(qSub);

        for (const docItem of snapSub.docs) {
          const dados = docItem.data();
          const cpfBanco = (dados['cpf'] || '').replace(/\D/g, '');

          if (cpfBanco === cpfLimpo) {
            dadosEncontrados = dados;
            clienteDocId = docItem.id;
            console.log('[ClienteAuth] Cliente encontrado via collectionGroup nas subcoleções.');
            break;
          }
        }
      } catch (e) {
        console.warn('[ClienteAuth] Busca nas subcoleções falhou:', e);
      }
    }

    // ==========================================
    // Se nenhum profissional cadastrou este cliente
    // ==========================================
    if (!dadosEncontrados) {
      throw new Error('cliente-nao-cadastrado');
    }

    const cliente: ClienteLogado = {
      id: clienteDocId,
      nome: dadosEncontrados['nome'] ?? 'Cliente',
      email: dadosEncontrados['email'] ?? emailLimpo,
      cpf: cpfLimpo,
      cpfFormatado: dadosEncontrados['cpfFormatado'] || this.formatarCpfExibicao(cpfLimpo),
      telefone: dadosEncontrados['telefone'] ?? '',
      dataNascimento: dadosEncontrados['dataNascimento'] ?? '',
      observacoes: dadosEncontrados['observacoes'] ?? ''
    };

    // Salvar estado em memória e localStorage para persistir sessão
    this.clienteAtual.set(cliente);
    localStorage.setItem(this.CHAVE_STORAGE, JSON.stringify(cliente));

    return cliente;
  }

  // ==========================================
  // ATUALIZAR INFORMAÇÕES DO CLIENTE
  // ==========================================
  async atualizarPerfil(dados: Partial<ClienteLogado>): Promise<void> {
    const atual = this.obterClienteAtual();
    if (!atual) return;

    const atualizado: ClienteLogado = {
      ...atual,
      ...dados
    };

    this.clienteAtual.set(atualizado);
    localStorage.setItem(this.CHAVE_STORAGE, JSON.stringify(atualizado));

    try {
      const refDoc = doc(db, 'clientes', atual.cpf);
      await updateDoc(refDoc, { ...dados });
    } catch (e) {
      console.warn('[ClienteAuth] Atualização no Firestore não foi possível:', e);
    }
  }

  // ==========================================
  // ENCERRAMENTO DE SESSÃO
  // ==========================================
  sair(): void {
    this.clienteAtual.set(null);
    localStorage.removeItem(this.CHAVE_STORAGE);
    this.router.navigate(['/login-cliente']);
  }

  private formatarCpfExibicao(cpf: string): string {
    const limpo = cpf.replace(/\D/g, '');
    if (limpo.length !== 11) return cpf;
    return `${limpo.slice(0, 3)}.${limpo.slice(3, 6)}.${limpo.slice(6, 9)}-${limpo.slice(9, 11)}`;
  }
}
