import { useCallback, useEffect, useMemo, useState } from "react";
import {
  apiRequest,
  clearSession,
  getStoredUser,
  setStoredUser
} from "./api.js";

const blankStudentPlacement = {
  company: "",
  role: "",
  location: "",
  start_date: "",
  end_date: "",
  supervisor_name: "",
  supervisor_email: ""
};

const blankStudentMessage = {
  placement_id: "",
  subject: "",
  body: ""
};

const blankAdminMessage = {
  recipient_id: "",
  subject: "",
  body: ""
};

function App() {
  const [route, setRoute] = useState(() => normaliseRoute(window.location.pathname));

  useEffect(() => {
    const onPopState = () => setRoute(normaliseRoute(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((path) => {
    const next = normaliseRoute(path);
    window.history.pushState({}, "", next);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const logout = useCallback(() => {
    clearSession();
    navigate("/login");
  }, [navigate]);

  if (route === "/login") {
    return <LoginPage navigate={navigate} />;
  }

  if (route === "/register") {
    return <RegisterPage navigate={navigate} />;
  }

  if (route === "/student") {
    return <StudentDashboard navigate={navigate} logout={logout} />;
  }

  if (route === "/admin") {
    return <AdminDashboard navigate={navigate} logout={logout} />;
  }

  return <LandingPage navigate={navigate} />;
}

function normaliseRoute(path) {
  if (!path || path === "/index.html") return "/";
  const clean = path.replace(/\.html$/, "");
  if (["/", "/login", "/register", "/student", "/admin"].includes(clean)) return clean;
  return "/";
}

function LandingPage({ navigate }) {
  return (
    <main className="landing-page">
      <section className="landing-card">
        <div className="hero">
          <div className="brand-pill">🔐 Secure Placement Management</div>
          <h1>Track student placements with confidence.</h1>
          <p>
            PlacementTrack helps students submit placement details while staff and administrators
            securely review, monitor and report on placement activity.
          </p>

          <div className="hero-actions">
            <button className="btn btn-primary" onClick={() => navigate("/login")}>Sign in</button>
            <button className="btn btn-secondary" onClick={() => navigate("/register")}>Student registration</button>
          </div>
        </div>

        <aside className="preview-panel">
          <div className="preview-top">
            <strong>Live Dashboard</strong>
            <div className="preview-dots"><span /><span /><span /></div>
          </div>

          <div className="preview-grid">
            <div className="preview-stat"><strong>24</strong><span>Total placements tracked</span></div>
            <div className="preview-stat"><strong>8</strong><span>Pending admin review</span></div>
            <div className="preview-stat"><strong>100%</strong><span>Role-based protected access</span></div>
          </div>
        </aside>
      </section>
    </main>
  );
}

function LoginPage({ navigate }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setAlert(null);

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password
        })
      });

      localStorage.setItem("token", data.token);
      setStoredUser(data.user);
      setAlert({ type: "success", message: "Login successful. Redirecting..." });

      setTimeout(() => {
        navigate(data.user.role === "admin" ? "/admin" : "/student");
      }, 450);
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <AuthVisual
        pill="PlacementTrack"
        title="Secure access for students and staff."
        text="Authentication is protected using JWT access tokens, password hashing, role-based access control, and backend validation."
      />

      <section className="auth-panel">
        <h2>Welcome back</h2>
        <p className="subtitle">Sign in to manage your placement records.</p>

        <Alert alert={alert} />

        <form onSubmit={handleSubmit}>
          <Input label="Email address" id="email" type="email" placeholder="student@example.com" value={form.email} onChange={(email) => setForm({ ...form, email })} />
          <Input label="Password" id="password" type="password" placeholder="Enter your password" value={form.password} onChange={(password) => setForm({ ...form, password })} />

          <div className="security-note">🔐 Your session uses token-based authentication and protected API requests.</div>

          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in securely"}
          </button>
        </form>

        <p className="subtitle auth-switch">
          New student? <button className="link-button" onClick={() => navigate("/register")}>Create an account</button>
        </p>
      </section>
    </main>
  );
}

function RegisterPage({ navigate }) {
  const [form, setForm] = useState({ first_name: "", last_name: "", student_id: "", email: "", password: "" });
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setAlert(null);

    try {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          student_id: form.student_id.trim(),
          student_number: form.student_id.trim(),
          email: form.email.trim(),
          password: form.password
        })
      });

      setAlert({ type: "success", message: data.message || "Account created successfully. Redirecting to login..." });
      setTimeout(() => navigate("/login"), 1000);
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <AuthVisual
        pill="Student Registration"
        title="Create your secure placement account."
        text="Student accounts can submit placement details, view status updates, and track progress through the approval process."
      />

      <section className="auth-panel">
        <h2>Create account</h2>
        <p className="subtitle">Register as a student to begin submitting placement details.</p>

        <Alert alert={alert} />

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <Input label="First name" id="first_name" value={form.first_name} onChange={(first_name) => setForm({ ...form, first_name })} />
            <Input label="Last name" id="last_name" value={form.last_name} onChange={(last_name) => setForm({ ...form, last_name })} />
          </div>
          <Input label="Student ID" id="student_id" placeholder="e.g. 23012345" value={form.student_id} onChange={(student_id) => setForm({ ...form, student_id })} />
          <Input label="University email" id="register_email" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
          <Input label="Password" id="register_password" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />

          <div className="security-note">🔐 Password must be at least 10 characters and include uppercase, lowercase, number, and special character.</div>

          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? "Creating account..." : "Create secure account"}
          </button>
        </form>

        <p className="subtitle auth-switch">
          Already registered? <button className="link-button" onClick={() => navigate("/login")}>Sign in</button>
        </p>
      </section>
    </main>
  );
}

