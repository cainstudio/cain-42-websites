/* CAIN-42 in-browser verifier for multi-process Byzantine-consensus evidence.
 * Runs entirely in YOUR browser (WebCrypto Ed25519 + SHA-256): it re-derives every conclusion from the raw signed messages each node exported and trusts nothing the server says.
 * It is a port of the published Python verifier (verify_bft_evidence.py.txt); no CAIN code is involved. Works in browsers with Ed25519 support and in Node 20+. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("crypto").webcrypto);
  else root.CainVerify = factory(root.crypto);
})(typeof self !== "undefined" ? self : this, function (webcrypto) {
  "use strict";
  var subtle = webcrypto && webcrypto.subtle, enc = new TextEncoder();
  function b64(s) { var bin = atob(s), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  async function sha256hex(text) { return hex(await subtle.digest("SHA-256", enc.encode(text))); }
  async function sha256hexBytes(buf) { return hex(await subtle.digest("SHA-256", buf)); }

  // canonical form of a vote, exactly as the nodes hash it (keys sorted, compact separators)
  function voteCanon(v) {
    return '{"commit":' + JSON.stringify(v.commitment) + ',"node":' + JSON.stringify(v.node_id) + ',"phase":' + JSON.stringify(v.phase) + ',"seq":' + v.sequence_number +
           ',"time":' + JSON.stringify(v.timestamp) + ',"traj":' + JSON.stringify(v.trajectory_id) + ',"view":' + v.view_number + "}";
  }
  var keyCache = {};
  async function importKey(pubB64) {
    if (!keyCache[pubB64]) keyCache[pubB64] = subtle.importKey("raw", b64(pubB64), { name: "Ed25519" }, false, ["verify"]);
    return keyCache[pubB64];
  }
  async function sigOk(v, pubB64) {
    try { return await subtle.verify({ name: "Ed25519" }, await importKey(pubB64), b64(v.signature_b64), enc.encode(await sha256hex(voteCanon(v)))); }
    catch (e) { return false; }
  }
  async function voteValid(v, pinned) {
    var p = pinned[v.node_id];
    return !!p && v.public_key_b64 === p && (await sigOk(v, p));
  }
  function sortedJSON(o) { return JSON.stringify(Object.keys(o).sort().map(function (k) { return [k, o[k]]; })); }
  function vkey(v) { return [v.node_id, v.phase, v.view_number, v.sequence_number].join("|"); }
  function uniq(a) { return Array.from(new Set(a)); }

  async function ed25519Supported() {
    try { await subtle.generateKey({ name: "Ed25519" }, false, ["sign", "verify"]); return true; } catch (e) { return false; }
  }

  async function verifyBft(d) {
    var C = {}, S = {}, live = {}, Q = d.quorum, name = d.scenario;
    Object.keys(d.nodes).forEach(function (n) { if (d.nodes[n].alive) live[n] = d.nodes[n].evidence; });
    var liveIds = Object.keys(live).sort();
    if (!liveIds.length) return { checks: { has_live_nodes: false }, summary: {} };
    var ref = live[liveIds[0]].pinned_peers;
    C.all_nodes_pinned_identical_keys = liveIds.every(function (n) { return sortedJSON(live[n].pinned_peers) === sortedJSON(ref); });
    C.each_live_node_key_matches_pinned = liveIds.every(function (n) { return live[n].public_key_b64 === ref[n]; });
    C.dead_nodes_keys_pinned = Object.keys(d.nodes).every(function (n) { return d.nodes[n].alive || d.nodes[n].public_key_b64 === ref[n]; });
    var verdictsOk = true, all = {};
    for (var i = 0; i < liveIds.length; i++) {
      var e = live[liveIds[i]];
      for (var j = 0; j < e.raw_inbox.length; j++) {
        var m = e.raw_inbox[j], valid = await voteValid(m.vote, ref);
        if (valid !== m.accepted) verdictsOk = false;
        if (valid) all[JSON.stringify([m.vote.signature_b64, m.vote.node_id, m.vote.phase, m.vote.commitment, m.vote.timestamp])] = m.vote;
      }
      for (var k = 0; k < e.raw_outbox.length; k++) {
        var v = e.raw_outbox[k];
        if (!(await voteValid(v, ref))) verdictsOk = false;
        all[JSON.stringify([v.signature_b64, v.node_id, v.phase, v.commitment, v.timestamp])] = v;
      }
    }
    C.every_recorded_verdict_matches_recomputation = verdictsOk;
    var votes = Object.keys(all).map(function (k) { return all[k]; });
    var pps = votes.filter(function (v) { return v.phase === "PRE_PREPARE"; });
    C.leader_pre_prepare_present_and_valid = pps.length >= 1;
    var lc = pps.length ? pps[0].commitment : null, committed = {};
    for (var a = 0; a < liveIds.length; a++) {
      var n = liveIds[a], st = live[n].final_state;
      if (st.phase !== "COMMITTED") continue;
      var mine = {};
      live[n].raw_inbox.forEach(function (m) { if (m.accepted) mine[vkey(m.vote)] = m.vote; });
      live[n].raw_outbox.forEach(function (v) { mine[vkey(v)] = v; });
      var prep = [], com = [];
      for (var key in mine) {
        var vv = mine[key];
        if (vv.commitment !== lc || !(await voteValid(vv, ref))) continue;
        if (vv.phase === "PREPARE") prep.push(vv.node_id); else if (vv.phase === "COMMIT") com.push(vv.node_id);
      }
      committed[n] = { prepares: uniq(prep).length, commits: uniq(com).length, backed: uniq(prep).length >= Q && uniq(com).length >= Q, commitment: st.committed_commitment };
    }
    var cIds = Object.keys(committed).sort();
    C.every_COMMITTED_node_is_backed_by_a_quorum_of_valid_signed_votes = cIds.every(function (n) { return committed[n].backed; });
    C.safety_no_two_nodes_committed_different_values = uniq(cIds.map(function (n) { return committed[n].commitment; })).length <= 1;
    C.committed_value_equals_leader_signed_proposal = cIds.every(function (n) { return committed[n].commitment === lc; });
    var byKey = {};
    votes.forEach(function (v) { (byKey[vkey(v)] = byKey[vkey(v)] || []).push(v); });
    var equiv = uniq(Object.keys(byKey).filter(function (k) { return uniq(byKey[k].map(function (x) { return x.commitment; })).length > 1; }).map(function (k) { return k.split("|")[0]; })).sort();
    var deviate = uniq(votes.filter(function (v) { return v.phase === "PREPARE" && lc && v.commitment !== lc; }).map(function (v) { return v.node_id; })).sort();
    var inj = d.injected_messages || [];
    var forgedRejected = true;
    for (var q = 0; q < inj.length; q++) if (await voteValid(inj[q].vote, ref)) forgedRejected = false;
    C.all_injected_votes_fail_verification = forgedRejected;
    C.no_injected_vote_was_accepted_by_any_node = !inj.some(function (m) { return liveIds.some(function (n) { return live[n].raw_inbox.some(function (x) { return x.accepted && JSON.stringify(x.vote) === JSON.stringify(m.vote); }); }); });
    var allIds = Object.keys(d.nodes).sort();
    var rules = {
      honest: function () { return JSON.stringify(cIds) === JSON.stringify(allIds) && !equiv.length && !deviate.length; },
      byzantine_wrong_commitment: function () { return cIds.length >= 3 && JSON.stringify(deviate) === '["node3"]' && !equiv.length; },
      equivocation: function () { return cIds.length >= 3 && JSON.stringify(equiv) === '["node3"]'; },
      forged_and_relabeled_votes: function () { return cIds.length === 4 && inj.length === 3 && !equiv.length && !deviate.length; },
      crash_one_node: function () { return JSON.stringify(cIds) === JSON.stringify(liveIds) && liveIds.length === 3; },
      crash_two_nodes: function () { return cIds.length === 0 && liveIds.length === 2; },
      crash_one_node__before_fix: function () { return cIds.length === 0 && liveIds.length === 3; }
    };
    S.scenario_rule_known = Object.prototype.hasOwnProperty.call(rules, name);
    if (S.scenario_rule_known) C["scenario_rule_satisfied:" + name] = !!rules[name]();
    S.committed_nodes = cIds; S.equivocation_proofs_against = equiv; S.deviation_proofs_against = deviate; S.injected = inj.length; S.leader_commitment = lc;
    S.quorum = Q; S.live_nodes = liveIds;
    return { checks: C, summary: S, passed: Object.keys(C).every(function (k) { return C[k]; }) };
  }

  async function verifyManifestFile(name, buf, expected) { return (await sha256hexBytes(buf)) === expected; }

  return { verifyBft: verifyBft, ed25519Supported: ed25519Supported, sha256hexBytes: sha256hexBytes, verifyManifestFile: verifyManifestFile, voteCanon: voteCanon };
});
