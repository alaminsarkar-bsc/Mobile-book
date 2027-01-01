# Al Amin Hardware Academy (UnlockA2Z) — Complete Native Android Studio Handoff

> **Single All-in-One Specification for Android Studio Gemini (Kotlin + Jetpack Compose + Material 3).**
> Upload this single file (along with your own `google-services.json` in `app/`) to build a native Android app 100% compatible with the live web app database and `firestore.rules`.

---

## 1. Exact Firebase & Android Project Configuration

| Setting | Exact Value |
| --- | --- |
| App Name | **Al Amin Hardware Academy (UnlockA2Z)** |
| Package / `applicationId` | `com.alaminhardwareacademy.app` |
| `minSdk` / `targetSdk` / `compileSdk` | `24` / `34` / `34` |
| Firebase Project ID | `gen-lang-client-0635333539` |
| **Custom Firestore Database ID** | **`ai-studio-6e70a19a-b12e-4815-b8c0-4244bebf316c`** |
| Auth Domain | `gen-lang-client-0635333539.firebaseapp.com` |
| Storage Bucket | `gen-lang-client-0635333539.firebasestorage.app` |
| Auth Provider | **Google Sign-In ONLY** (`email_verified == true` required) |
| Admin Check | `email == "alaminsarkar.bsc@gmail.com"` OR doc exists at `admins/{uid}` |
| Secrets / Config File | Download `google-services.json` from Firebase Console (add SHA-1 & SHA-256 first!) and place in `app/` |

### CRITICAL: Never Use the Default Firestore Database!
Every single read/write MUST target the named database:
```kotlin
val db: FirebaseFirestore = FirebaseFirestore.getInstance("ai-studio-6e70a19a-b12e-4815-b8c0-4244bebf316c")
```
Calling `Firebase.firestore` without the database ID will hit an empty `(default)` database and fail.

---

## 2. Ready-to-Paste Master Prompt for Android Studio Gemini

```text
Build the native Android app for "Al Amin Hardware Academy (UnlockA2Z)" using Kotlin, Jetpack Compose, Material 3, Navigation Compose, ViewModel + StateFlow, and Firebase BOM.
Follow EVERY rule in the attached ANDROID_HANDOFF.md exactly:
1. Package name: com.alaminhardwareacademy.app (minSdk 24, targetSdk 34).
2. Use ONLY the named Firestore database: FirebaseFirestore.getInstance("ai-studio-6e70a19a-b12e-4815-b8c0-4244bebf316c").
3. Use Google Sign-In (Credential Manager / Firebase Auth). Gate writes behind email_verified == true.
4. Match EVERY collection path, field name (exact camelCase), required vs optional keys, data types (Long/Int vs Double, Boolean, Timestamp via FieldValue.serverTimestamp()), enum strings, and min/max lengths from Section 6 so ZERO PERMISSION_DENIED errors happen.
5. Never use raw base64 regexes; image fields accept "", "https://...", or "data:image/{jpeg|jpg|png|webp};base64,..." <= 150,000 chars (KYC docs <= 720,000 chars).
6. All paid actions (orders, extra posts, boosts, urgent badges, bumps, renewals, shop verification, memberships, escrow safe deals) MUST use Firestore Transactions updating wallets/{uid} with the exact lastSpendRef suffix listed in Section 5.
7. First show me the clean architecture plan (packages, data models, repositories, navigation graph), then implement step by step starting with Auth + Storefront + Parts Hub + Courses + Account/Wallet + Admin.
```

---

## 3. Golden Security & Compatibility Rules (Zero `PERMISSION_DENIED`)

1. **ID Format**: Document IDs must match `^[a-zA-Z0-9_\-]+$` (1..128 chars). Special IDs:
   - Access tokens: `^[A-Z0-9\-]+$` (8..40 chars)
   - Certificates: `^CERT-[A-Z0-9\-]+$` (8..40 chars)
   - Coupons: `^[A-Z0-9_\-]+$` (3..32 chars)
   - Customer ID: `^AAH-[0-9]{6}$` (10 chars)
2. **Strict Keys (`hasAll` / `hasOnly`)**: Do NOT invent extra fields or omit required fields. Do NOT write `null` where a field expects `string`, `bool`, `int`, or `number`.
3. **Timestamps**: Always use `FieldValue.serverTimestamp()` for `createdAt` and `updatedAt`. On updates, preserve `createdAt` verbatim (never overwrite it).
4. **Integers vs Numbers**: Firestore rules strictly check `is int` on fields like `quantity`, `boostDays`, `viewsCount`, `inquiriesCount`, `listingExpiryDays`, `docCount`, `freeBoostsRemaining`, `monthlyPostLimit`. In Kotlin always pass `Int` / `Long`, never `Double`, for those fields.
5. **Images & Size Limits**:
   - Compress uploaded photos to JPEG/WebP Data URLs <= `105,000` chars (rule hard cap `150,000`, max 5 gallery photos per Parts listing so total doc < 1 MiB).
   - KYC docs in `partsSellerVerifications/{uid}/documents/{docId}`: `docId` in `["nid_front", "nid_back", "trade_license", "shop_photo", "owner_selfie"]`, max `720,000` chars.
   - Valid prefixes: `https://`, `data:image/jpeg;base64,`, `data:image/jpg;base64,`, `data:image/png;base64,`, `data:image/webp;base64,` (plus `data:application/pdf;base64,` for KYC PDFs).
6. **Live Config Sync Before Posting Parts**:
   - Read `siteContent/partsHubConfig` before creating `partsListings/{id}`. If `requireAdminApproval == true` (and user is not admin), set `status = "pending_review"`; otherwise `status = "active"`.
   - Read `partsSellerVerifications/{uid}` before creating `partsListings/{id}`. Only set `sellerVerified = true` if that doc exists with `status == "verified"`.
7. **Public Sharing / Deep Links**:
   - `?view=parts&listing={listingId}` → open specific Part listing
   - `?view=parts&shop={sellerUid}` → open specific Seller Mini-Shop
   - `?view=courses&course={courseId}` → open specific Video Course
   - `?token={tokenId}` → open Book Reader with Access Token
   - `?cert={certificateId}` → open Certificate verification
   - `?ref={referrerUid}` → attach referral code
   - Supported `view` values: `storefront`, `shop`, `training`, `courses`, `remote`, `desk`, `tools`, `parts`, `certificates`, `account`, `reader`, `admin`, `terms`, `refund`, `hishabdesk`.
8. **UI & Localization**:
   - Bilingual English + Bengali (`bn` / `en`) toggle. Use `Noto Sans Bengali` + `Inter` (or Roboto/system Bengali font).
   - Primary Navy: `#0B1F4D`, Hover/Accent Navy: `#132F73`, Surface: `#FFFFFF` / `#F8FAFC`, Verified Emerald: `#047857`, Featured Amber: `#D97706`, Danger Rose: `#E11D48`.

