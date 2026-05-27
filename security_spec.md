# Security Specification: El-Bethel Apostolic Ministries

## 1. Data Invariants
- `users`: Only created by auth process. Update limited to profile fields.
- `posts`: Created by admins only. Content immutable except by author.
- `resources`: Create/Update/Delete by admins only.
- `quiz_results`: Create by system admin. Read by owner (id == registrationNumber check, maybe limited by Auth UID if we map registration -> uid).
- `announcements`: Create/Update/Delete by admins.

## 2. The "Dirty Dozen" Payloads (Examples)
1. `users`: Attempt to POST a new user document with `role: 'admin'` (Unauthorized escalation).
2. `posts`: Attempt to write a post without `authorId` matching `request.auth.uid`.
3. `resources`: Attempt to delete a resource as a 'student'.
4. `quiz_results`: Attempt to list all quiz results as a 'student' (Access to other students' data).
5. `announcements`: Attempt to update an announcement with an invalid date string.

*(...and others implied relating to ID poisoning, state shortcutting, PII, etc.)*
