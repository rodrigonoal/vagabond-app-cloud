import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { Music } from 'lucide-react'
import { virtuosoBenefits } from '@vagabond/domain/sheet-tracking'
import type { VirtuosoBenefit } from '@vagabond/domain/sheet-tracking'
import { Section, SelectField } from './controls'
import { useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'

export function PlayVirtuoso({ sheet, state, change }: SheetProps) {
  const t = useT()
  const field = useId()
  const [selected, setSelected] = useState<VirtuosoBenefit | ''>()
  if (!sheet.features.some(({ id }) => id === 'virtuoso')) return null

  const active = state.tracking?.virtuoso
  const difficulty = sheet.skillList.find(({ id }) => id === 'performance')?.difficulty
  const climax = sheet.features.some(({ id }) => id === 'bard-climax')
  const benefits = {
    inspiration: { name: t('Inspiração', 'Inspiration'), rule: t(
      `+${climax ? 'd6!' : 'd6'} nas rolagens de cura do grupo.`,
      `+${climax ? 'd6!' : 'd6'} to the party’s Healing rolls.`,
    ) },
    resolve: { name: t('Resolução', 'Resolve'), rule: t('O grupo tem Vantagem nos Testes de Resistência.', 'The party has Favor on Saves.') },
    valor: { name: t('Valor', 'Valor'), rule: t('O grupo tem Vantagem nos Testes de ataque e Conjuração.', 'The party has Favor on Attack and Cast Checks.') },
  }
  const close = () => setSelected(undefined)
  const record = (virtuoso: VirtuosoBenefit | undefined) => change({ tracking: { ...state.tracking, virtuoso } })

  return <Section id="virtuoso-jogo" title={t('Virtuoso', 'Virtuoso')} icon={<Music size={20} aria-hidden="true" />} active={!!active}
    lead={<span className="play-heading-actions">
    {active && <button className="play-calculator-button" type="button" onClick={() => record(undefined)}>
      {t('Encerrar', 'End')}
    </button>}
    <button className="play-calculator-button play-virtuoso-button" type="button" aria-haspopup="dialog" onClick={() => setSelected('')}>
      <Music size={16} aria-hidden="true" />{t('Tocar', 'Perform')}
    </button>
  </span>}>
    {active ? <div role="status">
      <p><strong>{benefits[active].name}</strong> · {benefits[active].rule}</p>
      <p className="quiet">{t('Encerre ao fim da rodada.', 'End at the end of the Round.')}</p>
    </div> : <p className="quiet">{t('Nenhum benefício ativo.', 'No active benefit.')}</p>}
    {selected !== undefined && <PlayDialog title="Virtuoso" mechanic="virtuoso" open onClose={close} footer={
      <Button variant="contained" disabled={!selected} onClick={() => {
        if (!selected) return
        record(selected)
        close()
      }}>{t('Confirmar sucesso', 'Confirm success')}</Button>
    }>
      <p>{t('Gaste uma Ação ou abra mão do Movimento. Escolha um benefício e faça um teste de Atuação. Só confirme se passar.',
        'Use your Action or skip your Move. Choose a benefit and make a Performance Check. Only confirm on a pass.')}</p>
      <p>{t('Atuação', 'Performance')} · <strong>{difficulty ?? '—'}</strong></p>
      <SelectField id={field} label={t('Benefício', 'Benefit')} value={selected}
        options={virtuosoBenefits.map((id) => ({ id, name: benefits[id].name }))}
        onChange={(id) => setSelected(virtuosoBenefits.find((benefit) => benefit === id) ?? '')} />
      {selected && <p className="quiet">{benefits[selected].rule}</p>}
    </PlayDialog>}
  </Section>
}
