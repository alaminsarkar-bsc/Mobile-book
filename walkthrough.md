# Security Summary

A comprehensive security rules and business-logic review was completed across `firestore.rules`, `firebase-blueprint.json`, `src/services/storeService.ts`, `src/types/bookStore.ts`, `src/components/PWAInstallButton.tsx`, and third-party dependencies (`bun audit`). All confirmed issues that can be fixed within the client + Firebase rules architecture have been patched, linted with `@firebase/eslint-plugin-security-rules`, verified with unit assertions, and deployed live.

### Issues Resolved

1. **Wallet Double-Spend Across Multiple Items in One Batch (Fixed — Critical)**
   - **Problem:** A verified buyer could submit a single Firestore batch deducting their wallet balance once (e.g., ৳499) while creating multiple orders (or an order plus a Live Training seat application) that each checked the same balance delta independently.
   - **Fix:** Added a single-value `lastSpendRef` field on `wallets/{uid}` required on every non-admin wallet deduction. `orders/{orderId}` requires `lastSpendRef == orderId`, and `trainingApplications/{applicationId}` requires `lastSpendRef == 'training_' + applicationId`, strictly binding each wallet deduction to exactly one order or seat booking. Updated `purchaseWithWallet` and `submitTrainingApplicationWithWallet` to set `lastSpendRef` atomically.

2. **Wallet Purchase Token Forgery (Fixed — Critical)**
   - **Problem:** When paying with Wallet balance, `accessTokens` creation did not verify that `accessScope`, `courseId`, `allowedBookIds`, or `allowedCourseIds` matched the purchased order or combo bundle. A buyer could purchase one cheap item and mint a bundle token unlocking all books and courses. In addition, `orders` wallet creation did not confirm the referenced token belonged to the buyer and order.
   - **Fix:** Added `matchesWalletOrderTokenEntitlement` in `firestore.rules` verifying exact book, course, or bundle entitlements against the order (and `comboBundles/{itemId}` / `storeSettings/main.comboFreeBookEnabled`), and bound `orders` wallet creation to verify `buyerUid == request.auth.uid` and `orderId == orderId` on the created token.

3. **Unrestricted Course Enrollment via Any Bundle Token (Fixed — Critical)**
   - **Problem:** Both `firestore.rules` (`enrollments` create) and `redeemCourseToken` allowed any active token with `accessScope == 'bundle'` (even a books-only combo or partial bundle) to enroll in every paid video course. Book tokens could also enroll if their `courseId` field matched a course ID.
   - **Fix:** Added bounded `allowedCourseIds` (max 10 items) to `AccessTokenRecord`, `firebase-blueprint.json`, `firestore.rules`, `purchaseWithWallet`, `approveOrderAndIssueToken`, and `mintManualToken`. Updated `enrollments` rules to require exact `courseId` match for `course` tokens, `courseId in allowedCourseIds` for `bundle` tokens (or live `comboBundles` check for legacy non-manual bundle orders), and block `book` tokens completely. Added matching `canTokenAccessCourse` enforcement in `redeemCourseToken`.

4. **Unknown Book ID Fallback & Unpublished Item Ordering (Fixed — High)**
   - **Problem:** `isValidCatalogItemRef` accepted any `itemId` for `orderCategory == 'book'` (defaulting unrecognized IDs to the Hardware book price), and allowed ordering draft/unpublished courses, ended/unpublished combo bundles, unavailable remote services, and unpublished shop products.
   - **Fix:** Restricted `orderCategory == 'book'` `itemId` to `['main-hardware-book', 'software-repair-book', 'iphone-repair-book']` and enforced `isPublished == true` (for courses, bundles, products) and `isAvailable == true` (for remote services).

5. **Duplicate Review Flooding (Fixed — High)**
   - **Problem:** `reviews` creation did not enforce a deterministic per-user per-target document ID, allowing a single account to create unlimited reviews on the same item.
   - **Fix:** Enforced `isValidId(incoming().targetId)` and `reviewId == (request.auth.uid + '_' + incoming().targetType + '_' + incoming().targetId)` on `reviews` creation while keeping phone-OTP users supported (`isSignedIn()`).

