# Gymling

App de treino para quem nunca treinou. Pergunta o que a pessoa quer desenvolver, em quantos dias e em quanto tempo, e monta a semana em treinos A, B, C..., com um calendário do que já foi e do que vem. Serve para academia e para casa, com halteres, com barra fixa ou sem nada (calistenia). Mostra qual aparelho usar, ensina o movimento com animação, conta as séries, mostra em um gráfico a evolução de cada exercício, marca a presença na academia, guarda fotos de antes e depois e calcula a proteína do dia. Funciona sem cadastro: os dados e as fotos ficam no aparelho de cada pessoa. Quem entra em um grupo de amigos mostra para ele só o apelido e os dias de treino.

## Usar no celular

O app está publicado em <https://gabrielhenriqueaf.github.io/primeiro-treino/>. Abra no celular e siga o convite para colocar na tela inicial. O endereço usa o primeiro nome do app, Primeiro Treino. Ele continua assim para não quebrar o ícone de quem já instalou.

## Ligar o app no seu computador

Serve para testar mudanças antes de publicar. Ninguém de fora enxerga.

1. Abra a pasta **Treino** no Explorador de Arquivos.
2. Clique com o botão direito num espaço vazio e escolha **Abrir no Terminal**. O terminal é a janela em que se digitam comandos.
3. Digite o comando abaixo e aperte Enter. Ele liga um pequeno servidor, que é o programa que entrega o site ao navegador.

```powershell
npm start
```

4. Abra o navegador em <http://localhost:5173>. "localhost" é o endereço do seu próprio computador.
5. Para desligar, volte ao terminal e aperte **Ctrl + C**.

Para ver o app já com alguns treinos fictícios, abra <http://localhost:5173/?exemplo>. Nada do que você fizer ali é salvo.

**Se der erro "EADDRINUSE":** o app já está ligado em outra janela. Use aquela, ou feche-a e tente de novo.

## Conferir se está tudo certo

Os testes são uma lista de perguntas que o computador responde sozinho, como "quem marcou dor no ombro recebe exercício de ombro?". Rode sempre que mudar algo:

```powershell
npm test
```

No fim deve aparecer `fail 0`. Se aparecer outro número, a linha com ✖ diz o que quebrou.

## Onde mudar cada coisa

| Quero mudar | Arquivo |
|---|---|
| Quais exercícios entram em cada treino | `app/regras/catalogo.js`, na parte `PLANOS` |
| Quais exercícios o destaque (glúteo, costas, peito...) pode acrescentar | `app/regras/catalogo.js`, na parte `EXTRAS` |
| Que treinos formam a semana de cada número de dias | `app/regras/plano.js`, em `nomesDosTreinos` |
| O nome de cada treino ("peito, ombro e tríceps") | `app/regras/catalogo.js`, na parte `TITULOS` |
| Quem precisa de liberação médica ou não recebe meta de comida | `app/regras/seguranca.js` |
| As divisões prontas do quiz e a ordem delas | `app/regras/respostas.js`, na parte `DIVISOES` |
| A ordem das versões na calistenia, da mais fácil à mais difícil | `app/regras/catalogo.js`, na parte `ESCADAS`. Versão nova entra sempre no fim |
| Com quantas repetições cada exercício difícil começa e termina | `app/dados/exercicios.js`, na parte `FAIXAS`, no fim do arquivo |
| Quais aparelhos aparecem na troca | `app/regras/catalogo.js`, na parte `GRUPOS` |
| Que número o gráfico de evolução mostra em cada tipo de exercício | `app/regras/historico.js` |
| As frases que explicam a evolução | `app/textos.js`, em `fraseDaEvolucao` |
| Que fotos o app sugere para cada destaque, e a idade mínima | `app/regras/fotos.js` |
| As contas do grupo de amigos: ranking, limite de pessoas, idade mínima | `app/regras/grupo.js` |
| Quem pode ver e mudar os grupos no servidor | `servidor/firestore.rules` |
| O que sai para quem tem incômodo | `app/regras/catalogo.js`, na parte `VETOS` |
| O texto que explica um exercício | `app/dados/exercicios.js` |
| Nomes e medidas dos alimentos comuns | `ferramentas/alimentos-comuns.txt` (depois é preciso gerar a tabela de novo) |
| A conta de calorias e proteína | `app/regras/nutricao.js` |
| Cores e tamanhos, no tema claro e no escuro | `estilo.css`, no começo do arquivo |

