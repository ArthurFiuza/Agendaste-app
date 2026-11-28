import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonFooter,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
  IonButton,
  IonToast
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  mailOutline,
  callOutline,
  locationOutline,
  pencilOutline,
  notificationsOutline,
  chevronForwardOutline,
  homeOutline,
  calendarNumberOutline,
  gitNetworkOutline,
  personOutline,
  cardOutline,
  calendarClearOutline
} from 'ionicons/icons';
import {
  ClienteAuthService,
  ClienteLogado
} from '../../services/cliente-auth.service';

@Component({
  selector: 'app-perfil-cliente',
  templateUrl: './perfil-cliente.page.html',
  styleUrls: ['./perfil-cliente.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonFooter,
    IonTabBar,
    IonTabButton,
    IonIcon,
    IonLabel,
    IonButton,
    IonToast,
    CommonModule,
    FormsModule
  ]
})
export class PerfilClientePage implements OnInit {

  cliente = signal<ClienteLogado | null>(null);
  toastAberto: boolean = false;
  mensagemToast: string = '';

  constructor(
    private router: Router,
    private clienteAuthService: ClienteAuthService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({
      mailOutline,
      callOutline,
      locationOutline,
      pencilOutline,
      notificationsOutline,
      chevronForwardOutline,
      homeOutline,
      calendarNumberOutline,
      gitNetworkOutline,
      personOutline,
      cardOutline,
      calendarClearOutline
    });
  }

  ngOnInit() {}

  ionViewWillEnter(): void {
    const atual = this.clienteAuthService.obterClienteAtual();

    if (!atual) {
      this.router.navigate(['/login-cliente']);
      return;
    }

    this.cliente.set(atual);
    this.cdr.markForCheck();
  }

  editarInformacoes() {
    this.exibirToast('A edição do cadastro deve ser solicitada ao seu profissional.');
  }

  abrirNotificacoes() {
    this.exibirToast('As notificações serão implementadas em breve.');
  }

  sair() {
    this.clienteAuthService.sair();
  }

  navegar(rota: string) {
    this.router.navigate([rota]);
  }

  private exibirToast(texto: string): void {
    this.mensagemToast = texto;
    this.toastAberto = true;
    this.cdr.markForCheck();
  }

}