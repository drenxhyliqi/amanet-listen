"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Sparkles, Search, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { GradientBars } from "@/components/ui/gradient-bars-background";
import { Input } from "@/components/ui/input";
import { api, type User } from "@/lib/api";

const STEPS = [
  {
    icon: Search,
    title: "Find",
    text: "Spot the conversations worth joining.",
  },
  {
    icon: Sparkles,
    title: "Draft",
    text: "Get a thoughtful reply ready in seconds.",
  },
  {
    icon: UserCheck,
    title: "Approve",
    text: "You read and approve every reply yourself.",
  },
];

const FIELD =
  "h-12 rounded-lg border-tint/10 bg-tint/5 px-4 text-[15px] text-strong placeholder:text-subtle focus-visible:border-[#01F576] focus-visible:ring-[#01F576]/25 md:text-[15px]";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const login = useMutation({
    mutationFn: () =>
      api<User>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    onSuccess: (user) => {
      queryClient.setQueryData(["me"], user); // no need to refetch, we already have the user
      router.replace("/"); // so the back button doesn't return to the login page
    },
  });

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-page px-6 py-16 text-strong">
      <ThemeToggle className="absolute top-4 right-4 z-10" />

      {/* animated green bars along the bottom, kept faint so the text stays readable */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[45vh] opacity-20 dark:opacity-30"
      >
        <GradientBars numBars={15} />
      </div>

      <div className="relative w-full max-w-5xl space-y-10">
        <div className="space-y-6 text-center">
          <Logo preload className="mx-auto h-10 w-auto" />
          <div className="space-y-6">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl lg:whitespace-nowrap lg:text-7xl">
              Listen first.{" "}
              <span className="text-brand-text">Reply with care.</span>
            </h1>
            <p className="text-lg text-balance text-soft">
              The right conversations, answered like a person would.
            </p>
          </div>
        </div>

        <form
          className="mx-auto max-w-md space-y-5"
          onSubmit={(e) => {
            e.preventDefault(); // stop the browser reloading the page
            login.mutate();
          }}
        >
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-body">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={FIELD}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="text-sm font-medium text-body"
              >
                Password
              </label>
              {/* only for looks for now, there is no reset flow yet */}
              <button
                type="button"
                className="text-sm text-subtle transition-colors hover:text-brand-text"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Your password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${FIELD} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-subtle transition-colors hover:text-strong"
              >
                {showPassword ? (
                  <EyeOff className="size-[18px]" />
                ) : (
                  <Eye className="size-[18px]" />
                )}
              </button>
            </div>
          </div>

          {login.isError && (
            <p className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {login.error.message}
            </p>
          )}

          <button
            type="submit"
            disabled={login.isPending}
            className="h-12 w-full rounded-lg bg-strong text-[15px] font-medium text-page transition-colors hover:bg-[#01F576] hover:text-zinc-950 disabled:opacity-60"
          >
            {login.isPending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>

      <ul className="relative mt-16 grid w-full max-w-3xl grid-cols-3 gap-3 text-center sm:gap-10">
        {STEPS.map((step) => (
          <li key={step.title} className="flex flex-col items-center gap-2 sm:gap-3">
            <step.icon className="size-6 text-brand-text sm:size-7" strokeWidth={1.75} />
            <div>
              <p className="text-base font-medium sm:text-lg">{step.title}</p>
              <p className="hidden text-base text-soft sm:block">{step.text}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="relative mt-16 text-xs text-subtle">
        Public data and official APIs only.
      </p>
    </main>
  );
}
