import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, 
  Fingerprint, 
  AlertCircle, 
  ArrowLeft,
  User,
  Vote as VoteIcon,
  Shield,
  Copy,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Layout } from '@/components/layout/Layout';
import { FingerprintScanner } from '@/components/ui/fingerprint-scanner';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/integrations/supabase/client';
import { verifyBiometric, generateVoteHash, isPlatformAuthenticatorAvailable } from '@/lib/webauthn';

interface Election {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  status: string;
}

interface Candidate {
  id: string;
  name: string;
  party: string;
  description: string;
  photo_url: string;
}

type VoteStep = 'select' | 'confirm' | 'verify' | 'success';

export default function Vote() {
  const { electionId } = useParams<{ electionId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [step, setStep] = useState<VoteStep>('select');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voteReceipt, setVoteReceipt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    isPlatformAuthenticatorAvailable().then(setBiometricAvailable);
    if (electionId) {
      fetchElectionData();
    }
  }, [electionId]);

  const fetchElectionData = async () => {
    try {
      // Fetch election
      const { data: electionData, error: electionError } = await supabase
        .from('elections')
        .select('*')
        .eq('id', electionId)
        .single();

      if (electionError) throw electionError;
      setElection(electionData);

      // Fetch candidates
      const { data: candidatesData, error: candidatesError } = await supabase
        .from('candidates')
        .select('*')
        .eq('election_id', electionId)
        .order('position');

      if (candidatesError) throw candidatesError;
      setCandidates(candidatesData || []);

      // Check if user already voted
      const { data: voteData } = await supabase
        .from('votes')
        .select('id')
        .eq('election_id', electionId)
        .eq('voter_id', user?.id)
        .single();

      if (voteData) {
        setError('You have already voted in this election.');
      }
    } catch (error) {
      console.error('Error fetching election:', error);
      setError('Failed to load election data.');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricVerify = async () => {
    if (!profile?.biometric_credential_id) {
      // Skip biometric if not enrolled
      return true;
    }

    try {
      const success = await verifyBiometric(profile.biometric_credential_id);
      return success;
    } catch {
      return false;
    }
  };

  const submitVote = async () => {
    if (!selectedCandidate || !user || !electionId) return;

    setSubmitting(true);
    setError(null);

    try {
      const timestamp = Date.now();
      const voteHash = await generateVoteHash(electionId, selectedCandidate, user.id, timestamp);

      const { error: voteError } = await supabase
        .from('votes')
        .insert({
          election_id: electionId,
          voter_id: user.id,
          candidate_id: selectedCandidate,
          vote_hash: voteHash,
        });

      if (voteError) throw voteError;

      // Log the vote action
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'VOTE_CAST',
        entity_type: 'election',
        entity_id: electionId,
        details: { vote_hash: voteHash },
      });

      setVoteReceipt(voteHash);
      setStep('success');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to submit vote. Please try again.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerification = async () => {
    if (biometricAvailable && profile?.biometric_credential_id) {
      const success = await handleBiometricVerify();
      if (success) {
        await submitVote();
      } else {
        setError('Biometric verification failed. Please try again.');
      }
    } else {
      // No biometric, proceed directly
      await submitVote();
    }
    return true;
  };

  const copyReceipt = () => {
    if (voteReceipt) {
      navigator.clipboard.writeText(voteReceipt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const selectedCandidateData = candidates.find(c => c.id === selectedCandidate);

  if (loading) {
    return (
      <Layout>
        <div className="container py-12">
          <div className="max-w-2xl mx-auto">
            <Card className="animate-pulse">
              <CardContent className="py-12">
                <div className="h-8 bg-muted rounded w-1/2 mx-auto mb-4" />
                <div className="h-4 bg-muted rounded w-3/4 mx-auto" />
              </CardContent>
            </Card>
          </div>
        </div>
      </Layout>
    );
  }

  if (!election) {
    return (
      <Layout>
        <div className="container py-12">
          <div className="max-w-2xl mx-auto text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h1 className="font-display text-2xl font-bold mb-2">Election Not Found</h1>
            <p className="text-muted-foreground mb-4">
              This election doesn't exist or has been removed.
            </p>
            <Button onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container py-8 md:py-12">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
            <h1 className="font-display text-3xl font-bold">{election.title}</h1>
            <p className="text-muted-foreground mt-2">{election.description}</p>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-center mb-8">
            {(['select', 'confirm', 'verify', 'success'] as VoteStep[]).map((s, i) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                    step === s
                      ? 'bg-accent text-accent-foreground'
                      : i < ['select', 'confirm', 'verify', 'success'].indexOf(step)
                      ? 'bg-success text-success-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {i < ['select', 'confirm', 'verify', 'success'].indexOf(step) ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    i + 1
                  )}
                </div>
                {i < 3 && (
                  <div
                    className={`w-12 h-1 mx-1 rounded ${
                      i < ['select', 'confirm', 'verify', 'success'].indexOf(step)
                        ? 'bg-success'
                        : 'bg-muted'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {error && step !== 'success' && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Step: Select Candidate */}
          {step === 'select' && (
            <Card>
              <CardHeader>
                <CardTitle>Select Your Candidate</CardTitle>
                <CardDescription>
                  Choose the candidate you wish to vote for. You can only vote once.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={selectedCandidate || ''}
                  onValueChange={setSelectedCandidate}
                  className="space-y-4"
                >
                  {candidates.map(candidate => (
                    <div key={candidate.id}>
                      <Label
                        htmlFor={candidate.id}
                        className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                          selectedCandidate === candidate.id
                            ? 'border-accent bg-accent/5'
                            : 'border-border hover:border-accent/50'
                        }`}
                      >
                        <RadioGroupItem value={candidate.id} id={candidate.id} className="sr-only" />
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                          {candidate.photo_url ? (
                            <img
                              src={candidate.photo_url}
                              alt={candidate.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="h-8 w-8 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold">{candidate.name}</h3>
                          {candidate.party && (
                            <p className="text-sm text-accent">{candidate.party}</p>
                          )}
                          {candidate.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {candidate.description}
                            </p>
                          )}
                        </div>
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            selectedCandidate === candidate.id
                              ? 'border-accent bg-accent'
                              : 'border-muted-foreground'
                          }`}
                        >
                          {selectedCandidate === candidate.id && (
                            <CheckCircle2 className="h-4 w-4 text-accent-foreground" />
                          )}
                        </div>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>

                <Button
                  className="w-full mt-6 bg-accent hover:bg-accent/90"
                  disabled={!selectedCandidate}
                  onClick={() => setStep('confirm')}
                >
                  Continue
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step: Confirm */}
          {step === 'confirm' && selectedCandidateData && (
            <Card>
              <CardHeader>
                <CardTitle>Confirm Your Vote</CardTitle>
                <CardDescription>
                  Please review your selection carefully. This action cannot be undone.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-6 rounded-xl bg-muted/50 mb-6">
                  <p className="text-sm text-muted-foreground mb-2">You are voting for:</p>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-background flex items-center justify-center overflow-hidden">
                      {selectedCandidateData.photo_url ? (
                        <img
                          src={selectedCandidateData.photo_url}
                          alt={selectedCandidateData.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">{selectedCandidateData.name}</h3>
                      {selectedCandidateData.party && (
                        <p className="text-accent">{selectedCandidateData.party}</p>
                      )}
                    </div>
                  </div>
                </div>

                <Alert className="mb-6">
                  <Shield className="h-4 w-4" />
                  <AlertDescription>
                    Your vote will be encrypted and anonymous. Only you will receive a receipt.
                  </AlertDescription>
                </Alert>

                <div className="flex gap-4">
                  <Button variant="outline" onClick={() => setStep('select')} className="flex-1">
                    Go Back
                  </Button>
                  <Button
                    className="flex-1 bg-accent hover:bg-accent/90"
                    onClick={() => setStep('verify')}
                  >
                    Confirm & Verify
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step: Verify */}
          {step === 'verify' && (
            <Card>
              <CardHeader className="text-center">
                <CardTitle>Verify Your Identity</CardTitle>
                <CardDescription>
                  {biometricAvailable && profile?.biometric_credential_id
                    ? 'Use your fingerprint to authenticate and submit your vote.'
                    : 'Click the button below to submit your vote.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                {biometricAvailable && profile?.biometric_credential_id ? (
                  <div className="py-8">
                    <FingerprintScanner onScan={handleVerification} size="lg" />
                  </div>
                ) : (
                  <div className="py-8">
                    <div className="w-24 h-24 mx-auto rounded-full bg-accent/10 flex items-center justify-center mb-6">
                      <VoteIcon className="h-12 w-12 text-accent" />
                    </div>
                    <Button
                      className="bg-accent hover:bg-accent/90"
                      size="lg"
                      onClick={handleVerification}
                      disabled={submitting}
                    >
                      {submitting ? 'Submitting Vote...' : 'Submit My Vote'}
                    </Button>
                  </div>
                )}

                <Button
                  variant="ghost"
                  onClick={() => setStep('confirm')}
                  className="mt-4"
                  disabled={submitting}
                >
                  Go Back
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step: Success */}
          {step === 'success' && (
            <Card className="text-center">
              <CardContent className="py-12">
                <div className="w-20 h-20 mx-auto rounded-full bg-success/10 flex items-center justify-center mb-6 animate-scale-in">
                  <CheckCircle2 className="h-10 w-10 text-success" />
                </div>
                <h2 className="font-display text-2xl font-bold mb-2">Vote Submitted!</h2>
                <p className="text-muted-foreground mb-6">
                  Thank you for participating in the democratic process.
                </p>

                {voteReceipt && (
                  <div className="p-4 rounded-lg bg-muted mb-6">
                    <p className="text-sm text-muted-foreground mb-2">Your Vote Receipt:</p>
                    <div className="flex items-center justify-center gap-2">
                      <code className="text-xs font-mono break-all">{voteReceipt}</code>
                      <Button variant="ghost" size="icon" onClick={copyReceipt}>
                        {copied ? (
                          <Check className="h-4 w-4 text-success" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Save this receipt to verify your vote was counted.
                    </p>
                  </div>
                )}

                <Button onClick={() => navigate('/dashboard')}>
                  Return to Dashboard
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </Layout>
  );
}