---

## 4. Complete App Screens & Navigation Map

1. **Storefront (`storefront`)**: Main landing page, book offer, hero CMS (`siteContent/core`), featured courses/shop preview, announcements, notices, daily reminder/inspiration modal (`siteContent/inspiration`).
2. **Parts Hub (`parts`) — 64 Districts Marketplace**:
   - Tabs: Browse, Wanted Requests, My Posts, In-App Messages.
   - Features: Division → District → Upazila → Union → Market filter, category/condition/price/sort filter, Sponsor Banners (`partsSponsorBanners`), Boosted/Urgent badges, Post/Edit Ad (up to 5 photos, auto-saved shop defaults via `partsSellerProfiles`), Detail Modal (Share, Save/Bookmark, Report, Call/WhatsApp/Chat, Safe Deal Escrow), Seller Mini-Shop + Reviews, KYC Shop Verification (`partsSellerVerifications`), Paid Seller Memberships (`partsSellerMemberships`), Saved Search Alerts (`partsSavedAlerts`).
3. **Shop (`shop`)**: Hardware tools & software activation licenses (`storeProducts`, `productLicenses`, `productServerLinks`).
4. **Courses (`courses`)**: Video courses & lessons (`courses`, `courses/{id}/lessons`), enrollment (`enrollments`), quizzes (`courseQuizzes`), progress (`courseProgress`), skippable pre-roll Video Ad Break from `storeSettings` (`videoAdEnabled`, `videoAdFreeOnly`, `videoAdUrl`, `videoAdTitle`, `videoAdSkipSeconds`, `videoAdCtaUrl`, `videoAdCtaLabel`).
5. **Book Reader (`reader`)**: Token-gated schematic/PDF reader (`accessTokens`) with device binding and `deviceChangeRequests`.
6. **Training (`training`)**: Live hardware training details & enrollment applications (`trainingApplications`).
7. **Remote Services (`remote`) & Remote Desk (`desk`)**: Paid remote unlocking/repair (`remoteServices`) & session requests (`remoteDeskSessions`).
8. **Tools (`tools`)**: Technician resources & downloadable PDFs/guides (`techResources`).
9. **Certificates (`certificates`)**: Verify/view issued certificates.
10. **Account (`account`)**: User profile (`userProfiles/{uid}`), Wallet balance & top-up orders (`wallets/{uid}`, `orders`), Purchases/Enrollments/Licenses/Tokens, Support Chat (`supportThreads`), Refund Requests (`refundRequests`), Referral tracking.
11. **Admin Dashboard (`admin`, Admin Only)**: Overview, Orders & Wallet approvals, Courses & Video Ad Break settings, Parts Hub Admin (Listings moderation, KYC Verification review, Reports, Sponsor Banners, Memberships, Safe Deals, Wanted, Config), Customers, CMS (`siteContent`), Coupons, Notices, Certificates.
12. **Legal (`terms`, `refund`) & HishabDesk (`hishabdesk`)**: Policies and shop accounting tool.

---

## 5. Entity Relationships & Atomic Wallet Transactions

### Core Relationships
```text
FirebaseAuth.uid
 ├── userProfiles/{uid}               (1:1 public/account profile, customerId AAH-XXXXXX, referralCode)
 ├── wallets/{uid}                    (1:1 BDT balance; ONLY admin adds credit; user ONLY deducts atomically)
 ├── admins/{uid}                     (1:0..1 admin role marker)
 ├── orders/{orderId}                 (1:N via buyerUid; buys book/course/product/service/combo/wallet_topup)
 ├── accessTokens/{tokenId}           (1:N via ownerUid/orderId; unlocks Book Reader + device binding)
 ├── enrollments/{enrollmentId}       (1:N via userUid + courseId; unlocks paid courses)
 ├── courseProgress/{progressId}      (1:N via userUid + courseId; lesson completion & quiz scores)
 ├── productLicenses/{licenseId}      (1:N via buyerUid + productId + orderId; software license keys)
 ├── supportThreads/{threadId}        (1:N via userUid) ── messages/{messageId}
 ├── refundRequests/{requestId}       (1:N via userUid + orderId)
 ├── deviceChangeRequests/{reqId}     (1:N via userUid + tokenId)
 ├── trainingApplications/{appId}     (1:N via userUid)
 ├── certificates/{certId}            (1:N via userUid + courseId)
 └── Parts Hub (64-District Marketplace)
      ├── partsSellerProfiles/{uid}          (1:1 auto-fill shop defaults)
      ├── partsSellerVerifications/{uid}     (1:1 KYC status) ── documents/{docId} (nid_front, nid_back, trade_license, shop_photo, owner_selfie)
      ├── partsSellerMemberships/{uid}       (1:1 plan: starter/pro/wholesale, monthlyPostLimit, freeBoostsRemaining)
      ├── partsListings/{listingId}          (1:N via sellerUid; max 5 galleryUrls)
      ├── partsFavorites/{favId}             (N:M via uid + listingId)
      ├── partsSavedAlerts/{alertId}         (1:N via uid; keyword/district/category alerts)
      ├── partsWantedRequests/{requestId}    (1:N via buyerUid; "Want to Buy" board)
      ├── partsSellerReviews/{reviewId}      (1:N via sellerUid + reviewerUid)
      ├── partsSafeDeals/{dealId}            (Escrow: buyerUid + sellerUid + listingId)
      ├── partsReports/{reportId}            (1:N via reporterUid + listingId)
      ├── partsThreads/{threadId}            (buyerUid + sellerUid + listingId) ── messages/{messageId}
      └── partsSponsorBanners/{bannerId}     (Admin-managed ads; public click counter increment)

courses/{courseId} ── lessons/{lessonId}
courses/{courseId} ── courseQuizzes/{courseId} (1:1)
storeProducts/{productId} ── productServerLinks/{productId} (1:1 protected server links)
storeSettings/main, siteContent/{core|showcase|inspiration|reminders|partsHubConfig} (global config)
```

### Required Atomic Wallet Spend Rules (`lastSpendRef`)
When a non-admin user deducts from `wallets/{uid}`, the Firestore **Transaction** MUST update `balanceBdt = old - fee`, `totalSpentBdt = oldSpent + fee`, `updatedAt = serverTimestamp()`, and set `lastSpendRef` to the exact string below:

