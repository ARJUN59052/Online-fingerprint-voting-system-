-- Create enum types for the voting system
CREATE TYPE public.election_status AS ENUM ('draft', 'upcoming', 'active', 'completed', 'cancelled');
CREATE TYPE public.voter_status AS ENUM ('pending', 'verified', 'rejected', 'suspended');
CREATE TYPE public.user_role AS ENUM ('voter', 'admin');

-- Create profiles table for user data
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    voter_id TEXT UNIQUE,
    phone TEXT,
    date_of_birth DATE,
    address TEXT,
    biometric_enrolled BOOLEAN DEFAULT false,
    biometric_credential_id TEXT,
    status voter_status DEFAULT 'pending',
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create user_roles table (security best practice - roles in separate table)
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role user_role NOT NULL DEFAULT 'voter',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE(user_id, role)
);

-- Create elections table
CREATE TABLE public.elections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    status election_status DEFAULT 'draft',
    created_by UUID REFERENCES auth.users(id),
    total_voters INTEGER DEFAULT 0,
    total_votes INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create candidates table
CREATE TABLE public.candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    election_id UUID REFERENCES public.elections(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    party TEXT,
    description TEXT,
    photo_url TEXT,
    position INTEGER DEFAULT 0,
    vote_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create votes table (encrypted vote storage)
CREATE TABLE public.votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    election_id UUID REFERENCES public.elections(id) ON DELETE CASCADE NOT NULL,
    voter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    candidate_id UUID REFERENCES public.candidates(id) ON DELETE SET NULL,
    vote_hash TEXT NOT NULL,
    encrypted_vote TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE(election_id, voter_id)
);

-- Create audit logs table
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    details JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create eligible_voters table (which voters can vote in which elections)
CREATE TABLE public.eligible_voters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    election_id UUID REFERENCES public.elections(id) ON DELETE CASCADE NOT NULL,
    voter_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    has_voted BOOLEAN DEFAULT false,
    voted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE(election_id, voter_id)
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.elections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligible_voters ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role user_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = _user_id AND role = _role
    )
$$;

-- Create function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.user_roles
    WHERE user_id = _user_id
    LIMIT 1
$$;

-- Profiles RLS policies
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update any profile"
ON public.profiles FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- User roles RLS policies
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Elections RLS policies
CREATE POLICY "Anyone can view active and completed elections"
ON public.elections FOR SELECT
USING (status IN ('active', 'completed', 'upcoming'));

CREATE POLICY "Admins can manage elections"
ON public.elections FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Candidates RLS policies
CREATE POLICY "Anyone can view candidates of visible elections"
ON public.candidates FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.elections e
        WHERE e.id = election_id
        AND e.status IN ('active', 'completed', 'upcoming')
    )
);

CREATE POLICY "Admins can manage candidates"
ON public.candidates FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Votes RLS policies
CREATE POLICY "Users can insert their own vote"
ON public.votes FOR INSERT
WITH CHECK (auth.uid() = voter_id);

CREATE POLICY "Users can view their own vote receipt"
ON public.votes FOR SELECT
USING (auth.uid() = voter_id);

CREATE POLICY "Admins can view vote statistics"
ON public.votes FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Audit logs RLS policies
CREATE POLICY "Users can view their own audit logs"
ON public.audit_logs FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all audit logs"
ON public.audit_logs FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "System can insert audit logs"
ON public.audit_logs FOR INSERT
WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Eligible voters RLS policies
CREATE POLICY "Users can view their own eligibility"
ON public.eligible_voters FOR SELECT
USING (auth.uid() = voter_id);

CREATE POLICY "Admins can manage eligible voters"
ON public.eligible_voters FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (user_id, full_name, email)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email
    );
    
    -- Assign default voter role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'voter');
    
    RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_elections_updated_at
BEFORE UPDATE ON public.elections
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_candidates_updated_at
BEFORE UPDATE ON public.candidates
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to update vote count
CREATE OR REPLACE FUNCTION public.increment_vote_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Update candidate vote count
    UPDATE public.candidates
    SET vote_count = vote_count + 1
    WHERE id = NEW.candidate_id;
    
    -- Update election total votes
    UPDATE public.elections
    SET total_votes = total_votes + 1
    WHERE id = NEW.election_id;
    
    -- Mark voter as voted
    UPDATE public.eligible_voters
    SET has_voted = true, voted_at = now()
    WHERE election_id = NEW.election_id AND voter_id = NEW.voter_id;
    
    RETURN NEW;
END;
$$;

-- Create trigger for vote counting
CREATE TRIGGER on_vote_cast
AFTER INSERT ON public.votes
FOR EACH ROW EXECUTE FUNCTION public.increment_vote_count();

-- Generate unique voter ID
CREATE OR REPLACE FUNCTION public.generate_voter_id()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    new_id TEXT;
BEGIN
    new_id := 'VTR' || to_char(now(), 'YYYY') || '-' || 
              lpad(floor(random() * 999999 + 1)::TEXT, 6, '0');
    RETURN new_id;
END;
$$;