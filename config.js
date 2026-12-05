/*
  PIBFlix — configurações do ambiente (edite só este arquivo)
  Desenvolvido por Alex Silva - 2026 | V. 2.2.0
*/
window.PIB_CONFIG = {
  // Chave da YouTube Data API v3 (restrita ao domínio do site)
  API_KEY: "AIzaSyA_3WjoU_6roCZQEzZyMv4BKiUlTPwptLQ",
  
  // true = qualquer pessoa vê a página, os filtros e a busca, mas para ASSISTIR precisa entrar com Google.
  // false = todos assistem sem login (o login serve só para sincronizar favoritos e progresso).
  // Só vale se o FIREBASE abaixo estiver preenchido.
  REQUIRE_LOGIN: true,

  // E-mails que enxergam o link do Painel de curadoria
  ADMINS: ["alelims@gmail.com"],

  FIREBASE: {
    apiKey: "AIzaSyA8mUIkIGk-i2RvlrD-_TbLlZJAnOSwgtw",
    authDomain: "sos-app-287a3.firebaseapp.com",
    projectId: "sos-app-287a3",
    appId: "1:365524443228:web:ad9bf99c80ecaa81d58699"
  }
};