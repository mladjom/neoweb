import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { buildMarkdownImageVariantMap } from '@/lib/media/markdown-images';

type MarkdownProps = {
  content: string;
};

// Matches the content column width (--content-measure) in site.css.
const IMAGE_SIZES = '(max-width: 704px) 100vw, 704px';

export default async function Markdown({
  content,
}: MarkdownProps) {
  const imageVariants = await buildMarkdownImageVariantMap(content);

  return (
    <div className="content-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ src, alt }) => {
            const variant =
              typeof src === 'string'
                ? imageVariants.get(src)
                : undefined;

            if (!variant) {
              // eslint-disable-next-line @next/next/no-img-element
              return <img src={src} alt={alt ?? ''} loading="lazy" />;
            }

            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={src}
                srcSet={variant.srcSet}
                sizes={IMAGE_SIZES}
                width={variant.width}
                height={variant.height}
                alt={alt ?? ''}
                loading="lazy"
              />
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}