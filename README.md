# CORRIGE+

Corretor ortográfico em português brasileiro, sem banco de dados, sem cadastro e sem login.

## Requisitos
- Docker e Docker Compose

## Executar
No terminal, entre na pasta do projeto e execute:

```bash
docker compose up --build
```

Abra:
- Frontend: http://localhost:5173
- API: http://localhost:8000/docs
- LanguageTool: serviço interno na porta 8010 (não precisa abrir no navegador)

Para encerrar: `Ctrl+C` e depois `docker compose down`.

## Como funciona
- O React apresenta o editor e as sugestões.
- A API FastAPI consulta o LanguageTool para ortografia e gramática.
- Regras adicionais identificam espaços duplicados e sequências longas de letras repetidas.
- O texto não é salvo em banco de dados. Nesta versão, não há histórico persistente.

## Observações
- É necessário internet na primeira execução para baixar as imagens Docker e dependências.
- O LanguageTool pode sinalizar sugestões que dependem do contexto. Revise antes de aceitar.
- Esta é uma base inicial funcional, pronta para personalização e testes.
