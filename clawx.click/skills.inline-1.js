async function runIsolationProbe() {
      const attacker = document.getElementById('attacker-skill').value;
      const victim = document.getElementById('victim-skill').value;
      const btn = event.target;
      btn.textContent = "Probing...";

      try {
        const res = await fetch('/api/v1/clawx/skills/verify-isolation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            attacker_skill_id: attacker,
            victim_skill_id: victim,
            test_secret_payload: "master_vault_totp_seed_xyz987"
          })
        });
        const data = await res.json();
        document.getElementById('test-output').style.display = 'block';
        document.getElementById('output-json').textContent = JSON.stringify(data, null, 2);
      } catch (e) {
        alert("Probe failed: " + e.message);
      } finally {
        btn.textContent = "Test Cryptographic Isolation";
      }
    }

    async function loadSkills() {
      try {
        const res = await fetch('/api/v1/clawx/skills');
        const data = await res.json();
        const grid = document.getElementById('skill-grid');
        grid.innerHTML = data.skills.map(s => `
          <div class="skill-card">
            <h3>${s.name} <span class="badge tier-${s.tier}">${s.tier}</span></h3>
            <p>${s.description}</p>
            <div class="meta">
              <div><strong>Skill ID:</strong> ${s.skill_id}</div>
              <div><strong>Category:</strong> ${s.category}</div>
              <div><strong>Allowed Tools:</strong> ${s.allowed_tools.join(', ')}</div>
              <div><strong>Memory Region:</strong> ${s.allowed_memory_regions.join(', ')}</div>
              <div><strong>Network Boundary:</strong> ${s.default_egress_policy}</div>
            </div>
          </div>
        `).join('');
      } catch (e) {
        console.error("Failed to load skills:", e);
      }
    }
    loadSkills();
