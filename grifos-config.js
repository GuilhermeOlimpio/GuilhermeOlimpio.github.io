// Grifos do blog.
// GRIFOS_DB: endereço do Firebase Realtime Database (sem barra no fim), ex.:
//   "https://meu-projeto-default-rtdb.firebaseio.com"
// Vazio = cada leitor grifa e vê só os próprios grifos, salvos no navegador dele.
// Com o endereço, os grifos de todos são somados e os trechos mais grifados aparecem.
// As regras de segurança do banco estão em firebase-regras.json.
window.GRIFOS_DB = "https://site-guilherme-olimpio-default-rtdb.firebaseio.com";
window.GRIFOS_MINIMO = 2;  // quantos leitores precisam grifar uma frase para ela aparecer
window.GRIFOS_MAXIMO = 8;  // no máximo quantas frases destacadas por texto
