# Firestore Security Specification & Hardening (Phase 0)

## Data Invariants
1. **Direct Profile Ownership**: A user must only read and write their own profile document (`users/{userId}` where `userId == request.auth.uid`).
2. **Direct Progress Ownership**: A user must only read and write their own learning curriculum progress document (`progress/{userId}` where `userId == request.auth.uid`).
3. **Immutable Identity Fields**: On creation of profile, `uid` and `email` must match the actual validated login session. On updates, `uid` can never be reassigned.
4. **Verified Login constraint**: Standard operations must require authenticated session with valid credentials.
5. **Secure Progress Data Types**: High-integrity checklist/tracking counters must not contain recursive or denial-of-wallet sized strings.

---

## The "Dirty Dozen" Payloads

### Test Case 1: Try to write profile for another user
- **Path**: `users/victim_user_id_123`
- **Payload**:
```json
{
  "uid": "attacker_id_789",
  "email": "attacker@gmail.com",
  "displayName": "Malicious Attacker"
}
```
- **Expected Action**: PERMISSION_DENIED (Identity violation)

### Test Case 2: Try to insert an enormous payload (deny-of-wallet attempt)
- **Path**: `users/attacker_id_789`
- **Payload**:
```json
{
  "uid": "attacker_id_789",
  "email": "attacker@gmail.com",
  "displayName": "A".repeat(1000 * 1000)
}
```
- **Expected Action**: PERMISSION_DENIED (Size restriction breached)

### Test Case 3: Try to create profile without verification status in auth
- **Path**: `users/attacker_id_789`
- **Auth**: Authenticated but `email_verified == false` (if verification required)
- **Expected Action**: PERMISSION_DENIED

### Test Case 4: Try to rewrite someone else's progress
- **Path**: `progress/victim_id_456`
- **Payload**:
```json
{
  "currentDay": 75,
  "totalDays": 75,
  "completedDays": [1,2,3]
}
```
- **Expected Action**: PERMISSION_DENIED (Access control failure)

### Test Case 5: Modify immutable progress fields (e.g. Total days scale bypass)
- **Path**: `progress/attacker_id_789`
- **Payload**: { "totalDays": 9999 } (Assuming we update only totalDays dynamically)
- **Expected Action**: PERMISSION_DENIED (Schema bounds)

### Test Case 6: Store unvalidated objects as a progress block
- **Path**: `progress/attacker_id_789`
- **Payload**:
```json
{
  "currentDay": "not-an-integer",
  "totalDays": 75,
  "completedDays": []
}
```
- **Expected Action**: PERMISSION_DENIED (Type integrity mismatch)

### Test Case 7: PII leaking (blanket read scanning check)
- **Query**: Get all `users` without a specific where-clause limit.
- **Expected Action**: PERMISSION_DENIED (Secure lists)

### Test Case 8: Shadow profile registration spoof
- **Path**: `users/attacker_id_789`
- **Payload**:
```json
{
  "uid": "victim_uid",
  "email": "victim_email@test.com"
}
```
- **Expected Action**: PERMISSION_DENIED (Uid mismatch)

### Test Case 9: Invalidate time sequences
- **Path**: `progress/attacker_id_789`
- **Payload**:
```json
{
  "updatedAt": "1994-01-01T00:00:00Z"
}
```
- **Expected Action**: PERMISSION_DENIED (Timestamp integrity check fails)

### Test Case 10: State injection attack
- **Path**: `progress/attacker_id_789`
- **Payload**:
```json
{
  "invalidField": "maliciousValue"
}
```
- **Expected Action**: PERMISSION_DENIED (Key validation guard)

### Test Case 11: Attempt anonymous writing (unauthenticated session)
- **Condition**: `request.auth == null`
- **Path**: `users/some_random_id`
- **Expected Action**: PERMISSION_DENIED

### Test Case 12: Injection of junk character IDs
- **Path**: `users/invalid_$$$_character_id`
- **Expected Action**: PERMISSION_DENIED (ID validation failure)
