import clsx from "clsx";
import useSWR from "swr";
import PostCard from "./PostCard";
import MastodonCard from "./MastodonCard";
import ShanghaiMapCard from "./ShanghaiMapCard";
import GitHubActivityCard from "./GitHubActivityCard";
import SteamCard, { type SteamGameItem } from "./SteamCard";
import { ContainerStyle } from "@utils/define";
import type { Mastodon } from "../../types/api";

interface LocalLatestPost {
  link: string;
  name: string;
  date: string;
}

async function fetchLatestMastodon(): Promise<Mastodon | null> {
  try {
    const accountRes = await fetch(
      "https://acg.mn/api/v1/accounts/lookup?acct=jipai"
    );
    if (accountRes.ok) {
      const account = await accountRes.json();
      if (account?.id) {
        const statusRes = await fetch(
          `https://acg.mn/api/v1/accounts/${account.id}/statuses?limit=1&exclude_replies=true&exclude_reblogs=true`
        );
        if (statusRes.ok) {
          const statuses = await statusRes.json();
          if (Array.isArray(statuses) && statuses[0]) {
            return statuses[0] as Mastodon;
          }
        }
      }
    }
  } catch {
    // fallback below
  }

  const fallbackRes = await fetch("https://aoi-t5mvcipjqq-de.a.run.app");
  if (!fallbackRes.ok) return null;
  const aioData = await fallbackRes.json();
  return aioData?.mastodon ?? null;
}

export default function DynamicInfoCard({
  latestPost,
  steamGames,
  steamIsLive,
}: {
  latestPost?: LocalLatestPost;
  steamGames: SteamGameItem[];
  steamIsLive: boolean;
}) {
  const {
    data: mastodon,
    isLoading,
    error,
  } = useSWR("home-latest-mastodon", fetchLatestMastodon, {
    revalidateOnFocus: false,
  });

  return (
    <>
      {latestPost && (
        <section
          className={clsx(
            "pixel-card-titled bg-white p-6 pt-8 mb-6",
            ContainerStyle
          )}
        >
          <span className="pixel-sticky-title">最新博客</span>
          <PostCard loading={false} post={latestPost} />
        </section>
      )}

      {/* 第一排双列：坐标 + 碎碎念 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <section className="pixel-card-titled">
          <span className="pixel-sticky-title" data-pin="diamond">坐标</span>
          <ShanghaiMapCard />
        </section>

        <section className="pixel-card-titled">
          <span className="pixel-sticky-title" data-pin="triangle">碎碎念</span>
          <MastodonCard
            loading={isLoading}
            error={Boolean(error)}
            latestTweet={mastodon ?? undefined}
          />
        </section>
      </div>

      {/* 第二排双列：最近在干什么 + 最近在玩什么 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch mb-6">
        <section className="pixel-card-titled">
          <span className="pixel-sticky-title" data-pin="plus">最近在干什么</span>
          <GitHubActivityCard />
        </section>

        <section className="pixel-card-titled">
          <a
            href="/games"
            className="pixel-sticky-title hover:opacity-90 transition-opacity"
            data-pin="bars"
            title="查看完整游戏库"
          >
            最近在玩什么
          </a>
          <SteamCard games={steamGames} isLive={steamIsLive} />
        </section>
      </div>
    </>
  );
}
