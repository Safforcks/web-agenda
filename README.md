# Web Agenda

Aplicação web para cadastrar usuários, autenticar o acesso e organizar tarefas por data, horário, categoria, prioridade e situação. O projeto reúne telas de cadastro e login, uma agenda com consulta paginada e um dashboard com indicadores do período selecionado.

O `web-agenda` é o front-end do sistema e se comunica com duas APIs independentes:

| Repositório | Responsabilidade |
| --- | --- |
| [web-agenda](https://github.com/Safforcks/web-agenda) | Interface Angular, formulários, navegação, sessão no navegador e apresentação dos dados. |
| [api-autenticacao](https://github.com/Safforcks/api-autenticacao) | Cadastro de usuários, autenticação, atribuição de perfil e emissão de tokens JWT. |
| [api-tarefas](https://github.com/Safforcks/api-tarefas) | Cadastro, edição, consulta, finalização e exclusão de tarefas, com autenticação JWT. |

O nome do repositório de tarefas é **`api-tarefas`**, no plural. As regras descritas aqui correspondem ao código dos três projetos; funcionalidades ainda não implementadas estão identificadas como propostas de evolução.

**Escopo atual dos dados:** a API exige autenticação para acessar tarefas, mas a consulta por período não filtra pelo usuário autenticado, e as alterações não verificam a propriedade de cada registro. O sistema atual oferece uma agenda compartilhada entre usuários autenticados. O campo `usuario` registra o e-mail enviado pelo cliente; ele ainda não garante isolamento de agendas por conta.

## Sumário

- [Objetivo e funcionalidades](#objetivo-e-funcionalidades)
- [Arquitetura da solução](#arquitetura-da-solução)
- [Tecnologias e versões](#tecnologias-e-versões)
- [Organização do front-end](#organização-do-front-end)
- [Telas e rotas](#telas-e-rotas)
- [Autenticação e sessão](#autenticação-e-sessão)
- [Regras de usuários e tarefas](#regras-de-usuários-e-tarefas)
- [Consulta paginada e dashboard](#consulta-paginada-e-dashboard)
- [Contrato das APIs](#contrato-das-apis)
- [Bancos de dados e persistência](#bancos-de-dados-e-persistência)
- [Como executar o sistema](#como-executar-o-sistema)
- [Configuração da integração](#configuração-da-integração)
- [Scripts, build e publicação](#scripts-build-e-publicação)
- [Testes e roteiro de verificação](#testes-e-roteiro-de-verificação)
- [Problemas comuns](#problemas-comuns)
- [Limitações e próximos passos](#limitações-e-próximos-passos)
- [Diagramas do projeto](#diagramas-do-projeto)
- [Fontes e referências](#fontes-e-referências)

## Objetivo e funcionalidades

A aplicação permite organizar compromissos e acompanhar a distribuição de tarefas em um intervalo de datas. A separação em três repositórios permite desenvolver a interface, a autenticação e o gerenciamento de tarefas de forma independente, mantendo a integração por HTTP e JSON.

| Funcionalidade | Comportamento implementado |
| --- | --- |
| Criar conta | Envia nome, e-mail e senha à API de autenticação e apresenta a mensagem retornada. |
| Entrar | Autentica as credenciais, guarda a resposta na sessão do navegador e abre o dashboard. |
| Proteger a navegação | Verifica a presença e a expiração do token antes de abrir as rotas protegidas. |
| Cadastrar tarefa | Envia nome, data, hora, categoria, prioridade e e-mail da sessão à API de tarefas. |
| Consultar tarefas | Pesquisa por período, com 10 registros por página e navegação entre páginas. |
| Editar tarefa | Abre o formulário com os dados da linha selecionada e salva as alterações pelo UUID. |
| Finalizar ou reabrir | Alterna o campo `finalizado` entre `true` e `false`. |
| Excluir tarefa | Solicita confirmação e remove o registro do banco. |
| Acompanhar indicadores | Exibe total, pendentes, finalizadas e distribuição por prioridade e categoria. |
| Sair | Solicita confirmação, remove a sessão local e retorna à página inicial. |

Os templates utilizam Tailwind CSS, campos com labels, mensagens de retorno e estados de carregamento nas consultas. A tabela de tarefas possui rolagem horizontal quando o espaço disponível é insuficiente.

## Arquitetura da solução

```mermaid
flowchart TD
    web["Web Agenda"] -->|"Cadastro e login"|auth["API de autenticação"]
    web -->|"Operações com token"|tarefas["API de tarefas"]
    auth --> usuarios[("Banco de usuários e perfis")]
    tarefas --> agenda[("Banco de tarefas")]
```

| Parte | Funcionamento |
| --- | --- |
| Navegador | Executa o Angular e realiza as requisições HTTP para as duas APIs. |
| Autenticação | Consulta usuários no MySQL, confere o hash da senha e assina o JWT. |
| Tarefas | Valida o JWT recebido e executa as operações no PostgreSQL. |
| Persistência | Cada API utiliza Spring Data JPA e Hibernate com seu próprio banco. |

A API de tarefas valida localmente o token com a mesma chave de assinatura configurada na API de autenticação. O código atual não faz uma chamada HTTP de uma API para a outra a cada operação.

O Angular acessa as APIs. As conexões com MySQL e PostgreSQL ficam sob responsabilidade dos servidores Java. As URLs JDBC presentes nas configurações das APIs são utilizadas pelo driver sob a camada JPA; os repositórios dessas duas APIs estendem `JpaRepository`.

## Tecnologias e versões

As versões abaixo foram consultadas nos manifests e no lockfile dos repositórios.

| Camada | Tecnologia | Versão/configuração |
| --- | --- | --- |
| Interface | Angular | Linha 21; `@angular/core` 21.2.26 no lockfile. |
| Ferramentas do front-end | Angular CLI | 21.2.31 no lockfile. |
| Linguagem do front-end | TypeScript | 5.9.3 no lockfile. |
| Estilos | Tailwind CSS | 4.3.5 no lockfile; importado em `src/styles.css`. |
| Requisições e estado | Angular HttpClient, Signals e RxJS | RxJS declarado como `~7.8.0`. |
| Gerenciador de pacotes | npm | `packageManager: npm@11.21.2`. |
| Testes do front-end | Vitest e Angular TestBed | Builder `@angular/build:unit-test`. |
| Back-end | Java | 21 nas duas APIs. |
| Autenticação | Spring Boot | 4.1.2. |
| Tarefas | Spring Boot | 4.2.0. |
| Persistência | Spring Data JPA e Hibernate | Dependências gerenciadas pelo Spring Boot de cada API. |
| Tokens | JJWT e Spring Security | Emissão JWT na autenticação; validação no resource server da API de tarefas. |
| Banco de autenticação | MySQL | Imagem `mysql:8.4`. |
| Banco de tarefas | PostgreSQL | Imagem `postgres:16`. |
| Administração dos bancos | phpMyAdmin e pgAdmin | Imagens `phpmyadmin:5.2-apache` e `dpage/pgadmin4:9`. |
| Infraestrutura | Docker e Docker Compose | Cada API possui Dockerfile e Compose próprios. |

As faixas do `package.json` podem permitir versões posteriores dentro do intervalo declarado. Para reproduzir as versões resolvidas, utilize o `package-lock.json` com `npm ci`.

## Organização do front-end

| Local | Responsabilidade |
| --- | --- |
| [src/app/app.ts](src/app/app.ts) e [app.html](src/app/app.html) | Componente raiz e ponto de renderização das rotas com `router-outlet`. |
| [app.config.ts](src/app/app.config.ts) | Configura o Router, o HttpClient e os listeners globais de erro. |
| [app.routes.ts](src/app/app.routes.ts) | Declara as páginas, o redirecionamento inicial e os guards. |
| [guards/auth.guard.ts](src/app/guards/auth.guard.ts) | Verifica a sessão e a expiração do JWT durante a navegação. |
| [pages/autenticar-usuario](src/app/components/pages/autenticar-usuario) | Formulário de login e armazenamento da sessão. |
| [pages/criar-usuario](src/app/components/pages/criar-usuario) | Formulário de cadastro de conta. |
| [pages/dashboard](src/app/components/pages/dashboard) | Consulta todas as páginas do período e calcula indicadores. |
| [pages/cadastrar-tarefa](src/app/components/pages/cadastrar-tarefa) | Formulário de inclusão de tarefas. |
| [pages/consultar-tarefas](src/app/components/pages/consultar-tarefas) | Filtros, paginação, edição, status e exclusão. |
| [pages/editar-tarefa](src/app/components/pages/editar-tarefa) | Edição da tarefa recebida no estado de navegação. |
| [shared/navbar](src/app/components/shared/navbar) | Menu, identificação do usuário e logout. |
| [src/styles.css](src/styles.css) | Importação global do Tailwind CSS. |
| [angular.json](angular.json) | Configurações de desenvolvimento, compilação e testes. |

Os componentes utilizam imports próprios, formulários reativos e Signals para mensagens, dados e estados de interface. As chamadas HTTP estão implementadas diretamente nos componentes. Ainda não há serviços centralizados de autenticação/tarefas nem interceptor para acrescentar o token.

## Telas e rotas

| Rota do Angular | Acesso | Função |
| --- | --- | --- |
| `/` | Público | Redireciona para `/autenticar-usuario`. |
| `/autenticar-usuario` | Público | Autentica uma conta existente. |
| `/criar-usuario` | Público | Cadastra uma conta. |
| `/dashboard` | Protegido | Mostra os indicadores do período. |
| `/cadastrar-tarefa` | Protegido | Cria uma tarefa. |
| `/consultar-tarefas` | Protegido | Consulta e gerencia as tarefas. |
| `/editar-tarefas` | Protegido | Edita a tarefa selecionada na consulta. |

A rota de edição utiliza **`editar-tarefas` no plural**, embora o componente se chame `EditarTarefa`. Ela não recebe um parâmetro `/:id`.

Ao clicar em **Editar**, a consulta navega com `state: { tarefa }`. A edição recupera o objeto pelo estado do Router ou por `history.state`. Acessar essa URL sem uma tarefa no estado exibe a orientação para voltar à consulta e selecionar um registro.

O projeto não declara uma rota curinga `**` para páginas inexistentes.

## Autenticação e sessão

### Fluxo de entrada

1. O usuário informa e-mail e senha no formulário.
2. O Angular envia `POST /api/v1/usuario/autenticar` para a porta `8082`.
3. A API busca o usuário, calcula o hash da senha recebida e compara com o valor armazenado.
4. Quando as credenciais são aceitas, a resposta inclui os dados públicos do usuário e `accessToken`.
5. O Angular armazena a resposta serializada em `sessionStorage`, na chave `usuario`.
6. A aplicação redireciona o navegador para `/dashboard`.
7. As chamadas à API de tarefas enviam `Authorization: Bearer <accessToken>`.

O token emitido utiliza assinatura `HS256`, e-mail no claim `sub`, perfil no claim `role`, instante de emissão `iat` e expiração `exp`. A configuração atual de `jwt.expiration` é `3600000` milissegundos, equivalente a uma hora.

### O que o guard verifica

O [authGuard](src/app/guards/auth.guard.ts) lê a chave `usuario`, verifica se existe um `accessToken` com três partes, decodifica o payload e exige um `exp` numérico, finito e posterior ao horário atual. Dados ausentes, inválidos ou expirados resultam em redirecionamento para o login.

Essa verificação local controla a navegação. A assinatura é validada no back-end: o `JwtDecoder` da API de tarefas verifica assinatura, expiração, algoritmo `HS256` e presença de `sub`, `iat` e `exp`.

Há também um listener de `pageshow` que revalida a sessão quando o navegador restaura o `/dashboard` a partir do cache de navegação. Não existe um temporizador global que encerre a tela exatamente no instante da expiração.

### Duração da sessão e logout

O `sessionStorage` mantém os dados durante a sessão da aba e permite sobreviver a recarregamentos. O comportamento entre abas é próprio desse armazenamento; a aplicação não implementa sincronização de login ou logout entre elas.

Ao confirmar a saída, a navbar remove a chave `usuario` e redireciona para `/`. Não há endpoint de logout ou revogação de tokens: a saída encerra a sessão local, e o token emitido mantém sua validade no servidor até expirar.

Também não há refresh token nem renovação automática. Quando o token expira durante o uso, a API pode responder `401`; o front-end ainda não possui um interceptor global para tratar esse caso e conduzir todas as telas ao login.

## Regras de usuários e tarefas

### Cadastro e autenticação de usuários

| Campo/regra | Front-end | API de autenticação |
| --- | --- | --- |
| Nome | Obrigatório, mínimo de 6 caracteres no cadastro. | Não pode estar em branco; de 6 a 150 caracteres. |
| E-mail | Obrigatório e validado com `Validators.email`. | Não pode estar em branco, deve ser válido e não pode estar cadastrado. |
| Senha | Obrigatória, mínimo de 8 caracteres, maiúscula, minúscula, número, símbolo/pontuação e sem espaços. | Exige a mesma composição geral por Bean Validation. |
| Perfil | Apresenta o valor retornado pela API. | O cadastro associa automaticamente o perfil `Operador`. |
| E-mail repetido | Apresenta a mensagem recebida. | Retorna `409 Conflict`; o banco também define o e-mail como único. |

O serviço cria o perfil `Operador` se ele ainda não existir. Não é necessário cadastrar esse perfil manualmente para criar a primeira conta.

A regex do front-end usa `A-Z` e `a-z` para as letras; a regex Java usa categorias Unicode para maiúsculas e minúsculas. Esses critérios podem divergir para senhas que dependam exclusivamente de letras fora desses intervalos ASCII.

A senha é armazenada pela API como hash SHA-256 em hexadecimal. O front-end envia a senha no corpo da requisição e guarda somente a resposta de autenticação, que não contém o hash.

O cadastro de conta não autentica automaticamente: depois da mensagem de sucesso, utilize a tela de login.

### Dados e classificação das tarefas

| Campo | Regra atual |
| --- | --- |
| `id` | UUID gerado pelo back-end. É usado nas operações de edição, status e exclusão. |
| `nome` | Obrigatório no formulário; coluna com limite de 150 caracteres e `nullable = false`. |
| `data` | Obrigatória; enviada no formato `AAAA-MM-DD` e representada por `LocalDate`. |
| `hora` | Obrigatória; o formulário envia `HH:mm` e o back-end utiliza `LocalTime`. |
| `categoria` | Deve corresponder exatamente a um valor do enum `Categoria`. |
| `prioridade` | Deve corresponder exatamente a um valor do enum `Prioridade`. |
| `usuario` | E-mail lido da sessão e enviado no cadastro e na edição; coluna com limite de 50 caracteres. |
| `finalizado` | Começa como `false`; é alterado pela operação `PATCH`. |

| Classificação | Valores aceitos pela API |
| --- | --- |
| Categorias | `TRABALHO`, `ESTUDO`, `LAZER`, `FAMILIA`, `SAUDE`, `VIAGENS`, `OUTROS` |
| Prioridades | `BAIXA`, `MEDIA`, `ALTA` |

Os valores enviados não possuem acentos e respeitam letras maiúsculas. O serviço converte as strings usando `Enum.valueOf`.

A API de tarefas não utiliza `@Valid` ou anotações de validação no `TarefaRequest`. A obrigatoriedade dos formulários e as restrições da entidade/banco não formam uma validação de entrada completa. O front-end também não aplica atualmente todos os limites de comprimento do banco.

Não há regra que impeça datas passadas, tarefas com o mesmo nome ou múltiplas tarefas no mesmo horário.

### Edição, conclusão e exclusão

- O `PUT` substitui nome, data, hora, categoria, prioridade e usuário. O estado `finalizado` existente é mantido.
- O `PATCH` recebe um booleano JSON: `true` para finalizar ou `false` para marcar como pendente.
- Finalizar uma tarefa mantém o registro e permite reabri-lo posteriormente.
- O `DELETE` realiza **exclusão física** com `repository.delete`. Não há lixeira nem restauração.
- A interface pede confirmação antes de excluir.
- Após excluir ou alterar a situação, a consulta recarrega a página de resultados.
- Se a exclusão remover o último item de uma página posterior à primeira, a interface solicita a página anterior.
- Após cadastrar, o formulário mantém os valores preenchidos. Um novo envio pode criar outro registro.

### Identificação do usuário e autorização

O e-mail da sessão preenche `usuario` no corpo do cadastro e da edição. Entretanto, os métodos do serviço não confrontam esse valor com o `sub` do token.

A consulta do repositório aplica somente o período de datas. Edição, finalização e exclusão localizam registros pelo UUID, sem condição de proprietário. Assim, um usuário autenticado pode operar sobre tarefas de outros usuários. O perfil `Operador` aparece na sessão e no token, mas não há regras de permissão por perfil nessas operações.

Para oferecer agendas privadas, será necessário impor o vínculo com o usuário autenticado no servidor e aplicar essa condição a todas as operações.

## Consulta paginada e dashboard

### Consulta de tarefas

A tela exige as duas datas e verifica se `dataInicio <= dataFim`. A API repete essa regra e utiliza `BETWEEN`, incluindo as datas inicial e final.

| Parâmetro | Uso |
| --- | --- |
| `dataInicio` | Início do período, em `AAAA-MM-DD`. |
| `dataFim` | Fim do período, em `AAAA-MM-DD`. |
| `pagina` | Índice iniciado em zero; padrão da API: `0`. |
| `tamanho` | Quantidade de registros; padrão da API: `10`; máximo: `25`. |

O `PageRequest` exige página não negativa e tamanho maior que zero. A consulta do repositório ordena por data crescente e depois por hora crescente; não há critério adicional de desempate.

A interface usa páginas de **10 registros** e apresenta o número da página começando em 1. O corpo da API é um objeto paginado com `content` e metadados. Uma pesquisa vazia mantém esse formato, com `content: []`.

### Cálculo dos indicadores

Ao abrir o dashboard, o front-end preenche o período com o primeiro e o último dia do mês atual, calculados pelo navegador, e inicia a consulta.

Para montar o resumo, ele solicita páginas de **25 registros**, percorre sequencialmente todas as páginas com RxJS `expand` e reúne os resultados com `reduce`.

| Indicador | Cálculo no Angular |
| --- | --- |
| Total | Quantidade de tarefas recebidas em todas as páginas do período. |
| Finalizadas | Quantidade com `finalizado = true`. |
| Pendentes | Total menos finalizadas. |
| Por prioridade | Contagem para cada prioridade conhecida. |
| Por categoria | Contagem para cada categoria conhecida. |
| Barras percentuais | `quantidade / total * 100`; se o total for zero, o percentual é zero. |

Não há endpoint específico de estatísticas: os indicadores são calculados no navegador a partir das tarefas consultadas. Como a consulta ainda não filtra pelo usuário, o resumo também considera os registros compartilhados retornados pela API.

## Contrato das APIs

### Autenticação

Base local: `http://localhost:8082/api/v1/usuario`.

| Método | Caminho | Entrada | Sucesso |
| --- | --- | --- | --- |
| `POST` | `/criar` | `nome`, `email`, `senha` | `201 Created`, com dados públicos do cadastro. |
| `POST` | `/autenticar` | `email`, `senha` | `200 OK`, com dados do usuário e `accessToken`. |

Exemplo de corpo para criar uma conta, com dados fictícios:

```json
{
  "nome": "Ana Souza",
  "email": "ana@example.com",
  "senha": "Agenda123!"
}
```

A resposta de cadastro contém `mensagem`, `usuarioId`, `nome`, `email`, `perfil` e `dataHoraCadastro`.

Exemplo de corpo para autenticar:

```json
{
  "email": "ana@example.com",
  "senha": "Agenda123!"
}
```

Exemplo ilustrativo da resposta de login:

```json
{
  "mensagem": "Usuário autenticado com sucesso.",
  "usuarioId": 1,
  "nome": "Ana Souza",
  "email": "ana@example.com",
  "perfil": "Operador",
  "dataHoraAcesso": "2027-01-15T09:00:00",
  "accessToken": "TOKEN_JWT_RETORNADO_PELA_API"
}
```

O texto do exemplo em `accessToken` é um marcador, não um token utilizável.

### Tarefas

Base local: `http://localhost:8083/api/v1/tarefas`. Todas as operações abaixo exigem o cabeçalho:

```http
Authorization: Bearer SEU_TOKEN_JWT
```

| Método | Caminho | Função | Sucesso |
| --- | --- | --- | --- |
| `POST` | `/api/v1/tarefas` | Cadastrar | `201`, com `TarefaResponse`. |
| `GET` | `/api/v1/tarefas` | Consultar por período e paginação | `200`, com página de tarefas. |
| `PUT` | `/api/v1/tarefas/{id}` | Atualizar os dados pelo UUID | `200`, com tarefa atualizada. |
| `PATCH` | `/api/v1/tarefas/{id}` | Alterar `finalizado` | `200`, com tarefa atualizada. |
| `DELETE` | `/api/v1/tarefas/{id}` | Excluir fisicamente | `200`, com os dados da tarefa removida. |

Não há `GET /api/v1/tarefas/{id}` implementado. A tela de edição recebe os dados da consulta pelo estado de navegação.

#### Cadastro e edição

O mesmo formato de corpo é utilizado no `POST` e no `PUT`:

```json
{
  "nome": "Revisar projeto Java",
  "data": "2027-01-15",
  "hora": "19:30",
  "categoria": "ESTUDO",
  "prioridade": "ALTA",
  "usuario": "ana@example.com"
}
```

O UUID é informado na URL da edição. O campo `finalizado` não faz parte do `TarefaRequest`; o cadastro o define como `false`.

Exemplo ilustrativo de `TarefaResponse`:

```json
{
  "id": "0e10a567-8a26-4fd2-922a-f791a9e0c445",
  "nome": "Revisar projeto Java",
  "data": "2027-01-15",
  "hora": "19:30:00",
  "prioridade": "ALTA",
  "categoria": "ESTUDO",
  "usuario": "ana@example.com",
  "finalizado": false
}
```

#### Consulta

Exemplo de chamada em Bash; substitua `SEU_TOKEN_JWT` pelo token obtido no login:

```bash
curl -i 'http://localhost:8083/api/v1/tarefas?dataInicio=2027-01-01&dataFim=2027-01-31&pagina=0&tamanho=10' \
  -H 'Authorization: Bearer SEU_TOKEN_JWT'
```

Trecho ilustrativo da resposta paginada, com os campos relevantes para a interface:

```json
{
  "content": [
    {
      "id": "0e10a567-8a26-4fd2-922a-f791a9e0c445",
      "nome": "Revisar projeto Java",
      "data": "2027-01-15",
      "hora": "19:30:00",
      "prioridade": "ALTA",
      "categoria": "ESTUDO",
      "usuario": "ana@example.com",
      "finalizado": false
    }
  ],
  "number": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1,
  "first": true,
  "last": true
}
```

A serialização de `Page` pode incluir outros metadados além desse trecho.

#### Alteração de situação

Para finalizar, envie um booleano JSON como corpo de `PATCH /api/v1/tarefas/{id}`:

```json
true
```

Para reabrir, envie `false`. O corpo é o próprio booleano; o controller não recebe um objeto `{ "finalizado": true }`.

### Erros e mensagens

| Origem/situação | Comportamento atual |
| --- | --- |
| Autenticação: e-mail já cadastrado | `409`, objeto com `tipo` e `mensagem`. |
| Autenticação: credenciais incorretas | `401`, objeto com `tipo` e `mensagem`. |
| Autenticação: violação de Bean Validation | `400`, array de objetos com `tipo` e `mensagem`. |
| Tarefas: token ausente, inválido ou expirado | Rejeição pelo Spring Security; não pressupor um corpo `{ mensagem }`. |
| Tarefas: exceção capturada pelo controller | `500`, com `e.getMessage()` como texto. |
| Tarefas: UUID inexistente em edição, status ou exclusão | O serviço lança exceção, que o controller converte em `500`. |
| Tarefas: entrada rejeitada antes de executar o método | Resposta do framework, como `400` para formato inválido de data ou UUID. |

Exemplo de erro de negócio da autenticação:

```json
{
  "tipo": "email",
  "mensagem": "O email informado já está cadastrado. Tente outro."
}
```

Exemplo de formato para erros de validação:

```json
[
  {
    "tipo": "nome",
    "mensagem": "O nome do usuário deve ter de 6 a 150 caracteres."
  }
]
```

Os componentes de login e criação de conta procuram `e.error.mensagem`. Esse acesso não contempla diretamente o array retornado em erros de validação.

A consulta, a edição e o dashboard de tarefas procuram uma mensagem estruturada e utilizam um texto genérico quando ela não existe. O cadastro de tarefa apresenta uma mensagem genérica de falha. A padronização dos erros das duas APIs e do cliente permanece como melhoria.

## Bancos de dados e persistência

### Visão geral

| Serviço responsável | Banco | Conteúdo | Acesso pela máquina |
| --- | --- | --- | --- |
| `api-autenticacao` | MySQL 8.4 — `bd-autenticacao` | Usuários, hashes de senha e perfis. | `localhost:3307` |
| `api-tarefas` | PostgreSQL 16 — `bd-tarefas` | Tarefas e seus dados de classificação/situação. | `localhost:5435` |

O front-end guarda a sessão de acesso no navegador. Os dados persistentes de usuários e tarefas ficam nos bancos mantidos pelas APIs.

As duas APIs possuem `spring.jpa.hibernate.ddl-auto: update`: o Hibernate cria ou atualiza a estrutura conforme os mapeamentos de entidade ao iniciar com uma conexão válida. Não há necessidade de executar manualmente um `schema.sql` para o fluxo descrito aqui.

As tabelas abaixo apresentam os **mapeamentos do código**, não um DDL extraído de uma instância do banco. Estruturas auxiliares de geração de IDs podem ser criadas pelo Hibernate.

### MySQL: usuários e perfis

| Entidade/tabela | Campo | Mapeamento e restrições |
| --- | --- | --- |
| `Perfil` / `perfis` | `id` | `Integer`, chave primária, geração `AUTO`. |
| `Perfil` / `perfis` | `nome` | String de até 25 caracteres, obrigatória e única. |
| `Usuario` / `usuarios` | `id` | `Integer`, chave primária, geração `AUTO`. |
| `Usuario` / `usuarios` | `nome` | String de até 150 caracteres, obrigatória. |
| `Usuario` / `usuarios` | `email` | String de até 100 caracteres, obrigatória e única. |
| `Usuario` / `usuarios` | `senha` | String de até 100 caracteres, obrigatória; recebe o hash SHA-256. |
| `Usuario` / `usuarios` | `perfil_id` | Associação obrigatória `ManyToOne` com `Perfil`. |

Um perfil pode ser associado a vários usuários; cada usuário possui um perfil. O cadastro público atribui `Operador`.

Os campos `dataHoraCadastro` e `dataHoraAcesso` das respostas são preenchidos com o horário da operação no serviço. As entidades atuais não possuem colunas para persistir esses dois valores como histórico de auditoria.

O projeto de autenticação também possui uma configuração H2 em memória no perfil `test`, utilizada pelos testes. O banco da execução padrão e do Compose é MySQL.

### PostgreSQL: tarefas

| Campo de `Tarefa` / tabela `tarefas` | Mapeamento e restrições |
| --- | --- |
| `id` | `UUID`, chave primária, geração `GenerationType.UUID`. |
| `nome` | String de até 150 caracteres, obrigatória. |
| `data` | `LocalDate`, obrigatória. |
| `hora` | `LocalTime`, obrigatória. |
| `prioridade` | Enum persistido como string, até 20 caracteres, obrigatório. |
| `categoria` | Enum persistido como string, até 10 caracteres, obrigatório. |
| `usuario` | String de até 50 caracteres, obrigatória. |
| `finalizado` | Booleano obrigatório. |

Não existe uma chave estrangeira entre `tarefas.usuario` e `usuarios.email`. Os registros ficam em bancos distintos e o vínculo atual é um texto enviado no corpo da requisição.

Também não há no código uma restrição de unicidade para nome/data/hora das tarefas. O limite de `usuario` é menor que o limite de e-mail no cadastro de contas: e-mails acima de 50 caracteres exigem alinhamento entre os modelos antes de serem utilizados nesse campo.

### Persistência com Docker

| Projeto Compose | Volume | Conteúdo |
| --- | --- | --- |
| `api-autenticacao` | `mysql_data` | Arquivos do MySQL. |
| `api-autenticacao` | `phpmyadmin_sessions` | Sessões do phpMyAdmin. |
| `api-tarefas` | `postgres_data` | Arquivos do PostgreSQL. |
| `api-tarefas` | `pgadmin_data` | Configurações do pgAdmin. |

Cada Compose possui rede própria com driver `bridge`: `autenticacao_network` e `tarefas_network`. O navegador acessa as portas publicadas na máquina, portanto a integração atual não depende de uma rede Docker compartilhada entre as duas APIs.

## Como executar o sistema

### 1. Pré-requisitos

- Git.
- Node.js compatível com Angular 21: por exemplo, **22.12 ou superior dentro da linha 22**, ou **24.x**. Consulte a [matriz oficial de compatibilidade](https://angular.dev/reference/versions).
- npm; o projeto declara a versão `11.21.2` em `packageManager`.
- Docker em execução e Docker Compose.
- Acesso à internet para baixar os pacotes, imagens e dependências da compilação.

O fluxo principal executa as APIs em contêineres, cujos Dockerfiles utilizam Java 21. Um JDK instalado na máquina é necessário se você optar por executar as APIs fora do Docker.

### 2. Clonar os três repositórios

Execute os comandos em uma pasta de trabalho. Eles criam os três projetos como diretórios irmãos:

```bash
git clone https://github.com/Safforcks/web-agenda.git
git clone https://github.com/Safforcks/api-autenticacao.git
git clone https://github.com/Safforcks/api-tarefas.git
cd web-agenda
```

Se já possuir os projetos, utilize suas cópias locais e ajuste os caminhos dos comandos conforme a organização das pastas.

### 3. Subir as APIs e os bancos

A partir da pasta `web-agenda`:

```bash
docker compose -f ../api-autenticacao/docker-compose.yml up -d --build
docker compose -f ../api-tarefas/docker-compose.yml up -d --build
```

Esses dois comandos iniciam **seis serviços ao todo**:

| Projeto | Serviços |
| --- | --- |
| Autenticação | MySQL, API Java e phpMyAdmin. |
| Tarefas | PostgreSQL, API Java e pgAdmin. |

Os serviços das APIs dependem do banco correspondente estar saudável. Os health checks de banco verificam disponibilidade; após isso, ainda é necessário aguardar a inicialização do Spring e a atualização do esquema pelo Hibernate.

Verifique os estados e os logs:

```bash
docker compose -f ../api-autenticacao/docker-compose.yml ps
docker compose -f ../api-tarefas/docker-compose.yml ps
docker compose -f ../api-autenticacao/docker-compose.yml logs --tail=80 api
docker compose -f ../api-tarefas/docker-compose.yml logs --tail=80 api
```

A API de autenticação executa `mvn package` no build da imagem, incluindo seus testes. O Dockerfile da API de tarefas usa `-DskipTests`. A criação de uma imagem não comprova, por si só, o funcionamento integrado das telas.

### 4. Instalar e iniciar o Angular

Ainda na pasta `web-agenda`:

```bash
node --version
npm --version
npm ci
npm start
```

Abra [http://localhost:4200](http://localhost:4200). Não é necessário instalar o Angular CLI globalmente para executar esses scripts.

Utilize a opção **Criar conta**, registre um usuário e faça login. Não há uma conta padrão de aplicação definida pelo fluxo de cadastro; o perfil `Operador` é criado automaticamente quando necessário.

### Endereços locais

| Recurso | Endereço/porta |
| --- | --- |
| Front-end | [http://localhost:4200](http://localhost:4200) |
| API de autenticação | `http://localhost:8082/api/v1/usuario` |
| Swagger da autenticação | [http://localhost:8082/swagger-ui/index.html](http://localhost:8082/swagger-ui/index.html) |
| OpenAPI da autenticação | [http://localhost:8082/v3/api-docs](http://localhost:8082/v3/api-docs) |
| API de tarefas | `http://localhost:8083/api/v1/tarefas` |
| Swagger de tarefas | [http://localhost:8083/swagger-ui/index.html](http://localhost:8083/swagger-ui/index.html) |
| OpenAPI de tarefas | [http://localhost:8083/v3/api-docs](http://localhost:8083/v3/api-docs) |
| phpMyAdmin | [http://localhost:5053](http://localhost:5053) |
| pgAdmin | [http://localhost:5054](http://localhost:5054) |
| MySQL publicado | `localhost:3307` |
| PostgreSQL publicado | `localhost:5435` |

A interface Swagger da API de tarefas é liberada pelo Spring Security, mas os endpoints de tarefas continuam exigindo token. O `SwaggerConfig` atual define os metadados da API sem declarar um esquema Bearer explicitamente. Para testar as operações protegidas, utilize o Angular ou uma ferramenta HTTP com o cabeçalho `Authorization`; a configuração de autorização na interface Swagger permanece como melhoria.

### Acessar os bancos

As configurações versionadas usam as credenciais locais de desenvolvimento `software` / `software` para os usuários dos bancos.

| Origem da conexão | Host e porta | Banco |
| --- | --- | --- |
| Ferramenta MySQL na máquina | `localhost:3307` | `bd-autenticacao` |
| API de autenticação dentro do Compose | `mysql:3306` | `bd-autenticacao` |
| phpMyAdmin dentro do Compose | `mysql:3306` | `bd-autenticacao` |
| Ferramenta PostgreSQL na máquina | `localhost:5435` | `bd-tarefas` |
| API de tarefas dentro do Compose | `postgres:5432` | `bd-tarefas` |
| pgAdmin dentro do Compose | `postgres:5432` | `bd-tarefas` |

O phpMyAdmin já recebe a configuração de conexão pelo Compose. Para entrar no pgAdmin, utilize `admin@software.com` e senha `software`; depois registre o PostgreSQL com host `postgres`, porta `5432`, banco `bd-tarefas`, usuário `software` e senha `software`.

Os Compose substituem as URLs JDBC para utilizar os nomes dos serviços dentro dos contêineres. Nos arquivos `application.yaml`, as URLs padrão usam `localhost` e as portas publicadas para execução das APIs diretamente na máquina.

### Executar as APIs fora do Docker

Como alternativa de desenvolvimento, inicie somente a infraestrutura de cada projeto:

```bash
docker compose -f ../api-autenticacao/docker-compose.yml up -d mysql phpmyadmin
docker compose -f ../api-tarefas/docker-compose.yml up -d postgres pgadmin
```

Com JDK 21 disponível, abra um terminal na pasta de cada API e execute:

```bash
./mvnw spring-boot:run
```

No Windows/PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

Em Linux/macOS, se o Wrapper não tiver permissão de execução, utilize `chmod +x mvnw`.

Escolha uma forma de executar cada API. Se o serviço `api` de um Compose já estiver rodando, pare-o com `docker compose -f <arquivo-compose> stop api` antes de abrir outro processo na mesma porta.

### Encerrar o ambiente

Use `Ctrl+C` no terminal do Angular e, a partir de `web-agenda`:

```bash
docker compose -f ../api-autenticacao/docker-compose.yml down
docker compose -f ../api-tarefas/docker-compose.yml down
```

Os volumes nomeados são preservados por esses comandos. A opção `down -v` remove os volumes e apaga os dados persistidos correspondentes; reserve-a para reiniciar deliberadamente um ambiente de desenvolvimento.

## Configuração da integração

### URLs das APIs

As URLs estão escritas diretamente nos componentes:

| Endereço base | Arquivos que o utilizam |
| --- | --- |
| `http://localhost:8082/api/v1/usuario` | `autenticar-usuario.ts` e `criar-usuario.ts`. |
| `http://localhost:8083/api/v1/tarefas` | `cadastrar-tarefa.ts`, `consultar-tarefas.ts`, `editar-tarefa.ts` e `dashboard.ts`. |

Não há arquivos `environment.ts` ou configuração de proxy versionados no projeto atual. Definir uma variável de ambiente no terminal não substitui essas strings automaticamente.

Para localizar os pontos de integração:

```bash
rg 'localhost:8082|localhost:8083' src/app
```

Caso utilize outro host ou publique a aplicação, ajuste esses endereços e gere um novo build. No navegador de outra pessoa, `localhost` aponta para a máquina dessa pessoa.

### CORS e origem do navegador

As duas APIs possuem `CorsConfig` e propriedade `cors.enable` apontando para o front-end local na porta `4200`. A API de tarefas também habilita a integração de CORS no Spring Security e inclui `PATCH` entre os métodos permitidos.

Alterar protocolo, host ou porta do front-end exige revisar as origens permitidas. Por exemplo, `localhost` e `127.0.0.1` são hosts diferentes para essa finalidade.

O cadastro e o login usam requisições sem Bearer token. As chamadas de tarefas acrescentam `Authorization` manualmente em cada componente.

### Chave JWT

As duas APIs precisam utilizar o mesmo valor de `jwt.secret`, pois uma assina os tokens e a outra os valida. Os arquivos analisados estão alinhados nesse ponto.

Essa configuração pertence aos serviços Java. Não coloque a chave de assinatura no Angular. Os Compose atuais não possuem um mecanismo compartilhado de segredo entre os projetos: qualquer mudança precisa ser aplicada de forma consistente nas duas APIs.

## Scripts, build e publicação

| Comando | Função |
| --- | --- |
| `npm start` | Executa `ng serve` para desenvolvimento. |
| `npm run build` | Compila a aplicação; a configuração padrão de build é `production`. |
| `npm run watch` | Recompila em modo de observação com configuração `development`. |
| `npm test` | Executa os testes pelo builder configurado no Angular. |
| `npm run ng -- <comando>` | Executa um comando do CLI local, por exemplo `npm run ng -- version`. |

Para gerar os arquivos de publicação:

```bash
npm run build
```

O projeto utiliza o builder `@angular/build:application`; sem personalização de `outputPath`, os arquivos para o navegador seguem a estrutura padrão `dist/web-agenda/browser/`.

A hospedagem precisa encaminhar rotas da aplicação, como `/dashboard` e `/consultar-tarefas`, para `index.html`. Isso é especialmente relevante porque parte da navegação usa `href` e `window.location`, que fazem uma nova carga da página. Consulte a [documentação de publicação do Angular](https://angular.dev/tools/cli/deployment).

Antes de publicar, configure os endereços públicos das APIs, suas origens CORS e os parâmetros dos servidores. O repositório do front-end não possui Dockerfile, Compose ou pipeline de implantação versionado no estado analisado.

## Testes e roteiro de verificação

### Testes existentes

O arquivo [app.spec.ts](src/app/app.spec.ts) contém dois testes iniciais: criação do componente raiz e busca pelo texto `Hello, web-agenda` em um `h1`.

O segundo teste ainda corresponde ao template inicial do Angular. O [app.html](src/app/app.html) atual contém `router-outlet`, portanto essa expectativa precisa ser revisada para representar a aplicação. Não há testes específicos de guard, integração HTTP ou fluxo completo versionados no front-end.

Para executar a suíte:

```bash
npm test
```

Ou, para uma execução sem observação:

```bash
npm test -- --watch=false
```

A API de autenticação possui testes com MockMvc e H2 para cadastro, e-mail repetido, senha fraca, autenticação e credenciais inválidas. Esses testes não substituem a verificação do navegador com as duas APIs em execução.

### Roteiro manual sugerido

1. Com as duas APIs e o Angular em execução, crie uma conta com nome válido, e-mail e senha que atendam às regras.
2. Tente cadastrar o mesmo e-mail novamente e confira a mensagem de conflito.
3. Faça login e confirme a abertura do dashboard e a identificação na navbar.
4. Cadastre tarefas com prioridades, categorias, datas e horários diferentes.
5. Pesquise um período que inclua essas tarefas e confira a ordenação por data/hora.
6. Com mais de 10 registros no período, navegue pelas páginas e confira o total.
7. Edite uma tarefa a partir da consulta e confirme os dados após pesquisar novamente.
8. Finalize uma tarefa, marque-a como pendente e confira as mudanças na tabela.
9. Exclua uma tarefa após confirmar a ação e confira sua remoção.
10. Consulte o mesmo período no dashboard; com mais de 25 registros, confira se o total inclui todas as páginas.
11. Faça logout e tente abrir diretamente uma rota protegida: a navegação deve ir para o login.
12. Verifique o comportamento de uma sessão expirada e o retorno da API para um token inválido.

A consulta e o dashboard devem refletir o escopo compartilhado atual. A expectativa de que cada conta veja somente suas tarefas depende da implementação das regras de propriedade no back-end.

## Problemas comuns

| Sintoma | Verificação e orientação |
| --- | --- |
| Front-end abre, mas login ou cadastro não funcionam | Confira se a API de autenticação está pronta na porta `8082` e consulte seus logs. |
| Login funciona, mas tarefas não carregam | Confira a API na porta `8083`, o cabeçalho Bearer, a validade do token e o alinhamento de `jwt.secret`. |
| Navegador informa erro de CORS | Revise a origem permitida nas duas APIs, inclusive host e porta usados para abrir o Angular. |
| Porta ocupada ao iniciar o Compose | Confira `3307`, `5435`, `5053`, `5054`, `8082` e `8083`; outros projetos podem estar utilizando essas portas. |
| API em contêiner não conecta ao banco | Dentro do Compose, use o nome do serviço e a porta interna; confira variáveis e saúde do banco. |
| pgAdmin não conecta ao PostgreSQL | No cadastro do servidor, utilize `postgres:5432`, não `localhost:5435`. |
| Rota protegida retorna ao login | Confira a chave `usuario` no `sessionStorage` e a expiração do token. |
| Edição aberta diretamente não encontra tarefa | Abra a consulta e clique em **Editar**, para enviar o objeto pelo estado de navegação. |
| A API retorna erro, mas a mensagem detalhada não aparece | Há diferenças entre objeto, array e texto nas respostas de erro; os componentes não tratam todos os formatos. |
| Consulta com tamanho acima de 25 falha | O serviço limita o número de registros por página; a consulta usa 10 e o dashboard usa 25. |
| Uma tarefa de outro usuário aparece | A consulta atual filtra por período e não aplica filtro por usuário. |
| Atualizar uma rota publicada retorna 404 | Configure o fallback da hospedagem para `index.html`. |
| Teste espera `Hello, web-agenda` | A expectativa inicial de `app.spec.ts` não foi adaptada ao template atual. |
| `npm ci` falha | Confira Node/npm, acesso ao registry e consistência entre `package.json` e `package-lock.json`; preserve o lockfile para instalação reproduzível. |

## Limitações e próximos passos

Os itens abaixo são propostas de evolução:

- [ ] Implementar autorização por proprietário em todas as operações da API de tarefas, obtendo a identidade do JWT no servidor.
- [ ] Centralizar chamadas HTTP e URLs das APIs em serviços/configurações do Angular.
- [ ] Criar um interceptor para envio do Bearer token e tratamento uniforme de `401`.
- [ ] Padronizar os corpos de erro das APIs e a apresentação das mensagens no front-end.
- [ ] Declarar o esquema Bearer na especificação OpenAPI para facilitar os testes autenticados pelo Swagger.
- [ ] Adicionar validação de entrada à API de tarefas e alinhar os limites entre formulários, DTOs e entidades.
- [ ] Alinhar o comprimento de `usuario` nas tarefas ao campo de identidade utilizado.
- [ ] Avaliar evolução do armazenamento de senhas para uma função própria de derivação de senha.
- [ ] Externalizar e coordenar credenciais e chave de assinatura nos ambientes.
- [ ] Definir uma rota de edição com ID e suporte no back-end para recuperar a tarefa diretamente.
- [ ] Adicionar uma rota para páginas inexistentes.
- [ ] Atualizar os testes iniciais e cobrir sessão, guard, paginação e operações de tarefas.
- [ ] Avaliar um endpoint de resumo para evitar carregar todas as tarefas no navegador em períodos extensos.
- [ ] Adotar migrações versionadas para evolução controlada dos bancos.

## Diagramas do projeto

Os diagramas que já acompanhavam o repositório foram preservados abaixo. Para os detalhes de regras e contratos implementados, consulte também os arquivos de código relacionados na seção seguinte.

<img width="1536" height="1024" alt="c48005aa-4e01-424f-8e86-e22585fdde55" src="https://github.com/user-attachments/assets/3d1fd7b6-9da4-4f92-b812-78bef2b9ce8d" />
<img width="1024" height="1536" alt="be415b4f-9729-4824-93b3-179f50c7bc6e" src="https://github.com/user-attachments/assets/a75b9d94-5a6b-4117-a207-357b957cc0f1" />
<img width="1536" height="1024" alt="556a4e49-a769-4fc3-976b-f12d9ecdc0cc" src="https://github.com/user-attachments/assets/2e66c721-85db-43bb-98be-e8f7d3a3971c" />


## Fontes e referências

### Código-fonte utilizado

| Assunto | Fonte |
| --- | --- |
| Dependências e versões do front-end | [package.json](package.json), [package-lock.json](package-lock.json) e [angular.json](angular.json). |
| Rotas e autenticação local | [app.routes.ts](src/app/app.routes.ts) e [auth.guard.ts](src/app/guards/auth.guard.ts). |
| Login e cadastro de conta | [autenticar-usuario.ts](src/app/components/pages/autenticar-usuario/autenticar-usuario.ts) e [criar-usuario.ts](src/app/components/pages/criar-usuario/criar-usuario.ts). |
| Consulta e paginação | [consultar-tarefas.ts](src/app/components/pages/consultar-tarefas/consultar-tarefas.ts). |
| Indicadores do dashboard | [dashboard.ts](src/app/components/pages/dashboard/dashboard.ts). |
| Cadastro e edição de tarefas | [cadastrar-tarefa.ts](src/app/components/pages/cadastrar-tarefa/cadastrar-tarefa.ts) e [editar-tarefa.ts](src/app/components/pages/editar-tarefa/editar-tarefa.ts). |
| Emissão do JWT, perfil e hash de senha | [UsuarioService.java](https://github.com/Safforcks/api-autenticacao/blob/main/src/main/java/br/com/software/api_autenticacao/services/UsuarioService.java). |
| Usuários e perfis no MySQL | [Entidades da autenticação](https://github.com/Safforcks/api-autenticacao/tree/main/src/main/java/br/com/software/api_autenticacao/entities). |
| Validação e erros de autenticação | [DTOs](https://github.com/Safforcks/api-autenticacao/tree/main/src/main/java/br/com/software/api_autenticacao/dtos) e [GlobalExceptionHandler.java](https://github.com/Safforcks/api-autenticacao/blob/main/src/main/java/br/com/software/api_autenticacao/handlers/GlobalExceptionHandler.java). |
| Rotas da API de tarefas | [TarefaController.java](https://github.com/Safforcks/api-tarefas/blob/main/src/main/java/br/com/software/api_tarefas/controllers/TarefaController.java). |
| Regras e persistência das tarefas | [TarefaService.java](https://github.com/Safforcks/api-tarefas/blob/main/src/main/java/br/com/software/api_tarefas/services/TarefaService.java), [TarefaRepository.java](https://github.com/Safforcks/api-tarefas/blob/main/src/main/java/br/com/software/api_tarefas/repositories/TarefaRepository.java) e [Tarefa.java](https://github.com/Safforcks/api-tarefas/blob/main/src/main/java/br/com/software/api_tarefas/entities/Tarefa.java). |
| Validação JWT no servidor | [SecurityConfig.java](https://github.com/Safforcks/api-tarefas/blob/main/src/main/java/br/com/software/api_tarefas/config/SecurityConfig.java). |
| Configuração e infraestrutura da autenticação | [application.yaml](https://github.com/Safforcks/api-autenticacao/blob/main/src/main/resources/application.yaml) e [docker-compose.yml](https://github.com/Safforcks/api-autenticacao/blob/main/docker-compose.yml). |
| Configuração e infraestrutura de tarefas | [application.yaml](https://github.com/Safforcks/api-tarefas/blob/main/src/main/resources/application.yaml) e [docker-compose.yml](https://github.com/Safforcks/api-tarefas/blob/main/docker-compose.yml). |

### Documentação oficial de apoio

- [Angular — compatibilidade com Node.js, TypeScript e RxJS](https://angular.dev/reference/versions).
- [Angular — controle de rotas com guards](https://angular.dev/guide/routing/route-guards).
- [Angular — compilação, publicação e fallback das rotas](https://angular.dev/tools/cli/deployment).
- [npm — instalação com npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- [Spring Security — resource server e JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html).
- [Docker Compose — dependências e health checks](https://docs.docker.com/compose/how-tos/startup-order/).
- [MDN — sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage).

