import clsx from "clsx";
import friendsJson from "@content/friends.json";
import { ContainerStyle } from "@utils/define";

export default function Friends() {
  const friends = friendsJson;
  return (
    <main className="mb-8">
      <section className={clsx("pixel-card-titled mb-10 p-7 pt-9", ContainerStyle)}>
        <h2 className="pixel-sticky-title" data-pin="hollow">朋友们</h2>
        <p className="text-base text-gray-500 mb-6">
          这里是鸡排在现实/游戏中认识的朋友们。
        </p>

        <ul className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {friends?.friends && FriendRender(friends?.friends)}
        </ul>
      </section>

      <section className={clsx("pixel-card-titled mb-10 p-7 pt-9", ContainerStyle)}>
        <h2 className="pixel-sticky-title" data-pin="triangle">有点意思</h2>
        <p className="text-base text-gray-500 mb-6">
          这些是鸡排上网冲浪时觉得超👍的“网友”，虽然他们不认识我，我也偷偷把他们放进这个列表里，希望你也能喜欢。
        </p>

        <ul className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {friends?.following && FriendRender(friends?.following)}
        </ul>
      </section>

      <section className="my-8 flex justify-center flex-col items-center gap-1">
        <span className="night-subtext text-base text-center">
          写给那些在互联网上留下过痕迹，如今却不知身处何方的人儿
        </span>
        <p className="night-heading text-lg font-medium">
          谢谢你，愿你被这世界温柔以待。
        </p>
      </section>
    </main>
  );
}

function FriendRender(list: typeof friendsJson.friends) {
  return (
    <>
      {list.map((friend) => (
        <a
          className="friend-item pixel-subcard p-3 flex items-center min-w-0"
          key={friend.name}
          target="_blank"
          rel="noreferrer"
          href={friend.url}
        >
          {friend.avatar ? (
            <img
              className="w-14 h-14 object-cover shrink-0 border border-slate-300/60"
              src={friend.avatar}
              alt={friend.name}
            />
          ) : (
            <div className="w-14 h-14 bg-slate-300/60 shrink-0" />
          )}

          <div className="ml-3.5 min-w-0 flex-1">
            <h3 className="font-bold text-lg text-slate-700 mb-1 truncate">
              {friend.name}
            </h3>
            <p
              className={clsx(
                "friend-item-default-intro text-slate-500 text-xs transition duration-400 truncate",
                {
                  "friend-slogan-display": friend.intro && friend.slogan,
                }
              )}
            >
              {friend.intro || friend.slogan}
            </p>
            {friend.intro && friend.slogan ? (
              <p className="friend-item-slogan text-slate-500 text-xs transition duration-400">
                {friend.slogan}
              </p>
            ) : null}
          </div>
        </a>
      ))}
    </>
  );
}
