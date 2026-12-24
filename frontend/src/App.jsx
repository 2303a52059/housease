import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const SERVICE_ICONS = {
  Electrician: "⚡",
  Plumber: "🔧",
  Carpenter: "🪚",
  "Home Cleaning": "🧹",
  "Appliance Repair": "🛠️",
  Painting: "🎨",
};

const STATUS_STYLES = {
  Requested: { bg: "#FEF3C7", color: "#92400E" },
  Confirmed: { bg: "#DBEAFE", color: "#1E40AF" },
  Completed: { bg: "#DCFCE7", color: "#166534" },
  Cancelled: { bg: "#FEE2E2", color: "#991B1B" },
};

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("login"); // login | register | home | book | history | admin
  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [adminBookings, setAdminBookings] = useState([]);
  const [message, setMessage] = useState({ text: "", type: "" });

  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [bookingForm, setBookingForm] = useState({
    address: "",
    date: "",
    time: "",
    notes: "",
  });

  const showMessage = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 4000);
  };

  const fetchUserBookings = async (email) => {
    try {
      const res = await fetch(`${API_URL}/bookings/${encodeURIComponent(email)}`);
      const data = await res.json();
      setBookings(data);
    } catch {
      showMessage("Could not load bookings.", "error");
    }
  };

  const fetchAdminBookings = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/bookings`);
      const data = await res.json();
      setAdminBookings(data);
    } catch {
      showMessage("Could not load admin bookings.", "error");
    }
  };

  useEffect(() => {
    if (user && page === "home") {
      fetch(`${API_URL}/services`)
        .then((res) => res.json())
        .then((data) => setServices(data))
        .catch(() => showMessage("Could not load services. Is backend running?", "error"));
    }
  }, [user, page]);

  useEffect(() => {
    if (user && page === "history") fetchUserBookings(user.email);
    if (user && page === "admin") fetchAdminBookings();
  }, [user, page]);

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registerForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showMessage(data.detail || "Registration failed.", "error");
        return;
      }
      showMessage("Account created! Please log in.", "success");
      setRegisterForm({ name: "", email: "", phone: "", password: "" });
      setPage("login");
    } catch {
      showMessage(`Cannot connect to backend at ${API_URL}`, "error");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showMessage(data.detail || "Invalid login. Please register first.", "error");
        return;
      }
      setUser({ name: data.name, email: data.email, phone: data.phone });
      setLoginForm({ email: "", password: "" });
      setPage("home");
    } catch {
      showMessage(`Cannot connect to backend at ${API_URL}`, "error");
    }
  };

  const handleBookService = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_email: user.email,
          service: selectedService.name,
          ...bookingForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showMessage(data.detail || "Could not create booking.", "error");
        return;
      }
      showMessage("Booking requested successfully!", "success");
      setBookingForm({ address: "", date: "", time: "", notes: "" });
      setPage("history");
    } catch {
      showMessage("Cannot connect to backend.", "error");
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showMessage("Could not cancel booking.", "error");
        return;
      }
      showMessage("Booking cancelled.", "success");
      fetchUserBookings(user.email);
    } catch {
      showMessage("Cannot connect to backend.", "error");
    }
  };

  const handleStatusChange = async (bookingId, newStatus) => {
    try {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        showMessage("Failed to update status.", "error");
        return;
      }
      showMessage(`Status updated to ${newStatus}.`, "success");
      fetchAdminBookings();
    } catch {
      showMessage("Cannot connect to backend.", "error");
    }
  };

  const handleLogout = () => {
    setUser(null);
    setPage("login");
  };

  const renderBadge = (status) => {
    const style = STATUS_STYLES[status] || STATUS_STYLES.Requested;
    return (
      <span
        style={{
          backgroundColor: style.bg,
          color: style.color,
          fontSize: "12px",
          fontWeight: "600",
          padding: "4px 10px",
          borderRadius: "999px",
        }}
      >
        {status}
      </span>
    );
  };

  const s = {
    wrapper: {
      minHeight: "100vh",
      backgroundColor: "#F4F7FB",
      fontFamily: "system-ui, -apple-system, sans-serif",
      color: "#172B4D",
      display: "flex",
      flexDirection: "column",
    },
    navbar: {
      backgroundColor: "#1565C0",
      color: "#FFFFFF",
      padding: "14px 20px",
      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
    },
    navInner: {
      maxWidth: "820px",
      margin: "0 auto",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "10px",
    },
    navBtn: (active) => ({
      backgroundColor: active ? "#FFFFFF" : "rgba(255,255,255,0.16)",
      color: active ? "#1565C0" : "#FFFFFF",
      border: "none",
      borderRadius: "8px",
      padding: "7px 13px",
      fontSize: "13px",
      fontWeight: "600",
      cursor: "pointer",
    }),
    container: {
      maxWidth: "820px",
      width: "100%",
      margin: "24px auto",
      padding: "0 16px",
      boxSizing: "border-box",
      flex: 1,
    },
    authCard: {
      maxWidth: "440px",
      margin: "40px auto",
      backgroundColor: "#FFFFFF",
      borderRadius: "14px",
      padding: "28px",
      boxShadow: "0 4px 18px rgba(21,101,192,0.08)",
    },
    card: {
      backgroundColor: "#FFFFFF",
      borderRadius: "14px",
      padding: "22px",
      boxShadow: "0 2px 12px rgba(0,0,0,0.05)",
      marginBottom: "16px",
    },
    brand: { color: "#1565C0", fontSize: "26px", fontWeight: "800", margin: "0 0 4px 0" },
    subtitle: { color: "#64748B", fontSize: "14px", margin: "0 0 20px 0" },
    label: { display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" },
    input: {
      width: "100%",
      boxSizing: "border-box",
      backgroundColor: "#F3F6FA",
      border: "1px solid #D9E2EF",
      borderRadius: "8px",
      padding: "11px 12px",
      fontSize: "14px",
      marginBottom: "14px",
    },
    button: {
      width: "100%",
      backgroundColor: "#1565C0",
      color: "#FFFFFF",
      border: "none",
      borderRadius: "10px",
      padding: "12px",
      fontSize: "15px",
      fontWeight: "600",
      cursor: "pointer",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
      gap: "14px",
    },
    serviceCard: {
      backgroundColor: "#FFFFFF",
      border: "1px solid #E2E8F0",
      borderRadius: "12px",
      padding: "18px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
    },
    statGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
      gap: "12px",
      marginBottom: "18px",
    },
    statBox: {
      backgroundColor: "#F8FAFC",
      border: "1px solid #E2E8F0",
      borderRadius: "10px",
      padding: "14px",
      textAlign: "center",
    },
    footer: {
      textAlign: "center",
      padding: "18px",
      fontSize: "12px",
      color: "#64748B",
    },
  };

  return (
    <div style={s.wrapper}>
      {/* TOP NAVIGATION BAR */}
      {user && (
        <nav style={s.navbar}>
          <div style={s.navInner}>
            <div
              style={{ fontWeight: "800", fontSize: "20px", cursor: "pointer" }}
              onClick={() => setPage("home")}
            >
              🏠 HOUSEASE
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button style={s.navBtn(page === "home")} onClick={() => setPage("home")}>
                Services
              </button>
              <button style={s.navBtn(page === "history")} onClick={() => setPage("history")}>
                My Bookings
              </button>
              <button style={s.navBtn(page === "admin")} onClick={() => setPage("admin")}>
                Admin Panel
              </button>
              <button
                style={{
                  ...s.navBtn(false),
                  backgroundColor: "#DC2626",
                  color: "#FFFFFF",
                }}
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </div>
        </nav>
      )}

      <main style={s.container}>
        {/* TOAST MESSAGE */}
        {message.text && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "10px",
              marginBottom: "16px",
              fontSize: "14px",
              fontWeight: "600",
              backgroundColor: message.type === "error" ? "#FEE2E2" : "#DCFCE7",
              color: message.type === "error" ? "#991B1B" : "#166534",
            }}
          >
            {message.text}
          </div>
        )}

        {/* LOGIN */}
        {page === "login" && (
          <div style={s.authCard}>
            <h1 style={s.brand}>🏠 HOUSEASE</h1>
            <p style={s.subtitle}>Book trusted local household services in seconds</p>
            <form onSubmit={handleLogin}>
              <label style={s.label}>Email</label>
              <input
                style={s.input}
                type="email"
                placeholder="you@example.com"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                required
              />
              <label style={s.label}>Password</label>
              <input
                style={s.input}
                type="password"
                placeholder="Enter password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                required
              />
              <button style={s.button} type="submit">
                Login
              </button>
            </form>
            <p style={{ textAlign: "center", fontSize: "14px", marginTop: "16px" }}>
              New here?{" "}
              <button
                type="button"
                onClick={() => setPage("register")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#1565C0",
                  fontWeight: "700",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                Create New Account
              </button>
            </p>
          </div>
        )}

        {/* REGISTER */}
        {page === "register" && (
          <div style={s.authCard}>
            <h1 style={s.brand}>Create Account</h1>
            <p style={s.subtitle}>Join Housease to manage all your home services</p>
            <form onSubmit={handleRegister}>
              <label style={s.label}>Full Name</label>
              <input
                style={s.input}
                type="text"
                placeholder="Your name"
                value={registerForm.name}
                onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                required
              />
              <label style={s.label}>Email</label>
              <input
                style={s.input}
                type="email"
                placeholder="you@example.com"
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                required
              />
              <label style={s.label}>Phone Number</label>
              <input
                style={s.input}
                type="tel"
                placeholder="10-digit mobile number"
                value={registerForm.phone}
                onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                required
              />
              <label style={s.label}>Password (minimum 6 characters)</label>
              <input
                style={s.input}
                type="password"
                minLength={6}
                placeholder="At least 6 characters"
                value={registerForm.password}
                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                required
              />
              <button style={s.button} type="submit">
                Register
              </button>
            </form>
            <p style={{ textAlign: "center", fontSize: "14px", marginTop: "16px" }}>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setPage("login")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#1565C0",
                  fontWeight: "700",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                Back to Login
              </button>
            </p>
          </div>
        )}

        {/* HOME / SERVICE CATALOG */}
        {page === "home" && user && (
          <>
            <div style={s.card}>
              <h1 style={{ ...s.brand, fontSize: "24px" }}>Hello, {user.name}!</h1>
              <p style={{ ...s.subtitle, margin: 0 }}>
                Select a household service below to book an appointment.
              </p>
            </div>
            <div style={s.grid}>
              {services.map((service) => (
                <div key={service.id} style={s.serviceCard}>
                  <div>
                    <div style={{ fontSize: "30px", marginBottom: "8px" }}>
                      {SERVICE_ICONS[service.name] || "🏠"}
                    </div>
                    <div style={{ fontWeight: "700", fontSize: "17px" }}>{service.name}</div>
                    <div style={{ color: "#64748B", fontSize: "13px", margin: "6px 0 12px" }}>
                      {service.description}
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        color: "#1565C0",
                        fontWeight: "700",
                        fontSize: "15px",
                        marginBottom: "10px",
                      }}
                    >
                      ₹{service.price} <span style={{ fontSize: "12px", fontWeight: "400" }}>(indicative)</span>
                    </div>
                    <button
                      style={{ ...s.button, padding: "9px", fontSize: "14px" }}
                      onClick={() => {
                        setSelectedService(service);
                        setPage("book");
                      }}
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* BOOK SERVICE */}
        {page === "book" && selectedService && (
          <div style={{ ...s.card, maxWidth: "560px", margin: "0 auto" }}>
            <button
              style={{
                backgroundColor: "#EBF2FB",
                color: "#1565C0",
                border: "none",
                borderRadius: "8px",
                padding: "7px 12px",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                marginBottom: "14px",
              }}
              onClick={() => setPage("home")}
            >
              ← Back to Services
            </button>
            <h1 style={{ ...s.brand, fontSize: "22px" }}>
              {SERVICE_ICONS[selectedService.name] || "🏠"} Book {selectedService.name}
            </h1>
            <p style={s.subtitle}>
              {selectedService.description} • ₹{selectedService.price} indicative
            </p>
            <form onSubmit={handleBookService}>
              <label style={s.label}>Service Address</label>
              <textarea
                style={{ ...s.input, minHeight: "80px", resize: "vertical" }}
                placeholder="House no., street, landmark"
                value={bookingForm.address}
                onChange={(e) => setBookingForm({ ...bookingForm, address: e.target.value })}
                required
              />
              <label style={s.label}>Preferred Date</label>
              <input
                style={s.input}
                type="date"
                value={bookingForm.date}
                onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                required
              />
              <label style={s.label}>Preferred Time</label>
              <input
                style={s.input}
                type="text"
                placeholder="e.g. 10:00 AM"
                value={bookingForm.time}
                onChange={(e) => setBookingForm({ ...bookingForm, time: e.target.value })}
                required
              />
              <label style={s.label}>Additional Notes (Optional)</label>
              <textarea
                style={{ ...s.input, minHeight: "70px", resize: "vertical" }}
                placeholder="Any extra details for the technician"
                value={bookingForm.notes}
                onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
              />
              <button style={s.button} type="submit">
                Confirm Booking
              </button>
            </form>
          </div>
        )}

        {/* MY BOOKINGS */}
        {page === "history" && user && (
          <div style={s.card}>
            <h1 style={{ ...s.brand, fontSize: "22px", marginBottom: "16px" }}>My Bookings</h1>
            {bookings.length === 0 ? (
              <p style={{ color: "#64748B", fontSize: "14px" }}>
                No bookings yet. Select a service from the Services tab to book.
              </p>
            ) : (
              bookings.map((b) => (
                <div
                  key={b.id}
                  style={{
                    border: "1px solid #E2E8F0",
                    borderRadius: "10px",
                    padding: "16px",
                    marginBottom: "12px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <strong style={{ fontSize: "16px" }}>
                      {SERVICE_ICONS[b.service] || "🏠"} {b.service}
                    </strong>
                    {renderBadge(b.status)}
                  </div>
                  <div style={{ fontSize: "13px", color: "#334155", marginTop: "6px" }}>
                    📅 {b.date} at {b.time}
                  </div>
                  <div style={{ fontSize: "13px", color: "#64748B", marginTop: "4px" }}>
                    📍 {b.address}
                  </div>
                  {b.notes && (
                    <div style={{ fontSize: "12px", color: "#64748B", marginTop: "6px" }}>
                      Note: {b.notes}
                    </div>
                  )}
                  <div style={{ marginTop: "12px" }}>
                    <button
                      onClick={() => handleCancelBooking(b.id)}
                      style={{
                        backgroundColor: "#FEE2E2",
                        color: "#B91C1C",
                        border: "none",
                        borderRadius: "6px",
                        padding: "6px 12px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      Cancel Booking
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ADMIN DASHBOARD */}
        {page === "admin" && user && (
          <div style={s.card}>
            <h1 style={{ ...s.brand, fontSize: "22px" }}>Admin Dashboard</h1>
            <p style={s.subtitle}>Manage all customer service requests and update statuses</p>

            <div style={s.statGrid}>
              <div style={s.statBox}>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#1565C0" }}>
                  {adminBookings.length}
                </div>
                <div style={{ fontSize: "12px", color: "#64748B" }}>Total Bookings</div>
              </div>
              <div style={s.statBox}>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#92400E" }}>
                  {adminBookings.filter((b) => b.status === "Requested").length}
                </div>
                <div style={{ fontSize: "12px", color: "#64748B" }}>Requested</div>
              </div>
              <div style={s.statBox}>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#1E40AF" }}>
                  {adminBookings.filter((b) => b.status === "Confirmed").length}
                </div>
                <div style={{ fontSize: "12px", color: "#64748B" }}>Confirmed</div>
              </div>
              <div style={s.statBox}>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#166534" }}>
                  {adminBookings.filter((b) => b.status === "Completed").length}
                </div>
                <div style={{ fontSize: "12px", color: "#64748B" }}>Completed</div>
              </div>
            </div>

            {adminBookings.length === 0 ? (
              <p style={{ color: "#64748B", fontSize: "14px" }}>No bookings in the system yet.</p>
            ) : (
              adminBookings.map((b) => (
                <div
                  key={b.id}
                  style={{
                    border: "1px solid #E2E8F0",
                    borderRadius: "10px",
                    padding: "14px",
                    marginBottom: "10px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: "700", fontSize: "15px" }}>
                      #{b.id} — {b.service}
                    </div>
                    <div style={{ fontSize: "12px", color: "#475569", marginTop: "3px" }}>
                      Customer: {b.user_email} • {b.date} at {b.time}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748B", marginTop: "2px" }}>
                      {b.address}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    {renderBadge(b.status)}
                    <select
                      value={b.status}
                      onChange={(e) => handleStatusChange(b.id, e.target.value)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: "6px",
                        border: "1px solid #CBD5E1",
                        fontSize: "13px",
                      }}
                    >
                      <option value="Requested">Requested</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      <footer style={s.footer}>Housease © 2026 — Local Household Services Platform</footer>
    </div>
  );
}