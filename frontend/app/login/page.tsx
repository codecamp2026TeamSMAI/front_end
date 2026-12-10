"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, PageSpinner } from "@/components/ui";
import { ApiError } from "@/lib/api/client";
import { ROLE_HOME, useAuth } from "@/lib/auth/AuthContext";

interface FieldErrors {
  username?: string;
  password?: string;
}

const INVALID_CREDENTIALS = "Nieprawidłowy login lub hasło.";

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already logged in (or just logged in): go to the role's home page.
  useEffect(() => {
    if (!loading && user) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [loading, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors: FieldErrors = {};
    if (!username.trim()) errors.username = "Podaj login.";
    if (!password) errors.password = "Podaj hasło.";
    setFieldErrors(errors);
    if (errors.username || errors.password) return;

    setSubmitting(true);
    try {
      await login(username.trim(), password);
      // Redirect happens in the effect above once `user` is set.
    } catch (error) {
      if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
        setFormError(INVALID_CREDENTIALS);
      } else if (error instanceof ApiError) {
        setFormError(error.detail);
      } else {
        setFormError("Nie udało się zalogować. Spróbuj ponownie.");
      }
      setSubmitting(false);
    }
  }

  if (loading || user) {
    return <PageSpinner label="Ładowanie…" />;
  }

  const inputClass =
    "mt-1 block w-full rounded-xl border bg-white px-3 py-2.5 text-base focus:outline-2 focus:outline-forest";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <h1 className="text-center font-display text-3xl font-bold text-forest">Sport po dzwonku</h1>
      <p className="mt-1 text-center text-sm text-muted">Zaloguj się, aby kontynuować</p>

      <Card className="mt-6">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div>
            <label htmlFor="username" className="text-sm font-semibold">
              Login
            </label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-invalid={fieldErrors.username ? true : undefined}
              aria-describedby={fieldErrors.username ? "username-error" : undefined}
              className={`${inputClass} ${fieldErrors.username ? "border-red-500" : "border-line"}`}
            />
            {fieldErrors.username && (
              <p id="username-error" className="mt-1 text-sm text-red-700">
                {fieldErrors.username}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="text-sm font-semibold">
              Hasło
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
              className={`${inputClass} ${fieldErrors.password ? "border-red-500" : "border-line"}`}
            />
            {fieldErrors.password && (
              <p id="password-error" className="mt-1 text-sm text-red-700">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {formError && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
              {formError}
            </p>
          )}

          <Button type="submit" loading={submitting} fullWidth>
            Zaloguj się
          </Button>
        </form>
      </Card>
    </main>
  );
}