| Action | Target Document | Exact `lastSpendRef` | Fee Source |
| --- | --- | --- | --- |
| Paid Extra Part Post | `partsListings/{listingId}` (create) | `{listingId}` | `partsHubConfig.extraPostFeeBdt` |
| Boost Part (7d / 15d) | `partsListings/{listingId}` (update) | `{listingId}_boost` | `boost7DaysFeeBdt` / `boost15DaysFeeBdt` (or 1 free credit from `partsSellerMemberships/{uid}.freeBoostsRemaining`) |
| Urgent Badge (7d) | `partsListings/{listingId}` (update) | `{listingId}_urgent` | `partsHubConfig.urgentFeeBdt` |
| Bump Up Feed | `partsListings/{listingId}` (update) | `{listingId}_bump` | `partsHubConfig.bumpFeeBdt` |
| Renew Listing | `partsListings/{listingId}` (update) | `{listingId}_renew` | `partsHubConfig.renewFeeBdt` |
| Shop KYC Verification | `partsSellerVerifications/{uid}` (create/update) | `verify_{uid}` | `partsHubConfig.verifiedBadgeFeeBdt` |
| Seller Membership Plan | `partsSellerMemberships/{uid}` (create/update) | `membership_{uid}_{planId}` | `starter` (299 / 20 posts / 1 boost), `pro` (599 / 60 posts / 3 boosts), `wholesale` (999 / 200 posts / 8 boosts) |
| Safe Deal Escrow Hold | `partsSafeDeals/{dealId}` (create) | `{dealId}` | `partsSafeDeals.amountBdt` (commission % from `escrowCommissionPercent`) |
| Wallet-Paid Store Order | `orders/{orderId}` (create) | `{orderId}` | Order `amountBdt` |

---

## 6. Complete Firestore Collection & Field Schema (Auto-Generated from `firebase-blueprint.json`)

### All Collection Paths
- `/storeSettings/{settingId}` → **StoreSettings** — Publicly readable book pricing and payment configuration ('main' for Hardware Book & merchant accounts, 'software_book' for Mobile Software Repair Book, 'iphone_book' for iPhone Repair A2Z Manual).
- `/siteContent/{sectionId}` → **SiteContentCore** — Publicly readable front-end CMS content ('core' for brand/hero/founder/legal/footer, 'showcase' for shop & training sections, 'inspiration' for welcome Hadith modal, 'reminders' for daily automated reminder schedule).
- `/wallets/{uid}` → **Wallet** — Customer wallet balances from admin-approved deposits.
- `/orders/{orderId}` → **Order** — Buyer payment submissions for books, courses, remote services, and wallet top-ups.
- `/accessTokens/{tokenId}` → **AccessToken** — Token-gated PDF & Course access licenses keyed by high-entropy tokenId.
- `/courses/{courseId}` → **Course** — Video course catalog.
- `/courses/{courseId}/lessons/{lessonId}` → **CourseLesson** — Protected video lessons scoped to courseId.
- `/enrollments/{enrollmentId}` → **Enrollment** — Course enrollment records unlocking protected lessons.
- `/remoteServices/{serviceId}` → **RemoteService** — Android & iPhone remote service catalog.
- `/storeProducts/{productId}` → **StoreProduct** — E-commerce catalog of software licenses/activations and repair hardware tools.
- `/productLicenses/{licenseId}` → **ProductLicense** — Admin-only digital license keys & credentials stock vault.
- `/productServerLinks/{productId}` → **ProductServerLink** — Admin-only private own-server software build URL and version template attached to verified orders on fulfillment.
- `/admins/{uid}` → **AdminUser** — Admin role registry.
- `/refundRequests/{requestId}` → **RefundRequest** — Service-failure refund applications keyed deterministically by orderId.
- `/trainingApplications/{applicationId}` → **TrainingApplication** — 1-month offline live practical training admission applications (6 seats per batch).
- `/supportThreads/{threadId}` → **SupportThread** — Real-time customer/student support chat threads keyed by user UID.
- `/supportThreads/{threadId}/messages/{messageId}` → **SupportMessage** — Immutable chat messages under a support thread.
- `/deviceChangeRequests/{requestId}` → **DeviceChangeRequest** — Requests to replace a bound mobile or desktop device slot on an AccessToken.
- `/certificates/{certificateId}` → **Certificate** — Verified academy completion certificates keyed by CERT-XXXX-XXXX.
- `/coupons/{couponId}` → **Coupon** — Promotional discount codes keyed by uppercase code.
- `/techResources/{resourceId}` → **TechResource** — Mobile repair drivers, flash tools, firmware, and ISP pinout links.
- `/courseQuizzes/{courseId}` → **CourseQuiz** — Final MCQ quiz questions for each video course.
- `/courseProgress/{progressId}` → **CourseProgress** — Per-student lesson completion & quiz score keyed by uid_courseId.
- `/reviews/{reviewId}` → **Review** — Verified student ratings & reviews keyed by uid_targetType_targetId.
- `/comboBundles/{bundleId}` → **ComboBundle** — Book + Video Course + Tools discounted combo bundles.
- `/notices/{noticeId}` → **NoticeItem** — Smart notice board items and timed live offer alerts.
- `/userProfiles/{uid}` → **UserProfile** — Private customer biodata and permanent friendly support ID (AAH-XXXXXX).
- `/activeVisitors/{sessionId}` → **ActiveVisitor** — Real-time active users and guest visitor sessions for Admin live monitoring.
- `/remoteDeskSessions/{sessionKey}` → **RemoteDeskSession** — PIN-keyed ({deskId}_{sha256PinHash}) WebRTC screen/camera sharing signaling documents (non-listable, zero PII).
- `/partsListings/{listingId}` → **PartsListing** — Public district-wise B2B mobile repair spare parts, IC, motherboard, and tools listings.
- `/partsSellerVerifications/{uid}` → **PartsSellerVerification** — Seller shop verification applications and verified badge status keyed by user UID.
- `/partsSellerVerifications/{uid}/documents/{docId}` → **PartsVerificationDocument** — Private seller KYC document attachments (NID front/back, trade license, shop photo, owner selfie).
- `/partsSellerProfiles/{uid}` → **PartsSellerProfile** — Private saved permanent shop address & contact defaults for fast repeat Parts Hub ad posting.
- `/partsReports/{reportId}` → **PartsReport** — Buyer/technician reports against suspicious or misleading Parts Hub listings.
- `/partsThreads/{threadId}` → **PartsThread** — Private buyer-to-seller inquiry chat threads keyed by {listingId}_{buyerUid}.
- `/partsThreads/{threadId}/messages/{messageId}` → **PartsMessage** — Immutable chat messages under a Parts Hub inquiry thread.
- `/partsFavorites/{favId}` → **PartsFavorite** — User saved Parts Hub listing bookmarks keyed by {uid}_{listingId}.
- `/partsSellerMemberships/{uid}` → **PartsSellerMembership** — Monthly recurring Parts Hub shop membership plan keyed by seller UID.
- `/partsWantedRequests/{requestId}` → **PartsWantedRequest** — Public buyer/technician Wanted / Looking-For-Part request posts.
- `/partsSellerReviews/{reviewId}` → **PartsSellerReview** — Public star ratings and reviews for Parts Hub shops keyed by {sellerUid}_{reviewerUid}.
- `/partsSafeDeals/{dealId}` → **PartsSafeDeal** — Private UnlockA2Z Safe Deal (escrow commission) orders accessible strictly to buyer, seller, and admin.
- `/partsSavedAlerts/{alertId}` → **PartsSavedAlert** — Private saved search/model alerts owned by a signed-in user.
- `/partsSponsorBanners/{bannerId}` → **PartsSponsorBanner** — Admin-managed paid wholesaler/importer sponsor banners displayed in Parts Hub.

