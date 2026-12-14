import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const ADMIN_ROUTES = ['/admin', '/admin/analytics', '/admin/logs'];

function AdminSwipeWrapper({ children }) {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();

  const currentIndex = ADMIN_ROUTES.indexOf(pathname);
  const swipeDir = state?.swipeDir;

  const touchRef = useRef({
    active: false,
    locked: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    dx: 0
  });
  const [dragX, setDragX] = useState(0);
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);

  function handleTouchStart(e) {
    if (currentIndex === -1 || e.touches.length !== 1) return;
    if (e.target.closest('input, textarea, select, [data-no-swipe], .overflow-x-auto')) {
      return;
    }
    const touch = e.touches[0];
    touchRef.current = {
      active: true,
      locked: false,
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      dx: 0
    };
    setIsAnimatingOut(false);
  }

  function handleTouchMove(e) {
    const t = touchRef.current;
    if (!t.active || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - t.startX;
    const dy = touch.clientY - t.startY;

    if (!t.locked) {
      if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
        t.active = false;
        return;
      }
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        t.locked = true;
      } else {
        return;
      }
    }

    const movingNext = dx < 0;
    const movingPrev = dx > 0;
    const atEdge =
      (movingPrev && currentIndex === 0) ||
      (movingNext && currentIndex === ADMIN_ROUTES.length - 1);

    const visualDx = atEdge ? dx * 0.2 : dx * 0.65;
    t.dx = dx;
    setDragX(visualDx);
  }

  function handleTouchEnd() {
    const t = touchRef.current;
    if (!t.active) return;
    t.active = false;

    if (!t.locked) {
      setDragX(0);
      return;
    }

    const dx = t.dx;
    const dt = Date.now() - t.startTime;
    const isFlick = Math.abs(dx) > 35 && dt < 220;
    const shouldSwitch = Math.abs(dx) > 65 || isFlick;

    if (shouldSwitch) {
      const targetIndex = dx < 0 ? currentIndex + 1 : currentIndex - 1;
      const targetRoute = ADMIN_ROUTES[targetIndex];
      if (targetRoute) {
        const dir = dx < 0 ? 'left' : 'right';
        setIsAnimatingOut(true);
        setDragX(dx < 0 ? -90 : 90);
        setTimeout(() => {
          setDragX(0);
          setIsAnimatingOut(false);
          navigate(targetRoute, { state: { swipeDir: dir } });
        }, 120);
        return;
      }
    }

    setIsAnimatingOut(true);
    setDragX(0);
    setTimeout(() => setIsAnimatingOut(false), 180);
  }

  const enterClass =
    swipeDir === 'left'
      ? 'swipe-enter-right'
      : swipeDir === 'right'
        ? 'swipe-enter-left'
        : '';

  const isDragging = dragX !== 0 || isAnimatingOut;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={enterClass}
      style={
        isDragging
          ? {
              transform: `translateX(${dragX}px)`,
              opacity: isAnimatingOut && Math.abs(dragX) >= 80 ? 0.35 : 1 - Math.min(0.2, Math.abs(dragX) / 450),
              transition: isAnimatingOut
                ? 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease-out'
                : 'none'
            }
          : undefined
      }
    >
      {children}
    </div>
  );
}

export default AdminSwipeWrapper;
