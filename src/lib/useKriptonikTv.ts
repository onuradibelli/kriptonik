'use client';

import { useState, useEffect } from 'react';

export interface KriptonikTvStatus {
  isLive: boolean;
  channelId: string;
  videoId: string | null;
  title: string;
  channelUrl: string;
  liveUrl: string;
  embedUrl: string;
  isLoading: boolean;
}

export function useKriptonikTv(): KriptonikTvStatus {
  const [status, setStatus] = useState<KriptonikTvStatus>({
    isLive: false,
    channelId: 'UCeBN_lWxcKGYqACIKjpS0pA',
    videoId: null,
    title: 'Kriptonik TV Canlı Veri Yayını',
    channelUrl: 'https://www.youtube.com/@KriptonikCOM',
    liveUrl: 'https://www.youtube.com/@KriptonikCOM/live',
    embedUrl: 'https://www.youtube.com/embed/live_stream?channel=UCeBN_lWxcKGYqACIKjpS0pA',
    isLoading: true
  });

  useEffect(() => {
    let mounted = true;

    async function checkStatus() {
      try {
        const res = await fetch('/api/tv/status?_t=' + Date.now(), { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (mounted) {
            setStatus({
              isLive: Boolean(data.isLive),
              channelId: data.channelId || 'UCeBN_lWxcKGYqACIKjpS0pA',
              videoId: data.videoId || null,
              title: data.title || 'Kriptonik TV Canlı Veri Yayını',
              channelUrl: data.channelUrl || 'https://www.youtube.com/@KriptonikCOM',
              liveUrl: data.liveUrl || 'https://www.youtube.com/@KriptonikCOM/live',
              embedUrl:
                data.embedUrl ||
                'https://www.youtube.com/embed/live_stream?channel=UCeBN_lWxcKGYqACIKjpS0pA',
              isLoading: false
            });
          }
        }
      } catch {
        if (mounted) setStatus((prev) => ({ ...prev, isLoading: false }));
      }
    }

    checkStatus();
    // 2 dakikada bir otomatik kontrol
    const interval = setInterval(checkStatus, 120000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return status;
}
