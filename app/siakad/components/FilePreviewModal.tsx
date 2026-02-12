'use client';

import { X, Download, Maximize2, Minimize2, FileText, Image as ImageIcon, Video, Link as LinkIcon, ExternalLink, AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { showToast } from './Toast';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

function resolveStrapiMediaUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const path = url.startsWith('/') ? url : `/${url}`;
  const base = STRAPI_URL.replace(/\/$/, '');
  return `${base}${path}`;
}

/** Convert various content URLs to iframe embed URL */
function toEmbedUrl(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const s = input.trim();

  // Google Forms: viewform → embed
  if (s.includes('docs.google.com/forms') || s.includes('forms.google.com')) {
    const eMatch = s.match(/\/forms\/d\/e\/([a-zA-Z0-9_-]+)/);
    if (eMatch) return `https://docs.google.com/forms/d/e/${eMatch[1]}/viewform?embedded=true`;
    const dMatch = s.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (dMatch) return `https://docs.google.com/forms/d/${dMatch[1]}/viewform?embedded=true`;
    if (s.includes('viewform') && !s.includes('embedded=true')) return s + (s.includes('?') ? '&' : '?') + 'embedded=true';
  }

  // Google Slides: /edit or /view → /embed
  if (s.includes('docs.google.com/presentation')) {
    const match = s.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match) return `https://docs.google.com/presentation/d/${match[1]}/embed`;
  }

  // Google Docs (view) → embed (optional)
  if (s.includes('docs.google.com/document/d/')) {
    const match = s.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match) return `https://docs.google.com/document/d/${match[1]}/pub?embedded=true`;
  }

  // CodePen: full URL → embed
  if (s.includes('codepen.io')) {
    const match = s.match(/codepen\.io\/([^/]+)\/pen\/([a-zA-Z0-9]+)/);
    if (match) return `https://codepen.io/${match[1]}/embed/${match[2]}?default-tab=result`;
  }

  // JSFiddle: full URL → embed
  if (s.includes('jsfiddle.net')) {
    const match = s.match(/jsfiddle\.net\/([a-zA-Z0-9_/]+)/);
    if (match) return `https://jsfiddle.net/${match[1]}/embed/`;
  }

  return null;
}

/** Extract iframe src from HTML embed code (single iframe) */
function extractIframeSrc(html: string): string | null {
  if (!html || typeof html !== 'string') return null;
  const match = html.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  return match ? match[1] : null;
}

interface FilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  file?: {
    url: string;
    name?: string;
    mime?: string;
  };
  link?: string;
  embedCode?: string;
  videoUrl?: string;
  title?: string;
}

