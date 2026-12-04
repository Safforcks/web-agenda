import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';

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
    nome: new FormControl("", [
      Validators.required,
      Validators.minLength(6)
    ]),
    email: new FormControl("", [
      Validators.required,
      Validators.email
    ]),
    senha: new FormControl("", [
      Validators.required,
      Validators.pattern(/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[\p{P}\p{S}])\S{8,}$/u)
    ])
  });

  // Função para executar chamadas na API
  criarUsuario() {
    // Imprimindo os valores do formulário no console
    console.log(this.formCriarUsuario.value);
  }
}
