import { Chess } from './vendor/chess.js';

export const bots = [
  { name: 'Новичок', id: 'duck', description: 'Играет неплохо, но его можно перехитрить' },
  { name: 'Тактик', id: 'snake', description: 'Умеет атаковать и заставит подумать' },
  { name: 'Гроссмейстер', id: 'robot', description: 'Видит ловушки и всегда готов удивить' },
];

// Each exercise is [white and black pieces, goal in UCI, prompt].
// The capital letters are white. All exercises use real, legal positions.
export function position(pieces) {
  const chess = new Chess();
  chess.clear();
  for (const token of pieces.split(' ')) {
    const type = token[0].toLowerCase();
    chess.put({ type, color: type === token[0] ? 'b' : 'w' }, token.slice(1));
  }
  return chess.fen();
}
export const lessons = [
  {
    name: 'Ход ладьи',
    tasks: [
      ['Kg1 Ra1 kh8 pa6', 'a1a6', 'Ладья ходит по прямой. Забери чёрную пешку.'],
      ['Kb1 Rc4 kg8 nh4 pb6', 'c4h4', 'Ладья ходит и вбок. Забери коня.'],
      ['Kg1 Re5 kc8 pe7 be2 Pe6', 'e5e2', 'Пешку перепрыгнуть нельзя. Забери слона.'],
      ['Kf2 Ra2 kh8 qa7 pg6', 'a2a7', 'Чёрный ферзь под боем. Забери его ладьёй.'],
      ['Kg1 Rd1 kh8 pg7 ph7', 'd1d8', 'Поставь мат ладьёй на последней горизонтали.'],
    ],
  },
  {
    name: 'Ход слона',
    tasks: [
      ['Kg1 Bc1 kh8 pf4', 'c1f4', 'Слон ходит по диагонали. Забери пешку.'],
      ['Ka1 Bc6 kg8 nh1', 'c6h1', 'Пройди слоном по диагонали вниз и забери коня.'],
      ['Kh1 Be4 ka8 Pc6 rb7 qg6', 'e4g6', 'Не перепрыгивай через свою пешку. Забери ферзя.'],
      ['Kf1 Be3 kh8 pa7 pg7', 'e3a7', 'Какая пешка под боем? Забери её слоном.'],
      ['Kg1 Ba2 Bh2 kh8 pg7 qd5', 'a2d5', 'Найди слона, который может забрать ферзя.'],
    ],
  },
  {
    name: 'Ход коня',
    tasks: [
      ['Kg1 Nb1 kh8 pc3', 'b1c3', 'Конь ходит буквой Г. Забери чёрную пешку.'],
      ['Kg1 Ne4 kh8 rc5', 'e4c5', 'Два поля влево, одно вверх. Забери ладью.'],
      ['Ke1 Ng1 kh8 Pf2 Pg2 Ph2 qf3', 'g1f3', 'Конь умеет прыгать через фигуры. Возьми ферзя.'],
      ['Kg1 Nd5 kh8 be7 pa7', 'd5e7', 'Забери конём слона на седьмой горизонтали.'],
      ['Kg1 Ne5 kh8 qd8', 'e5f7', 'Сделай вилку конём на короля и ферзя.'],
    ],
  },
  {
    name: 'Ход ферзя',
    tasks: [
      ['Kg1 Qd1 ka8 rd6', 'd1d6', 'Ферзь ходит как ладья и слон. Забери ладью.'],
      ['Ka1 Qc2 kh8 bg6', 'c2g6', 'Забери слона по диагонали.'],
      ['Kf1 Qf5 ka8 na5 Pc2', 'f5a5', 'На одной горизонтали с ферзём есть конь. Возьми его.'],
      ['Kg1 Qd3 kh8 qg3 ph7', 'd3g3', 'Разменивайся с выгодой. Забери чёрного ферзя.'],
      ['Kf6 Qg1 kh8', 'g1g7', 'Поставь мат ферзём под защитой короля.'],
    ],
  },
];
const puzzles = [
  ['Kf6 Qe7 kh8', 'e7g7', 'Поставь мат в один ход. Ход белых.'],
  ['Ke1 Nc3 kh8 qd5 pg7', 'c3d5', 'Чёрные оставили ферзя без защиты. Забери его.'],
  ['Kg1 Ra1 kg8 pf7 pg7 ph7', 'a1a8', 'Поставь мат по восьмой горизонтали.'],
  ['Ke1 Bf1 kh8 rb5 pd7', 'f1b5', 'Забери ладью одним ходом.'],
  ['Kg1 Pc7 kh7 pa5', 'c7c8q', 'Преврати пешку в ферзя.'],
  ['Kc1 Nh4 ke8 qd8', 'h4f5', 'Переведи коня на пятую горизонталь ближе к центру.'],
  ['Kb1 Qe2 ka8 re6 pe7', 'e2e6', 'Белые ходят. Выиграй ладью.'],
  ['Kf1 Pg5 ka8 qh6 rg7', 'g5h6', 'Возьми ферзя пешкой.'],
  ['Ke1 Ba2 kh8 pg7 qf7', 'a2f7', 'Найди диагональ и забери ферзя.'],
  ['Ke1 Ra3 kh8 bc3 Ph2', 'a3c3', 'Найди единственное взятие белых.'],
  ['Ka1 Rd1 ke8 qd7 pa7', 'd1d7', 'Забери чёрного ферзя ладьёй.'],
  ['Kg2 Nh6 kh8 rg8 pg7 ph7', 'h6f7', 'Чёрный король заперт. Поставь мат конём.'],
  ['Kh1 Qc4 ka8 pa7 pb7 pf7', 'c4c8', 'Поставь мат по краю доски.'],
  ['Kg1 Be3 kh8 qh6 pa7', 'e3h6', 'Забери ферзя белым слоном.'],
  ['Kc1 Pe5 kh8 rd6 pc6', 'e5d6', 'Пешка атакует по диагонали. Забери ладью.'],
  ['Kb1 Nc4 kh8 re5 pd7', 'c4e5', 'Выиграй ладью конём.'],
  ['Ka1 Qe1 kg8 pf7 pg7 ph7', 'e1e8', 'Поставь мат ферзём в один ход.'],
  ['Ke1 Pf7 ka7 pc7', 'f7f8n', 'Доберись до края доски и преврати пешку в коня.'],
  ['Kg2 Bf4 ka8 nc7 pf6', 'f4c7', 'Забери коня слоном.'],
  ['Kb1 Ra2 kh8 qg2 pg6', 'a2g2', 'Возьми ферзя по горизонтали.'],
];
export function dailySet(day) {
  return Array.from({ length: 5 }, (_, i) => puzzles[(day * 7 + i * 3) % puzzles.length]);
}
export const scenarios = {
  move: [null, 'e2e4'],
  capture: [null, 'e4 d5 exd5'],
  castle: [null, 'e4 e5 Nf3 Nc6 Bc4 Nf6 O-O'],
  passant: [null, 'e4 a6 e5 d5 exd6'],
  promotion: ['Ka1 Pg7 kc7', 'g7g8q'],
  check: [null, 'e4 e5 Nf3 d6 Bb5+'],
  mate: [null, 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#'],
  stalemate: ['Kf7 Qg5 kh8', 'Qg6'],
};
export function prepareScenario(key) {
  const [pieces, line] = scenarios[key];
  const chess = new Chess(pieces ? position(pieces) : undefined);
  const moves = line.split(' ');
  const action = moves.pop();
  moves.forEach((m) => chess.move(m));
  return { chess, action };
}