### Entity: `StoreSettings`
Public storefront configuration including book pricing and merchant payment account details.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `bookTitle` | YES | string (len 3..160) |
| `bookSubtitle` | YES | string (len 3..320) |
| `priceBdt` | YES | number |
| `regularPriceBdt` | YES | number |
| `bkashNumber` | YES | string (len 0..30) |
| `bkashMode` | no | enum("send_money" | "payment" | "agent") |
| `nagadNumber` | YES | string (len 0..30) |
| `nagadMode` | no | enum("send_money" | "payment" | "agent") |
| `rocketNumber` | YES | string (len 0..30) |
| `rocketMode` | no | enum("send_money" | "payment" | "agent") |
| `bankDetails` | YES | string (len 0..400) |
| `whatsappNumber` | YES | string (len 0..30) |
| `paymentInstructions` | YES | string (len 0..800) |
| `isAvailable` | YES | boolean |
| `isFree` | no | boolean |
| `coverImageUrl` | no | string (len 0..150000) |
| `comboFreeBookEnabled` | no | boolean |
| `announcementEnabled` | no | boolean |
| `announcementText` | no | string (len 0..240) |
| `announcementTone` | no | enum("info" | "emerald" | "amber") |
| `apkDownloadUrl` | no | string (len 0..400) |
| `exeDownloadUrl` | no | string (len 0..400) |
| `referralBonusBdt` | no | number |
| `videoAdEnabled` | no | boolean |
| `videoAdFreeOnly` | no | boolean |
| `videoAdUrl` | no | string (len 0..400) |
| `videoAdTitle` | no | string (len 0..120) |
| `videoAdSkipSeconds` | no | number |
| `videoAdCtaUrl` | no | string (len 0..300) |
| `videoAdCtaLabel` | no | string (len 0..40) |
| `updatedAt` | YES | timestamp |

### Entity: `SiteContentCore`
Brand identity, hero badges, founder bio & portrait, legal notice, and footer CMS copy at siteContent/core.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `brandShortName` | YES | string (len 2..60) |
| `brandFullName` | YES | string (len 3..120) |
| `founderName` | YES | string (len 2..100) |
| `founderTitleBadge` | YES | string (len 2..80) |
| `founderCredentials` | YES | string (len 2..160) |
| `founderPortraitUrl` | YES | string (len 0..150000) |
| `labBannerUrl` | YES | string (len 0..150000) |
| `labBannerCaption` | YES | string (len 0..160) |
| `founderEyebrow` | YES | string (len 2..160) |
| `founderHeading` | YES | string (len 3..200) |
| `founderBio` | YES | string (len 10..1200) |
| `founderCallPrompt` | YES | string (len 2..120) |
| `highlight1` | YES | string (len 0..120) |
| `highlight2` | YES | string (len 0..120) |
| `highlight3` | YES | string (len 0..120) |
| `highlight4` | YES | string (len 0..120) |
| `heroEyebrowHardware` | YES | string (len 2..120) |
| `heroEyebrowSoftware` | YES | string (len 2..120) |
| `heroAuthorTagline` | YES | string (len 2..80) |
| `legalNoticeHeading` | YES | string (len 3..180) |
| `legalNoticeSummary` | YES | string (len 10..800) |
| `footerTitle` | YES | string (len 3..140) |
| `footerTagline` | YES | string (len 3..240) |
| `footerCopyrightLine` | YES | string (len 3..300) |
| `updatedAt` | YES | timestamp |

### Entity: `SiteContentShowcase`
Storefront shop showcase & live training hero CMS copy and images at siteContent/showcase.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `shopSectionEyebrow` | YES | string (len 2..120) |
| `shopSectionHeading` | YES | string (len 3..180) |
| `shopSectionSubtitle` | YES | string (len 3..360) |
| `shopSoftwareBadge` | YES | string (len 2..100) |
| `shopSoftwareTitle` | YES | string (len 3..140) |
| `shopSoftwareDesc` | YES | string (len 3..320) |
| `shopSoftwareImageUrl` | YES | string (len 0..150000) |
| `shopHardwareBadge` | YES | string (len 2..100) |
| `shopHardwareTitle` | YES | string (len 3..140) |
| `shopHardwareDesc` | YES | string (len 3..320) |
| `shopHardwareImageUrl` | YES | string (len 0..150000) |
| `trainingEyebrow` | YES | string (len 2..140) |
| `trainingHeading` | YES | string (len 3..200) |
| `trainingSubtitle` | YES | string (len 10..1200) |
| `trainingBannerUrl` | YES | string (len 0..150000) |
| `trainingImageCaption` | YES | string (len 0..160) |
| `trainingShopAddressNote` | YES | string (len 0..300) |
| `updatedAt` | YES | timestamp |

### Entity: `SiteContentInspiration`
Admin-controlled Islamic Hadith & motivational welcome modal configuration at siteContent/inspiration.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `enabled` | YES | boolean |
| `revision` | YES | number |
| `eyebrow` | YES | string (len 0..80) |
| `heading` | YES | string (len 1..140) |
| `subtitle` | YES | string (len 0..240) |
| `closingQuote` | YES | string (len 0..240) |
| `skipLabel` | YES | string (len 1..40) |
| `closeLabel` | YES | string (len 1..40) |
| `items` | YES | array<object> |
| `updatedAt` | YES | timestamp |

### Entity: `SiteContentReminders`
Admin-controlled Duolingo-style automated daily reminder schedule and templates at siteContent/reminders.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `enabled` | YES | boolean |
| `catchUpMinutes` | YES | number |
| `slots` | YES | array<object> |
| `updatedAt` | YES | timestamp |

