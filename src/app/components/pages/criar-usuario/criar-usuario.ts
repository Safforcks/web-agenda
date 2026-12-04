import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormGroup, FormControl } from '@angular/forms';

@Component({
  selector: 'app-criar-usuario',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule
  ],
  templateUrl: './criar-usuario.html',
  styleUrl: './criar-usuario.css',
})
export class CriarUsuario {

  // Criando um formulário reativo
  formCriarUsuario = new FormGroup({
    nome: new FormControl(""),
    email: new FormControl(""),
    senha: new FormControl("")
  });

  // Função para executar chamadas na API
  criarUsuario() {
    // Imprimindo os valores do formulário no console
    console.log(this.formCriarUsuario.value);
  }
}
