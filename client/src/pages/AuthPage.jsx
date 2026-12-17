import { useState } from "react";
import { apiRequest } from "../api/http.js";

function Brand({ inverted = false }) {
  return (
    <div className={`flex items-center gap-3 ${inverted ? "text-white" : "text-slate-950"}`}>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-lg font-bold text-white shadow-lg shadow-violet-900/20">
        T
      </span>
      <span className="text-xl font-bold tracking-tight">teamflow</span>
    </div>
  );
}

function TextField({ label, type = "text", value, onChange, autoComplete, required = true }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
      <input
        autoComplete={autoComplete}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
        onChange={onChange}
        required={required}
        type={type}
        value={value}
      />
    </label>
  );
}

export default function AuthPage({ mode, onAuthenticated, onModeChange, notice }) {
  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const path = isRegister ? "/auth/register" : "/auth/login";
      const payload = await apiRequest(path, {
        method: "POST",
        body: isRegister ? { name, email, password } : { email, password },
      });
      onAuthenticated(payload.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
      <section className="relative hidden overflow-hidden bg-slate-950 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -right-36 -top-32 h-[28rem] w-[28rem] rounded-full border border-white/10" />
        <div className="absolute -right-20 -top-16 h-80 w-80 rounded-full border border-violet-400/20" />
        <div className="absolute -bottom-40 -left-28 h-[30rem] w-[30rem] rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative">
          <Brand inverted />
        </div>
        <div className="relative max-w-xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-violet-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            A clearer way to move work forward
          </div>
          <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">
            Great work happens
            <span className="block text-violet-300">in sync.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
            Bring projects, people, and priorities together. Spend less time chasing updates and
            more time making progress.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {[
              ["01", "Plan with clarity"],
              ["02", "Share ownership"],
              ["03", "Make progress visible"],
            ].map(([number, text]) => (
              <div className="border-t border-white/15 pt-4" key={number}>
                <span className="text-xs font-semibold text-violet-300">{number}</span>
                <p className="mt-2 text-sm text-slate-200">{text}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-slate-500">Built for teams that keep things moving.</p>
      </section>

      <section className="flex min-h-screen flex-col px-6 py-7 sm:px-10 lg:px-14 xl:px-24">
        <div className="lg:hidden">
          <Brand />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <div className="mb-10 lg:hidden">
            <span className="text-sm font-semibold text-violet-600">Your team workspace</span>
          </div>
          <p className="text-sm font-semibold text-violet-600">
            {isRegister ? "GET STARTED" : "WELCOME BACK"}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            {isRegister ? "Create your account" : "Sign in to TeamFlow"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {isRegister
              ? "Set up your workspace and start making progress together."
              : "Pick up where your team left off."}
          </p>

          {(notice || error) && (
            <div
              className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
                error
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
              role="alert"
            >
              {error || notice}
            </div>
          )}

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            {isRegister && (
              <TextField
                autoComplete="name"
                label="Full name"
                onChange={(event) => setName(event.target.value)}
                value={name}
              />
            )}
            <TextField
              autoComplete="email"
              label="Email address"
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              value={email}
            />
            <TextField
              autoComplete={isRegister ? "new-password" : "current-password"}
              label="Password"
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              value={password}
            />
            {isRegister && (
              <p className="-mt-2 text-xs text-slate-500">Use at least 8 characters.</p>
            )}
            <button
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={submitting}
              type="submit"
            >
              {submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
              {!submitting && (
                <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
                  <path
                    d="M3.3 8h9.4m-3.8-3.8L12.7 8l-3.8 3.8"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                </svg>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            {isRegister ? "Already have an account?" : "New to TeamFlow?"}{" "}
            <button
              className="font-semibold text-violet-700 hover:text-violet-800"
              onClick={() => onModeChange(isRegister ? "login" : "register")}
              type="button"
            >
              {isRegister ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
        <p className="text-center text-xs text-slate-400">
          By continuing, you agree to use TeamFlow responsibly with your team.
        </p>
      </section>
    </main>
  );
}
