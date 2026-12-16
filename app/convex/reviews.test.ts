import { expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { insertPlace, setup, userClient } from "./test.setup";

const r5 = { crowdedness: 5, outlets: 5, quietness: 5, wifi: 5, safety: 5 };
const r3 = { crowdedness: 3, outlets: 3, quietness: 3, wifi: 3, safety: 3 };

test("reviews:add creeaza recenzia si recalculeaza mediile; a doua o inlocuieste", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const a = await userClient(t);
  const b = await userClient(t);
  await a.as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "  super  " });
  await b.as.mutation(api.reviews.add, { placeId, ratings: r3, comment: "ok" });
  let place = await t.query(api.places.get, { placeId });
  expect(place?.reviewCount).toBe(2);
  expect(place?.avgRatings.wifi).toBe(4);
  await a.as.mutation(api.reviews.add, { placeId, ratings: r3, comment: "mai putin" });
  place = await t.query(api.places.get, { placeId });
  expect(place?.reviewCount).toBe(2);
  expect(place?.avgRatings.wifi).toBe(3);
  expect(await a.as.query(api.reviews.mine, { placeId })).toMatchObject({ comment: "mai putin", ratings: r3 });
});

test("reviews:add: erori", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  await expect(t.mutation(api.reviews.add, { placeId, ratings: r5, comment: "" })).rejects.toThrow(/Neautentificat/);
  for (const bad of [0, 6, 2.5, NaN]) {
    await expect(as.mutation(api.reviews.add, { placeId, ratings: { ...r5, wifi: bad }, comment: "" })).rejects.toThrow(
      /între 1 și 5/,
    );
  }
  await expect(as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "x".repeat(2001) })).rejects.toThrow(
    /cel mult 2000/,
  );
  // dupa trim intra in limita
  await as.mutation(api.reviews.add, { placeId, ratings: r5, comment: " ".repeat(10) + "x".repeat(2000) });
  await t.run((ctx) => ctx.db.delete("places", placeId));
  await expect(as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "" })).rejects.toThrow(/Loc inexistent/);
});

test("verifiedVisit: true doar cu check-in la loc", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const other = await insertPlace(t);
  const a = await userClient(t);
  const b = await userClient(t);
  await t.run((ctx) =>
    ctx.db.insert("checkIns", { userId: a.userId, placeId, createdAt: 1, expiresAt: 2, endedAt: 2, distanceM: 10, auto: false }),
  );
  await t.run((ctx) =>
    ctx.db.insert("checkIns", { userId: b.userId, placeId: other, createdAt: 1, expiresAt: 2, distanceM: 10, auto: false }),
  );
  await a.as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "a" });
  await b.as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "b" });
  const list = await t.query(api.reviews.byPlace, { placeId });
  expect(list.find((r) => r.comment === "a")?.verifiedVisit).toBe(true);
  expect(list.find((r) => r.comment === "b")?.verifiedVisit).toBe(false);
});

test("BUG-13: byPlace fara userId, cu username si mine; include utilizatori de test", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const a = await userClient(t, "student", "ana_pop");
  const b = await userClient(t);
  await a.as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "a" });
  await b.as.mutation(api.reviews.add, { placeId, ratings: r3, comment: "b" });
  const fake = await t.run((ctx) => ctx.db.insert("users", { role: "student", testUsername: "test_ioana" }));
  await t.run((ctx) =>
    ctx.db.insert("reviews", { placeId, userId: fake, ratings: r3, comment: "f", createdAt: Date.now() + 10_000 }),
  );
  const asA = await a.as.query(api.reviews.byPlace, { placeId });
  expect(asA).toHaveLength(3);
  expect(asA[0].comment).toBe("f"); // cele mai noi primele
  for (const r of asA) {
    expect(Object.keys(r).sort()).toEqual(
      ["_id", "comment", "createdAt", "mine", "ownerReply", "ownerReplyAt", "ratings", "username", "verifiedVisit"].sort(),
    );
    expect(JSON.stringify(r)).not.toContain(a.userId);
    expect(JSON.stringify(r)).not.toContain(b.userId);
  }
  expect(asA.find((r) => r.comment === "a")).toMatchObject({ username: "ana_pop", mine: true, ownerReply: null, ownerReplyAt: null });
  expect(asA.find((r) => r.comment === "b")).toMatchObject({ username: b.username, mine: false });
  expect(asA.find((r) => r.comment === "f")).toMatchObject({ username: "test_ioana", mine: false });
  const anon = await t.query(api.reviews.byPlace, { placeId });
  expect(anon.every((r) => !r.mine)).toBe(true);
});

test("reviews:mine: null pentru anonim sau fara recenzie", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  expect(await t.query(api.reviews.mine, { placeId })).toBeNull();
  expect(await as.query(api.reviews.mine, { placeId })).toBeNull();
});

