# SPEC — Controle de Troco do Jogo de Cartas

## Objetivo
Site responsivo (funciona bem no celular) que controla o dinheiro de um jogo de cartas entre amigos, para saber, a cada rodada, **quanto cada pessoa tem direito de receber ou deve pagar**, sem confusão com o troco que não existe.

## O problema
- Até **8 jogadores**; cada rodada, cada um aposta **R$ 2**.
- Só existem notas de **2, 5, 10, 20 e 50**, então ninguém tem troco.
- O vencedor leva o pote, mas parte do valor fica "presa" em notas de outras pessoas (ex.: nota de R$ 10 usada para apostar R$ 2 → sobram R$ 8 de crédito do dono da nota).
- Com várias rodadas, os créditos se misturam nas notas e a contagem final vira bagunça.
- Crédito menor que R$ 2 numa nota **não** se junta ao de outra: continua anotado para a pessoa, que aposta com outra nota (dinheiro dela) ou com outro crédito de pelo menos R$ 2.

## Conceitos
- **Jogador:** nome + saldo.
- **Nota na mesa:** valor da nota, dono original e o quanto de crédito ainda resta em cada pessoa dentro dela.
- **Rodada:** participantes, nota usada por cada um, vencedor.
- **Saldo:** quanto cada jogador ganhou ou perdeu no total (fecha em R$ 0 somando todos).

## Etapas

### Etapa 1 — Base do site e jogadores
**Entrega:** projeto rodando, layout responsivo (mobile first), cadastro de 2 a 8 jogadores para a mesa.
**Pronto quando:** dá para adicionar/remover jogadores no celular e no desktop; limite de 8 respeitado.

### Etapa 2 — Registrar notas e apostas
**Entrega:** tela para registrar quem apostou com qual nota (2, 5, 10, 20, 50) ou usando crédito de uma nota que já está na mesa.
**Pronto quando:** cada nota na mesa mostra o valor total e o crédito restante de cada pessoa.

### Etapa 3 — Fechar a rodada (núcleo)
**Entrega:** escolher o vencedor; o app calcula o pote (R$ 2 × participantes), desconta de cada perdedor, soma ao vencedor e atualiza os créditos nas notas.
**Pronto quando:** o exemplo do problema (nota de 20, nota de 10 e três notas de 2, vencedor com 2) gera os valores corretos, e a soma dos saldos é sempre R$ 0.

### Etapa 4 — Painel e histórico
**Entrega:** painel com saldo de cada jogador, notas na mesa e lista das rodadas; opção de desfazer a última rodada.
**Pronto quando:** dá para conferir o estado da mesa a qualquer momento e corrigir um erro de lançamento.

### Etapa 5 — Acerto final
**Entrega:** botão "encerrar mesa" que mostra quem paga quanto a quem, com o menor número de transferências, e quais notas cada um deve pegar de volta.
**Pronto quando:** seguindo as instruções, ninguém sai com mais nem menos dinheiro do que o saldo mostrado.

### Etapa 6 — Acabamento
**Entrega:** dados salvos no aparelho (não perde ao recarregar), ajustes de usabilidade e testes no celular.
**Pronto quando:** a mesa continua após fechar e reabrir o navegador.

## Fora do escopo (por enquanto)
- Login, contas, múltiplas mesas em tempo real entre vários celulares.
- Pagamentos reais (Pix etc.).
- Valores de aposta diferentes de R$ 2.

## Suposições a confirmar
1. Todos os jogadores apostam R$ 2 em toda rodada.
2. Um app em um único aparelho (quem anota usa o próprio celular); sem servidor.
3. Tecnologia sugerida: site estático (HTML/JS, ou React + Vite), dados no `localStorage`.
