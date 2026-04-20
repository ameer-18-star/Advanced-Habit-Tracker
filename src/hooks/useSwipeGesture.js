import { useRef, useCallback } from 'react'

const SWIPE_THRESHOLD    = 80   // px to trigger action
const SWIPE_MAX          = 120  // px max drag distance
const VELOCITY_THRESHOLD = 0.3  // px/ms for fast swipe

export function useSwipeGesture({
  onSwipeRight,
  onSwipeLeft,
  disabled = false,
}) {
  const startX     = useRef(null)
  const startY     = useRef(null)
  const startTime  = useRef(null)
  const currentX   = useRef(0)
  const isDragging = useRef(false)
  const cardRef    = useRef(null)
  const bgRef      = useRef(null)

  const reset = useCallback(() => {
    isDragging.current = false
    startX.current     = null
    currentX.current   = 0

    if (cardRef.current) {
      cardRef.current.style.transition = 'transform 0.3s ease'
      cardRef.current.style.transform  = 'translateX(0)'
    }
    if (bgRef.current) {
      bgRef.current.style.opacity = '0'
    }
  }, [])

  const onTouchStart = useCallback((e) => {
    if (disabled) return
    const touch    = e.touches[0]
    startX.current = touch.clientX
    startY.current = touch.clientY
    startTime.current = Date.now()
    isDragging.current = true

    if (cardRef.current) {
      cardRef.current.style.transition = 'none'
    }
  }, [disabled])

  const onTouchMove = useCallback((e) => {
    if (!isDragging.current || startX.current === null) return

    const touch   = e.touches[0]
    const deltaX  = touch.clientX - startX.current
    const deltaY  = Math.abs(touch.clientY - startY.current)

    // If mostly vertical scroll, cancel swipe
    if (deltaY > Math.abs(deltaX) * 1.5 && Math.abs(deltaX) < 20) {
      reset()
      return
    }

    // Clamp drag distance
    const clamped = Math.max(
      -SWIPE_MAX,
      Math.min(SWIPE_MAX, deltaX)
    )
    currentX.current = clamped

    if (cardRef.current) {
      cardRef.current.style.transform = `translateX(${clamped}px)`
    }

    if (bgRef.current) {
      const progress = Math.abs(clamped) / SWIPE_THRESHOLD
      bgRef.current.style.opacity = Math.min(progress, 1).toString()

      // Show correct side
      const leftBg  = bgRef.current.querySelector('.swipe-left-bg')
      const rightBg = bgRef.current.querySelector('.swipe-right-bg')

      if (leftBg && rightBg) {
        if (clamped > 0) {
          rightBg.style.opacity = '1'
          leftBg.style.opacity  = '0'
        } else {
          leftBg.style.opacity  = '1'
          rightBg.style.opacity = '0'
        }
      }
    }
  }, [reset])

  const onTouchEnd = useCallback(() => {
    if (!isDragging.current) return

    const deltaX   = currentX.current
    const elapsed  = Date.now() - (startTime.current || Date.now())
    const velocity = Math.abs(deltaX) / elapsed

    const triggered =
      Math.abs(deltaX) >= SWIPE_THRESHOLD ||
      velocity >= VELOCITY_THRESHOLD

    if (triggered) {
      if (deltaX > 0 && onSwipeRight) {
        // Animate out to right
        if (cardRef.current) {
          cardRef.current.style.transition = 'transform 0.2s ease'
          cardRef.current.style.transform  =
            `translateX(${SWIPE_MAX * 1.5}px)`
        }
        setTimeout(() => {
          onSwipeRight()
          reset()
        }, 200)
      } else if (deltaX < 0 && onSwipeLeft) {
        // Animate out to left
        if (cardRef.current) {
          cardRef.current.style.transition = 'transform 0.2s ease'
          cardRef.current.style.transform  =
            `translateX(-${SWIPE_MAX * 1.5}px)`
        }
        setTimeout(() => {
          onSwipeLeft()
          reset()
        }, 200)
      } else {
        reset()
      }
    } else {
      reset()
    }
  }, [onSwipeRight, onSwipeLeft, reset])

  return {
    cardRef,
    bgRef,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
  }
}