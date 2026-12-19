const Presets = {
  urbano:      { bajos: 6, medios: 0,  agudos: 2 },
  latino:      { bajos: 2, medios: 3,  agudos: 2 },
  rock:        { bajos: 3, medios: -1, agudos: 3 },
  electronica: { bajos: 5, medios: -2, agudos: 4 },
  pop:         { bajos: 2, medios: 1,  agudos: 2 },
  acustica:    { bajos: 0, medios: 1,  agudos: 2 },
  plano:       { bajos: 0, medios: 0, agudos: 0 },
};

const Genero_preset = {
  122: "urbano", 116: "urbano",
  197: "latino", 67: "latino", 71: "latino", 498: "latino", 65: "latino",
  152: "rock", 85: "rock", 464: "rock",
  106: "electronica", 113: "electronica",
  132: "pop", 165: "pop", 169: "pop",
  98: "acustica", 129: "acustica", 466: "acustica", 153: "acustica",
};

function presetFromGenres(genreIds) {
  for (const id of genreIds) {
    const nombre = Genero_preset[id];
    if (nombre) return Presets[nombre];
  }
  return null;
}