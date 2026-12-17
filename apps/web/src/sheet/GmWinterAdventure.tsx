import { useState } from 'react'
import { currentGmEncounter, currentGmSession, decodeGmArchive, gmLimits, patchGmEncounter, patchGmSession } from '@vagabond/domain/gm-table'
import type { GmTable } from '@vagabond/domain/gm-table'
import { PlayDialog } from './PlayDialog'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useT } from './language'
import { addWinterAdventure, canOpenBay, openWinterBay, setWorkshopWater, winterParty, workshopWater } from './gm-winter-adventure'

type Props = {
  table: GmTable
  edit: (apply: (current: GmTable) => GmTable, scope?: string, label?: string) => void
  closeMenu: () => void
}

export function GmWinterAdventure({ table, edit, closeMenu }: Props) {
  const t = useT()
  const [dialog, setDialog] = useState<'maps' | 'pump' | 'bay'>()
  const [template, setTemplate] = useState<GmTable>()
  const [failed, setFailed] = useState(false)
  const [start, setStart] = useState(1)
  const [area, setArea] = useState(1)
  const session = currentGmSession(table)
  const board = currentGmEncounter(session)
  const flooded = workshopWater(session)
  const close = () => setDialog(undefined)
  const load = async () => {
    closeMenu()
    setDialog('maps')
    if (template) return
    setFailed(false)
    try {
      const archive = await import('../../../../docs/sprite-studies/production/environment/titio/titio-do-doce.json')
      const decoded = decodeGmArchive(archive.default)
      if (decoded) setTemplate(decoded)
      else setFailed(true)
    } catch { setFailed(true) }
  }
  const chapter = template?.sessions.find(s => s.id === start)
  const full = !!template && table.sessions.length + template.sessions.length > gmLimits.sessions
  return <>
    <button type="button" className="gm-button" onClick={() => { void load() }}>Titio do Doce</button>
    {canOpenBay(board) && <button type="button" className="gm-button" onClick={() => {
      closeMenu()
      setDialog('bay')
    }}>{t('Abrir passagem da baía', 'Open the bay passage')}</button>}
    {dialog === 'bay' && <PlayDialog title={t('Abrir passagem da baía', 'Open the bay passage')}
      className="gm-refined-dialog" open onClose={close}
      footer={<button type="button" className="button" onClick={() => {
        edit(current => patchGmEncounter(current, session.id, board.id, openWinterBay),
          session.id + ':' + board.id, t('Abertura da baía', 'Bay breach'))
        close()
      }}>{t('Abrir passagem', 'Open passage')}</button>}>
      <p>{t('Após a explosão, a parede oeste cede. Rodolpho entra se houver espaço na água. O combate continua neste mapa.',
        'After the explosion the west wall falls. Rodolpho enters if there is space in the water. Combat continues on this map.')}</p>
    </PlayDialog>}
    {flooded !== undefined && <button type="button" className="gm-button" onClick={() => {
      closeMenu()
      setDialog('pump')
    }}>{t('Bomba das oficinas', 'Workshop pump')}</button>}
    {dialog === 'pump' && flooded !== undefined && <PlayDialog title={t('Bomba das oficinas', 'Workshop pump')}
      className="gm-refined-dialog" open onClose={close}
      footer={<button type="button" className="button" onClick={() => {
        edit(current => patchGmSession(current, session.id, s => setWorkshopWater(s, !flooded)),
          String(session.id), t('Bomba das oficinas', 'Workshop pump'))
        close()
      }}>{flooded ? t('Drenar áreas 10–13', 'Drain areas 10–13') : t('Restaurar água', 'Restore water')}</button>}>
      <p>{t('Aplique ao fim de uma Cena após mudar a alavanca da área 9.',
        'Apply one Scene after changing the lever in area 9.')}</p>
      <p>{flooded ? t('30 cm de água → Piso seco', '30 cm of water → Dry floor')
        : t('Piso seco → 30 cm de água', 'Dry floor → 30 cm of water')}</p>
    </PlayDialog>}
    {dialog === 'maps' && <PlayDialog title="Titio do Doce" className="gm-refined-dialog" open onClose={close}
      footer={<button type="button" className="button" disabled={!template || full} onClick={() => {
        if (!template || full) return
        edit(current => addWinterAdventure(current, template, start, area))
        close()
      }}>{t('Adicionar aventura', 'Add adventure')}</button>}>
      {failed ? <p role="alert">{t('Não foi possível carregar os mapas.', 'Could not load maps.')}</p>
        : !template || !chapter ? <p role="status">{t('Carregando mapas…', 'Loading maps…')}</p>
        : full ? <p role="alert">{t('A aventura requer três sessões livres.', 'Three free session slots required.')}</p>
        : <div className="gm-form">
          <p>{t('Adiciona três sessões em português e mantém as sessões e fichas atuais.',
            'Adds three sessions in Portuguese and keeps your current sessions and characters.')}</p>
          <ChoiceField className="field" label={t('Começar na sessão', 'Start in session')}>
            <Selection value={start} onChange={value => { setStart(Number(value)); setArea(1) }}>
              {template.sessions.map(s => <ChoiceOption key={s.id} value={s.id}>{s.name}</ChoiceOption>)}
            </Selection>
          </ChoiceField>
          <ChoiceField className="field" label={t('Mapa inicial', 'Starting map')}>
            <Selection searchable={chapter.encounters.length > 12} value={area} onChange={value => setArea(Number(value))}>
              {chapter.encounters.map(b => <ChoiceOption key={b.id} value={b.id}>{b.name}</ChoiceOption>)}
            </Selection>
          </ChoiceField>
          <p className="quiet">{winterParty(table).map(hero => hero.name).join(' · ') ||
            t('Adicione protagonistas à mesa quando quiser.', 'Add heroes whenever you are ready.')}</p>
        </div>}
    </PlayDialog>}
  </>
}
