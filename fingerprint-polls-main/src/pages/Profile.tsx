import { useState } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  Fingerprint, 
  Shield,
  CheckCircle2,
  AlertCircle,
  Save
} from 'lucide-react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Layout } from '@/components/layout/Layout';
import { FingerprintScanner } from '@/components/ui/fingerprint-scanner';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/integrations/supabase/client';
import { enrollBiometric, isPlatformAuthenticatorAvailable } from '@/lib/webauthn';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

const profileSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().optional(),
  address: z.string().max(500).optional(),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile?.full_name || '',
      phone: profile?.phone || '',
      address: profile?.address || '',
    },
  });

  useEffect(() => {
    isPlatformAuthenticatorAvailable().then(setBiometricAvailable);
  }, []);

  const onSubmit = async (data: ProfileForm) => {
    if (!user) return;
    
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: data.full_name,
          phone: data.phone,
          address: data.address,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      await refreshProfile();
      toast({
        title: 'Profile Updated',
        description: 'Your profile has been saved successfully.',
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update profile.';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEnrollBiometric = async () => {
    if (!user || !profile) return false;

    setEnrolling(true);
    try {
      const credential = await enrollBiometric(
        user.id,
        profile.email,
        profile.full_name
      );

      if (credential) {
        const { error } = await supabase
          .from('profiles')
          .update({
            biometric_enrolled: true,
            biometric_credential_id: credential.credentialId,
          })
          .eq('user_id', user.id);

        if (error) throw error;

        await refreshProfile();
        toast({
          title: 'Biometric Enrolled',
          description: 'You can now use fingerprint authentication.',
        });
        return true;
      }
      return false;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Could not enroll biometric.';
      toast({
        title: 'Enrollment Failed',
        description: message,
        variant: 'destructive',
      });
      return false;
    } finally {
      setEnrolling(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'bg-success text-success-foreground';
      case 'pending':
        return 'bg-warning text-warning-foreground';
      case 'rejected':
      case 'suspended':
        return 'bg-destructive text-destructive-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Layout>
      <div className="container py-8 md:py-12">
        <div className="max-w-3xl mx-auto space-y-8">
          {/* Header */}
          <div>
            <h1 className="font-display text-3xl font-bold">Profile Settings</h1>
            <p className="text-muted-foreground mt-1">
              Manage your account information and security settings
            </p>
          </div>

          {/* Status Card */}
          <Card>
            <CardContent className="py-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-10 w-10 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-semibold">{profile?.full_name}</h2>
                    <Badge className={getStatusColor(profile?.status || 'pending')}>
                      {profile?.status || 'Pending'}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{profile?.email}</p>
                  {profile?.voter_id && (
                    <p className="text-sm font-mono text-accent">{profile.voter_id}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {profile?.biometric_enrolled ? (
                    <div className="flex items-center gap-2 text-success">
                      <Fingerprint className="h-5 w-5" />
                      <span className="text-sm font-medium">Biometric Active</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Fingerprint className="h-5 w-5" />
                      <span className="text-sm">Not Enrolled</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Biometric Enrollment */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Fingerprint className="h-5 w-5 text-accent" />
                Biometric Authentication
              </CardTitle>
              <CardDescription>
                Set up fingerprint or face recognition for faster, more secure login
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!biometricAvailable ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Biometric authentication is not available on this device. 
                    Try using a device with fingerprint or face recognition support.
                  </AlertDescription>
                </Alert>
              ) : profile?.biometric_enrolled ? (
                <div className="flex items-center gap-4 p-4 rounded-lg bg-success/10">
                  <CheckCircle2 className="h-8 w-8 text-success" />
                  <div>
                    <p className="font-medium text-success">Biometric Enrolled</p>
                    <p className="text-sm text-muted-foreground">
                      You can use fingerprint authentication to login and vote.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6">
                  <FingerprintScanner 
                    onScan={handleEnrollBiometric} 
                    size="lg"
                    isScanning={enrolling}
                  />
                  <p className="text-sm text-muted-foreground mt-4">
                    Tap the fingerprint icon to begin enrollment
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Profile Form */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                Update your personal details. Changes will be reflected across the platform.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="full_name"
                        className="pl-10"
                        {...register('full_name')}
                      />
                    </div>
                    {errors.full_name && (
                      <p className="text-sm text-destructive">{errors.full_name.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        value={profile?.email || ''}
                        disabled
                        className="pl-10 bg-muted"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Email cannot be changed
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        className="pl-10"
                        {...register('phone')}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dob">Date of Birth</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="dob"
                        value={profile?.date_of_birth || ''}
                        disabled
                        className="pl-10 bg-muted"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Textarea
                      id="address"
                      className="pl-10 min-h-[80px]"
                      placeholder="Enter your address..."
                      {...register('address')}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={!isDirty || saving}>
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Security Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-accent" />
                Security
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-border">
                  <div>
                    <p className="font-medium">Two-Factor Authentication</p>
                    <p className="text-sm text-muted-foreground">
                      Add an extra layer of security to your account
                    </p>
                  </div>
                  <Badge variant="outline">Coming Soon</Badge>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">Password</p>
                    <p className="text-sm text-muted-foreground">
                      Last changed: Never
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Change Password
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