function AuthVisual({ pill, title, text }) {
  return (
    <section className="auth-visual">
      <div>
        <div className="brand-pill">{pill}</div>
        <h1>{title}</h1>
      </div>
      <p>{text}</p>
    </section>
  );
}

function StudentDashboard({ navigate, logout }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [placements, setPlacements] = useState([]);
  const [messages, setMessages] = useState([]);
  const [securityFeatures, setSecurityFeatures] = useState([]);
  const [placementForm, setPlacementForm] = useState(blankStudentPlacement);
  const [messageForm, setMessageForm] = useState(blankStudentMessage);
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);

  const requireRole = useCallback(() => {
    const storedUser = getStoredUser();
    const token = localStorage.getItem("token");
    if (!token || !storedUser) {
      navigate("/login");
      return false;
    }
    if (storedUser.role !== "student") {
      window.alert("Access denied.");
      clearSession();
      navigate("/login");
      return false;
    }
    return true;
  }, [navigate]);

  const loadData = useCallback(async () => {
    if (!requireRole()) return;
    setLoading(true);
    try {
      const [me, placementData, messageData, securityData] = await Promise.all([
        apiRequest("/auth/me"),
        apiRequest("/student/placements"),
        apiRequest("/messages"),
        apiRequest("/security-centre")
      ]);
      setStoredUser(me.user);
      setUser(me.user);
      setPlacements(placementData);
      setMessages(messageData);
      setSecurityFeatures(securityData.features || []);
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  }, [requireRole]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => placementStats(placements), [placements]);

  async function createPlacement(event) {
    event.preventDefault();
    setAlert(null);
    try {
      const data = await apiRequest("/student/placements", {
        method: "POST",
        body: JSON.stringify({
          ...placementForm,
          role_title: placementForm.role
        })
      });
      setAlert({ type: "success", message: data.message || "Placement submitted successfully." });
      setPlacementForm(blankStudentPlacement);
      const placementData = await apiRequest("/student/placements");
      setPlacements(placementData);
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", message: error.message });
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    setAlert(null);
    try {
      const payload = {
        recipient_role: "admin",
        subject: messageForm.subject.trim(),
        body: messageForm.body.trim()
      };
      if (messageForm.placement_id) payload.placement_id = Number(messageForm.placement_id);

      const data = await apiRequest("/messages", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setAlert({ type: "success", message: data.message || "Message sent." });
      setMessageForm(blankStudentMessage);
      setMessages(await apiRequest("/messages"));
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", message: error.message });
    }
  }

  return (
    <DashboardLayout
      roleLabel="Student Portal"
      userChip={user ? `${user.first_name} ${user.last_name}` : "Student"}
      subtitle="Students can only view their own placement records and messages."
      navItems={[
        ["#", "Dashboard"],
        ["#submit", "Submit placement"],
        ["#placements", "My placements"],
        ["#messages", "Messages"],
        ["#profile", "Profile"],
        ["#security", "Security Centre"]
      ]}
      logout={logout}
      title="Student Dashboard"
      intro="Submit placements, track decisions and message placement staff."
    >
      <Alert alert={alert} />
      {loading && <div className="card loading-card">Loading dashboard...</div>}

      <StatsGrid stats={[
        ["Total submissions", stats.total],
        ["Pending", stats.pending],
        ["Approved", stats.approved],
        ["Rejected", stats.rejected]
      ]} />

      <section className="section-grid">
        <div id="submit" className="card">
          <h2 className="card-title">Submit placement</h2>
          <form onSubmit={createPlacement}>
            <Input label="Company name" id="company" placeholder="e.g. IBM, NHS, Deloitte" value={placementForm.company} onChange={(company) => setPlacementForm({ ...placementForm, company })} />
            <Input label="Placement role" id="role" placeholder="e.g. Cyber Security Analyst Intern" value={placementForm.role} onChange={(role) => setPlacementForm({ ...placementForm, role })} />
            <Input label="Location" id="location" placeholder="e.g. London, Remote" value={placementForm.location} onChange={(location) => setPlacementForm({ ...placementForm, location })} />
            <div className="form-row">
              <Input label="Start date" id="start" type="date" value={placementForm.start_date} onChange={(start_date) => setPlacementForm({ ...placementForm, start_date })} />
              <Input label="End date" id="end" type="date" value={placementForm.end_date} onChange={(end_date) => setPlacementForm({ ...placementForm, end_date })} required={false} />
            </div>
            <Input label="Supervisor name" id="supervisor_name" placeholder="e.g. Sarah Green" value={placementForm.supervisor_name} onChange={(supervisor_name) => setPlacementForm({ ...placementForm, supervisor_name })} required={false} />
            <Input label="Supervisor email" id="supervisor_email" type="email" placeholder="supervisor@example.com" value={placementForm.supervisor_email} onChange={(supervisor_email) => setPlacementForm({ ...placementForm, supervisor_email })} required={false} />
            <button className="btn btn-primary btn-full" type="submit">Submit for review</button>
          </form>
        </div>

        <div id="placements" className="card">
          <h2 className="card-title">My placements</h2>
          <StudentPlacementsTable placements={placements} />
        </div>
      </section>

      <section id="messages" className="section-grid spacing-top">
        <div className="card">
          <h2 className="card-title">Message admin / placement lead</h2>
          <p className="subtitle">Ask questions about upcoming placements, missing details or admin decisions.</p>
          <form onSubmit={sendMessage}>
            <div className="form-group">
              <label className="form-label" htmlFor="messagePlacement">Related placement</label>
              <select
                className="form-select"
                id="messagePlacement"
                value={messageForm.placement_id}
                onChange={(event) => setMessageForm({ ...messageForm, placement_id: event.target.value })}
              >
                <option value="">General placement question</option>
                {placements.map((placement) => (
                  <option key={placement.id} value={placement.id}>{placement.company} - {placement.role || placement.role_title}</option>
                ))}
              </select>
            </div>
            <Input label="Subject" id="messageSubject" placeholder="e.g. Placement start date query" value={messageForm.subject} onChange={(subject) => setMessageForm({ ...messageForm, subject })} />
            <TextArea label="Message" id="messageBody" placeholder="Write your message..." value={messageForm.body} onChange={(body) => setMessageForm({ ...messageForm, body })} />
            <button className="btn btn-primary btn-full" type="submit">Send message</button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">My messages</h2>
          <MessageList messages={messages} viewer="student" />
        </div>
      </section>

      <section id="profile" className="card spacing-top">
        <h2 className="card-title">Student profile</h2>
        <ProfileGrid user={user} />
      </section>

      <section id="security" className="card spacing-top">
        <h2 className="card-title">Security Centre</h2>
        <p className="subtitle">A simple overview of how PlacementTrack protects accounts, routes and data.</p>
        <SecurityGrid features={securityFeatures} />
      </section>
    </DashboardLayout>
  );
}

function AdminDashboard({ navigate, logout }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [placements, setPlacements] = useState([]);
  const [students, setStudents] = useState([]);
  const [messages, setMessages] = useState([]);
  const [securityFeatures, setSecurityFeatures] = useState([]);
  const [messageForm, setMessageForm] = useState(blankAdminMessage);
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);

  const requireRole = useCallback(() => {
    const storedUser = getStoredUser();
    const token = localStorage.getItem("token");
    if (!token || !storedUser) {
      navigate("/login");
      return false;
    }
    if (storedUser.role !== "admin") {
      window.alert("Access denied.");
      clearSession();
      navigate("/login");
      return false;
    }
    return true;
  }, [navigate]);

  const loadData = useCallback(async () => {
    if (!requireRole()) return;
    setLoading(true);
    try {
      const [me, placementData, studentData, messageData, securityData] = await Promise.all([
        apiRequest("/auth/me"),
        apiRequest("/admin/placements"),
        apiRequest("/admin/students"),
        apiRequest("/messages"),
        apiRequest("/security-centre")
      ]);
      setStoredUser(me.user);
      setUser(me.user);
      setPlacements(placementData);
      setStudents(studentData);
      setMessages(messageData);
      setSecurityFeatures(securityData.features || []);
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  }, [requireRole]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => placementStats(placements), [placements]);
  const completed = useMemo(() => placements.filter((p) => p.status === "completed").length, [placements]);

  async function updatePlacementStatus(id, status) {
    const decisionNote = window.prompt(`Add an admin decision note for this ${status} decision:`) || "";

    try {
      await apiRequest("/admin/update-status", {
        method: "POST",
        body: JSON.stringify({ id, status, decision_note: decisionNote })
      });
      setPlacements(await apiRequest("/admin/placements"));
      setAlert({ type: "success", message: `Placement status updated to ${status}.` });
    } catch (error) {
      console.error(error);
      window.alert(error.message);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    setAlert(null);

    if (!messageForm.recipient_id) {
      setAlert({ type: "error", message: "Choose a student recipient before sending." });
      return;
    }

    try {
      const data = await apiRequest("/messages", {
        method: "POST",
        body: JSON.stringify({
          recipient_id: Number(messageForm.recipient_id),
          subject: messageForm.subject.trim(),
          body: messageForm.body.trim()
        })
      });
      setAlert({ type: "success", message: data.message || "Message sent." });
      setMessageForm(blankAdminMessage);
      setMessages(await apiRequest("/messages"));
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", message: error.message });
    }
  }

  async function replyToStudent(studentId) {
    const reply = window.prompt("Write your reply to the student:");
    if (!reply) return;

    try {
      await apiRequest("/messages", {
        method: "POST",
        body: JSON.stringify({
          recipient_id: studentId,
          subject: "Re: Placement message",
          body: reply
        })
      });
      setMessages(await apiRequest("/messages"));
      setAlert({ type: "success", message: "Reply sent." });
    } catch (error) {
      console.error(error);
      window.alert(error.message);
    }
  }

  return (
    <DashboardLayout
      roleLabel="Admin Portal"
      userChip={user ? `${user.first_name} ${user.last_name}` : "Admin"}
      subtitle="Admin access is restricted by JWT claims and backend role checks."
      navItems={[
        ["#", "Dashboard"],
        ["#placements", "All placements"],
        ["#messages", "Messages"],
        ["#students", "Student directory"],
        ["#profile", "Profile"],
        ["#security", "Security Centre"]
      ]}
      logout={logout}
      title="Admin Dashboard"
      intro="Review placements, add decision notes and message students."
    >
      <Alert alert={alert} />
      {loading && <div className="card loading-card">Loading dashboard...</div>}

      <StatsGrid className="stats-grid-five" stats={[
        ["Total placements", stats.total],
        ["Pending review", stats.pending],
        ["Approved", stats.approved],
        ["Rejected", stats.rejected],
        ["Completed", completed]
      ]} />

      <section id="placements" className="card">
        <h2 className="card-title">Placement review queue</h2>
        <p className="subtitle">Use the decision buttons to approve, reject or complete a placement. Each decision can include an admin note.</p>
        <AdminPlacementsTable placements={placements} onDecision={updatePlacementStatus} />
      </section>

      <section id="messages" className="section-grid spacing-top">
        <div className="card">
          <h2 className="card-title">Message a student</h2>
          <p className="subtitle">Send updates, reminders or clarification requests to students.</p>
          <form onSubmit={sendMessage}>
            <div className="form-group">
              <label className="form-label" htmlFor="adminMessageRecipient">Student recipient</label>
              <select
                className="form-select"
                id="adminMessageRecipient"
                value={messageForm.recipient_id}
                onChange={(event) => setMessageForm({ ...messageForm, recipient_id: event.target.value })}
                required
              >
                <option value="">Select a student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>{student.first_name} {student.last_name} ({student.student_number || "N/A"})</option>
                ))}
              </select>
            </div>
            <Input label="Subject" id="adminMessageSubject" placeholder="e.g. Placement evidence required" value={messageForm.subject} onChange={(subject) => setMessageForm({ ...messageForm, subject })} />
            <TextArea label="Message" id="adminMessageBody" placeholder="Write your message..." value={messageForm.body} onChange={(body) => setMessageForm({ ...messageForm, body })} />
            <button className="btn btn-primary btn-full" type="submit">Send message</button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">Message queue</h2>
          <MessageList messages={messages} viewer="admin" onReply={replyToStudent} />
        </div>
      </section>

      <section id="students" className="card spacing-top">
        <h2 className="card-title">Student directory</h2>
        <StudentDirectory students={students} />
      </section>

      <section id="profile" className="card spacing-top">
        <h2 className="card-title">Admin profile</h2>
        <ProfileGrid user={user} />
      </section>

      <section id="security" className="card spacing-top">
        <h2 className="card-title">Security Centre</h2>
        <p className="subtitle">A simple overview of how PlacementTrack protects accounts, routes and data.</p>
        <SecurityGrid features={securityFeatures} />
      </section>
    </DashboardLayout>
  );
}

