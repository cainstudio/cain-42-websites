async function loadStatus() {
      try {
        const res = await fetch('/api/v1/mcpgate/killswitch/status');
        const data = await res.json();
        document.getElementById('stat-state').textContent = data.state;
        const linesEl = document.getElementById('stat-lines');
        if (data.external_llm_lines_severed) {
          linesEl.textContent = "SEVERED";
          linesEl.style.color = "var(--accent)";
          document.getElementById('banner-badge').className = "badge severed";
          document.getElementById('banner-badge').textContent = "● External LLM Lines Severed";
        } else {
          linesEl.textContent = "ACTIVE";
          linesEl.style.color = "var(--green)";
        }
        document.getElementById('stat-burst').textContent = data.thresholds.max_single_burst_mb + " MB";
        document.getElementById('stat-offhours').textContent = data.thresholds.off_hours_burst_mb + " MB";
      } catch (e) {
        console.error("Failed to load status:", e);
      }
    }

    async function runExfiltrationSimulation() {
      const agent = document.getElementById('sim-agent').value;
      const bytes = parseInt(document.getElementById('sim-bytes').value, 10);
      const timeIso = document.getElementById('sim-time').value;

      try {
        const res = await fetch('/api/v1/mcpgate/killswitch/simulate-exfiltration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agent_id: agent,
            volume_bytes: bytes,
            simulated_time_iso: timeIso
          })
        });
        const data = await res.json();
        document.getElementById('sim-result').style.display = 'block';
        document.getElementById('sim-json').textContent = JSON.stringify(data, null, 2);
        loadStatus();
      } catch (e) {
        alert("Simulation request failed: " + e.message);
      }
    }

    async function showResetModal() {
      const k1 = prompt("Enter First Administrator Credential (Key 1):", "admin-key-secops-01");
      const k2 = prompt("Enter Second Administrator Credential (Key 2):", "admin-key-ciso-02");
      if (!k1 || !k2) return;

      try {
        const res = await fetch('/api/v1/mcpgate/killswitch/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ admin_token_1: k1, admin_token_2: k2 })
        });
        const data = await res.json();
        alert("Killswitch successfully re-armed! External communication restored.");
        loadStatus();
      } catch (e) {
        alert("Re-arm failed: " + e.message);
      }
    }

    loadStatus();
