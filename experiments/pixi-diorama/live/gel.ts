
import { Filter, GlProgram } from 'pixi.js'

const vertex = [
  'in vec2 aPosition;',
  'out vec2 vTextureCoord;',
  'uniform vec4 uInputSize, uOutputFrame, uOutputTexture;',
  'void main() {',
  '  vec2 p = aPosition * uOutputFrame.zw + uOutputFrame.xy;',
  '  gl_Position = vec4(p.x * 2.0/uOutputTexture.x - 1.0, p.y * 2.0*uOutputTexture.z/uOutputTexture.y - uOutputTexture.z, 0.0, 1.0);',
  '  vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);',
  '}',
].join('\n')
const fragment = [
  'in vec2 vTextureCoord;',
  'out vec4 finalColor;',
  'uniform sampler2D uTexture;',
  'uniform vec4 uInputSize, uInputClamp;',
  'uniform float uVariant;',
  'float alphaAt(vec2 uv) {',
  '  if (uv.x < uInputClamp.x || uv.y < uInputClamp.y || uv.x > uInputClamp.z || uv.y > uInputClamp.w) return 0.0;',
  '  return texture(uTexture, uv).a;',
  '}',
  'void main() {',
  '  vec2 uv = vTextureCoord;',
  '  vec4 source = texture(uTexture, uv);',
  '  vec3 c = source.rgb * (255.0 / max(source.a, 0.001));',
  '  float hi = max(max(c.r,c.g),c.b), lo = min(min(c.r,c.g),c.b);',
  '  vec2 x = vec2(uInputSize.z,0.0), y = vec2(0.0,uInputSize.w);',
  '  bool complete = alphaAt(uv-x)*alphaAt(uv+x)*alphaAt(uv-y)*alphaAt(uv+y) > 0.0;',
  '  bool protectedInk = (uVariant == 2.0 && c.g <= c.r) || (uVariant == 3.0 && c.r > c.b) ||',
  '    (uVariant == 4.0 && c.r > 130.0) || (uVariant != 1.0 && c.r > c.g*1.35 && c.r > c.b*1.25);',
  '  finalColor = complete && hi >= 67.0 && lo <= 169.0 && !(hi >= 241.0 && c.g > 180.0) && !protectedInk',
  '    ? source * 0.84 : source;',
  '}',
].join('\n')

export function gelFilter(value: number) {
  return new Filter({
    glProgram: GlProgram.from({ vertex, fragment, name: 'live-gel-material', preferredFragmentPrecision: 'highp' }),
    resources: { variant: { uVariant: { value, type: 'f32' } } },
  })
}
