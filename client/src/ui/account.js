import "./account.css";
import { createAccountApi } from "./accountApi.js";

export function createAccount({ home, baseUrl, onChange, onRecords }) {
  const controller = new AbortController();
  const api = createAccountApi(baseUrl, { signal: controller.signal });
  let user = null, busy = false, destroyed = false, mode = "login";
  let status = "Checking account…";
  const actions = [...home.querySelectorAll(
    '[data-action="host"],[data-action="join"],[data-action="customize"]'
  )];

  const bar = document.createElement("div");
  bar.className = "sb-account-bar";
  bar.innerHTML = '<span class="sb-account-status" role="status"></span><button type="button" class="sb-records-action" hidden>Records</button><button type="button" class="sb-account-action">Sign in</button>';
  home.append(bar);
  const statusNode = bar.querySelector(".sb-account-status");
  const accountButton = bar.querySelector(".sb-account-action");
  const recordsButton=bar.querySelector(".sb-records-action");
  recordsButton.onclick=()=>{if(user&&!busy)onRecords?.();};

  const dialog = document.createElement("dialog");
  dialog.className = "sb-auth-dialog";
  dialog.setAttribute("aria-labelledby", "sb-auth-title");
  dialog.innerHTML = `
    <div class="sb-auth-heading">
      <div><span class="sb-auth-station">CLOUD STATION 01</span>
      <h2 id="sb-auth-title">Crew access</h2></div>
      <button class="sb-auth-close" type="button" aria-label="Close sign in">×</button>
    </div>
    <div class="sb-auth-tabs">
      <button type="button" data-mode="login">Sign in</button>
      <button type="button" data-mode="register">Create account</button>
    </div>
    <form class="sb-auth-form">
      <div class="sb-auth-fields"></div>
      <p class="sb-auth-message" role="alert"></p>
      <button type="submit" class="sb-auth-submit">Sign in</button>
    </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector("form");
  const fields = dialog.querySelector(".sb-auth-fields");
  const feedback = dialog.querySelector(".sb-auth-message");
  const submit = dialog.querySelector(".sb-auth-submit");

  function render() {
    if (destroyed) return;
    statusNode.textContent = user ? user.username : status;
    accountButton.textContent = user ? "Log out" : "Sign in";
    accountButton.disabled = busy;
    recordsButton.hidden=!user;recordsButton.disabled=busy;
    for (const button of actions) {
      button.disabled = busy || !user;
      button.title = !user ? "Sign in to continue" : "";
    }
    dialog.querySelectorAll("button, input").forEach(el => { el.disabled = busy; });
  }

  function setUser(next) {
    if (destroyed) return;
    user = next;
    status = "Not signed in";
    onChange?.(user);
    render();
  }

  function start() {
    if (destroyed || busy) return false;
    busy = true;
    render();
    return true;
  }
  function finish() {
    busy = false;
    render();
  }

  function setMode(next) {
    if (busy || destroyed) return;
    mode = next;
    dialog.querySelectorAll("[data-mode]").forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
    feedback.textContent = "";
    fields.innerHTML = mode === "login" ? `
      <label>Username or email<input name="identifier" required maxlength="254" autocomplete="username"></label>
      <label>Password<input name="password" type="password" required autocomplete="current-password"></label>` : `
      <label>Username<input name="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+" autocomplete="username"></label>
      <small>3–20 letters, numbers or underscores.</small>
      <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
      <label>Password<input name="password" type="password" required minlength="12" autocomplete="new-password"></label>
      <small>At least 12 characters.</small>
      <label>Confirm password<input name="confirmPassword" type="password" required minlength="12" autocomplete="new-password"></label>`;
    submit.textContent = mode === "login" ? "Sign in" : "Create account";
    if (dialog.open) fields.querySelector("input")?.focus();
  }

  function open() {
    if (destroyed || busy || user || dialog.open) return;
    setMode("login");
    dialog.showModal();
    fields.querySelector("input")?.focus();
  }
  function close() {
    if (busy) return;
    dialog.close();
    form.reset();
  }
  dialog.querySelector(".sb-auth-close").onclick = close;
  dialog.addEventListener("cancel", e => { e.preventDefault(); close(); });
  dialog.querySelectorAll("[data-mode]").forEach(button => {
    button.onclick = () => setMode(button.dataset.mode);
  });

  form.onsubmit = async e => {
    e.preventDefault();
    // Capture fields before disabling the form.
    const data = Object.fromEntries(new FormData(form));
    if (mode === "register" && data.password !== data.confirmPassword) {
      feedback.textContent = "Passwords do not match.";
      return;
    }
    if (!start()) return;
    feedback.textContent = "Connecting…";
    try {
      const next = await (mode === "login" ? api.login(data) : api.register(data));
      if (destroyed) return;
      setUser(next);
      form.reset();
      dialog.close();
    } catch (error) {
      if (!destroyed) feedback.textContent = error.message;
    } finally { finish(); }
  };

  async function refresh() {
    if (!start()) return false;
    try {
      setUser(await api.me());
      return !destroyed && Boolean(user);
    } catch (error) {
      if (destroyed) return false;
      setUser(null);
      if (error.status !== 401) status = error.message;
      return false;
    } finally { finish(); }
  }

  async function logout() {
    if (!user || !start()) return;
    try {
      await api.logout();
      setUser(null);
    } catch (error) {
      if (!destroyed) home.dispatchEvent(new CustomEvent("sb-account-error", {
        detail: error.message
      }));
    } finally { finish(); }
  }

  async function saveAppearance(character) {
    if (!user || !start()) throw new Error("Sign in before saving your character.");
    try {
      const next = await api.saveAppearance(character);
      if (destroyed) throw new Error("Account screen was closed.");
      setUser(next);
      return { name: next.username, color: next.color, hat: next.hat };
    } catch (error) {
      if (error.status === 401) setUser(null);
      throw error;
    } finally { finish(); }
  }

  accountButton.onclick = () => user ? logout() : open();
  setMode("login");
  render();

  return {
    refresh, open, saveAppearance, isSignedIn: () => Boolean(user),
    destroy() {
      destroyed = true;
      controller.abort();
      dialog.remove();
      bar.remove();
    }
  };
}
