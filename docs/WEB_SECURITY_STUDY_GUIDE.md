# HIGH-LEVEL WEB SECURITY STUDY GUIDE
### For Website Design, Vibe Coding & Production Deployment

---

## 1. What Is Web Security?
Web security is the practice of protecting a website, web application, APIs, users, data, infrastructure, and business operations from unauthorized access, manipulation, data theft, fraud, abuse, and service disruption.

### Multi-Layered Mental Model (Defense in Depth)
```
Internet
   ↓
DNS / CDN / WAF
   ↓
HTTPS / TLS
   ↓
Frontend / Browser
   ↓
API / Backend
   ↓
Authentication + Authorization
   ↓
Database / Storage
   ↓
Logging + Monitoring + Backups
```
> **Core Principle:** Security must be designed as multiple layers. A single security feature cannot protect a modern production application by itself.

---

## 2. Network and Edge Security
Protects the application before traffic reaches the origin application servers:
* **HTTPS/TLS:** Encrypts communication between clients and servers in transit.
* **HSTS (HTTP Strict Transport Security):** Enforces HTTPS browser connections and mitigates SSL-stripping.
* **DNS Security:** Protects domain resolution; DNSSEC provides cryptographically verified origin authenticity.
* **CDN (Content Delivery Network):** Distributes static assets, masks origin IP, and improves availability.
* **WAF (Web Application Firewall):** Inspects and blocks common exploit signatures (SQLi, XSS, malicious user agents).
* **DDoS Protection:** Absorbs high-volume L3/L4 and L7 application layer traffic floods.
* **Bot Protection:** Differentiates between search engine crawlers and automated scraping/credential-stuffing bots.
* **Firewall / Network Rules:** Enforces strict port whitelisting (e.g., ports 80/443 open; DB ports closed).
* **Network Segmentation:** Isolates public-facing presentation tiers from databases and internal queues.
> **Key Principle:** The database should **never** be directly exposed to the public Internet.

---

## 3. Authentication and Identity Security
Answers: **"Who are you?"**

```
User ──► Login / OAuth / Passkey ──► Identity Verification ──► Session or Token ──► Authenticated User
```

### Critical Controls
* **Password Hashing:** Use memory-hard/computationally expensive algorithms (`bcrypt`, `argon2id`, `scrypt`).
* **Secure Login & Logout:** Complete credential invalidation and server-side state teardown.
* **Email Verification:** Ensure ownership of user identity before granting sensitive privileges.
* **Password Reset:** Use short-lived, single-use, cryptographically random recovery tokens.
* **Multi-Factor Authentication (MFA):** Mandatory for elevated administrative/staff accounts (TOTP / WebAuthn).
* **Passkeys / WebAuthn:** Phishing-resistant asymmetric public-key cryptography.
* **OAuth 2.0 / OIDC:** Secure identity federation (e.g., Google, GitHub) using state validation and PKCE.
* **Brute-Force & Credential Stuffing Defenses:** Progressive IP/account rate limiting and lockout windows.
* **Session Lifecycle:** Automatic session expiration, idle timeouts, and token rotation.
* **Device / Session Management:** Ability for users to view and revoke active sessions.
> **Cardinal Rules:** Never store plaintext passwords. Never expose private authentication secrets or private keys in client-side code.

---

## 4. Authorization and Access Control
Answers: **"What is this authenticated user allowed to do?"**

```
Customer ──► Own profile, own orders
Staff    ──► Assigned operational functions
Admin    ──► Administrative functions
```

### Core Concepts
* **RBAC (Role-Based Access Control):** Permissions mapped to defined business roles.
* **ABAC (Attribute-Based Access Control):** Dynamic decisions evaluated on ownership, tenant, time, or state.
* **Object-Level Authorization:** Verifying access on every record lookup (`userId == record.ownerId`).
* **Principle of Least Privilege:** Grant only the minimum necessary permissions required for a role.
* **Tenant Isolation:** Multi-tenant architectures must enforce hard partition boundaries.
> **Cardinal Rule:** Frontend UI controls are NOT security boundaries. Hiding an "Admin" button does not protect an `/api/admin` endpoint. Server-side validation is mandatory on every call.

