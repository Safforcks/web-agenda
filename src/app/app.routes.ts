import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { AutenticarUsuario } from './components/pages/autenticar-usuario/autenticar-usuario';
import { CriarUsuario } from './components/pages/criar-usuario/criar-usuario';
import { Dashboard } from './components/pages/dashboard/dashboard';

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
        path: "", pathMatch: "full",
        redirectTo: "/autenticar-usuario"
    }
];
