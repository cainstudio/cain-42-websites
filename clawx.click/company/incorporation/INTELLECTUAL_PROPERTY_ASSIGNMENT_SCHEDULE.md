# EXHIBIT A — IP ASSIGNMENT SCHEDULE (CONFIDENTIAL)

> **DRAFT / PREPARED — NOT EXECUTED.** Not legal advice. This Exhibit is attached to the Founder Stock Purchase
> and Intellectual Property Assignment Agreement (the "Agreement") and itemizes the "Assigned IP" in §2.2. Fill
> the status column as each item is transferred and recorded; keep the signed, dated copy with the Agreement.

**Assignor:** Vicente Fernando Noriega · **Assignee:** FIRME AI CORPORATION (Delaware) · **Assignment date:** __________

Confirm each item is actually moved (title/ownership/account control), not merely listed. For anything with a
registrar, registry or provider, change the owner/account and record the confirmation number.

## A. Source code and repository

| # | Asset | Location / identifier | Transfer action | Status |
|---|---|---|---|---|
| A1 | CAIN-42 monorepo (all code, tests, schemas, docs) | `cain-studio-platform` repository | Transfer repo ownership to the Company GitHub org | ☐ |
| A2 | Governance kernel (`cain_trust_kernel.py`, `cain/`), BFT engine (`cain_bft_consensus.py`), verification system | repo | included in A1; confirm no personal remotes | ☐ |
| A3 | MCPGate boundary (`cain/mcp_proxy.py`), CAIN Studio gateway (`platform-gateway/`) | repo | included in A1 | ☐ |
| A4 | KEYSTONE engine + evidence ledger (`keystone/`, `cainwitness/`) | repo | included in A1 | ☐ |
| A5 | ARGUS / ATLAS / VIGIL / HERMES / IRONCLAD and other evolution systems (`cain/argus/`, `scripts/cluster*/`) | repo | included in A1 | ☐ |
| A6 | FALSEWORK audit engine + benchmark corpus | repo | included in A1 | ☐ |
| A7 | Proprietary package source (`cain-trust`, `dist/`) | repo / build | included in A1; **not** published to PyPI | ☐ |

## B. Protocols, schemas and invention records

| # | Asset | Identifier | Transfer action | Status |
|---|---|---|---|---|
| B1 | Canonical action/decision/evidence schemas | `cain.action.v2`, `cain.decision.v2`, `cain.evidence.v2`, `cain.contract.enforcement` | included in A1 | ☐ |
| B2 | CATCP protocol and agent-execution protocols | `docs/`, `cain/a2a.py`, `cain_passport.py` | included in A1 | ☐ |
| B3 | Invention Atlas and all invention disclosures | `artifacts/ip/CAIN42_INVENTION_ATLAS.json`, `docs/ip/` | included in A1 | ☐ |
| B4 | Provisional patent drafts PP-01..PP-04 (and any application filed on them) | `docs/ip/filing/PP-0*/` | assign each **filed application** at USPTO Assignment Center | ☐ |
| B5 | Trade-secret registers (negative-knowledge corpora) | `docs/ip/CAIN42_TRADE_SECRET_*.md` | included in A1 | ☐ |

## C. Evidence, keys and cryptographic materials

| # | Asset | Location | Transfer action | Status |
|---|---|---|---|---|
| C1 | Ed25519 signing keys and key inventories | `~/.keystone/`, `/root/.config/...` , repo key refs | Re-generate under Company control; never move raw private keys by email | ☐ |
| C2 | Evidence bundles and published proof trees | `platform-gateway/frontend/proof/bundle/`, `clawx-site/evidence/` | included in A1 | ☐ |
| C3 | BFT validator keys / cluster configs | `deploy/multi-region/` | Re-issue under Company accounts | ☐ |

## D. Domains and accounts

| # | Asset | Identifier | Transfer action | Status |
|---|---|---|---|---|
| D1 | Domain | `cainstudio.online` | Move to Company registrar account; update WHOIS/admin | ☐ |
| D2 | Domain | `mcpgate.online` | Move to Company registrar account | ☐ |
| D3 | Domain | `clawx.click` | Move to Company registrar account | ☐ |
| D4 | GitHub organization | Company org | Add Company as owner; remove personal owner | ☐ |
| D5 | Cloud / VPS accounts (incl. the San Jose node 149.28.193.50 and this host) | provider accounts | Transfer billing and root under Company | ☐ |
| D6 | Email / support mailboxes (`support@`, `security@`, `legal@`…) | provider | Move under Company domain control | ☐ |
| D7 | PyPI account (`cain-trust`) | PyPI | Move under Company (package is **not** published; source stays proprietary) | ☐ |

## E. Trademarks and goodwill

| # | Mark | Class(es) | Action | Status |
|---|---|---|---|---|
| E1 | **CAIN-42** | to be set by counsel | File trademark; assign goodwill | ☐ |
| E2 | **CAIN** | “ | File trademark | ☐ |
| E3 | **MCPGate** | “ | File trademark | ☐ |
| E4 | **CLAWX** | “ | File trademark | ☐ |
| E5 | **FIRME AI** | “ | File trademark | ☐ |
| E6 | **KEYSTONE** | “ | Consider trademark | ☐ |

## F. Data and knowledge corpora

| # | Asset | Location | Transfer action | Status |
|---|---|---|---|---|
| F1 | Failure corpora / knowledge sets | `docs/ip/evolution*/…FAILURE*`, `artifacts/` | included in A1; keep confidential (trade secret) | ☐ |
| F2 | Benchmark corpora (FALSEWORK, agent reliability) | `scripts/falsework/benchmark/` | included in A1 | ☐ |
| F3 | Founder revenue/customer records | `artifacts/valuation/FOUNDER_REVENUE_ATTESTATION.json` | included in A1 | ☐ |

## G. Excluded (third-party)

| # | Item | Reason |
|---|---|---|
| G1 | Open-source and third-party components | Assigned only to the extent their licenses permit; see the repository SBOM. No third-party code is claimed as Assigned IP. |
| G2 | Founder's prior inventions | **None carved out** — Founder represents there are none (Agreement §2.5). If any exist, list them here **before** signing. |

---

**FIRME AI CORPORATION** By: __________________ Title: ______ Date: ______

**VINCENT NORIEGA** Signature: __________________ Date: ______
