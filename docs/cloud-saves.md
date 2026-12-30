# Mega Arena cloud saves (Firebase Spark)

## Enable in a new Firebase project

1. Create a project at https://console.firebase.google.com/ on **Spark**. Keep billing disabled. Analytics is optional and unnecessary for saves.
2. Add a Web app to the project. Copy the public Firebase configuration into `src/cloud-config.js` (apiKey, authDomain, projectId, appId). Never commit an Admin SDK key or service account credential.
3. In Authentication, enable Email/Password. Set the authorized domains for the production site as needed. Players verify their email before any save read or write.
4. Create the default Firestore database in production (locked) mode. Select a region close to players.
5. Publish the repository's `firestore.rules` in the Firestore Rules console. Test them in a separate test project or the emulator before enabling production.
6. Build and deploy the reviewed changes. Verify a new account in two independent browser profiles, including an actual iPhone Home Screen app. Do not switch to Blaze.

## Data and workflow

An authenticated verified account owns one checkpoint per save era at
`players/{uid}/saves/world-1`. Each checkpoint consists of metadata and bounded
string parts; writes use a Firestore transaction with an expected revision.
The existing backup parser validates downloads before replacing any data.
The public web config does not grant admin access. Rules deny other accounts'
checkpoints and prohibit collection listing. This is private personal progress,
not an anti-cheat or server-authoritative multiplayer system.

The cloud feature stays hidden while configuration is null. First connection
requires explicit selection of the source save. After linking, a clean local
copy can pull a newer cloud checkpoint, and a changed local copy can push if the
cloud revision has not advanced. If both copies diverge, the player chooses
which checkpoint to retain; no reward ledgers, battle counters or unlocks are
automatically merged. The existing local and cloud JSON exports allow saving
both copies before resolving a conflict.

Local saves continue using the existing keys. Sync attempts occur after local
writes, on foreground/focus, and periodically while visible. A local write is
not a guarantee of a completed cloud upload; wait for the synchronized status
before switching devices. If the free quota, connection, or account is
unavailable, local play and export remain available. Sign-out leaves local data
on the device and requires explicit reconnection next time.

The initial release syncs completed progression and between-battle runs only.
The live battle journal stays where the battle started; finishing a suspended
battle is required before the first transfer or sync. Do not play two divergent
copies simultaneously. This prevents accidental overwrites but cannot combine
two independently played runs.

## Test plan before enablement

- Verify deny-by-default and owner-scoped rules, including unverified accounts
  and cross-account reads/writes, using Firebase emulator or test project.
- Verify email registration, verification, password reset and sign-out.
- Transfer an existing save from Safari into a fresh Home Screen profile,
  checking crests, achievements, ownership, shinies, teams and game records.
- Win a battle in each profile in sequence and verify the other picks up the
  checkpoint after synchronization. Exercise concurrent writes and conflicts.
- While offline, earn progress; reconnect and verify upload or conflict review.
- Suspend a battle, verify local restoration, and confirm sync is blocked until
  it is finished. Verify no local keys or resumed battle are cleared by cloud errors.
- Test quota and network errors, and export both copies before conflict choice.

Storage is capped at approximately 3.2 MB of UTF-8 JSON per checkpoint to keep
bounded Firestore transactions within limits. Larger saves remain locally
exportable and will need a reviewed expanded storage design before they can sync.
