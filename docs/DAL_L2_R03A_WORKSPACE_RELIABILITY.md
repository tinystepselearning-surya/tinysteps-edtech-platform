# DAL L2-R03A — save-operation and error reliability

Verified base 4f5e5145: all six CI workflows passed, synchronized with main. No live deployment. This deliberately separates L2-R03A from authenticated Telugu editing/review/persistence (R03B).

- Freeze the complete workspace during pending async operations: original disabled states recorded, button/input/select/textarea disabled, main inert (including newly created controls); cleanup restores only connected original controls and prior inert state. Held sign-in stays disabled, password/session handling and same-account recovery unchanged.
- Uncertain response/network outcome leaves edits in tab; no automatic replay. Version conflict continues to require review of latest saved revision; no promise of transaction rollback after network failure.
- Both emulator and held production dispatcher share a fixed safe validation response allowlist, authentication/version classifications, and limited transient Firestore status handling. Unknown errors stay generic and do not leak IDs, tokens, stack or DB details. HTTP request validation/roles/scope unchanged.
- Regression checks simulate a delayed save returning 503, assert controls frozen, restore and preserve draft, no replay, then existing 401 reauthentication path. Unit cases verify exact safe error behavior and production-shaped validation/version conflict. Public Hosting hold and editorial activation remain intact.
- R03B still required: authenticated revision-bound Telugu drafts, independent approval, durable immutable snapshots and browser workflow. No claim of live Telugu review or release authorization. Fresh CI pending.
