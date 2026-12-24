// @ts-check
// Versão, novidades e endereços do app.
"use strict";
const VERSAO="5.9.0";
const NOVIDADES=[
  "O MoneBot agora confere o extrato: envie o PDF, OFX ou CSV do banco e ele mostra o que falta lançar, o que sobra e o que está com valor diferente.",
  "O que estiver faltando pode ser lançado de uma vez, depois de você revisar.",
  "Corrigida a leitura do PDF do Nubank, que mostrava alguns Pix enviados como dinheiro recebido."
];
const ENDERECO_NOVO="https://monetraapp.web.app/";
const APK_URL=ENDERECO_NOVO+"baixar";
const HOSTS_ANTIGOS=["gustavombarbosadev.github.io","mb-controle-f70b6.web.app","mb-controle-f70b6.firebaseapp.com"];
const enderecoAntigo=()=>HOSTS_ANTIGOS.includes(location.hostname);
