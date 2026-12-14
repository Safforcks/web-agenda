import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { AutenticarUsuario } from './components/pages/autenticar-usuario/autenticar-usuario';
import { CriarUsuario } from './components/pages/criar-usuario/criar-usuario';
import { Dashboard } from './components/pages/dashboard/dashboard';
import { CadastrarTarefa } from './components/pages/cadastrar-tarefa/cadastrar-tarefa';
import { ConsultarTarefas } from './components/pages/consultar-tarefas/consultar-tarefas';
import { EditarTarefa } from './components/pages/editar-tarefa/editar-tarefa';

export const routes: Routes = [
    {
        path: "autenticar-usuario", // rota de navegação
        component: AutenticarUsuario // componente
    },
    {
        path: "criar-usuario",
        component: CriarUsuario
    },
    {
        path: "dashboard",
        component: Dashboard,
        canActivate: [authGuard],
        runGuardsAndResolvers: 'always'
    },
    {
        path: "cadastrar-tarefa",
        component: CadastrarTarefa,
        canActivate: [authGuard]
    },
    {
        path: "consultar-tarefas",
        component: ConsultarTarefas,
        canActivate: [authGuard]
    },
    {
        path: "editar-tarefas",
        component: EditarTarefa,
        canActivate: [authGuard]
    },
    {
        path: "", pathMatch: "full",
        redirectTo: "/autenticar-usuario"
    }
];