function DashboardLayout({ roleLabel, userChip, subtitle, navItems, logout, title, intro, children }) {
  return (
    <div className="page-shell">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">PT</div>
          <div className="logo-text">
            <strong>PlacementTrack</strong>
            <span>{roleLabel}</span>
          </div>
        </div>

        <nav className="nav">
          {navItems.map(([href, label], index) => (
            <a key={href + label} href={href} className={index === 0 ? "active" : undefined}>{label}</a>
          ))}
          <button onClick={logout}>Logout</button>
        </nav>

        <div className="sidebar-footer">🔐 {subtitle}</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
          <div className="user-chip">{userChip}</div>
        </header>
        {children}
      </main>
    </div>
  );
}

function StatsGrid({ stats, className = "" }) {
  return (
    <section className={`stats-grid ${className}`.trim()}>
      {stats.map(([label, value]) => (
        <div className="card stat-card" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </section>
  );
}

function StudentPlacementsTable({ placements }) {
  if (!placements.length) {
    return <div className="empty-state">No placements submitted yet.</div>;
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Company</th>
            <th>Role</th>
            <th>Location</th>
            <th>Start date</th>
            <th>End date</th>
            <th>Status</th>
            <th>Admin note</th>
          </tr>
        </thead>
        <tbody>
          {placements.map((placement) => (
            <tr key={placement.id}>
              <td>{placement.company}</td>
              <td>{placement.role || placement.role_title}</td>
              <td>{placement.location || "N/A"}</td>
              <td>{placement.start_date || ""}</td>
              <td>{placement.end_date || "N/A"}</td>
              <td><StatusBadge status={placement.status} /></td>
              <td>{placement.decision_note || "No admin note yet"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminPlacementsTable({ placements, onDecision }) {
  if (!placements.length) {
    return <div className="empty-state">No placement submissions found.</div>;
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Student ID</th>
            <th>Student</th>
            <th>Company</th>
            <th>Role</th>
            <th>Status</th>
            <th>Decision note</th>
            <th>Decision</th>
          </tr>
        </thead>
        <tbody>
          {placements.map((placement) => (
            <tr key={placement.id}>
              <td>{placement.student_number || placement.student_id}</td>
              <td>{placement.student_name || ""}</td>
              <td>{placement.company}</td>
              <td>{placement.role || placement.role_title}</td>
              <td><StatusBadge status={placement.status} /></td>
              <td>{placement.decision_note || "No note"}</td>
              <td>
                <div className="action-row">
                  <button className="btn btn-success small-btn" onClick={() => onDecision(placement.id, "approved")}>Approve</button>
                  <button className="btn btn-danger small-btn" onClick={() => onDecision(placement.id, "rejected")}>Reject</button>
                  <button className="btn btn-secondary small-btn" onClick={() => onDecision(placement.id, "completed")}>Complete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StudentDirectory({ students }) {
  if (!students.length) {
    return <div className="empty-state">No students found.</div>;
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Student ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Last login</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td>{student.student_number || "N/A"}</td>
              <td>{student.first_name} {student.last_name}</td>
              <td>{student.email}</td>
              <td>{student.last_login || "Not recorded"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MessageList({ messages, viewer, onReply }) {
  if (!messages.length) {
    return <div className="empty-state">No messages yet.</div>;
  }

  return (
    <div className="message-list">
      {messages.map((message) => (
        <article className="message-card" key={message.id}>
          <div className="message-meta">
            <strong>{message.subject}</strong>
            <span>{message.created_at || ""}</span>
          </div>
          <p>{message.body}</p>
          <small>
            From {message.sender_name || "Unknown"}{viewer === "admin" && message.sender_role ? ` (${message.sender_role})` : ""} {message.recipient_name ? `to ${message.recipient_name}` : "to Admin / Placement Lead"}{message.placement_company ? ` about ${message.placement_company}` : ""}
          </small>
          {viewer === "admin" && message.sender_role === "student" && onReply && (
            <button className="btn btn-secondary small-btn" onClick={() => onReply(message.sender_id)}>Quick reply</button>
          )}
        </article>
      ))}
    </div>
  );
}

function ProfileGrid({ user }) {
  if (!user) return <div className="empty-state">Profile unavailable.</div>;
  return (
    <div className="profile-grid">
      <ProfileItem label="Name" value={`${user.first_name} ${user.last_name}`} />
      <ProfileItem label="Email" value={user.email} />
      <ProfileItem label="Role" value={user.role} />
      <ProfileItem label="Student number" value={user.student_number || "N/A"} />
      <ProfileItem label="Account status" value={user.is_active ? "Active" : "Inactive"} />
      <ProfileItem label="Last login" value={user.last_login || "Not recorded"} />
    </div>
  );
}

function ProfileItem({ label, value }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

function SecurityGrid({ features }) {
  if (!features.length) {
    return <div className="security-feature"><h3>Security information unavailable</h3><p>Make sure the backend security centre route is available.</p></div>;
  }

  return (
    <div className="security-grid">
      {features.map((feature) => (
        <div className="security-feature" key={feature.title}>
          <h3>{feature.title}</h3>
          <p>{feature.description}</p>
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status = "pending" }) {
  const safeStatus = status || "pending";
  return <span className={`badge badge-${safeStatus}`}>{safeStatus}</span>;
}

function Alert({ alert }) {
  if (!alert) return null;
  return <div className={`alert alert-${alert.type === "success" ? "success" : "error"} visible-alert`}>{alert.message}</div>;
}

function Input({ label, id, value, onChange, type = "text", placeholder = "", required = true }) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>{label}</label>
      <input
        className="form-input"
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function TextArea({ label, id, value, onChange, placeholder = "", required = true }) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>{label}</label>
      <textarea
        className="form-textarea"
        id={id}
        rows="5"
        placeholder={placeholder}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function placementStats(placements) {
  return {
    total: placements.length,
    pending: placements.filter((p) => p.status === "pending").length,
    approved: placements.filter((p) => p.status === "approved" || p.status === "active").length,
    rejected: placements.filter((p) => p.status === "rejected").length
  };
}

export default App;
