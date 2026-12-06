'use client'

import { useQuery } from '@tanstack/react-query'
import { Megaphone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export default function LiveAnnouncement() {
  const { data } = useQuery({
    queryKey: ['announcements'],
    queryFn: () => fetch('/api/announcements').then(r => r.json()),
    refetchInterval: 60000,
  })

  const announcements = Array.isArray(data) ? data : (data?.announcements || [])

  if (announcements.length === 0) return null

  const announcementText = announcements
    .map((a: { title: string }) => `📢 ${a.title}`)
    .join('  •  ')

  // Calculate animation duration based on text length
  const textWidth = announcementText.length * 7
  const speed = 80
  const duration = Math.max(Math.min(textWidth / speed, 40), 10)

  return (
    <div className="bg-[#003527] text-white py-2 overflow-hidden relative">
      <div className="flex items-center max-w-full">
        {/* INFO badge — fixed, never scrolls */}
        <div className="bg-[#cca72f] text-[#003527] px-3 py-1 text-xs font-bold flex items-center gap-1 shrink-0 z-10 rounded-r-md">
          <Megaphone className="h-3 w-3" />
          INFO
        </div>
        {/* Marquee area — starts AFTER badge with ml-3 gap.
            overflow-hidden clips text at the badge boundary so text
            never appears behind/under the badge. */}
        <div className="flex-1 overflow-hidden ml-3">
          <div
            className="whitespace-nowrap text-sm inline-block"
            style={{
              animation: `marquee-scroll ${duration}s linear infinite`,
              paddingLeft: '0.5rem',
            }}
          >
            <span>{announcementText}</span>
            <span className="px-8" aria-hidden="true">•</span>
            <span aria-hidden="true">{announcementText}</span>
          </div>
        </div>
      </div>
      <style jsx>{`
        @keyframes marquee-scroll {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  )
}
