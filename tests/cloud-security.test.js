import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const alice = "11111111-1111-4111-8111-111111111111",
  bob = "22222222-2222-4222-8222-222222222222";
test("database denies anonymous access, cross-account reads, direct writes and inactive-member reads", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema public,auth to anon,authenticated,service_role;`,
    );
    await db.exec(
      await readFile(
        new URL("../supabase/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.exec(
      `insert into auth.users values ('${alice}'),('${bob}');insert into public.app_members(user_id,username,email) values ('${alice}','alice','alice@example.com'),('${bob}','bob','bob@example.com');insert into public.scenario_workspaces(owner_id,document) values ('${alice}','{"cases":[{"name":"Alice private"}]}'),('${bob}','{"cases":[{"name":"Bob private"}]}');`,
    );
    await db.exec("set role anon");
    for (const table of [
      "app_members",
      "scenario_workspaces",
      "scenario_shares",
      "app_settings",
      "invites",
      "scenario_publications",
      "model_announcements",
    ])
      await assert.rejects(
        db.query(`select * from public.${table}`),
        /permission denied/,
      );
    await db.exec(
      `reset role;set role authenticated;select set_config('request.jwt.claim.sub','${alice}',false);`,
    );
    const { rows } = await db.query(
      "select owner_id,document from public.scenario_workspaces",
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].owner_id, alice);
    assert.equal(
      (
        await db.query(
          `select * from public.scenario_workspaces where owner_id='${bob}'`,
        )
      ).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select * from public.app_members")).rows.length,
      1,
    );
    await assert.rejects(
      db.query(
        `update public.scenario_workspaces set document='{"cases":[{}]}'`,
      ),
      /permission denied/,
    );
    await assert.rejects(
      db.query(
        `insert into public.scenario_workspaces(owner_id,document) values ('${alice}','{"cases":[{}]}')`,
      ),
      /permission denied/,
    );
    await assert.rejects(
      db.query("delete from public.scenario_workspaces"),
      /permission denied/,
    );
    await assert.rejects(
      db.query(`update public.app_members set role='owner'`),
      /permission denied/,
    );
    await assert.rejects(
      db.query("select * from public.scenario_shares"),
      /permission denied/,
    );
    // Invite codes are service-only, even for the owner who created them.
    await db.exec(
      `reset role;insert into public.invites(code_hash,created_by,expires_at) values ('y','${alice}',now()+interval '7 days');insert into public.scenario_publications(owner_id,case_id,content_hash) values ('${bob}','b1','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');set role authenticated;select set_config('request.jwt.claim.sub','${alice}',false);`,
    );
    // A member sees only their own row, so other people's emails stay hidden.
    assert.deepEqual(
      (await db.query("select email from public.app_members")).rows,
      [{ email: "alice@example.com" }],
    );
    // Published cases are read only through scenario-api, which checks membership.
    for (const table of [
      "invites",
      "scenario_publications",
      "model_announcements",
    ]) {
      await assert.rejects(
        db.query(`select * from public.${table}`),
        /permission denied/,
      );
      await assert.rejects(
        db.query(`delete from public.${table}`),
        /permission denied/,
      );
    }
    await assert.rejects(
      db.query(
        `insert into public.scenario_publications(owner_id,case_id,content_hash) values ('${alice}','x','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')`,
      ),
      /permission denied/,
    );
    for (const change of [
      "username='mallory'",
      "email='mallory@example.com'",
      "notify_new_models=false",
    ])
      await assert.rejects(
        db.query(`update public.app_members set ${change}`),
        /permission denied/,
      );
    await db.exec(
      `reset role;update public.app_members set active=false where user_id='${alice}';set role authenticated;`,
    );
    assert.equal(
      (await db.query("select * from public.scenario_workspaces")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});
