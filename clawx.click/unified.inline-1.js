async function loadTelemetry() {
      try {
        const res = await fetch('/api/v1/unified/trio-status');
        const data = await res.json();
        document.getElementById('trio-telemetry').textContent = JSON.stringify(data, null, 2);
      } catch (e) {
        console.error("Failed to load trio telemetry:", e);
      }
    }
    loadTelemetry();
