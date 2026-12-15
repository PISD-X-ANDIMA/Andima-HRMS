import assert from "node:assert/strict";
import { createRequire } from "node:module";
import pg from "pg";

const { PGHOST, PGUSER, PGDATABASE } = process.env;
assert.match(PGHOST, /^\/tmp\/d4-test\.[a-zA-Z0-9]+$/);
assert.equal(PGUSER, "d4_local_test");
assert.equal(PGDATABASE, "d4_migration_test");
const { D4_ME_SQL, D4_ROLE_SQL, VIRTUAL_RELATIONS, D4_PORTED_FUNCTIONS_SQL, d4ReadFilterSql, prepareD4Insert } =
  createRequire(import.meta.url)(PGHOST + "/d4-rules.js");
const client = new pg.Client({ host: PGHOST, database: PGDATABASE, user: PGUSER });
const query = (sql, values) => client.query(sql, values);
const one = async (sql, values) => (await query(sql, values)).rows[0];

async function actor(name, role) {
  const account = await one("select id, auth_user_id from b2_register where full_name = $1", [name]);
  await query("select set_config('request.jwt.claim.sub',$1,false)", [account.auth_user_id]);
  const ctx = await one(`select ${D4_ROLE_SQL} as role, ${D4_ME_SQL} as me`);
  assert.deepEqual(ctx, { role, me: account.id });
  return { ...ctx, sub: account.auth_user_id };
}

const guard = (ctx, table, row) => prepareD4Insert(table, [row], ctx, new Set(["actor_auth_user_id", "actor_employee_id"]), () => null);
const summary = () => one("select * from d4_mid_hrms_summary where period = to_char(now() at time zone 'Asia/Jakarta','YYYY-MM')");