---

## 5. Input Validation and Output Handling
Treat all external inputs as untrusted (URLs, headers, query params, JSON bodies, cookies, webhooks, file payloads).

* **Validation Rules:** Enforce strict type, length, numerical range, regex format, and enum allow-lists.
* **Server-Side Enforcement:** Never rely solely on client-side HTML5/JS validation.
* **Request Limits:** Enforce maximum payload size limits (e.g., 1MB JSON limits) to avoid memory exhaustion.
* **Context-Aware Output Encoding:** Escape data before inserting into HTML bodies, attributes, script tags, or URLs.
* **Allow-Lists over Block-Lists:** Restrict input to strictly known-good characters rather than attempting to filter known-bad characters.

```
User Input ──► Strict Validation ──► Business Logic ──► Parameterized DB/API Op ──► Context-Safe Output
```

---

## 6. Injection Security
Injection occurs when untrusted input is parsed as commands, queries, markup, or code by an interpreter.

* **SQL Injection:** Avoid string concatenation in queries; use parameterized prepared statements or safe ORM patterns (e.g., Prisma, Drizzle).
* **NoSQL Injection:** Sanitize query operator objects (`$gt`, `$ne`, `$where`) in MongoDB/document DB queries.
* **Command Injection:** Avoid running system shells (`exec`, `spawn`) with concatenated user inputs.
* **Template Injection:** Never evaluate user input directly inside templating engines (Jinja, EJS, Pug).

---

## 7. XSS (Cross-Site Scripting)
Occurs when attacker-controlled scripts execute in victim browsers.

### Types of XSS
1. **Stored (Persistent):** Malicious payloads saved in databases and served to other users.
2. **Reflected:** Payloads bounced immediately off query parameters or search boxes.
3. **DOM-based:** Unsafe client-side manipulation of `innerHTML`, `outerHTML`, or `eval()`.

### Defenses
* Context-appropriate output encoding.
* Modern reactive frameworks that auto-escape strings (React, Vue, Svelte).
* Strict sanitation libraries (e.g., DOMPurify) if user HTML is explicitly required.
* Hardened Content Security Policy (`CSP`).
* Safe DOM APIs (`textContent`, `setAttribute`).

---

## 8. Cookies and Session Security
Cookies maintain persistent authentication state; session cookies are high-value bearer credentials.

* **`Secure` Flag:** Transmits cookies strictly over encrypted HTTPS connections.
* **`HttpOnly` Flag:** Blocks JavaScript (`document.cookie`) from reading the token, preventing XSS-based theft.
* **`SameSite` Attribute:**
  * `Strict`: Never sent with cross-site requests.
  * `Lax`: Sent on top-level GET navigations (recommended balance for web apps).
  * `None`: Requires `Secure`; used only for cross-domain embedded contexts.
* **Session Invalidation & Rotation:** Rotate tokens upon privilege changes or login/logout (`tokenVersion`).
* **Ephemeral Lifetimes:** Short-lived access tokens combined with revocable refresh tokens.
> **Cardinal Rule:** Never write session tokens, API keys, or recovery tokens to server console logs.

---

## 9. CSRF (Cross-Site Request Forgery)
Tricks an authenticated browser into dispatching unauthorized commands to an application.

### Mitigations
* `SameSite=Lax` or `SameSite=Strict` cookies.
* Anti-CSRF Synchronizer Tokens (Double-Submit or Encrypted CSRF tokens for state-changing POST/PUT/DELETE requests).
* Verifying HTTP `Origin` and `Referer` request headers.
* Modern Token-based Auth (e.g., Authorization headers with Bearer tokens are naturally CSRF-immune unless cookies are used).

---

## 10. API Security
Treat every endpoint as an isolated, public-facing trust boundary.

```
Request ──► TLS Termination ──► Rate Limiting ──► Authentication ──► Authorization ──► Input Validation ──► Business Logic ──► Safe Data Output
```

