function switchTab(name) {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      event.target.classList.add('active');
      document.getElementById('tab-' + name).classList.add('active');
    }

    async function loadData() {
      try {
        const res = await fetch('/api/v1/formal/specs');
        const data = await res.json();
        const grid = document.getElementById('specs-grid');
        grid.innerHTML = data.specifications.map(s => `
          <div class="card">
            <span class="badge pass" style="float:right;">${s.status}</span>
            <h3>${s.spec_id}</h3>
            <p>${s.description}</p>
            <div class="meta">
              <div><strong>Category:</strong> ${s.category}</div>
              <div><strong>Checker:</strong> ${s.model_checker}</div>
              <div><strong>Invariants:</strong> ${s.invariants_proved.join(', ')}</div>
              <div><strong>SHA-256:</strong> ${s.sha256.substring(0, 16)}...</div>
            </div>
            <div style="display:flex; gap:8px;">
              <a class="btn primary" href="${s.github_source_url}" target="_blank">View on GitHub ↗</a>
              <a class="btn" href="${s.raw_download_url}" target="_blank">Raw TLA⁺</a>
            </div>
          </div>
        `).join('');

        const clRes = await fetch('/api/v1/formal/clusters');
        const clData = await clRes.json();
        document.getElementById('cluster-json').textContent = JSON.stringify(clData, null, 2);
      } catch (e) {
        console.error("Failed to load formal verifications:", e);
      }
    }
    loadData();