test("reviews:remove: autorul sau adminul; recalculeaza mediile", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const a = await userClient(t);
  const b = await userClient(t);
  const admin = await userClient(t, "admin");
  const idA = await a.as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "a" });
  const idB = await b.as.mutation(api.reviews.add, { placeId, ratings: r3, comment: "b" });
  await expect(t.mutation(api.reviews.remove, { reviewId: idA })).rejects.toThrow(/Neautentificat/);
  await expect(b.as.mutation(api.reviews.remove, { reviewId: idA })).rejects.toThrow(/altcuiva/);
  await a.as.mutation(api.reviews.remove, { reviewId: idA });
  let place = await t.query(api.places.get, { placeId });
  expect(place).toMatchObject({ reviewCount: 1 });
  expect(place?.avgRatings.wifi).toBe(3);
  await expect(a.as.mutation(api.reviews.remove, { reviewId: idA })).rejects.toThrow(/Recenzie inexistentă/);
  await admin.as.mutation(api.reviews.remove, { reviewId: idB });
  place = await t.query(api.places.get, { placeId });
  expect(place?.reviewCount).toBe(0);
  expect(place?.avgRatings.wifi).toBe(0);
});

test("reviews:reply: proprietar sau admin; se pastreaza la inlocuirea recenziei; text gol sterge", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const author = await userClient(t);
  const owner = await userClient(t);
  const stranger = await userClient(t);
  const admin = await userClient(t, "admin");
  await t.run((ctx) => ctx.db.patch("places", placeId, { ownerId: owner.userId }));
  const reviewId = await author.as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "a" });
  await expect(t.mutation(api.reviews.reply, { reviewId, text: "x" })).rejects.toThrow(/Neautentificat/);
  await expect(stranger.as.mutation(api.reviews.reply, { reviewId, text: "x" })).rejects.toThrow(/proprietarul/);
  await expect(author.as.mutation(api.reviews.reply, { reviewId, text: "x" })).rejects.toThrow(/proprietarul/);
  await expect(owner.as.mutation(api.reviews.reply, { reviewId, text: "x".repeat(1001) })).rejects.toThrow(/cel mult 1000/);
  await owner.as.mutation(api.reviews.reply, { reviewId, text: "  Multumim!  " });
  let r = (await t.query(api.reviews.byPlace, { placeId }))[0];
  expect(r.ownerReply).toBe("Multumim!");
  expect(r.ownerReplyAt).toEqual(expect.any(Number));
  await author.as.mutation(api.reviews.add, { placeId, ratings: r3, comment: "nou" });
  r = (await t.query(api.reviews.byPlace, { placeId }))[0];
  expect(r).toMatchObject({ comment: "nou", ownerReply: "Multumim!" });
  await admin.as.mutation(api.reviews.reply, { reviewId, text: "Raspuns admin" });
  await owner.as.mutation(api.reviews.reply, { reviewId, text: "   " });
  r = (await t.query(api.reviews.byPlace, { placeId }))[0];
  expect(r).toMatchObject({ ownerReply: null, ownerReplyAt: null });
  await t.run((ctx) => ctx.db.delete("reviews", reviewId));
  await expect(owner.as.mutation(api.reviews.reply, { reviewId, text: "x" })).rejects.toThrow(/Recenzie inexistentă/);
});

test("reviews:forModeration: doar adminul; ultimele 100", async () => {
  const t = setup();
  const placeId = await insertPlace(t, { name: "Cafeneaua" });
  const a = await userClient(t);
  const admin = await userClient(t, "admin");
  await a.as.mutation(api.reviews.add, { placeId, ratings: r5, comment: "buna" });
  await expect(t.query(api.reviews.forModeration, {})).rejects.toThrow(/Neautentificat/);
  await expect(a.as.query(api.reviews.forModeration, {})).rejects.toThrow(/Doar adminul/);
  const list = await admin.as.query(api.reviews.forModeration, {});
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ placeId, placeName: "Cafeneaua", username: a.username, comment: "buna", ratings: r5 });
  expect(JSON.stringify(list)).not.toContain(a.userId);
  const u = await t.run((ctx) => ctx.db.insert("users", {}));
  await t.run(async (ctx) => {
    for (let i = 0; i < 120; i++) {
      await ctx.db.insert("reviews", { placeId, userId: u, ratings: r3, comment: `c${i}`, createdAt: i });
    }
  });
  expect(await admin.as.query(api.reviews.forModeration, {})).toHaveLength(100);
});

test("BUG-03: mediile corecte cu peste 1000 de recenzii", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  const u = await t.run((ctx) => ctx.db.insert("users", {}));
  await t.run(async (ctx) => {
    for (let i = 0; i < 1100; i++) {
      await ctx.db.insert("reviews", { placeId, userId: u, ratings: r5, comment: "", createdAt: i });
    }
  });
  await as.mutation(api.reviews.add, { placeId, ratings: { ...r5, wifi: 1 }, comment: "" });
  const place = await t.query(api.places.get, { placeId });
  expect(place?.reviewCount).toBe(1101);
  expect(place?.avgRatings.wifi).toBe(Math.round(((1100 * 5 + 1) / 1101) * 100) / 100);
  expect(place?.avgRatings.quietness).toBe(5);
  const first = (await as.query(api.reviews.mine, { placeId }))?._id as Id<"reviews">;
  await as.mutation(api.reviews.remove, { reviewId: first });
  expect((await t.query(api.places.get, { placeId }))?.reviewCount).toBe(1100);
}, 60_000);
