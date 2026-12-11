'use client';

import { useEffect, useRef } from 'react';
import { ADSENSE_ID } from '@/lib/data';

interface AdBannerProps {
  slot?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal' | 'vertical';
  layout?: 'in-article';
  className?: string;
}

export default function AdBanner({
  slot,
  format = 'auto',
  layout,
  className = '',
}: AdBannerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pushedRef = useRef(false);
  const resolvedSlot = slot || (layout === 'in-article' ? '5970091293' : '5366266691');

  useEffect(() => {
    if (pushedRef.current) return;

    const pushAd = () => {
      if (pushedRef.current) return;
      pushedRef.current = true;
      try {
        // @ts-expect-error adsbygoogle is injected globally by Google AdSense
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // AdSense may be blocked by adblocker
      }
    };

    if (typeof window !== 'undefined' && 'IntersectionObserver' in window && containerRef.current) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              pushAd();
              observer.disconnect();
              break;
            }
          }
        },
        { rootMargin: '250px' }
      );
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    } else {
      pushAd();
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full my-8 text-center overflow-hidden flex justify-center ${className}`}
      aria-label="Publicidad"
    >
      <div className="min-h-[90px] w-full max-w-[728px] mx-auto bg-gray-50 border border-gray-100 flex items-center justify-center rounded">
        <ins
          className="adsbygoogle"
          style={{ display: 'block', width: '100%' }}
          data-ad-client={ADSENSE_ID}
          data-ad-slot={resolvedSlot}
          data-ad-format={format}
          {...(layout ? { 'data-ad-layout': layout } : {})}
          data-full-width-responsive="true"
        />
      </div>
    </div>
  );
}