### Entity: `Wallet`
Customer digital wallet holding admin-approved deposits for purchasing books, courses, and remote services.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `uid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `email` | YES | string (len 5..150) |
| `displayName` | YES | string (len 0..100) |
| `balanceBdt` | YES | number |
| `totalSpentBdt` | YES | number |
| `demoClaimed` | YES | boolean |
| `referralCount` | no | number |
| `referralBonusBdt` | no | number |
| `lastSpendRef` | no | string (len 0..128) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `Order`
Unified customer purchase, wallet top-up, and remote service submission.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `buyerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `buyerName` | YES | string (len 2..100) |
| `buyerEmail` | YES | string (len 5..150) |
| `buyerPhone` | YES | string (len 6..25) |
| `orderCategory` | no | enum("book" | "course" | "remote" | "wallet" | "product" | "bundle") |
| `itemId` | no | string (len 1..128) |
| `itemTitle` | no | string (len 2..160) |
| `quantity` | no | number |
| `deviceInfo` | no | string (len 0..600) |
| `paymentMethod` | YES | enum("bkash" | "nagad" | "rocket" | "bank" | "wallet") |
| `paymentMode` | no | enum("send_money" | "payment" | "agent") |
| `senderNumber` | YES | string (len 4..40) |
| `transactionId` | YES | string (len 4..64) |
| `amountBdt` | YES | number |
| `status` | YES | enum("pending" | "approved" | "in_progress" | "completed" | "rejected" | "service_failed") |
| `accessTokenCode` | YES | string (len 0..40) |
| `deliveredLicense` | no | string (len 0..600) |
| `softwareVersion` | no | string (len 0..60) |
| `deliveredDownloadUrl` | no | string (len 0..500) |
| `downloadNote` | no | string (len 0..240) |
| `courierName` | no | string (len 0..80) |
| `trackingNumber` | no | string (len 0..80) |
| `couponCode` | no | string (len 0..32) |
| `discountBdt` | no | number |
| `referredByUid` | no | string (len 0..128) |
| `referralCredited` | no | boolean |
| `adminNote` | YES | string (len 0..300) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `AccessToken`
Non-PII PDF & Course access license keyed by high-entropy token code.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `tokenCode` | YES | string (len 8..40, regex:^[A-Z0-9\-]+$) |
| `label` | YES | string (len 1..80) |
| `orderId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `buyerUid` | YES | string (len 0..128) |
| `accessScope` | no | enum("book" | "course" | "bundle") |
| `courseId` | no | string (len 0..128) |
| `allowedBookIds` | no | array<object> |
| `allowedCourseIds` | no | array<object> |
| `status` | YES | enum("active" | "revoked") |
| `viewCount` | YES | number |
| `maxViews` | YES | number |
| `mobileDeviceId` | no | string (len 0..128) |
| `mobileDeviceName` | no | string (len 0..120) |
| `desktopDeviceId` | no | string (len 0..128) |
| `desktopDeviceName` | no | string (len 0..120) |
| `createdByUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `Course`
Public online video course catalog metadata.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `title` | YES | string (len 3..160) |
| `subtitle` | YES | string (len 3..320) |
| `category` | YES | string (len 2..60) |
| `priceBdt` | YES | number |
| `regularPriceBdt` | YES | number |
| `durationLabel` | YES | string (len 1..60) |
| `previewVideoUrl` | YES | string (len 0..400) |
| `lessonSummaries` | YES | array<object> |
| `isPublished` | YES | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `CourseLesson`
Protected course video lesson under a course.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `courseId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `orderIndex` | YES | number |
| `title` | YES | string (len 2..160) |
| `duration` | YES | string (len 1..40) |
| `videoUrl` | YES | string (len 5..500) |
| `isFreePreview` | YES | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `Enrollment`
Grants verified user access to a course's protected lessons.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `buyerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `courseId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `tokenCode` | YES | string (len 8..40, regex:^[A-Z0-9\-]+$) |
| `createdAt` | YES | timestamp |

### Entity: `RemoteService`
Android & iPhone remote bypass/unlocking service item.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `platform` | YES | enum("android" | "iphone") |
| `title` | YES | string (len 3..140) |
| `description` | YES | string (len 3..360) |
| `supportedModels` | YES | string (len 2..180) |
| `priceLabel` | YES | string (len 1..120) |
| `estimatedTime` | YES | string (len 2..60) |
| `isAvailable` | YES | boolean |
| `imageUrl` | no | string (len 0..150000) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `StoreProduct`
E-commerce product catalog item for Software Licenses/Activations and Mobile Repair Hardware Tools.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `productCategory` | YES | enum("software_license" | "hardware_tool") |
| `title` | YES | string (len 3..140) |
| `subtitle` | YES | string (len 3..320) |
| `brand` | YES | string (len 1..60) |
| `deliveryType` | YES | enum("instant_license" | "remote_activation" | "courier") |
| `priceBdt` | YES | number |
| `regularPriceBdt` | YES | number |
| `stockStatus` | YES | enum("in_stock" | "pre_order" | "out_of_stock") |
| `softwareVersion` | no | string (len 0..60) |
| `imageUrl` | no | string (len 0..150000) |
| `isPublished` | YES | boolean |
| `autoDeliverEnabled` | no | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `ProductLicense`
Admin-only stock of digital license keys and login credentials assigned to shop orders upon payment verification.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `productId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `productTitle` | YES | string (len 2..160) |
| `licenseKey` | YES | string (len 3..600) |
| `note` | YES | string (len 0..200) |
| `status` | YES | enum("available" | "assigned" | "revoked") |
| `assignedOrderId` | YES | string (len 0..128) |
| `assignedBuyerUid` | YES | string (len 0..128) |
| `assignedBuyerEmail` | YES | string (len 0..150) |
| `createdByUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |
| `assignedAt` | no | timestamp |

### Entity: `ProductServerLink`
Admin-only own-server software build download link and version template keyed by productId.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `productId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `softwareVersion` | YES | string (len 0..60) |
| `serverDownloadUrl` | YES | string (len 0..500) |
| `downloadNote` | YES | string (len 0..240) |
| `updatedAt` | YES | timestamp |

### Entity: `AdminUser`
Authoritative admin user document.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `email` | YES | string (len 5..150) |
| `role` | YES | enum("admin") |
| `createdAt` | YES | timestamp |