* **Rate Limiting:** Enforce limits per IP / user token to counter credential stuffing and scraping.
* **Explicit CORS Configuration:** Restrict allowed origins, methods, and headers (never default to `*` for authenticated APIs).
* **Webhook Signature Verification:** Use constant-time HMAC-SHA256 signature verification (e.g., Stripe, Razorpay webhooks).
* **Idempotency Keys:** Prevent duplicate payments or balance deductions on retried network requests.
* **Data Minimization:** Serialize and return only fields the caller is authorized to view (avoid dumping raw DB models).
* **Safe Error Handling:** Provide generic client messages; log detailed stack traces privately.

---

## 11. BOLA / IDOR (Broken Object-Level Authorization)
The #1 API vulnerability: replacing an identifier in a URL or payload to access resources belonging to another user.

```
GET /api/orders/1002

Backend verification:
"Is order 1002 owned by the authenticated caller (or does the caller possess ADMIN role)?"
├── YES ──► Return resource
└── NO  ──► 403 Forbidden / 404 Not Found
```
> **Key Principle:** Using UUIDs or obscuring IDs does not fix IDOR. Explicit database query ownership filters are mandatory (`WHERE id = :id AND user_id = :userId`).

---

## 12. File Upload and Storage Security
* **Allowed Extensions & MIME Validation:** Check both file extension and magic byte headers.
* **File Size Caps:** Prevent disk and RAM exhaustion.
* **Randomized Storage Filenames:** Never preserve user-supplied filenames directly on disk.
* **Non-Executable Storage:** Store uploaded assets on isolated cloud buckets (S3, Cloud Storage) or behind CDN paths that cannot execute code.
* **Signed URLs:** Deliver private documents (invoices, KYC) through short-lived cryptographic signed links.
* **Malware Scanning:** Run uploads through scanning pipelines if handling public attachments.

---

## 13. Browser Security Headers
Add these HTTP response headers to your reverse proxy, edge CDN, or middleware:

| Header | Recommended Setting | Purpose |
| :--- | :--- | :--- |
| **Content-Security-Policy (CSP)** | `default-src 'self'; script-src 'self'; object-src 'none'` | Restricts sources of scripts, styles, media |
| **Strict-Transport-Security (HSTS)** | `max-age=63072000; includeSubDomains; preload` | Enforces HTTPS exclusively |
| **X-Content-Type-Options** | `nosniff` | Disables MIME sniffing |
| **X-Frame-Options / frame-ancestors** | `DENY` or `SAMEORIGIN` | Blocks clickjacking iframe attacks |
| **Referrer-Policy** | `strict-origin-when-cross-origin` | Protects sensitive URL params from leaking |
| **Permissions-Policy** | `camera=(), microphone=(), geolocation=()` | Disables unneeded hardware APIs |

---

## 14. Secrets Management
* **Never commit `.env` files** or secrets to version control.
* **Distinguish Client vs. Server Variables:** Next.js `NEXT_PUBLIC_*` or Vite `VITE_*` variables are embedded into browser JavaScript and are public.
* **Use Secure Secret Managers:** Cloud Secret Manager, AWS Secrets Manager, Vault, or secure CI/CD environment secrets.
* **Routine Key Rotation:** Schedule periodic rotation of API keys, JWT signing keys, and DB passwords.

---

## 15. Database Security
* **Least Privilege:** Web app DB user should only have `SELECT, INSERT, UPDATE, DELETE` (no `DROP TABLE` or `GRANT`).
* **Connection Encryption:** Enforce SSL/TLS connections to the database.
* **Private Subnets:** Place database instances in isolated private VPC subnets with no public IPv4 address.
* **Row-Level Security (RLS):** When supported (e.g., PostgreSQL/Supabase), enforce record-level tenant checks at the database engine level.
* **Point-in-Time Recovery & Backups:** Test regular database restore runs.

---

## 16. Payment Security for Ecommerce
* **Zero Client Trust:** Never trust price, discount, or payment-success states sent from frontend JS.
* **Server Verification:** Verify transaction state directly with the payment processor's API before fulfilling orders.
* **Signature Verification:** Verify webhook payloads with constant-time HMAC comparison (`crypto.timingSafeEqual`).
* **Avoid Raw Card Data:** Rely on hosted fields, Stripe Elements, or hosted checkout to maintain PCI-DSS SAQ A compliance.
* **Replay Protection:** Store processed webhook event IDs to prevent duplicate fulfillment.

