import { useState, useEffect, useRef } from 'react'
import socket from './socket'
import ScribbleCanvas from './ScribbleCanvas'
import CatCompanion from './CatCompanion'

const rtcConfig = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
}

const EMOJIS = ['❤️', '😂', '🔥', '👏', '😮', '😭', '😍', '🎉']

const DEFAULT_ROOM_FEATURES = {
  videoChat: true,
  textChat: true,
  scribble: false,
  reactions: true
}

const CAT_DESIGNS = {
  starting: { name: 'Milo', message: 'Let’s watch together! ♡' },
  waiting: { name: 'Mochi', message: 'Movie night?' },
  watching: { name: 'Ash', message: 'Enjoy the movie!' },
  sleeping: { name: 'Tofu', message: 'Zzz... just a little nap' },
  celebrating: { name: 'Oreo', message: 'YAY! HALF WAY THERE!' },
  completed: { name: 'Pip', message: 'Movie completed! What a watch! ♡' },
  goodbye: { name: 'Ginger', message: 'See you next time! ♡' }
}

const MOOD_TO_ACTION = {
  starting: 'waving',
  waiting: 'peeking',
  watching: 'peeking',
  sleeping: 'sleeping',
  celebrating: 'jumping',
  completed: 'completed',
  goodbye: 'waving'
}

const CAT_OVERLAY_STYLES = `
.movie-stage {
  position: relative !important;
  overflow: hidden !important;
  container-type: inline-size;
}

.mewvie-cat-corner {
  position: absolute !important;
  z-index: 15 !important;
  top: 10px !important;
  right: 12px !important;
  left: auto !important;
  bottom: auto !important;
  margin: 0 !important;
  width: auto !important;
  height: auto !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-end !important;
  pointer-events: none !important;
  opacity: 0.94;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, .25));
  animation: catCornerEnter .4s ease-out both;
}

.mewvie-cat-bubble {
  position: relative;
  z-index: 5;
  margin-bottom: -6px;
  padding: 5px 10px;
  border: 1px solid rgba(255, 225, 220, .35);
  border-radius: 12px 12px 4px 12px;
  background: rgba(35, 27, 36, .92);
  color: #ffe5d8;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 4px 14px #0003;
  animation: catBubbleIn .35s ease both;
}

.mewvie-cat-waiting,
.mewvie-cat-watching {
  top: 14px !important;
  right: 0 !important;
}

.mewvie-cat-waiting .mewvie-cat-bubble,
.mewvie-cat-watching .mewvie-cat-bubble {
  margin-right: 12px;
  margin-bottom: -4px;
}

.mewvie-cat-peek-wrap {
  line-height: 0;
  transform: rotate(-90deg);
  transform-origin: center;
  margin-right: -6px;
}

@keyframes catCornerEnter {
  from { opacity: 0; transform: translateY(-6px) scale(.88); }
  to { opacity: 0.94; transform: translateY(0) scale(1); }
}

@keyframes catBubbleIn {
  from { opacity: 0; transform: translateY(4px) scale(.9); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (max-width: 600px) {
  .mewvie-cat-corner {
    transform: scale(.78);
    transform-origin: top right;
  }
}
`

/* -------------------- ICONS & MASCOT -------------------- */

const OriginalMewvieCat = ({ className = 'w-16 h-16' }) => (
  <svg
    className={className}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Cat Face & Ears Base */}
    <path
      d="M26 38L20 12L44 26C48 25 52 25 56 26L80 12L74 38C82 44 84 52 82 60C79 72 68 79 50 79C32 79 21 72 18 60C16 52 18 44 26 38Z"
      fill="#efb8a0"
      stroke="#fce6db"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    {/* Inner Ears */}
    <path d="M25 35L22 17L38 27" fill="#e59595" opacity="0.5" />
    <path d="M75 35L78 17L62 27" fill="#e59595" opacity="0.5" />
    {/* Eyes (Happy Closed Curves) */}
    <path
      d="M32 46C35 42 39 42 41 46"
      stroke="#2d201c"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M59 46C62 42 66 42 68 46"
      stroke="#2d201c"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Blushing Cheeks */}
    <circle cx="28" cy="54" r="5" fill="#e59595" opacity="0.65" />
    <circle cx="72" cy="54" r="5" fill="#e59595" opacity="0.65" />
    {/* Whiskers */}
    <path d="M19 50H11 M19 54H10 M20 58H12" stroke="#2d201c" strokeWidth="2" strokeLinecap="round" />
    <path d="M81 50H89 M81 54H90 M80 58H88" stroke="#2d201c" strokeWidth="2" strokeLinecap="round" />
    {/* Nose and Mouth */}
    <path
      d="M44 54C46 57 48 57 50 54C52 57 54 57 56 54"
      stroke="#2d201c"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
)

function MicIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
      <path className="slash" d="M4 4l16 16" />
    </svg>
  )
}

function CameraIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="6" width="13" height="12" rx="2.5" />
      <path d="m16 10 5-3v10l-5-3" />
      <path className="slash" d="M4 4l16 16" />
    </svg>
  )
}

function MewvieLogo({ small = false }) {
  return (
    <div className={`mewvie-logo ${small ? 'small' : ''}`}>
      <OriginalMewvieCat className={small ? 'w-9 h-9 shrink-0' : 'w-14 h-14 shrink-0'} />
      <span>Mewvie</span>
    </div>
  )
}

/* -------------------- LANDING PAGE -------------------- */

const LANDING_FEATURES = [
  {
    key: 'videoChat',
    label: 'Camera & voice chat',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="6" width="14" height="12" rx="2.5" />
        <path d="M22 8.5l-6 3.5 6 3.5V8.5Z" />
      </svg>
    )
  },
  {
    key: 'textChat',
    label: 'Text chat',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
      </svg>
    )
  },
  {
    key: 'scribble',
    label: 'Scribble / doodle',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
      </svg>
    )
  },
  {
    key: 'reactions',
    label: 'Emoji reactions',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
        <circle cx="9" cy="10" r="0.8" fill="currentColor" stroke="none" />
        <circle cx="15" cy="10" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    )
  }
]

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create your room',
    description: 'Pick a display name, choose the room features you want, and get a private 6-character invite code in seconds.'
  },
  {
    step: '02',
    title: 'Share your movie',
    description: 'Select any video file directly from your computer. It streams straight to friends — no uploads or waiting.'
  },
  {
    step: '03',
    title: 'Watch & hang out',
    description: 'Playback stays synced for everyone while you chat, react with emojis, hop on cam/mic, or doodle together.'
  }
]

const ABOUT_HIGHLIGHTS = [
  {
    title: 'Private by design',
    description: 'Your video streams peer-to-peer between you and your guests, so files never sit on a third-party server.'
  },
  {
    title: 'Host in full control',
    description: 'Toggle camera, text chat, scribble, or reactions for the whole room — or manage permissions per guest anytime.'
  },
  {
    title: 'Made to feel cosy',
    description: 'Warm dark & light modes, floating messages, gentle cat companions, and a clean layout built for long nights.'
  }
]

