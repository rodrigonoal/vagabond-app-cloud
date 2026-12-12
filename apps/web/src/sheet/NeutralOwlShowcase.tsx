import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import LinearProgress from '@mui/material/LinearProgress'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Snackbar from '@mui/material/Snackbar'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import { PlayDialog } from './PlayDialog'
import { damageTypes, RuleMarkers } from './RuleMarker'
import { ThemeToggle } from './ThemeToggle'
import { LanguageContext } from './language'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import './play-sheet.css'

export default function NeutralOwlShowcase() {
  const [dialog, setDialog] = useState(false)
  const [notice, setNotice] = useState(false)
  const [tab, setTab] = useState('edit')

  return <main className="library-page" data-neutral-owl-showcase
    style={{ maxWidth: '75rem', marginInline: 'auto', padding: '1rem max(1rem, 3vw) 6rem' }}>
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBlockEnd: '1rem' }}>
      <h1>Neutral Owl · Component showcase</h1>
      <LanguageContext.Provider value="en"><ThemeToggle /></LanguageContext.Provider>
    </header>
    <div className="reference-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 22rem), 1fr))', gap: '1rem' }}>
      <section className="reference-card">
        <h2>Actions</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem' }}>
          <Button variant="contained" onClick={() => setDialog(true)}>Open dialog</Button>
          <Button variant="outlined" onClick={() => setNotice(true)}>Show notification</Button>
          <Tooltip title="Resource details"><Button>Details</Button></Tooltip>
          <Button color="error" onClick={() => setDialog(true)}>Discard changes</Button>
          <Button variant="contained" disabled>Save unavailable</Button>
        </div>
        <Tabs value={tab} onChange={(_, value: string) => setTab(value)} aria-label="Sheet mode">
          <Tab value="edit" label="Edit" /><Tab value="play" label="Play" /><Tab value="disabled" label="Locked" disabled />
        </Tabs>
        <p>{tab === 'edit' ? 'Character editor selected.' : 'Play sheet selected.'}</p>
      </section>
      <section className="reference-card">
        <h2>Form states</h2>
        <div style={{ display: 'grid', gap: '.7rem', marginTop: '.6rem' }}>
          <TextField label="Character name" placeholder="Enter a name" slotProps={{ inputLabel: { shrink: true } }} />
          <TextField label="Level" defaultValue="0" error helperText="Choose a level above zero." />
          <ChoiceField label="Class"><Selection defaultValue="wizard">
            <ChoiceOption value="wizard">Wizard</ChoiceOption><ChoiceOption value="vanguard">Vanguard</ChoiceOption>
          </Selection></ChoiceField>
          <FormControlLabel control={<Checkbox defaultChecked />} label="Trained" />
          <RadioGroup row defaultValue="known" aria-label="Spell state">
            <FormControlLabel value="known" control={<Radio />} label="Known" />
            <FormControlLabel value="prepared" control={<Radio />} label="Prepared" />
          </RadioGroup>
        </div>
      </section>
      <section className="reference-card">
        <h2>Feedback</h2>
        <div style={{ display: 'grid', gap: '.6rem', marginTop: '.6rem' }}>
          <Alert severity="info" role="note">Select a participant to open the inspector.</Alert>
          <Alert severity="success" role="note">Character imported.</Alert>
          <Alert severity="warning" role="note"><strong>Unsaved changes</strong><div>Resolve the remaining choices before saving.</div></Alert>
          <Alert severity="error" role="note"><strong>Could not save</strong><div>Check your connection and try again.</div></Alert>
          <LinearProgress aria-label="Loading encounter" />
          <p className="quiet">No encounters match the current filters.</p>
        </div>
      </section>
      <section className="reference-card">
        <h2>Resources and markers</h2>
        <dl>
          <dt>Hit points</dt><dd style={{ color: 'var(--metricHp)', fontWeight: 700 }}>4 / 8</dd>
          <dt>Mana</dt><dd style={{ color: 'var(--metricMana)', fontWeight: 700 }}>3 / 5</dd>
          <dt>Study dice</dt><dd style={{ color: 'var(--metricStudy)', fontWeight: 700 }}>2</dd>
        </dl>
        <RuleMarkers full markers={Object.values(damageTypes).map(({ icon, name, tone }) => ({ icon, label: name, tone }))} />
        <h3>Spell reference</h3>
        <span className="perk-requirement-chip">Trained in Arcana</span>
        <p className="reference-preview">Prerequisite labels and damage types keep their own visual roles.</p>
      </section>
    </div>
    <PlayDialog title="Discard changes?" open={dialog} onClose={() => setDialog(false)} focusClose={false}
      footer={<><Button autoFocus onClick={() => setDialog(false)}>Keep editing</Button>
        <Button color="error" onClick={() => setDialog(false)}>Discard changes</Button></>}>
      <p>The preview will close without changing character data.</p>
    </PlayDialog>
    <Snackbar open={notice} onClose={() => setNotice(false)}>
      <Alert severity="info" role="status" action={<Button onClick={() => setNotice(false)}>Undo</Button>}>Item removed.</Alert>
    </Snackbar>
  </main>
}
