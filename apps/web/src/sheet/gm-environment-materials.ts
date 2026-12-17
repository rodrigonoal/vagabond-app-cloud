// Dominant exposed surface of each installed plate. Masks and geometry are
// independent, e.g. a lantern has a metal case and a separate warm aperture.
export const surfaces = {
  stone:
    'watchtower breachTower towerRuin curtainWall breachWall footing snappedPillar fallenPillar bluePillar starApse courtSteps starPost compassDial brokenDial moonDial riverOne starOwl greyStag trailCairn fiveLintel sevenRing riverSeal grainSeal starSeal trailSeal whiteWolf archNorth cutSouth headstone crypt ivyArch butte ridge monolith colossus stoneSteps-side cap wall arch fireplace sarcophagus statue altar rubble well broken pillar boulder stone cobblestone snow-wall setts bedrock frost ledge scree lighthouse rampart lancet portal stoneSteps crag snowRock basalt overhang lode rockLip fault spires mossSlab dripstone talus cutStone cutRock crackedSetts stoneChips cinders oldSetts',
  wood: 'yardarm cabin casks sideLeaf cottage garden station toolBench chalkboard lectern townhouse vardo bleachers stage fruitCart unicorn breach toyHeap openTrunk flotsam coatStand washstand firewood toyBench reel trolley fishTub ledger bookshelf-side bookshelf-back cabinet-side cabinet-back counter-back stairs-side table table-end crate counter bar-end bench-end chair oak-bay oak-window oak-post seat-side seat-back feast-end feast oak-sill oak-side oak-door door-side ale-sign palisade footbridge deck bench door bookshelf cabinet stall fence cart bridge barrel chest log stump wood bakery warehouse lodge snow-stall planks bollard catch wharf gangway cargo skiff mainmast foremast helm hatch stairs gunwale hull prow stern confection pantry bunks cutTimber wornBoards heartwood',
  metal:
    'goldHare grainHearth orrery ironGate cellBars ironFence engine tracks gearbox retort trapeze hoops harp pipes valve gauge pierLamp cookpot lantern sconce streetlamp beacon belfry winch tether kettle grate boiler',
  glass: 'carWindow reagents crystal amethyst stormShard',
  plant: 'mangrove cactus hibiscus windfall reeds oak pine bush grass snow-pine yule garland yuleGoat oldRoots ivyBed pasture',
  fabric:
    'pennant canopy luggage plushSeat bigTop shelter circusRing screen linen bedroll tent-side tent-back plushSeat-back plushSeat-side bed bed-end rug-wine rug-teal tent sacks ropeway fallenSail mantle',
  water: 'riverFont puddle water sea tarn fountain eddy strand seepage',
  ice: 'slush floes ice ice-shelf iceEdge glacier grotto serac stalagmite cutIce',
  earth: 'ruts sand dirt cutSand cutEarth trampled clay',
  snow: 'snow drift snowSkirt',
  animal: 'horseLine',
  paper: 'letters firGifts',
  food: 'cookies flour candySack',
  fiber: 'coil creel',
  flame: 'fire',
} as const

export const material = new Map(
  Object.entries(surfaces).flatMap(([kind, names]) => names.split(' ').map((name) => [name, kind] as const)),
)
export const reflective = (name: string) => {
  const kind = material.get(name)
  return kind === 'metal' || kind === 'water' || kind === 'ice' || kind === 'glass'
}

// Faces, ground decals and spans have no free-standing silhouette.
export function castsShadow(layer?: string) {
  return layer === undefined
}
