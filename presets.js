const BANDAS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

const Presets = {
  urbano:      [6, 6, 5, 2, 0, 0, 0, 1, 2, 2],
  latino:      [2, 2, 2, 1, 2, 3, 3, 2, 2, 2],
  rock:        [4, 3, 2, 0, -1, -1, 1, 3, 3, 3],
  electronica: [5, 5, 4, 0, -2, -2, 0, 3, 4, 4],
  pop:         [1, 2, 2, 1, 1, 1, 2, 2, 2, 1],
  acustica:    [0, 0, 0, 0, 1, 1, 1, 2, 2, 1],
  plano:       [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};

const EQ_Default = Presets.plano;

const Genero_preset = {
  122: "urbano", 116: "urbano",
  197: "latino", 67: "latino", 71: "latino", 498: "latino", 65: "latino",
  152: "rock", 85: "rock", 464: "rock",
  106: "electronica", 113: "electronica",
  132: "pop", 165: "pop", 169: "pop",
  98: "acustica", 129: "acustica", 466: "acustica", 153: "acustica",
};

function generoFromIds(genreIds) {
  for (const id of genreIds) {
    if (Genero_preset[id]) return Genero_preset[id];
  }
  return null;
}