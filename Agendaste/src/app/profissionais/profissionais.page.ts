import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

@Component({
  selector: 'app-profissionais',
  templateUrl: './profissionais.page.html',
  styleUrls: ['./profissionais.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule]
})
export class ProfissionaisPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
