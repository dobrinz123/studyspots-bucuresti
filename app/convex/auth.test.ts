import { expect, test } from "vitest";
import { api } from "./_generated/api";
import { setup } from "./test.setup";

const password = "parola-test-123";

async function userCount(t: ReturnType<typeof setup>) {
  return (await t.run((ctx) => ctx.db.query("users").collect())).length;
}

test("username valid: contul se creeaza si te poti autentifica", async () => {
  const t = setup();
  const up = await t.mutation(api.auth.signUpWithUsernamePassword, { username: "Ana.Pop_1-b", password });
  expect(up.status).toBe("complete");
  const inn = await t.mutation(api.auth.signInWithUsernamePassword, { username: "Ana.Pop_1-b", password });
  expect(inn.status).toBe("complete");
  expect(await userCount(t)).toBe(1);
});

test("limitele de lungime 3 si 30 sunt acceptate", async () => {
  const t = setup();
  expect((await t.mutation(api.auth.signUpWithUsernamePassword, { username: "abc", password })).status).toBe("complete");
  expect((await t.mutation(api.auth.signUpWithUsernamePassword, { username: "a".repeat(30), password })).status).toBe("complete");
});

test("username prea scurt, prea lung, cu caractere invalide sau rezervat: refuzat fara cont", async () => {
  const t = setup();
  const bad: [string, unknown][] = [
    ["a", { error: "USERNAME_TOO_SHORT", minimumLength: 3 }],
    ["", { error: "USERNAME_TOO_SHORT", minimumLength: 3 }],
    ["a".repeat(31), { error: "USERNAME_TOO_LONG", maximumLength: 30 }],
    ["a".repeat(100), { error: "USERNAME_TOO_LONG", maximumLength: 30 }],
    ["ana pop", { error: "USERNAME_HAS_INVALID_CHARACTERS" }],
    [" ana", { error: "USERNAME_HAS_INVALID_CHARACTERS" }],
    ["ana!", { error: "USERNAME_HAS_INVALID_CHARACTERS" }],
    ["ștefan", { error: "USERNAME_HAS_INVALID_CHARACTERS" }],
    ["test_ana", { error: "USERNAME_HAS_INVALID_CHARACTERS" }],
    ["TEST_Ana", { error: "USERNAME_HAS_INVALID_CHARACTERS" }],
  ];
  for (const [username, userError] of bad) {
    const r = await t.mutation(api.auth.signUpWithUsernamePassword, { username, password });
    expect(r, username).toEqual({ status: "error", userError });
  }
  expect(await userCount(t)).toBe(0);
  // "test" fara underscore e permis
  expect((await t.mutation(api.auth.signUpWithUsernamePassword, { username: "tester", password })).status).toBe("complete");
});

test("username luat si parola scurta se raporteaza ca de biblioteca", async () => {
  const t = setup();
  await t.mutation(api.auth.signUpWithUsernamePassword, { username: "maria", password });
  const taken = await t.mutation(api.auth.signUpWithUsernamePassword, { username: "maria", password });
  expect(taken).toEqual({ status: "error", userError: { error: "USERNAME_TAKEN" } });
  const short = await t.mutation(api.auth.signUpWithUsernamePassword, { username: "ion", password: "x" });
  expect(short.status).toBe("error");
  expect(await userCount(t)).toBe(1);
});