export default function FilePreviewModal({
  isOpen,
  onClose,
  file,
  link,
  embedCode,
  videoUrl,
  title,
}: FilePreviewModalProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pdfError, setPdfError] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setLoading(true);
      setPdfError(false);
      setPreviewError(false);
    } else {
      document.body.style.overflow = 'unset';
      setIsFullscreen(false);
      setPdfError(false);
      setPreviewError(false);
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Saat embed code (raw HTML) ditampilkan, loading selesai setelah konten sempat render
  useEffect(() => {
    if (isOpen && embedCode && !extractIframeSrc(embedCode)) {
      const t = setTimeout(() => setLoading(false), 400);
      return () => clearTimeout(t);
    }
  }, [isOpen, embedCode]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, isFullscreen, onClose]);

  if (!isOpen) return null;

  const getFileType = () => {
    if (videoUrl || embedCode) return 'video';
    // Link bisa berisi URL embed (Google Form, dll) — tetap diproses di renderContent
    if (link && !file) return 'link';
    if (!file) return 'unknown';
    
    const mime = file.mime?.toLowerCase() || '';
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('video/')) return 'video';
    if (mime === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf')) return 'pdf';
    return 'other';
  };

  const fileType = getFileType();
  // Resolve file URL dengan benar
  let fileUrl: string | null = null;
  if (file?.url) {
    // Handle berbagai struktur file dari Strapi
    if (typeof file.url === 'string') {
      // Pastikan URL lengkap
      if (file.url.startsWith('http://') || file.url.startsWith('https://')) {
        fileUrl = file.url;
      } else {
        // Pastikan ada leading slash
        const path = file.url.startsWith('/') ? file.url : `/${file.url}`;
        fileUrl = `${STRAPI_URL}${path}`;
      }
    } else if (file.url && typeof file.url === 'object' && 'url' in file.url) {
      const urlStr = (file.url as any).url;
      if (urlStr.startsWith('http://') || urlStr.startsWith('https://')) {
        fileUrl = urlStr;
      } else {
        const path = urlStr.startsWith('/') ? urlStr : `/${urlStr}`;
        fileUrl = `${STRAPI_URL}${path}`;
      }
    }
  }
  const displayUrl = fileUrl || link || videoUrl;

  // Debug logging
  useEffect(() => {
    if (isOpen && displayUrl) {
      console.log('[FilePreviewModal] Preview URL:', {
        displayUrl,
        fileUrl,
        file,
        fileType,
        STRAPI_URL,
      });
    }
  }, [isOpen, displayUrl, fileUrl, file, fileType]);

  const handleDownload = () => {
    if (displayUrl) {
      showToast('Memulai unduh...', 'info');
      const link = document.createElement('a');
      link.href = displayUrl;
      link.download = file?.name || 'download';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const renderContent = () => {
    // Error fallback: file tidak bisa diakses atau gagal dimuat
    if (previewError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-slate-50 p-8">
          <div className="text-center max-w-md">
            <AlertCircle className="h-16 w-16 text-amber-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Gagal Memuat Preview</h3>
            <p className="text-slate-600 mb-4">
              File tidak bisa diakses atau gagal dimuat. Pastikan Anda terhubung ke internet dan coba lagi. Jika masalah berlanjut, buka di tab baru atau unduh file.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              {displayUrl && (
                <>
                  <a
                    href={displayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Buka di Tab Baru
                  </a>
                  <button
                    onClick={handleDownload}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    Unduh File
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Video / Embed: YouTube, Vimeo, Google Forms, Google Slides, CodePen, JSFiddle, H5P, raw embed
    const embedInput = embedCode || videoUrl || link;
    if (embedInput) {
      const str = typeof embedInput === 'string' ? embedInput.trim() : '';

      // YouTube URL
      if (str.includes('youtube.com') || str.includes('youtu.be')) {
        let videoId = '';
        if (str.includes('youtube.com/watch?v=')) videoId = str.split('v=')[1]?.split('&')[0] || '';
        else if (str.includes('youtu.be/')) videoId = str.split('youtu.be/')[1]?.split('?')[0] || '';
        else if (str.includes('youtube.com/embed/')) videoId = str.split('embed/')[1]?.split('?')[0] || '';
        if (videoId) {
          return (
            <div className="w-full h-full flex items-center justify-center bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${videoId}`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                onLoad={() => setLoading(false)}
              />
            </div>
          );
        }
      }

      // Vimeo URL
      if (str.includes('vimeo.com')) {
        const videoId = str.split('vimeo.com/')[1]?.split('/')[0]?.split('?')[0] || '';
        if (videoId) {
          return (
            <div className="w-full h-full flex items-center justify-center bg-black">
              <iframe
                src={`https://player.vimeo.com/video/${videoId}`}
                className="w-full h-full"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                onLoad={() => setLoading(false)}
              />
            </div>
          );
        }
      }

      // Direct video file
      if (fileType === 'video' && displayUrl && (file?.mime?.startsWith('video/') || str.match(/\.(mp4|webm|ogg)(\?|$)/i))) {
        return (
          <div className="w-full h-full flex items-center justify-center bg-black">
            <video
              src={displayUrl}
              controls
              className="max-w-full max-h-full"
              onLoadedData={() => setLoading(false)}
              onError={() => setLoading(false)}
            >
              Browser Anda tidak mendukung video tag.
            </video>
          </div>
        );
      }

      // Google Forms, Google Slides, CodePen, JSFiddle: convert URL to embed
      const embedUrl = toEmbedUrl(str);
      if (embedUrl) {
        return (
          <div className="w-full h-full min-h-[400px] bg-white">
            <iframe
              src={embedUrl}
              className="w-full h-full min-h-[400px] border-0"
              title="Embedded content"
              allow="fullscreen"
              allowFullScreen
              onLoad={() => setLoading(false)}
            />
          </div>
        );
      }

      // Embed code: extract single iframe src for safer render, else raw HTML (H5P, etc.)
      if (embedCode) {
        const iframeSrc = extractIframeSrc(embedCode);
        if (iframeSrc) {
          return (
            <div className="w-full h-full min-h-[400px] bg-white">
              <iframe
                src={iframeSrc}
                className="w-full h-full min-h-[400px] border-0"
                title="Embedded content"
                allow="fullscreen"
                allowFullScreen
                onLoad={() => setLoading(false)}
              />
            </div>
          );
        }
        return (
          <div className="w-full h-full min-h-[400px] overflow-auto bg-white p-4">
            <div
              className="w-full min-h-[400px]"
              dangerouslySetInnerHTML={{ __html: embedCode }}
            />
          </div>
        );
      }
    }

    // Image preview
    if (fileType === 'image' && displayUrl) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-slate-100 p-4">
          <img
            src={displayUrl}
            alt={file?.name || title || 'Preview'}
            className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setPreviewError(true);
            }}
          />
        </div>
      );
    }

    // PDF preview
    if (fileType === 'pdf' && displayUrl) {
      // Due to CSP restrictions, we'll show a message and provide options
      // to open in new tab or download
      // Set loading to false immediately for PDF
      if (loading) {
        setTimeout(() => setLoading(false), 100);
      }
      
      return (
        <div className="w-full h-full bg-slate-50 flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <FileText className="h-20 w-20 text-teal-600 mx-auto mb-6" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              Preview PDF
            </h3>
            <p className="text-slate-600 mb-6">
              Karena kebijakan keamanan browser, PDF tidak dapat ditampilkan langsung di dalam modal. 
              Silakan buka di tab baru atau unduh file untuk melihat isinya.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={displayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
                onClick={() => {
                  // Mark as read when opening
                  setTimeout(() => {
                    setLoading(false);
                  }, 100);
                }}
              >
                <ExternalLink className="h-5 w-5" />
                Buka di Tab Baru
              </a>
              <button
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors font-medium"
              >
                <Download className="h-5 w-5" />
                Unduh File
              </button>
            </div>
            {file?.name && (
              <p className="text-sm text-slate-500 mt-4">
                File: {file.name}
              </p>
            )}
          </div>
        </div>
      );
    }

    // Link preview
    if (fileType === 'link' && link) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-slate-50 p-8">
          <div className="text-center max-w-md">
            <LinkIcon className="h-16 w-16 text-teal-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Link Eksternal</h3>
            <p className="text-slate-600 mb-4 break-all">{link}</p>
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Buka di Tab Baru
            </a>
          </div>
        </div>
      );
    }

    // Unsupported file type
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-50 p-8">
        <div className="text-center max-w-md">
          <FileText className="h-16 w-16 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Preview Tidak Tersedia</h3>
          <p className="text-slate-600 mb-4">
            File jenis ini tidak dapat ditampilkan di browser. Silakan unduh untuk melihat. Jika file tidak bisa diakses, pastikan koneksi internet Anda stabil dan coba lagi.
          </p>
          {displayUrl && (
            <div className="flex flex-wrap gap-3 justify-center">
              <a
                href={displayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
                Buka di Tab Baru
              </a>
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
              >
                <Download className="h-4 w-4" />
                Unduh File
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const getIcon = () => {
    switch (fileType) {
      case 'image':
        return <ImageIcon className="h-5 w-5" />;
      case 'video':
        return <Video className="h-5 w-5" />;
      case 'pdf':
        return <FileText className="h-5 w-5" />;
      case 'link':
        return <LinkIcon className="h-5 w-5" />;
      default:
        return <FileText className="h-5 w-5" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        className={`relative bg-white rounded-xl shadow-2xl flex flex-col transition-all ${
          isFullscreen
            ? 'w-screen h-screen rounded-none'
            : 'w-[90vw] h-[90vh] max-w-6xl'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 rounded-t-xl">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {getIcon()}
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-slate-900 truncate">
                {title || file?.name || 'Preview File'}
              </h3>
              {file?.mime && (
                <p className="text-xs text-slate-500 truncate">{file.mime}</p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 ml-4">
            {fileType !== 'link' && displayUrl && (
              <>
                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="p-2 rounded-lg text-slate-600 hover:bg-slate-200 transition-colors"
                  title={isFullscreen ? 'Keluar dari Fullscreen' : 'Fullscreen'}
                >
                  {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
                </button>
                <button
                  onClick={handleDownload}
                  className="p-2 rounded-lg text-slate-600 hover:bg-slate-200 transition-colors"
                  title="Unduh"
                >
                  <Download className="h-5 w-5" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-200 transition-colors"
              title="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden relative">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-white z-10">
              <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-slate-600 font-medium">Memuat preview...</p>
            </div>
          )}
          <div className="w-full h-full">{renderContent()}</div>
        </div>
      </div>
    </div>
  );
}