6. **Unlinked Coupon Exhaustion (Fixed — Medium)**
   - **Problem:** Any verified user could increment `usedCount` on an active coupon directly without creating an order, exhausting limited-use promo codes.
   - **Fix:** Added optional `lastOrderId` on `coupons/{couponId}` and updated non-admin `coupons` updates to require a brand-new order (`!exists` before commit, `existsAfter` after commit) created by the same user with `couponCode == couponId`. Updated `purchaseWithWallet` and `createOrder` to pass `lastOrderId`.

7. **Paid Course Quiz Answer-Key Exposure & Progress Regressions (Fixed — Medium)**
   - **Problem:** `courseQuizzes/{courseId}` was publicly readable for any published course, exposing MCQ answer keys to unenrolled users. `courseProgress` also allowed resetting `quizPassed`, decreasing `quizAttempts`/`quizScorePercent`, or setting `certificateId` on initial creation.
   - **Fix:** Restricted `courseQuizzes` `get` to admins and verified users eligible via `canAccessCourseProgress` (existing UI catches permission errors gracefully). Enforced `certificateId == ''` on `courseProgress` create and prevented backwards regressions on `quizPassed`, `quizAttempts`, and `quizScorePercent` on update.

8. **Support Thread Sender-Role Spoofing (Fixed — Medium)**
   - **Problem:** Students updating their own support thread could set `lastSenderRole: 'admin'` and clear `unreadByAdmin`.
   - **Fix:** Restricted student updates so `lastSenderRole` can only stay the same or be `'student'`, and cannot change `unreadByAdmin` when `lastSenderRole == 'admin'`.

9. **HTTP Downgrade Check on App Download Links (Fixed — Medium)**
   - **Problem:** `PWAInstallButton.tsx` accepted `http://` URLs for direct `.apk`/`.exe` downloads instead of matching Firestore's `https://` requirement.
   - **Fix:** Tightened both protocol checks in `PWAInstallButton.tsx` to `^https://`.

### Safeguards Verified

- **Zero HTML/JS Injection Sinks:** No `dangerouslySetInnerHTML`, `eval`, `new Function`, or `document.write` found in `src/` (only `innerHTML = ''` clearing a reCAPTCHA container in `src/firebase.ts`).
- **No Hardcoded Private Secrets:** Only standard public Firebase client config exists; admin checks use server-verified email (`email_verified == true`) and the read-only `admins/{uid}` registry.
- **External Links & Uploads:** `storeSettings`, `techResources`, `productServerLinks`, `videoAdCtaUrl`, `videoAdUrl`, and `deliveredDownloadUrl` strictly require `^https://.*` in Firestore rules; CMS image URLs allow only `https://` or base64 JPEG/PNG/WebP within size limits.
- **Static Rules & Build Checks:** `npx eslint firestore.rules` (`@firebase/eslint-plugin-security-rules`) passed with 0 errors/warnings, `tsc --noEmit` passed, `compile_applet` succeeded, and updated rules are deployed live.

### Needs Follow-Up (User Action / Architecture Notes)

- **Tamper-Proof Course Exam Grading:** Because this app currently uses client-side Firebase without a backend Cloud Function / Admin SDK grader, an enrolled student can still inspect quiz questions in the browser or submit a modified `courseProgress` write (`quizPassed: true`) to self-issue a `video_course` certificate. Moving MCQ grading and certificate issuance to a server-side endpoint / Cloud Function is recommended if strict exam integrity is required.
- **Verify Live Book 03 Free Toggle:** Please confirm in **Admin → Books Settings → Book 03 (iPhone Pro)** that the `isFree` toggle matches your intended pricing state.
- **Dev Dependency Advisories (`bun audit`):** `bun audit` reported 3 moderate transitive advisories in dev/build-only packages (`glob` and `minimatch` under `vite-plugin-pwa`, `eslint`, and `@firebase/eslint-plugin-security-rules`). They do not run in the live browser app; upgrade carefully when updating build tools.
- **Unassigned Manual Tokens:** Admin-created manual tokens with empty `buyerUid` (`''`) can still be redeemed by anyone holding the exact high-entropy code (by design). Always bind manual tokens to the buyer's account UID when issuing paid access.

