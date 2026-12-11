import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-navbar',
  imports: [
    CommonModule
  ],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {

  nomeUsuario = signal("");
  emailUsuario = signal("");
  perfilUsuario = signal("");


  // Event executado ao abrir a página
  ngOnInit() {
    // Ler os dados do usuário salvos na sessão do navegador
    const dados = sessionStorage.getItem("usuario") as string;
    // Converter os dados do usuário em formato JSON
    const usuario = JSON.parse(dados);

    // Capturando os campos
    this.nomeUsuario.set(usuario.nome);
    this.emailUsuario.set(usuario.email);
    this.perfilUsuario.set(usuario.perfil);
  }

  // Event de logout no sistema
  logout() {
    if(confirm("Deseja realmente sair do sistema?")) {
      // Apagar os dados salvos na sessão do navegador
      sessionStorage.removeItem("usuario");
      // Redirecionar o usuário de volta para a página inicial do sistema
      location.href = "/";
    }
  }
}
