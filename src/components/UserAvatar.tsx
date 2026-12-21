"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { UserIcon } from "@/components/icons/UserIcon";
import { cn } from "@/lib/utils";
import { fetchGitHubAvatarUrl } from "@/app/actions";

interface UserAvatarProps {
    username?: string;
    className?: string;
}

interface AvatarCache {
    url: string;
    updatedAt: number;
    userId: string;
}

/** Result of resolving an avatar, keyed by the username it belongs to. */
interface AvatarState {
    username: string;
    url: string | null;
    failed: boolean;
}

const CACHE_KEY_PREFIX = "repomind:github-avatar:";
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

function readCachedAvatarUrl(cacheKey: string, sessionKey: string, userId: string | undefined): string | null {
    try {
        const cached = localStorage.getItem(cacheKey);
        if (!cached || !sessionStorage.getItem(sessionKey)) return null;

        const parsed = JSON.parse(cached) as AvatarCache;
        const isExpired = Date.now() - parsed.updatedAt > CACHE_DURATION;
        const isNewUser = Boolean(userId) && parsed.userId !== userId;
        return !isExpired && !isNewUser && parsed.url ? parsed.url : null;
    } catch (e) {
        // Corrupt cache entries or blocked storage (e.g. Safari private mode) fall back to a fetch.
        console.error("Failed to read avatar cache", e);
        return null;
    }
}

function writeCachedAvatarUrl(cacheKey: string, sessionKey: string, url: string, userId: string | undefined) {
    try {
        const entry: AvatarCache = { url, updatedAt: Date.now(), userId: userId || "" };
        localStorage.setItem(cacheKey, JSON.stringify(entry));
        sessionStorage.setItem(sessionKey, "true");
    } catch {
        // Storage can be full or unavailable; the avatar still renders without caching.
    }
}

export function UserAvatar({ username, className }: UserAvatarProps) {
    const { data: session } = useSession();
    const [avatar, setAvatar] = useState<AvatarState | null>(null);

    const sessionUser = session?.user as ({ username?: string; githubLogin?: string } | undefined);
    const effectiveUsername = username || sessionUser?.username || sessionUser?.githubLogin;
    const userId = session?.user?.id;

    useEffect(() => {
        if (!effectiveUsername) return;

        let cancelled = false;
        const cacheKey = `${CACHE_KEY_PREFIX}${effectiveUsername}`;
        const sessionKey = `${cacheKey}:session-refetched`;

        const resolveAvatar = async () => {
            const cachedUrl = readCachedAvatarUrl(cacheKey, sessionKey, userId);
            if (cachedUrl) {
                setAvatar({ username: effectiveUsername, url: cachedUrl, failed: false });
                return;
            }

            try {
                const result = await fetchGitHubAvatarUrl(effectiveUsername);
                // Ignore responses for a username that is no longer displayed.
                if (cancelled) return;
                if (result.url) {
                    writeCachedAvatarUrl(cacheKey, sessionKey, result.url, userId);
                    setAvatar({ username: effectiveUsername, url: result.url, failed: false });
                } else {
                    setAvatar({ username: effectiveUsername, url: null, failed: true });
                }
            } catch (e) {
                console.error("Failed to fetch GitHub avatar via action", e);
                if (!cancelled) {
                    setAvatar({ username: effectiveUsername, url: null, failed: true });
                }
            }
        };

        void resolveAvatar();
        return () => {
            cancelled = true;
        };
    }, [effectiveUsername, userId]);

    // Only use state that belongs to the username currently shown, so switching users
    // never flashes the previous avatar or keeps a stale error.
    const current = avatar && avatar.username === effectiveUsername ? avatar : null;

    if (!current?.url || current.failed) {
        return <UserIcon className={cn("w-full h-full text-zinc-300", className)} />;
    }

    return (
        // eslint-disable-next-line @next/next/no-img-element -- remote GitHub avatar, sized by parent
        <img
            src={current.url}
            alt={effectiveUsername || "User"}
            className={cn("w-full h-full object-cover", className)}
            onError={() => setAvatar({ username: current.username, url: null, failed: true })}
        />
    );
}
