import { expect, test } from "vitest";
import { api } from "./_generated/api";
import { insertPlace, setup, userClient } from "./test.setup";

test("favorites:toggle adauga si scoate un loc", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  expect(await as.mutation(api.favorites.toggle, { placeId })).toEqual({ favorite: true });
  expect((await as.query(api.favorites.mine, {})).map((p) => p._id)).toEqual([placeId]);
  expect(await as.mutation(api.favorites.toggle, { placeId })).toEqual({ favorite: false });
  expect(await as.query(api.favorites.mine, {})).toEqual([]);
});

test("favorites:toggle cere autentificare", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  await expect(t.mutation(api.favorites.toggle, { placeId })).rejects.toThrow(/Neautentificat/);
});
