import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Vote, 
  Users, 
  TrendingUp, 
  Download,
  RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/integrations/supabase/client';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

interface Election {
  id: string;
  title: string;
  description: string;
  status: string;
  total_voters: number;
  total_votes: number;
  start_date: string;
  end_date: string;
}

interface Candidate {
  id: string;
  name: string;
  party: string;
  vote_count: number;
}

const COLORS = ['#0ea5a0', '#1e3a5f', '#f59e0b', '#10b981', '#6366f1', '#ec4899', '#8b5cf6'];

export default function ElectionResults() {
  const { electionId } = useParams<{ electionId: string }>();
  const { role } = useAuth();
  const navigate = useNavigate();
  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    if (electionId) {
      fetchResults();
    }
  }, [electionId, role, navigate]);

  const fetchResults = async () => {
    try {
      const { data: electionData, error: electionError } = await supabase
        .from('elections')
        .select('*')
        .eq('id', electionId)
        .single();

      if (electionError) throw electionError;
      setElection(electionData);

      const { data: candidatesData, error: candidatesError } = await supabase
        .from('candidates')
        .select('*')
        .eq('election_id', electionId)
        .order('vote_count', { ascending: false });

      if (candidatesError) throw candidatesError;
      setCandidates(candidatesData || []);
    } catch (error) {
      console.error('Error fetching results:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchResults();
  };

  const exportResults = () => {
    if (!election || !candidates.length) return;

    const data = candidates.map(c => ({
      Name: c.name,
      Party: c.party || 'Independent',
      Votes: c.vote_count,
      Percentage: election.total_votes > 0 
        ? ((c.vote_count / election.total_votes) * 100).toFixed(2) + '%'
        : '0%',
    }));

    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${election.title.replace(/\s+/g, '_')}_results.csv`;
    a.click();
  };

  const getWinner = () => {
    if (!candidates.length) return null;
    return candidates[0];
  };

  const getTurnoutPercentage = () => {
    if (!election || election.total_voters === 0) return 0;
    return (election.total_votes / election.total_voters) * 100;
  };

  const chartData = candidates.map((c, i) => ({
    name: c.name,
    votes: c.vote_count,
    fill: COLORS[i % COLORS.length],
  }));

  if (loading) {
    return (
      <Layout>
        <div className="container py-12">
          <div className="max-w-4xl mx-auto">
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
        <div className="container py-12 text-center">
          <h1 className="font-display text-2xl font-bold mb-4">Election Not Found</h1>
          <Button onClick={() => navigate('/admin/elections')}>
            Back to Elections
          </Button>
        </div>
      </Layout>
    );
  }

  const winner = getWinner();
  const turnout = getTurnoutPercentage();

  return (
    <Layout>
      <div className="container py-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/admin/elections')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Elections
          </Button>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="font-display text-3xl font-bold">{election.title}</h1>
                <Badge
                  className={
                    election.status === 'active'
                      ? 'bg-success text-success-foreground'
                      : election.status === 'completed'
                      ? 'bg-accent text-accent-foreground'
                      : ''
                  }
                >
                  {election.status === 'active' ? 'Live' : election.status}
                </Badge>
              </div>
              <p className="text-muted-foreground">{election.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
                <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="outline" onClick={exportResults}>
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Vote className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Votes</p>
                  <p className="text-2xl font-bold">{election.total_votes}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Eligible Voters</p>
                  <p className="text-2xl font-bold">{election.total_voters}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Turnout</p>
                  <p className="text-2xl font-bold">{turnout.toFixed(1)}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Winner Card */}
        {winner && election.status === 'completed' && (
          <Card className="mb-8 border-accent bg-accent/5">
            <CardContent className="py-6">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center">
                  <TrendingUp className="h-8 w-8 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Winner</p>
                  <h2 className="text-2xl font-bold">{winner.name}</h2>
                  <p className="text-accent">{winner.party || 'Independent'}</p>
                </div>
                <div className="ml-auto text-right">
                  <p className="text-3xl font-bold">{winner.vote_count}</p>
                  <p className="text-muted-foreground">
                    {election.total_votes > 0
                      ? ((winner.vote_count / election.total_votes) * 100).toFixed(1)
                      : 0}
                    % of votes
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Vote Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="votes"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Vote Count by Candidate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical">
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={100} />
                    <Tooltip />
                    <Bar dataKey="votes" radius={[0, 4, 4, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Results */}
        <Card>
          <CardHeader>
            <CardTitle>Detailed Results</CardTitle>
            <CardDescription>Complete breakdown of votes by candidate</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {candidates.map((candidate, index) => {
                const percentage = election.total_votes > 0
                  ? (candidate.vote_count / election.total_votes) * 100
                  : 0;

                return (
                  <div key={candidate.id} className="p-4 rounded-lg border border-border">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        >
                          {index + 1}
                        </div>
                        <div>
                          <h4 className="font-semibold">{candidate.name}</h4>
                          <p className="text-sm text-muted-foreground">
                            {candidate.party || 'Independent'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold">{candidate.vote_count}</p>
                        <p className="text-sm text-muted-foreground">
                          {percentage.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