---

## 17. Abuse, Bot, and Fraud Protection
* **Rate Limiting:** Protect registration, password reset, login, and search endpoints.
* **Credential Stuffing Prevention:** Detect anomalous velocity across multiple accounts from single IP blocks.
* **Inventory Hoarding & Cart Abuse:** Time-limit reservations during flash sales.
* **Coupon & Promotion Abuse:** Restrict coupons to per-user limits and check conditions inside atomic transactions.
* **Adaptive Challenges:** Implement invisible CAPTCHAs (Turnstile, reCAPTCHA v3) on high-risk forms.

---

## 18. Dependency and Supply-Chain Security
* **Strict Lockfiles:** Commit `package-lock.json`, `pnpm-lock.yaml`, or `yarn.lock`.
* **Automated Scans:** Run `npm audit`, Dependabot, or Snyk in CI pipelines.
* **Minimal Dependencies:** Audit new packages before installing; avoid unmaintained single-utility libraries.
* **Secret Scanning:** Use tools like GitGuardian or GitHub Secret Scanning to prevent credential commits.

---

## 19. Server, Container, and Cloud Security
* **Rootless Containers:** Run Docker processes under a non-root `USER`.
* **Minimal Base Images:** Use Alpine or Distroless containers to reduce attack surface.
* **IAM Least Privilege:** Assign minimal role policies to server instances and serverless functions.
* **Storage Bucket Permissions:** Ensure default bucket settings block public reads unless explicitly intended for assets.
* **MFA Everywhere:** Enforce hardware/app MFA for all cloud provider accounts.

---

## 20. Logging and Monitoring
* **What to Log:** Failed auth attempts, authorization denials, admin actions, payment lifecycle events, rate-limit hits.
* **What NOT to Log:** Passwords, full credit card numbers, JWT bearer tokens, session IDs, PII.
* **Centralization & Alerting:** Ship logs to centralized log systems (Datadog, CloudWatch, Papertrail) with automated alerts on spike anomalies.

---

## 21. Incident Response
```
Detect ──► Contain ──► Investigate ──► Eradicate/Patch ──► Recover ──► Rotate Credentials ──► Post-Mortem
```
* **Immediate Revocation:** If a key leaks to Git, rotate it immediately; deleting the commit does NOT secure the key.
* **Pre-Drafted Playbooks:** Have designated procedures for compromised database access, DDoS mitigation, and breach notification.

---

## 22. Backup and Disaster Recovery
* **Automated Daily Backups** with isolated off-site replicas.
* **Tested Restorations:** A backup that has never been restored is merely a hypothesis.
* **RTO (Recovery Time Objective)** & **RPO (Recovery Point Objective):** Quantify acceptable downtime and data loss limits.

---

## 23. Security Testing
```
Source Code
   ↓
SAST (Static Analysis - e.g., Semgrep, SonarQube)
   ↓
SCA (Dependency Scanning - e.g., npm audit, Snyk)
   ↓
Secret Scanning (e.g., Gitleaks, GitGuardian)
   ↓
DAST (Dynamic Analysis - e.g., OWASP ZAP)
   ↓
Automated Integration / API Security Tests
   ↓
Manual Code Review & Business Logic Verification
   ↓
Production Continuous Monitoring
```

---

## 24. Secure Development Lifecycle (SDLC)
Integrate security into every phase rather than treating it as a pre-launch patch:
1. Requirements & User Stories (Define security boundaries)
2. Threat Modeling (Anticipate abuse scenarios)
3. Architecture & Tech Choice (Secure defaults)
4. Implementation (Parameterized code, input sanitization)
5. Review & CI Verification (Linters, SAST, SCA)
6. Deployment (Hardened headers, least-privilege cloud roles)
7. Operational Monitoring & Feedback

---

## 25. Threat Modeling Basics
Before implementing any major feature, ask:
* What assets of value are involved (money, user data, server compute)?
* Who are the actors (unauthenticated visitor, registered customer, compromised employee)?
* Where are the trust boundaries crossed?
* How could an attacker manipulate this workflow?
* What happens if external dependencies fail or return malicious responses?

