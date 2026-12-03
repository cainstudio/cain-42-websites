# FILING CHECKLIST — FIRME AI CORPORATION

> **Status: PREPARED — NOT FILED.** Nothing below has been completed with a public authority yet unless explicitly marked. Not legal advice; use Delaware formation counsel or a reputable incorporation service.

## Phase 1 — Incorporate in Delaware
- [ ] Confirm the corporate name "FIRME AI CORPORATION" is available in Delaware (name reservation optional).
- [ ] Appoint a **Delaware registered agent** (required; a physical Delaware address).
- [ ] Prepare and file the **Certificate of Incorporation** (`DELAWARE_CERTIFICATE_OF_INCORPORATION.md`) with the Delaware Division of Corporations.
- [ ] Pay the Delaware filing fee (base ~$89 plus any expedite/name-reservation fees).
- [ ] Receive the **file-stamped certificate and entity file number**; record in `FIRME_AI_COMPANY_RECORD.json`.
- [ ] Adopt **Bylaws** and sign the **Action of Incorporator / Organizational Consents**.

## Phase 2 — Founder stock and IP
- [ ] Execute the **Founder Stock Purchase and IP Assignment Agreement**.
- [ ] Issue 9,000,000 shares to the founder; record in the stock ledger and `CAP_TABLE.json`.
- [ ] File the **IRS §83(b) election** within **30 days** of the stock purchase (certified mail, return receipt) — letter template and mailing instructions in `83B_ELECTION.md`. This is the one hard deadline.
- [ ] Complete the **IP Assignment Schedule (Exhibit A)** listing every assigned asset — `INTELLECTUAL_PROPERTY_ASSIGNMENT_SCHEDULE.md`.
- [ ] Transfer the three domains (`cainstudio.online`, `mcpgate.online`, `clawx.click`) into the corporation's registrar account.
- [ ] Confirm the repository/CAIN-42 IP is assigned (GitHub org ownership, signing keys, cloud accounts).

## Phase 3 — Tax and banking
- [ ] Obtain an **EIN** (IRS Form SS-4).
- [ ] Open a **corporate bank account**.
- [ ] Choose accounting/tax advisor; set fiscal year (calendar).
- [ ] Register for state taxes as required.
- [ ] Consider a business address that is a real office (the current Fillmore St address is a virtual mailbox).

## Phase 4 — California foreign qualification
- [ ] File a **Statement and Designation by Foreign Corporation** with the California Secretary of State (since the principal place of business is San Francisco).
- [ ] Appoint a California agent for service of process.
- [ ] Confirm the real principal office address (CMRA addresses are generally not acceptable as the principal office for qualification).

## Phase 5 — IP protection (optional / strategic)
- [ ] Engage patent counsel; commission a **freedom-to-operate / prior-art search** before any filing.
- [ ] Consider provisional applications only for the narrow candidate combinations identified in `artifacts/valuation/CAIN42_PRIOR_ART_ANALYSIS.md`.
- [ ] Consider **trademark** filings for "CAIN-42", "MCPGate", "CLAWX", "FIRME AI".
- [ ] Execute confidentiality/assignment agreements with any contractors.

## Phase 6 — Diligence readiness
- [ ] Populate the investor data room (`investor-data-room/`) with company, product, architecture, security, testing, evidence, IP, protocol, market, competition, financial, customers, roadmap, legal, risks, valuation.
- [ ] Keep the record honest: no incorporation/valuation claims beyond what is evidenced.

## Cost estimate (indicative, not a quote)
- Delaware incorporation service + filing: ~$300–$1,500 (or ~$89 filing + counsel).
- Registered agent (annual): ~$50–$300.
- EIN: free. 83(b) election: free (certified mail ~$10; keep the return receipt as proof of the date).
- California foreign qualification: ~$100 filing + annual franchise tax (~$800 minimum; a new corporation is exempt from the CA minimum franchise tax in its first taxable year).
- Trademark filings: ~$250–$350 per class per mark (USPTO) plus counsel.
- **Provisional patent applications:** **$65 each at micro-entity rates if you file pro se (four = $260)**, $130 small entity, $325 large entity. Filing through USPTO Patent Center adds no fee. The prior-art search required before filing **has already been run** (`docs/ip/PRIOR_ART_SEARCH_2026-10-07.md`); the packets are in `docs/ip/filing/`. Counsel is **not** needed for the provisional — spend counsel money later on the **non-provisional claims** (12-month deadline), typically ~$2,000–$6,000 each, and only after the narrow-claim strategy in `docs/ip/CAIN42_PATENT_CANDIDATES.md` is settled.
- Legal review of this package: ~$1,500–$5,000 depending on counsel.
