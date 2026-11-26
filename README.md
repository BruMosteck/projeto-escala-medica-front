<div align="center">

![Escala Médica — Frontend](docs/banner.svg)

# 🏥 EscalaMed — Frontend do Sistema de Escala Médica

**Da escala semanal a uma visão clara do hospital.**

Painel de gestão desenvolvido a partir das consultas R1–R6 do projeto de Banco de Dados 2.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)

[Visão geral](#visao-geral) · [Executar](#executar) · [Relatórios](#relatorios) · [Arquitetura](#arquitetura) · [Backend](https://github.com/BruMosteck/projeto-escala-medica-back)

</div>

<a id="visao-geral"></a>

## 📱 Sobre o projeto

O projeto Escala Médica organiza a escala semanal dos médicos de um hospital. Este repositório apresenta sua camada de visualização: um painel para consultar horas por especialidade, movimento dos prédios, uso da carga semanal, departamentos sem cobertura, plantões noturnos e resumo de cada dia.

**🎯 Pergunta central do sistema**  
*Em qual prédio e departamento o médico X está no dia Y, turno Z?*

O painel R1–R6 complementa essa visão operacional com os relatórios de gestão da semana.

O frontend foi criado com base no código Java da pasta do projeto, nos DTOs de resposta e no **Guia P2 — Banco de Dados, R1 a R6**. Os agregados e as regras da escala permanecem no backend; o navegador apresenta o JSON retornado pela API.

| Repositório | Responsabilidade |
|---|---|
| **[projeto-escala-medica-front](https://github.com/BruMosteck/projeto-escala-medica-front)** | Interface, filtros, visualização dos relatórios e exportação CSV |
| **[projeto-escala-medica-back](https://github.com/BruMosteck/projeto-escala-medica-back)** | API REST, consultas JPQL, regras de negócio e acesso ao SQLite |

> A integração foi implementada para a API Java da pasta P2 fornecida com o projeto. O repositório do backend é o repositório relacionado do grupo; confira se sua cópia contém essa versão da API antes de executar o painel.

## 👨‍💻 Equipe de desenvolvimento

- **Bruno Simcka Mosteck** — [GitHub](https://github.com/BruMosteck)
- **Miguel Freitas Vieira** — [GitHub](https://github.com/DevFreitasMiguel)
- **Henrique Pinheiro Lima** — [GitHub](https://github.com/PinheiroLim)

**Disciplina:** Banco de Dados 2 | **Professor:** Stelvio Barboza

Os nomes e perfis seguem os créditos do repositório do backend. O material de referência do professor está identificado ao final deste documento.

## O que o painel oferece

- Seis relatórios com navegação própria, tabelas e indicadores.
- Gráficos de barras para horas, uso da carga e plantões noturnos.
- Filtros de quantidade de médicos, dia da semana e mínimo de noites.
- Exportação CSV do resultado exibido, com separador `;` e codificação UTF-8.
- Estados de carregamento, resposta vazia e falha de conexão.
- Layout adaptado a computadores e celulares, navegação por teclado e indicação do relatório ativo.
- Servidor local sem dependências externas de execução, com proxy para a API.

> O painel usa os dados retornados pelo backend. Não há dados simulados nem conexão direta do navegador com o arquivo SQLite.

<a id="executar"></a>

## 🚀 Como executar

### 1. Inicie o backend

É necessário **Node.js 22 ou superior** para este repositório. Para a API, use o projeto Java/Maven da pasta P2 fornecida, com `PainelController`, `PainelService`, `PainelRepository` e a base `escala_p2.sqlite`.

Na pasta que contém o `pom.xml` do backend:

```powershell
# Windows
.\mvnw.cmd spring-boot:run
```

```bash
# Linux / macOS
./mvnw spring-boot:run
```

Na versão local analisada, `application.properties` configura a API em **http://localhost:8081**, usando `data/escala_p2.sqlite`. Execute o backend a partir da pasta correta para que esse caminho relativo seja encontrado.

Confira uma resposta antes de abrir o painel:

```bash
curl http://localhost:8081/api/painel/dias
```

### 2. Inicie o frontend

```bash
git clone https://github.com/BruMosteck/projeto-escala-medica-front.git
cd projeto-escala-medica-front
npm start
```

Abra **http://localhost:5173**. Não é necessário executar `npm install`: o projeto utiliza os módulos nativos do Node.js.

### 3. Configuração opcional

Para mudar a porta ou o endereço da API, copie `.env.example` para `.env`:

```powershell
# Windows
Copy-Item .env.example .env
```

```bash
# Linux / macOS
cp .env.example .env
```

```dotenv
PORT=5173
BACKEND_URL=http://localhost:8081
```

Reinicie o frontend após alterar o arquivo. Use o endereço da API sem acrescentar `/api/painel`. O `.env` não deve ser enviado ao GitHub.

<a id="relatorios"></a>

## 📊 Relatórios R1–R6

Todos os caminhos abaixo são relativos a `/api/painel` e usam o método **GET**.

| ID | Relatório | Endpoint | Filtro | O que cada linha representa |
|---|---|---|---|---|
| R1 | Horas por especialidade | `/especialidades` | — | Uma especialidade, inclusive sem plantões |
| R2 | Movimento por prédio | `/predios` | — | Um prédio com seus totais da semana |
| R3 | Ranking de uso da carga | `/ranking-carga` | `limite=5`, de 1 a 36 | Um médico com escala, ordenado pela utilização da carga |
| R4 | Departamentos descobertos | `/departamentos-descobertos` | `dia=7`, obrigatório, de 1 a 7 | Um departamento sem plantão no dia escolhido |
| R5 | Plantonistas noturnos | `/plantonistas-noturnos` | `minimo=2`, inteiro a partir de 1 | Um médico que atingiu o mínimo de noites |
| R6 | Retrato de cada dia | `/dias` | — | Um dos sete dias da semana, inclusive sem escala |

### Como interpretar os números

- **Horas alocadas** são a soma da duração dos turnos, por alocação.
- **Médicos** e **departamentos** são contados por IDs distintos dentro do agrupamento. Um mesmo médico pode aparecer em vários dias ou prédios; somar essas contagens não produz o total de pessoas únicas do hospital.
- **Percentual de carga** = `horasAlocadas ÷ cargaSemanal × 100`, com uma casa decimal, calculado no DTO do backend. O indicador de horas do ranking considera apenas os médicos retornados pelo filtro.
- **Cobertura no R4** significa pelo menos uma alocação em qualquer turno do dia. Não indica cobertura integral dos turnos.
- **Dias da semana**: `1` = segunda-feira e `7` = domingo.

### Conferência com a base da P2

Os exemplos abaixo vêm do guia e servem como referência para a base original. Cadastros e alterações da escala podem mudar os resultados.

| Consulta | Referência do guia |
|---|---|
| R1 | Radiologia: 3 cadastrados, 3 escalados e 108 h |
| R2 | Bloco A: 3 departamentos, 34 plantões, 12 médicos e 210 h |
| R3, `limite=5` | Thiago Bastos lidera com 36 h de 36 h, ou 100,0% |
| R4, `dia=7` | 7 departamentos sem cobertura |
| R5, `minimo=3` | Somente Thiago Bastos, com 3 noites |
| R6 | Segunda-feira: 14 médicos, 6 departamentos e 138 h |

Veja os [contratos da API](docs/API.md) para os campos, exemplos de JSON e critérios de ordenação.

<a id="arquitetura"></a>

## 🏗️ Arquitetura

```mermaid
flowchart TD
    A["Frontend: navegador"] --> B["Servidor local: porta 5173"]
    B --> C["API Spring Boot: porta 8081"]
    C --> D["PainelService e PainelRepository"]
    D --> E["SQLite: escala_p2.sqlite"]
```

O navegador consulta `/api/painel/...` na mesma origem da interface. O servidor Node encaminha esses GETs ao backend configurado e preserva seu status HTTP. Isso evita a necessidade de alterar o CORS do backend durante a execução local.

O proxy permite somente as seis rotas de leitura do painel. Cadastros de médicos, prédios, departamentos, turnos e alocações ficam fora do escopo desta interface.

### Relação com SQL e JPQL

| Conceito | Aplicação no projeto |
|---|---|
| `LEFT JOIN` | Preserva especialidades e prédios sem plantões em R1 e R2 |
| `COUNT(DISTINCT ...)` | Evita repetir pessoas e departamentos nas contagens |
| `SUM` e `COALESCE` | Soma horas e devolve zero quando não há valores |
| `ORDER BY` e paginação | Ordena o ranking e limita a quantidade de médicos em R3 |
| `NOT EXISTS` | Identifica departamentos sem alocação no dia em R4 |
| `WHERE`, `GROUP BY` e `HAVING` | Filtra o turno Noite, agrupa por médico e aplica o mínimo em R5 |
| Consulta por dia | O service reúne os sete resumos em R6, mantendo dias vazios |

## 📂 Organização dos arquivos

| Caminho | Conteúdo |
|---|---|
| `public/index.html` | Estrutura da interface |
| `public/styles.css` | Identidade visual e responsividade |
| `public/app.js` | Navegação, consultas, estados e apresentação dos dados |
| `public/reports.js` | Definição dos relatórios, validação dos filtros e CSV |
| `server.mjs` | Servidor local e proxy dos GETs |
| `docs/API.md` | Contratos dos relatórios |
| `docs/banner.svg` | Identidade visual do README |
| `tests/server.test.mjs` | Testes de contratos, exportação e encaminhamento HTTP |
| `.github/workflows/validate.yml` | Verificação automática no GitHub Actions |

## ✅ Verificação

```bash
npm run check
npm test
```

Os testes verificam os parâmetros aceitos, a exportação CSV, os arquivos da interface, as seis rotas do proxy, a preservação de erros HTTP e o tratamento de backend indisponível. A integração HTTP automatizada usa um backend de teste; a conferência com Spring Boot e SQLite deve ser feita com a API real em execução.

## Problemas comuns

| Sintoma | Como resolver |
|---|---|
| “API indisponível” | Inicie o backend e confira `BACKEND_URL`. O padrão é a porta 8081 |
| Porta já em uso | Ajuste `PORT` no `.env` e reinicie o frontend |
| Resposta 404 ou 501 em um relatório | Confira a versão do backend e a implementação de R1–R6 |
| Resposta vazia no R4 ou R5 | Pode ser válida: todos os departamentos cobertos ou nenhum médico atingindo o mínimo |
| Interface aberta pelo arquivo HTML não consulta a API | Execute `npm start` e acesse a URL local, em vez de abrir `index.html` diretamente |
| API falha ao iniciar | Confira o banco `data/escala_p2.sqlite`, a pasta de execução e os requisitos Java/Maven |

## Publicação

Este projeto executa localmente com um servidor Node.js. **GitHub Pages não executa `server.mjs`**; publicar apenas a pasta `public/` não disponibiliza a integração com o backend. Uma publicação online requer hospedagem do servidor Node e uma API acessível nesse ambiente.

## Contexto acadêmico e referências

Projeto de **Banco de Dados 2 — ESEG**, relacionado à avaliação P2 e ao painel de gestão da escala médica.

- Guia de estudo **Guia_P2_Banco_de_Dados_R1_a_R6.pdf**, fornecido com o projeto.
- Código da pasta `P2BD2`: `PainelController`, `PainelService`, `PainelRepository`, DTOs e consultas SQLite.
- Material da avaliação do professor **Stelvio Barboza**, referenciado no guia.
- [Repositório do backend](https://github.com/BruMosteck/projeto-escala-medica-back).

A autoria e a licença dos materiais de origem devem ser preservadas. Este repositório não atribui uma licença aos arquivos fornecidos pelo professor.

---

<div align="center">

**Escala Médica** · Interface e banco de dados conectados pela API.

[Frontend](https://github.com/BruMosteck/projeto-escala-medica-front) · [Backend](https://github.com/BruMosteck/projeto-escala-medica-back)

</div>
