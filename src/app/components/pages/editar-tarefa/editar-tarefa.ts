import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Navbar } from '../../shared/navbar/navbar';

interface TarefaEdicao {
  id: string;
  nome: string;
  data: string;
  hora: string;
  categoria: string;
  prioridade: string;
  usuario?: string;
}

@Component({
  selector: 'app-editar-tarefa',
  imports: [Navbar, ReactiveFormsModule, RouterLink],
  templateUrl: './editar-tarefa.html',
  styleUrl: './editar-tarefa.css',
})
export class EditarTarefa {
  private http = inject(HttpClient);
  private router = inject(Router);

  tarefaId: string | null = null;
  mensagemSucesso = signal('');
  mensagemErro = signal('');
  salvando = signal(false);

  formEdicao = new FormGroup({
    nome: new FormControl('', Validators.required),
    data: new FormControl('', Validators.required),
    hora: new FormControl('', Validators.required),
    categoria: new FormControl('', Validators.required),
    prioridade: new FormControl('', Validators.required),
  });

  constructor() {
    const tarefa = this.router.getCurrentNavigation()?.extras.state?.['tarefa'] ?? history.state?.tarefa;
    if (!this.isTarefaEdicao(tarefa)) {
      this.mensagemErro.set('Tarefa não encontrada. Volte à consulta e selecione uma tarefa para editar.');
      return;
    }

    this.tarefaId = tarefa.id;
    this.formEdicao.patchValue({
      nome: tarefa.nome,
      data: tarefa.data,
      hora: tarefa.hora.slice(0, 5),
      categoria: tarefa.categoria,
      prioridade: tarefa.prioridade,
    });
  }

  atualizarTarefa() {
    if (this.formEdicao.invalid) {
      this.formEdicao.markAllAsTouched();
      return;
    }

    if (!this.tarefaId) {
      this.mensagemErro.set('Não foi possível identificar a tarefa que será atualizada.');
      return;
    }

    const dadosSessao = sessionStorage.getItem('usuario');
    if (!dadosSessao) {
      this.mensagemErro.set('Não foi possível encontrar a sessão do usuário. Faça login novamente.');
      return;
    }

    let usuario: { accessToken?: string; email?: string };
    try {
      usuario = JSON.parse(dadosSessao) as { accessToken?: string; email?: string };
    } catch {
      this.mensagemErro.set('Não foi possível validar a sessão do usuário. Faça login novamente.');
      return;
    }

    if (!usuario.accessToken || !usuario.email) {
      this.mensagemErro.set('Os dados de autenticação estão incompletos. Faça login novamente.');
      return;
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${usuario.accessToken}`,
    });
    const payload = {
      ...this.formEdicao.getRawValue(),
      usuario: usuario.email,
    };

    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.salvando.set(true);

    this.http.put<void>(
      `http://localhost:8083/api/v1/tarefas/${encodeURIComponent(this.tarefaId)}`,
      payload,
      { headers },
    ).subscribe({
      next: () => {
        this.mensagemSucesso.set('Tarefa atualizada com sucesso!');
        this.salvando.set(false);
      },
      error: (erro) => {
        this.mensagemErro.set(
          typeof erro.error?.mensagem === 'string'
            ? erro.error.mensagem
            : 'Erro ao atualizar tarefa. Tente novamente.',
        );
        this.salvando.set(false);
      },
    });
  }

  private isTarefaEdicao(tarefa: unknown): tarefa is TarefaEdicao {
    if (typeof tarefa !== 'object' || tarefa === null) {
      return false;
    }

    const registro = tarefa as Record<string, unknown>;
    return typeof registro['id'] === 'string'
      && typeof registro['nome'] === 'string'
      && typeof registro['data'] === 'string'
      && typeof registro['hora'] === 'string'
      && typeof registro['categoria'] === 'string'
      && typeof registro['prioridade'] === 'string';
  }
}
