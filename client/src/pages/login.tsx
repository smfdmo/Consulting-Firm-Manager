import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Shield, LogIn, KeyRound, ArrowLeft } from "lucide-react";

export default function Login({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetResult, setResetResult] = useState<{ username: string; newPassword: string } | null>(null);
  const { toast } = useToast();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await apiRequest("POST", "/api/auth/login", { username: username.toLowerCase(), password });
      onLogin();
    } catch (err: any) {
      toast({ title: "Login failed", description: err.message || "Invalid credentials", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/forgot-password", { email: forgotEmail.toLowerCase() });
      const data = await res.json();
      setResetResult({ username: data.username, newPassword: data.newPassword });
      toast({ title: "Password reset successful" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "No account found with that email", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <CardTitle className="text-xl">Consulting Firm Manager</CardTitle>
          <p className="text-sm text-muted-foreground">Strategic Public Safety Solutions</p>
        </CardHeader>
        <CardContent>
          {showForgot ? (
            <div className="space-y-4">
              {resetResult ? (
                <div className="space-y-3">
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
                    <p className="font-medium">Your credentials have been reset:</p>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Username:</span>
                      <span className="font-mono font-semibold" data-testid="text-reset-username">{resetResult.username}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">New Password:</span>
                      <span className="font-mono font-semibold" data-testid="text-reset-password">{resetResult.newPassword}</span>
                    </div>
                    <p className="text-xs text-muted-foreground pt-1">Please save this password and use it to log in.</p>
                  </div>
                  <Button className="w-full" onClick={() => { setShowForgot(false); setResetResult(null); setUsername(resetResult.username); }} data-testid="button-back-to-login">
                    <LogIn className="w-4 h-4 mr-2" />Back to Login
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <p className="text-sm text-muted-foreground">Enter your email address to reset your password.</p>
                  <div>
                    <label className="text-sm font-medium">Email</label>
                    <Input
                      type="email"
                      placeholder="your@email.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required
                      data-testid="input-forgot-email"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading || !forgotEmail} data-testid="button-reset-password">
                    <KeyRound className="w-4 h-4 mr-2" />{loading ? "Resetting..." : "Reset Password"}
                  </Button>
                  <Button type="button" variant="ghost" className="w-full" onClick={() => setShowForgot(false)} data-testid="button-back-login">
                    <ArrowLeft className="w-4 h-4 mr-2" />Back to Login
                  </Button>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Username</label>
                <Input
                  placeholder="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  data-testid="input-username"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Password</label>
                <Input
                  type="password"
                  placeholder="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  data-testid="input-password"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading || !username || !password} data-testid="button-login">
                <LogIn className="w-4 h-4 mr-2" />{loading ? "Signing in..." : "Sign In"}
              </Button>
              <Button type="button" variant="link" className="w-full text-sm" onClick={() => setShowForgot(true)} data-testid="button-forgot-password">
                Forgot username or password?
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
