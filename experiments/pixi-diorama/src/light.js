
import {Mesh, MeshGeometry, Shader} from 'pixi.js'

// Localized additive light uses the sampled tactical receiver field. The
// underlying illustrated tone and the rest of the map remain untouched.
const vertex=`
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main(){
  vec3 position=uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(aPosition,1.0);
  gl_Position=vec4(position.xy,0.0,1.0);
  vUV=aUV;
}
`
const fragment=`
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uField;
uniform vec2 uSource;
uniform vec2 uSpan;
uniform vec3 uTone;
uniform float uStrength;
uniform float uTime;
void main(){
  vec2 local=vUV*2.0-1.0;
  vec2 p=uSource+local*uSpan;
  vec3 receiver=texture(uField,p).rgb;
  vec3 origin=texture(uField,uSource).rgb;
  float factor=1.0-smoothstep(0.06,1.0,length(local));
  float blocked=0.0;
  for(int step=1;step<9;step++){
    float s=float(step)/9.0;
    vec3 part=texture(uField,mix(uSource,p,s)).rgb;
    float wall=smoothstep(.72,.96,part.b);
    float ridge=smoothstep(.16,.29,part.g-mix(origin.g,receiver.g,s));
    blocked=max(blocked,max(wall,ridge)*smoothstep(.10,.30,s));
  }
  float gx=texture(uField,p+vec2(.003,0)).g-texture(uField,p-vec2(.003,0)).g;
  float gy=texture(uField,p+vec2(0,.004)).g-texture(uField,p-vec2(0,.004)).g;
  vec3 normal=normalize(vec3(-gx*6.0,-gy*6.0,1.0));
  vec3 direction=normalize(vec3(-local,.45));
  float tilt=.57+.43*max(0.0,dot(normal,direction));
  float water=(1.0-smoothstep(.02,.15,abs(receiver.b-.35)));
  float sheen=water*pow(.5+.5*cos(p.x*140.0-p.y*90.0+uTime*4.0),5.0)*.20;
  float ao=1.0-.17*smoothstep(.10,.38,abs(receiver.g-origin.g));
  float energy=factor*factor*uStrength*(.44+receiver.r*.56)*(1.0-blocked*.82)*tilt*ao;
  finalColor=vec4(uTone*energy*(1.0+sheen),energy);
}
`
const geometry = new MeshGeometry({
  positions:new Float32Array([-1,-1,1,-1,1,1,-1,1]),
  uvs:new Float32Array([0,0,1,0,1,1,0,1]),
  indices:new Uint32Array([0,1,2,0,2,3]),
})

export function localLight(field, width, height) {
  const shader=Shader.from({
    gl:{vertex,fragment},
    resources:{
      uField:field.source,
      light:{
        uSource:{value:[0,0],type:'vec2<f32>'},
        uSpan:{value:[0,0],type:'vec2<f32>'},
        uTone:{value:[1,.62,.3],type:'vec3<f32>'},
        uStrength:{value:0,type:'f32'},
        uTime:{value:0,type:'f32'},
      },
    },
  })
  const mesh=new Mesh({geometry,shader})
  mesh.blendMode='add'
  mesh.visible=false
  const uniforms=shader.resources.light.uniforms
  function place(x,y,radius,strength,now,color=[1,.64,.34]){
    mesh.position.set(x,y)
    mesh.scale.set(radius,radius*.62)
    uniforms.uSource[0]=x/width
    uniforms.uSource[1]=y/height
    uniforms.uSpan[0]=radius/width
    uniforms.uSpan[1]=radius*.62/height
    uniforms.uTone=color
    uniforms.uStrength=strength
    uniforms.uTime=now
    mesh.visible=strength>.001
  }
  return {mesh,place}
}
