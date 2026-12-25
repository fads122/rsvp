(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  let rows = [];
  let filter = "all";

  if (RSVP_API.isDemo) {
    $("demo-note").hidden = false;
    $("email-field").hidden = true;
    $("email").required = false;
  }

  async function load() {
    rows = (await RSVP_API.list()) || [];
    render();
  }

  function render() {
    const yes = rows.filter(r => r.attending === "Yes");
    $("s-yes").textContent = yes.length;
    $("s-no").textContent = rows.length - yes.length;
    $("s-guests").textContent = yes.reduce((n, r) => n + (Number(r.guests) || 0), 0);
    $("s-total").textContent = rows.length;

    const q = $("search").value.trim().toLowerCase();
    const visible = rows.filter(r =>
      (filter === "all" || r.attending === filter) &&
      (!q || [r.name, r.email, r.dietary, r.message].join(" ").toLowerCase().includes(q))
    );

    const frag = document.createDocumentFragment();
    for (const r of visible) {
      const tr = document.createElement("tr");
      const cell = (text, cls) => {
        const td = document.createElement("td");
        if (cls) td.className = cls;
        td.textContent = text ?? "";
        tr.appendChild(td);
        return td;
      };
      cell(r.name, "name");
      const pill = document.createElement("span");
      pill.className = "pill " + (r.attending === "Yes" ? "yes" : "no");
      pill.textContent = r.attending === "Yes" ? "Attending" : "Declined";
      cell("").appendChild(pill);
      cell(r.attending === "Yes" ? r.guests : "—");
      cell(r.email || "—");
      cell(r.dietary || "—");
      cell(r.message || "", "msg");
      cell(formatDate(r.created_at), "when");

      const del = document.createElement("button");
      del.type = "button";
      del.className = "row-delete";
      del.textContent = "Delete";
      del.setAttribute("aria-label", "Delete RSVP from " + (r.name || "guest"));
      del.addEventListener("click", () => removeRow(r));
      cell("").appendChild(del);

      frag.appendChild(tr);
    }
    $("rows").replaceChildren(frag);
    $("empty").hidden = visible.length > 0;
    $("empty").textContent = rows.length ? "No responses match your filter." : "No responses yet.";
  }

  async function removeRow(r) {
    if (!confirm(`Delete the RSVP from "${r.name}"? This can't be undone.`)) return;
    try {
      await RSVP_API.remove(r.id);
      rows = rows.filter(x => x.id !== r.id);
      render();
    } catch (err) {
      handleError(err, "Couldn't delete that RSVP.");
    }
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function exportCsv() {
    const head = ["Received", "Name", "Email", "Attending", "Guests", "Dietary", "Message"];
    const esc = (v) => {
      let s = String(v ?? "");
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [head.join(",")].concat(rows.map(r =>
      [r.created_at, r.name, r.email, r.attending, r.guests, r.dietary, r.message].map(esc).join(",")
    ));
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rsvp-responses-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function showDash(show) {
    document.body.classList.remove("checking");
    $("login").hidden = show;
    $("dash").hidden = !show;
  }

  function logout(message) {
    RSVP_API.logout().catch(() => {});
    rows = [];
    $("password").value = "";
    $("login-error").textContent = message || "";
    showDash(false);
  }

  // Lost access (logged out elsewhere / removed from admins) → back to login
  function handleError(err, fallback) {
    if (err instanceof RSVP_API.AuthError) logout("Please log in again.");
    else alert(fallback);
  }

  /* ---------- Events ---------- */
  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("login-error").textContent = "";
    $("login-btn").disabled = true;
    $("login-btn").textContent = "Checking…";
    try {
      await RSVP_API.login($("email").value.trim(), $("password").value);
      await load();
      showDash(true);
    } catch (err) {
      if (err instanceof RSVP_API.AuthError) {
        $("login-error").textContent =
          err.message === "NotAdmin" ? "This account isn't on the admin list." :
          err.message === "TooMany" ? "Too many attempts. Please wait a few minutes and try again." :
          "Incorrect email or password.";
      } else {
        $("login-error").textContent = "Couldn't reach the server. Please try again.";
      }
    } finally {
      $("login-btn").disabled = false;
      $("login-btn").textContent = "Enter";
    }
  });

  $("refresh-btn").addEventListener("click", async () => {
    const btn = $("refresh-btn");
    btn.disabled = true; btn.textContent = "Refreshing…";
    try { await load(); } catch (err) { handleError(err, "Couldn't refresh. Please try again."); }
    btn.disabled = false; btn.textContent = "Refresh";
  });

  $("export-btn").addEventListener("click", exportCsv);
  $("logout-btn").addEventListener("click", () => logout());
  $("search").addEventListener("input", render);

  document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => { t.classList.remove("active"); t.setAttribute("aria-selected", "false"); });
    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    filter = tab.dataset.filter;
    render();
  }));

  // Stay logged in (Firebase remembers the admin on this device until "Log out")
  RSVP_API.restore()
    .then((ok) => {
      if (!ok) { showDash(false); return; }
      return load().then(() => showDash(true));
    })
    .catch(() => { showDash(false); });
})();
