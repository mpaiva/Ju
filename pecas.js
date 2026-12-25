// Tudo o que o Marcelo faz para a Ju, a pastinha da Duda e, na pasta Marcelo, os cartões que a Ju deu pra ele. Every piece on the page is one entry here, newest first. On the same day, the first one listed wins.
//
//   id       short name, no spaces
//   para     leave out for Ju; 'duda' puts the piece in Duda's folder and 'marcelo' in the folder of cards Ju gave Marcelo, never at the top of the page
//   tipo     'cartao' or 'poema'
//   titulo   the title
//   ocasiao  what it celebrates
//   data     the day it was given, YYYY-MM-DD
//   celebra  optional MM-DD: on that day every year, this piece goes to the top by itself
//   linha    one short sentence inviting the reader to open it
//   link     the folder of the piece
//   capa     optional: the name of a drawing in capas.js. Without one, the piece gets a plain wine-red cover.
const PECAS = [
  {
    id: 'laco-de-natal', tipo: 'cartao', titulo: 'Um laço de Natal', ocasiao: 'Natal de 2026',
    data: '2026-12-25', celebra: '12-25',
    linha: 'Puxe a fita: tem música e um obrigado pra você.',
    link: 'cards/2026-12-25-laco-de-natal/', capa: 'laco'
  },
  {
    id: 'a-mesma-luz', tipo: 'cartao', titulo: 'A mesma luz', ocasiao: 'Cinco anos de namoro',
    data: '2026-12-25', celebra: '12-25',
    linha: 'Siga uma luz pequenininha pela nossa história inteira.',
    link: 'cards/2026-12-25-a-mesma-luz/', capa: 'luz'
  },
  {
    id: 'o-globo-da-duda', para: 'duda', tipo: 'cartao', titulo: 'O globo da Duda', ocasiao: 'Natal de 2026',
    data: '2026-12-25', celebra: '12-25',
    linha: 'Sacuda o globo e veja o que aparece.',
    link: 'cards/2026-12-25-o-globo-da-duda/', capa: 'globo'
  },
  {
    id: 'cinco-anos', para: 'marcelo', tipo: 'cartao', titulo: 'Cinco anos de nós', ocasiao: 'Cinco anos de namoro',
    data: '2026-12-25', celebra: '12-25',
    linha: 'A sua carta se escreve sozinha, ao som de um pianinho.',
    link: 'cards/2026-12-25-cinco-anos/', capa: 'ondas'
  }
];

// Write an id here to choose what is at the top, such as 'laco-de-natal'.
// Leave it empty and the page chooses: what is celebrated today, otherwise the newest piece.
const DESTAQUE = '';
