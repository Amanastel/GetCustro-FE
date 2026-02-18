
-- Table to track demo views (opens and video loads)
CREATE TABLE public.demo_views (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID NOT NULL REFERENCES public.demo_requests(id) ON DELETE CASCADE,
  link_id UUID REFERENCES public.demo_links(id) ON DELETE SET NULL,
  viewer_email TEXT,
  viewer_ip TEXT,
  user_agent TEXT,
  video_loaded BOOLEAN NOT NULL DEFAULT false,
  duration_seconds INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Indexes for analytics queries
CREATE INDEX idx_demo_views_agent_id ON public.demo_views(agent_id);
CREATE INDEX idx_demo_views_created_at ON public.demo_views(created_at);
CREATE INDEX idx_demo_views_link_id ON public.demo_views(link_id);

-- Enable RLS
ALTER TABLE public.demo_views ENABLE ROW LEVEL SECURITY;

-- Users can view analytics for their own agents
CREATE POLICY "Users can view own agent views"
  ON public.demo_views
  FOR SELECT
  USING (
    agent_id IN (SELECT id FROM public.demo_requests WHERE user_id = auth.uid())
  );

-- Allow public inserts (anonymous viewers recording views)
CREATE POLICY "Anyone can record a view"
  ON public.demo_views
  FOR INSERT
  WITH CHECK (true);

-- Admins can view all
CREATE POLICY "Admins can view all views"
  ON public.demo_views
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Add view count columns to demo_links for quick access
ALTER TABLE public.demo_links
  ADD COLUMN IF NOT EXISTS total_views INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unique_views INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS video_views INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_viewed_at TIMESTAMP WITH TIME ZONE;

-- Enable realtime for demo_views
ALTER PUBLICATION supabase_realtime ADD TABLE public.demo_views;
