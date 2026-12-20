// Native landmark studies. Each row is reviewed against comparisons/<family>
// before it can enter the development guide library.
const wing={graph:'wing',span:22/31,shoulder:55,chin:52,feet:[[32.5,92],[58.5,92]],arm:1,hip:.85,leg:.95,foot:1.1875}
const horse={graph:'centaur',arm:.82}
export const calibrations=[
  {...horse,id:'centaur/feminine',profile:'slender',span:19/31,crown:13,chin:43,width:28,iris:33,shoulder:47,
    leg:27/26,feet:[[29.5,92],[15,92],[67,92],[49,92]],trot:[[29.5,92],[17.5,85],[67,92],[48,88]]},
  {...horse,id:'centaur/masculine',profile:'standard',span:23/31,crown:14,chin:44,width:29,iris:31.5,shoulder:49,
    leg:25/26,feet:[[35.5,92],[19,92],[68,92],[49,92]],trot:[[35.5,92],[21.5,86],[68,92],[48,87]]},
  {...wing,id:'harpy/feminine',profile:'slender',crown:17,iris:43.06,width:36},
  {...wing,id:'harpy/masculine',profile:'standard',crown:16,iris:42.61,width:37},
  {id:'orc/feminine',profile:'broad',crown:9,chin:50,iris:30.21,shoulder:55,feet:[[24.5,92],[61.5,92]],
    width:43,span:1.22,foot:1.1875},
  {id:'orc/masculine',profile:'broad',crown:11,chin:53,iris:33.05,shoulder:58,feet:[[28,92],[66.5,92]],
    width:47,span:1.3,foot:1.5},
  {id:'dwarf/feminine',profile:'short-standard',crown:18,chin:56,iris:41.79,shoulder:62,feet:[[29,92],[68,92]],
    width:41,span:1,arm:.9,leg:.82,foot:1.25,hip:1.36},
  {id:'dwarf/masculine',profile:'short-broad',crown:16,chin:60,iris:41.08,shoulder:64,feet:[[29.5,92],[66.5,92]],
    width:45,span:1.25,arm:.86,leg:.74,foot:1.3125,hip:1.31},
  {id:'elf/feminine',profile:'very-slender',crown:8,chin:44,iris:33.7,shoulder:51,feet:[[40,92],[51,90]]},
  {id:'elf/masculine',profile:'slender',crown:10,chin:48,iris:37.73,shoulder:54,feet:[[33.5,92],[61,92]]},
  {id:'halfling/feminine',profile:'short-slender',span:27/31,crown:26,chin:61,width:35,iris:48.14,shoulder:63,
    arm:.78,foot:.84,feet:[[31.5,92],[59.5,92]]},
  {id:'halfling/masculine',profile:'short-slender',span:30/31,crown:27,chin:63,width:36,iris:49.42,shoulder:66,
    arm:.78,foot:1,feet:[[33.5,92],[59.5,92]]},
  {id:'goblin/feminine',profile:'short-slender',span:27/31,crown:21,chin:57,width:37,iris:43.03,shoulder:63,
    arm:.90,referenceFeet:[[34,92],[61,91]],feet:[[34,92],[61,92]],ears:true},
  {id:'goblin/masculine',profile:'short-slender',span:29/31,crown:22,chin:60,width:42,iris:44.36,shoulder:66,
    arm:.90,foot:1,feet:[[33.5,92],[62,92]],ears:true},
  {id:'kobold/feminine',profile:'short-standard',span:27/31,crown:20,chin:57,width:34,iris:39.11,shoulder:60,
    arm:.96,foot:.9,referenceFeet:[[29.5,92],[61,91]],feet:[[29.5,92],[61,92]],muzzle:true,tail:[[75,68],[76,58]]},
  {id:'kobold/masculine',profile:'short-standard',span:29/31,crown:20,chin:60,width:38,iris:39.13,shoulder:61,
    arm:.96,foot:1.10,hip:1.04,feet:[[31.5,92],[65,92]],muzzle:true,tail:[[77,72],[78,60]]},
  {id:'golem/feminine',profile:'broad',span:36/31,crown:0,chin:47,width:46,iris:29.18,shoulder:54,
    arm:.98,hip:1.42,hand:1.26,foot:1.35,wristLift:1.75,elbowMin:30,elbowMax:162,heavy:true,
    referenceFeet:[[21.5,92],[66,91]],feet:[[21.5,92],[66,92]]},
  {id:'golem/masculine',profile:'broad',span:40/31,crown:-6,chin:50,width:59,iris:20.75,shoulder:56,
    arm:.98,hip:1.28,hand:1.55,foot:1.56,wristLift:3.3,elbowMin:30,elbowMax:162,heavy:true,
    feet:[[27.5,92],[65.5,92]]},
]
export const fittedIds=new Set(calibrations.map(entry=>entry.id))
export const graphSlot=entry=>entry.graph?entry.id:entry.profile
