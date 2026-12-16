import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EMPTY, expand, reduce } from 'rxjs';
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
  totalPages: number;
  last: boolean;
}

type Prioridade = 'ALTA' | 'MEDIA' | 'BAIXA';
type Categoria = 'TRABALHO' | 'ESTUDO' | 'LAZER' | 'FAMILIA' | 'SAUDE' | 'VIAGENS' | 'OUTROS';

interface ResumoTarefas {
  total: number;
  finalizadas: number;
  pendentes: number;
  porPrioridade: Record<Prioridade, number>;
  porCategoria: Record<Categoria, number>;
}

const PRIORIDADES: Prioridade[] = ['ALTA', 'MEDIA', 'BAIXA'];
const CATEGORIAS: Categoria[] = [
  'TRABALHO',
  'ESTUDO',
  'LAZER',
  'FAMILIA',
  'SAUDE',
  'VIAGENS',
  'OUTROS',
];

@Component({
  selector: 'app-dashboard',
  imports: [Navbar, ReactiveFormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private http = inject(HttpClient);
  private readonly tamanhoPagina = 25;

  formConsulta = new FormGroup({
    dataInicio: new FormControl('', Validators.required),
    dataFim: new FormControl('', Validators.required),
  });

  readonly prioridades = PRIORIDADES;
  readonly categorias = CATEGORIAS;
  resumo = signal<ResumoTarefas | null>(null);
  carregando = signal(false);
  mensagemErro = signal('');

  ngOnInit() {
    const hoje = new Date();
    const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const ultimoDia = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);

    this.formConsulta.setValue({
      dataInicio: this.formatarData(primeiroDia),
      dataFim: this.formatarData(ultimoDia),
    });
    this.consultarTarefas();
  }

  consultarTarefas() {
    this.mensagemErro.set('');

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

    const headers = this.obterHeadersAutenticacao();
    if (!headers) {
      return;
    }

    this.carregando.set(true);
    this.resumo.set(null);

    this.buscarPagina(dataInicio, dataFim, 0, headers)
      .pipe(
        expand((pagina) => {
          const proximaPagina = pagina.number + 1;
          return pagina.last || proximaPagina >= pagina.totalPages
            ? EMPTY
            : this.buscarPagina(dataInicio, dataFim, proximaPagina, headers);
        }, 1),
        reduce((tarefas, pagina) => tarefas.concat(pagina.content), [] as Tarefa[]),
      )
      .subscribe({
        next: (tarefas) => {
          this.resumo.set(this.criarResumo(tarefas));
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

  percentual(valor: number, total: number): number {
    return total === 0 ? 0 : (valor / total) * 100;
  }

  private buscarPagina(
    dataInicio: string,
    dataFim: string,
    pagina: number,
    headers: HttpHeaders,
  ) {
    const params = new HttpParams()
      .set('dataInicio', dataInicio)
      .set('dataFim', dataFim)
      .set('pagina', pagina)
      .set('tamanho', this.tamanhoPagina);

    return this.http.get<PaginaTarefas>('http://localhost:8083/api/v1/tarefas', { headers, params });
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

  private criarResumo(tarefas: Tarefa[]): ResumoTarefas {
    const porPrioridade = Object.fromEntries(PRIORIDADES.map((prioridade) => [prioridade, 0])) as Record<Prioridade, number>;
    const porCategoria = Object.fromEntries(CATEGORIAS.map((categoria) => [categoria, 0])) as Record<Categoria, number>;
    let finalizadas = 0;

    for (const tarefa of tarefas) {
      if (tarefa.finalizado) {
        finalizadas += 1;
      }

      if (PRIORIDADES.includes(tarefa.prioridade as Prioridade)) {
        porPrioridade[tarefa.prioridade as Prioridade] += 1;
      }

      if (CATEGORIAS.includes(tarefa.categoria as Categoria)) {
        porCategoria[tarefa.categoria as Categoria] += 1;
      }
    }

    return {
      total: tarefas.length,
      finalizadas,
      pendentes: tarefas.length - finalizadas,
      porPrioridade,
      porCategoria,
    };
  }

  private formatarData(data: Date): string {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }
}
