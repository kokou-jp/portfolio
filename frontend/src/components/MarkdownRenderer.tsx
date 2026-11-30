import { isValidElement, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import { slugify } from '@/lib/utils';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function textFrom(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(textFrom).join('');
  if (isValidElement<{ children?: ReactNode }>(children)) return textFrom(children.props.children);
  return '';
}

export default function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  return (
    <div className={className}>
      <ReactMarkdown
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: ({ node: _node, children, ...props }) => (
            <h1 id={slugify(textFrom(children))} {...props}>{children}</h1>
          ),
          h2: ({ node: _node, children, ...props }) => (
            <h2 id={slugify(textFrom(children))} {...props}>{children}</h2>
          ),
          h3: ({ node: _node, children, ...props }) => (
            <h3 id={slugify(textFrom(children))} {...props}>{children}</h3>
          ),
          h4: ({ node: _node, children, ...props }) => (
            <h4 id={slugify(textFrom(children))} {...props}>{children}</h4>
          ),
          p: ({ node: _node, ...props }) => <p {...props} />,
          ul: ({ node: _node, ...props }) => <ul {...props} />,
          ol: ({ node: _node, ...props }) => <ol {...props} />,
          li: ({ node: _node, ...props }) => <li {...props} />,
          a: ({ node: _node, href, children, ...props }) => (
            <a
              href={href}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
              {...props}
            >
              {children}
            </a>
          ),
          // react-markdown v10 ne transmet plus `inline` : les blocs rehype-highlight
          // portent `hljs`/`language-*`, les autres sont du code en ligne.
          code: ({ node: _node, children, className: codeClass, ...props }) => {
            const isBlock = /(^|\s)(hljs|language-)/.test(codeClass ?? '');
            return (
              <code className={isBlock ? codeClass : undefined} {...props}>
                {children}
              </code>
            );
          },
          pre: ({ node: _node, ...props }) => <pre {...props} />,
          blockquote: ({ node: _node, ...props }) => <blockquote {...props} />,
          img: ({ node: _node, ...props }) => (
            <img {...props} alt={props.alt || ''} loading="lazy" />
          ),
          table: ({ node: _node, children, ...props }) => (
            <div className="my-5 overflow-x-auto rounded-lg border">
              <table {...props}>{children}</table>
            </div>
          ),
          th: ({ node: _node, ...props }) => <th {...props} />,
          td: ({ node: _node, ...props }) => <td {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
