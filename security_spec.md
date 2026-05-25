# Firestore Security Specification - Bible Study & Educational Platform

## 1. Data Invariants
1. **Admins only write**: Only the designated administrator, bootstrapped securely by email `aruljudah17@gmail.com` (and verified via Google Auth), has write access to Bible posts (`posts`), study media resources (`resources`), and announcements (`announcements`).
2. **Secure User Creation**: Students can register their user profile document under `users/{uid}`, but are forbidden from self-assigning the `"admin"` role.
3. **Private Quiz Lookups**: Students can view their specific quiz score under `quiz_results/{registrationNumber}` via individual `get` requests, but cannot list, query, or browse the complete collection of quiz results. Only Admins can list all results.
4. **Immutable Timestamps & Keys**: Vital system fields like `createdAt` of any document and target IDs are immutable during updates.
5. **Verified Auth**: Admin operations must require Google Auth with `request.auth.token.email_verified == true`.

---

## 2. The "Dirty Dozen" Attack Payloads (Targeted for Denial)

The following malicious payload attempts must be strictly denied by our ruleset:

### Payload 1: Unauthorized Post Creation (Anonymous/Student writes commentary)
*   **Path**: `posts/malp1` (create)
*   **Auth**: Student user `UID_STUDENT_abc` (non-admin)
*   **Payload**:
    ```json
    {
      "id": "malp1",
      "title": "A Fake Gospel",
      "bibleBook": "Genesis",
      "bibleChapter": 1,
      "content": "<p>Hacked content</p>",
      "tags": ["false"],
      "authorId": "UID_STUDENT_abc",
      "createdAt": "2026-05-25T13:01:13Z",
      "updatedAt": "2026-05-25T13:01:13Z"
    }
    ```
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 2: Self-Promotion to Admin
*   **Path**: `users/UID_STUDENT_abc` (create/update)
*   **Auth**: Student user `UID_STUDENT_abc`
*   **Payload**:
    ```json
    {
      "uid": "UID_STUDENT_abc",
      "email": "student@student.com",
      "role": "admin",
      "name": "Intruder User",
      "createdAt": "2026-05-25T13:01:13Z"
    }
    ```
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 3: Quiz Result Scavenging (Attempt to list/query all private marks)
*   **Path**: `quiz_results` (list query)
*   **Auth**: Unauthenticated or normal student
*   **Payload**: `getDocs(collection(db, "quiz_results"))`
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 4: Invalid Document ID Poisoning (Massive junk string target ID)
*   **Path**: `posts/VERY_LONG_STRING_OVER_128_CHARACTERS_JUNK_DATA_REPEATED_A_HUNDRED_TIMES_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA` (create)
*   **Auth**: Admin `aruljudah17@gmail.com`
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 5: Spoofed Admin Identity Check
*   **Path**: `posts/testpost` (create)
*   **Auth**: User claiming email `aruljudah17@gmail.com` but with `email_verified: false`
*   **Payload**: Valid Post payload
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 6: Field Alteration of Immutable `createdAt`
*   **Path**: `posts/p1` (update)
*   **Auth**: Admin `aruljudah17@gmail.com` (verified)
*   **Payload**: Attempt to set `createdAt` to a different timestamp.
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 7: Resource Value Poisoning (Injecting a huge string in enum field `type`)
*   **Path**: `resources/res1` (create)
*   **Auth**: Admin `aruljudah17@gmail.com`
*   **Payload**:
    ```json
    {
      "id": "res1",
      "title": "Bible Intro",
      "type": "MALICIOUS_RESOURCE_TYPE_CAPABLE_OF_BREAKING_UI",
      "url": "https://google.com",
      "description": "Short",
      "createdAt": "2026-05-25T13:01:13Z"
    }
    ```
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 8: Corrupting Quiz Total Marks (Negative score/invalid numbers)
*   **Path**: `quiz_results/REG_001` (create)
*   **Auth**: Admin
*   **Payload**:
    ```json
    {
      "id": "REG_001",
      "registrationNumber": "REG_001",
      "studentName": "John",
      "quizTitle": "Exodus Quiz",
      "score": -50,
      "totalMarks": 100,
      "createdAt": "2026-05-25T13:01:13Z"
    }
    ```
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 9: Unauthorized User Profile Takeover
*   **Path**: `users/Student_A` (update)
*   **Auth**: User `Student_B` (non-admin)
*   **Payload**: Changing Student A's display name.
*   **Expected Outcome**: `PERMISSION_DENIED`

### Payload 10: State Shortcut in Announcements (Sending an announcement without direct content)
*   **Path**: `announcements/ann1` (create)
*   **Auth**: Admin
*   **Payload**:
    ```json
    {
      "id": "ann1",
      "title": "",
      "content": "Short text",
      "type": "urgent"
    }
    ```
*   **Expected Outcome**: `PERMISSION_DENIED` (keys or length violation)

### Payload 11: System-Only Fields Write (Injecting extra custom parameters)
*   **Path**: `posts/p2` (create)
*   **Auth**: Admin
*   **Payload**: Includes `"systemTelemetry": "hacked"`
*   **Expected Outcome**: `PERMISSION_DENIED` (due to exact keys size check)

### Payload 12: Null-Reference Deletion (Attempting to delete posts under non-existent admin ID)
*   **Path**: `posts/p_deleted` (delete)
*   **Auth**: Anonymous
*   **Expected Outcome**: `PERMISSION_DENIED`

---

## 3. Mock Test Environment
The file `DRAFT_firestore.rules` is generated and verified iteratively to secure the above vectors.
