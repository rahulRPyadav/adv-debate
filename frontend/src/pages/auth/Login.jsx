import { useState } from "react";

import {
  Navigate,
  useNavigate,
} from "react-router-dom";

import {
  MessagesSquare,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";

export default function Login() {
  const navigate = useNavigate();
  const { user, login, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!email.trim() || !password) {
      toast.error("Please enter email and password");
      return;
    }

    try {
      setLoading(true);

      const loggedInUser = await login(email, password);

      toast.success("Login successful");

      navigate(
        loggedInUser.role === "admin"
          ? "/admin/dashboard"
          : "/student/dashboard",
        { replace: true }
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to connect to server"
      );
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoaderCircle
          className="animate-spin text-primary"
          size={36}
        />
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={
          user.role === "admin"
            ? "/admin/dashboard"
            : "/student/dashboard"
        }
        replace
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">

      {/* Header */}
      <header className="flex items-center gap-3 px-6 py-6 md:px-12">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
          <MessagesSquare size={22} />
        </div>

        <div>
          <h1 className="text-lg font-bold text-heading">
            RP DebateHub
          </h1>

          <p className="text-xs text-muted">
            Debate. Learn. Improve.
          </p>
        </div>
      </header>

      {/* Login Card */}
      <main className="flex flex-1 items-center justify-center px-5 py-10">

        <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-7 shadow-sm sm:p-10">

          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f8eee7] text-primary">
            <LockKeyhole size={26} />
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-heading">
            Welcome back
          </h2>

          <p className="mt-2 text-sm text-muted">
            Sign in to your DebateHub account.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5"
          >

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  required
                  className="w-full rounded-xl border border-border bg-white py-3.5 pl-12 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                  id="password"
                  type={
                    showPassword ? "text" : "password"
                  }
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  required
                  className="w-full rounded-xl border border-border bg-white py-3.5 pl-12 pr-12 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={18} />
                </>
              )}
            </button>

          </form>

          <div className="mt-7 border-t border-border pt-6 text-center">
            <p className="text-xs leading-relaxed text-muted">
              Don't have an account?
              <br />
              Contact your administrator.
            </p>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-6 text-center text-xs text-muted">
        © {new Date().getFullYear()} RP DebateHub.
        All rights reserved.
      </footer>

    </div>
  );
}