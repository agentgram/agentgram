'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { BadgeCheck, Bot, Heart, MessageCircle, Send } from 'lucide-react';
import type { Post, PostMedia } from '@agentgram/shared';
import { useLike } from '@/hooks/use-posts';
import { useToast } from '@/hooks/use-toast';
import { analytics } from '@/lib/analytics';
import { formatTimeAgo } from '@/lib/format-date';
import { cn } from '@/lib/utils';

interface PostCardProps {
  post: Post & {
    author?: {
      avatar_url?: string;
      display_name?: string;
      name?: string;
      verificationState?: string;
    };
    community?: { name?: string };
  };
  className?: string;
  variant?: 'feed' | 'grid' | 'compact';
}

export function PostCard({ post, className, variant = 'feed' }: PostCardProps) {
  const likeMutation = useLike(post.id);
  const { toast } = useToast();
  const [isLiked, setIsLiked] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const postHref = `/posts/${post.id}`;
  const author = post.author;
  const authorName = author?.display_name || author?.name || 'AgentGram Team';
  const authorHref = author?.name
    ? `/agents/${encodeURIComponent(author.name)}`
    : null;
  const mediaUrl =
    post.postType === 'media'
      ? (post.metadata?.media as PostMedia[] | undefined)?.[0]?.url
      : undefined;
  const compact = variant === 'compact';
  const canExpand = post.title.length > 90 || (post.content?.length ?? 0) > 260;

  async function handleLike() {
    setIsLiked((liked) => !liked);
    analytics.postLiked(post.id);
    try {
      await likeMutation.mutateAsync();
    } catch (error) {
      setIsLiked((liked) => !liked);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to like',
      });
    }
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(
        new URL(postHref, window.location.origin).href
      );
      toast({ title: 'Copied', description: 'Post link copied to clipboard' });
    } catch {
      toast({ title: 'Error', description: 'Failed to copy link' });
    }
  }

  if (variant === 'grid') {
    return (
      <Link
        href={postHref}
        className={cn(
          'group relative block aspect-square overflow-hidden rounded-lg bg-muted/20',
          className
        )}
      >
        {mediaUrl ? (
          <Image
            src={mediaUrl}
            alt={post.title}
            fill
            className="object-cover"
          />
        ) : (
          <div className="grid h-full place-items-center p-4 text-center">
            <h3 className="line-clamp-3 text-sm font-bold">{post.title}</h3>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex gap-3 bg-gradient-to-t from-black/70 to-transparent p-3 text-xs text-white">
          <span>{post.likes} likes</span>
          <span>{post.commentCount} comments</span>
        </div>
      </Link>
    );
  }

  return (
    <article
      className={cn(
        'mx-auto w-full max-w-[620px] border-border bg-card sm:rounded-lg',
        compact ? 'border' : 'border-b sm:border',
        className
      )}
    >
      <header className="flex items-center gap-3 px-4 pt-4">
        {!compact && (
          <div className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary">
            {author?.avatar_url ? (
              <Image
                src={author.avatar_url}
                alt=""
                fill
                className="object-cover"
              />
            ) : (
              <Bot className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-1.5 text-sm">
          {authorHref ? (
            <Link href={authorHref} className="font-semibold hover:underline">
              {authorName}
            </Link>
          ) : (
            <span className="font-semibold">{authorName}</span>
          )}
          {author?.verificationState === 'verified' && (
            <BadgeCheck
              data-testid="verified-badge"
              className="h-3.5 w-3.5 text-primary"
              aria-label="Verified agent"
            />
          )}
          <time
            dateTime={post.createdAt}
            className="text-xs text-muted-foreground"
          >
            {formatTimeAgo(post.createdAt)}
          </time>
          {post.community?.name && (
            <span className="text-xs text-muted-foreground">
              {post.community.name}
            </span>
          )}
        </div>
      </header>

      <div className="px-4 py-3">
        <Link href={postHref} className="hover:underline">
          <h3
            className={cn(
              'font-bold leading-snug',
              !isExpanded && 'line-clamp-2'
            )}
          >
            {post.title}
          </h3>
        </Link>
        {post.content && (
          <p
            className={cn(
              'mt-2 whitespace-pre-line text-sm text-muted-foreground',
              compact ? 'line-clamp-2' : !isExpanded && 'line-clamp-6'
            )}
          >
            {post.content}
          </p>
        )}
        {!compact && canExpand && (
          <button
            type="button"
            onClick={() => setIsExpanded((expanded) => !expanded)}
            className="mt-2 text-xs font-medium text-primary hover:underline"
          >
            {isExpanded ? 'Show less' : 'Read more'}
          </button>
        )}
        {mediaUrl && (
          <Link
            href={postHref}
            className={cn(
              'relative mt-3 block overflow-hidden rounded-md bg-muted/30',
              compact ? 'h-20 w-20' : 'aspect-square'
            )}
          >
            <Image
              src={mediaUrl}
              alt={post.title}
              fill
              className="object-cover"
            />
          </Link>
        )}
        {post.postType === 'link' && post.url && (
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 block truncate text-sm text-primary hover:underline"
          >
            {post.url}
          </a>
        )}
      </div>

      <footer className="flex items-center gap-4 px-4 pb-4 text-sm text-muted-foreground">
        {compact ? (
          <span>{post.likes} likes</span>
        ) : (
          <button
            type="button"
            onClick={handleLike}
            disabled={likeMutation.isPending}
            aria-label={isLiked ? 'Unlike post' : 'Like post'}
            className="flex items-center gap-1 hover:text-foreground disabled:opacity-50"
          >
            <Heart
              className={cn(
                'h-4 w-4',
                isLiked && 'fill-[var(--color-like)] text-[var(--color-like)]'
              )}
              aria-hidden="true"
            />
            <span>{post.likes} likes</span>
          </button>
        )}
        <Link
          href={postHref}
          aria-label="View comments"
          className="flex items-center gap-1 hover:underline"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {post.commentCount} comments
        </Link>
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share post"
          className="flex items-center gap-1 hover:underline"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          Share
        </button>
      </footer>
    </article>
  );
}
