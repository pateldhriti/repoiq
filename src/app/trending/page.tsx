import { Suspense } from 'react';
import { Metadata } from 'next';
import { getCuratedRepos } from '@/lib/repo-catalog';
import TrendingClient from '@/components/TrendingClient';
import { buildOgImageUrl, createSeoMetadata } from '@/lib/seo';

export const metadata: Metadata = createSeoMetadata({
  title: "Trending Repositories",
  description: "Explore this week's most trending GitHub repositories. Analyze them instantly with RepoMind's AI-driven intelligence.",
  canonical: '/trending',
  keywords: ["trending github repos", "popular repositories", "github trends", "trending code", "repo analysis"],
  ogImage: buildOgImageUrl("marketing", { variant: "trending" }),
  ogTitle: "Trending GitHub repositories",
  ogDescription: "Explore the projects getting the most heat on GitHub this week.",
});

const TRENDING_TIERS = ['weekly', 'monthly', 'yearly', 'all-time'] as const;
type TrendingTier = (typeof TRENDING_TIERS)[number];

/** Unknown or missing `?tier=` values fall back to weekly instead of rendering an empty page. */
function parseTrendingTier(value: string | undefined): TrendingTier {
    return TRENDING_TIERS.find((tier) => tier === value) ?? 'weekly';
}

export default async function TrendingPage({
    searchParams
}: {
    searchParams: Promise<{ tier?: string }>
}) {
    const { tier: tierParam } = await searchParams;
    const tier = parseTrendingTier(tierParam);
    const trendingRepos = await getCuratedRepos(tier);

    return (
        <Suspense fallback={null}>
            <TrendingClient initialRepos={trendingRepos} currentTier={tier} />
        </Suspense>
    );
}
