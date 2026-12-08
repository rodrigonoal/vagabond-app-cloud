// Orthographic plans on square cells. Each mask is checked against the profile's existing occupied count.
export const gmCreatureFootprints = {
  "alligator-crocodile-giant": ["long", "east", "#####\n.###."],
  "slug-giant": ["bulky", "east", ".####.\n######\n#####."],
  "stone-colossus": ["biped", "north", "..###..\n.#####.\n#######\n.#####.\n.#####."],
  "tarrasque": ["quadruped", "east", "..####.\n.#####.\n#######\n.#####.\n..####."],
  "hippopotamus-behemoth": ["bulky", "east", ".###\n####\n.##."],
  "roc": ["winged", "north", "..###..\n.#####.\n#######\n#######\n..###.."],
  "sea-serpent": ["serpentine", "east", "####.\n.####"],
  "elephant": ["quadruped", "east", ".##.\n####\n###."],
  "roper": ["amorphous", "north", "##\n##"],
  "dragon-ancient": ["winged", "north", ".##.\n####\n####\n####\n.##."],
  "dragon-elder": ["winged", "north", ".#.\n###\n###\n.##"],
  "dragon-young": ["winged", "north", "##\n##"],
} as const
