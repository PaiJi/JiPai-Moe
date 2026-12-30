import {
  FaGithubSquare,
  FaInstagramSquare,
  FaTwitterSquare,
} from "react-icons/fa";
import { SiTrakt } from "react-icons/si";
import QuickLink from "./QuickLink";

function BangumiIcon() {
  return (
    <svg
      viewBox="0 0 1024 1024"
      width="1em"
      height="1em"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M228.115 615.399a12.301 12.301 0 0 0 11.355 7.57 12.471 12.471 0 0 0 4.75-.965l147.61-61.883a12.301 12.301 0 0 0 .264-22.558l-147.61-66.235a12.301 12.301 0 1 0-10.067 22.444l121.74 54.635-121.456 50.906a12.301 12.301 0 0 0-6.586 16.086zM399.021 627.965H239.47a12.301 12.301 0 0 0 0 24.602h159.551a12.301 12.301 0 0 0 0-24.602zm0 39.495H239.47a12.301 12.301 0 0 0 0 24.602h159.551a12.301 12.301 0 0 0 0-24.602zM872.942 476.892l-133.284 58.382a12.301 12.301 0 0 0-.397 22.35l133.302 64.058a12.074 12.074 0 0 0 5.318 1.23 12.301 12.301 0 0 0 5.337-23.39l-109.156-52.42 108.834-47.633a12.301 12.301 0 1 0-9.954-22.577zm4.939 151.073H729.78a12.301 12.301 0 0 0 0 24.602h148.101a12.301 12.301 0 0 0 0-24.602zm0 39.495H729.78a12.301 12.301 0 0 0 0 24.602h148.101a12.301 12.301 0 0 0 0-24.602zM644.866 537.128H481.947a12.282 12.282 0 0 0-10.711 18.319l81.374 145.13a12.301 12.301 0 0 0 21.46 0l81.375-145.13a12.301 12.301 0 0 0-10.73-18.319zm-81.374 132.3-60.445-107.698h120.889z" />
      <path d="M891.412 334.96H648.405c-6.813-15.14-19.814-28.386-36.865-38.019L803.092 19.284a12.301 12.301 0 0 0-20.249-13.966L588.566 286.873a147.723 147.723 0 0 0-45.418-7.002 151.508 151.508 0 0 0-31.887 3.369L239.98 4.712a12.301 12.301 0 0 0-17.543 17.165l262.726 269.803c-22.141 9.822-39.116 25.113-47.31 43.242H132.548a91.764 91.764 0 0 0-91.783 91.783v414.442a91.764 91.764 0 0 0 91.783 91.821h268.025l-19.909 46.989c-12.641 29.882 22.615 57.095 48.295 37.3l109.515-84.289h352.938a91.764 91.764 0 0 0 91.783-91.783V426.743a91.764 91.764 0 0 0-91.783-91.783zm34.84 463.816a60.709 60.709 0 0 1-60.71 60.709H585.671l-97.801 73.483-77.003 57.852 24.413-57.852 31.017-73.483H198.082a60.728 60.728 0 0 1-60.803-60.747V440.33a60.728 60.728 0 0 1 60.728-60.728h667.46a60.709 60.709 0 0 1 60.709 60.728z" />
    </svg>
  );
}

export function QuickLinkSection() {
  const SignPosts = [
    {
      href: "https://github.com/PaiJi",
      label: "GitHub",
      primaryColor: "#000000",
      icon: <FaGithubSquare />,
    },
    {
      href: "https://twitter.com/jipairamen",
      label: "Twitter",
      primaryColor: "#1DA1F2",
      icon: <FaTwitterSquare />,
    },
    // {
    //   href: "https://acg.mn/@jipai",
    //   label: "Mastodon",
    //   primaryColor: "#6364FF",
    //   icon: <FaMastodon />,
    // },
    {
      href: "https://www.instagram.com/jipai16/",
      label: "Instagram",
      primaryColor: "#E1306C",
      icon: <FaInstagramSquare />,
    },
    {
      href: "https://trakt.tv/users/jipai",
      label: "Trakt",
      primaryColor: "#d62b20",
      icon: <SiTrakt />,
    },
    {
      href: "https://bgm.tv/user/338144",
      label: "Bangumi",
      primaryColor: "#F09199",
      icon: <BangumiIcon />,
    },
  ];

  return (
    <>
      {SignPosts.map(({ href, label, primaryColor, icon }) => (
        <QuickLink
          key={href}
          href={href}
          label={label}
          primaryColor={primaryColor}
          icon={icon}
        />
      ))}
    </>
  );
}
