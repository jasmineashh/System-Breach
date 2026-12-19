export class AccountError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

export function createAccountApi(baseUrl, { fetchImpl = globalThis.fetch, signal } = {}) {
  const base = baseUrl.replace(/\/+$/, "");
  async function request(path, method = "GET", data) {
    let response;
    try {
      response = await fetchImpl(base + "/api/auth/" + path, {
        method, credentials: "include", cache: "no-store", signal,
        ...(data === undefined ? {} : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
      });
    } catch (error) {
      if (error.name === "AbortError") throw error;
      throw new AccountError("Can't reach the account server. Check the backend.");
    }
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      throw new AccountError(typeof result?.error === "string"
        ? result.error : "Account request failed. Please try again.", response.status);
    }
    if (!result) throw new AccountError("Invalid account server response.");
    return result;
  }

  async function profile(path, method, data) {
    const { user } = await request(path, method, data);
    if (typeof user?.id !== "string" || typeof user.username !== "string" ||
        typeof user.color !== "string" || typeof user.hat !== "string") {
      throw new AccountError("Invalid profile returned by server.");
    }
    // Never keep the email or private account fields in client state.
    return { id: user.id, username: user.username, color: user.color, hat: user.hat };
  }

  return {
    me: () => profile("me"),
    register: ({ username, email, password, confirmPassword }) =>
      profile("register", "POST", {username, email, password, confirmPassword}),
    login: ({ identifier, password }) => profile("login", "POST", {identifier, password}),
    saveAppearance: ({ color, hat }) => profile("profile", "PATCH", {color, hat}),
    logout: () => request("logout", "POST", {})
  };
}
