"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bot, Lock, Mail, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password: password.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        router.push("/");
        router.refresh();
      } else {
        setError(data.error || "Invalid email or password.");
      }
    } catch (err) {
      console.error("Login request failed:", err);
      setError("Failed to connect to the authentication server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.1),transparent_40%),linear-gradient(135deg,#0c0c0e,#121216_50%,#09090b)] px-4 select-none font-sans">
      <Card className="w-full max-w-md border border-border/80 bg-zinc-950/60 dark:bg-zinc-950/40 backdrop-blur-xl p-8 rounded-2xl shadow-2xl shadow-teal-950/10 space-y-6">
        
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-teal-500 to-indigo-500 p-0.5 shadow-xl shadow-teal-500/10 overflow-hidden">
            <div className="flex h-full w-full items-center justify-center rounded-[13px] overflow-hidden bg-zinc-950">
              <img src="/caawiye_ai_logo.png" alt="Caawiye AI Logo" className="h-full w-full object-cover" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-teal-500"></span>
            </span>
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-teal-500 via-emerald-400 to-indigo-500 bg-clip-text text-transparent">
              Welcome Back
            </h1>
            <p className="text-xs text-muted-foreground">
              Log in to access your secure AI Agent workspace
            </p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 p-3 text-xs text-rose-400 text-center font-medium">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3.5">
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground/60" />
              <Input
                type="email"
                placeholder="Email address"
                className="pl-10 h-11 bg-zinc-900/60 border-zinc-800 text-zinc-200 placeholder-zinc-500 text-sm rounded-xl focus-visible:ring-teal-500 focus-visible:border-teal-500"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground/60" />
              <Input
                type="password"
                placeholder="Password"
                className="pl-10 h-11 bg-zinc-900/60 border-zinc-800 text-zinc-200 placeholder-zinc-500 text-sm rounded-xl focus-visible:ring-teal-500 focus-visible:border-teal-500"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-11 rounded-xl bg-teal-500 hover:bg-teal-600 text-zinc-950 font-bold text-sm shadow-md transition duration-200 cursor-pointer disabled:opacity-50"
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Signing in...
              </span>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>

        {/* Footer */}
        <div className="text-center pt-2">
          <p className="text-xs text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="text-teal-400 hover:text-teal-300 font-semibold transition"
            >
              Sign up
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
}
