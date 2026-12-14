import { Component, inject, signal } from '@angular/core';
import { Navbar } from '../../shared/navbar/navbar';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  selector: 'app-cadastrar-tarefa',
  imports: [
    Navbar,
    CommonModule,
    FormsModule,
    ReactiveFormsModule  
  ],
  templateUrl: './cadastrar-tarefa.html',
  styleUrl: './cadastrar-tarefa.css',
})
export class CadastrarTarefa {

  // Injeção de dependÊncia da biblioteca HttpClient
  private http = inject(HttpClient);

  // Exibição das mensagens 
  mensagemSucesso = signal("");
  mensagemErro = signal("");

  // Criando um formulário reativo do Angular
  formCadastro = new FormGroup({
    nome: new FormControl("", [Validators.required]),
    data: new FormControl("", [Validators.required]),
    hora: new FormControl("", [Validators.required]),
    categoria: new FormControl("", [Validators.required]),
    prioridade: new FormControl("", [Validators.required]),
    usuario: new FormControl("")
  })

  // Função de submit do formulário
  cadastrarTarefa() {
    // Capturar o usuário autenticação na sessão
    const usuario = JSON.parse(sessionStorage.getItem("usuario")!);

    // Preencher o email do usuário na requisição
    this.formCadastro.get("usuario")?.setValue(usuario.email);

    // Configurar o envio do TOKEN JWT (autenticação)
    const headers = new HttpHeaders({
      "Authorization": "Bearer " + usuario.accessToken
    });

    // Limpar as mensagens
    this.mensagemSucesso.set("");
    this.mensagemErro.set("");

    // Enviando uma requisição para cadastrar tarefa no Back-End
    this.http.post("http://localhost:8083/api/v1/tarefas", this.formCadastro.value, { headers })
      .subscribe({ // Aguardando a resposta da API
        next: (response) => { // Capturando resposta de sucesso
          this.mensagemSucesso.set("Tarefa cadastrada com sucesso na agenda!");
        },
        error: (e) => { // Capturando resposta de erro
          this.mensagemErro.set("Erro ao cadastrar tarefa.");
        }
      });
  }
}