Depois de mudar qualquer arquivo do app, rode o comando abaixo. Ele atualiza a lista do que o celular guarda para funcionar sem internet. Sem isso, quem já usa o app não recebe a mudança.

```powershell
npm run preparar
```

## O grupo de amigos

A aba **Grupo** mostra quem foi à academia e o ranking da semana e do mês. É a única parte que usa um servidor, porque um celular precisa saber do outro. Só o apelido e os dias de treino desta semana e deste mês saem do aparelho.

**No seu computador**, ela funciona com um servidor de mentira. Abra a aba Grupo, toque em **Entrar com um convite** e use o código `turma-dagym`, que já tem quatro pessoas fictícias. Quando você desliga o `npm start`, os grupos de teste somem.

**No site e no APK**, a aba só aparece depois de ligar o Firebase, o serviço do Google que guarda os grupos. É uma vez só, no plano grátis, chamado Spark:

1. Entre em <https://console.firebase.google.com> com a sua conta do Google e crie um projeto. O Google Analytics não é necessário.
2. Em **Firestore Database**, crie o banco de dados no **modo de produção**, no local **southamerica-east1 (São Paulo)**. O local não pode ser trocado depois.
3. Na aba **Regras** do Firestore, apague o que estiver lá, cole o conteúdo de `servidor/firestore.rules` e publique. São elas que protegem os grupos.
4. Em **Authentication**, ative o método de login **Anônimo**. Ele dá um número a cada aparelho, sem pedir e-mail nem senha.
5. Nas configurações do projeto, adicione um app da **Web** e copie `projectId` e `apiKey` para `app/dados/firebase.js`. Esses dois dados podem ser públicos.
6. Rode `npm run preparar`, teste e publique.

Se mudar as regras, teste antes com o simulador do Google: `node ferramentas/testar-seguranca.mjs <caminho do cloud-firestore-emulator.jar>`.

## Publicar uma mudança

O código fica guardado no GitHub, e o site é montado a partir dele. O **git** é o histórico de versões: guarda cada mudança e permite voltar atrás.

Depois de testar no computador e de rodar `npm run preparar`, digite no terminal, um por vez:

```powershell
git add -A
```

```powershell
git commit -m "Escreva aqui o que mudou"
```

```powershell
git push
```

O primeiro separa as mudanças, o segundo guarda no histórico e o terceiro envia. O site muda em um ou dois minutos. No celular, a novidade aparece na segunda vez que o app for aberto.

**O repositório é público.** Não coloque senhas nem dados de pessoas nesta pasta. Se ele virar privado no plano grátis, o GitHub tira o site do ar.

## Montar o APK

APK é o arquivo de instalação de aplicativos do Android. Ele leva o app inteiro dentro, funciona sem internet e não depende do site. Para montar um novo depois de mudar o app:

```powershell
npm run apk
```

O arquivo `Gymling.apk` aparece nesta pasta. Mande para o celular e abra por lá: ele atualiza o app instalado sem apagar os treinos. O APK não se atualiza sozinho.

**Guarde uma cópia da pasta `.assinatura`.** Ela tem a chave que prova que a atualização veio de você. Sem ela, só dá para instalar uma versão nova desinstalando a antiga. Nunca publique essa pasta.

## O que tem em cada pasta

- `app/regras`: as decisões (que treino montar, quando subir o peso, quanta proteína).
- `app/telas`: o que aparece na tela.
- `app/dados`: exercícios e alimentos.
- `midia`: as 171 animações.
- `testes`: as conferências automáticas.
- `docs`: os estudos usados e a conferência das animações.
- `licencas`: as licenças do que usamos de outras pessoas.
- `android`: a parte que só existe no APK.
- `ferramentas`: programas que geram partes do app. Não vão para o celular.

## Antes de divulgar para muita gente

Montar treino e dieta são atividades de profissões regulamentadas. Peça a um profissional de educação física e a um nutricionista que revisem os treinos e os textos. As listas de incômodos merecem o olhar de um fisioterapeuta.

## Créditos

- Animações: [Open Exercises Dataset](https://github.com/laurentwu/open-exercises-dataset), de Laurent Wu, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br). Feitas por inteligência artificial, conferidas e adaptadas para este app.
- Alimentos: tabela TACO, NEPA/UNICAMP, pelo projeto [taco-api](https://github.com/raulfdm/taco-api) (MIT), e [FoodData Central](https://fdc.nal.usda.gov/), USDA.
- Programação: Preact e htm.
