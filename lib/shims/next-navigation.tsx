import { useState, useEffect, useMemo } from 'react';

const staticRouter = {
  push: (url: string, options?: { scroll?: boolean }) => {
    if (typeof window !== 'undefined') {
      const scroll = options?.scroll !== false;
      window.history.pushState({ scroll }, '', url);
      window.dispatchEvent(new PopStateEvent('popstate', { state: { scroll } }));
    }
  },
  replace: (url: string, options?: { scroll?: boolean }) => {
    if (typeof window !== 'undefined') {
      const scroll = options?.scroll !== false;
      window.history.replaceState({ scroll }, '', url);
      window.dispatchEvent(new PopStateEvent('popstate', { state: { scroll } }));
    }
  },
  back: () => {
    if (typeof window !== 'undefined') {
      window.history.back();
    }
  },
  prefetch: () => {},
};

export function useRouter() {
  return staticRouter;
}

export function usePathname(): string {
  const [pathname, setPathname] = useState(() => (typeof window !== 'undefined' ? window.location.pathname : '/'));

  useEffect(() => {
    const handleLocationChange = () => {
      setPathname(window.location.pathname);
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  return pathname;
}

export function useSearchParams(): URLSearchParams {
  const [searchParams, setSearchParams] = useState(
    () => new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
  );

  useEffect(() => {
    const handleLocationChange = () => {
      setSearchParams(new URLSearchParams(window.location.search));
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  return searchParams;
}

export function useParams(): Record<string, string> {
  const pathname = usePathname();
  return useMemo(() => {
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && parts[0] === 'shop') {
      return { slug: parts[1] };
    }
    return {};
  }, [pathname]);
}
