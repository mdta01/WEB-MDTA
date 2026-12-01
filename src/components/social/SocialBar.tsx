'use client'

import { useState, useEffect, useCallback } from 'react'
import { Heart, MessageCircle, Share2, Facebook, MessageCircle as WhatsApp, Link2, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCommentStore } from '@/store/useCommentStore'

interface SocialBarProps {
  itemType: 'news' | 'dakwah'
  itemId: string
  itemTitle: string
  /** Article image URL — included in WhatsApp/Facebook share for preview */
  itemImage?: string
}

// Generate or get session ID from localStorage
function getSessionId(): string {
  if (typeof window === 'undefined') return ''
  let sid = localStorage.getItem('mdta_session_id')
  if (!sid) {
    sid = 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10)
    localStorage.setItem('mdta_session_id', sid)
  }
  return sid
}

export function SocialBar({ itemType, itemId, itemTitle, itemImage }: SocialBarProps) {
  const [likes, setLikes] = useState(0)
  const [liked, setLiked] = useState(false)
  const [commentCount, setCommentCount] = useState(0)
  const [showShare, setShowShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const [sharing, setSharing] = useState(false)

  const openCommentPanel = useCommentStore((s) => s.open)

  const apiBase = itemType === 'news' ? `/api/news/${itemId}/interactions` : `/api/dakwah/${itemId}/interactions`

  useEffect(() => {
    // Fetch initial interactions (likes + comment count only — comments list loaded on panel open)
    fetch(apiBase)
      .then(r => r.json())
      .then(data => {
        setLikes(data.likes || 0)
        setCommentCount((data.comments || []).length)
      })
      .catch(() => {})
  }, [apiBase])

  // ============ Optimistic Like ============
  // Immediately update UI for instant feedback, then send API request.
  // If API fails, revert the UI change. This eliminates the "lag" users feel
  // when clicking Like — the heart fills instantly, count updates instantly.
  const handleLike = useCallback(async () => {
    const sid = getSessionId()
    if (!sid) return

    // Snapshot current state for potential rollback
    const prevLiked = liked
    const prevLikes = likes

    // Optimistic update — INSTANT UI feedback
    const newLiked = !prevLiked
    const newLikes = newLiked ? prevLikes + 1 : Math.max(0, prevLikes - 1)
    setLiked(newLiked)
    setLikes(newLikes)

    try {
      const res = await fetch(apiBase, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'like', sessionId: sid }),
      })
      const data = await res.json()
      if (res.ok) {
        // Sync with server's authoritative state
        setLiked(data.liked)
        setLikes(data.likes)
      } else {
        // Revert on failure
        setLiked(prevLiked)
        setLikes(prevLikes)
      }
    } catch {
      // Revert on network error
      setLiked(prevLiked)
      setLikes(prevLikes)
    }
  }, [liked, likes, apiBase])

  // Open the floating comment panel
  const handleCommentClick = () => {
    openCommentPanel(itemType, itemId, itemTitle)
  }

  // ============ Share with image ============
  // Build share URL that points to the website with the article section.
  // For WhatsApp/Facebook: the URL is included in the share text.
  // WhatsApp crawls the URL for og:image meta tags to show preview.
  // We use the /api/og endpoint which generates a dynamic OG image with
  // the article title overlaid on the hero image.
  const shareUrl = typeof window !== 'undefined'
    ? window.location.origin + `/?page=${itemType === 'news' ? 'berita' : 'dakwah'}`
    : ''

  // OG image URL — Cloudinary text overlay with article title.
  // This is what WhatsApp/Facebook will show as the preview image.
  const ogImageUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/api/og?title=${encodeURIComponent(itemTitle)}&type=${itemType}`
    : ''

  // WhatsApp share text — includes title + URL.
  // WhatsApp will crawl the URL for og:image/og:title to show preview.
  // We also include the article image URL directly in the text as fallback.
  const whatsappText = itemImage
    ? `${itemTitle}\n\n${itemImage}\n\nBaca selengkapnya: ${shareUrl}`
    : `${itemTitle}\n\nBaca selengkapnya: ${shareUrl}`
  const waUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`

  // Facebook share — Facebook crawls the URL for og:image/og:title
  const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`

  const handleShare = async () => {
    setSharing(true)

    // Try Web Share API first (mobile native sharing)
    // Supports sharing files (images) on supported browsers
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        // If we have an image URL, try to share it as a file (mobile only)
        if (itemImage) {
          try {
            const response = await fetch(itemImage, { mode: 'cors' })
            if (response.ok) {
              const blob = await response.blob()
              const file = new File([blob], 'berita.jpg', { type: blob.type || 'image/jpeg' })
              // Check if navigator.canShare with files
              if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                  title: itemTitle,
                  text: itemTitle,
                  url: shareUrl,
                  files: [file],
                })
                setSharing(false)
                return
              }
            }
          } catch {
            // If file fetch fails (CORS etc.), fall through to text-only share
          }
        }

        // Text-only share (no image file)
        await navigator.share({ title: itemTitle, text: itemTitle, url: shareUrl })
        setSharing(false)
        return
      } catch {
        // User cancelled or share failed — show fallback options
      }
    }

    // Fallback — show share options dropdown
    setShowShare(true)
    setSharing(false)
  }

  const copyUrl = () => {
    navigator.clipboard?.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative">
      {/* Action bar */}
      <div className="flex items-center gap-1 sm:gap-2 mt-3 pt-3 border-t border-[#e4e2de]">
        {/* Like button — optimistic update for instant feedback */}
        <button
          onClick={handleLike}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all active:scale-95 ${
            liked
              ? 'bg-[#ba1a1a]/10 text-[#ba1a1a]'
              : 'bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/8'
          }`}
          aria-pressed={liked}
          aria-label={liked ? 'Hapus suka' : 'Suka'}
        >
          <motion.span
            animate={liked ? { scale: [1, 1.3, 1] } : { scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
          </motion.span>
          <span>{likes > 0 ? likes : 'Suka'}</span>
        </button>

        {/* Comment button — opens floating panel */}
        <button
          onClick={handleCommentClick}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/8 transition-all active:scale-95"
          aria-label={`Lihat ${commentCount} komentar`}
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>{commentCount > 0 ? commentCount : 'Komentar'}</span>
        </button>

        {/* Share button */}
        <button
          onClick={handleShare}
          disabled={sharing}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/8 transition-all active:scale-95 ml-auto disabled:opacity-50"
          aria-label="Bagikan"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{sharing ? 'Membuka...' : 'Bagikan'}</span>
        </button>
      </div>

      {/* Share options dropdown */}
      <AnimatePresence>
        {showShare && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute bottom-full right-0 mb-2 bg-[#ffffff] rounded-xl shadow-premium-lg border border-[#e4e2de] p-2 z-20 min-w-[200px]"
          >
            <button onClick={() => setShowShare(false)} className="absolute top-1 right-1 text-[#404944]/50 hover:text-[#003527]" aria-label="Tutup">
              <X className="h-3 w-3" />
            </button>
            <div className="space-y-1 pt-4">
              {/* WhatsApp — includes article title + image URL + page URL */}
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#f5f3ef] text-xs text-[#404944] transition-colors">
                <WhatsApp className="h-4 w-4 text-[#064e3b]" /> WhatsApp
              </a>
              {/* Facebook — crawls shareUrl for og:image */}
              <a href={fbUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#f5f3ef] text-xs text-[#404944] transition-colors">
                <Facebook className="h-4 w-4 text-[#003527]" /> Facebook
              </a>
              {/* Copy link */}
              <button onClick={copyUrl} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#f5f3ef] text-xs text-[#404944] transition-colors">
                <Link2 className="h-4 w-4 text-[#895033]" /> {copied ? 'Tersalin!' : 'Salin Link'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default SocialBar
