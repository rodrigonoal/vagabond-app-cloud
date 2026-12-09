import { PGlite } from '@electric-sql/pglite'
import { expect, it } from 'vitest'
import { initialGmTable, newEncounter, newSession } from '@vagabond/domain/gm-table'
import { restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import type { DeskSnapshot } from '@vagabond/domain/gm-cloud'
import { initializeCampaignDatabase, startIsolatedIdentity } from '../fixtures/isolated-campaign'

it('purges expired and unregistered records while preserving valid desk data and revision integrity', async () => {
  const db = new PGlite()
  const owner = crypto.randomUUID()
  const legacy = crypto.randomUUID()
  const cleanup = '2026-12-10T07:00:00Z'
  await initializeCampaignDatabase(db, [owner, legacy])
  const identity = await startIsolatedIdentity(db, [owner])
  try {
    const table = initialGmTable()
    table.sessions.push(newSession(2, 'Unregistered session'))
    table.sessions[0].encounters.push(newEncounter(2, 'Unregistered encounter'), newEncounter(3, 'Retained briefly'))
    table.sessions[0].nextEncounterId = 4
    table.sessions[0].activeEncounter = 2
    table.activeSession = 2
    const desk = splitCloudDesk(table)
    const { rows: [created] } = await db.query<{ id: string }>(
      "select public.apply_campaign_mutation($1, 'create', null, null, $2, $3, $4::jsonb)->'record'->>'id' as id",
      [owner, crypto.randomUUID(), 'a'.repeat(64), JSON.stringify({ name: 'Retention test', desk })],
    )
    await db.query('update public.campaign_sessions set created_by = $1 where campaign_id = $2 and session_key = 2', [legacy, created.id])
    await db.query('update public.campaign_encounters set created_by = null where campaign_id = $1 and session_key = 1 and encounter_key = 2', [created.id])
    await db.query('delete from public.campaign_encounters where campaign_id = $1 and session_key = 1 and encounter_key = 3', [created.id])
    await db.query("update private.campaign_record_trash set deleted_at = $1::timestamptz - interval '23 hours' where campaign_id = $2", [cleanup, created.id])
    await db.query(`insert into public.heroes (owner_id, name, ancestry_id, class_id, level, ruleset_version, schema_version, state, deleted_at)
      values ($1,'Active','elf','druid',1,'Alpha 5',2,'{}',null),
        ($2,'Unregistered','elf','druid',1,'Alpha 5',2,'{}',null),
        ($1,'Expired','elf','druid',1,'Alpha 5',2,'{}',$3::timestamptz - interval '25 hours'),
        ($1,'Exactly 24 hours','elf','druid',1,'Alpha 5',2,'{}',$3::timestamptz - interval '24 hours')`, [owner, legacy, cleanup])
    await db.query(`insert into private.dice_rolls (user_id,id,configuration,results,created_at)
      values ($1,gen_random_uuid(),'[]','{"groups":[]}',$3::timestamptz - interval '25 hours'),
        ($1,gen_random_uuid(),'[]','{"groups":[]}',$3::timestamptz - interval '2 hours'),
        ($2,gen_random_uuid(),'[]','{"groups":[]}',$3::timestamptz - interval '2 hours')`, [owner, legacy, cleanup])
    const { rows: [first] } = await db.query("select private.purge_unregistered_records($1) as removed", [cleanup])
    expect(first.removed).toEqual({ heroes: 2, sessions: 1, encounters: 1, campaignTrash: 0, diceRolls: 2 })
    expect((await db.query('select name from public.heroes order by name')).rows).toEqual([{ name: 'Active' }, { name: 'Exactly 24 hours' }])
    expect((await db.query('select user_id from private.dice_rolls')).rows).toEqual([{ user_id: owner }])
    const { rows: [snapshot] } = await db.query<{ value: { campaign: { revision: number }; desk: DeskSnapshot } }>(
      'select public.read_campaign_desk($1) as value', [created.id],
    )
    expect(snapshot.value.campaign.revision).toBe(2)
    expect(restoreCloudDesk(snapshot.value.desk)).toMatchObject({ activeSession: 1, sessions: [{ id: 1, activeEncounter: 1, encounters: [{ id: 1 }] }] })
    await db.query('update public.campaigns set owner_id = $1 where id = $2', [legacy, created.id])
    await db.query("insert into public.campaign_members (campaign_id, user_id, role) values ($1,$2,'gm')", [created.id, owner])
    await db.query('update public.campaign_sessions set created_by = null where campaign_id = $1', [created.id])
    const { rows: [second] } = await db.query("select private.purge_unregistered_records($1::timestamptz + interval '2 hours') as removed", [cleanup])
    expect(second.removed).toEqual({ heroes: 1, sessions: 1, encounters: 0, campaignTrash: 1, diceRolls: 0 })
    const { rows: [rebuilt] } = await db.query<{ value: { campaign: { revision: number }; desk: DeskSnapshot } }>(
      'select public.read_campaign_desk($1) as value', [created.id],
    )
    expect(rebuilt.value.campaign.revision).toBe(3)
    expect(restoreCloudDesk(rebuilt.value.desk)).toMatchObject({ activeSession: 2, sessions: [{ id: 2, name: '', encounters: [{ id: 1 }] }] })
    expect((await db.query('select created_by from public.campaign_sessions where campaign_id = $1', [created.id])).rows)
      .toEqual([{ created_by: owner }])
  } finally {
    await identity.close()
    await db.close()
  }
}, 30_000)
