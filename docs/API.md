# Contratos do painel

Base local: `http://localhost:8081/api/painel`. O frontend usa o proxy da própria origem; as URLs abaixo descrevem o contrato do backend Java fornecido.

Todas as respostas de sucesso são listas JSON. A ordem da API é preservada pela interface. Exemplos são recortes ilustrativos baseados no guia, não respostas completas de uma execução atual.

## R1 — Especialidades

`GET /especialidades`

```json
[{ "especialidade": "Radiologia", "medicos": 3, "medicosEscalados": 3, "horasAlocadas": 108 }]
```

| Campo | Tipo JSON | Significado |
|---|---|---|
| `especialidade` | string | Nome da especialidade |
| `medicos` | number | Médicos cadastrados |
| `medicosEscalados` | number | Médicos distintos com alocação |
| `horasAlocadas` | number | Soma das horas |

Ordem: horas decrescentes e especialidade crescente. Especialidades sem alocação permanecem na lista.

## R2 — Prédios

`GET /predios`

```json
[{ "predio": "Bloco A", "departamentos": 3, "plantoes": 34, "medicos": 12, "horasAlocadas": 210 }]
```

| Campo | Tipo JSON | Significado |
|---|---|---|
| `predio` | string | Nome do prédio |
| `departamentos` | number | Departamentos distintos, inclusive sem plantões |
| `plantoes` | number | Alocações do prédio |
| `medicos` | number | Médicos distintos escalados no prédio |
| `horasAlocadas` | number | Soma das horas |

Ordem: prédio crescente. Prédios sem alocação permanecem na lista.

## R3 — Ranking de carga

`GET /ranking-carga?limite=5`

`limite`: inteiro de 1 a 36; padrão 5.

```json
[{ "medico": "Thiago Bastos", "especialidade": "Exemplo de especialidade", "regime": "Exemplo de regime", "horasAlocadas": 36, "cargaSemanal": 36, "percentualCarga": 100.0 }]
```

Os textos de especialidade e regime acima são marcadores ilustrativos; o guia confirma o nome, as horas e o percentual do médico.

| Campo | Tipo JSON | Significado |
|---|---|---|
| `medico` | string | Nome do médico |
| `especialidade` | string | Especialidade |
| `regime` | string | Descrição do regime |
| `horasAlocadas` | number | Horas da escala semanal |
| `cargaSemanal` | number | Horas previstas no regime |
| `percentualCarga` | number | Percentual calculado no DTO, com uma casa decimal |

Ordem: percentual decrescente, horas decrescentes e médico crescente. Somente médicos com escala; a lista pode ter menos itens que o limite.

## R4 — Departamentos sem cobertura

`GET /departamentos-descobertos?dia=7`

`dia`: obrigatório, inteiro de 1 (segunda) a 7 (domingo).

| Campo | Tipo JSON | Significado |
|---|---|---|
| `idDepartamento` | number | Identificador do departamento |
| `departamento` | string | Nome do departamento |
| `predio` | string | Nome do prédio |

Ordem: prédio e departamento crescentes. Uma alocação em qualquer turno do dia é suficiente para excluir o departamento do resultado. `[]` indica que nenhum departamento está descoberto naquele dia.

## R5 — Plantonistas noturnos

`GET /plantonistas-noturnos?minimo=2`

`minimo`: inteiro a partir de 1; padrão 2.

| Campo | Tipo JSON | Significado |
|---|---|---|
| `medico` | string | Nome do médico |
| `especialidade` | string | Especialidade |
| `noites` | number | Alocações no turno cujo nome é `Noite` |

Ordem: noites decrescentes e médico crescente. O mínimo é inclusivo. `[]` indica que nenhum médico atingiu o filtro.

## R6 — Dias da semana

`GET /dias` — sem parâmetros.

```json
[{ "diaSemana": 1, "dia": "Segunda-feira", "medicos": 14, "departamentos": 6, "horasAlocadas": 138 }]
```

O exemplo mostra somente a primeira linha; a resposta completa deve conter os sete dias.

| Campo | Tipo JSON | Significado |
|---|---|---|
| `diaSemana` | number | Número de 1 a 7 |
| `dia` | string | Nome do dia |
| `medicos` | number | Médicos distintos escalados no dia |
| `departamentos` | number | Departamentos distintos com alocação no dia |
| `horasAlocadas` | number | Soma das horas do dia |

Ordem: `diaSemana` crescente. O service consulta um dia por vez e reúne os sete resumos, inclusive com totais zerados.

## Erros e disponibilidade

A interface valida os filtros antes de consultar, mostra `detail` ou `title` de respostas de erro e permite repetir a consulta com **Atualizar dados**. A validação definitiva continua sendo responsabilidade da API.

O proxy preserva o status HTTP devolvido pelo backend. Falhas de conexão ou timeout de 10 segundos recebem `502` com mensagem de indisponibilidade. Dados de requisições anteriores são removidos ao iniciar outra consulta, evitando exibir valores antigos como atuais.

## Roteiro de verificação manual

1. Execute a API com a base P2 e abra o frontend com `npm start`.
2. Consulte R1, R2 e R6 e compare com os exemplos do guia.
3. Em R3, teste limites 1, 5 e 36; verifique a ordem e o número de linhas.
4. Em R4, teste segunda, sábado e domingo; na base original são 3, 5 e 7 departamentos descobertos.
5. Em R5, compare mínimos 2 e 3; o guia registra 5 e 1 médicos, respectivamente.
6. Exporte CSV e confira os nomes com acentos e os dados do filtro atual.
7. Troque rapidamente de relatório e confirme que a resposta anterior não substitui a consulta atual.
8. Pare o backend, atualize e confira a mensagem de erro. Reinicie a API e tente novamente.
9. Confira navegação com Tab, foco visível e visualização em tela estreita.
