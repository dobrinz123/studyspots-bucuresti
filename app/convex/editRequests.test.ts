import { expect, test } from "vitest";
import { api } from "./_generated/api";
import { insertPlace, setup, userClient } from "./test.setup";

const LAT = 44.4355;
const LNG = 26.1025;
const M = 1 / 111_195; // grade de latitudine pentru 1 m

test("mutarea pinului la 300 m: aprobată -> locul are noile coordonate, before are vechile", async () => {
  const t = setup();
  const placeId = await insertPlace(t, { name: "Loc vechi" });
  const user = await userClient(t);
  const admin = await userClient(t, "admin");
  const newLat = LAT + 300 * M;
  const id = await user.as.mutation(api.editRequests.submit, {
    placeId,
    changes: { lat: newLat, lng: LNG, name: "  Loc nou  ", address: "Strada Test 1" },
    message: "  Pinul e greșit  ",
  });
  const pending = await admin.as.query(api.editRequests.pending, {});
  expect(pending).toHaveLength(1);
  expect(pending[0]).toMatchObject({
    _id: id,
    placeName: "Loc vechi",
    username: user.username,
    message: "Pinul e greșit",
    current: { name: "Loc vechi", lat: LAT, lng: LNG },
    changes: { name: "Loc nou", lat: newLat, lng: LNG },
  });
  // adresa neschimbata nu apare
  expect(pending[0].changes).not.toHaveProperty("address");
  expect((await user.as.query(api.editRequests.mine, {}))[0]).toMatchObject({ status: "pending", decidedAt: null, reason: null });

  await admin.as.mutation(api.editRequests.decide, { requestId: id, approve: true });
  const place = await t.run((ctx) => ctx.db.get("places", placeId));
  expect(place).toMatchObject({ name: "Loc nou", lat: newLat, lng: LNG });
  const req = await t.run((ctx) => ctx.db.get("placeEditRequests", id));
  expect(req?.status).toBe("approved");
  expect(req?.before).toEqual({ name: "Loc vechi", lat: LAT, lng: LNG });
  expect(await admin.as.query(api.editRequests.pending, {})).toEqual([]);
  await expect(admin.as.mutation(api.editRequests.decide, { requestId: id, approve: false })).rejects.toThrow(/Cererea a fost deja procesată/);
});

test("mutare la 3 km refuzată, la 1999 m acceptată, sub 1 m ignorată", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  await expect(as.mutation(api.editRequests.submit, { placeId, changes: { lat: LAT + 3000 * M, lng: LNG }, message: "" })).rejects.toThrow(
    /Poziția nouă e prea departe de cea actuală \(maximum 2 km\)/,
  );
  await expect(as.mutation(api.editRequests.submit, { placeId, changes: { lat: LAT + 0.5 * M, lng: LNG }, message: "" })).rejects.toThrow(
    /Nu ai schimbat nimic/,
  );
  await as.mutation(api.editRequests.submit, { placeId, changes: { lat: LAT + 1900 * M, lng: LNG }, message: "" });
});

test("cerere fără schimbări refuzată; a doua cerere pending refuzată", async () => {
  const t = setup();
  const placeId = await insertPlace(t, { name: "Același" });
  const u1 = await userClient(t);
  const u2 = await userClient(t);
  await expect(u1.as.mutation(api.editRequests.submit, { placeId, changes: {}, message: "" })).rejects.toThrow(/Nu ai schimbat nimic/);
  await expect(
    u1.as.mutation(api.editRequests.submit, { placeId, changes: { name: " Același ", type: "cafe", lat: LAT, lng: LNG, description: "" }, message: "" }),
  ).rejects.toThrow(/Nu ai schimbat nimic/);
  await u1.as.mutation(api.editRequests.submit, { placeId, changes: { type: "library" }, message: "" });
  await expect(u1.as.mutation(api.editRequests.submit, { placeId, changes: { description: "Nou" }, message: "" })).rejects.toThrow(
    /Ai deja o cerere în așteptare pentru acest loc/,
  );
  // alt utilizator poate trimite
  await u2.as.mutation(api.editRequests.submit, { placeId, changes: { description: "Nou" }, message: "" });
});

