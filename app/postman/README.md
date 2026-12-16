# Teste Postman pentru API-ul StudySpots București

Colecția `StudySpots.postman_collection.json` (format v2.1) testează API-ul HTTP Convex al aplicației:
`POST {{baseUrl}}/api/query` și `/api/mutation`, cu corpul `{"path":"modul:functie","args":{...},"format":"json"}`.
Răspunsul are `status: "success"` + `value` sau `status: "error"` + `errorMessage` și, pentru `ConvexError`, `errorData` (mesajul în română). Erorile de autentificare (username/parolă) vin ca `value.status = "error"` cu `value.userError.error` (de ex. `USERNAME_TAKEN`).

## Ce acoperă (129 de cereri, 211 de aserțiuni)

| Folder | Conținut |
| --- | --- |
| Public | `places:list`, `listGeoJson`, `get`, `filter` (cu/fără `includeUnrated`, pe tip), `nearest` (sortare, `limit` invalid), `reviews:byPlace` (fără `userId`), `checkins:placeNow`, `checkins:stats`, `stats:dashboard` |
| Autentificare | sign-up valid, nume deja folosit / caractere invalide / prefix rezervat `test_` / prea scurt / prea lung, parolă prea scurtă, sign-in corect / parolă greșită / utilizator inexistent, `users:me` cu și fără token |
| Neautentificat | mutațiile protejate → `Neautentificat`; `favorites:ids`, `checkins:mine` goale |
| Permisiuni | student la `places:create/update/remove`, `editRequests:pending`, `owners:pendingClaims`, `reviews:forModeration`, `owners:revoke` → `Doar adminul poate face asta`; `updateByOwner` → `Nu ești proprietarul acestui loc` |
| Admin A - loc de test | `places:create` (+ validări), `update`, `get` pe un loc creat de colecție |
| Student | recenzii (valid, rating 6 / 3.5 / 0, criteriu lipsă, comentariu > 2000, `mine`, actualizare, `remove`), favorite, check-in (la ~50 m, la ~1 km, aglomerare invalidă, check-out, istoric), revendicare și cereri de modificare (erori și cazul valid) |
| Admin B - decizii și curățare | `editRequests:pending/decide`, `owners:pendingClaims/decideClaim`, `myPlaces`, `updateByOwner`, `reviews:reply`, `forModeration`, `reviews:remove` ca admin, `owners:revoke`, `places:update`, `places:remove` și verificările finale |

Colecția este **auto-curățătoare**: recenziile, favoritele și check-in-urile de pe locurile reale sunt șterse/readuse la valoarea inițială (media și `reviewCount` se verifică), iar revendicarea, cererile de modificare, răspunsurile și recenzia admin se fac pe un loc creat de test, șters la final (copiii lui se curăță în fundal prin `places:cleanupOrphans`). Singurele rămășițe sunt conturile `pm_*` create de rulare (Convex Auth nu are ștergere de cont) și cererile deja decise.

## Autentificare în colecție

- Sign-up/sign-in sunt **mutații** (`auth:signUpWithUsernamePassword`, `auth:signInWithUsernamePassword`) și întorc `value.tokens.accessToken` (JWT) — se trimite ca `Authorization: Bearer <token>`.
- **Tokenul de acces expiră după 60 de secunde.** De aceea scriptul de pre-request al colecției reface tokenul prin sign-in (la peste 30 s) pentru cererile care au antetul intern `X-Role: student|admin` (antetul se șterge înainte de trimitere).
- Studentul se creează în folderul „Autentificare” cu un username unic `pm_<timestamp>` (variabile de colecție `studentUsername`/`studentPassword`).

## Contul de admin (pas manual)

Rolul de admin nu poate fi dat din API (`admin:makeAdmin` e funcție internă). Pași:

1. Creează un cont (aplicația sau o cerere `auth:signUpWithUsernamePassword`) și notează `userId` (în răspuns: `value.tokens.userId`).
2. Din `app/`: `npx convex run admin:makeAdmin '{"userId":"<userId>"}'`.
3. Dă colecției credențialele: variabilele de mediu `adminUsername` și `adminPassword` (recomandat; tokenul se reface singur). Variabila `adminToken` e doar o rezervă (valabilă 60 s, prea scurt pentru o rulare întreagă).

`run.sh` face toți pașii automat pe backend-ul local (creează un cont `pmadmin<timestamp>`, îl face admin și rulează colecția): `./postman/run.sh` din `app/` (opțional `LOCK=<fișier>` pentru `flock` pe comenzile Convex CLI, `BASE_URL=...`).

## Rulare

Postman CLI (backend-ul local trebuie să ruleze pe `http://127.0.0.1:3210`):

```bash
cd app
postman collection run postman/StudySpots.postman_collection.json \
  -e postman/local.postman_environment.json \
  --env-var adminUsername=<cont_admin> --env-var adminPassword=<parola>
```

Aplicația Postman: Import → ambele fișiere JSON, alege mediul „StudySpots - local”, completează `adminUsername` și `adminPassword`, apoi Run collection (ordinea folderelor contează, nu o schimba și nu rula foldere separat: ele depind unul de altul prin variabile de colecție).

## Deployment cloud

Schimbă `baseUrl` în mediu (sau `--env-var baseUrl=https://<deployment>.convex.cloud`). Pașii pentru admin sunt aceiași, cu `npx convex run --prod admin:makeAdmin ...`. Atenție: colecția creează conturi `pm_*` și un loc temporar pe deployment-ul țintă.

## Ultima rulare (backend local, Postman CLI 1.87.0)

- cereri: 129 executate, 0 eșuate
- aserțiuni: 211 trecute, 0 picate
- durată: ~4,6 s

Observații despre comportament (nu sunt bug-uri): la sign-in cu utilizator inexistent răspunsul este `USER_NOT_FOUND` (nu `INVALID_CREDENTIALS`); `stats:place` (statisticile locului pentru proprietar) e acoperit de testele vitest din `convex/stats.test.ts`, nu de această colecție.
