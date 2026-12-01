'use client'

import { useState, useEffect, useCallback } from 'react'
import { Heart, MessageCircle, Share2 } from 'lucide-react'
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
  // If API fails, revert the UI change.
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

  // ============ Share — Native Web Share API only (bawaan HP) ============
  // Use navigator.share() which opens the NATIVE share sheet from the OS
  // (Android share sheet, iOS share sheet). This is what user prefers —
  // no custom dropdown, just the phone's built-in share menu.
  //
  // WhatsApp/Facebook crawlers will fetch og:image from the article URL
  // to generate the link preview (thumbnail image).
  const handleShare = useCallback(async () => {
    // ============ Share — Native Web Share API + WhatsApp compatibility ============
    // CRITICAL: WhatsApp on Android v15 ignores the `url` parameter when sharing
    // with files (image). The link doesn't appear in the message body.
    // Fix: ALWAYS include the URL in the `text` parameter, not just in `url`.
    // This ensures the link is visible as clickable text in ALL WhatsApp versions
    // (Android v8 through v15, iOS, Web).
    //
    // Strategy:
    // 1. If Web Share API + image file supported: share image + text (with URL inline)
    // 2. If Web Share API only (no file): share text + url
    // 3. Fallback (desktop/old browsers): open WhatsApp direct with text+URL
    const shareUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/${itemType === 'news' ? 'berita' : 'dakwah'}/${itemId}`
      : ''

    // Share text — ALWAYS includes URL inline (not just in `url` param).
    // This is the key fix: WhatsApp v15 drops `url` param when files are attached,
    // but keeps `text` param. So we put URL inside text.
    const shareText = `${itemTitle}\n\nBaca selengkapnya: ${shareUrl}`

    // Try to share image as file (mobile native — shows image in share sheet)
    if (typeof navigator !== 'undefined' && navigator.share && itemImage) {
      try {
        // Fetch the image as a blob to share as a file
        const response = await fetch(itemImage, { mode: 'cors' })
        if (response.ok) {
          const blob = await response.blob()
          const file = new File([blob], `${itemType}-${itemId}.jpg`, {
            type: blob.type || 'image/jpeg',
          })
          // Check if the browser supports sharing files
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: itemTitle,
              text: shareText,  // URL included in text (WhatsApp v15 compatible)
              url: shareUrl,    // Also pass url param (some apps use it)
              files: [file],
            })
            return
          }
        }
      } catch {
        // File fetch/share failed — fall through to text-only share
      }
    }

    // Text-only share (no image file) — still uses native share sheet
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: itemTitle,
          text: shareText,  // URL included in text
          url: shareUrl,
        })
        return
      } catch {
        // User cancelled or share failed — fall through to WhatsApp direct
      }
    }

    // Fallback for desktop browsers without Web Share API:
    // Open WhatsApp directly with text (URL included)
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank')
    }
  }, [itemType, itemId, itemTitle, itemImage])

  return (
    <div className="relative">
      {/* Action bar — touch targets min 44px height (Apple HIG standard) */}
      <div className="flex items-center gap-2 sm:gap-3 mt-3 pt-3 border-t border-[#e4e2de]">
        {/* Like button — optimistic update for instant feedback */}
        <button
          onClick={handleLike}
          className={`inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[44px] rounded-lg text-xs font-medium transition-colors ${
            liked
              ? 'bg-[#ba1a1a]/10 text-[#ba1a1a]'
              : 'bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/8'
          }`}
          aria-pressed={liked}
          aria-label={liked ? 'Hapus suka' : 'Suka'}
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
          <span>{likes > 0 ? likes : 'Suka'}</span>
        </button>

        {/* Comment button — opens floating panel */}
        <button
          onClick={handleCommentClick}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[44px] rounded-lg text-xs font-medium bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/8 transition-colors"
          aria-label={`Lihat ${commentCount} komentar`}
        >
          <MessageCircle className="h-4 w-4" />
          <span>{commentCount > 0 ? commentCount : 'Komentar'}</span>
        </button>

        {/* Share button — native share sheet (bawaan HP) */}
        <button
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[44px] rounded-lg text-xs font-medium bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/8 transition-colors ml-auto"
          aria-label="Bagikan"
        >
          <Share2 className="h-4 w-4" />
          <span className="hidden sm:inline">Bagikan</span>
        </button>
      </div>
    </div>
  )
}

export default SocialBar
