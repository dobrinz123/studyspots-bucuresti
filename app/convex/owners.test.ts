import { expect, test } from "vitest";
import { api } from "./_generated/api";
import { insertPlace, setup, userClient } from "./test.setup";

const MSG = "Sunt proprietarul acestei cafenele.";

test("revendicare: cerută -> aprobată -> myPlaces, apoi revoke", async () => {
  const t = setup();
  const placeId = await insertPlace(t, { name: "Cafeneaua mea" });
  const owner = await userClient(t);
  const admin = await userClient(t, "admin");
  const claimId = await owner.as.mutation(api.owners.requestClaim, { placeId, message: `  ${MSG}  ` });

  const pending = await admin.as.query(api.owners.pendingClaims, {});
  expect(pending).toHaveLength(1);
  expect(pending[0]).toMatchObject({ _id: claimId, placeId, placeName: "Cafeneaua mea", placeAddress: "Strada Test 1", username: owner.username, message: MSG });
  expect((await owner.as.query(api.owners.myClaims, {}))[0]).toMatchObject({ status: "pending", decidedAt: null, reason: null });
  expect(await owner.as.query(api.owners.myPlaces, {})).toEqual([]);

  await admin.as.mutation(api.owners.decideClaim, { claimId, approve: true });
  expect((await owner.as.query(api.owners.myPlaces, {})).map((p) => p._id)).toEqual([placeId]);
  expect((await owner.as.query(api.owners.myClaims, {}))[0]).toMatchObject({ status: "approved", placeName: "Cafeneaua mea" });
  expect((await owner.as.query(api.users.me, {}))?.ownsPlaces).toBe(1);
  expect(await admin.as.query(api.owners.pendingClaims, {})).toEqual([]);

  await expect(admin.as.mutation(api.owners.decideClaim, { claimId, approve: false })).rejects.toThrow(/Cererea a fost deja procesată/);
  // proprietarul nu poate cere din nou locul pe care il detine
  await expect(owner.as.mutation(api.owners.requestClaim, { placeId, message: MSG })).rejects.toThrow(/Locul are deja un proprietar/);

  // lista adminului: doar locurile cu proprietar, cu numele proprietarului
  await insertPlace(t, { name: "Loc fara proprietar" });
  expect(await admin.as.query(api.owners.ownedPlaces, {})).toEqual([
    { _id: placeId, name: "Cafeneaua mea", address: "Strada Test 1", ownerId: owner.userId, ownerUsername: owner.username },
  ]);
  await expect(owner.as.query(api.owners.ownedPlaces, {})).rejects.toThrow(/Doar adminul/);

  await admin.as.mutation(api.owners.revoke, { placeId });
  expect(await owner.as.query(api.owners.myPlaces, {})).toEqual([]);
  expect(await admin.as.query(api.owners.ownedPlaces, {})).toEqual([]);
});

test("a doua cerere pe același loc e refuzată; respingerea cu motiv", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const u1 = await userClient(t);
  const u2 = await userClient(t);
  const admin = await userClient(t, "admin");
  const claimId = await u1.as.mutation(api.owners.requestClaim, { placeId, message: MSG });
  await expect(u2.as.mutation(api.owners.requestClaim, { placeId, message: MSG })).rejects.toThrow(
    /Există deja o cerere în așteptare pentru acest loc/,
  );
  await expect(u1.as.mutation(api.owners.requestClaim, { placeId, message: MSG })).rejects.toThrow(/Există deja o cerere/);
  await expect(admin.as.mutation(api.owners.decideClaim, { claimId, approve: false, reason: "x".repeat(501) })).rejects.toThrow(/cel mult 500/);
  await admin.as.mutation(api.owners.decideClaim, { claimId, approve: false, reason: "  Nu putem verifica  " });
  expect((await u1.as.query(api.owners.myClaims, {}))[0]).toMatchObject({ status: "rejected", reason: "Nu putem verifica" });
  expect(await u1.as.query(api.owners.myPlaces, {})).toEqual([]);
  // dupa respingere, altcineva poate cere
  await u2.as.mutation(api.owners.requestClaim, { placeId, message: MSG });
});

test("aprobarea unei cereri pentru un loc care are deja proprietar e refuzată", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const u1 = await userClient(t);
  const other = await userClient(t);
  const admin = await userClient(t, "admin");
  const claimId = await u1.as.mutation(api.owners.requestClaim, { placeId, message: MSG });
  await t.run((ctx) => ctx.db.patch("places", placeId, { ownerId: other.userId }));
  await expect(admin.as.mutation(api.owners.decideClaim, { claimId, approve: true })).rejects.toThrow(/Locul are deja un proprietar/);
});

test("validări și erori la requestClaim", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const gone = await insertPlace(t);
  await t.run((ctx) => ctx.db.delete("places", gone));
  const { as } = await userClient(t);
  await expect(t.mutation(api.owners.requestClaim, { placeId, message: MSG })).rejects.toThrow(/Neautentificat/);
  await expect(as.mutation(api.owners.requestClaim, { placeId, message: "scurt" })).rejects.toThrow(/între 10 și 1000/);
  await expect(as.mutation(api.owners.requestClaim, { placeId, message: "x".repeat(1001) })).rejects.toThrow(/între 10 și 1000/);
  await expect(as.mutation(api.owners.requestClaim, { placeId: gone, message: MSG })).rejects.toThrow(/Loc inexistent/);
  expect(await t.query(api.owners.myClaims, {})).toEqual([]);
  expect(await t.query(api.owners.myPlaces, {})).toEqual([]);
});

test("permisiuni: anonim și student nu pot folosi funcțiile de admin", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const student = await userClient(t);
  const claimId = await student.as.mutation(api.owners.requestClaim, { placeId, message: MSG });
  await expect(t.query(api.owners.pendingClaims, {})).rejects.toThrow(/Neautentificat/);
  await expect(student.as.query(api.owners.pendingClaims, {})).rejects.toThrow(/Doar adminul/);
  await expect(student.as.mutation(api.owners.decideClaim, { claimId, approve: true })).rejects.toThrow(/Doar adminul/);
  await expect(student.as.mutation(api.owners.revoke, { placeId })).rejects.toThrow(/Doar adminul/);
  await expect(t.mutation(api.owners.revoke, { placeId })).rejects.toThrow(/Neautentificat/);
  const admin = await userClient(t, "admin");
  const gone = await insertPlace(t);
  await t.run((ctx) => ctx.db.delete("places", gone));
  await expect(admin.as.mutation(api.owners.revoke, { placeId: gone })).rejects.toThrow(/Loc inexistent/);
});
