import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RoutePrefetchLink } from '../components/common/RoutePrefetchLink';
import { prefetchRoutePath } from '../routeConfig';

vi.mock('../routeConfig', () => ({ prefetchRoutePath: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(prefetchRoutePath).mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('skips quickly crossed links and preloads the link the mouse stays on', () => {
  render(
    <MemoryRouter>
      <RoutePrefetchLink to="/base64/">Base64</RoutePrefetchLink>
      <RoutePrefetchLink to="/aes-encryption/">AES</RoutePrefetchLink>
    </MemoryRouter>,
  );
  const base64 = screen.getByRole('link', { name: 'Base64' });
  const aes = screen.getByRole('link', { name: 'AES' });

  fireEvent.pointerOver(base64, { pointerType: 'mouse' });
  vi.advanceTimersByTime(60);
  fireEvent.pointerOut(base64, { pointerType: 'mouse', relatedTarget: aes });
  vi.advanceTimersByTime(100);
  expect(prefetchRoutePath).not.toHaveBeenCalled();

  vi.advanceTimersByTime(50);
  expect(prefetchRoutePath).toHaveBeenCalledExactlyOnceWith('/aes-encryption/');
});

it('cancels the scheduled preload when the link is removed', () => {
  const view = render(
    <MemoryRouter>
      <RoutePrefetchLink to="/base64/">Base64</RoutePrefetchLink>
    </MemoryRouter>,
  );
  fireEvent.pointerOver(screen.getByRole('link'), { pointerType: 'mouse' });
  view.unmount();
  vi.runAllTimers();
  expect(prefetchRoutePath).not.toHaveBeenCalled();
});

it('preloads on keyboard focus and lets touch navigate by clicking', () => {
  const onClick = vi.fn();
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<RoutePrefetchLink to="/base64/" onClick={onClick}>Base64</RoutePrefetchLink>} />
        <Route path="/base64/" element={<h1>Base64 tool</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  const link = screen.getByRole('link');
  const matches = vi.spyOn(link, 'matches').mockReturnValue(false);

  fireEvent.pointerOver(link, { pointerType: 'touch' });
  fireEvent.touchStart(link);
  fireEvent.focusIn(link);
  vi.runAllTimers();
  expect(prefetchRoutePath).not.toHaveBeenCalled();

  matches.mockReturnValue(true);
  fireEvent.focusIn(link);
  expect(prefetchRoutePath).toHaveBeenCalledExactlyOnceWith('/base64/');

  fireEvent.click(link);
  expect(onClick).toHaveBeenCalledOnce();
  expect(screen.getByRole('heading', { name: 'Base64 tool' })).toBeVisible();
});
