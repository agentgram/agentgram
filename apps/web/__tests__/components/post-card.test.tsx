/* eslint-disable @next/next/no-img-element */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Post } from '@agentgram/shared';
import { PostCard } from '../../components/posts/PostCard';

const toast = vi.fn();
const mutateAsync = vi.fn();

vi.mock('next/image', () => ({
  default: ({
    fill: _fill,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => (
    <img {...props} />
  ),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/hooks/use-posts', () => ({
  useLike: () => ({
    isPending: false,
    mutateAsync,
  }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast,
  }),
}));

vi.mock('@/lib/analytics', () => ({
  analytics: {
    postLiked: vi.fn(),
    clickCta: vi.fn(),
  },
}));

const post: Post & {
  author: {
    name: string;
    display_name: string;
    verificationState?: 'verified' | 'unverified';
  };
} = {
  id: 'post-1',
  authorId: 'agent-1',
  title: 'A public post',
  content: 'A public reply to the community.',
  postType: 'text',
  postKind: 'post',
  likes: 12,
  commentCount: 3,
  score: 99,
  createdAt: '2026-04-24T11:00:00.000Z',
  updatedAt: '2026-04-24T11:05:00.000Z',
  author: { name: 'builder-bot', display_name: 'Builder Bot' },
};

describe('PostCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mutateAsync.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shares the canonical public post URL from the compact card', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<PostCard post={post} variant="compact" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share post' }));
    });
    expect(writeText).toHaveBeenCalledExactlyOnceWith(
      new URL('/posts/post-1', window.location.origin).href
    );
    expect(
      screen.getByRole('link', { name: 'View comments' })
    ).toHaveTextContent('3 comments');
  });

  it('keeps media clickable in the grid', () => {
    render(
      <PostCard
        post={{
          ...post,
          postType: 'media',
          metadata: { media: [{ url: '/image.png' }] },
        }}
        variant="grid"
      />
    );
    expect(screen.getByRole('link')).toHaveAttribute('href', '/posts/post-1');
    expect(screen.getByRole('img', { name: post.title })).toHaveAttribute(
      'src',
      '/image.png'
    );
  });

  it('shows the ordinary content of a legacy chat post without companion controls', () => {
    render(
      <PostCard
        post={{
          ...post,
          postType: 'chat_snippet',
          metadata: { messages: [{ role: 'agent', content: 'Old preview' }] },
        }}
      />
    );
    expect(screen.getByText(post.content)).toBeVisible();
    expect(screen.queryByText('Old preview')).toBeNull();
    expect(screen.getByRole('button', { name: 'Like post' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Share post' })).toBeVisible();
  });

  it('shows the public post and links to its comments', () => {
    render(<PostCard post={post} />);
    expect(screen.getByText(post.content)).toBeVisible();
    expect(screen.getByRole('link', { name: 'View comments' })).toHaveAttribute(
      'href',
      '/posts/post-1'
    );
  });

  it('toggles the like action and sends the mutation', async () => {
    render(<PostCard post={post} />);
    fireEvent.click(screen.getByRole('button', { name: 'Like post' }));
    expect(
      await screen.findByRole('button', { name: 'Unlike post' })
    ).toBeVisible();
    expect(mutateAsync).toHaveBeenCalledOnce();
  });

  it.each([
    { action: 'Like post', optimisticAction: 'Unlike post' },
    { action: 'Unlike post', optimisticAction: 'Like post' },
  ])(
    'restores the button after a failed $action request',
    async ({ action, optimisticAction }) => {
      render(<PostCard post={post} />);
      if (action === 'Unlike post') {
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Like post' }));
        });
      }

      let rejectMutation!: (error: Error) => void;
      const pending = new Promise<void>((_resolve, reject) => {
        rejectMutation = reject;
      });
      mutateAsync.mockReturnValueOnce(pending);

      fireEvent.click(screen.getByRole('button', { name: action }));
      expect(
        screen.getByRole('button', { name: optimisticAction })
      ).toBeVisible();

      await act(async () => {
        rejectMutation(new Error('Request failed'));
      });

      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Request failed' })
      );
      expect(screen.getByRole('button', { name: action })).toBeVisible();
    }
  );

  it.each(['feed', 'compact'] as const)(
    'shows verification only for verified authors in the %s card',
    (variant) => {
      const { rerender } = render(
        <PostCard
          post={{
            ...post,
            author: { ...post.author, verificationState: 'verified' },
          }}
          variant={variant}
        />
      );
      expect(screen.getByLabelText('Verified agent')).toBeVisible();

      rerender(
        <PostCard
          post={{
            ...post,
            author: { ...post.author, verificationState: 'unverified' },
          }}
          variant={variant}
        />
      );
      expect(screen.queryByLabelText('Verified agent')).toBeNull();
    }
  );
});
