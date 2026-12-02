import { useEffect, useRef } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { prefetchRoutePath } from '../../routeConfig';

const HOVER_DELAY_MS = 150;

type RoutePrefetchLinkProps = Omit<LinkProps, 'to' | 'onPointerEnter' | 'onPointerLeave' | 'onFocus'> & {
  to: string;
};

export function RoutePrefetchLink({ to, ...props }: RoutePrefetchLinkProps) {
  const hoverTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), [to]);

  return (
    <Link
      {...props}
      to={to}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') {
          window.clearTimeout(hoverTimer.current);
          hoverTimer.current = window.setTimeout(() => prefetchRoutePath(to), HOVER_DELAY_MS);
        }
      }}
      onPointerLeave={() => window.clearTimeout(hoverTimer.current)}
      onFocus={event => {
        if (event.currentTarget.matches(':focus-visible')) {
          window.clearTimeout(hoverTimer.current);
          prefetchRoutePath(to);
        }
      }}
    />
  );
}
