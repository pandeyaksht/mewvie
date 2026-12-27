import { useState, useEffect, useRef } from 'react'
import socket from './socket'
import ScribbleCanvas from './ScribbleCanvas'
import CatCompanion from './CatCompanion'

const rtcConfig = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
}

const DEFAULT_ROOM_FEATURES = {
  videoChat: true,
  textChat: true,
  scribble: false,
  reactions: true
}

const EMOJIS = ['❤️', '😂', '🔥', '👏', '😮', '😭', '😍', '🎉']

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

/* -------------------- FRONT PAGE / LANDING -------------------- */

const OriginalMewvieCat = ({ className = 'w-16 h-16' }) => (
  <svg
    className={className}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M26 38L20 12L44 26C48 25 52 25 56 26L80 12L74 38C82 44 84 52 82 60C79 72 68 79 50 79C32 79 21 72 18 60C16 52 18 44 26 38Z"
      fill="#efb8a0"
      stroke="#fce6db"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    <path d="M25 35L22 17L38 27" fill="#e59595" opacity="0.5" />
    <path d="M75 35L78 17L62 27" fill="#e59595" opacity="0.5" />
    <path d="M32 46C35 42 39 42 41 46" stroke="#2d201c" strokeWidth="3" strokeLinecap="round" />
    <path d="M59 46C62 42 66 42 68 46" stroke="#2d201c" strokeWidth="3" strokeLinecap="round" />
    <circle cx="28" cy="54" r="5" fill="#e59595" opacity="0.65" />
    <circle cx="72" cy="54" r="5" fill="#e59595" opacity="0.65" />
    <path d="M19 50H11 M19 54H10 M20 58H12" stroke="#2d201c" strokeWidth="2" strokeLinecap="round" />
    <path d="M81 50H89 M81 54H90 M80 58H88" stroke="#2d201c" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M44 54C46 57 48 57 50 54C52 57 54 57 56 54"
      stroke="#2d201c"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
)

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
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" />
      </svg>
    )
  },
  {
    key: 'reactions',
    label: 'Emoji reactions',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2" />
        <circle cx="9.2" cy="10" r="0.8" fill="currentColor" stroke="none" />
        <circle cx="14.8" cy="10" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    )
  }
]

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create a private room',
    description:
      'Enter your name, pick the features you want (video chat, text, reactions, or scribble), and generate a 6-character room code.',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="M12 9v6M9 12h6" />
      </svg>
    )
  },
  {
    step: '02',
    title: 'Choose any video file',
    description:
      'Select a movie straight from your computer. Playback stays in sync automatically whenever the host plays, pauses, or seeks.',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M10 9l5 3-5 3V9Z" fill="currentColor" stroke="none" />
      </svg>
    )
  },
  {
    step: '03',
    title: 'Share the code & hang out',
    description:
      'Invite up to 10 friends with your room code to watch together with live chat, camera, voice, emoji reactions, and optional doodles.',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="3.5" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a3.5 3.5 0 0 1 0 6.75" />
      </svg>
    )
  }
]

const ABOUT_HIGHLIGHTS = [
  {
    title: 'No sign-ups required',
    description: 'Just pick a display name and jump straight into a movie night in seconds.'
  },
  {
    title: 'Host stays in control',
    description: 'Turn video, chat, reactions, or scribble on or off for the whole room or per guest.'
  },
  {
    title: 'Direct peer-to-peer streaming',
    description: 'Your movie streams directly from the host to your friends without uploading files to a server.'
  }
]

