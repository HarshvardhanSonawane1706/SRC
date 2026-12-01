# JIT SRC Security Specification (Phase 0)

## 1. Data Invariants
1. **Default Deny**: All unmapped paths are denied by `match /{document=**}`.
2. **Admin-Only Content Management**: Only verified administrators (`sonawaneh1710@gmail.com` with `email_verified == true` or UID in `/admins`) may create, update, or delete events, registration forms, team members, and admin documents.
3. **Master Gate Relational Integrity**:
   - A `RegistrationForm` under `/events/{eventId}/forms/{formId}` cannot exist without a valid parent `/events/{eventId}`, and `incoming().eventId == eventId`.
   - A `Registration` under `/events/{eventId}/forms/{formId}/registrations/{registrationId}` cannot be created unless both the parent `/events/{eventId}` and `/events/{eventId}/forms/{formId}` exist, the form has `isOpen == true`, and `incoming().eventId == eventId && incoming().formId == formId`.
4. **PII Isolation**: Registrations contain student email, phone, and roll number. `get`, `list`, `update`, and `delete` on registrations are strictly restricted to `isAdmin()`. Public visitors can only `create` valid registrations on open forms.
5. **Immutable & Server-Enforced Fields**:
   - `createdAt` must equal `request.time` on create and remain immutable on update.
   - `createdBy` must equal `request.auth.uid` on admin-created documents and remain immutable on update.
   - On registration create, `status` must be `'confirmed'` and `sheetSynced` must be `false`.
6. **Path & Size Hardening**: All document IDs on single-document operations match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and all strings and arrays enforce strict upper bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Shadow Field Injection on Event**: Admin creates event with extra `isOfficialVerified: true` field.
2. **Email Spoofing**: Unverified account (`email_verified: false`) with email `sonawaneh1710@gmail.com` attempts to create an event.
3. **PII Scraping (`list`)**: Non-admin user attempts to `list` `/events/ev1/forms/f1/registrations`.
4. **PII Scraping (`get`)**: Non-admin user attempts to `get` `/events/ev1/forms/f1/registrations/reg1`.
5. **Closed Form Registration**: Student attempts to create a registration under a form where `isOpen == false`.
6. **Orphaned Form Write**: Admin attempts to create a form under a non-existent `/events/nonexistent`.
7. **ID Poisoning**: Creating a document with a 500-character or special-character document ID (`../../evil`).
8. **Timestamp Forgery**: Creating a registration with a client-supplied past timestamp instead of `serverTimestamp()`.
9. **Sync Flag Spoofing**: Student submits a registration with `sheetSynced: true` or `status: 'cancelled'`.
10. **Self-Privilege Escalation**: Non-admin user attempts to write to `/admins/{theirUid}`.
11. **Value Poisoning on Update**: Admin attempts to update registration `sheetSynced` to a string `"yes"` instead of boolean.
12. **Array Exhaustion**: Admin attempts to create a form with 100 fields (exceeding `fields.size() <= 25`).
