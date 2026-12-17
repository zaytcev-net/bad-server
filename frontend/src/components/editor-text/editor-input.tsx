import {
    ContentEditableEvent,
    createButton,
    Editor,
    EditorProvider,
    Toolbar,
} from 'react-simple-wysiwyg'
import './editor-input.scss'

type EditorInputProps = {
    value: string
    onChange: (value: string) => void
}

function validateLink(value: string): string | null {
    try {
        const url = new URL(value.trim())

        if (url.protocol !== 'https:' && url.protocol !== 'http:') {
            return null
        }

        return url.href
    } catch {
        return null
    }
}

export default function EditorInput({ onChange, value }: EditorInputProps) {
    function handleChangeElement(e: ContentEditableEvent) {
        onChange(e.target.value)
    }

    const BtnLinkCustom = createButton(
        'Вставить ссылку',
        '🔗',
        ({ $selection }) => {
            if ($selection?.nodeName === 'A') {
                document.execCommand('unlink')
                return
            }

            const input = prompt('Введите URL (http:// или https://)', '')

            if (!input) return

            const safeUrl = validateLink(input)

            if (!safeUrl) {
                alert('Допустимы только ссылки с http:// или https://')
                return
            }

            document.execCommand('createLink', false, safeUrl)
        }
    )

    return (
        <div className='customEditor'>
            <EditorProvider>
                <Editor value={value} onChange={handleChangeElement}>
                    <Toolbar>
                        <span className='rsw-link-title'>
                            Вставить ссылку <BtnLinkCustom />
                        </span>
                    </Toolbar>
                </Editor>
            </EditorProvider>
        </div>
    )
}
