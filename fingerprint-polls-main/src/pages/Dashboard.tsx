import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Vote, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Fingerprint,
  ChevronRight,
  Shield,
  FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/integrations/supabase/client';

interface Election {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  status: string;
  total_votes: number;
}

interface EligibleElection extends Election {
  has_voted: boolean;
}

export default function Dashboard() {
  const { profile, user } = useAuth();
  const [elections, setElections] = useState<EligibleElection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchElections();
    }
  }, [user]);

  const fetchElections = async () => {
    try {
      // Fetch all active elections
      const { data: electionsData, error: electionsError } = await supabase
        .from('elections')
        .select('*')
        .in('status', ['active', 'upcoming'])
        .order('start_date', { ascending: true });

      if (electionsError) throw electionsError;

      // Fetch user's eligible elections
      const { data: eligibleData, error: eligibleError } = await supabase
        .from('eligible_voters')
        .select('election_id, has_voted')
        .eq('voter_id', user!.id);

      if (eligibleError) throw eligibleError;

      const eligibleMap = new Map(
        eligibleData?.map(e => [e.election_id, e.has_voted]) || []
      );

      const enrichedElections = electionsData?.map(election => ({
        ...election,
        has_voted: eligibleMap.get(election.id) || false,
      })) || [];

      setElections(enrichedElections);
    } catch (error) {
      console.error('Error fetching elections:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string, hasVoted: boolean) => {
    if (hasVoted) {
      return <Badge className="bg-success text-success-foreground">Voted</Badge>;
    }
    switch (status) {
      case 'active':
        return <Badge className="bg-accent text-accent-foreground">Active</Badge>;
      case 'upcoming':
        return <Badge variant="secondary">Upcoming</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Layout>
      <div className="container py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">Voter Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {profile?.full_name}
            </p>
          </div>
          {profile?.voter_id && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-mono">{profile.voter_id}</span>
            </div>
          )}
        </div>

        {/* Status Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Shield className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Voter Status</p>
                  <p className="font-semibold capitalize">{profile?.status || 'Pending'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Fingerprint className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Biometrics</p>
                  <p className="font-semibold">
                    {profile?.biometric_enrolled ? 'Enrolled' : 'Not Set Up'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <Vote className="h-6 w-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Votes Cast</p>
                  <p className="font-semibold">
                    {elections.filter(e => e.has_voted).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-warning" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Active Elections</p>
                  <p className="font-semibold">
                    {elections.filter(e => e.status === 'active' && !e.has_voted).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Biometric Enrollment Alert */}
        {!profile?.biometric_enrolled && (
          <Card className="border-accent/50 bg-accent/5">
            <CardContent className="py-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                    <Fingerprint className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                    <p className="font-medium">Set Up Biometric Authentication</p>
                    <p className="text-sm text-muted-foreground">
                      Enable fingerprint login for faster, more secure access
                    </p>
                  </div>
                </div>
                <Button asChild>
                  <Link to="/profile">Set Up Now</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Elections List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Available Elections</h2>
            <Button variant="ghost" asChild>
              <Link to="/elections">
                View All
                <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {loading ? (
            <div className="grid gap-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="py-6">
                    <div className="h-6 bg-muted rounded w-1/3 mb-2" />
                    <div className="h-4 bg-muted rounded w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : elections.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">No Active Elections</h3>
                <p className="text-muted-foreground">
                  There are no elections available at the moment. Check back soon!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {elections.map(election => (
                <Card key={election.id} className="hover:border-accent/50 transition-colors">
                  <CardContent className="py-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-lg">{election.title}</h3>
                          {getStatusBadge(election.status, election.has_voted)}
                        </div>
                        <p className="text-muted-foreground text-sm line-clamp-1">
                          {election.description}
                        </p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDate(election.start_date)} - {formatDate(election.end_date)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Vote className="h-3.5 w-3.5" />
                            {election.total_votes} votes
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {election.has_voted ? (
                          <Button variant="outline" disabled>
                            <CheckCircle2 className="mr-2 h-4 w-4 text-success" />
                            Vote Submitted
                          </Button>
                        ) : election.status === 'active' ? (
                          <Button asChild className="bg-accent hover:bg-accent/90">
                            <Link to={`/vote/${election.id}`}>
                              Cast Your Vote
                              <ChevronRight className="ml-1 h-4 w-4" />
                            </Link>
                          </Button>
                        ) : (
                          <Button variant="outline" disabled>
                            <Clock className="mr-2 h-4 w-4" />
                            Coming Soon
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
