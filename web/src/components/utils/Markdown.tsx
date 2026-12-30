import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { cn } from '@heroui/react';

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  content: string;
}

const Markdown = ({ content, className }: Props) => {
  const html = DOMPurify.sanitize(marked.parse(content, { async: false }));

  // Tailwind resets these elements, so give Markdown its basic formatting back.
  return (
    <div
      dangerouslySetInnerHTML={{ __html: html }}
      className={cn(
        'break-words [&_a]:text-accent [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:ps-4 [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:ps-4',
        className
      )}
    />
  );
};

export default Markdown;