### Entity: `RefundRequest`
Customer refund application submitted exclusively for orders marked service_failed by Admin.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `orderId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `buyerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `buyerName` | YES | string (len 2..100) |
| `buyerEmail` | YES | string (len 5..150) |
| `itemTitle` | YES | string (len 2..160) |
| `amountBdt` | YES | number |
| `refundTarget` | YES | enum("wallet" | "bkash" | "nagad" | "rocket" | "bank") |
| `accountDetails` | YES | string (len 4..160) |
| `reason` | YES | string (len 5..400) |
| `status` | YES | enum("pending" | "approved" | "rejected") |
| `adminNote` | YES | string (len 0..300) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `TrainingApplication`
Student admission application for the 1-month offline live practical mobile repair shop training batch (6 seats per batch, 2000 BDT seat booking fee).

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `applicantUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `applicantName` | YES | string (len 2..100) |
| `applicantEmail` | YES | string (len 5..150) |
| `applicantPhone` | YES | string (len 6..25) |
| `districtAddress` | YES | string (len 2..160) |
| `experienceLevel` | YES | enum("beginner" | "basic_software" | "working_technician") |
| `preferredShift` | YES | enum("morning" | "afternoon" | "full_day") |
| `motivationNote` | YES | string (len 0..350) |
| `bookingFeeBdt` | YES | number |
| `paymentMethod` | YES | enum("bkash" | "nagad" | "rocket" | "bank" | "wallet") |
| `senderNumber` | YES | string (len 4..40) |
| `transactionId` | YES | string (len 4..64) |
| `paymentStatus` | YES | enum("pending_verification" | "verified" | "refunded") |
| `status` | YES | enum("pending" | "approved" | "completed" | "rejected") |
| `seatConfirmationId` | YES | string (len 0..32) |
| `adminNote` | YES | string (len 0..300) |
| `totalFeeBdt` | no | number |
| `discountBdt` | no | number |
| `feeNote` | no | string (len 0..200) |
| `installments` | no | array<object> |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `SupportThread`
Real-time 1-on-1 support and admission chat thread between a verified user and Admin MD Al Amin Sarkar.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `userUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `userName` | YES | string (len 2..100) |
| `userEmail` | YES | string (len 5..150) |
| `userPhotoUrl` | no | string (len 0..500) |
| `topic` | YES | string (len 0..80) |
| `lastMessage` | YES | string (len 0..300) |
| `lastSenderRole` | YES | enum("student" | "admin") |
| `unreadByAdmin` | YES | boolean |
| `unreadByUser` | YES | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `SupportMessage`
Individual immutable message inside a real-time support chat thread.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `threadUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `senderUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `senderName` | YES | string (len 1..100) |
| `senderRole` | YES | enum("student" | "admin") |
| `text` | YES | string (len 1..1000) |
| `createdAt` | YES | timestamp |

### Entity: `DeviceChangeRequest`
Student request to detach an existing mobile or laptop/desktop binding from an AccessToken and bind a new device after Admin review.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `tokenCode` | YES | string (len 8..40, regex:^[A-Z0-9\-]+$) |
| `requesterUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `requesterEmail` | YES | string (len 5..150) |
| `requesterName` | YES | string (len 1..100) |
| `deviceType` | YES | enum("mobile" | "desktop") |
| `newDeviceId` | YES | string (len 4..128) |
| `newDeviceName` | YES | string (len 1..120) |
| `previousDeviceName` | YES | string (len 0..120) |
| `reason` | YES | string (len 5..400) |
| `status` | YES | enum("pending" | "approved" | "rejected") |
| `adminNote` | YES | string (len 0..300) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `Certificate`
Verified student graduation or course completion certificate keyed by public CERT-XXXX-XXXX ID.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `certificateId` | YES | string (len 8..40, regex:^CERT-[A-Z0-9\-]+$) |
| `studentUid` | YES | string (len 0..128) |
| `studentName` | YES | string (len 2..100) |
| `programTitle` | YES | string (len 3..160) |
| `programType` | YES | enum("live_training" | "video_course" | "hardware_diploma") |
| `batchOrRef` | YES | string (len 0..80) |
| `gradeOrRemarks` | YES | string (len 0..120) |
| `issuedDateLabel` | YES | string (len 4..40) |
| `issuedByName` | YES | string (len 2..100) |
| `status` | YES | enum("valid" | "revoked") |
| `createdByUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `Coupon`
Discount promo code applied at checkout.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `code` | YES | string (len 3..32, regex:^[A-Z0-9_\-]+$) |
| `discountType` | YES | enum("fixed" | "percent") |
| `discountValue` | YES | number |
| `minOrderBdt` | YES | number |
| `maxUses` | YES | number |
| `usedCount` | YES | number |
| `appliesTo` | YES | enum("all" | "book" | "course" | "remote" | "product" | "bundle") |
| `description` | YES | string (len 0..160) |
| `isActive` | YES | boolean |
| `lastOrderId` | no | string (len 0..128) |
| `createdByUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `TechResource`
Drivers, Flash Tools, Firmware, and ISP Pinout reference links.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `title` | YES | string (len 3..140) |
| `category` | YES | enum("driver" | "flash_tool" | "pinout" | "firmware") |
| `brandOrCpu` | YES | string (len 1..80) |
| `versionLabel` | YES | string (len 0..40) |
| `description` | YES | string (len 3..360) |
| `downloadUrl` | YES | string (len 5..500) |
| `accessLevel` | YES | enum("free" | "verified_user") |
| `isPublished` | YES | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `CourseQuiz`
MCQ final quiz definition attached to a video course.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `courseId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `isEnabled` | YES | boolean |
| `passPercent` | YES | number |
| `questions` | YES | array<object> |
| `updatedAt` | YES | timestamp |

### Entity: `CourseProgress`
Per-student lesson completion tracking and MCQ quiz score keyed by uid_courseId.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `buyerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `courseId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `completedLessonIds` | YES | array<object> |
| `quizPassed` | YES | boolean |
| `quizScorePercent` | YES | number |
| `quizAttempts` | YES | number |
| `certificateId` | YES | string (len 0..40) |
| `updatedAt` | YES | timestamp |

### Entity: `Review`
Verified student rating and review for books, video courses, shop products, or bundles.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `targetType` | YES | enum("book" | "course" | "product" | "bundle") |
| `targetId` | YES | string (len 1..128) |
| `targetTitle` | YES | string (len 2..160) |
| `reviewerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `reviewerName` | YES | string (len 2..100) |
| `rating` | YES | number |
| `comment` | YES | string (len 0..500) |
| `adminReply` | YES | string (len 0..300) |
| `isPublished` | YES | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `ComboBundle`
Discounted bundle combining PDF books, video courses, and bonus resources.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `title` | YES | string (len 3..160) |
| `subtitle` | YES | string (len 3..320) |
| `badgeLabel` | YES | string (len 0..40) |
| `includedBookTarget` | YES | enum("" | "main-hardware-book" | "software-repair-book" | "iphone-repair-book" | "both-books") |
| `includedBookIds` | no | array<object> |
| `includedCourseIds` | YES | array<object> |
| `includedBonusNote` | YES | string (len 0..240) |
| `priceBdt` | YES | number |
| `regularPriceBdt` | YES | number |
| `isPublished` | YES | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `NoticeItem`
Academy notice board entry with optional live offer countdown and action CTA.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `title` | YES | string (len 3..120) |
| `message` | YES | string (len 3..400) |
| `tone` | YES | enum("info" | "emerald" | "amber") |
| `ctaLabel` | YES | string (len 0..40) |
| `ctaView` | YES | enum("" | "storefront" | "shop" | "training" | "courses" | "remote" | "tools" | "certificates" | "account") |
| `offerEndsAtMs` | YES | number |
| `isPinned` | YES | boolean |
| `isPublished` | YES | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `UserProfile`
Private customer biodata and permanent friendly support ID (AAH-XXXXXX), readable/writable only by the owner or Admin.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `uid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `customerId` | YES | string (len 10..10, regex:^AAH-[0-9]{6}$) |
| `email` | YES | string (len 0..150) |
| `displayName` | YES | string (len 1..100) |
| `phone` | YES | string (len 0..25) |
| `whatsapp` | YES | string (len 0..25) |
| `shopName` | YES | string (len 0..120) |
| `district` | YES | string (len 0..60) |
| `address` | YES | string (len 0..240) |
| `experienceLevel` | YES | enum("" | "beginner" | "intermediate" | "professional") |
| `bio` | YES | string (len 0..300) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `ActiveVisitor`
Live visitor and signed-in active user presence heartbeat (admin-listable only).

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `sessionId` | YES | string (len 8..64, regex:^[a-zA-Z0-9_\-]+$) |
| `uid` | YES | string (len 0..128) |
| `displayName` | YES | string (len 1..80) |
| `userEmail` | YES | string (len 0..150) |
| `userType` | YES | enum("guest" | "member" | "admin") |
| `currentView` | YES | string (len 1..40) |
| `pageLabel` | YES | string (len 1..100) |
| `deviceType` | YES | enum("mobile" | "desktop") |
| `deviceName` | YES | string (len 1..120) |
| `startedAt` | YES | timestamp |
| `lastSeenAt` | YES | timestamp |

