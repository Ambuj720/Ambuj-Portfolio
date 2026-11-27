# Security Specification — Ambuj Srivastava Creative Portfolio

## Data Invariants
1. **Default Deny**: All unmatched Firestore paths are explicitly denied for read and write.
2. **Single-Owner Admin Gate**: Only the verified portfolio owner (`ambujsrivastava920@gmail.com` with `email_verified == true`, or a verified entry in `/admins/{uid}`) may create, update, or delete projects, site settings, or admin Drive config.
3. **Draft Privacy Guarantee**: Unpublished projects (`published == false`) are strictly invisible to non-admin `get` and `list` operations.
4. **PII Isolation**: Client inquiries in `/inquiries/{inquiryId}` contain sender name and email. Public users may only `create` an inquiry with `status == 'new'` and `createdAt == request.time`; all `get`, `list`, `update`, and `delete` operations are restricted strictly to `isAdmin()`.
5. **Private Drive Config Isolation**: `/admin_config/{docId}` is readable and writable exclusively by `isAdmin()`.
6. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and remain immutable on updates; `updatedAt` must equal `request.time` on updates.
7. **Strict Schema & Boundary Enforcement**: Every document create/update validates allowed keys (`hasAll`/`hasOnly` or `affectedKeys().hasOnly()`), strict types, bounded array lengths, and string `.size()` limits.

## The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Project Creation**: Anonymous client attempts `create` on `/projects/proj-1` -> `PERMISSION_DENIED`.
2. **Non-Admin Signed-In Project Update**: Authenticated visitor with a different email attempts `update` on `/projects/proj-1` -> `PERMISSION_DENIED`.
3. **Email Spoofing Attack**: User with `email == 'ambujsrivastava920@gmail.com'` but `email_verified == false` attempts `update` on `/site_settings/main` -> `PERMISSION_DENIED`.
4. **Unpublished Draft Scraping (Get)**: Public visitor attempts `get` on `/projects/draft-1` where `published == false` -> `PERMISSION_DENIED`.
5. **Unpublished Draft Scraping (List)**: Public visitor queries `/projects` without filtering `published == true` -> `PERMISSION_DENIED`.
6. **PII Inquiry Read Leak**: Non-admin signed-in user attempts `get` or `list` on `/inquiries` -> `PERMISSION_DENIED`.
7. **Shadow Field Injection on Inquiry Create**: Public visitor submits inquiry with extra ghost field `isVerified: true` -> `PERMISSION_DENIED`.
8. **Inquiry Status Tampering on Create**: Public visitor submits inquiry with `status: 'archived'` instead of `'new'` -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (Oversized String)**: Public visitor submits inquiry with 10KB `message` -> `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: Client targets `/projects/` with a 200-char ID containing special characters `../admin` -> `PERMISSION_DENIED`.
11. **Self-Assigned Admin Escalation**: Authenticated visitor attempts `create` on `/admins/{theirUid}` with `{ role: 'admin' }` -> `PERMISSION_DENIED`.
12. **Drive Config Leak**: Non-admin attempts `get` on `/admin_config/drive` -> `PERMISSION_DENIED`.
