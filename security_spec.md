# Security Specification - War Tank Factory Siege

## Data Invariants
1. **Identity**: A user document at `/users/{userId}` can only be read, created, or updated by the authenticated user whose `request.auth.uid == userId`.
2. **Schema Integrity**: Every write must conform to the `User` schema.
3. **Credit Logic**: `stats.credits` must never be negative.
4. **Time Integrity**: `updatedAt` and `lastPlayed` must be set to `request.time`.
5. **Immutability**: `uid` must not be changed after creation.
6. **No Ghost Fields**: Unauthorized fields like `isAdmin` or `isVerified` are forbidden.
7. **Size Limits**: String fields like `username` must not exceed 64 characters.

## The Dirty Dozen Payloads

| ID | Attack Type | Payload / Action | Expected Result |
|----|-------------|------------------|-----------------|
| D1 | Identity Spoofing | Create doc at `/users/victim_uid` as `attacker_uid` | PERMISSION_DENIED |
| D2 | Privilege Escalation | Add `isAdmin: true` to user doc | PERMISSION_DENIED |
| D3 | Resource Exhaustion | `username: "A" * 1000000` (1MB string) | PERMISSION_DENIED |
| D4 | Value Poisoning | Set `credits: -500` | PERMISSION_DENIED |
| D5 | Cross-Account List | `db.collection('users').get()` (Blanket Read) | PERMISSION_DENIED |
| D6 | Sync Bypass | Modify `updatedAt` to a hand-picked string | PERMISSION_DENIED |
| D7 | Identity Hijack | Update `uid` field to a different UID | PERMISSION_DENIED |
| D8 | Orphaned Write | Set a non-existent tank in `selectedTank` | PERMISSION_DENIED |
| D9 | Verification Bypass | Read/Write when `email_verified` is false | PERMISSION_DENIED |
| D10| Ghost Property | Send `{ ...data, shadowField: "malicious" }` | PERMISSION_DENIED |
| D11| State Shortcutting | Change `stats` without a valid progression check | PERMISSION_DENIED |
| D12| Unprotected Delete | Deleting another user's profile | PERMISSION_DENIED |

## Test Runner (Draft)

```typescript
// Example test cases for firestore.rules.test.ts
import { assertSucceeds, assertFails } from '@firebase/rules-unit-testing';

// Test: Identity Spoofing
it('should deny creating a profile for another user', async () => {
  const db = authedApp({ uid: 'attacker' });
  await assertFails(db.collection('users').doc('victim').set({ username: 'hacker', uid: 'victim' }));
});

// Test: Value Poisoning
it('should deny negative credits', async () => {
  const db = authedApp({ uid: 'user1' });
  await assertFails(db.collection('users').doc('user1').update({ 'stats.credits': -100 }));
});
```
