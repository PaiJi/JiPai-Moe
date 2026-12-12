import rss from "@astrojs/rss";
import { SITE_TITLE, SITE_DESCRIPTION } from "../consts";
import { getAllPost, getPostUrl } from "@utils/post";

export async function GET(context) {
  const posts = await getAllPost();
  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    site: context.site,
    stylesheet: "/rss/styles.xsl",
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      link: `${getPostUrl(post.data.permalink)}/`,
    })),
  });
}
