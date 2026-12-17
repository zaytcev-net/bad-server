import sanitizeHtml from 'sanitize-html'

export default function sanitizeComment(comment: string): string {
    return sanitizeHtml(comment, {
        allowedTags: [
            'p',
            'br',
            'b',
            'strong',
            'i',
            'em',
            'u',
            's',
            'ul',
            'ol',
            'li',
        ],
        allowedAttributes: {},
        disallowedTagsMode: 'discard',
    })
}
