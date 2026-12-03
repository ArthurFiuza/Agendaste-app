import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlterarSenhaProfissionalPage } from './alterar-senha-profissional.page';

describe('AlterarSenhaProfissionalPage', () => {
  let component: AlterarSenhaProfissionalPage;
  let fixture: ComponentFixture<AlterarSenhaProfissionalPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AlterarSenhaProfissionalPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
