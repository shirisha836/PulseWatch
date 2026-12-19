
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

function App() {
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    heartbeatInterval: 30,
    timeoutThreshold: 60
  });

  const [submitting, setSubmitting] = useState(false);
  const [copiedToken, setCopiedToken] = useState("");

  const fetchData = async () => {
    try {
      const [serviceResponse, incidentResponse] = await Promise.all([
        fetch(`${API}/services`),
        fetch(`${API}/incidents`)
      ]);

      if (!serviceResponse.ok || !incidentResponse.ok) {
        throw new Error("Unable to load monitoring data");
      }

      const serviceData = await serviceResponse.json();
      const incidentData = await incidentResponse.json();

      setServices(serviceData);
      setIncidents(incidentData);
      setError("");
    } catch (err) {
      setError("Cannot connect to PulseWatch server. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const interval = setInterval(fetchData, 10000);

    return () => clearInterval(interval);
  }, []);

  const healthyCount = services.filter(
    (service) => service.status === "healthy"
  ).length;

  const downCount = services.filter(
    (service) => service.status === "down"
  ).length;

  const openIncidents = incidents.filter(
    (incident) => incident.status === "open"
  ).length;

  const handleAddService = async (e) => {
    e.preventDefault();

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(`${API}/services`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: formData.name,
          heartbeatInterval: Number(formData.heartbeatInterval),
          timeoutThreshold: Number(formData.timeoutThreshold)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not add service");
      }

      setFormData({
        name: "",
        heartbeatInterval: 30,
        timeoutThreshold: 60
      });

      setShowForm(false);
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const sendHeartbeat = async (token) => {
    try {
      const response = await fetch(`${API}/heartbeats/${token}`, {
        method: "POST"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Heartbeat failed");
      }

      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const copyToken = async (token) => {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(""), 2000);
    } catch {
      setError("Unable to copy token. Check browser clipboard permissions.");
    }
  };

  const formatDate = (date) => {
    if (!date) return "Never";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">P</div>
          <span>Pulse<span className="brand-highlight">Watch</span></span>
        </div>

        <div className="nav-label">MONITORING</div>

        <a className="nav-item active" href="#dashboard">
          <span>▦</span> Overview
        </a>

        <a className="nav-item" href="#services">
          <span>◈</span> Services
        </a>

        <a className="nav-item" href="#incidents">
          <span>◷</span> Incidents
        </a>

        <div className="sidebar-bottom">
          <div className="connection-indicator">
            <span className="live-dot"></span>
            <div>
              <strong>Monitoring system</strong>
              <small>Auto-refresh enabled</small>
            </div>
          </div>
          <small className="version">PULSEWATCH v1.0.0</small>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Monitoring / Overview</div>
            <h1>Dashboard</h1>
            <p className="subtitle">
              Monitor your services and track system health in real time.
            </p>
          </div>

          <div className="top-actions">
            <span className="live-status">
              <span className="live-dot"></span> LIVE MONITORING
            </span>

            <button
              className="primary-button"
              onClick={() => setShowForm(!showForm)}
            >
              + Add Service
            </button>
          </div>
        </header>

        {error && <div className="error-banner">{error}</div>}

        {showForm && (
          <section className="form-panel">
            <div className="section-heading">
              <div>
                <h2>Register New Service</h2>
                <p>Add a service to PulseWatch monitoring.</p>
              </div>
              <button
                className="close-button"
                onClick={() => setShowForm(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddService}>
              <div className="form-grid">
                <label>
                  Service Name
                  <input
                    type="text"
                    placeholder="e.g. Payment API"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Heartbeat Interval (seconds)
                  <input
                    type="number"
                    min="1"
                    value={formData.heartbeatInterval}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        heartbeatInterval: e.target.value
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Timeout Threshold (seconds)
                  <input
                    type="number"
                    min="2"
                    value={formData.timeoutThreshold}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        timeoutThreshold: e.target.value
                      })
                    }
                    required
                  />
                </label>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={submitting}
                >
                  {submitting ? "Registering..." : "Register Service"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total Services</span>
              <span className="stat-icon purple">◈</span>
            </div>
            <strong>{services.length}</strong>
            <small>Registered services</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Healthy Services</span>
              <span className="stat-icon green">✓</span>
            </div>
            <strong>{healthyCount}</strong>
            <small>Currently operational</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Down Services</span>
              <span className="stat-icon red">!</span>
            </div>
            <strong>{downCount}</strong>
            <small>Require attention</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Open Incidents</span>
              <span className="stat-icon orange">◷</span>
            </div>
            <strong>{openIncidents}</strong>
            <small>Unresolved incidents</small>
          </div>
        </section>

        <section className="content-panel" id="services">
          <div className="section-heading">
            <div>
              <h2>Monitored Services</h2>
              <p>Current health and heartbeat information.</p>
            </div>
            <span className="count-label">{services.length} SERVICES</span>
          </div>

          {loading ? (
            <div className="empty-state">Loading services...</div>
          ) : services.length === 0 ? (
            <div className="empty-state">
              No services registered yet. Add your first service to begin.
            </div>
          ) : (
            <div className="service-list">
              {services.map((service) => (
                <div className="service-card" key={service._id}>
                  <div className="service-main">
                    <div className="service-symbol">◈</div>
                    <div>
                      <h3>{service.name}</h3>
                      <p>
                        Heartbeat every {service.heartbeatInterval}s
                        {" · "}
                        Timeout {service.timeoutThreshold}s
                      </p>
                    </div>
                  </div>

                  <div
                    className={`status-badge ${
                      service.status === "healthy" ? "healthy" : "down"
                    }`}
                  >
                    <span></span>
                    {service.status}
                  </div>

                  <div className="last-seen">
                    <small>LAST HEARTBEAT</small>
                    <span>{formatDate(service.lastSeenAt)}</span>
                  </div>

                  <div className="service-actions">
                    <button
                      className="token-button"
                      onClick={() => copyToken(service.heartbeatToken)}
                    >
                      {copiedToken === service.heartbeatToken
                        ? "✓ Copied"
                        : "Copy token"}
                    </button>

                    <button
                      className="heartbeat-button"
                      onClick={() => sendHeartbeat(service.heartbeatToken)}
                    >
                      Send heartbeat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="content-panel" id="incidents">
          <div className="section-heading">
            <div>
              <h2>Incident History</h2>
              <p>Track service failures and recovery events.</p>
            </div>
            <span className="count-label">{incidents.length} INCIDENTS</span>
          </div>

          {incidents.length === 0 ? (
            <div className="empty-state">No incidents recorded yet.</div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>SERVICE</th>
                    <th>DESCRIPTION</th>
                    <th>STARTED AT</th>
                    <th>RESOLVED AT</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {incidents.map((incident) => (
                    <tr key={incident._id}>
                      <td className="table-service">
                        {incident.service?.name || "Unknown service"}
                      </td>
                      <td>{incident.message}</td>
                      <td>{formatDate(incident.startedAt)}</td>
                      <td>
                        {incident.resolvedAt
                          ? formatDate(incident.resolvedAt)
                          : "—"}
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            incident.status === "resolved"
                              ? "healthy"
                              : "down"
                          }`}
                        >
                          <span></span>
                          {incident.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="footer">
          <span>PulseWatch © 2026</span>
          <span>Real-Time Service Health Monitoring</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