function MewvieLanding({
  name,
  setName,
  roomCode,
  setRoomCode,
  roomFeatures,
  setRoomFeatures,
  onCreateRoom,
  onJoinRoom,
  error,
  theme,
  onToggleTheme
}) {
  const isDark = theme === 'dark'

  const toggleFeature = key => {
    setRoomFeatures(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  const scrollToSection = id => {
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const camelCardClass = isDark
    ? 'bg-[#1a1816]/95 border border-[#d9a87c]/45 ring-1 ring-[#d9a87c]/20 shadow-[0_0_24px_rgba(217,168,124,0.14),0_20px_50px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(243,209,173,0.22)]'
    : 'bg-white/95 border border-[#c89262]/45 ring-1 ring-[#c89262]/15 shadow-[0_0_20px_rgba(200,146,98,0.14),0_18px_40px_rgba(68,42,24,0.08),inset_0_1px_0_rgba(255,244,230,0.85)]'

  const camelSubCardClass = isDark
    ? 'bg-[#1a1816]/85 border border-[#d9a87c]/30 ring-1 ring-[#d9a87c]/10 shadow-[0_0_18px_rgba(217,168,124,0.08),inset_0_1px_0_rgba(243,209,173,0.14)]'
    : 'bg-white/90 border border-[#c89262]/30 ring-1 ring-[#c89262]/10 shadow-[0_10px_28px_rgba(68,42,24,0.06),inset_0_1px_0_rgba(255,244,230,0.8)]'

  return (
    <div
      id="top"
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        isDark
          ? 'bg-[#121212] text-[#f5efe8]'
          : 'bg-[#f8f3ec] text-[#261f1a]'
      }`}
    >
      {/* Clean top-right navbar (no duplicate logo on the left) */}
      <header className="w-full max-w-6xl mx-auto px-6 sm:px-10 pt-6 pb-2 flex items-center justify-end gap-5 sm:gap-7">
        <button
          type="button"
          onClick={() => scrollToSection('how-it-works')}
          className={`text-sm font-medium transition-colors cursor-pointer ${
            isDark
              ? 'text-[#b5aba1] hover:text-[#e3b587]'
              : 'text-[#6c5e52] hover:text-[#8f5f35]'
          }`}
        >
          How it works
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('about')}
          className={`text-sm font-medium transition-colors cursor-pointer ${
            isDark
              ? 'text-[#b5aba1] hover:text-[#e3b587]'
              : 'text-[#6c5e52] hover:text-[#8f5f35]'
          }`}
        >
          About
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
            isDark
              ? 'bg-[#1d1a18] border-[#d9a87c]/30 text-[#f2e8dc] hover:border-[#d9a87c]/60'
              : 'bg-white border-[#c89262]/35 text-[#2c231d] hover:border-[#c89262]/70 shadow-sm'
          }`}
          title="Toggle light/dark mode"
        >
          <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
          <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
        </button>
      </header>

      {/* Main hero split */}
      <main className="w-full max-w-6xl mx-auto px-6 sm:px-10 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Centered left column with larger logo and title */}
        <section className="lg:col-span-5 flex flex-col items-center text-center">
          <div className="relative mb-6">
            <div
              className="absolute -inset-3 rounded-full blur-2xl pointer-events-none"
              style={{
                background: isDark
                  ? 'radial-gradient(circle, rgba(223,177,134,0.32) 0%, rgba(223,177,134,0) 70%)'
                  : 'radial-gradient(circle, rgba(200,146,98,0.28) 0%, rgba(200,146,98,0) 70%)'
              }}
            />
            <OriginalMewvieCat className="relative w-32 h-32 sm:w-36 sm:h-36 drop-shadow-[0_12px_28px_rgba(217,168,124,0.3)]" />
          </div>

          <h1
            className="text-6xl sm:text-7xl font-black tracking-tight leading-none mb-3.5"
            style={{ color: isDark ? '#dfb186' : '#a87447' }}
          >
            Mewvie
          </h1>

          <p
            className={`text-xs sm:text-sm font-bold tracking-[0.28em] uppercase mb-8 ${
              isDark ? 'text-[#e3b587]' : 'text-[#8c6038]'
            }`}
          >
            YOUR LITTLE MOVIE UNIVERSE
          </p>

          <h2 className="text-3xl sm:text-[2.6rem] font-bold leading-tight tracking-tight mb-4 max-w-lg">
            Movie nights feel better{' '}
            <em
              className="italic font-serif font-semibold"
              style={{ color: isDark ? '#e6b88a' : '#a87447' }}
            >
              together.
            </em>
          </h2>

          <p
            className={`text-lg sm:text-[1.15rem] leading-relaxed max-w-md mb-8 ${
              isDark ? 'text-[#aba298]' : 'text-[#5e5147]'
            }`}
          >
            A cosy little space to watch, laugh and hang out.
          </p>

          <p
            className={`text-xs sm:text-sm tracking-wide ${
              isDark ? 'text-[#7f766e]' : 'text-[#8b7b6e]'
            }`}
          >
            Made for movie nights and midnight snacks ♡
          </p>
        </section>

        {/* Right column room card with shiny camel border */}
        <section className="lg:col-span-7 flex justify-center lg:justify-end">
          <div
            className={`relative w-full max-w-[560px] rounded-[28px] p-6 sm:p-9 overflow-hidden transition-all ${camelCardClass}`}
          >
            {/* Top-edge shiny camel highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-[1.5px]"
              style={{
                background: isDark
                  ? 'linear-gradient(90deg, transparent 0%, rgba(243,209,173,0.78) 50%, transparent 100%)'
                  : 'linear-gradient(90deg, transparent 0%, rgba(200,146,98,0.6) 50%, transparent 100%)'
              }}
            />

            {/* Display name */}
            <div className="mb-7">
              <label
                htmlFor="mewvie-display-name"
                className={`block text-sm font-semibold mb-2.5 ${
                  isDark ? 'text-[#f2eae1]' : 'text-[#2b221c]'
                }`}
              >
                Your display name
              </label>
              <input
                id="mewvie-display-name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="What should we call you?"
                maxLength={24}
                className={`w-full px-4 py-3.5 rounded-2xl text-sm border outline-none transition-all ${
                  isDark
                    ? 'bg-[#121110] border-[#d9a87c]/20 text-[#f5efe8] placeholder:text-[#6f665e] focus:border-[#d9a87c]/75 focus:ring-2 focus:ring-[#d9a87c]/20'
                    : 'bg-[#fcf9f4] border-[#c89262]/25 text-[#241d18] placeholder:text-[#9c8e80] focus:border-[#c89262]/75 focus:ring-2 focus:ring-[#c89262]/20'
                }`}
              />
            </div>

            {/* Create room heading */}
            <div className="mb-5">
              <h3 className="text-xl font-bold tracking-tight mb-1">
                Create a room
              </h3>
              <p
                className={`text-sm ${
                  isDark ? 'text-[#9e948a]' : 'text-[#6c5e52]'
                }`}
              >
                Start a movie night and invite your favourite people.
              </p>
            </div>

            {/* Feature toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {LANDING_FEATURES.map(feature => {
                const enabled = Boolean(roomFeatures[feature.key])
                return (
                  <button
                    key={feature.key}
                    type="button"
                    onClick={() => toggleFeature(feature.key)}
                    aria-pressed={enabled}
                    className={`group flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      enabled
                        ? isDark
                          ? 'bg-[#261f19] border-[#d9a87c]/55 text-[#f7efe6]'
                          : 'bg-[#f8ede1] border-[#c89262]/60 text-[#2b221c]'
                        : isDark
                          ? 'bg-[#141312] border-white/10 text-[#867d75] hover:border-[#d9a87c]/30'
                          : 'bg-[#f5f0e9] border-black/10 text-[#7c6f64] hover:border-[#c89262]/35'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={
                          enabled
                            ? isDark
                              ? 'text-[#e3b587]'
                              : 'text-[#a87447]'
                            : 'opacity-70'
                        }
                      >
                        {feature.icon}
                      </span>
                      <span className="text-sm font-medium truncate">
                        {feature.label}
                      </span>
                    </span>

                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                        enabled
                          ? isDark
                            ? 'bg-[#dfb186] border-[#dfb186] text-[#1a1510]'
                            : 'bg-[#b7804f] border-[#b7804f] text-white'
                          : isDark
                            ? 'bg-transparent border-white/25'
                            : 'bg-white border-black/20'
                      }`}
                    >
                      {enabled && (
                        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3.5 8.5 6.5 11.5 12.5 5" />
                        </svg>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={onCreateRoom}
              className="w-full py-3.5 px-6 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99]"
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, #e5be96 0%, #d49f71 100%)'
                  : 'linear-gradient(135deg, #c99462 0%, #a87447 100%)',
                color: isDark ? '#1c150f' : '#ffffff',
                boxShadow: isDark
                  ? '0 10px 28px rgba(217,168,124,0.28)'
                  : '0 10px 24px rgba(168,116,71,0.28)'
              }}
            >
              <span>Create movie room</span>
              <span aria-hidden="true">↗</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-4 my-6">
              <div className={`h-px flex-1 ${isDark ? 'bg-[#d9a87c]/18' : 'bg-[#c89262]/22'}`} />
              <span
                className={`text-[11px] font-semibold tracking-[0.18em] uppercase ${
                  isDark ? 'text-[#8c8177]' : 'text-[#8a7a6c]'
                }`}
              >
                OR JOIN YOUR FRIENDS
              </span>
              <div className={`h-px flex-1 ${isDark ? 'bg-[#d9a87c]/18' : 'bg-[#c89262]/22'}`} />
            </div>

            {/* Join room row */}
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={roomCode}
                onChange={e =>
                  setRoomCode(
                    e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 6)
                  )
                }
                onKeyDown={e => {
                  if (e.key === 'Enter') onJoinRoom()
                }}
                maxLength={6}
                placeholder="ROOM CODE"
                className={`flex-1 px-4 py-3.5 rounded-2xl text-sm font-semibold tracking-[0.18em] border outline-none transition-all ${
                  isDark
                    ? 'bg-[#121110] border-[#d9a87c]/20 text-[#f5efe8] placeholder:text-[#6f665e] focus:border-[#d9a87c]/75 focus:ring-2 focus:ring-[#d9a87c]/20'
                    : 'bg-[#fcf9f4] border-[#c89262]/25 text-[#241d18] placeholder:text-[#9c8e80] focus:border-[#c89262]/75 focus:ring-2 focus:ring-[#c89262]/20'
                }`}
              />

              <button
                type="button"
                onClick={onJoinRoom}
                className={`px-6 py-3.5 rounded-2xl text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                  isDark
                    ? 'bg-transparent border-[#d9a87c]/45 text-[#f5efe8] hover:bg-[#d9a87c]/12 hover:border-[#d9a87c]/75'
                    : 'bg-white border-[#c89262]/50 text-[#2b221c] hover:bg-[#f8ede1] hover:border-[#c89262]/80'
                }`}
              >
                Join room
              </button>
            </div>

            {error && (
              <p className="mt-4 text-sm font-medium text-rose-400 text-center">
                {error}
              </p>
            )}
          </div>
        </section>
      </main>

      {/* How it works section */}
      <section
        id="how-it-works"
        className="w-full max-w-6xl mx-auto px-6 sm:px-10 py-16 lg:py-20 scroll-mt-6"
      >
        <div className="text-center max-w-xl mx-auto mb-12">
          <p
            className={`text-xs font-bold tracking-[0.26em] uppercase mb-3 ${
              isDark ? 'text-[#e3b587]' : 'text-[#8c6038]'
            }`}
          >
            How it works
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            Start a movie night in three steps
          </h2>
          <p className={isDark ? 'text-[#9e948a]' : 'text-[#6c5e52]'}>
            No accounts, no downloads, no complicated setup. Just open a room and press play.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS_STEPS.map(item => (
            <div
              key={item.step}
              className={`relative rounded-3xl p-7 overflow-hidden ${camelSubCardClass}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px"
                style={{
                  background: isDark
                    ? 'linear-gradient(90deg, transparent 0%, rgba(243,209,173,0.55) 50%, transparent 100%)'
                    : 'linear-gradient(90deg, transparent 0%, rgba(200,146,98,0.45) 50%, transparent 100%)'
                }}
              />
              <span
                className={`inline-block text-xs font-bold tracking-[0.2em] mb-4 ${
                  isDark ? 'text-[#e3b587]' : 'text-[#a87447]'
                }`}
              >
                STEP {item.step}
              </span>
              <h3 className="text-lg font-bold mb-2">{item.title}</h3>
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#a3998f]' : 'text-[#5e5147]'
                }`}
              >
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* About section */}
      <section
        id="about"
        className="w-full max-w-6xl mx-auto px-6 sm:px-10 pt-4 pb-20 scroll-mt-6"
      >
        <div
          className={`relative rounded-[28px] p-8 sm:p-12 overflow-hidden ${camelCardClass}`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px]"
            style={{
              background: isDark
                ? 'linear-gradient(90deg, transparent 0%, rgba(243,209,173,0.72) 50%, transparent 100%)'
                : 'linear-gradient(90deg, transparent 0%, rgba(200,146,98,0.55) 50%, transparent 100%)'
            }}
          />

          <div className="max-w-2xl mb-10">
            <p
              className={`text-xs font-bold tracking-[0.26em] uppercase mb-3 ${
                isDark ? 'text-[#e3b587]' : 'text-[#8c6038]'
              }`}
            >
              About Mewvie
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              Built for the people you miss watching movies with.
            </h2>
            <p
              className={`text-base leading-relaxed ${
                isDark ? 'text-[#aba298]' : 'text-[#5e5147]'
              }`}
            >
              Mewvie keeps movie nights simple, private, and warm — whether you are across the city or across time zones.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {ABOUT_HIGHLIGHTS.map(item => (
              <div key={item.title}>
                <h3
                  className={`text-base font-bold mb-2 ${
                    isDark ? 'text-[#f2eae1]' : 'text-[#2b221c]'
                  }`}
                >
                  {item.title}
                </h3>
                <p
                  className={`text-sm leading-relaxed ${
                    isDark ? 'text-[#9e948a]' : 'text-[#6c5e52]'
                  }`}
                >
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#d9a87c]/20">
            <p
              className={`text-xs ${
                isDark ? 'text-[#8a8077]' : 'text-[#847467]'
              }`}
            >
              Made for movie nights and midnight snacks ♡
            </p>

            <button
              type="button"
              onClick={() => scrollToSection('top')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                isDark
                  ? 'border-[#d9a87c]/45 text-[#e3b587] hover:bg-[#d9a87c]/12'
                  : 'border-[#c89262]/45 text-[#8c6038] hover:bg-[#f8ede1]'
              }`}
            >
              <span>Start a movie night</span>
              <span aria-hidden="true">↑</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

/* -------------------- MAIN APP -------------------- */

function App() {
  const [name, setName] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [currentRoom, setCurrentRoom] = useState(null)
  const [isHost, setIsHost] = useState(false)
  const [participants, setParticipants] = useState([])

  const [roomFeatures, setRoomFeatures] = useState({ ...DEFAULT_ROOM_FEATURES })

  const [error, setError] = useState('')
  const [notification, setNotification] = useState('')
  const [movieUrl, setMovieUrl] = useState('')
  const [movieName, setMovieName] = useState('')
  const [movieReady, setMovieReady] = useState(false)
  const [guestStreamReady, setGuestStreamReady] = useState(false)

  const [messages, setMessages] = useState([])
  const [messageInput, setMessageInput] = useState('')
  const [floatingMessages, setFloatingMessages] = useState([])
  const [showFloatingMessages, setShowFloatingMessages] = useState(true)
  const [floatingReactions, setFloatingReactions] = useState([])
  const [reactionsFeatureEnabled, setReactionsFeatureEnabled] = useState(true)
  const [scribbleHistory, setScribbleHistory] = useState([])

  const [videoPanelOpen, setVideoPanelOpen] = useState(true)
  const [chatPanelOpen, setChatPanelOpen] = useState(false)
  const [toolbarVisible, setToolbarVisible] = useState(true)

  const [micOn, setMicOn] = useState(false)
  const [camOn, setCamOn] = useState(false)
  const [localStream, setLocalStream] = useState(null)
  const [remoteStreams, setRemoteStreams] = useState({})

  const [theme, setTheme] = useState(
    () => localStorage.getItem('mewvie-theme') || 'dark'
  )

  const [catMood, setCatMood] = useState('waiting')
  const [catVisible, setCatVisible] = useState(false)
  const [movieProgress, setMovieProgress] = useState(0)

  const hostVideoRef = useRef(null)
  const guestVideoRef = useRef(null)
  const guestPlayerRef = useRef(null)
  const hostStreamRef = useRef(null)
  const localVideoRef = useRef(null)

  const callPeersRef = useRef(new Map())
  const callCandidateQueueRef = useRef(new Map())
  const moviePeersRef = useRef(new Map())
  const movieCandidateQueueRef = useRef(new Map())

  const currentRoomRef = useRef(null)
  const isHostRef = useRef(false)
  const localStreamRef = useRef(null)
  const toolbarTimerRef = useRef(null)
  const catTimerRef = useRef(null)
  const pauseCatTimerRef = useRef(null)
  const leaveTimerRef = useRef(null)
  const celebrationShownRef = useRef(false)
  const completedShownRef = useRef(false)
  const lastPlaybackEmitRef = useRef(0)
  const lastCatMoodRef = useRef('')
  const movieStartedRef = useRef(false)
  const leavingRef = useRef(false)

  const showCat = mood => {
    if (lastCatMoodRef.current === mood && catVisible) return

    lastCatMoodRef.current = mood
    setCatMood(mood)
    setCatVisible(true)

    clearTimeout(catTimerRef.current)

    const duration =
      mood === 'starting' ? 4300 :
      mood === 'completed' ? 5600 :
      mood === 'goodbye' ? 1650 :
      4200

    catTimerRef.current = setTimeout(() => {
      setCatVisible(false)

      if (mood === 'starting') {
        const player = isHostRef.current
          ? hostVideoRef.current
          : guestVideoRef.current

        if (player && !player.paused && !player.ended) {
          showCat('watching')
        }
      }
    }, duration)
  }

  const scheduleSleepCat = checkStillPaused => {
    clearTimeout(pauseCatTimerRef.current)
    pauseCatTimerRef.current = setTimeout(() => {
      if (checkStillPaused()) {
        showCat('sleeping')
      }
    }, 750)
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('mewvie-theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(previous => previous === 'dark' ? 'light' : 'dark')
  }

  useEffect(() => {
    currentRoomRef.current = currentRoom
    isHostRef.current = isHost
  }, [currentRoom, isHost])

  useEffect(() => {
    localStreamRef.current = localStream

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream || null
    }
  }, [localStream])

  useEffect(() => {
    if (!notification) return

    const timer = setTimeout(() => setNotification(''), 3000)
    return () => clearTimeout(timer)
  }, [notification])

  const showToolbar = () => {
    setToolbarVisible(true)
    clearTimeout(toolbarTimerRef.current)

    toolbarTimerRef.current = setTimeout(() => {
      setToolbarVisible(false)
    }, 3500)
  }

  const pinToolbar = () => {
    setToolbarVisible(true)
    clearTimeout(toolbarTimerRef.current)
  }

  useEffect(() => {
    showToolbar()

    return () => {
      clearTimeout(toolbarTimerRef.current)
      clearTimeout(catTimerRef.current)
      clearTimeout(pauseCatTimerRef.current)
      clearTimeout(leaveTimerRef.current)
    }
  }, [])

  const closeAllConnections = () => {
    moviePeersRef.current.forEach(peer => peer.close())
    moviePeersRef.current.clear()
    movieCandidateQueueRef.current.clear()

    callPeersRef.current.forEach(peer => peer.close())
    callPeersRef.current.clear()
    callCandidateQueueRef.current.clear()

    if (hostStreamRef.current) {
      hostStreamRef.current.getTracks().forEach(track => track.stop())
      hostStreamRef.current = null
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop())
      localStreamRef.current = null
    }

    setLocalStream(null)
    setRemoteStreams({})
    setMicOn(false)
    setCamOn(false)
  }

  const optimizeVideoSender = async sender => {
    try {
      const parameters = sender.getParameters()

      if (!parameters.encodings) {
        parameters.encodings = [{}]
      }

      parameters.encodings[0].maxBitrate = 8000000
      parameters.encodings[0].maxFramerate = 60
      parameters.degradationPreference = 'maintain-resolution'

      await sender.setParameters(parameters)
    } catch (err) {
      console.warn('Video quality settings unavailable:', err)
    }
  }

  const createMovieConnection = async guestSocketId => {
    if (moviePeersRef.current.has(guestSocketId)) return

    const stream = hostStreamRef.current
    const room = currentRoomRef.current

    if (!stream || !room) return

    const peer = new RTCPeerConnection(rtcConfig)
    moviePeersRef.current.set(guestSocketId, peer)

    stream.getTracks().forEach(track => {
      const sender = peer.addTrack(track, stream)

      if (track.kind === 'video') {
        optimizeVideoSender(sender)
      }
    })

    peer.onicecandidate = event => {
      if (event.candidate) {
        socket.emit('movie-ice', {
          roomCode: room,
          targetSocketId: guestSocketId,
          candidate: event.candidate
        })
      }
    }

    try {
      const offer = await peer.createOffer()
      await peer.setLocalDescription(offer)

      socket.emit('movie-offer', {
        roomCode: room,
        targetSocketId: guestSocketId,
        offer
      })
    } catch (err) {
      console.error('Movie offer error:', err)
    }
  }

  useEffect(() => {
    if (!isHost || !movieReady) return

    participants
      .filter(p => !p.isHost)
      .forEach(p => createMovieConnection(p.socketId))
  }, [participants, isHost, movieReady])

  const createCallConnection = async targetSocketId => {
    const room = currentRoomRef.current
    if (!room) return

    let peer = callPeersRef.current.get(targetSocketId)

    if (!peer) {
      peer = new RTCPeerConnection(rtcConfig)
      callPeersRef.current.set(targetSocketId, peer)

      peer.onicecandidate = event => {
        if (event.candidate) {
          socket.emit('call-ice', {
            roomCode: room,
            targetSocketId,
            candidate: event.candidate
          })
        }
      }

      peer.ontrack = event => {
        const stream = event.streams[0]

        if (stream) {
          setRemoteStreams(previous => ({
            ...previous,
            [targetSocketId]: stream
          }))
        }
      }

      peer.onconnectionstatechange = () => {
        if (['failed', 'closed'].includes(peer.connectionState)) {
          setRemoteStreams(previous => {
            const updated = { ...previous }
            delete updated[targetSocketId]
            return updated
          })
        }
      }
    }

    const stream = localStreamRef.current

    if (stream) {
      stream.getTracks().forEach(track => {
        const alreadyAdded = peer.getSenders().some(
          sender => sender.track?.id === track.id
        )

        if (!alreadyAdded) {
          peer.addTrack(track, stream)
        }
      })
    }

    if (peer.signalingState === 'stable' && peer.getSenders().length > 0) {
      try {
        const offer = await peer.createOffer()
        await peer.setLocalDescription(offer)

        socket.emit('call-offer', {
          roomCode: room,
          targetSocketId,
          offer
        })
      } catch (err) {
        console.error('Call offer error:', err)
      }
    }
  }

  const connectCallParticipants = () => {
    participants
      .filter(p => p.socketId !== socket.id)
      .forEach(p => createCallConnection(p.socketId))
  }

  useEffect(() => {
    if (localStream && currentRoom) {
      connectCallParticipants()
    }
  }, [localStream, participants, currentRoom])

  useEffect(() => {
    const handleParticipantJoined = participant => {
      setParticipants(previous => {
        if (previous.some(p => p.socketId === participant.socketId)) {
          return previous
        }

        return [...previous, participant]
      })

      setNotification(`${participant.name} joined`)
    }

    const handleParticipantLeft = data => {
      const moviePeer = moviePeersRef.current.get(data.socketId)

      if (moviePeer) moviePeer.close()
      moviePeersRef.current.delete(data.socketId)

      const callPeer = callPeersRef.current.get(data.socketId)

      if (callPeer) callPeer.close()
      callPeersRef.current.delete(data.socketId)

      setRemoteStreams(previous => {
        const updated = { ...previous }
        delete updated[data.socketId]
        return updated
      })

      setParticipants(previous =>
        previous.filter(p => p.socketId !== data.socketId)
      )

      setNotification(`${data.name} left`)
    }

    const handleHostEndedRoom = data => {
      clearTimeout(pauseCatTimerRef.current)
      closeAllConnections()

      setCurrentRoom(null)
      setParticipants([])
      setIsHost(false)
      setRoomFeatures({ ...DEFAULT_ROOM_FEATURES })
      setMovieReady(false)
      setGuestStreamReady(false)
      setMovieUrl('')
      setMovieName('')
      setMessages([])
      setFloatingMessages([])
      setFloatingReactions([])
      setScribbleHistory([])
      setCatVisible(false)
      setMovieProgress(0)

      movieStartedRef.current = false
      celebrationShownRef.current = false
      completedShownRef.current = false
      leavingRef.current = false

      setError(data.message || 'The host ended the room.')
      socket.disconnect()
    }

    const handleMovieOffer = async ({ offer, from }) => {
      if (isHostRef.current) return

      const room = currentRoomRef.current
      if (!room) return

      try {
        const oldPeer = moviePeersRef.current.get(from)

        if (oldPeer) oldPeer.close()

        const peer = new RTCPeerConnection(rtcConfig)
        moviePeersRef.current.set(from, peer)

        peer.ontrack = event => {
          if (guestVideoRef.current) {
            guestVideoRef.current.srcObject = event.streams[0]
            setGuestStreamReady(true)

            socket.emit('request-playback-state', {
              roomCode: room
            })
          }
        }

        peer.onicecandidate = event => {
          if (event.candidate) {
            socket.emit('movie-ice', {
              roomCode: room,
              targetSocketId: from,
              candidate: event.candidate
            })
          }
        }

        await peer.setRemoteDescription(offer)

        const queued = movieCandidateQueueRef.current.get(from) || []

        for (const candidate of queued) {
          await peer.addIceCandidate(candidate)
        }

        movieCandidateQueueRef.current.delete(from)

        const answer = await peer.createAnswer()
        await peer.setLocalDescription(answer)

        socket.emit('movie-answer', {
          roomCode: room,
          targetSocketId: from,
          answer
        })
      } catch (err) {
        console.error('Movie connection error:', err)
        setError('Could not receive the movie.')
      }
    }

    const handleMovieAnswer = async ({ answer, from }) => {
      const peer = moviePeersRef.current.get(from)
      if (!peer) return

      try {
        await peer.setRemoteDescription(answer)

        const queued = movieCandidateQueueRef.current.get(from) || []

        for (const candidate of queued) {
          await peer.addIceCandidate(candidate)
        }

        movieCandidateQueueRef.current.delete(from)
      } catch (err) {
        console.error('Movie answer error:', err)
      }
    }

    const handleMovieIce = async ({ candidate, from }) => {
      if (!candidate) return

      const peer = moviePeersRef.current.get(from)

      if (peer?.remoteDescription) {
        try {
          await peer.addIceCandidate(candidate)
        } catch (err) {
          console.error(err)
        }
      } else {
        const queue = movieCandidateQueueRef.current.get(from) || []
        queue.push(candidate)
        movieCandidateQueueRef.current.set(from, queue)
      }
    }

    const handleCallOffer = async ({ offer, from }) => {
      try {
        let peer = callPeersRef.current.get(from)

        if (!peer) {
          peer = new RTCPeerConnection(rtcConfig)
          callPeersRef.current.set(from, peer)

          peer.onicecandidate = event => {
            if (event.candidate) {
              socket.emit('call-ice', {
                roomCode: currentRoomRef.current,
                targetSocketId: from,
                candidate: event.candidate
              })
            }
          }

          peer.ontrack = event => {
            if (event.streams[0]) {
              setRemoteStreams(previous => ({
                ...previous,
                [from]: event.streams[0]
              }))
            }
          }
        }

        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(track => {
            const exists = peer.getSenders().some(
              sender => sender.track?.id === track.id
            )

            if (!exists) {
              peer.addTrack(track, localStreamRef.current)
            }
          })
        }

        await peer.setRemoteDescription(offer)

        const queued = callCandidateQueueRef.current.get(from) || []

        for (const candidate of queued) {
          await peer.addIceCandidate(candidate)
        }

        callCandidateQueueRef.current.delete(from)

        const answer = await peer.createAnswer()
        await peer.setLocalDescription(answer)

        socket.emit('call-answer', {
          roomCode: currentRoomRef.current,
          targetSocketId: from,
          answer
        })
      } catch (err) {
        console.error('Call offer error:', err)
      }
    }

    const handleCallAnswer = async ({ answer, from }) => {
      const peer = callPeersRef.current.get(from)
      if (!peer) return

      try {
        await peer.setRemoteDescription(answer)

        const queued = callCandidateQueueRef.current.get(from) || []

        for (const candidate of queued) {
          await peer.addIceCandidate(candidate)
        }

        callCandidateQueueRef.current.delete(from)
      } catch (err) {
        console.error(err)
      }
    }

    const handleCallIce = async ({ candidate, from }) => {
      if (!candidate) return

      const peer = callPeersRef.current.get(from)

      if (peer?.remoteDescription) {
        try {
          await peer.addIceCandidate(candidate)
        } catch (err) {
          console.error(err)
        }
      } else {
        const queue = callCandidateQueueRef.current.get(from) || []
        queue.push(candidate)
        callCandidateQueueRef.current.set(from, queue)
      }
    }

    const handlePlaybackState = async state => {
      if (isHostRef.current || !state) return

      const video = guestVideoRef.current

      if (!video || !video.srcObject) return

      if (Number.isFinite(state.duration) && state.duration > 0) {
        const progress = (state.currentTime / state.duration) * 100
        setMovieProgress(progress)

        if (state.currentTime < 5) {
          completedShownRef.current = false
        }

        if (state.ended || progress >= 99.5) {
          clearTimeout(pauseCatTimerRef.current)
          if (!completedShownRef.current) {
            completedShownRef.current = true
            showCat('completed')
          }
        } else if (state.paused) {
          scheduleSleepCat(() => Boolean(guestVideoRef.current?.paused && !guestVideoRef.current?.ended))
        } else {
          clearTimeout(pauseCatTimerRef.current)

          if (progress >= 50 && !celebrationShownRef.current) {
            celebrationShownRef.current = true
            showCat('celebrating')
          } else if (!movieStartedRef.current && state.currentTime < 8) {
            movieStartedRef.current = true
            showCat('starting')
          } else if (
            lastCatMoodRef.current === 'sleeping' ||
            (lastCatMoodRef.current !== 'watching' &&
              lastCatMoodRef.current !== 'starting' &&
              lastCatMoodRef.current !== 'celebrating')
          ) {
            showCat('watching')
          }
        }
      }

      try {
        video.playbackRate = state.playbackRate || 1

        if (Math.abs(video.currentTime - state.currentTime) > 1.5) {
          video.currentTime = state.currentTime
        }

        if (state.paused) {
          video.pause()
        } else {
          await video.play()
        }
      } catch (err) {
        console.warn('Playback sync:', err)
      }
    }

    const handleNewMessage = message => {
      setMessages(previous => [...previous, message])

      const id = message.id

      setFloatingMessages(previous => [
        ...previous,
        { ...message, floatId: id }
      ])

      setTimeout(() => {
        setFloatingMessages(previous =>
          previous.filter(item => item.floatId !== id)
        )
      }, 5000)
    }

    const handleNewReaction = reaction => {
      const id = `${Date.now()}-${Math.random()}`

      setFloatingReactions(previous => [
        ...previous,
        { ...reaction, id, left: 15 + Math.random() * 70 }
      ])

      setTimeout(() => {
        setFloatingReactions(previous =>
          previous.filter(item => item.id !== id)
        )
      }, 2600)
    }

    const handleReactionPermission = ({ socketId, enabled }) => {
      setParticipants(previous =>
        previous.map(p =>
          p.socketId === socketId
            ? {
                ...p,
                permissions: {
                  ...p.permissions,
                  reactions: enabled
                }
              }
            : p
        )
      )
    }

    const handleRoomReactionPermission = ({ enabled }) => {
      setReactionsFeatureEnabled(enabled)

      if (!enabled) {
        setFloatingReactions([])
      }
    }

    const handleRoomFeature = ({ feature, enabled }) => {
      setRoomFeatures(previous => ({
        ...previous,
        [feature]: enabled
      }))
    }

    const handleGuestPermission = ({ socketId, feature, enabled }) => {
      setParticipants(previous =>
        previous.map(p =>
          p.socketId === socketId
            ? {
                ...p,
                permissions: {
                  ...p.permissions,
                  [feature]: enabled
                }
              }
            : p
        )
      )
    }

    const handleMediaState = ({ socketId, micOn: mic, camOn: cam }) => {
      setParticipants(previous =>
        previous.map(p =>
          p.socketId === socketId
            ? {
                ...p,
                micOn: mic,
                camOn: cam
              }
            : p
        )
      )
    }

    socket.on('participant-joined', handleParticipantJoined)
    socket.on('participant-left', handleParticipantLeft)
    socket.on('host-ended-room', handleHostEndedRoom)
    socket.on('movie-offer', handleMovieOffer)
    socket.on('movie-answer', handleMovieAnswer)
    socket.on('movie-ice', handleMovieIce)
    socket.on('playback-state', handlePlaybackState)
    socket.on('call-offer', handleCallOffer)
    socket.on('call-answer', handleCallAnswer)
    socket.on('call-ice', handleCallIce)
    socket.on('new-chat-message', handleNewMessage)
    socket.on('new-reaction', handleNewReaction)
    socket.on('reaction-permission-updated', handleReactionPermission)
    socket.on('room-reaction-permission-updated', handleRoomReactionPermission)
    socket.on('room-feature-updated', handleRoomFeature)
    socket.on('guest-permission-updated', handleGuestPermission)
    socket.on('media-state-updated', handleMediaState)

    return () => {
      socket.off('participant-joined', handleParticipantJoined)
      socket.off('participant-left', handleParticipantLeft)
      socket.off('host-ended-room', handleHostEndedRoom)
      socket.off('movie-offer', handleMovieOffer)
      socket.off('movie-answer', handleMovieAnswer)
      socket.off('movie-ice', handleMovieIce)
      socket.off('playback-state', handlePlaybackState)
      socket.off('call-offer', handleCallOffer)
      socket.off('call-answer', handleCallAnswer)
      socket.off('call-ice', handleCallIce)
      socket.off('new-chat-message', handleNewMessage)
      socket.off('new-reaction', handleNewReaction)
      socket.off('reaction-permission-updated', handleReactionPermission)
      socket.off('room-reaction-permission-updated', handleRoomReactionPermission)
      socket.off('room-feature-updated', handleRoomFeature)
      socket.off('guest-permission-updated', handleGuestPermission)
      socket.off('media-state-updated', handleMediaState)
    }
  }, [])

  const handleCreateRoom = () => {
    setError('')

    if (!name.trim()) {
      setError('Enter your name first.')
      return
    }

    if (!socket.connected) socket.connect()

    socket.emit('create-room', {
      name: name.trim(),
      features: roomFeatures
    }, response => {
      if (!response?.success) {
        setError(response?.message || 'Could not create room.')
        return
      }

      leavingRef.current = false
      setCurrentRoom(response.roomCode)
      setIsHost(true)
      setParticipants(response.participants)
      setRoomFeatures(response.features)
      setMessages(response.messages || [])
      setScribbleHistory(response.scribbleHistory || [])
      setReactionsFeatureEnabled(response.reactionsEnabled !== false)

      lastCatMoodRef.current = ''
      movieStartedRef.current = false
      celebrationShownRef.current = false
      completedShownRef.current = false

      showCat('waiting')
      setNotification('Your Mewvie room is ready!')
    })
  }

  const handleJoinRoom = () => {
    setError('')

    if (!name.trim()) {
      setError('Enter your name first.')
      return
    }

    if (roomCode.length !== 6) {
      setError('Enter a valid 6-character room code.')
      return
    }

    if (!socket.connected) socket.connect()

    socket.emit('join-room', {
      roomCode,
      name: name.trim()
    }, response => {
      if (!response?.success) {
        setError(response?.message || 'Could not join room.')
        return
      }

      leavingRef.current = false
      setCurrentRoom(response.roomCode)
      setIsHost(false)
      setParticipants(response.participants)
      setRoomFeatures(response.features)
      setMessages(response.messages || [])
      setScribbleHistory(response.scribbleHistory || [])
      setReactionsFeatureEnabled(response.reactionsEnabled !== false)

      lastCatMoodRef.current = ''
      movieStartedRef.current = false
      celebrationShownRef.current = false
      completedShownRef.current = false

      showCat('waiting')
      setNotification('Welcome to Mewvie!')
    })
  }

  const handleMovieSelected = event => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('video/')) {
      setError('Please select a video file.')
      event.target.value = ''
      return
    }

    clearTimeout(pauseCatTimerRef.current)
    setError('')
    setMovieReady(false)
    setGuestStreamReady(false)

    moviePeersRef.current.forEach(peer => peer.close())
    moviePeersRef.current.clear()
    movieCandidateQueueRef.current.clear()

    if (movieUrl) {
      URL.revokeObjectURL(movieUrl)
    }

    setMovieName(file.name)
    setMovieUrl(URL.createObjectURL(file))

    lastCatMoodRef.current = ''
    movieStartedRef.current = false
    celebrationShownRef.current = false
    completedShownRef.current = false

    showCat('waiting')
    setMovieProgress(0)

    event.target.value = ''
  }

  const startMovieStream = async () => {
    const video = hostVideoRef.current

    if (!video || !isHost || !movieUrl) return

    try {
      const capture = video.captureStream || video.mozCaptureStream

      if (!capture) {
        setError('Use Chrome to stream the movie.')
        return
      }

      const stream = capture.call(video)

      stream.getVideoTracks().forEach(track => {
        track.contentHint = 'detail'
      })

      hostStreamRef.current = stream
      setMovieReady(true)

      participants
        .filter(p => !p.isHost)
        .forEach(p => createMovieConnection(p.socketId))

      setNotification('Movie streaming is ready!')
    } catch (err) {
      console.error(err)
      setError('Could not start movie streaming.')
    }
  }

  const sendPlaybackUpdate = () => {
    if (!isHost || !hostVideoRef.current || !currentRoom) return

    const video = hostVideoRef.current

    socket.emit('playback-update', {
      roomCode: currentRoom,
      playbackState: {
        currentTime: video.currentTime,
        duration: video.duration,
        paused: video.paused,
        ended: video.ended,
        playbackRate: video.playbackRate
      }
    })

    if (Number.isFinite(video.duration) && video.duration > 0) {
      const progress = (video.currentTime / video.duration) * 100

      setMovieProgress(progress)

      if (video.currentTime < 5) {
        completedShownRef.current = false
      }

      if (video.ended || progress >= 99.5) {
        clearTimeout(pauseCatTimerRef.current)
        if (!completedShownRef.current) {
          completedShownRef.current = true
          showCat('completed')
        }
      } else if (video.paused && !video.seeking && movieStartedRef.current) {
        scheduleSleepCat(() => Boolean(
          hostVideoRef.current &&
          hostVideoRef.current.paused &&
          !hostVideoRef.current.seeking &&
          !hostVideoRef.current.ended
        ))
      } else if (!video.paused) {
        clearTimeout(pauseCatTimerRef.current)

        if (progress >= 50 && !celebrationShownRef.current) {
          celebrationShownRef.current = true
          showCat('celebrating')
        } else if (
          movieStartedRef.current &&
          (lastCatMoodRef.current === 'sleeping' ||
            (lastCatMoodRef.current !== 'starting' &&
              lastCatMoodRef.current !== 'watching' &&
              lastCatMoodRef.current !== 'celebrating'))
        ) {
          showCat('watching')
        }
      }
    }
  }

  const handleMovieStart = () => {
    clearTimeout(pauseCatTimerRef.current)
    completedShownRef.current = false

    if (!movieStartedRef.current) {
      movieStartedRef.current = true
      showCat('starting')
    }

    sendPlaybackUpdate()
  }

  const handleMovieEnded = () => {
    clearTimeout(pauseCatTimerRef.current)
    completedShownRef.current = true
    showCat('completed')
    sendPlaybackUpdate()
  }

  const handleMovieSeeking = () => {
    clearTimeout(pauseCatTimerRef.current)
  }

  const handleMovieTimeUpdate = () => {
    if (!isHost || !hostVideoRef.current) return

    const video = hostVideoRef.current

    if (video.duration > 0) {
      setMovieProgress((video.currentTime / video.duration) * 100)
    }

    const now = Date.now()

    if (now - lastPlaybackEmitRef.current > 3000) {
      lastPlaybackEmitRef.current = now
      sendPlaybackUpdate()
    }
  }

  const toggleMedia = async type => {
    if (!roomFeatures.videoChat) {
      setNotification('Video chat is disabled.')
      return
    }

    const nextMic = type === 'mic' ? !micOn : micOn
    const nextCam = type === 'cam' ? !camOn : camOn

    try {
      let stream = localStreamRef.current

      if (!stream && (nextMic || nextCam)) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: true
        })

        stream.getAudioTracks().forEach(track => {
          track.enabled = nextMic
        })

        stream.getVideoTracks().forEach(track => {
          track.enabled = nextCam
        })

        localStreamRef.current = stream
        setLocalStream(stream)
      } else if (stream) {
        stream.getAudioTracks().forEach(track => {
          track.enabled = nextMic
        })

        stream.getVideoTracks().forEach(track => {
          track.enabled = nextCam
        })
      }

      setMicOn(nextMic)
      setCamOn(nextCam)

      socket.emit('media-state', {
        roomCode: currentRoom,
        micOn: nextMic,
        camOn: nextCam
      })

      if (stream) {
        participants
          .filter(p => p.socketId !== socket.id)
          .forEach(p => createCallConnection(p.socketId))
      }
    } catch (err) {
      console.error(err)
      setError('Camera or microphone permission was denied.')
    }
  }

  const sendMessage = event => {
    event?.preventDefault()

    const message = messageInput.trim()

    if (!message || !currentRoom || !roomFeatures.textChat) return

    socket.emit('send-chat-message', {
      roomCode: currentRoom,
      message
    }, response => {
      if (!response?.success) {
        setNotification(response?.message || 'Message could not be sent.')
      }
    })

    setMessageInput('')
  }

  const sendReaction = emoji => {
    if (!currentRoom || !reactionsFeatureEnabled) return

    if (currentParticipant?.permissions?.reactions === false) return

    socket.emit('send-reaction', {
      roomCode: currentRoom,
      emoji
    })
  }

  const toggleRoomFeature = feature => {
    socket.emit('set-room-feature', {
      roomCode: currentRoom,
      feature,
      enabled: !roomFeatures[feature]
    })
  }

  const toggleGuestPermission = (participant, feature) => {
    if (!isHost || participant.isHost) return

    socket.emit('set-guest-permission', {
      roomCode: currentRoom,
      targetSocketId: participant.socketId,
      feature,
      enabled: participant.permissions?.[feature] === false
    })
  }

  const toggleRoomReactions = () => {
    socket.emit('set-room-reaction-permission', {
      roomCode: currentRoom,
      enabled: !reactionsFeatureEnabled
    })
  }

  const resetRoomState = () => {
    clearTimeout(pauseCatTimerRef.current)
    closeAllConnections()

    if (movieUrl) {
      URL.revokeObjectURL(movieUrl)
    }

    setMovieUrl('')
    setMovieName('')
    setMovieReady(false)
    setGuestStreamReady(false)
    setCurrentRoom(null)
    setParticipants([])
    setRoomFeatures({ ...DEFAULT_ROOM_FEATURES })
    setMessages([])
    setFloatingMessages([])
    setFloatingReactions([])
    setScribbleHistory([])
    setIsHost(false)
    setError('')
    setChatPanelOpen(false)
    setVideoPanelOpen(true)
    setMovieProgress(0)
    setMessageInput('')
    setShowFloatingMessages(true)

    celebrationShownRef.current = false
    completedShownRef.current = false
    movieStartedRef.current = false
    lastCatMoodRef.current = ''
    leavingRef.current = false

    socket.disconnect()
  }

  const handleLeaveRoom = () => {
    if (leavingRef.current) return

    leavingRef.current = true

    clearTimeout(pauseCatTimerRef.current)
    clearTimeout(catTimerRef.current)
    showCat('goodbye')

    leaveTimerRef.current = setTimeout(() => {
      resetRoomState()
      setCatVisible(false)
    }, 1650)
  }

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(currentRoom)
      setNotification('Room code copied!')
    } catch {
      setNotification(`Room code: ${currentRoom}`)
    }
  }

  const toggleGuestFullscreen = async () => {
    const player = guestPlayerRef.current
    if (!player) return

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await player.requestFullscreen()
      }
    } catch (err) {
      console.error(err)
    }
  }

  const currentParticipant = participants.find(
    p => p.socketId === socket.id
  )

  const canDraw =
    isHost || currentParticipant?.permissions?.scribble !== false

  if (!currentRoom) {
    return (
      <MewvieLanding
        name={name}
        setName={setName}
        roomCode={roomCode}
        setRoomCode={setRoomCode}
        roomFeatures={roomFeatures}
        setRoomFeatures={setRoomFeatures}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        error={error}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    )
  }

  return (
    <div
      className="watch-app"
      onMouseMove={showToolbar}
      onTouchStart={showToolbar}
    >
      <style>{CAT_OVERLAY_STYLES}</style>

      <header className="topbar">
        <div className="brand">
          <MewvieLogo small />
          <span className="live-indicator">● LIVE ROOM</span>
        </div>

        <div className="topbar-actions">
          <button
            className="theme-toggle compact"
            onClick={toggleTheme}
            title="Change theme"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>

          <button className="room-code" onClick={copyRoomCode}>
            {currentRoom} · Copy
          </button>

          <span className="role-label">
            {isHost ? 'HOST' : 'GUEST'}
          </span>

          <button className="leave-button" onClick={handleLeaveRoom}>
            Leave
          </button>
        </div>
      </header>

      <main className="meeting-layout">
        <section className="movie-column">
          <div className="movie-heading">
            <div>
              <h2>{movieName || 'Movie night'}</h2>
              <p>
                {participants.length} people sharing this moment
              </p>
            </div>

            {isHost && (
              <label className="select-movie-button">
                {movieUrl ? 'Change movie' : 'Select movie'}

                <input
                  type="file"
                  accept="video/*"
                  onChange={handleMovieSelected}
                  hidden
                />
              </label>
            )}
          </div>

          <div className="movie-frame-wrap">
            <div className="movie-stage" ref={guestPlayerRef}>
              {isHost ? (
                movieUrl ? (
                  <video
                    ref={hostVideoRef}
                    src={movieUrl}
                    controls
                    playsInline
                    onLoadedMetadata={startMovieStream}
                    onPlay={handleMovieStart}
                    onPause={sendPlaybackUpdate}
                    onSeeking={handleMovieSeeking}
                    onSeeked={sendPlaybackUpdate}
                    onRateChange={sendPlaybackUpdate}
                    onTimeUpdate={handleMovieTimeUpdate}
                    onEnded={handleMovieEnded}
                  />
                ) : (
                  <div className="movie-placeholder">
                    <div className="placeholder-play">
                      <span>▶</span>
                    </div>

                    <h2>Your next movie night starts here</h2>

                    <p>
                      Choose a video file from your computer to begin.
                    </p>

                    <label className="primary-button">
                      Choose movie

                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleMovieSelected}
                        hidden
                      />
                    </label>
                  </div>
                )
              ) : (
                <div className="guest-video-wrap">
                  <video
                    ref={guestVideoRef}
                    autoPlay
                    playsInline
                    onDoubleClick={toggleGuestFullscreen}
                  />

                  {!guestStreamReady && (
                    <div className="movie-placeholder">
                      <div className="loader-dot" />

                      <h2>Waiting for the host</h2>

                      <p>
                        The movie will appear when the host starts streaming.
                      </p>
                    </div>
                  )}

                  {guestStreamReady && (
                    <button
                      className="guest-fullscreen"
                      onClick={toggleGuestFullscreen}
                    >
                      ⛶ Fullscreen
                    </button>
                  )}
                </div>
              )}

              {catVisible && (
                <div
                  className={`mewvie-cat-corner mewvie-cat-${catMood}`}
                  aria-label={`${(CAT_DESIGNS[catMood] || CAT_DESIGNS.watching).name} the cat`}
                >
                  <div className="mewvie-cat-bubble">
                    {(CAT_DESIGNS[catMood] || CAT_DESIGNS.watching).message}
                  </div>
                  <div className={MOOD_TO_ACTION[catMood] === 'peeking' ? 'mewvie-cat-peek-wrap' : ''}>
                    <CatCompanion
                      action={MOOD_TO_ACTION[catMood] || 'waving'}
                      size={116}
                    />
                  </div>
                </div>
              )}

              {showFloatingMessages && (
                <div className="floating-message-layer">
                  {floatingMessages.map(message => (
                    <div
                      className="floating-message"
                      key={message.floatId}
                    >
                      <strong>{message.name}</strong>
                      <span>{message.message}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="floating-reaction-layer">
                {floatingReactions.map(reaction => (
                  <div
                    className="floating-reaction"
                    key={reaction.id}
                    style={{ left: `${reaction.left}%` }}
                  >
                    {reaction.emoji}
                  </div>
                ))}
              </div>
            </div>

            {roomFeatures.scribble && (
              <ScribbleCanvas
                key={currentRoom}
                roomCode={currentRoom}
                enabled={roomFeatures.scribble}
                canDraw={canDraw}
                isHost={isHost}
                initialStrokes={scribbleHistory}
              />
            )}
          </div>

          <div className="movie-footer status-row">
            <div className="status-pill">
              <span
                className={`status-dot ${
                  (isHost ? movieReady : guestStreamReady) ? 'is-ready' : ''
                }`}
              />
              <span>
                {isHost
                  ? movieReady
                    ? 'Movie stream is ready'
                    : 'Select a movie to start'
                  : guestStreamReady
                    ? 'Connected to host stream'
                    : 'Connecting to movie'}
              </span>
            </div>

            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={showFloatingMessages}
                onChange={e =>
                  setShowFloatingMessages(e.target.checked)
                }
              />
              <span className="check-box" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3.5 8.5 6.5 11.5 12.5 5" />
                </svg>
              </span>
              <span>Floating messages</span>
            </label>
          </div>

          <div
            className={`meeting-toolbar control-dock ${
              toolbarVisible ? 'visible' : 'hidden'
            }`}
            onMouseEnter={pinToolbar}
            onMouseLeave={showToolbar}
          >
            <button
              type="button"
              className={`ctrl-btn ${micOn ? 'is-active' : 'is-muted'}`}
              onClick={() => toggleMedia('mic')}
              title={micOn ? 'Mute microphone' : 'Unmute microphone'}
              aria-label="Microphone"
            >
              <span className="ctrl-icon">
                <MicIcon size={18} />
              </span>
              <span className="ctrl-label">Mic</span>
            </button>

            <button
              type="button"
              className={`ctrl-btn ${camOn ? 'is-active' : 'is-muted'}`}
              onClick={() => toggleMedia('cam')}
              title={camOn ? 'Turn off camera' : 'Turn on camera'}
              aria-label="Camera"
            >
              <span className="ctrl-icon">
                <CameraIcon size={18} />
              </span>
              <span className="ctrl-label">Camera</span>
            </button>

            <button
              type="button"
              className={`ctrl-btn ${videoPanelOpen ? 'is-active' : ''}`}
              onClick={() => setVideoPanelOpen(previous => !previous)}
              title="Participants"
              aria-label="People"
            >
              <span className="ctrl-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </span>
              <span className="ctrl-label">People</span>
            </button>

            <button
              type="button"
              className={`ctrl-btn ${chatPanelOpen ? 'is-active' : ''}`}
              onClick={() => setChatPanelOpen(previous => !previous)}
              title="Chat"
              aria-label="Chat"
            >
              <span className="ctrl-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <span className="ctrl-label">Chat</span>
            </button>

            <div className="reaction-toolbar">
              <button
                type="button"
                className="ctrl-btn"
                title="Reactions"
                aria-label="Reactions"
              >
                <span className="ctrl-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                    <line x1="9" y1="9.5" x2="9.01" y2="9.5" strokeWidth="2.4" />
                    <line x1="15" y1="9.5" x2="15.01" y2="9.5" strokeWidth="2.4" />
                  </svg>
                </span>
                <span className="ctrl-label">React</span>
              </button>

              <div className="reaction-menu">
                {EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => sendReaction(emoji)}
                    disabled={
                      !reactionsFeatureEnabled ||
                      currentParticipant?.permissions?.reactions === false
                    }
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className={`ctrl-btn ${videoPanelOpen ? 'is-active' : ''}`}
              onClick={() => setVideoPanelOpen(previous => !previous)}
              title="Toggle video panel"
              aria-label="Video panel"
            >
              <span className="ctrl-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2.5" />
                  <line x1="15" y1="4" x2="15" y2="20" />
                </svg>
              </span>
              <span className="ctrl-label">Video panel</span>
            </button>

            <span className="dock-divider" aria-hidden="true" />

            <button
              type="button"
              className="ctrl-btn leave-btn"
              onClick={handleLeaveRoom}
              title="Leave room"
              aria-label="Leave room"
            >
              <span className="ctrl-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91" />
                  <line x1="23" y1="1" x2="1" y2="23" />
                </svg>
              </span>
              <span className="ctrl-label">Leave</span>
            </button>
          </div>
        </section>

        {videoPanelOpen && (
          <aside className="video-sidebar">
            <div className="panel-heading">
              <div>
                <h3>People</h3>
                <span>{participants.length} participants</span>
              </div>

              <button
                className="close-panel"
                onClick={() => setVideoPanelOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="participant-video-list">
              {participants.map(participant => {
                const isMe = participant.socketId === socket.id
                const pMicOn = Boolean(participant.micOn || (isMe && micOn))
                const pCamOn = Boolean(participant.camOn || (isMe && camOn))

                const stream = isMe
                  ? localStream
                  : remoteStreams[participant.socketId]

                return (
                  <div
                    className="participant-card"
                    key={participant.socketId}
                  >
                    <div className="participant-video">
                      {isMe && stream ? (
                        <video
                          ref={localVideoRef}
                          autoPlay
                          muted
                          playsInline
                        />
                      ) : !isMe && stream ? (
                        <video
                          autoPlay
                          playsInline
                          ref={element => {
                            if (
                              element &&
                              element.srcObject !== stream
                            ) {
                              element.srcObject = stream
                            }
                          }}
                        />
                      ) : (
                        <div className="avatar-placeholder">
                          {participant.name.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="video-name">
                        {participant.name}
                        {isMe ? ' (You)' : ''}
                      </div>

                      <div className="participant-badges">
                        <span
                          className={`badge ${pMicOn ? 'badge-active' : 'badge-muted'}`}
                          title={pMicOn ? 'Mic on' : 'Mic muted'}
                        >
                          <MicIcon size={12} />
                        </span>
                        <span
                          className={`badge ${pCamOn ? 'badge-active' : 'badge-muted'}`}
                          title={pCamOn ? 'Camera on' : 'Camera off'}
                        >
                          <CameraIcon size={12} />
                        </span>
                      </div>
                    </div>

                    {isHost && !participant.isHost && (
                      <details className="permission-details">
                        <summary>Manage permissions</summary>

                        {[
                          ['videoChat', 'Camera & voice'],
                          ['textChat', 'Text chat'],
                          ['scribble', 'Scribble'],
                          ['reactions', 'Reactions']
                        ].map(([feature, label]) => (
                          <label
                            key={feature}
                            className="permission-row"
                          >
                            <span>{label}</span>

                            <input
                              type="checkbox"
                              checked={
                                participant.permissions?.[feature] !== false
                              }
                              onChange={() =>
                                toggleGuestPermission(
                                  participant,
                                  feature
                                )
                              }
                            />
                          </label>
                        ))}
                      </details>
                    )}
                  </div>
                )
              })}
            </div>

            {isHost && (
              <div className="host-settings">
                <h4>Room controls</h4>

                {[
                  ['videoChat', 'Camera & voice'],
                  ['textChat', 'Text chat'],
                  ['scribble', 'Scribble']
                ].map(([feature, label]) => (
                  <label className="permission-row" key={feature}>
                    <span>{label}</span>

                    <input
                      type="checkbox"
                      checked={roomFeatures[feature]}
                      onChange={() => toggleRoomFeature(feature)}
                    />
                  </label>
                ))}

                <label className="permission-row">
                  <span>Room reactions</span>

                  <input
                    type="checkbox"
                    checked={reactionsFeatureEnabled}
                    onChange={toggleRoomReactions}
                  />
                </label>
              </div>
            )}
          </aside>
        )}

        {chatPanelOpen && (
          <aside className="chat-sidebar">
            <div className="panel-heading">
              <div>
                <h3>Chat</h3>
                <span>Room conversation</span>
              </div>

              <button
                className="close-panel"
                onClick={() => setChatPanelOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="chat-history">
              {messages.map(message => (
                <div className="chat-message" key={message.id}>
                  <div className="chat-message-heading">
                    <strong>{message.name}</strong>

                    <span>
                      {new Date(message.time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  <p>{message.message}</p>
                </div>
              ))}

              {messages.length === 0 && (
                <p className="empty-chat">
                  No messages yet. Say hello!
                </p>
              )}
            </div>

            <form className="chat-input-area" onSubmit={sendMessage}>
              <input
                value={messageInput}
                onChange={e => setMessageInput(e.target.value)}
                placeholder="Send a little message..."
                maxLength={500}
                disabled={
                  !roomFeatures.textChat ||
                  currentParticipant?.permissions?.textChat === false
                }
              />

              <button
                type="submit"
                disabled={
                  !roomFeatures.textChat ||
                  currentParticipant?.permissions?.textChat === false ||
                  !messageInput.trim()
                }
              >
                ➤
              </button>
            </form>
          </aside>
        )}
      </main>

      {notification && (
        <div className="notification">{notification}</div>
      )}

      {error && (
        <div className="error-notification">{error}</div>
      )}
    </div>
  )
}

export default App