/**
 * Extension popup — login + import status
 */

import { AuthStatusResponse, ImportStatusResponse } from "../shared/types";

// ── DOM elements ──
const loginSection = document.getElementById("login-section")!;
const loggedInSection = document.getElementById("loggedin-section")!;
const userEmail = document.getElementById("user-email")!;
const emailInput = document.getElementById("email") as HTMLInputElement;
const passwordInput = document.getElementById("password") as HTMLInputElement;
const loginBtn = document.getElementById("login-btn")!;
const logoutBtn = document.getElementById("logout-btn")!;
const loginError = document.getElementById("login-error")!;
const importStatus = document.getElementById("import-status")!;
const helpSection = document.getElementById("help-section")!;

// ── Check auth on popup open ──
async function checkAuth(): Promise<void> {
  const response: AuthStatusResponse = await chrome.runtime.sendMessage({
    type: "AUTH_STATUS",
  });

  if (response.isLoggedIn) {
    showLoggedIn(response.email || "");
  } else {
    showLogin();
  }
}

function showLogin(): void {
  loginSection.style.display = "block";
  loggedInSection.style.display = "none";
}

function showLoggedIn(email: string): void {
  loginSection.style.display = "none";
  loggedInSection.style.display = "block";
  userEmail.textContent = email;
  checkImportStatus();
}

// ── Login ──
loginBtn.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    loginError.textContent = "Please enter email and password";
    loginError.style.display = "block";
    return;
  }

  loginBtn.textContent = "Signing in...";
  loginBtn.setAttribute("disabled", "true");
  loginError.style.display = "none";

  const response = await chrome.runtime.sendMessage({
    type: "AUTH_LOGIN",
    email,
    password,
  });

  if (response.success) {
    showLoggedIn(email);
  } else {
    loginError.textContent = response.error || "Login failed";
    loginError.style.display = "block";
    loginBtn.textContent = "Sign In";
    loginBtn.removeAttribute("disabled");
  }
});

// Enter key to login
passwordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") loginBtn.click();
});

// ── Logout ──
logoutBtn.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "AUTH_LOGOUT" });
  showLogin();
});

// ── Import status ──
async function checkImportStatus(): Promise<void> {
  const response: ImportStatusResponse = await chrome.runtime.sendMessage({
    type: "IMPORT_STATUS",
  });

  if (response.isImporting) {
    const p = response.progress!;
    importStatus.innerHTML = `
      <div class="status-card importing">
        <div class="status-icon">⏳</div>
        <div class="status-text">
          <strong>${p.phase}</strong>
          <span>${p.current} / ${p.total}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${(p.current / p.total) * 100}%"></div>
        </div>
      </div>
    `;
    // Poll every second while importing
    setTimeout(checkImportStatus, 1000);
  } else if (response.lastResult) {
    const r = response.lastResult;
    importStatus.innerHTML = `
      <div class="status-card success">
        <div class="status-icon">✅</div>
        <div class="status-text">
          <strong>Last Import</strong>
          <span>${r.imported} new · ${r.merged} updated · ${r.skipped} skipped</span>
          ${r.errors.length > 0 ? `<span class="error-count">${r.errors.length} errors</span>` : ""}
        </div>
      </div>
    `;
  } else {
    importStatus.innerHTML = `
      <div class="status-card idle">
        <div class="status-icon">📦</div>
        <div class="status-text">
          <strong>Ready to import</strong>
          <span>Visit walmart.com/account/wm/orders to get started</span>
        </div>
      </div>
    `;
  }
}

// ── Initialize ──
checkAuth();
