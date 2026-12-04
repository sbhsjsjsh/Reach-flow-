# ReachFlow CRM Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Owner Isolation (PII Protection):** Leads, Follow-Ups, Lead Activities, and Templates contain personal contact data (`phone`, `whatsappPhone`, `email`). No authenticated user may read (`get` or `list`), create, update, or delete any document where `ownerId != request.auth.uid`.
2. **Master Gate Relational Sync:** A `/leads/{leadId}/activities/{activityId}` document may only be read, created, or deleted if the parent `/leads/{leadId}` document exists and its `ownerId == request.auth.uid`.
3. **Orphan Prevention:** A `/followups/{followupId}` document cannot be created unless the referenced `/leads/{leadId}` exists and belongs to `request.auth.uid`.
4. **Immutable Fields:** `ownerId`, `createdAt`, and `leadId` (on follow-ups and activities) are strictly immutable after creation.
5. **Server Timestamp Enforcement:** `createdAt` must equal `request.time` on creation; `updatedAt` must equal `request.time` on both creation and update.
6. **Terminal State Lock:** Once a `/followups/{followupId}` document has `status == 'completed'`, no further updates are permitted.
7. **Authenticated UID Ownership Mandate:** All write operations (`create`, `update`, `delete`) require a valid Firebase Auth UID (`request.auth != null && isValidId(request.auth.uid)`) strictly matching `ownerId`.
8. **Volumetric & Key Guarding:** Every string is strictly bounded by `.size()` matching `firebase-blueprint.json`; shadow fields are rejected via `hasOnly()` on create and `affectedKeys().hasOnly()` on update; path IDs must match `^[a-zA-Z0-9_\-]+$` with max length 128.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Lead Read (PII Theft):** User B attempts `get` on `/leads/lead-owned-by-user-a` -> `PERMISSION_DENIED`.
2. **Blanket List Scraping:** User B runs unfiltered `list` on `/leads` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create:** User A creates `/leads/lead-1` with `ownerId: "user-b"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create:** User A creates `/leads/lead-1` with valid fields plus `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Update:** User A updates `/leads/lead-1` adding `ghostField: "hacked"` -> `PERMISSION_DENIED`.
6. **Immutable Owner Tampering:** User A updates `/leads/lead-1` changing `ownerId` to `"user-b"` -> `PERMISSION_DENIED`.
7. **Client Timestamp Forgery:** User A creates `/leads/lead-1` with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Orphaned Follow-Up Creation:** User A creates `/followups/f1` pointing to `leadId: "nonexistent-lead"` or User B's lead -> `PERMISSION_DENIED`.
9. **Terminal State Tampering:** User A updates a completed `/followups/f1` back to `status: "pending"` -> `PERMISSION_DENIED`.
10. **Path ID Poisoning:** User A writes `/leads/invalid$$$id` or a 200-char document ID -> `PERMISSION_DENIED`.
11. **Denial-of-Wallet Payload Oversize:** User A updates `/leads/lead-1` with a 5,000-character `notes` string -> `PERMISSION_DENIED`.
12. **Unauthenticated Write Attempt:** Signed-out client attempts to create a lead -> `PERMISSION_DENIED`.
