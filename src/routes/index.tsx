import React, { useState } from "react";
import { createRoute, Link, useNavigate } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { ShieldCheck, Activity, Award } from "lucide-react";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("captain@coverdrive.cricket");
  const [password, setPassword] = useState("cap1234");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setNotification("Authenticating scorer credentials...");
    setTimeout(() => {
      navigate({ to: "/dashboard" });
    }, 800);
  };

  const handleGoogleSignIn = () => {
    setIsSubmitting(true);
    setNotification("Connecting with Google Account...");
    setTimeout(() => {
      navigate({ to: "/dashboard" });
    }, 800);
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand / visual side */}
      <section className="stat-grain relative hidden overflow-hidden bg-field p-12 lg:flex lg:flex-col lg:justify-between">
        {/* Subtle pitch lines watermark overlay */}
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#84cc16_1px,transparent_1px)] [background-size:24px_24px]" />

        <div className="relative z-10 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-lime-gradient font-display text-xl text-primary-foreground shadow-glow">
            CD
          </span>
          <span className="font-display text-2xl tracking-widest text-foreground">
            COVERDRIVE
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs uppercase tracking-wider mb-6">
            <Activity className="size-3.5" /> Next-Gen Cricket Analytics
          </div>
          <p className="font-display text-6xl leading-[0.95] text-foreground xl:text-7xl">
            EVERY BALL.
            <br />
            <span className="text-primary">EVERY MATCH.</span>
            <br />
            ONE PLACE.
          </p>
          <p className="mt-6 text-base text-muted-foreground leading-relaxed">
            Upload scorecards, ball-by-ball CSVs and player stats, then track how your
            side performs across the season.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[
            { k: "1,248", v: "Matches logged", icon: ShieldCheck },
            { k: "96k", v: "Balls tracked", icon: Activity },
            { k: "312", v: "Players", icon: Award },
          ].map((s) => (
            <div
              key={s.v}
              className="group rounded-lg border border-border/70 bg-card/50 p-4 backdrop-blur-sm hover:border-primary/50 transition-all duration-300"
            >
              <p className="font-display text-3xl text-primary group-hover:scale-105 transition-transform duration-200">{s.k}</p>
              <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
                {s.v}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Form side */}
      <section className="flex items-center justify-center px-6 py-16 relative" style={{ background: 'linear-gradient(160deg, #020a06 0%, #030d07 40%, #040f09 70%, #020806 100%)' }}>
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid size-9 place-items-center rounded-full bg-lime-gradient font-display text-lg text-primary-foreground shadow-glow">
              CD
            </span>
            <span className="font-display text-xl tracking-widest">COVERDRIVE</span>
          </div>

          <h1 className="font-display text-4xl tracking-wide">WELCOME BACK</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to upload and review your match data.
          </p>

          {notification && (
            <div className="mt-4 p-3 rounded bg-primary/10 border border-primary/30 text-xs text-primary animate-pulse">
              {notification}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs uppercase tracking-widest">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="scorer@club.com"
                className="h-11 bg-card"
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs uppercase tracking-widest">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() => alert("Password reset link sent to your registered email.")}
                  className="text-xs text-primary hover:underline bg-transparent border-0 p-0 cursor-pointer"
                >
                  Forgot?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 bg-card"
                required
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox id="remember" defaultChecked />
              <Label htmlFor="remember" className="text-sm font-normal text-muted-foreground">
                Keep me signed in
              </Label>
            </div>

            <Button
              asChild
              type="button"
              className="h-11 w-full bg-lime-gradient font-display text-lg tracking-widest text-primary-foreground shadow-glow hover:opacity-90"
            >
              <Link to="/dashboard">TAKE GUARD</Link>
            </Button>
          </form>

          <div className="my-7 flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs uppercase tracking-widest text-muted-foreground">
              or
            </span>
            <Separator className="flex-1" />
          </div>

          <Button
            variant="outline"
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="h-11 w-full bg-card hover:bg-muted flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
              />
              <path
                fill="#FBBC05"
                d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15s.7 5.3 1.9 7.7l3.7-2.9c-.6-1.5-1-3.2-1-5z"
              />
              <path
                fill="#34A853"
                d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"
              />
            </svg>
            Continue with Google
          </Button>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            New to CoverDrive?{" "}
            <button
              type="button"
              onClick={() => alert("Registration feature coming soon! You can sign in using demo credentials.")}
              className="text-primary hover:underline font-semibold bg-transparent border-0 cursor-pointer"
            >
              Create an account
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
