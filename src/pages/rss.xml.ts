import rss from "@astrojs/rss";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { getCollection, render } from "astro:content";
import { getPath } from "@/utils/getPath";
import getSortedPosts from "@/utils/getSortedPosts";
import { SITE } from "@/config";

/** Feed readers show posts outside the site: use absolute links and drop syntax highlighting markup */
const toFeedHtml = (html: string, postUrl: string) =>
  html
    .replace(/<pre[^>]*>/g, "<pre>")
    .replace(/<\/?span[^>]*>/g, "")
    .replace(/(href|src)="(\/(?!\/)|#)/g, (_, attribute, start) => {
      const base = start === "#" ? postUrl : new URL(SITE.website).origin;
      return `${attribute}="${base}${start}`;
    });

export async function GET() {
  const posts = await getCollection("blog");
  const container = await AstroContainer.create();

  const items = await Promise.all(
    getSortedPosts(posts).map(async post => {
      const { data, id, filePath } = post;
      const link = getPath(id, filePath);
      const { Content } = await render(post);
      const html = await container.renderToString(Content);

      return {
        link,
        title: data.title,
        description: data.description,
        pubDate: new Date(data.modDatetime ?? data.pubDatetime),
        content: toFeedHtml(html, new URL(`${link}/`, SITE.website).href),
      };
    })
  );

  return rss({
    title: SITE.title,
    description: SITE.desc,
    site: SITE.website,
    items,
  });
}