---

## 26. Production Security Checklist
* [x] HTTPS enforced everywhere with HSTS enabled.
* [x] Secure password hashing (`bcrypt` / `argon2id`).
* [x] Server-side authorization enforced on every endpoint (Zero client trust).
* [x] Admin endpoints isolated and protected with RBAC + MFA.
* [x] Input validated using strict schemas (e.g., Zod).
* [x] Output sanitized/encoded; XSS protections verified.
* [x] Parameterized database queries to eliminate SQL/NoSQL injection.
* [x] Secure cookies: `HttpOnly`, `Secure`, `SameSite=Lax/Strict`.
* [x] API rate limiting & request size caps configured.
* [x] CORS restricted to authorized domains.
* [x] File uploads validated by MIME/content and stored in non-executable storage.
* [x] Secrets stored exclusively in server environment variables (never in client bundle).
* [x] Database in private subnet with least-privilege credentials.
* [x] Automated backups active and restore tested.
* [x] Dependency vulnerability scanning active in CI.
* [x] Comprehensive browser security headers enabled.
* [x] Audit logging for auth, admin, and financial events.
* [x] Payment webhooks verified via HMAC signatures.
* [x] Error responses sanitized (no stack traces to users).
* [x] Incident response & credential rotation procedure documented.

---

## 27. Special Guidance for Vibe Coding
AI-assisted coding accelerates delivery, but requires vigilant human architectural verification:
* **Don't Assume Production Readiness:** Verify that generated auth code includes token expiration, hashing, and proper session invalidation.
* **Audit Trust Boundaries:** Confirm the AI didn't place business logic or sensitive checks inside React/Vue client components.
* **Look for Silent Insecurities:** Check for missing rate limits, permissive CORS (`*`), or missing object ownership checks.
* **Check Environment Leaks:** Ensure API keys aren't hardcoded or prefixed with client-side flags (`NEXT_PUBLIC_`).
* **Test Failure Paths:** Test what happens when an invalid ID, malformed JSON, or expired token is passed.

---

## 28. Recommended Learning Order
* **Level 1:** HTTP, HTTPS, DNS, Cookies, Sessions, Browser Architecture
* **Level 2:** Authentication, Password Hashing, OAuth 2.0 / OIDC, MFA, Passkeys
* **Level 3:** Authorization, RBAC, ABAC, BOLA/IDOR, Tenant Isolation
* **Level 4:** OWASP Top 10: XSS, SQLi, CSRF, SSRF, Path Traversal
* **Level 5:** API Security, Rate Limiting, Webhook Signatures, Idempotency
* **Level 6:** Database Security, VPCs, Encryption at Rest & in Transit
* **Level 7:** Ecommerce, Fraud Mitigation, Payment Gateways & Webhooks
* **Level 8:** Supply Chain, SCA, Secret Scanning, CI/CD Hardening
* **Level 9:** DAST, SAST, Penetration Testing & Secure Code Review
* **Level 10:** Production Architecture, SIEM Logging, Threat Modeling & Incident Response

---

## 29. Core Principles to Remember
1. **Never trust the client or external inputs.**
2. **Authentication is "Who you are"; Authorization is "What you can do".**
3. **Backend authorization is mandatory on every protected resource.**
4. **Apply Least Privilege everywhere (users, APIs, databases, IAM).**
5. **Keep secrets strictly server-side.**
6. **Enforce HTTPS for all production communication.**
7. **Protect APIs as distinct security boundaries.**
8. **Validate input rigorously; encode output safely.**
9. **Log security events without leaking credentials.**
10. **Test backup restorations before you need them.**
11. **Security is a continuous discipline, not a one-time release task.**

---

## 30. Safe Practice Environment
* Only conduct offensive security testing on applications you own or have explicit written authorization to test.
* Use recognized testing sandboxes (e.g., OWASP Juice Shop, PortSwigger Web Security Academy, DVWA).
* Build local testing environments to observe how each mitigation directly blocks exploit vectors.
