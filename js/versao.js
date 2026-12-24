// @ts-check
// Versão, novidades e endereços do app.
"use strict";
const VERSAO="5.10.0";
const NOVIDADES=[
  "Conferir saldo no MoneBot: digite quanto tem no banco e ele diz se bate com o app e onde pode estar a diferença.",
  "Na conferência do extrato, dá para usar o valor do banco ou marcar uma conta como paga com um toque.",
  "Ao excluir uma conta fixa, o app mostra antes quanto o seu saldo vai mudar.",
  "O app avisa quando você cadastra uma conta fixa que já existe."
];
const ENDERECO_NOVO="https://monetraapp.web.app/";
const APK_URL=ENDERECO_NOVO+"baixar";
const HOSTS_ANTIGOS=["gustavombarbosadev.github.io","mb-controle-f70b6.web.app","mb-controle-f70b6.firebaseapp.com"];
const enderecoAntigo=()=>HOSTS_ANTIGOS.includes(location.hostname);
