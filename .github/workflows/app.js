(() => {
  "use strict";

  const KEYS = {
    users: "jp_users",
    currentUserId: "jp_current_user_id",
    jobs: "jp_jobs",
  };

  function uid(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getUsers() {
    return loadJson(KEYS.users, []);
  }

  function setUsers(users) {
    saveJson(KEYS.users, users);
  }

  function getJobs() {
    return loadJson(KEYS.jobs, []);
  }

  function setJobs(jobs) {
    saveJson(KEYS.jobs, jobs);
  }

  function getCurrentUserId() {
    return localStorage.getItem(KEYS.currentUserId);
  }

  function setCurrentUserId(id) {
    if (!id) {
      localStorage.removeItem(KEYS.currentUserId);
      return;
    }
    localStorage.setItem(KEYS.currentUserId, id);
  }

  function getCurrentUser() {
    const id = getCurrentUserId();
    if (!id) return null;
    const users = getUsers();
    return users.find((u) => u.id === id) || null;
  }

  function getQueryParam(name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name);
  }

  function setMessage(el, text, kind) {
    if (!el) return;
    el.textContent = text;
    el.classList.remove("ok", "err");
    if (kind === "ok") el.classList.add("ok");
    if (kind === "err") el.classList.add("err");
    el.hidden = !text;
  }

  function requireAuth() {
    const user = getCurrentUser();
    if (user) return user;

    const next = encodeURIComponent(window.location.pathname.split("/").pop() || "index.html");
    window.location.href = `login.html?next=${next}`;
    return null;
  }

  function wireNav() {
    const page = document.body?.dataset?.page || "";

    const links = document.querySelectorAll("[data-nav] a");
    links.forEach((a) => {
      const target = a.getAttribute("href");
      if (!target) return;
      if (
        (page === "home" && target === "index.html") ||
        (page === "jobs" && target === "jobs.html") ||
        (page === "post" && target === "post-job.html") ||
        (page === "terms" && target === "terms.html") ||
        (page === "login" && target === "login.html") ||
        (page === "register" && target === "register.html")
      ) {
        a.classList.add("active");
      }
    });

    const authArea = document.querySelector("[data-auth-area]");
    if (!authArea) return;

    const user = getCurrentUser();
    authArea.innerHTML = "";

    if (user) {
      const pill = document.createElement("span");
      pill.className = "pill";
      pill.textContent = user.email;

      const logoutBtn = document.createElement("button");
      logoutBtn.className = "btn danger";
      logoutBtn.type = "button";
      logoutBtn.textContent = "Logout";
      logoutBtn.addEventListener("click", () => {
        setCurrentUserId(null);
        window.location.href = "index.html";
      });

      authArea.appendChild(pill);
      authArea.appendChild(logoutBtn);
    } else {
      const login = document.createElement("a");
      login.className = "btn secondary";
      login.href = "login.html";
      login.textContent = "Login";

      const register = document.createElement("a");
      register.className = "btn";
      register.href = "register.html";
      register.textContent = "Register";

      authArea.appendChild(login);
      authArea.appendChild(register);
    }
  }

  function initRegisterPage() {
    const form = document.querySelector("#registerForm");
    const msg = document.querySelector("#registerMessage");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      setMessage(msg, "", "");

      const name = (document.querySelector("#regName")?.value || "").trim();
      const email = (document.querySelector("#regEmail")?.value || "").trim().toLowerCase();
      const password = document.querySelector("#regPassword")?.value || "";
      const accept = !!document.querySelector("#regAccept")?.checked;

      if (!name || !email || !password) {
        setMessage(msg, "Please fill all fields.", "err");
        return;
      }

      if (password.length < 6) {
        setMessage(msg, "Password must be at least 6 characters.", "err");
        return;
      }

      if (!accept) {
        setMessage(msg, "You must accept the Terms & Conditions.", "err");
        return;
      }

      const users = getUsers();
      const exists = users.some((u) => u.email === email);
      if (exists) {
        setMessage(msg, "An account with this email already exists.", "err");
        return;
      }

      const user = {
        id: uid("u"),
        name,
        email,
        password,
        createdAt: new Date().toISOString(),
      };

      users.push(user);
      setUsers(users);
      setCurrentUserId(user.id);

      const next = getQueryParam("next") || "index.html";
      window.location.href = next;
    });
  }

  function initLoginPage() {
    const form = document.querySelector("#loginForm");
    const msg = document.querySelector("#loginMessage");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      setMessage(msg, "", "");

      const email = (document.querySelector("#loginEmail")?.value || "").trim().toLowerCase();
      const password = document.querySelector("#loginPassword")?.value || "";

      if (!email || !password) {
        setMessage(msg, "Please enter your email and password.", "err");
        return;
      }

      const users = getUsers();
      const user = users.find((u) => u.email === email && u.password === password);
      if (!user) {
        setMessage(msg, "Invalid email or password.", "err");
        return;
      }

      setCurrentUserId(user.id);

      const next = getQueryParam("next") || "index.html";
      window.location.href = next;
    });
  }

  function initPostJobPage() {
    const user = requireAuth();
    if (!user) return;

    const form = document.querySelector("#postJobForm");
    const msg = document.querySelector("#postJobMessage");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      setMessage(msg, "", "");

      const title = (document.querySelector("#jobTitle")?.value || "").trim();
      const company = (document.querySelector("#jobCompany")?.value || "").trim();
      const location = (document.querySelector("#jobLocation")?.value || "").trim();
      const type = document.querySelector("#jobType")?.value || "";
      const salary = (document.querySelector("#jobSalary")?.value || "").trim();
      const description = (document.querySelector("#jobDescription")?.value || "").trim();

      if (!title || !company || !location || !type || !description) {
        setMessage(msg, "Please fill all required fields.", "err");
        return;
      }

      const job = {
        id: uid("j"),
        title,
        company,
        location,
        type,
        salary,
        description,
        postedBy: user.id,
        postedByEmail: user.email,
        createdAt: new Date().toISOString(),
      };

      const jobs = getJobs();
      jobs.unshift(job);
      setJobs(jobs);

      form.reset();
      setMessage(msg, "Job posted successfully.", "ok");

      setTimeout(() => {
        window.location.href = "jobs.html";
      }, 600);
    });
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString();
    } catch {
      return "";
    }
  }

  function jobMatches(job, q) {
    if (!q) return true;
    const hay = `${job.title} ${job.company} ${job.location} ${job.type}`.toLowerCase();
    return hay.includes(q);
  }

  function renderJobs(listEl, jobs) {
    listEl.innerHTML = "";

    if (!jobs.length) {
      const empty = document.createElement("div");
      empty.className = "message";
      empty.textContent = "No jobs found.";
      listEl.appendChild(empty);
      return;
    }

    jobs.forEach((job) => {
      const card = document.createElement("div");
      card.className = "card";

      const body = document.createElement("div");
      body.className = "card-body";

      const title = document.createElement("h3");
      title.className = "card-title";
      title.textContent = job.title;

      const subtitle = document.createElement("p");
      subtitle.className = "card-subtitle";
      subtitle.textContent = `${job.company} • ${job.location}`;

      const meta = document.createElement("div");
      meta.className = "job-meta";

      const b1 = document.createElement("span");
      b1.className = "badge";
      b1.textContent = job.type;

      const b2 = document.createElement("span");
      b2.className = "badge";
      b2.textContent = job.salary ? `Salary: ${job.salary}` : "Salary: Not specified";

      const b3 = document.createElement("span");
      b3.className = "badge";
      b3.textContent = `Posted: ${formatDate(job.createdAt)}`;

      meta.appendChild(b1);
      meta.appendChild(b2);
      meta.appendChild(b3);

      const desc = document.createElement("p");
      desc.className = "small";
      desc.style.color = "var(--muted)";
      desc.style.marginTop = "12px";
      desc.textContent = job.description;

      body.appendChild(title);
      body.appendChild(subtitle);
      body.appendChild(meta);
      body.appendChild(desc);
      card.appendChild(body);
      listEl.appendChild(card);
    });
  }

  function initJobsPage() {
    const listEl = document.querySelector("#jobsList");
    const qEl = document.querySelector("#jobsQuery");
    const countEl = document.querySelector("#jobsCount");
    if (!listEl) return;

    function refresh() {
      const q = (qEl?.value || "").trim().toLowerCase();
      const jobs = getJobs();
      const filtered = jobs.filter((j) => jobMatches(j, q));
      if (countEl) countEl.textContent = String(filtered.length);
      renderJobs(listEl, filtered);
    }

    qEl?.addEventListener("input", refresh);
    refresh();
  }

  function initHomePage() {
    const statsJobs = document.querySelector("#statJobs");
    const statsUsers = document.querySelector("#statUsers");
    const getStartedCard = document.querySelector("#getStartedCard");

    if (statsJobs) statsJobs.textContent = String(getJobs().length);
    if (statsUsers) statsUsers.textContent = String(getUsers().length);

    if (getStartedCard) {
      getStartedCard.hidden = !!getCurrentUser();
    }

    const postBtn = document.querySelector("#ctaPostJob");
    if (postBtn) {
      postBtn.addEventListener("click", () => {
        const user = getCurrentUser();
        if (!user) {
          window.location.href = "login.html?next=post-job.html";
          return;
        }
        window.location.href = "post-job.html";
      });
    }
  }

  function init() {
    wireNav();

    const page = document.body?.dataset?.page || "";
    if (page === "register") initRegisterPage();
    if (page === "login") initLoginPage();
    if (page === "post") initPostJobPage();
    if (page === "jobs") initJobsPage();
    if (page === "home") initHomePage();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
