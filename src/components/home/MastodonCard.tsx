import clsx from "clsx";
import Loading from "@components/Loading";
import { ContainerStyle } from "@utils/define";
import type { Mastodon } from "../../types/api";

export default function MastodonCard({
  latestTweet,
  loading,
  error,
}: {
  loading: boolean;
  error?: boolean;
  latestTweet?: Mastodon;
}) {
  if (loading) {
    return (
      <div
        className={clsx(
          "min-h-[160px] p-6 bg-sky-100 text-dark-666 flex flex-col justify-center",
          ContainerStyle
        )}
      >
        <Loading />
      </div>
    );
  }

  if (error || !latestTweet?.account) {
    return (
      <a
        href="https://acg.mn/@jipai"
        className={clsx(
          "p-6 bg-sky-100 text-dark-666 flex items-center justify-between hover:bg-sky-200/70 transition-colors",
          ContainerStyle
        )}
      >
        <div>
          <div className="text-base font-semibold text-slate-700">Mastodon</div>
          <div className="text-sm text-slate-500 mt-1">
            去 @jipai 的时间线看看最近动态 →
          </div>
        </div>
      </a>
    );
  }

  return (
    <div
      className={clsx(
        "h-full p-5 pt-7 bg-sky-100 text-dark-666 flex flex-col justify-between",
        ContainerStyle
      )}
    >
      <div className="flex items-center mb-4">
        <div className="w-[52px] h-[52px] rounded-xl overflow-hidden shrink-0">
          <img
            className="w-full h-full object-cover"
            src={latestTweet.account.avatar}
            alt={latestTweet.account.display_name}
          />
        </div>
        <div className="ml-4">
          <h3 className="text-lg font-semibold mb-0.5 leading-none text-slate-700">
            {latestTweet.account.display_name}
          </h3>
          <a
            href="https://acg.mn/@jipai"
            className="leading-none text-neutral-500 hover:text-primary-blue text-sm block"
          >
            @{latestTweet.account.username}
          </a>
        </div>
      </div>
      <div
        className="flex-grow line-clamp-3 break-words text-slate-600 leading-relaxed"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: latestTweet.content }}
      />
      <a
        className="text-xs text-right mt-4 text-slate-400 hover:text-primary-blue transition-colors"
        href={latestTweet.url || "https://acg.mn/@jipai"}
      >
        {new Date(latestTweet.created_at).toLocaleString()}
      </a>
    </div>
  );
}
