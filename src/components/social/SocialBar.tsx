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
    // ============ Share — Text-only (reliable across ALL WhatsApp versions) ============
    // CRITICAL: Sharing with files (image) is UNRELIABLE in WhatsApp.
    // - Android v15: drops `text` param when files attached → judul hilang
    // - Android v8: sometimes shows image but not text
    // - Some browsers: file share fails silently
    //
    // FIX: Always use text-only share. WhatsApp will crawl the article URL
    // for og:title + og:image preview automatically. This is more reliable
    // than sharing image as file.
    //
    // The share text includes the title prominently so even if WhatsApp
    // hasn't cached the link preview yet, the title is visible in the text.
    const shareUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/${itemType === 'news' ? 'berita' : 'dakwah'}/${itemId}`
      : ''

    // Share text — title FIRST (prominent), then URL.
    // WhatsApp shows this text in the message body.
    // WhatsApp ALSO crawls the URL for og:image + og:title preview.
    const shareText = `${itemTitle}\n\nBaca selengkapnya: ${shareUrl}`

    // Use native share sheet (bawaan HP) — text only, no files
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: itemTitle,
          text: shareText,
          url: shareUrl,
        })
        return
      } catch {
        // User cancelled or share failed — fall through to WhatsApp direct
      }
    }

    // Fallback for desktop browsers without Web Share API:
    // Open WhatsApp directly with text (title + URL)
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank')
    }
  }, [itemType, itemId, itemTitle, itemImage])

  return (
    <div className="relative">
      {/* Action bar — minimal, no transitions, no rounded (clean, instant) */}
      <div className="flex items-center gap-2 sm:gap-3 mt-3 pt-3 border-t border-[#e4e2de]">
        {/* Like button — optimistic update for instant feedback */}
        <button
          onClick={handleLike}
          className={`inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[44px] rounded-md text-xs font-medium ${
            liked
              ? 'bg-[#ba1a1a]/10 text-[#ba1a1a]'
              : 'bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/10'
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
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[44px] rounded-md text-xs font-medium bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/10"
          aria-label={`Lihat ${commentCount} komentar`}
        >
          <MessageCircle className="h-4 w-4" />
          <span>{commentCount > 0 ? commentCount : 'Komentar'}</span>
        </button>

        {/* Share button — native share sheet (bawaan HP) */}
        <button
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[44px] rounded-md text-xs font-medium bg-[#f5f3ef] text-[#404944] hover:bg-[#064e3b]/10 ml-auto"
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