test("validări: cleanPlaceFields, mesaj lung, loc inexistent, neautentificat", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const gone = await insertPlace(t);
  await t.run((ctx) => ctx.db.delete("places", gone));
  const { as } = await userClient(t);
  const sub = (changes: object, message = "") => as.mutation(api.editRequests.submit, { placeId, changes, message });
  await expect(t.mutation(api.editRequests.submit, { placeId, changes: { name: "X" }, message: "" })).rejects.toThrow(/Neautentificat/);
  await expect(as.mutation(api.editRequests.submit, { placeId: gone, changes: { name: "X" }, message: "" })).rejects.toThrow(/Loc inexistent/);
  await expect(sub({ name: "   " })).rejects.toThrow(/Numele e obligatoriu/);
  await expect(sub({ website: "ftp://x" })).rejects.toThrow(/Site-ul trebuie să înceapă/);
  await expect(sub({ lat: LAT })).rejects.toThrow(/ambele coordonate/);
  await expect(sub({ lat: 10, lng: 10 })).rejects.toThrow(/în București/);
  await expect(sub({ name: "X" }, "m".repeat(1001))).rejects.toThrow(/cel mult 1000/);
});

test("respingere cu motiv; locul rămâne neschimbat; permisiuni", async () => {
  const t = setup();
  const placeId = await insertPlace(t, { name: "Neschimbat" });
  const owner = await userClient(t);
  const student = await userClient(t);
  const admin = await userClient(t, "admin");
  await t.run((ctx) => ctx.db.patch("places", placeId, { ownerId: owner.userId }));
  // proprietarul poate propune modificari
  const id = await owner.as.mutation(api.editRequests.submit, { placeId, changes: { name: "Altul" }, message: "" });
  await expect(t.query(api.editRequests.pending, {})).rejects.toThrow(/Neautentificat/);
  for (const c of [student, owner]) {
    await expect(c.as.query(api.editRequests.pending, {})).rejects.toThrow(/Doar adminul/);
    await expect(c.as.mutation(api.editRequests.decide, { requestId: id, approve: true })).rejects.toThrow(/Doar adminul/);
  }
  await expect(admin.as.mutation(api.editRequests.decide, { requestId: id, approve: false, reason: "x".repeat(501) })).rejects.toThrow(/cel mult 500/);
  await admin.as.mutation(api.editRequests.decide, { requestId: id, approve: false, reason: " Nu e corect " });
  expect((await owner.as.query(api.editRequests.mine, {}))[0]).toMatchObject({ status: "rejected", reason: "Nu e corect" });
  expect((await t.run((ctx) => ctx.db.get("places", placeId)))?.name).toBe("Neschimbat");
  expect(await student.as.query(api.editRequests.mine, {})).toEqual([]);
  expect(await t.query(api.editRequests.mine, {})).toEqual([]);
});

test("aprobare: loc șters -> Loc inexistent; re-validare", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const user = await userClient(t);
  const admin = await userClient(t, "admin");
  const id = await user.as.mutation(api.editRequests.submit, { placeId, changes: { name: "Nou" }, message: "" });
  await t.run((ctx) => ctx.db.delete("places", placeId));
  await expect(admin.as.mutation(api.editRequests.decide, { requestId: id, approve: true })).rejects.toThrow(/Loc inexistent/);
  // o cerere cu date invalide ajunse in BD e respinsa la aprobare
  const p2 = await insertPlace(t);
  const bad = await t.run((ctx) =>
    ctx.db.insert("placeEditRequests", { userId: user.userId, placeId: p2, changes: { name: "   " }, message: "", status: "pending", createdAt: 1 }),
  );
  await expect(admin.as.mutation(api.editRequests.decide, { requestId: bad, approve: true })).rejects.toThrow(/Numele e obligatoriu/);
});