function MewvieLanding({
  name,
  onNameChange,
  roomCode,
  onRoomCodeChange,
  features,
  onToggleFeature,
  onCreateRoom,
  onJoinRoom,
  error,
  isDark,
  onToggleTheme
}) {
  const scrollToSection = id => event => {
    event.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div
      id="top"
      className={`min-h-screen w-full transition-colors duration-300 flex flex-col ${
        isDark ? 'bg-[#121212] text-[#f3eee8]' : 'bg-[#faf6f1] text-[#1e1a16]'
      }`}
    >
      {/* Subtle Warm Background Glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 20% 25%, rgba(212,163,115,0.08), transparent 45%), radial-gradient(circle at 80% 75%, rgba(239,184,160,0.06), transparent 40%)'
            : 'radial-gradient(circle at 20% 25%, rgba(212,163,115,0.12), transparent 45%), radial-gradient(circle at 80% 75%, rgba(239,184,160,0.10), transparent 40%)'
        }}
      />

      {/* Minimal Header (no duplicate logo) */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-end gap-4">
        <nav className="flex items-center gap-4 sm:gap-6 whitespace-nowrap">
          <a
            href="#how-it-works"
            onClick={scrollToSection('how-it-works')}
            className={`text-xs sm:text-sm font-medium transition ${
              isDark ? 'text-[#b8afa6] hover:text-[#e5b887]' : 'text-[#63594f] hover:text-[#a97d50]'
            }`}
          >
            How it works
          </a>
          <a
            href="#about"
            onClick={scrollToSection('about')}
            className={`text-xs sm:text-sm font-medium transition ${
              isDark ? 'text-[#b8afa6] hover:text-[#e5b887]' : 'text-[#63594f] hover:text-[#a97d50]'
            }`}
          >
            About
          </a>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light or Dark mode"
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              isDark
                ? 'bg-[#1f1c19] border-white/15 text-[#f3eee8] hover:border-[#e5b887]/60'
                : 'bg-white border-black/10 text-[#1e1a16] hover:border-[#d4a373]'
            }`}
          >
            <span>{isDark ? '☀' : '🌙'}</span>
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
        </nav>
      </header>

      {/* Main Hero */}
      <main className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-4 pb-12 lg:py-14">
        <div className="w-full max-w-md mx-auto lg:max-w-none grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          {/* Left Column: Centered Single Logo & Hero Copy */}
          <section className="flex flex-col items-center text-center">
            <OriginalMewvieCat className="w-24 h-24 lg:w-28 lg:h-28 drop-shadow-[0_0_24px_rgba(239,184,160,0.28)]" />

            <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight text-[#d4a373]">
              Mewvie
            </h1>
            <p
              className={`mt-1.5 text-[10px] sm:text-xs font-bold tracking-[0.22em] uppercase ${
                isDark ? 'text-[#e5b887]' : 'text-[#a97d50]'
              }`}
            >
              YOUR LITTLE MOVIE UNIVERSE
            </p>

            <h2 className="mt-6 text-2xl sm:text-3xl lg:text-4xl font-semibold leading-tight max-w-md">
              Movie nights feel better{' '}
              <span
                className={`font-serif italic block ${
                  isDark ? 'text-[#e5b887]' : 'text-[#a97d50]'
                }`}
              >
                together.
              </span>
            </h2>

            <p
              className={`mt-3 text-sm sm:text-base max-w-sm ${
                isDark ? 'text-[#9f968d]' : 'text-[#6b6157]'
              }`}
            >
              A cosy little space to watch, laugh and hang out.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#how-it-works"
                onClick={scrollToSection('how-it-works')}
                className={`text-xs font-medium px-4 py-2 rounded-full border transition ${
                  isDark
                    ? 'border-white/12 text-[#d8cfc5] hover:border-[#e5b887]/50 hover:text-[#e5b887]'
                    : 'border-black/12 text-[#4e453c] hover:border-[#d4a373] hover:text-[#89613c]'
                }`}
              >
                How it works ↓
              </a>
              <a
                href="#about"
                onClick={scrollToSection('about')}
                className={`text-xs font-medium px-4 py-2 rounded-full border transition ${
                  isDark
                    ? 'border-white/12 text-[#d8cfc5] hover:border-[#e5b887]/50 hover:text-[#e5b887]'
                    : 'border-black/12 text-[#4e453c] hover:border-[#d4a373] hover:text-[#89613c]'
                }`}
              >
                About Mewvie
              </a>
            </div>

            <p
              className={`hidden lg:block mt-10 text-xs ${
                isDark ? 'text-[#756d65]' : 'text-[#8a7f74]'
              }`}
            >
              Made for movie nights and midnight snacks ♡
            </p>
          </section>

          {/* Right Column: Compact Room Card */}
          <section className="w-full">
            <div
              className={`w-full rounded-3xl p-6 sm:p-8 border backdrop-blur-xl transition-colors ${
                isDark
                  ? 'bg-[#1a1a1a]/90 border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,245,232,0.08)]'
                  : 'bg-white/90 border-black/10 shadow-[0_20px_50px_rgba(80,60,40,0.08)]'
              }`}
            >
              <form onSubmit={onCreateRoom} className="space-y-5">
                {/* Display Name Input */}
                <div>
                  <label
                    htmlFor="displayName"
                    className="block text-xs font-semibold mb-2"
                  >
                    Your display name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    value={name}
                    onChange={e => onNameChange(e.target.value)}
                    placeholder="What should we call you?"
                    maxLength={24}
                    className={`w-full h-11 px-4 rounded-xl text-sm border outline-none transition ${
                      isDark
                        ? 'bg-[#121212] border-white/12 text-[#f3eee8] placeholder:text-[#6f6861] focus:border-[#e5b887]'
                        : 'bg-[#faf6f1] border-black/12 text-[#1e1a16] placeholder:text-[#8e8479] focus:border-[#d4a373]'
                    }`}
                  />
                </div>

                {/* Create Room Heading */}
                <div>
                  <h3 className="text-base font-semibold">Create a room</h3>
                  <p
                    className={`text-xs mt-0.5 ${
                      isDark ? 'text-[#9a9188]' : 'text-[#6e645a]'
                    }`}
                  >
                    Start a movie night and invite your favourite people.
                  </p>
                </div>

                {/* Feature Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LANDING_FEATURES.map(({ key, label, icon }) => {
                    const checked = Boolean(features[key])
                    return (
                      <label
                        key={key}
                        className={`flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl border cursor-pointer select-none transition ${
                          checked
                            ? isDark
                              ? 'bg-[#221f1c] border-[#e5b887]/40 text-[#f3eee8]'
                              : 'bg-[#fbf3ea] border-[#d4a373]/60 text-[#1e1a16]'
                            : isDark
                              ? 'bg-[#151515] border-white/10 text-[#9f968d] hover:border-white/20'
                              : 'bg-[#f6f2ed] border-black/10 text-[#665c52] hover:border-black/20'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleFeature(key)}
                          className="sr-only"
                        />
                        <span className="flex items-center gap-2 text-xs sm:text-[13px] font-medium">
                          <span className={checked ? 'text-[#e5b887]' : 'opacity-60'}>
                            {icon}
                          </span>
                          {label}
                        </span>
                        <span
                          className={`w-4 h-4 rounded shrink-0 flex items-center justify-center border text-[10px] font-bold transition ${
                            checked
                              ? 'bg-[#e5b887] border-[#e5b887] text-[#121212]'
                              : isDark
                                ? 'border-white/25 bg-transparent'
                                : 'border-black/25 bg-transparent'
                          }`}
                        >
                          {checked && '✓'}
                        </span>
                      </label>
                    )
                  })}
                </div>

                {/* Primary CTA */}
                <button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-[#e5b887] to-[#d4a373] text-[#161310] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(229,184,135,0.2)] hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
                >
                  <span>Create movie room</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </form>

              {/* Divider */}
              <div className="my-5 flex items-center gap-3">
                <div
                  className={`h-px flex-1 ${
                    isDark ? 'bg-white/10' : 'bg-black/10'
                  }`}
                />
                <span
                  className={`text-[10px] font-semibold tracking-[0.18em] uppercase ${
                    isDark ? 'text-[#8e857c]' : 'text-[#7a7066]'
                  }`}
                >
                  Or join your friends
                </span>
                <div
                  className={`h-px flex-1 ${
                    isDark ? 'bg-white/10' : 'bg-black/10'
                  }`}
                />
              </div>

              {/* Join Room Row */}
              <form onSubmit={onJoinRoom} className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={roomCode}
                  onChange={e => onRoomCodeChange(e.target.value)}
                  maxLength={6}
                  placeholder="ROOM CODE"
                  aria-label="Room code"
                  className={`flex-1 min-w-0 h-11 px-4 rounded-xl text-sm uppercase tracking-wider border outline-none transition ${
                    isDark
                      ? 'bg-[#121212] border-white/12 text-[#f3eee8] placeholder:text-[#6f6861] focus:border-[#e5b887]'
                      : 'bg-[#faf6f1] border-black/12 text-[#1e1a16] placeholder:text-[#8e8479] focus:border-[#d4a373]'
                  }`}
                />
                <button
                  type="submit"
                  className={`h-11 px-5 rounded-xl text-sm font-semibold border whitespace-nowrap transition active:scale-[0.98] cursor-pointer ${
                    isDark
                      ? 'bg-[#141312] text-white border-[#e5b887]/45 hover:bg-[#1e1b18] hover:border-[#e5b887]'
                      : 'bg-[#1e1a16] text-white border-[#d4a373] hover:bg-[#2d2620]'
                  }`}
                >
                  Join room
                </button>
              </form>

              {error && (
                <p
                  role="alert"
                  className={`mt-4 text-xs font-medium text-center ${
                    isDark ? 'text-[#ff9da8]' : 'text-[#b64258]'
                  }`}
                >
                  {error}
                </p>
              )}
            </div>

            <p
              className={`lg:hidden text-center mt-5 text-xs ${
                isDark ? 'text-[#756d65]' : 'text-[#8a7f74]'
              }`}
            >
              Made for movie nights and midnight snacks ♡
            </p>
          </section>
        </div>
      </main>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className={`w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 border-t scroll-mt-6 ${
          isDark ? 'border-white/8' : 'border-black/8'
        }`}
      >
        <div className="text-center max-w-lg mx-auto">
          <p
            className={`text-[10px] sm:text-xs font-bold tracking-[0.22em] uppercase ${
              isDark ? 'text-[#e5b887]' : 'text-[#a97d50]'
            }`}
          >
            How it works
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
            Three simple steps to movie night
          </h2>
          <p
            className={`mt-2 text-sm ${
              isDark ? 'text-[#9f968d]' : 'text-[#6b6157]'
            }`}
          >
            No downloads, no accounts — just open a room and press play.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {HOW_IT_WORKS_STEPS.map(({ step, title, description, icon }) => (
            <div
              key={step}
              className={`rounded-2xl p-6 border transition ${
                isDark
                  ? 'bg-[#171615]/90 border-white/10 hover:border-[#e5b887]/35'
                  : 'bg-white/90 border-black/10 hover:border-[#d4a373]/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`w-10 h-10 rounded-xl grid place-items-center ${
                    isDark
                      ? 'bg-[#e5b887]/12 text-[#e5b887]'
                      : 'bg-[#d4a373]/18 text-[#89613c]'
                  }`}
                >
                  {icon}
                </span>
                <span
                  className={`text-xs font-bold tracking-[0.18em] ${
                    isDark ? 'text-[#7d746b]' : 'text-[#9a8e82]'
                  }`}
                >
                  {step}
                </span>
              </div>

              <h3 className="mt-5 text-base font-semibold">{title}</h3>
              <p
                className={`mt-2 text-sm leading-relaxed ${
                  isDark ? 'text-[#9f968d]' : 'text-[#6b6157]'
                }`}
              >
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className={`w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 border-t scroll-mt-6 ${
          isDark ? 'border-white/8' : 'border-black/8'
        }`}
      >
        <div
          className={`rounded-3xl p-7 sm:p-10 border ${
            isDark
              ? 'bg-[#181716]/90 border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.4)]'
              : 'bg-white/90 border-black/10 shadow-[0_18px_45px_rgba(80,60,40,0.07)]'
          }`}
        >
          <div className="max-w-2xl mx-auto text-center">
            <p
              className={`text-[10px] sm:text-xs font-bold tracking-[0.22em] uppercase ${
                isDark ? 'text-[#e5b887]' : 'text-[#a97d50]'
              }`}
            >
              About Mewvie
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
              Built for cosy watch parties with your favourite people
            </h2>
            <p
              className={`mt-3 text-sm sm:text-base leading-relaxed ${
                isDark ? 'text-[#a79e95]' : 'text-[#63594f]'
              }`}
            >
              Mewvie makes watching local movie files together effortless — whether
              you're miles apart or just having a relaxed night in. Stream directly
              from the host's device, react in real time, chat beside the video,
              and keep things playful with your little cat companion.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 md:grid-cols-3 gap-5">
            {ABOUT_HIGHLIGHTS.map(({ title, description }) => (
              <div
                key={title}
                className={`rounded-2xl p-5 border text-center ${
                  isDark
                    ? 'bg-[#131211] border-white/8'
                    : 'bg-[#faf6f1] border-black/8'
                }`}
              >
                <h3 className="text-sm font-semibold">{title}</h3>
                <p
                  className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${
                    isDark ? 'text-[#9a9188]' : 'text-[#6b6157]'
                  }`}
                >
                  {description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-9 flex justify-center">
            <a
              href="#top"
              onClick={scrollToSection('top')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#e5b887] to-[#d4a373] text-[#161310] text-sm font-semibold shadow-[0_8px_24px_rgba(229,184,135,0.2)] hover:brightness-105 transition"
            >
              <span>Start a movie night</span>
              <span aria-hidden="true">↑</span>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className={`w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 border-t text-center text-xs ${
          isDark ? 'border-white/8 text-[#7c736a]' : 'border-black/8 text-[#8a7f74]'
        }`}
      >
        Made for movie nights and midnight snacks ♡
      </footer>
    </div>
  )
}

/* -------------------- CONTROL ICONS -------------------- */

function MicIcon({ muted = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="3" y1="3" x2="21" y2="21" className="slash" style={muted ? { opacity: 1 } : undefined} />
    </svg>
  )
}

function CameraIcon({ muted = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="6" width="14" height="12" rx="2.5" />
      <path d="M22 8.5l-6 3.5 6 3.5V8.5Z" />
      <line x1="2" y1="3" x2="22" y2="21" className="slash" style={muted ? { opacity: 1 } : undefined} />
    </svg>
  )
}

/* -------------------- MEWVIE WATCH-ROOM LOGO -------------------- */

function MewvieLogo({ small = false }) {
  return (
    <div className={`mewvie-logo ${small ? 'small' : ''}`}>
      <OriginalMewvieCat className={small ? 'w-9 h-9' : 'w-16 h-16'} />
      <span>Mewvie</span>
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
      setMovieReady(false)
      setGuestStreamReady(false)
      setMovieUrl('')
      setMovieName('')
      setMessages([])
      setFloatingMessages([])
      setFloatingReactions([])
      setScribbleHistory([])
      setRoomFeatures({ ...DEFAULT_ROOM_FEATURES })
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

  const handleCreateRoom = event => {
    event?.preventDefault()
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

  const handleJoinRoom = event => {
    event?.preventDefault()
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
    setMessages([])
    setFloatingMessages([])
    setFloatingReactions([])
    setScribbleHistory([])
    setRoomFeatures({ ...DEFAULT_ROOM_FEATURES })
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

  const streamReady = isHost ? movieReady : guestStreamReady
  const streamStatusText = isHost
    ? movieReady
      ? 'Movie stream is ready'
      : 'Select a movie to start'
    : guestStreamReady
      ? 'Connected to host stream'
      : 'Connecting to movie'

  if (!currentRoom) {
    return (
      <MewvieLanding
        name={name}
        onNameChange={setName}
        roomCode={roomCode}
        onRoomCodeChange={value =>
          setRoomCode(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
        }
        features={roomFeatures}
        onToggleFeature={key =>
          setRoomFeatures(previous => ({ ...previous, [key]: !previous[key] }))
        }
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        error={error}
        isDark={theme === 'dark'}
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
                {participants.length} {participants.length === 1 ? 'person' : 'people'} sharing this moment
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

          {/* Classy Status Row */}
          <div className="movie-footer status-row">
            <div className={`status-pill ${streamReady ? 'is-ready' : ''}`}>
              <span className="status-dot" />
              <span>{streamStatusText}</span>
            </div>

            <label className="checkbox-pill" title="Toggle floating messages">
              <span className="checkbox-pill-label">Floating messages</span>
              <input
                type="checkbox"
                checked={showFloatingMessages}
                onChange={e => setShowFloatingMessages(e.target.checked)}
              />
              <span className="check-box" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none">
                  <path
                    d="M3.5 8.5L6.5 11.5L12.5 4.5"
                    stroke="#181412"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </label>
          </div>

          {/* Classy Main Control Dock */}
          <nav
            className={`meeting-toolbar control-dock ${
              toolbarVisible ? 'visible' : 'hidden'
            }`}
            aria-label="Call controls"
            onMouseEnter={pinToolbar}
            onMouseLeave={showToolbar}
          >
            <button
              className={`ctrl-btn ${!micOn ? 'is-muted' : 'is-active'}`}
              onClick={() => toggleMedia('mic')}
              aria-label="Toggle microphone"
              aria-pressed={micOn}
              title={micOn ? 'Mute microphone' : 'Unmute microphone'}
            >
              <MicIcon muted={!micOn} />
              <span>Mic</span>
            </button>

            <button
              className={`ctrl-btn ${!camOn ? 'is-muted' : 'is-active'}`}
              onClick={() => toggleMedia('cam')}
              aria-label="Toggle camera"
              aria-pressed={camOn}
              title={camOn ? 'Turn camera off' : 'Turn camera on'}
            >
              <CameraIcon muted={!camOn} />
              <span>Camera</span>
            </button>

            <button
              className={`ctrl-btn ${videoPanelOpen ? 'is-active' : ''}`}
              onClick={() => setVideoPanelOpen(previous => !previous)}
              aria-label="People"
              aria-pressed={videoPanelOpen}
              title="Participants"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="3.5" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a3.5 3.5 0 0 1 0 6.75" />
              </svg>
              <span>People</span>
            </button>

            <button
              className={`ctrl-btn ${chatPanelOpen ? 'is-active' : ''}`}
              onClick={() => setChatPanelOpen(previous => !previous)}
              aria-label="Chat"
              aria-pressed={chatPanelOpen}
              title="Chat"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
              </svg>
              <span>Chat</span>
            </button>

            <div className="reaction-toolbar">
              <button
                className="ctrl-btn"
                aria-label="React"
                title="Reactions"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2" />
                  <circle cx="9.2" cy="10" r="0.8" fill="currentColor" stroke="none" />
                  <circle cx="14.8" cy="10" r="0.8" fill="currentColor" stroke="none" />
                  <path d="M19 2v4M17 4h4" strokeWidth="1.5" />
                </svg>
                <span>React</span>
              </button>

              <div className="reaction-menu">
                {EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => sendReaction(emoji)}
                    disabled={
                      !reactionsFeatureEnabled ||
                      currentParticipant?.permissions?.reactions === false
                    }
                    aria-label={`Send ${emoji} reaction`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <button
              className={`ctrl-btn ${videoPanelOpen ? 'is-active' : ''}`}
              onClick={() => setVideoPanelOpen(previous => !previous)}
              aria-label="Video panel"
              aria-pressed={videoPanelOpen}
              title="Toggle video panel"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <rect x="5.5" y="7.5" width="5.5" height="4" rx="1" fill="currentColor" stroke="none" />
                <rect x="13" y="12.5" width="5.5" height="4" rx="1" fill="currentColor" stroke="none" />
              </svg>
              <span>Video panel</span>
            </button>

            <span className="dock-divider" aria-hidden="true" />

            <button
              className="ctrl-btn leave-btn"
              onClick={handleLeaveRoom}
              aria-label="Leave"
              title="Leave room"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M22 16.92v.01a16.5 16.5 0 0 0-20 0v-.01" />
                <path d="M3.5 15.5c2.4-2.2 5.4-3.3 8.5-3.3s6.1 1.1 8.5 3.3l-1.6 2.1c-.4.5-1.1.6-1.7.3l-2.3-1.2c-.5-.3-.8-.8-.8-1.4v-.8a10 10 0 0 0-4.2 0v.8c0 .6-.3 1.1-.8 1.4l-2.3 1.2c-.6.3-1.3.2-1.7-.3L3.5 15.5Z" />
              </svg>
              <span>Leave</span>
            </button>
          </nav>
        </section>

        {videoPanelOpen && (
          <aside className="video-sidebar">
            <div className="panel-heading">
              <div>
                <h3>People</h3>
                <span>
                  {participants.length} {participants.length === 1 ? 'participant' : 'participants'}
                </span>
              </div>

              <button
                className="close-panel"
                onClick={() => setVideoPanelOpen(false)}
                aria-label="Close people panel"
              >
                ×
              </button>
            </div>

            <div className="participant-video-list">
              {participants.map(participant => {
                const isMe = participant.socketId === socket.id
                const isMicActive = Boolean(participant.micOn || (isMe && micOn))
                const isCamActive = Boolean(participant.camOn || (isMe && camOn))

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
                          className={isMicActive ? 'badge-active' : 'badge-muted'}
                          title={isMicActive ? 'Microphone on' : 'Muted'}
                        >
                          <MicIcon muted={!isMicActive} />
                        </span>
                        <span
                          className={isCamActive ? 'badge-active' : 'badge-muted'}
                          title={isCamActive ? 'Camera on' : 'Camera off'}
                        >
                          <CameraIcon muted={!isCamActive} />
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
                aria-label="Close chat panel"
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