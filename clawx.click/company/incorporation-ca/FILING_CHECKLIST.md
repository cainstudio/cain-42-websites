# FILING CHECKLIST — FIRME AI CORPORATION (CALIFORNIA, interim)

> **Status: PREPARED — NOT FILED.** Not legal or tax advice. The cheap, start-now path: a California corporation
> you can flip to a Delaware C-Corp later (typically at the first raise, which pays for it). Verify every fee and
> form on sos.ca.gov and ftb.ca.gov on the day you file.

## Why California first, Delaware later

- **Cheapest to start:** ~$125 in state fees, and a new California corporation is **exempt from the $800 minimum
  franchise tax in its first taxable year**.
- **Cheaper than an LLC:** a California LLC pays the $800 minimum **from year 1** with no exemption; a
  corporation gets the first-year exemption. For a cash-tight founder the corporation is the cheaper entity.
- **The trade-off:** from **year 2** you owe **~$800/year** minimum franchise tax even at $0 revenue, and a later
  **Delaware flip** costs roughly **$1,000–$5,000** in legal plus re-assigning the IP. The bill is deferred, not erased.
- **When it's worth it now:** you are about to invoice a paying customer, open a business bank account, or sign a
  contract in the company's name. If none of those is imminent, wait — you lose nothing by waiting (the §83(b)
  deadline only starts once you actually issue shares).

## Phase 1 — Incorporate in California
- [ ] Confirm the name **"FIRME AI CORPORATION"** is available: https://bizfileonline.sos.ca.gov/ (name must include Inc./Corp./Incorporated).
- [ ] Decide the agent for service of process (you may be your own agent with a physical California address).
- [ ] Prepare and **file the Articles of Incorporation** (`CALIFORNIA_ARTICLES_OF_INCORPORATION.md`, form ARTS-GS) online. Fee **$100**.
- [ ] Receive the **stamped Articles and the entity number**; record them in `FIRME_AI_COMPANY_RECORD.json`.
- [ ] Adopt **Bylaws** and sign the **Action of Incorporator / Organizational Consents** (from the Delaware package, state changed to California).

## Phase 2 — Founder stock and IP
- [ ] Execute the **Founder Stock Purchase and IP Assignment Agreement** (`FOUNDER_STOCK_PURCHASE_AND_IP_ASSIGNMENT_AGREEMENT.md`).
- [ ] Issue **9,000,000 shares** to the founder; record in the stock ledger and `CAP_TABLE.json`.
- [ ] File the **IRS §83(b) election within 30 days** of the stock purchase — `83B_ELECTION.md` (certified mail, return receipt). **This is the one hard deadline.**
- [ ] Complete the **IP Assignment Schedule (Exhibit A)** — `INTELLECTUAL_PROPERTY_ASSIGNMENT_SCHEDULE.md`.
- [ ] Transfer the three domains (`cainstudio.online`, `mcpgate.online`, `clawx.click`) into the corporation's registrar account.
- [ ] Confirm the repository/CAIN-42 IP is assigned (GitHub org ownership, signing keys, cloud accounts).

## Phase 3 — Tax and banking
- [ ] Obtain an **EIN** (IRS, free, online, same day).
- [ ] Register with the **California Franchise Tax Board**; note the **first-year minimum franchise tax exemption** and that **~$800/year** applies from the second taxable year. File **Form 100** each year.
- [ ] File the **Statement of Information** within **90 days** of filing (fee **$25**), then annually ($25).
- [ ] Open a **corporate bank account** (EIN + Articles needed).
- [ ] If you sell goods/software, check the **seller's permit** (CDTFA); add a **business license** and any San Francisco registration as required.
- [ ] If you will pay yourself or anyone, register for **payroll** with the EDD.

## Phase 4 — Later: flip to Delaware (defer until a raise)
- [ ] Engage counsel for a **reincorporation / conversion** (or a Delaware-holding-company share exchange).
- [ ] **Re-assign the IP** from the California corporation to the Delaware corporation; record patent/trademark assignments at USPTO Assignment Center.
- [ ] Pick a **Delaware authorized-share count** deliberately (it drives DE's filing fee and franchise tax).
- [ ] Budget **~$1,000–$5,000** in legal + filing. Investors often require and fund this "Delaware flip".

## Phase 5 — IP protection (optional / later, once there is revenue)
- [ ] File the four provisionals **pro se at micro-entity rates ($65 each)** — file **PP-03 first**. Packet: `docs/ip/filing/`. Prior-art search already done: `docs/ip/PRIOR_ART_SEARCH_2026-10-07.md`.
- [ ] Consider **trademarks** for CAIN-42 / CAIN / MCPGate / CLAWX / FIRME AI (~$350/class/mark).
- [ ] Execute confidentiality/assignment agreements with any contractors.

## Phase 6 — Honesty
- [ ] Keep the record honest: no incorporation or valuation claim beyond what is evidenced. Incorporation makes the IP **transferable**; it does not by itself create revenue or a guaranteed value.

## Cost estimate (indicative, not a quote)
| Item | Cost |
|---|---|
| California Articles of Incorporation | **$100** |
| Statement of Information (initial, within 90 days; then annual) | **$25** |
| EIN | $0 |
| Founder stock + IP assignment documents | $0 (templates included) |
| §83(b) certified mail | ~$10 |
| **Total, year 1** | **≈ $135** |
| Year 2 onward | **≈ $800/yr minimum franchise tax + $25/yr SOI** |
| Optional: 4 provisional patents (pro se, micro-entity) | $260 |
| Later: Delaware flip (counsel) | ~$1,000–$5,000 |