---

## PoC Verification

- **Wallet Double-Spend Trace:**
  - *Before:* A batch updating `wallets/{uid}.balanceBdt` from `500` to `1` (`delta = 499`) alongside creating `orders/ordA` (`499`) and `orders/ordB` (`499`) satisfied `balanceBefore - balanceAfter == incoming().amountBdt` on both orders.
  - *After:* `orders/ordA` requires `getAfter(wallets/{uid}).data.lastSpendRef == 'ordA'` and `orders/ordB` requires `'ordB'`. Because `lastSpendRef` holds only one string, the batch fails deterministically with permission denied.
- **Wallet Token Forgery Trace:**
  - *Before:* Buying `software-repair-book` (`orderCategory: 'book'`, `itemId: 'software-repair-book'`) while creating an `accessTokens` doc with `accessScope: 'bundle'` and `allowedBookIds: ['main-hardware-book', 'software-repair-book', 'iphone-repair-book']` succeeded.
  - *After:* `matchesWalletOrderTokenEntitlement` requires `accessScope == 'book'`, empty `allowedCourseIds`, and exact `allowedBookIds` matching the order and `comboFreeBookEnabled` setting; any mismatch fails.
- **Bundle Course Escalation Trace:**
  - *Before:* Redeeming a books-only combo token (`accessScope: 'bundle'`) on any paid course succeeded in both `enrollments` rules and `redeemCourseToken`.
  - *After:* Verified by unit assertions (`ALL_11_SECURITY_ASSERTIONS_PASSED`): books-only bundle returns `false` for `canTokenAccessCourse`, partial bundle allows only its listed course IDs, legacy bundle without `allowedCourseIds` cannot self-redeem arbitrarily client-side, book tokens always return `false`, and revoked tokens always return `false`. Rules enforce the identical check on `enrollments` create.
- **Unrecognized Book ID & Unpublished Bundle Trace:**
  - *Before:* Ordering `orderCategory: 'book'`, `itemId: 'future-book-04'` fell back to Hardware's price; ordering an unpublished combo bundle succeeded.
  - *After:* Rejected by `isValidCatalogItemRef` (`itemId in ['main-hardware-book', 'software-repair-book', 'iphone-repair-book']` and `isPublished == true` / `isAvailable == true`).
- **Coupon Exhaustion Trace:**
  - *Before:* Calling `updateDoc(doc(db, 'coupons', 'SAVE50'), { usedCount: increment(1), updatedAt: serverTimestamp() })` standalone succeeded.
  - *After:* Rejected unless the same batch creates a brand-new `orders/{lastOrderId}` owned by `request.auth.uid` with `couponCode == 'SAVE50'`.
- **Quiz Answer-Key Exposure Trace:**
  - *Before:* Any unauthenticated visitor could `getDoc(doc(db, 'courseQuizzes', paidCourseId))` to read `correctIndex` answers.
  - *After:* Rejected unless `isAdmin()` or `(isVerifiedUser() && canAccessCourseProgress(uid, courseId))`.
- **Review Spam & Support Role Spoof Trace:**
  - *Before:* Random `reviewId` allowed unlimited reviews per user; student updating `supportThreads/{uid}` could send `lastSenderRole: 'admin'`.
  - *After:* `reviews` create requires exact `${uid}_${targetType}_${targetId}`; student `supportThreads` update cannot switch `lastSenderRole` to `'admin'` or clear `unreadByAdmin`.
- **Live Deployment & Build Verification:**
  - `npx eslint firestore.rules` → exit 0 (no errors/warnings).
  - `rpc_action` (`fax.DeployRules`) → succeeded.
  - `compile_applet` → build succeeded.
  - `lint_applet` (`tsc --noEmit`) → passed.
  - Unit assertions on `canTokenAccessCourse`, `canTokenAccessBook`, `resolveTokenAllowedBookIds` → `ALL_11_SECURITY_ASSERTIONS_PASSED`.
