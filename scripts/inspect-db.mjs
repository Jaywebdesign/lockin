import { connectDb } from "./db.mjs";

const { client } = await connectDb();
try {
  const version = await client.query("select version() as version, current_setting('server_version_num') as num");
  console.log(version.rows[0]);

  const sigs = await client.query(`
    select p.oid::regprocedure::text as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where p.proname in ('throws_ok', 'lives_ok', 'is_empty', 'is', 'plan', 'finish')
    order by p.proname, p.oid::regprocedure::text
  `);
  for (const row of sigs.rows) console.log(row.signature);

  const fks = await client.query(`
    select conname, conrelid::regclass::text as table_name, pg_get_constraintdef(oid) as def
    from pg_constraint
    where contype = 'f' and connamespace = 'public'::regnamespace
    order by conrelid::regclass::text, conname
  `);
  console.log("\nForeign keys:");
  for (const row of fks.rows) console.log(`${row.table_name}.${row.conname}: ${row.def}`);
} finally {
  await client.end();
}
