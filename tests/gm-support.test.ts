import { expect, it } from 'vitest'
import { anatomy, obscures, silhouette } from '../apps/web/src/sheet/gm-support'

// Test masks deliberately include transparent padding and disconnected feet.
function sample(lines: string[]) {
  const width = lines[0].length, height = lines.length
  const data = new Uint8ClampedArray(width * height * 4)
  lines.forEach((line, y) => Array.from(line).forEach((value, x) => {
    data[(x + y * width) * 4 + 3] = value === '#' ? 255 : 0
  }))
  return silhouette({ data, width, height })!
}

it('keeps individual foot contacts within the ink instead of centering the whole image', () => {
  const upright = sample(['........','..####..','..####..','..####..','..#..#..','..#..#..','..#..#..','........'])
  expect(upright.bottom).toBe(7 / 8)
  expect(upright.spans).toEqual([{x:2.5/8,width:1/8},{x:5.5/8,width:1/8}])
})

it('identifies painted obstructions without cutting into either sprite', () => {
  const filled = sample(Array(32).fill('#'.repeat(32)))
  const emptyCenter = sample(Array(32).fill('###' + '.'.repeat(26) + '###'))
  const small = { rect: {width: 40,height: 40,left:30,top:30}, shape:filled, depth:4 }
  const huge = { rect: {width:100,height:100,left:0,top:0}, shape:filled, depth:8 }
  expect(obscures(huge, small)).toBe(true)
  expect(obscures({...huge,shape:emptyCenter}, small)).toBe(false)
  expect(obscures({...huge,depth:2}, small)).toBe(false)
  expect(obscures(huge, {...small,rect:{...small.rect,left:97}})).toBe(false)
  expect(obscures({...small,depth:8}, small)).toBe(true)
})

it('separates the state of a flyer, a corpse and the living base for each family', () => {
  expect(anatomy('ghost', true)).toBe('spirit')
  expect(anatomy('green-slime')).toBe('gel')
  expect(anatomy('horse-draft')).toBe('beast')
  expect(anatomy('snake-giant-constrictor')).toBe('coil')
  expect(anatomy('sea-serpent')).toBe('aquatic')
  expect(anatomy('ogre')).toBe('heavy')
  expect(anatomy('ogre', true)).toBe('flying')
  expect(anatomy('ogre', true, true)).toBe('fallen')
  expect(anatomy('goblin')).toBe('feet')
})
