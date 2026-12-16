import { expect, test } from "vitest";
import { api } from "./_generated/api";
import { insertPlace, setup, userClient } from "./test.setup";

test("favorites:toggle adauga si scoate un loc", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  expect(await as.mutation(api.favorites.toggle, { placeId })).toEqual({ favorite: true });
  expect((await as.query(api.favorites.mine, {})).map((p) => p._id)).toEqual([placeId]);
  expect(await as.query(api.favorites.ids, {})).toEqual([placeId]);
  expect(await as.mutation(api.favorites.toggle, { placeId })).toEqual({ favorite: false });
  expect(await as.query(api.favorites.mine, {})).toEqual([]);
  expect(await as.query(api.favorites.ids, {})).toEqual([]);
});

test("favorites:toggle cere autentificare si loc existent", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  await expect(t.mutation(api.favorites.toggle, { placeId })).rejects.toThrow(/Neautentificat/);
  const { as } = await userClient(t);
  await t.run((ctx) => ctx.db.delete("places", placeId));
  await expect(as.mutation(api.favorites.toggle, { placeId })).rejects.toThrow(/Loc inexistent/);
});

test("favorites:mine si ids: anonim primeste lista goala, locurile sterse lipsesc", async () => {
  const t = setup();
  const a = await insertPlace(t, { name: "A" });
  const b = await insertPlace(t, { name: "B" });
  expect(await t.query(api.favorites.mine, {})).toEqual([]);
  expect(await t.query(api.favorites.ids, {})).toEqual([]);
  const { as } = await userClient(t);
  await as.mutation(api.favorites.toggle, { placeId: a });
  await as.mutation(api.favorites.toggle, { placeId: b });
  await t.run((ctx) => ctx.db.delete("places", a));
  expect((await as.query(api.favorites.mine, {})).map((p) => p._id)).toEqual([b]);
  expect(await as.query(api.favorites.ids, {})).toEqual([b]);
});
