// @ts-check
// Versão, novidades e endereços do app.
"use strict";
const VERSAO="5.11.0";
const NOVIDADES=[
  "Visual novo, com as mesmas cores: no celular, os quadros vão de ponta a ponta e sobra mais espaço para nomes e valores.",
  "Despesa, Receita, Conta fixa e Caixinha agora ficam juntas numa barra só.",
  "Botões com o mesmo formato em todas as telas, no tema claro e no escuro."
];
const ENDERECO_NOVO="https://monetraapp.web.app/";
const APK_URL=ENDERECO_NOVO+"baixar";
const HOSTS_ANTIGOS=["gustavombarbosadev.github.io","mb-controle-f70b6.web.app","mb-controle-f70b6.firebaseapp.com"];
const enderecoAntigo=()=>HOSTS_ANTIGOS.includes(location.hostname);