async function exercise() {
  const director = await actor("Charlie", "MANAGEMENT");
  const manager = await actor("Bravo", "MANAGER");
  const hr = await actor("Mercury", "HR");
  const employee = await actor("Alfa", "EMPLOYEE");
  const daily = "d4_kpi_daily_entries", reviews = "d4_kpi_assessments";
  assert.ok(guard(director, daily, { employee_id: director.me }));
  assert.ok(guard(manager, reviews, { employee_id: employee.me }));
  assert.ok(guard(employee, daily, { employee_id: manager.me }));
  assert.ok(guard(hr, reviews, { employee_id: hr.me }));
  assert.ok(guard(hr, "d4_period_reopenings", {}));
  const row = { employee_id: employee.me, actor_auth_user_id: manager.sub };
  assert.equal(guard(hr, reviews, row), null);
  assert.equal(row.actor_auth_user_id, hr.sub);
  assert.equal(row.actor_employee_id, hr.me);
  const feedback = await one(VIRTUAL_RELATIONS.d4_feedback_access.sql);
  assert.equal(feedback.employee_id, (await one("select id from d3_employee where full_name='Alfa'")).id);
  assert.equal(feedback.app_role, "EMPLOYEE");
  assert.equal((await query(VIRTUAL_RELATIONS.d4_employee.sql)).rowCount, 1);
  console.log("PASS HR Manager, Manager, director, employee, own D3 identity, actor attribution");

  const date = await one("select to_char(now() at time zone 'Asia/Jakarta','YYYY-MM-DD') as today");
  const period = date.today.slice(0, 7);
  const { rows: indicators } = await query("select indicator_order,kpi_name,weight_percent from d4_kpi_catalog_rows where source_version='V6' and role_order=1011 order by indicator_order");
  assert.equal(indicators.length, 2);
  const lines = JSON.stringify(indicators.map((k, i) => ({ ...k, raw_score: [90, 70][i] })));
  const saveDay = (scores, day = date.today) => query(`
    insert into d4_kpi_daily_entries (employee_id,entry_date,period,role_order,role_name,definition_version,lines,actor_auth_user_id)
    values ($1,$2,$3,1011,'Alfa','V6',$4,$5) returning overall_score,lines`, [employee.me, day, period, scores, employee.sub]);
  await assert.rejects(saveDay("[]"), /katalog/);
  await assert.rejects(saveDay(lines, "2000-01-01"), /bulan berjalan/);
  const saved = (await saveDay(lines)).rows[0];
  assert.equal(saved.overall_score, "82.00");
  assert.ok(saved.lines.every(line => line.d1_kpi_id));
  await assert.rejects(saveDay(lines), { code: "23505" });
  assert.equal((await query("select * from d4_kpi_scores_for_d1")).rowCount, 2);
  console.log("PASS D1 mapping, 60/40 weighted score, invalid input, one save per day");

  await actor("Mercury", "HR");
  const review = () => one(`
    insert into d4_kpi_assessments (employee_id,period,role_order,role_name,definition_version,lines,status,
      general_notes,evidence_reference,actor_auth_user_id,actor_employee_id)
    values ($1,$2,1011,'Alfa','V6',$3,'completed','Test','Test',$4,$5) returning id`,
    [employee.me, period, lines, hr.sub, hr.me]);
  const first = await review();
  await review();
  await assert.rejects(review(), /sudah pernah direvisi/);
  const past = () => query(`
    insert into d4_kpi_assessments (employee_id,period,role_order,role_name,definition_version,lines,status,
      general_notes,evidence_reference,actor_auth_user_id,actor_employee_id)
    select $1,'2026-09',6,min(role_name),'V5.1',
      jsonb_agg(jsonb_build_object('indicator_order',indicator_order,'kpi_name',kpi_name,
      'weight_percent',weight_percent,'raw_score',4) order by indicator_order),'completed','Test','Test',$2,$3
    from d4_kpi_catalog_rows where role_order=6 and source_version='V5.1'`, [employee.me, hr.sub, hr.me]);
  await past();
  await assert.rejects(past(), /sudah ditutup/);
  assert.equal((await summary()).performance_review_complete, "1");
  assert.equal((await summary()).average_performance, "1");
  console.log("PASS first late finalization, locked history, one revision, latest score only");

  await query(D4_PORTED_FUNCTIONS_SQL);
  const need = await one("select pg_temp.d4_create_development_need($1,'performance_context',$2,'Test','Low','') as id", [employee.me,first.id]);
  assert.equal((await summary()).need_training, "1");
  const training = await one("select pg_temp.d4_create_training_record($1,$2,'Test',$3,'In Progress','','') as id", [employee.me,need.id,date.today]);
  assert.equal((await summary()).training_in_progress, "1");
  assert.equal((await summary()).need_training, "0");
  await query("insert into d4_training_versions(training_id,revision,status,actor_auth_user_id,actor_employee_id) values ($1,2,'Cancelled',$2,$3)", [training.id,hr.sub,hr.me]);
  assert.equal((await summary()).training_in_progress, "0");
  assert.equal((await summary()).need_training, "1");
  assert.equal((await summary()).total_employees, "4");
  const other = await actor("Alfa", "EMPLOYEE");
  await assert.rejects(query("select pg_temp.d4_create_training_record($1,$2,'Test',$3,'In Progress','','')", [other.me,need.id,date.today]), { code: "42501" });
  console.log("PASS training, cancellation, MID totals, employee write denied");
}

await client.connect();
try {
  assert.equal((await one("select count(*) from d4_kpi_role_catalog")).count, "100");
  if (process.argv.includes("--verify")) {
    assert.equal((await one("select count(*) from d4_kpi_daily_entries")).count, "1");
    assert.equal((await one("select count(*) from d4_kpi_assessments")).count, "3");
    assert.equal((await summary()).need_training, "1");
    assert.equal((await summary()).average_performance, "1");
    console.log("PASS repeated migrations preserve records, catalog and totals");
  } else {
    await exercise();
  }
  await actor("Alfa", "EMPLOYEE");
  assert.equal((await query(`select * from d4_training_versions t where ${d4ReadFilterSql("d4_training_versions", "t")}`)).rowCount, 2);
  await query("update b2_register set registration_status = 'PENDING' where full_name = 'Alfa'");
  assert.equal((await query(`select * from d4_training_versions t where ${d4ReadFilterSql("d4_training_versions", "t")}`)).rowCount, 0);
  await query("update b2_register set registration_status = 'APPROVED' where full_name = 'Alfa'");
  console.log("PASS pending account cannot read history");
} finally {
  await client.end();
}
