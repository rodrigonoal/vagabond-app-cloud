import { spells } from '@vagabond/rulebook/magic'
import { spellVisual } from '@vagabond/domain/gm-combat-effect'
import { deliveryIds, estimateSpell, type TableCaster } from '@vagabond/domain/spell-calculator'

const caster: TableCaster = {
  level:10, castMax:100, mana:100, hp:100, countPerk:()=>0, gear:{}, instrument:false,
  known:spells.map(({id})=>({id})),
}

export const spellMatrix = spells.flatMap(({id,name,original,aliases,damageBase}) => deliveryIds.flatMap(delivery =>
  (['effect','damage','both'] as const).map(mode => {
    const draft = {spellId:id,delivery,mode}
    const quote = estimateSpell(caster,draft)
    return {id,name,original,aliases,visual:spellVisual(id),delivery,mode,damageBase,valid:!!quote,
      delayed:!!quote?.prep,damageDice:quote?.damageDice?.count,
      widened:!!estimateSpell(caster,{...draft,lineWidthSteps:1}),
      upcast:!!estimateSpell(caster,{...draft,damageSteps:1}) || !!estimateSpell(caster,{...draft,effectSteps:1})}
  })))

if (process.argv.includes('--manifest')) console.log(JSON.stringify(spellMatrix.filter(row=>row.valid),null,2))