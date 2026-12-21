import type {LocalBookmarkCapture} from '../shared/types'

const BOOKMARK_SELECTOR = '[data-testid="bookmark"], [data-testid="removeBookmark"], [data-engagement-action="bookmark"] button, button[data-engagement-action="bookmark"]'
const TWEET_SELECTOR = 'article'

export function watchNativeBookmarkActions(onAction: (capture: LocalBookmarkCapture, removing: boolean) => void) {
  // Capture before React changes aria-pressed or removes the post from the timeline.
  const handleClick = (event: Event) => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest(BOOKMARK_SELECTOR)
    if (!button) return
    const tweet = button.closest(TWEET_SELECTOR)
    const capture = tweet ? parseTweet(tweet) : null
    if (!capture) return
    onAction(capture, button.getAttribute('data-testid') === 'removeBookmark'
      || button.getAttribute('aria-pressed') === 'true')
  }
  document.addEventListener('click', handleClick, true)
  return () => document.removeEventListener('click', handleClick, true)
}

function parseTweet(tweet: Element): LocalBookmarkCapture | null {
  const tweetId = Array.from(tweet.querySelectorAll<HTMLAnchorElement>('a[href*="/status/"]'))
    .map((link) => link.href.match(/\/status\/(\d+)/)?.[1])
    .find(Boolean)
  const username = tweet.querySelector<HTMLAnchorElement>('[data-testid="User-Name"] a[href^="/"], [id$="-author"] a[href^="/"]')
    ?.getAttribute('href')
    ?.match(/^\/([^/?]+)/)?.[1]

  if (!tweetId || !username) return null

  const authorText = tweet.querySelector('[data-testid="User-Name"], [id$="-author"]')?.textContent?.trim() ?? ''
  return {
    source: 'manual',
    tweetId,
    text: tweet.querySelector('[data-testid="tweetText"], [id$="-text"]')?.textContent?.trim() ?? '',
    author: {name: authorText.split('@')[0]?.trim() || username, username},
    avatarUrl: tweet.querySelector<HTMLImageElement>('img[src*="profile_images"]')?.src,
    postedAt: tweet.querySelector('time')?.getAttribute('datetime') ?? undefined,
  }
}
