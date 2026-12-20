# SayurMampir Security Specification

## 1. Authentication & Tenant Isolation
- Every Firestore document lives under `/users/{userId}` where `userId == request.auth.uid`.
- Verified Google email (`request.auth.token.email_verified == true`) is required for all reads and writes.
- Subcollection `list` queries require `where('ownerId', '==', request.auth.uid)` and `limit(100)`.

## 2. Collections & Rules
- `/users/{userId}`: Workspace profile (`ownerId`, `displayName`, `customerAddress`, `createdAt`, `updatedAt`).
- `/users/{userId}/orders/{orderId}`: Sayur orders & Panggil Mampir requests. Immutable `ownerId`, `invoiceCode`, `createdAt`; terminal lock when `status` is `selesai` or `dibatalkan`.
- `/users/{userId}/ledger/{entryId}`: Append-only Owner revenue ledger (`update` and `delete` denied).
- `/users/{userId}/config/{configId}`: Platform fee & promo banner settings (`delete` denied).
