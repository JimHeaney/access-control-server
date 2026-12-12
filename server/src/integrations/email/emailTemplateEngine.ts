/** Value for a {{variable}}: plain text, or separate text/html forms when the value is a block (e.g. a list) */
export type TemplateValue = string | { text: string, html: string };
export type TemplateValues = Record<string, TemplateValue>;

export function escapeHtml(s: string): string {
    return s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

const VARIABLE = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g;

/** Names of the {{variables}} used in a piece of template text */
export function findVariables(source: string): string[] {
    return Array.from(new Set(Array.from(source.matchAll(VARIABLE), (m) => m[1])));
}

/** Variables used in the source that are not in the allowed list */
export function findUnknownVariables(source: string, allowed: string[]): string[] {
    return findVariables(source).filter((v) => !allowed.includes(v));
}

function safeUrl(url: string): string | null {
    const trimmed = url.trim();
    // Variables may stand in for the whole url, they are filled in after rendering
    if (/^\{\{\s*[A-Za-z_][A-Za-z0-9_]*\s*\}\}$/.test(trimmed)) return trimmed;
    return /^(https?:\/\/|mailto:)/i.test(trimmed) ? trimmed : null;
}

function renderInline(raw: string): string {
    // Pull images and links out first so their urls are not touched by emphasis handling
    const stash: string[] = [];
    const keep = (html: string) => `\u0000${stash.push(html) - 1}\u0000`;

    let text = raw;
    text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt: string, url: string) => {
        const safe = safeUrl(url);
        if (!safe) return keep(escapeHtml(alt));
        return keep(`<img src="${escapeHtml(safe)}" alt="${escapeHtml(alt)}" style="max-width:100%;height:auto;">`);
    });
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) => {
        const safe = safeUrl(url);
        const inner = renderEmphasis(escapeHtml(label));
        if (!safe) return keep(inner);
        return keep(`<a href="${escapeHtml(safe)}">${inner}</a>`);
    });

    text = renderEmphasis(escapeHtml(text));
    return text.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => stash[Number(i)]);
}

function renderEmphasis(escaped: string): string {
    return escaped
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>");
}

/**
 * Small, safe markdown subset: headings, paragraphs, bold/italic/code, links, images,
 * bullet/numbered lists, block quotes and horizontal rules. Raw HTML is always escaped.
 */
export function renderMarkdown(source: string): string {
    const lines = source.replace(/\r\n?/g, "\n").split("\n");
    const out: string[] = [];
    let paragraph: string[] = [];
    let list = null as { tag: "ul" | "ol", items: string[] } | null;
    let quote: string[] = [];

    const flushParagraph = () => {
        if (paragraph.length === 0) return;
        const joined = paragraph.join("\n");
        paragraph = [];
        // A paragraph that is only a variable may become a block, so it is left unwrapped
        if (/^\{\{\s*[A-Za-z_][A-Za-z0-9_]*\s*\}\}$/.test(joined.trim())) {
            out.push(`<div>${joined.trim()}</div>`);
        } else {
            out.push(`<p>${renderInline(joined).replace(/\n/g, "<br>\n")}</p>`);
        }
    };
    const flushList = () => {
        if (!list) return;
        out.push(`<${list.tag}>${list.items.map((i) => `<li>${renderInline(i)}</li>`).join("")}</${list.tag}>`);
        list = null;
    };
    const flushQuote = () => {
        if (quote.length === 0) return;
        out.push(`<blockquote>${renderInline(quote.join("\n")).replace(/\n/g, "<br>\n")}</blockquote>`);
        quote = [];
    };
    const flushAll = () => { flushParagraph(); flushList(); flushQuote(); };

    for (const line of lines) {
        let m: RegExpMatchArray | null;
        if (line.trim() === "") {
            flushAll();
        } else if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
            flushAll();
            out.push(`<h${m[1].length}>${renderInline(m[2])}</h${m[1].length}>`);
        } else if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
            flushAll();
            out.push("<hr>");
        } else if ((m = line.match(/^\s*[-*]\s+(.*)$/))) {
            flushParagraph(); flushQuote();
            if (list?.tag !== "ul") { flushList(); list = { tag: "ul", items: [] }; }
            list.items.push(m[1]);
        } else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
            flushParagraph(); flushQuote();
            if (list?.tag !== "ol") { flushList(); list = { tag: "ol", items: [] }; }
            list.items.push(m[1]);
        } else if ((m = line.match(/^>\s?(.*)$/))) {
            flushParagraph(); flushList();
            quote.push(m[1]);
        } else {
            flushList(); flushQuote();
            paragraph.push(line);
        }
    }
    flushAll();
    return out.join("\n");
}

function substitute(source: string, values: TemplateValues, mode: "text" | "html"): string {
    return source.replace(VARIABLE, (whole, name: string) => {
        const value = values[name];
        if (value === undefined) return whole;
        if (typeof value === "string") return mode === "html" ? escapeHtml(value) : value;
        return mode === "html" ? value.html : value.text;
    });
}

const WRAPPER_STYLE = `
<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Roboto:300,400,500,700&display=swap" />
<style>
    body {
        font-family: 'Courier New', Courier, monospace;
        padding: 1%;
        text-align: center;
    }
    @media (prefers-color-scheme: dark) {
        body {
            background-color: black;
            color: white;
        }
    }
    .email-body{
        margin: 0px auto;
        width: 90%;
    }
    .email-body img { max-width: 100%; }
</style>`;

export type RenderedEmail = { subject: string, text: string, html: string };

/** Fills a subject/body template (body is markdown) with values, producing the final email */
export function renderEmailTemplate(template: { subject: string, body: string }, values: TemplateValues): RenderedEmail {
    // Values are inserted after the markdown is rendered so they can never inject markup
    const html = `${WRAPPER_STYLE}\n<div class="email-body">\n${substitute(renderMarkdown(template.body), values, "html")}\n</div>\n`;
    return {
        subject: substitute(template.subject, values, "text").replace(/\s*\n\s*/g, " ").trim(),
        text: substitute(template.body, values, "text"),
        html,
    };
}
