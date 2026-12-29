import { connectDb } from "./db.mjs";

/** Removes the demo account created by `scripts/demo-seed.mjs`. */
const { client } = await connectDb({ quiet: true });
try {
  const result = await client.query("delete from auth.users where email = $1 returning id", [
    "demo@lockin.test",
  ]);
  console.log(result.rows.length ? "Demo account removed." : "No demo account found.");
} finally {
  await client.end().catch(() => {});
}
