// The word bank: every clue and answer written for this game. A round picks one word;
// the game orders the picked words from shortest to longest so the game ramps up.
// Clues are definitions a player can solve from general knowledge — no proper names.
// Every word's length is exact: 4, 5, 6, 7 or 8 letters.

export const WORD_BANK = [
  // 4 letters
  { clue: 'Opposite of night', word: 'DAWN' },
  { clue: 'It falls from the sky in winter', word: 'SNOW' },
  { clue: 'You read one before bed', word: 'BOOK' },
  { clue: 'The colour of a clear midday sky', word: 'BLUE' },
  { clue: 'To jump into water with a splash', word: 'DIVE' },
  { clue: 'A place where bread is baked', word: 'OVEN' },
  { clue: 'Not hot, not cold — just right', word: 'WARM' },
  { clue: 'It lights the night and changes shape', word: 'MOON' },
  { clue: 'It twinkles in the night sky', word: 'STAR' },
  { clue: 'It flies on a string in the wind', word: 'KITE' },
  { clue: 'You cannot see it, but you can feel it', word: 'WIND' },
  { clue: 'It falls when clouds get heavy', word: 'RAIN' },
  // 5 letters
  { clue: 'A fruit that keeps the doctor away', word: 'APPLE' },
  { clue: 'A sweet treat bees are famous for', word: 'HONEY' },
  { clue: 'It tells you the time on your wrist', word: 'WATCH' },
  { clue: 'A big striped cat', word: 'TIGER' },
  { clue: 'It has keys but opens no doors', word: 'PIANO' },
  { clue: 'The planet we live on', word: 'EARTH' },
  { clue: 'The biggest animal in the sea', word: 'WHALE' },
  { clue: 'A bright day with no clouds', word: 'SUNNY' },
  { clue: 'You hum it and tap along', word: 'MUSIC' },
  { clue: 'A sweet treat children love', word: 'CANDY' },
  { clue: 'It flows to the sea', word: 'RIVER' },
  { clue: 'A young dog, full of energy', word: 'PUPPY' },
  // 6 letters
  { clue: 'A yellow fruit monkeys love', word: 'BANANA' },
  { clue: 'A person who writes stories', word: 'AUTHOR' },
  { clue: 'Earth is one of these', word: 'PLANET' },
  { clue: 'You write with it and can erase', word: 'PENCIL' },
  { clue: 'You grow flowers there', word: 'GARDEN' },
  { clue: 'Pieces that fit together to make a picture', word: 'PUZZLE' },
  { clue: 'It swings through trees and loves bananas', word: 'MONKEY' },
  { clue: 'A king lives here', word: 'CASTLE' },
  { clue: 'It blasts off into space', word: 'ROCKET' },
  { clue: 'You drink water from it', word: 'BOTTLE' },
  { clue: 'Ice cream with sauce on top', word: 'SUNDAE' },
  { clue: 'You post it in an envelope', word: 'LETTER' },
  // 7 letters
  { clue: 'A building full of books you can borrow', word: 'LIBRARY' },
  { clue: 'A bird that cannot fly but swims', word: 'PENGUIN' },
  { clue: 'Colours in the sky after rain', word: 'RAINBOW' },
  { clue: 'You eat it at the cinema', word: 'POPCORN' },
  { clue: 'They help you learn at school', word: 'TEACHER' },
  { clue: 'A clever sea animal that jumps the waves', word: 'DOLPHIN' },
  { clue: 'It has eight arms and lives in the sea', word: 'OCTOPUS' },
  { clue: 'A mountain that can erupt with lava', word: 'VOLCANO' },
  { clue: 'A giant stone triangle in Egypt', word: 'PYRAMID' },
  { clue: 'The tallest animal in the world', word: 'GIRAFFE' },
  { clue: 'A flat cake you flip in a pan', word: 'PANCAKE' },
  { clue: 'You ride it and it has two wheels', word: 'BICYCLE' },
  // 8 letters
  { clue: 'A machine that flies through the sky', word: 'AIRPLANE' },
  { clue: 'You wear it when it rains', word: 'RAINCOAT' },
  { clue: 'Bright light on a clear day', word: 'SUNSHINE' },
  { clue: 'A game played with a ball and goals', word: 'FOOTBALL' },
  { clue: 'You type on it to write on a computer', word: 'KEYBOARD' },
  { clue: 'A very tall hill of rock', word: 'MOUNTAIN' },
  { clue: 'The biggest land animal, with a trunk', word: 'ELEPHANT' },
  { clue: 'The day you were born, with cake', word: 'BIRTHDAY' },
  { clue: 'It runs programs and games', word: 'COMPUTER' },
  { clue: 'You carry your school books in it', word: 'BACKPACK' },
  { clue: 'Bread with a filling inside', word: 'SANDWICH' },
];

/**
 * Words grouped by length, so a round can draw a word of the length it needs.
 * Entries that fail the check (letters only, length 4 to 8) are dropped at boot.
 */
export const WORDS_BY_LENGTH = (() => {
  const byLength = new Map();
  for (const entry of WORD_BANK) {
    const word = entry.word.toUpperCase();
    if (!/^[A-Z]{4,8}$/.test(word)) continue;
    if (!byLength.has(word.length)) byLength.set(word.length, []);
    byLength.get(word.length).push({ clue: entry.clue, word });
  }
  return byLength;
})();
