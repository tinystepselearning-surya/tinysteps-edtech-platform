# DAL-R09A — editor draft workflow
- New explicit save-draft transition accepts incomplete, bounded work in progress. Existing edit transition and all strict submit/approve/prepare-release validators remain unchanged. Saving resets approval, including after release preparation.
- Admin can reassign only draft/returned articles to another active, approved, scoped founder. Author identity is derived on the server, not from client profile fields. Reassignment invalidates previous decisions.
- Returned feedback is prominent in the detail view. History now shows latest entries first with older pages available on demand through the scoped R08 endpoint.
- Browser and actual emulator regressions cover partial saves and role-scoped reassignment; deterministic tests cover release holds and invalidation.
- Remaining R09 work: usable exam-year evidence editing and safe reauthentication/unsaved work recovery. No production provision or publication.
