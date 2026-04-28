# Security Specification - Mumbai Karuna coordination

## Data Invariants
1. **User Identity Invariant**: Users cannot change their own `role` or `status` once set, unless they are admins or coordinators.
2. **Task Claiming Invariant**: A task can only be transitioned to `claimed` if the `claimedBy` field matches the authenticated user's UID.
3. **Task Completion Invariant**: Only the user who claimed the task can mark it as `in_progress` or `completed`.
4. **Coordinator Guard**: Only Admins or Coordinators can create/update `needs` or verify `tasks`.

## The "Dirty Dozen" Payloads (Red Team Test Cases)

1. **Role Escalation**: Authenticated user attempts to set their own role to 'admin'.
2. **Status Self-Approval**: Authenticated volunteer attempts to set their own status to 'approved'.
3. **Task Hijacking**: User A attempts to update a task claimed by User B.
4. **Ghost Need**: Unauthenticated user attempts to create a document in `/needs`.
5. **PII Scraping**: Authenticated user attempts to `list` all users to scrape phone numbers.
6. **Task Forgery**: User attempts to create a task assigned to themselves without it going through the pool.
7. **Need Deletion**: Random volunteer attempts to delete a critical need.
8. **Report Tampering**: Non-admin user attempts to write to `/reports`.
9. **Shadow Field Injection**: User attempts to add `isVerified: true` to their profile.
10. **ID Poisoning**: User attempts to create a document with a 2MB string as an ID.
11. **Relational Bypass**: User attempts to claim a task that doesn't exist (relational integrity).
12. **Timestamp Spoofing**: User attempts to set `createdAt` to a date in 2020.

## Test Runner (TDD)
(Implemented in firestore.rules.test.ts)
