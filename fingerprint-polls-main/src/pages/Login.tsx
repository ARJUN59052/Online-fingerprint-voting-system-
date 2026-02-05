import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, AlertCircle, Fingerprint } from 'lucide-react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/lib/auth-context';
import { FingerprintScanner } from '@/components/ui/fingerprint-scanner';
import { verifyBiometric, isPlatformAuthenticatorAvailable } from '@/lib/webauthn';
import { useEffect } from 'react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [showBiometric, setShowBiometric] = useState(false);
  const navigate = useNavigate();
  const { signIn, profile } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    isPlatformAuthenticatorAvailable().then(setBiometricAvailable);
  }, []);

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    setError(null);

    const { error } = await signIn(data.email, data.password);

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    navigate('/dashboard');
  };

  const handleBiometricLogin = async () => {
    if (!profile?.biometric_credential_id) {
      setError('No biometric credentials found. Please login with email first.');
      return false;
    }

    const success = await verifyBiometric(profile.biometric_credential_id);
    if (success) {
      navigate('/dashboard');
    }
    return success;
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8 animate-fade-in">
          <div className="text-center">
            <Link to="/" className="inline-flex items-center gap-2 mb-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <Shield className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-display text-xl font-bold">SecureVote</span>
            </Link>
            <h1 className="font-display text-3xl font-bold">Welcome Back</h1>
            <p className="text-muted-foreground mt-2">
              Sign in to access your voting dashboard
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {biometricAvailable && showBiometric ? (
            <div className="space-y-6">
              <div className="flex justify-center py-8">
                <FingerprintScanner onScan={handleBiometricLogin} size="lg" />
              </div>
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => setShowBiometric(false)}
              >
                Use Email & Password Instead
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    className="pl-10"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    to="/forgot-password"
                    className="text-sm text-accent hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    className="pl-10"
                    {...register('password')}
                  />
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-accent hover:bg-accent/90"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>

              {biometricAvailable && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowBiometric(true)}
                >
                  <Fingerprint className="mr-2 h-4 w-4" />
                  Use Biometric Login
                </Button>
              )}
            </form>
          )}

          <p className="text-center text-sm text-muted-foreground">
            Don't have an account?{' '}
            <Link to="/register" className="text-accent hover:underline font-medium">
              Register to vote
            </Link>
          </p>
        </div>
      </div>

      {/* Right Panel - Visual */}
      <div className="hidden lg:flex flex-1 hero-gradient items-center justify-center p-8">
        <div className="max-w-md text-center text-primary-foreground space-y-6 animate-fade-in">
          <div className="w-32 h-32 mx-auto rounded-full bg-white/10 backdrop-blur flex items-center justify-center pulse-glow">
            <Fingerprint className="h-16 w-16 text-accent" />
          </div>
          <h2 className="font-display text-2xl font-bold">
            Secure Authentication
          </h2>
          <p className="text-primary-foreground/80">
            Your identity is protected with military-grade encryption and 
            biometric verification. Only you can cast your vote.
          </p>
          <div className="flex justify-center gap-4 pt-4">
            <div className="security-badge bg-white/10 border-white/20 text-white">
              <Lock className="h-3 w-3" />
              256-bit SSL
            </div>
            <div className="security-badge bg-white/10 border-white/20 text-white">
              <Shield className="h-3 w-3" />
              GDPR Compliant
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
