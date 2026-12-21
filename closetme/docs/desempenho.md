# Desempenho

Como o ClosetMe mede os requisitos de desempenho do Documento de Visão e os resultados obtidos.

| Requisito | Meta |
| --- | --- |
| **RNF04** | A tela inicial deve abrir em até **2 segundos**. |
| **RNF09** | O provador virtual deve gerar o resultado em até **30 segundos**. Com o provador só manual, o resultado é instantâneo. |

## Como o app mede

O módulo [`src/lib/performance.ts`](../src/lib/performance.ts) registra os tempos e os mostra no
terminal do Expo (as mensagens começam com `[ClosetMe][desempenho]`):

- **Abertura (RNF04):** do início do código do app até a primeira tela útil: a **tela de
  login** (sem sessão) ou o **guarda-roupa carregado do servidor** (com sessão). Só a primeira
  abertura de cada execução conta.

Exemplo do que aparece no terminal:

```text
[ClosetMe][desempenho] Abertura até guarda-roupa carregado: 1240 ms (meta: 2000 ms, dentro)
```

> O tempo de abertura medido pelo app começa quando o código JavaScript começa a rodar. Antes
> disso, o celular abre o processo e carrega o app, o que o app não consegue medir. Por isso a
> medição no celular inclui também a cronometragem pela gravação da tela (abaixo).

## Como medir num celular

1. Gere uma versão de produção: no Expo Go o app roda em modo de desenvolvimento, que é mais lento
   e não representa o uso real.

   ```bash
   npx expo start --no-dev --minify
   ```

2. Feche o ClosetMe por completo (tire-o da lista de apps recentes).
3. Ligue a **gravação de tela** do celular.
4. Toque no ícone do app e espere o guarda-roupa aparecer com as peças.
5. Repita 5 vezes. Anote:
   - o valor de `Abertura até ...` mostrado no terminal;
   - o tempo da gravação, do toque no ícone até as peças aparecerem (avance o vídeo quadro a
     quadro).
6. Use a **mediana** das 5 medições (o valor do meio, depois de ordenar).

## Resultados

### Abertura (RNF04)

| Ambiente | Medição | Resultado | Meta |
| --- | --- | --- | --- |
| Navegador, computador, build de produção local | Até a tela de login (app) | 39–202 ms | ✅ |
| Navegador, computador, build de produção local | Carregamento da página (`load`) | ≈ 110 ms | ✅ |
| Celular Android, build de produção | Até o guarda-roupa (app + gravação) | *a medir* | — |
| iPhone, build de produção | Até o guarda-roupa (app + gravação) | *a medir* | — |

A medição no navegador serve só de referência: no celular entram o carregamento do app e a
consulta ao servidor, que dependem do aparelho e da internet.

### Provador (RNF09)

O provador é só manual: as peças aparecem sobre a foto na hora, no próprio celular, sem esperar
servidor. O modo com IA, que levava de 23 a 25 s, foi retirado em dezembro de 2026.

## O que já ajuda a abrir rápido

- A sessão é lida do armazenamento do celular, sem esperar o servidor para decidir entre login e
  guarda-roupa.
- As fontes são as únicas coisas carregadas antes da primeira tela.
- As fotos das peças vêm do armazenamento privado com links válidos por 1 hora e já reduzidas
  no cadastro (até 1.200 px para o servidor e 900 px na foto guardada).
