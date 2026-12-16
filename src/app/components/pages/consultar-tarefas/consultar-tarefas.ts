import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Navbar } from '../../shared/navbar/navbar';

interface Tarefa {
  id: string;
  nome: string;
  data: string;
  hora: string;
  prioridade: string;
  categoria: string;
  finalizado: boolean;
}

interface PaginaTarefas {
  content: Tarefa[];
  number: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

@Component({
  selector: 'app-consultar-tarefas',
  imports: [Navbar, ReactiveFormsModule],
  templateUrl: './consultar-tarefas.html',
  styleUrl: './consultar-tarefas.css',
})
export class ConsultarTarefas {
  private http = inject(HttpClient);
  private router = inject(Router);
  private readonly tamanhoPagina = 10;

  formConsulta = new FormGroup({
    dataInicio: new FormControl('', Validators.required),
    dataFim: new FormControl('', Validators.required),
  });

  tarefas = signal<Tarefa[]>([]);
  mensagemErro = signal('');
  mensagemSucesso = signal('');
  carregando = signal(false);
  excluindoId = signal<string | null>(null);
  atualizandoStatusId = signal<string | null>(null);
  pesquisaRealizada = signal(false);
  paginaAtual = signal(0);
  totalPaginas = signal(0);
  totalTarefas = signal(0);

  consultarTarefas() {
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');

    if (this.formConsulta.invalid) {
      this.formConsulta.markAllAsTouched();
      return;
    }

    const { dataInicio, dataFim } = this.formConsulta.getRawValue();
    if (!dataInicio || !dataFim) {
      return;
    }

    if (dataInicio > dataFim) {
      this.mensagemErro.set('A data de início deve ser anterior ou igual à data de fim.');
      return;
    }

    this.tarefas.set([]);
    this.paginaAtual.set(0);
    this.totalPaginas.set(0);
    this.totalTarefas.set(0);
    this.pesquisaRealizada.set(true);
    this.buscarPagina(dataInicio, dataFim, 0);
  }

  irParaPagina(pagina: number) {
    const { dataInicio, dataFim } = this.formConsulta.getRawValue();
    if (
      !dataInicio ||
      !dataFim ||
      this.excluindoId() !== null ||
      this.atualizandoStatusId() !== null ||
      pagina < 0 ||
      pagina >= this.totalPaginas()
    ) {
      return;
    }

    this.buscarPagina(dataInicio, dataFim, pagina);
  }

  editarTarefa(tarefa: Tarefa) {
    this.router.navigate(['/editar-tarefas'], { state: { tarefa } });
  }

  alternarStatusTarefa(tarefa: Tarefa) {
    if (this.excluindoId() !== null || this.atualizandoStatusId() !== null) {
      return;
    }

    const headers = this.obterHeadersAutenticacao();
    if (!headers) {
      return;
    }

    const finalizado = !tarefa.finalizado;
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.atualizandoStatusId.set(tarefa.id);

    this.http.patch<void>(
      `http://localhost:8083/api/v1/tarefas/${encodeURIComponent(tarefa.id)}`,
      finalizado,
      { headers },
    ).subscribe({
      next: () => {
        this.atualizandoStatusId.set(null);
        this.mensagemSucesso.set(
          finalizado ? 'Tarefa finalizada com sucesso!' : 'Tarefa marcada como pendente com sucesso!',
        );

        const { dataInicio, dataFim } = this.formConsulta.getRawValue();
        if (dataInicio && dataFim) {
          this.buscarPagina(dataInicio, dataFim, this.paginaAtual());
        }
      },
      error: (erro) => {
        this.atualizandoStatusId.set(null);
        this.mensagemErro.set(
          typeof erro.error?.mensagem === 'string'
            ? erro.error.mensagem
            : 'Erro ao atualizar o status da tarefa. Tente novamente.',
        );
      },
    });
  }

  excluirTarefa(tarefa: Tarefa) {
    if (this.atualizandoStatusId() !== null || this.excluindoId() !== null) {
      return;
    }

    if (!window.confirm(`Deseja realmente excluir a tarefa "${tarefa.nome}"?`)) {
      return;
    }

    const headers = this.obterHeadersAutenticacao();
    if (!headers) {
      return;
    }

    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.excluindoId.set(tarefa.id);

    this.http.delete<void>(`http://localhost:8083/api/v1/tarefas/${encodeURIComponent(tarefa.id)}`, { headers })
      .subscribe({
        next: () => {
          this.excluindoId.set(null);
          this.mensagemSucesso.set('Tarefa excluída com sucesso!');

          const { dataInicio, dataFim } = this.formConsulta.getRawValue();
          if (dataInicio && dataFim) {
            const pagina = this.tarefas().length === 1 && this.paginaAtual() > 0
              ? this.paginaAtual() - 1
              : this.paginaAtual();
            this.buscarPagina(dataInicio, dataFim, pagina);
          }
        },
        error: (erro) => {
          this.excluindoId.set(null);
          this.mensagemErro.set(
            typeof erro.error?.mensagem === 'string'
              ? erro.error.mensagem
              : 'Erro ao excluir tarefa. Tente novamente.',
          );
        },
      });
  }

  private obterHeadersAutenticacao(): HttpHeaders | null {
    const dadosSessao = sessionStorage.getItem('usuario');
    if (!dadosSessao) {
      this.mensagemErro.set('Não foi possível encontrar a sessão do usuário. Faça login novamente.');
      return null;
    }

    let usuario: { accessToken?: string };
    try {
      usuario = JSON.parse(dadosSessao) as { accessToken?: string };
    } catch {
      this.mensagemErro.set('Não foi possível validar a sessão do usuário. Faça login novamente.');
      return null;
    }

    if (!usuario.accessToken) {
      this.mensagemErro.set('Token de autenticação não encontrado. Faça login novamente.');
      return null;
    }

    return new HttpHeaders({
      Authorization: `Bearer ${usuario.accessToken}`,
    });
  }

  private buscarPagina(dataInicio: string, dataFim: string, pagina: number) {
    const headers = this.obterHeadersAutenticacao();
    if (!headers) {
      return;
    }

    const params = new HttpParams()
      .set('dataInicio', dataInicio)
      .set('dataFim', dataFim)
      .set('pagina', pagina)
      .set('tamanho', this.tamanhoPagina);

    this.mensagemErro.set('');
    this.carregando.set(true);

    this.http.get<PaginaTarefas>('http://localhost:8083/api/v1/tarefas', { headers, params })
      .subscribe({
        next: (resposta) => {
          this.tarefas.set(resposta.content);
          this.paginaAtual.set(resposta.number);
          this.totalPaginas.set(resposta.totalPages);
          this.totalTarefas.set(resposta.totalElements);
          this.carregando.set(false);
        },
        error: (erro) => {
          this.mensagemErro.set(
            typeof erro.error?.mensagem === 'string'
              ? erro.error.mensagem
              : 'Erro ao consultar tarefas. Tente novamente.',
          );
          this.carregando.set(false);
        },
      });
  }
}
