import { useEffect, useState } from 'react';
import { Film, Image as ImageIcon, Play } from 'lucide-react';
import { MediaType } from '../types';
import { fetchAuthenticatedDriveBlobUrl } from '../services/driveApi';
import { resolveProjectDisplayUrl } from '../utils/portfolioLogic';

interface MediaFrameProps {
  url: string;
  driveFileId?: string;
  mediaType: MediaType;
  alt: string;
  className?: string;
  imgClassName?: string;
  interactiveVideo?: boolean;
  privateAccessToken?: string | null;
  showVideoIndicator?: boolean;
}

export function MediaFrame({
  url,
  driveFileId = '',
  mediaType,
  alt,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  interactiveVideo = false,
  privateAccessToken = null,
  showVideoIndicator = true,
}: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);
  const [privateBlobUrl, setPrivateBlobUrl] = useState<string>('');

  const resolved = resolveProjectDisplayUrl(url, driveFileId, mediaType);

  useEffect(() => {
    setHasError(false);
  }, [url, driveFileId, mediaType]);

  // If an admin is previewing a private unpublished Drive file, fetch an authenticated blob URL
  useEffect(() => {
    let active = true;
    let createdObjectUrl = '';

    if (driveFileId && privateAccessToken && (hasError || !resolved.src)) {
      fetchAuthenticatedDriveBlobUrl(privateAccessToken, driveFileId)
        .then((blobUrl) => {
          if (active) {
            createdObjectUrl = blobUrl;
            setPrivateBlobUrl(blobUrl);
            setHasError(false);
          } else {
            URL.revokeObjectURL(blobUrl);
          }
        })
        .catch(() => {
          // Keep graceful fallback
        });
    }

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [driveFileId, privateAccessToken, hasError, resolved.src]);

  // Interactive video player (used on Project Detail & Lightbox)
  if (interactiveVideo && mediaType === 'video') {
    if (privateBlobUrl) {
      return (
        <div className={`relative overflow-hidden bg-[#13131A] ${className}`}>
          <video
            src={privateBlobUrl}
            controls
            playsInline
            className="h-full w-full object-contain bg-black"
          />
        </div>
      );
    }

    if (resolved.isDriveEmbed && resolved.src) {
      return (
        <div className={`relative overflow-hidden bg-black ${className}`}>
          <iframe
            src={resolved.src}
            title={alt}
            allow="autoplay; fullscreen"
            className="h-full w-full border-0"
          />
        </div>
      );
    }

    if (resolved.src && /\.(mp4|webm|mov)(\?|$)/i.test(resolved.src)) {
      return (
        <div className={`relative overflow-hidden bg-black ${className}`}>
          <video
            src={resolved.src}
            controls
            playsInline
            className="h-full w-full object-contain"
          />
        </div>
      );
    }
  }

  const imageSrc = privateBlobUrl || (resolved.isDriveEmbed && driveFileId
    ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(driveFileId)}=w1200`
    : resolved.src);

  if (!imageSrc || hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center gap-3 overflow-hidden bg-gradient-to-br from-[#161622] via-[#12121A] to-[#0E0E15] p-6 text-center ${className}`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-zinc-400">
          {mediaType === 'video' ? (
            <Film className="h-5 w-5 text-[#3B82F6]" />
          ) : (
            <ImageIcon className="h-5 w-5 text-[#8B5CF6]" />
          )}
        </div>
        <p className="text-xs font-medium text-zinc-400 line-clamp-2 max-w-[220px]">{alt}</p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#13131A] ${className}`}>
      <img
        src={imageSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className={imgClassName}
      />
      {mediaType === 'video' && showVideoIndicator && !interactiveVideo && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 transition-colors duration-200 group-hover:bg-black/35">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0B0B0F]/80 border border-white/20 text-white backdrop-blur-sm">
            <Play className="h-5 w-5 fill-white ml-0.5" />
          </span>
        </div>
      )}
    </div>
  );
}
