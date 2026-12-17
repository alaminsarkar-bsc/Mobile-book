# Security Specification: Al Amin Hardware Academy Store & Token Portal

## 1. Data Invariants
1. **Store Settings Integrity**: Only verified admins (`alaminsarkar.bsc@gmail.com` or `/admins/{uid}`) may create or update `/storeSettings/main`. Public visitors may read `main` only via single-document `get`, never `list`.
2. **Order Ownership & Status Lock**: A verified signed-in buyer may create an `/orders/{orderId}` document ONLY with `buyerUid == request.auth.uid`, `status == 'pending'`, `accessTokenCode == ''`, `adminNote == ''`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Buyers cannot approve their own orders, alter amounts/tokens, or read other buyers' orders (`orders` contains PII).
3. **Atomic Approval & Token Issuance**: An order can transition to `status == 'approved'` ONLY by an Admin AND ONLY when `existsAfter(/databases/$(database)/documents/accessTokens/$(incoming().accessTokenCode))` confirms a matching token exists in the same atomic batch.
4. **PII Isolation & Non-Enumeration on Access Tokens**: `/accessTokens/{tokenId}` contains zero PII (no email, phone, or TrxID). Enumeration (`allow list`) is strictly blocked except for Admins or the bound `buyerUid`. Direct single-document lookup (`get`) requires a valid uppercase token code matching `^[A-Z0-9\-]+$` (`size >= 8`).
5. **View Count Monotonicity**: Verified users opening an active token may only increment `viewCount` by `+1` up to `maxViews` and update `updatedAt == request.time`, without altering `status`, `tokenCode`, `maxViews`, or `buyerUid`.
6. **1-Mobile + 1-Laptop Token Device Lock**: Each `accessTokens/{tokenId}` allows at most one `mobileDeviceId` and one `desktopDeviceId`. A non-admin verified user may bind a slot ONLY when that slot is currently empty (`!('mobileDeviceId' in existing()) || existing().mobileDeviceId == ''`), never overwrite an already-bound slot.
7. **Admin-Controlled Device Detach & Swap**: Only verified Admins can detach/clear a bound device slot directly or approve a `/deviceChangeRequests/{requestId}` atomically in a batch (`existsAfter` + `getAfter` ensures `accessTokens/{tokenCode}` updates to `newDeviceId` simultaneously).
8. **Free vs Paid Course Lesson Access**: Admin-published courses may have `priceBdt >= 0`. Lessons under `/courses/{courseId}/lessons/{lessonId}` are readable (`get`, `list`) only when the caller is Admin, `existing().isFreePreview == true`, the caller holds a verified enrollment doc, or the parent `/courses/{courseId}` exists with `isPublished == true && priceBdt == 0`.
9. **Course Progress & Quiz Self-Claimed Certificates**: Students may write only `/courseProgress/{uid}_{courseId}` for courses they are enrolled in (or free published courses), and may mint at most one `video_course` certificate in an atomic batch where `existsAfter` confirms `quizPassed == true` and `certificateId == certificateId`.
10. **Verified Student Reviews**: Verified signed-in users may create/edit/delete only their own `/reviews/{reviewId}` (`reviewerUid == request.auth.uid`, `adminReply == ''` on create), while Admin moderation replies and visibility toggles require `isAdmin()`.
11. **Combo Bundles & Notice Board**: Published `/comboBundles/{bundleId}` and `/notices/{noticeId}` are publicly readable while all writes require `isAdmin()`. Combo bundle orders validate exact `comboBundles/{itemId}.priceBdt` server-side and atomically create `'bundle'` access tokens plus individual `/enrollments/{uid}_{courseId}` records.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Admin Spoof**: Auth token with `email == 'alaminsarkar.bsc@gmail.com'` and `email_verified: false` reading `/orders` -> `PERMISSION_DENIED`.
2. **Buyer Self-Approval on Create**: Signed-in buyer creates `/orders/{id}` with `status: 'approved'` and `accessTokenCode: 'FAKE-1234'` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Order Create**: Signed-in buyer A creates `/orders/{id}` with `buyerUid: 'victim_uid'` -> `PERMISSION_DENIED`.
4. **Ghost Field / Shadow Update**: Buyer or admin submits `/orders/{id}` with extra field `isFreeOverride: true` -> `PERMISSION_DENIED`.
5. **Cross-User Order Read (PII Leak)**: Buyer A attempts `get` on Buyer B's `/orders/{orderId}` -> `PERMISSION_DENIED`.
6. **Unbounded Order List Scrape**: Buyer A runs `collection(db, 'orders')` without `where('buyerUid', '==', uid)` -> `PERMISSION_DENIED`.
7. **Token Enumeration (`list`)**: Unauthenticated user or Buyer A attempts `getDocs(collection(db, 'accessTokens'))` without `where('buyerUid', '==', uid)` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Caller attempts `create` on `/orders/<1500-char-invalid-id>` -> `PERMISSION_DENIED`.
9. **Timestamp Backdating**: Buyer creates order with client timestamp `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Token Hijack via Update**: Buyer updates `/accessTokens/{token}` attempting to change `status: 'active'` or `maxViews: 99999` -> `PERMISSION_DENIED`.
11. **Exceeding Max Views**: Buyer tries to increment `viewCount` beyond `maxViews` -> `PERMISSION_DENIED`.
12. **Orphaned Order Approval**: Admin tries to mark `/orders/{id}` as `status: 'approved'` with a non-existent `accessTokenCode` outside an atomic batch -> `PERMISSION_DENIED`.
13. **Device Slot Overwrite Attack**: Buyer on Mobile B tries to overwrite an already-bound `mobileDeviceId` on `/accessTokens/{token}` -> `PERMISSION_DENIED`.
14. **Self-Approving Device Swap**: Requester tries to update `/deviceChangeRequests/{id}` to `status: 'approved'` -> `PERMISSION_DENIED`.
15. **Quiz-Skip Certificate Forge**: Student tries to create `/certificates/CERT-FAKE-123` without a matching atomic `/courseProgress/{uid}_{courseId}` with `quizPassed == true` -> `PERMISSION_DENIED`.

