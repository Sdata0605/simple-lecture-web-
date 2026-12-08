import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

export const useVisitorTracking = () => {
  const location = useLocation();
  const lastTrackedPath = useRef('');

  useEffect(() => {
    const path = location.pathname;
    // Don't double-track same path
    if (path === lastTrackedPath.current) return;
    // Skip admin pages from tracking
    if (path.startsWith('/admin')) return;

    lastTrackedPath.current = path;

    const trackVisit = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();

        await (supabase as any).from('page_visits').insert({
          page_path: path,
          user_agent: navigator.userAgent,
          referrer: document.referrer && (document.referrer.includes('lovable.app') || document.referrer.includes('lovable.dev') || document.referrer.includes('lovableproject.com')) ? 'testing' : (document.referrer || null),
          user_id: user?.id || null,
        });
      } catch {
        // Silent fail - tracking should never break the app
      }
    };

    trackVisit();
  }, [location.pathname]);
};
