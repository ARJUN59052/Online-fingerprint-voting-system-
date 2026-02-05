import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Vote, 
  Users, 
  BarChart3, 
  Settings,
  Plus,
  ChevronRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/integrations/supabase/client';

interface DashboardStats {
  totalElections: number;
  activeElections: number;
  totalVoters: number;
  totalVotes: number;
}

interface RecentElection {
  id: string;
  title: string;
  status: string;
  total_votes: number;
  end_date: string;
}

export default function AdminDashboard() {
  const { role, profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalElections: 0,
    activeElections: 0,
    totalVoters: 0,
    totalVotes: 0,
  });
  const [recentElections, setRecentElections] = useState<RecentElection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchDashboardData();
  }, [role, navigate]);

  const fetchDashboardData = async () => {
    try {
      // Fetch elections stats
      const { data: elections, error: electionsError } = await supabase
        .from('elections')
        .select('id, status, total_votes');

      if (electionsError) throw electionsError;

      // Fetch voters count
      const { count: votersCount, error: votersError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      if (votersError) throw votersError;

      const totalVotes = elections?.reduce((sum, e) => sum + (e.total_votes || 0), 0) || 0;
      const activeCount = elections?.filter(e => e.status === 'active').length || 0;

      setStats({
        totalElections: elections?.length || 0,
        activeElections: activeCount,
        totalVoters: votersCount || 0,
        totalVotes,
      });

      // Fetch recent elections
      const { data: recent, error: recentError } = await supabase
        .from('elections')
        .select('id, title, status, total_votes, end_date')
        .order('created_at', { ascending: false })
        .limit(5);

      if (recentError) throw recentError;
      setRecentElections(recent || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-success text-success-foreground">Active</Badge>;
      case 'upcoming':
        return <Badge variant="secondary">Upcoming</Badge>;
      case 'completed':
        return <Badge variant="outline">Completed</Badge>;
      case 'draft':
        return <Badge variant="outline">Draft</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (role !== 'admin') {
    return null;
  }

  return (
    <Layout>
      <div className="container py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground">
              Manage elections, voters, and monitor voting activity
            </p>
          </div>
          <Button asChild className="bg-accent hover:bg-accent/90">
            <Link to="/admin/elections/new">
              <Plus className="mr-2 h-4 w-4" />
              Create Election
            </Link>
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Elections</p>
                  <p className="text-3xl font-bold">{stats.totalElections}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Vote className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Elections</p>
                  <p className="text-3xl font-bold">{stats.activeElections}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Registered Voters</p>
                  <p className="text-3xl font-bold">{stats.totalVoters}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Users className="h-6 w-6 text-accent" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Votes Cast</p>
                  <p className="text-3xl font-bold">{stats.totalVotes}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
                  <BarChart3 className="h-6 w-6 text-warning" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions & Recent Elections */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/admin/elections">
                  <Vote className="mr-2 h-4 w-4" />
                  Manage Elections
                  <ChevronRight className="ml-auto h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/admin/voters">
                  <Users className="mr-2 h-4 w-4" />
                  Manage Voters
                  <ChevronRight className="ml-auto h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/admin/results">
                  <BarChart3 className="mr-2 h-4 w-4" />
                  View Results
                  <ChevronRight className="ml-auto h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/admin/audit">
                  <Clock className="mr-2 h-4 w-4" />
                  Audit Logs
                  <ChevronRight className="ml-auto h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Recent Elections */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Elections</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/admin/elections">View All</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="animate-pulse flex items-center gap-4">
                      <div className="h-10 w-10 bg-muted rounded-lg" />
                      <div className="flex-1">
                        <div className="h-4 bg-muted rounded w-1/2 mb-2" />
                        <div className="h-3 bg-muted rounded w-1/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentElections.length === 0 ? (
                <div className="text-center py-8">
                  <Vote className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No elections yet</p>
                  <Button className="mt-4" asChild>
                    <Link to="/admin/elections/new">Create First Election</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentElections.map(election => (
                    <div
                      key={election.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-border hover:border-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Vote className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-medium">{election.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            {election.total_votes} votes
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {getStatusBadge(election.status)}
                        <Button variant="ghost" size="icon" asChild>
                          <Link to={`/admin/elections/${election.id}`}>
                            <ChevronRight className="h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
