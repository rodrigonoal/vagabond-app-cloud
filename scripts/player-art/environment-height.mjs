// Review-only board. Copies of the same approved actor at different
// supports. All positions, transitions and lights survive the save roundtrip.
export function heightStudy(b, heroes, trenches) {
  b.columns = 18
  b.rows = 15
  b.surface = 'grass'
  b.relief = []
  const put = (x, y, level, material, stairs = false) => {
    b.relief.push({
      x,
      y,
      level,
      material,
      walkable: material !== 'gap',
      rim: 'climb',
      ...(stairs && { edges: { south: 'stairs' } }),
    })
  }
  if (trenches) {
    for (let i = 0; i < 6; i++) {
      put(2 + i, 2, -1, 'earth')
      put(9, i + 2, -1, 'timber')
      put(11 + i, i + 2, -2, 'rock')
      put(3, 6 + i, -1, 'sand')
      put(4 + i, 11, -1, 'sand')
      put(12, 8 + i, -2, 'ice')
      if (i !== 2) put(10 + i, 10, -2, 'ice')
      put(5 + i, 13, -2, 'gap')
    }
    for (const [x, y] of [
      [5, 5],
      [6, 5],
      [6, 6],
      [7, 6],
      [5, 7],
      [6, 7],
      [6, 8],
    ])
      put(x, y, -1, 'stone')
  } else {
    for (const [i, level] of [1, 2, 3].entries()) {
      for (let x = 0; x < 3; x++)
        for (let y = 0; y < 3; y++) {
          put(3 + i * 4 + x, 3 + y, level, 'stone', x === 1 && y === 2 && i === 0)
          put(3 + i * 4 + x, 9 + y, -Math.min(level, 2), i === 2 ? 'gap' : 'stone')
        }
    }
    for (let x = 0; x < 2; x++)
      for (let y = 0; y < 6; y++) put(15 + x, y + 5, y < 3 ? 2 : 1, 'timber', y === 2 && x === 0)
    for (const [x, y] of [
      [1, 7],
      [2, 7],
      [3, 7],
      [3, 8],
      [4, 7],
      [5, 7],
    ])
      put(x, y, -1, 'earth')
  }
  const fia = b.tokens.find((t) => t.heroId === heroes[1].id)
  const actors = b.tokens.filter((t) => t.kind === 'enemy')
  const positions = trenches
    ? [
        [3, 3],
        [7, 5],
        [5, 8],
        [10, 7],
        [13, 7],
        [13, 12],
      ]
    : [
        [1, 4],
        [4, 5],
        [8, 4],
        [12, 4],
        [4, 10],
        [8, 11],
        [7, 2],
        [9, 6],
        [15, 7],
      ]
  b.tokens = positions.map(([x, y], i) => {
    const hero = { ...heroes[1], id: 100 + i, name: 'Fia ' + i }
    heroes.push(hero)
    return { ...fia, id: 100 + i, heroId: hero.id, x, y, ...(i === 4 && { lights: [{ id: 'torch-basic', on: true }] }) }
  })
  b.heroIds = b.tokens.map((t) => t.heroId)
  for (const [i, t] of actors.entries()) {
    const [x, y] = (
      trenches
        ? [
            [9, 5],
            [1, 8],
            [16, 12],
          ]
        : [
            [12, 10],
            [3, 6],
            [16, 10],
          ]
    )[i]
    b.tokens.push({ ...t, x, y, ...(!i && { movementMode: 'fly' }) })
  }
}
