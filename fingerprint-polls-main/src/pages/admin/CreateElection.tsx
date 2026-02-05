import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  User,
  Calendar,
  FileText,
  Save,
  GripVertical
} from 'lucide-react';
import { z } from 'zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const electionSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().max(1000).optional(),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  candidates: z.array(z.object({
    name: z.string().min(2, 'Candidate name is required'),
    party: z.string().optional(),
    description: z.string().max(500).optional(),
  })).min(2, 'At least 2 candidates are required'),
}).refine(data => new Date(data.end_date) > new Date(data.start_date), {
  message: 'End date must be after start date',
  path: ['end_date'],
});

type ElectionForm = z.infer<typeof electionSchema>;

export default function CreateElection() {
  const { role, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ElectionForm>({
    resolver: zodResolver(electionSchema),
    defaultValues: {
      candidates: [
        { name: '', party: '', description: '' },
        { name: '', party: '', description: '' },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'candidates',
  });

  const onSubmit = async (data: ElectionForm) => {
    if (!user) return;
    
    setSaving(true);
    setError(null);

    try {
      // Create election
      const { data: election, error: electionError } = await supabase
        .from('elections')
        .insert({
          title: data.title,
          description: data.description,
          start_date: new Date(data.start_date).toISOString(),
          end_date: new Date(data.end_date).toISOString(),
          status: 'draft',
          created_by: user.id,
        })
        .select()
        .single();

      if (electionError) throw electionError;

      // Create candidates
      const candidatesData = data.candidates.map((candidate, index) => ({
        election_id: election.id,
        name: candidate.name,
        party: candidate.party,
        description: candidate.description,
        position: index,
      }));

      const { error: candidatesError } = await supabase
        .from('candidates')
        .insert(candidatesData);

      if (candidatesError) throw candidatesError;

      // Log the action
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'ELECTION_CREATED',
        entity_type: 'election',
        entity_id: election.id,
        details: { title: data.title },
      });

      toast({
        title: 'Election Created',
        description: 'Your election has been saved as a draft.',
      });

      navigate('/admin/elections');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create election';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (role !== 'admin') {
    navigate('/dashboard');
    return null;
  }

  return (
    <Layout>
      <div className="container py-8 max-w-4xl">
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
          <h1 className="font-display text-3xl font-bold">Create Election</h1>
          <p className="text-muted-foreground mt-1">
            Set up a new election with candidates
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* Election Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Election Details
              </CardTitle>
              <CardDescription>
                Basic information about the election
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">Election Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Presidential Election 2024"
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-sm text-destructive">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the election and its purpose..."
                  className="min-h-[100px]"
                  {...register('description')}
                />
                {errors.description && (
                  <p className="text-sm text-destructive">{errors.description.message}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date">Start Date & Time *</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="start_date"
                      type="datetime-local"
                      className="pl-10"
                      {...register('start_date')}
                    />
                  </div>
                  {errors.start_date && (
                    <p className="text-sm text-destructive">{errors.start_date.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="end_date">End Date & Time *</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="end_date"
                      type="datetime-local"
                      className="pl-10"
                      {...register('end_date')}
                    />
                  </div>
                  {errors.end_date && (
                    <p className="text-sm text-destructive">{errors.end_date.message}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Candidates */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Candidates
                  </CardTitle>
                  <CardDescription>
                    Add at least 2 candidates for the election
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => append({ name: '', party: '', description: '' })}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Candidate
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {errors.candidates?.root && (
                <Alert variant="destructive">
                  <AlertDescription>{errors.candidates.root.message}</AlertDescription>
                </Alert>
              )}

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="p-4 rounded-lg border border-border bg-muted/30"
                >
                  <div className="flex items-start gap-4">
                    <div className="mt-2 text-muted-foreground">
                      <GripVertical className="h-5 w-5" />
                    </div>
                    <div className="flex-1 space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Candidate Name *</Label>
                          <Input
                            placeholder="Full name"
                            {...register(`candidates.${index}.name`)}
                          />
                          {errors.candidates?.[index]?.name && (
                            <p className="text-sm text-destructive">
                              {errors.candidates[index]?.name?.message}
                            </p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label>Party / Affiliation</Label>
                          <Input
                            placeholder="Party name (optional)"
                            {...register(`candidates.${index}.party`)}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Brief Description</Label>
                        <Textarea
                          placeholder="Brief bio or platform summary..."
                          className="min-h-[60px]"
                          {...register(`candidates.${index}.description`)}
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={fields.length <= 2}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/admin/elections')}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="bg-accent hover:bg-accent/90">
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Saving...' : 'Save as Draft'}
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
