
import { Routes } from '@angular/router';

// AuthGuard do profissional
import { authGuard } from './guards/auth.guard';
// AuthGuard do cliente
import { authClienteGuard } from './guards/auth-cliente.guard';

export const routes: Routes = [

  // ==========================================
  // ROTA INICIAL
  // ==========================================

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  // ==========================================
  // AUTENTICAÇÃO E CADASTRO
  // ==========================================

  // Login Profissional
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.page')
        .then(m => m.LoginPage)
  },

  // Login / Acesso do Cliente
  {
    path: 'login-cliente',
    loadComponent: () =>
      import('./pages/login-cliente/login-cliente.page')
        .then(m => m.LoginClientePage)
  },

  // Cadastro de Novo Cliente
  {
    path: 'novo-cliente',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/novo-cliente/novo-cliente.page')
        .then(m => m.NovoClientePage)
  },

  // Cadastro Profissional
  {
    path: 'cadastro-profissional',
    loadComponent: () =>
      import(
        './pages/cadastro-profissional/cadastro-profissional.page'
      ).then(m => m.CadastroProfissionalPage)
  },

  // ==========================================
  // ÁREA DO PROFISSIONAL
  // ==========================================

  {
    path: 'profissional',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    loadComponent: () =>
      import(
        './pages/tabs-profissional/tabs-profissional.page'
      ).then(m => m.TabsProfissionalPage),

    children: [

      // Rota inicial do profissional
      {
        path: '',
        redirectTo: 'inicio',
        pathMatch: 'full'
      },

      // Dashboard Profissional
      {
        path: 'inicio',
        loadComponent: () =>
          import(
            './pages/dashboard-profissional/dashboard-profissional.page'
          ).then(m => m.DashboardProfissionalPage)
      },

      // Lista de Clientes
      {
        path: 'clientes',
        loadComponent: () =>
          import('./pages/clientes/clientes.page')
            .then(m => m.ClientesPage)
      },

      // Novo Agendamento
      {
        path: 'agendar',
        loadComponent: () =>
          import('./pages/agendar/agendar.page')
            .then(m => m.AgendarPage)
      },

      // Perfil Profissional
      {
        path: 'perfil',
        loadComponent: () =>
          import(
            './pages/perfil-profissional/perfil-profissional.page'
          ).then(m => m.PerfilProfissionalPage)
      }

    ]
  },

  // ==========================================
  // EDITAR AREA PERFIL PROFISSIONAL
  // ==========================================

  {
    path: 'editar-perfil-profissional',
    canActivate: [authGuard],
    loadComponent: () =>
      import(
        './pages/editar-perfil-profissional/editar-perfil-profissional.page'
      ).then(m => m.EditarPerfilProfissionalPage)
  },


  {
    path: 'alterar-senha-profissional',
    canActivate: [authGuard],
    loadComponent: () =>
      import(
        './pages/alterar-senha-profissional/alterar-senha-profissional.page'
      ).then(m => m.AlterarSenhaProfissionalPage)
  },


  // ==========================================
  // ÁREA DO CLIENTE
  // ==========================================

  {
    path: 'dashboard-cliente',
    canActivate: [authClienteGuard],
    loadComponent: () =>
      import(
        './pages/dashboard-cliente/dashboard-cliente.page'
      ).then(m => m.DashboardClientePage)
  },

  // Agendamentos do Cliente
  {
    path: 'agendamentos-cliente',
    canActivate: [authClienteGuard],
    loadComponent: () =>
      import(
        './pages/agendamentos-cliente/agendamentos-cliente.page'
      ).then(m => m.AgendamentosClientePage)
  },

  // Detalhes do Agendamento
  {
    path: 'detalhes-agendamento',
    canActivate: [authClienteGuard],
    loadComponent: () =>
      import(
        './pages/detalhes-agendamento/detalhes-agendamento.page'
      ).then(m => m.DetalhesAgendamentoPage)
  },

  // Perfil Cliente
  {
    path: 'perfil-cliente',
    canActivate: [authClienteGuard],
    loadComponent: () =>
      import(
        './pages/perfil-cliente/perfil-cliente.page'
      ).then(m => m.PerfilClientePage)
  },
  
  {
    path: 'profissionais',
    canActivate: [authClienteGuard],
    loadComponent: () =>
      import('./pages/profissionais/profissionais.page')
        .then(m => m.ProfissionalPage)
  },

  {
    path: 'esqueci-senha',
    loadComponent: () =>
      import('./pages/esqueci-senha/esqueci-senha.page')
        .then(m => m.EsqueciSenhaPage)
  },
 
  {
    path: 'detalhes-cliente/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import(
        './pages/detalhes-cliente/detalhes-cliente.page'
      ).then(m => m.DetalhesClientePage)
  },

];
