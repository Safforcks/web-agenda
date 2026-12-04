import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-autenticar-usuario',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule
  ],
  templateUrl: './autenticar-usuario.html',
  styleUrl: './autenticar-usuario.css',
})
export class AutenticarUsuario {
  // Injeção de dependência do HttpClient
  private http = inject(HttpClient);

  // Mensagens
  mensagemErro = signal("");

  //Formulário de autenticação
  formAutenticar = new FormGroup({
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
  autenticarUsuario() {
    // Enviando uma chamada para a API de autenticação do usuário
    this.http.post<any>("http://localhost:8082/api/v1/usuario/autenticar", this.formAutenticar.value)
      .subscribe({
        next: (resposta) => { // Capturando a resposta de sucesso da API
          console.log(resposta);
        },
        error: (e) => { // Capturando a resposta de erro da API
          this.mensagemErro.set(e.error.mensagem);
        }
      })
  }
}
