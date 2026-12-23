# Gymling

App de treino para quem nunca treinou. Pergunta o que a pessoa quer desenvolver, em quantos dias e em quanto tempo, e monta a semana em treinos A, B, C..., com um calendário do que já foi e do que vem. Mostra qual aparelho usar, ensina o movimento com animação, conta as séries, marca a presença na academia, guarda fotos de antes e depois e calcula a proteína do dia. Funciona sem cadastro: os dados e as fotos ficam só no aparelho de cada pessoa.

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
| Quais aparelhos aparecem na troca | `app/regras/catalogo.js`, na parte `GRUPOS` |
| Que fotos o app sugere para cada destaque, e a idade mínima | `app/regras/fotos.js` |
| O que sai para quem tem incômodo | `app/regras/catalogo.js`, na parte `VETOS` |
| O texto que explica um exercício | `app/dados/exercicios.js` |
| Nomes e medidas dos alimentos comuns | `ferramentas/alimentos-comuns.txt` (depois é preciso gerar a tabela de novo) |
| A conta de calorias e proteína | `app/regras/nutricao.js` |
| Cores e tamanhos, no tema claro e no escuro | `estilo.css`, no começo do arquivo |

Depois de mudar qualquer arquivo do app, rode o comando abaixo. Ele atualiza a lista do que o celular guarda para funcionar sem internet. Sem isso, quem já usa o app não recebe a mudança.

```powershell
npm run preparar
```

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
- `midia`: as 153 animações.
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
