import { useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'

export function useCompletionAnimation() {
  function fireConfetti(element) {
    if (!element) {
      // Fire from center if no element
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4F46E5', '#16A34A', '#F59E0B', '#EC4899', '#06B6D4'],
        ticks: 200,
        gravity: 1.2,
        scalar: 0.8,
      })
      return
    }

    // Fire from the element position
    const rect = element.getBoundingClientRect()
    const x = (rect.left + rect.width / 2) / window.innerWidth
    const y = (rect.top + rect.height / 2) / window.innerHeight

    confetti({
      particleCount: 80,
      spread: 60,
      origin: { x, y },
      colors: ['#4F46E5', '#16A34A', '#F59E0B', '#EC4899', '#06B6D4'],
      ticks: 180,
      gravity: 1,
      scalar: 0.9,
      startVelocity: 25,
    })
  }

  return { fireConfetti }
}

export function CheckmarkBurst({ show }) {
  if (!show) return null

  return (
    <div className='absolute inset-0 flex items-center
      justify-center pointer-events-none z-50'>
      <div
        className='text-4xl animate-ping'
        style={{
          animation: 'checkBurst 0.5s ease-out forwards',
        }}
      >
        ✅
      </div>
    </div>
  )
}