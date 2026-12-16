const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * One line of inline Markdown as HTML: `**bold**` and `[links](/path/)` only, everything else escaped.
 * For short copy kept in props, e.g. the ContactCta text. Links must be site paths or https URLs.
 */
export const inlineMarkdown = (text: string) =>
  escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)/g, '<a href="$2">$1</a>');
