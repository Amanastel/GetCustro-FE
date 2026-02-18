
-- Create demo_links table for tracking published demo links
CREATE TABLE public.demo_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID NOT NULL REFERENCES public.demo_requests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  link_slug TEXT NOT NULL UNIQUE,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'restricted')),
  allowed_emails TEXT[] DEFAULT '{}',
  clicks INTEGER NOT NULL DEFAULT 0,
  shares INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.demo_links ENABLE ROW LEVEL SECURITY;

-- Users can view their own demo links
CREATE POLICY "Users can view their own demo links"
  ON public.demo_links FOR SELECT
  USING (auth.uid() = user_id);

-- Users can create demo links for their agents
CREATE POLICY "Users can create their own demo links"
  ON public.demo_links FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own demo links
CREATE POLICY "Users can update their own demo links"
  ON public.demo_links FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own demo links
CREATE POLICY "Users can delete their own demo links"
  ON public.demo_links FOR DELETE
  USING (auth.uid() = user_id);

-- Admins can view all demo links
CREATE POLICY "Admins can view all demo links"
  ON public.demo_links FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Index for fast lookups
CREATE INDEX idx_demo_links_agent_id ON public.demo_links(agent_id);
CREATE INDEX idx_demo_links_user_id ON public.demo_links(user_id);
CREATE INDEX idx_demo_links_slug ON public.demo_links(link_slug);

-- Trigger for updated_at
CREATE TRIGGER update_demo_links_updated_at
  BEFORE UPDATE ON public.demo_links
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