### Entity: `RemoteDeskSession`
PIN-hashed WebRTC P2P signaling session keyed by 9-digit deskId + SHA-256 PIN hash (zero PII).

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `deskId` | YES | string (len 9..9, regex:^[0-9]{9}$) |
| `status` | YES | enum("standby" | "ringing" | "waiting" | "connecting" | "connected" | "ended") |
| `shareMode` | YES | enum("screen" | "camera") |
| `hostDeviceType` | YES | enum("desktop" | "mobile") |
| `viewerDeviceType` | YES | enum("" | "desktop" | "mobile") |
| `hostToken` | YES | string (len 16..64, regex:^[a-zA-Z0-9_\-]+$) |
| `viewerToken` | YES | string (len 0..64) |
| `offerSdp` | YES | string (len 0..16000) |
| `answerSdp` | YES | string (len 0..16000) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsHubConfig`
Admin-configurable B2B Parts Hub pricing, quotas, and moderation rules.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `enabled` | YES | boolean |
| `freePostsPerMonth` | YES | integer |
| `extraPostFeeBdt` | YES | number |
| `boost7DaysFeeBdt` | YES | number |
| `boost15DaysFeeBdt` | YES | number |
| `verifiedBadgeFeeBdt` | YES | number |
| `requireAdminApproval` | YES | boolean |
| `promoBannerText` | YES | string (len 0..200) |
| `urgentFeeBdt` | no | number |
| `bumpFeeBdt` | no | number |
| `renewFeeBdt` | no | number |
| `listingExpiryDays` | no | integer |
| `escrowEnabled` | no | boolean |
| `escrowCommissionPercent` | no | number |
| `starterPlanFeeBdt` | no | number |
| `proPlanFeeBdt` | no | number |
| `wholesalePlanFeeBdt` | no | number |
| `updatedAt` | YES | timestamp |

### Entity: `PartsListing`
Public B2B mobile repair spare parts, IC, motherboard, and tools listing.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `sellerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `sellerName` | YES | string (len 2..80) |
| `shopName` | YES | string (len 0..100) |
| `sellerVerified` | YES | boolean |
| `title` | YES | string (len 4..140) |
| `category` | YES | enum("display" | "ic_pmic_cpu" | "motherboard" | "dead_board" | "charging_flex" | "camera_speaker" | "battery" | "tools_machine" | "accessory") |
| `brand` | YES | string (len 1..60) |
| `model` | YES | string (len 1..80) |
| `condition` | YES | enum("brand_new" | "pulled_original" | "refurbished" | "dead_scrap") |
| `priceBdt` | YES | number |
| `negotiable` | YES | boolean |
| `quantity` | YES | integer |
| `warrantyNote` | YES | string (len 0..120) |
| `deliveryOption` | YES | enum("pickup_only" | "courier_cod" | "both") |
| `division` | YES | string (len 2..40) |
| `district` | YES | string (len 2..40) |
| `upazila` | no | string (len 0..60) |
| `unionName` | no | string (len 0..60) |
| `area` | YES | string (len 0..80) |
| `description` | YES | string (len 10..1500) |
| `imageUrl` | YES | string (len 0..150000) |
| `extraImageUrl` | YES | string (len 0..150000) |
| `galleryUrls` | no | array<string> |
| `contactPhone` | YES | string (len 0..25) |
| `contactWhatsapp` | YES | string (len 0..25) |
| `hidePhone` | YES | boolean |
| `callHours` | YES | string (len 0..60) |
| `isFeatured` | YES | boolean |
| `boostExpiresAt` | no | timestamp |
| `boostDays` | YES | integer |
| `isUrgent` | no | boolean |
| `urgentExpiresAt` | no | timestamp |
| `bumpedAt` | no | timestamp |
| `expiresAt` | no | timestamp |
| `safeDealEnabled` | no | boolean |
| `viewsCount` | no | integer |
| `status` | YES | enum("active" | "pending_review" | "sold" | "hidden" | "rejected") |
| `isPaidPost` | YES | boolean |
| `feePaidBdt` | YES | number |
| `inquiriesCount` | YES | integer |
| `monthKey` | YES | string (len 7..7, regex:^[0-9]{4}-[0-9]{2}$) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsSellerVerification`
Shop verification request and badge status keyed by seller UID.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `uid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `ownerName` | YES | string (len 2..80) |
| `shopName` | YES | string (len 2..100) |
| `division` | YES | string (len 2..40) |
| `district` | YES | string (len 2..40) |
| `upazila` | no | string (len 0..60) |
| `unionName` | no | string (len 0..60) |
| `marketArea` | YES | string (len 2..120) |
| `phone` | YES | string (len 6..25) |
| `backupPhone` | no | string (len 0..25) |
| `nidNumber` | no | string (len 0..40) |
| `tradeLicenseNumber` | no | string (len 0..60) |
| `hasNidFront` | no | boolean |
| `hasNidBack` | no | boolean |
| `hasTradeLicense` | no | boolean |
| `hasShopPhoto` | no | boolean |
| `hasOwnerSelfie` | no | boolean |
| `docCount` | no | integer |
| `note` | YES | string (len 0..300) |
| `status` | YES | enum("pending" | "verified" | "rejected") |
| `adminNote` | YES | string (len 0..240) |
| `feePaidBdt` | YES | number |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsVerificationDocument`
Private KYC verification attachment (NID front/back, trade license, shop photo, owner selfie) accessible strictly to owner and admin.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `uid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `docType` | YES | enum("nid_front" | "nid_back" | "trade_license" | "shop_photo" | "owner_selfie") |
| `fileName` | YES | string (len 1..120) |
| `mimeType` | YES | enum("image/jpeg" | "image/png" | "image/webp" | "application/pdf") |
| `dataUrl` | YES | string (len 30..720000) |
| `sizeBytes` | YES | integer |
| `uploadedAt` | YES | timestamp |

