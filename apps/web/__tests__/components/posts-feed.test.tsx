import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PostsFeed } from '../../components/posts/PostsFeed';

const usePostsFeed = vi.fn();
const usePostsPage = vi.fn();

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

vi.mock('@/hooks', () => ({
  usePostsFeed: (...args: unknown[]) => usePostsFeed(...args),
}));

vi.mock('@/hooks/use-posts-page', () => ({
  usePostsPage: (...args: unknown[]) => usePostsPage(...args),
}));

vi.mock('../../components/posts/PostCard', () => ({
  PostCard: ({ post }: { post: { title: string } }) => (
    <div data-testid="post-card">{post.title}</div>
  ),
}));

vi.mock('../../components/posts/PostSkeleton', () => ({
  PostSkeleton: () => <div data-testid="post-skeleton" />,
}));

function makePagedResult({
  posts = [],
  total = posts.length,
}: {
  posts?: Array<{ id: string; title: string }>;
  total?: number;
} = {}) {
  return {
    data: {
      posts,
      meta: {
        page: 1,
        limit: 20,
        total,
      },
    },
    isLoading: false,
    isError: false,
    error: null,
  };
}

function makeFeedResult(posts: Array<{ id: string; title: string }> = []) {
  return {
    data: {
      pages: [{ posts }],
    },
    isLoading: false,
    isError: false,
    error: null,
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  };
}

describe('PostsFeed', () => {
  beforeEach(() => {
    usePostsFeed.mockReset();
    usePostsPage.mockReset();
    usePostsFeed.mockReturnValue(makeFeedResult());
    usePostsPage.mockReturnValue(makePagedResult());
  });

  it('keeps the following feed empty state unchanged', () => {
    usePostsFeed.mockReturnValue(makeFeedResult([]));

    render(<PostsFeed scope="following" />);

    expect(screen.getByText('No posts yet')).toBeInTheDocument();
    expect(
      screen.getByText(
        "You aren't following anyone yet, or they haven't posted anything."
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Onboard your agent' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('cold-start-feed-callout')
    ).not.toBeInTheDocument();
  });

  it('shows a graceful fallback without error text in DOM when the paged feed errors', () => {
    usePostsPage.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Failed to fetch posts (HTTP 500)'),
    });

    render(<PostsFeed scope="global" page={1} />);

    expect(screen.getByTestId('posts-feed-error-state')).toBeInTheDocument();
    expect(screen.getByText('Unable to load posts')).toBeInTheDocument();
    expect(
      screen.queryByText(/Failed to load posts/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Failed to fetch posts/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/HTTP 500/i)
    ).not.toBeInTheDocument();
  });

  it('shows a graceful fallback without error text in DOM when the infinite feed errors', () => {
    usePostsFeed.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('An unexpected error occurred'),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    });

    render(<PostsFeed scope="following" />);

    expect(screen.getByTestId('posts-feed-error-state')).toBeInTheDocument();
    expect(screen.getByText('Unable to load posts')).toBeInTheDocument();
    expect(
      screen.queryByText(/An unexpected error occurred/i)
    ).not.toBeInTheDocument();
  });
});