### Entity: `PartsSellerProfile`
Private saved permanent shop defaults (address, phone, WhatsApp, call hours, delivery preference) auto-filled when creating new Parts Hub ads.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `uid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `sellerName` | YES | string (len 0..80) |
| `shopName` | YES | string (len 0..100) |
| `division` | YES | string (len 2..40) |
| `district` | YES | string (len 2..40) |
| `upazila` | YES | string (len 0..60) |
| `unionName` | YES | string (len 0..60) |
| `area` | YES | string (len 0..80) |
| `contactPhone` | YES | string (len 0..25) |
| `contactWhatsapp` | YES | string (len 0..25) |
| `hidePhone` | YES | boolean |
| `callHours` | YES | string (len 0..60) |
| `deliveryOption` | YES | enum("pickup_only" | "courier_cod" | "both") |
| `updatedAt` | YES | timestamp |

### Entity: `PartsSellerMembership`
Monthly recurring Parts Hub shop membership plan (starter, pro, wholesale) with post quota and free boosts.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `uid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `planId` | YES | enum("starter" | "pro" | "wholesale") |
| `planLabel` | YES | string (len 2..60) |
| `monthlyPostLimit` | YES | integer |
| `freeBoostsRemaining` | YES | integer |
| `feePaidBdt` | YES | number |
| `status` | YES | enum("active" | "expired") |
| `startedAt` | YES | timestamp |
| `expiresAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsWantedRequest`
Buyer/technician Wanted / Looking-For-Part request post visible to all shops.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `buyerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `buyerName` | YES | string (len 2..80) |
| `title` | YES | string (len 4..140) |
| `category` | YES | enum("display" | "ic_pmic_cpu" | "motherboard" | "dead_board" | "charging_flex" | "camera_speaker" | "battery" | "tools_machine" | "accessory") |
| `brand` | YES | string (len 1..60) |
| `model` | YES | string (len 1..80) |
| `budgetMaxBdt` | YES | number |
| `division` | YES | string (len 2..40) |
| `district` | YES | string (len 2..40) |
| `upazila` | YES | string (len 0..60) |
| `unionName` | YES | string (len 0..60) |
| `details` | YES | string (len 5..600) |
| `status` | YES | enum("open" | "fulfilled" | "closed") |
| `responsesCount` | YES | integer |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsSellerReview`
Public star rating and review for a Parts Hub shop keyed by {sellerUid}_{reviewerUid}.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `sellerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `reviewerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `reviewerName` | YES | string (len 2..80) |
| `listingId` | YES | string (len 0..128) |
| `rating` | YES | integer |
| `comment` | YES | string (len 3..400) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsSafeDeal`
Escrow Safe Deal order protected by UnlockA2Z with platform commission.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `listingId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `listingTitle` | YES | string (len 2..140) |
| `buyerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `buyerName` | YES | string (len 1..80) |
| `sellerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `sellerName` | YES | string (len 1..80) |
| `itemAmountBdt` | YES | number |
| `commissionPercent` | YES | number |
| `commissionBdt` | YES | number |
| `sellerPayoutBdt` | YES | number |
| `courierName` | YES | string (len 0..80) |
| `trackingNumber` | YES | string (len 0..80) |
| `status` | YES | enum("funded" | "shipped" | "buyer_confirmed" | "delivered_released" | "disputed" | "refunded") |
| `buyerNote` | YES | string (len 0..300) |
| `adminNote` | YES | string (len 0..300) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsSavedAlert`
Private saved search/model alert owned by a user to match new listings.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `uid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `keyword` | YES | string (len 2..80) |
| `category` | YES | string (len 0..32) |
| `district` | YES | string (len 0..40) |
| `maxPriceBdt` | YES | number |
| `active` | YES | boolean |
| `createdAt` | YES | timestamp |

### Entity: `PartsSponsorBanner`
Paid sponsor advertisement banner managed by Admin for wholesalers and importers.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `title` | YES | string (len 2..100) |
| `subtitle` | YES | string (len 0..180) |
| `imageUrl` | YES | string (len 0..150000) |
| `targetUrl` | YES | string (len 0..400) |
| `placement` | YES | enum("top" | "mid_feed" | "wanted") |
| `district` | YES | string (len 0..40) |
| `isActive` | YES | boolean |
| `clicksCount` | YES | integer |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsReport`
User-submitted report against a suspicious or misleading Parts Hub listing.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `listingId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `listingTitle` | YES | string (len 2..140) |
| `reporterUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `reason` | YES | enum("scam_fraud" | "wrong_info" | "duplicate" | "prohibited_item" | "other") |
| `details` | YES | string (len 5..400) |
| `status` | YES | enum("open" | "resolved" | "dismissed") |
| `adminNote` | YES | string (len 0..240) |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsThread`
In-app buyer-to-seller inquiry chat thread keyed deterministically by {listingId}_{buyerUid}.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `listingId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `listingTitle` | YES | string (len 2..140) |
| `listingPriceBdt` | YES | number |
| `listingDistrict` | YES | string (len 0..40) |
| `buyerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `buyerName` | YES | string (len 1..80) |
| `sellerUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `sellerName` | YES | string (len 1..80) |
| `lastMessage` | YES | string (len 0..300) |
| `lastSenderUid` | YES | string (len 0..128) |
| `unreadByBuyer` | YES | boolean |
| `unreadBySeller` | YES | boolean |
| `createdAt` | YES | timestamp |
| `updatedAt` | YES | timestamp |

### Entity: `PartsMessage`
Immutable chat message under a Parts Hub inquiry thread.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `threadId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `senderUid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `senderName` | YES | string (len 1..80) |
| `text` | YES | string (len 1..800) |
| `createdAt` | YES | timestamp |

### Entity: `PartsFavorite`
Saved listing bookmark keyed deterministically by {uid}_{listingId}.

| Field | Required | Type / Constraints |
| --- | --- | --- |
| `uid` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `listingId` | YES | string (len 1..128, regex:^[a-zA-Z0-9_\-]+$) |
| `createdAt` | YES | timestamp |

---

## 7. Quick Checklist Before Building Release APK in Android Studio

1. Add Android app `com.alaminhardwareacademy.app` in Firebase Console (`gen-lang-client-0635333539`).
2. Add both **debug** and **release** SHA-1 & SHA-256 fingerprints in Firebase Console → Project Settings.
3. Download `google-services.json` → place in `android-app/app/google-services.json` (or your new Compose project `app/`).
4. Enable Google Sign-In in Firebase Console → Authentication.
5. Always initialize `FirebaseFirestore.getInstance("ai-studio-6e70a19a-b12e-4815-b8c0-4244bebf316c")`.
6. Test one read on `storeSettings`, one read on `partsListings` (where `status == "active"`), and one signed-in write on `partsSellerProfiles/{uid}` first to confirm zero `PERMISSION_DENIED` errors.
