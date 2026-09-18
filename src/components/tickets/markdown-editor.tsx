'use client';

import { useEffect, useRef } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    Bold,
    Braces,
    Code2,
    Heading2,
    Italic,
    List,
    ListChecks,
    ListOrdered,
    Quote,
    Redo2,
    Strikethrough,
    Undo2,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface MarkdownEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    minHeight?: string;
    compact?: boolean;
    disabled?: boolean;
    autoFocus?: boolean;
    onModEnter?: () => void;
    className?: string;
}

interface ToolbarAction {
    label: string;
    icon: React.ElementType;
    active?: boolean;
    disabled?: boolean;
    run: () => void;
}

function ToolbarButton({ action }: { action: ToolbarAction }) {
    const Icon = action.icon;

    return (
        <Button
            type="button"
            variant={action.active ? 'secondary' : 'ghost'}
            size="icon"
            className="h-7 w-7 rounded-md"
            aria-label={action.label}
            title={action.label}
            disabled={action.disabled}
            onMouseDown={(event) => {
                event.preventDefault();
                action.run();
            }}
        >
            <Icon className="h-3.5 w-3.5" />
        </Button>
    );
}

export function MarkdownEditor({
    value,
    onChange,
    placeholder = 'Scrivi usando Markdown…',
    minHeight = 'min-h-52',
    compact = false,
    disabled = false,
    autoFocus = false,
    onModEnter,
    className,
}: MarkdownEditorProps) {
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    const editor = useEditor({
        immediatelyRender: false,
        editable: !disabled,
        autofocus: autoFocus ? 'end' : false,
        content: value,
        contentType: 'markdown',
        extensions: [
            StarterKit.configure({
                link: {
                    openOnClick: false,
                    autolink: true,
                    defaultProtocol: 'https',
                },
            }),
            TaskList,
            TaskItem.configure({ nested: true }),
            Placeholder.configure({ placeholder }),
            Markdown.configure({
                markedOptions: {
                    gfm: true,
                    breaks: true,
                },
            }),
        ],
        editorProps: {
            attributes: {
                class: cn(
                    minHeight,
                    'px-3 py-2.5 text-sm leading-6 outline-none',
                    '[&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0',
                    '[&_h1]:mb-3 [&_h1]:mt-5 [&_h1]:text-2xl [&_h1]:font-bold',
                    '[&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold',
                    '[&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-semibold',
                    '[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6',
                    '[&_li]:my-0.5 [&_li_p]:my-0',
                    '[&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-primary/35 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground',
                    '[&_code]:rounded [&_code]:bg-secondary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.88em]',
                    '[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-950 [&_pre]:p-3 [&_pre]:text-slate-100',
                    '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_hr]:my-4 [&_hr]:border-border',
                    '[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4',
                    '[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0',
                    '[&_ul[data-type=taskList]_li]:flex [&_ul[data-type=taskList]_li]:items-start [&_ul[data-type=taskList]_li]:gap-2',
                    '[&_ul[data-type=taskList]_label]:mt-1 [&_ul[data-type=taskList]_div]:flex-1',
                    '[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left',
                    '[&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-muted-foreground/60',
                    '[&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]'
                ),
            },
        },
        onUpdate: ({ editor: currentEditor }) => {
            onChangeRef.current(currentEditor.getMarkdown());
        },
    });

    useEffect(() => {
        if (!editor) return;
        editor.setEditable(!disabled);
    }, [disabled, editor]);

    useEffect(() => {
        if (!editor || editor.getMarkdown() === value) return;
        editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false });
    }, [editor, value]);

    const editorState = useEditorState({
        editor,
        selector: ({ editor: currentEditor }) => ({
            bold: currentEditor?.isActive('bold') ?? false,
            italic: currentEditor?.isActive('italic') ?? false,
            strike: currentEditor?.isActive('strike') ?? false,
            code: currentEditor?.isActive('code') ?? false,
            heading: currentEditor?.isActive('heading', { level: 2 }) ?? false,
            bulletList: currentEditor?.isActive('bulletList') ?? false,
            orderedList: currentEditor?.isActive('orderedList') ?? false,
            taskList: currentEditor?.isActive('taskList') ?? false,
            blockquote: currentEditor?.isActive('blockquote') ?? false,
            codeBlock: currentEditor?.isActive('codeBlock') ?? false,
            canUndo: currentEditor?.can().undo() ?? false,
            canRedo: currentEditor?.can().redo() ?? false,
        }),
    });

    if (!editor) {
        return <div className={cn('animate-pulse rounded-lg border bg-secondary/30', minHeight, className)} />;
    }

    const actions: ToolbarAction[] = [
        { label: 'Grassetto', icon: Bold, active: editorState?.bold, run: () => editor.chain().focus().toggleBold().run() },
        { label: 'Corsivo', icon: Italic, active: editorState?.italic, run: () => editor.chain().focus().toggleItalic().run() },
        { label: 'Barrato', icon: Strikethrough, active: editorState?.strike, run: () => editor.chain().focus().toggleStrike().run() },
        { label: 'Codice inline', icon: Code2, active: editorState?.code, run: () => editor.chain().focus().toggleCode().run() },
        { label: 'Titolo', icon: Heading2, active: editorState?.heading, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
        { label: 'Elenco puntato', icon: List, active: editorState?.bulletList, run: () => editor.chain().focus().toggleBulletList().run() },
        { label: 'Elenco numerato', icon: ListOrdered, active: editorState?.orderedList, run: () => editor.chain().focus().toggleOrderedList().run() },
        { label: 'Checklist', icon: ListChecks, active: editorState?.taskList, run: () => editor.chain().focus().toggleTaskList().run() },
        { label: 'Citazione', icon: Quote, active: editorState?.blockquote, run: () => editor.chain().focus().toggleBlockquote().run() },
        { label: 'Blocco di codice', icon: Braces, active: editorState?.codeBlock, run: () => editor.chain().focus().toggleCodeBlock().run() },
    ];

    return (
        <div
            className={cn(
                'overflow-hidden rounded-xl border bg-background transition-shadow focus-within:border-primary/45 focus-within:shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]',
                disabled && 'bg-muted/30 opacity-70',
                className
            )}
            onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && onModEnter) {
                    event.preventDefault();
                    onModEnter();
                }
            }}
        >
            {!disabled && (
                <div className="flex min-h-9 flex-wrap items-center gap-0.5 border-b bg-secondary/25 px-1.5 py-1">
                    {actions.map((action) => <ToolbarButton key={action.label} action={action} />)}
                    <span className="mx-1 h-4 w-px bg-border" />
                    <ToolbarButton
                        action={{
                            label: 'Annulla',
                            icon: Undo2,
                            disabled: !editorState?.canUndo,
                            run: () => editor.chain().focus().undo().run(),
                        }}
                    />
                    <ToolbarButton
                        action={{
                            label: 'Ripeti',
                            icon: Redo2,
                            disabled: !editorState?.canRedo,
                            run: () => editor.chain().focus().redo().run(),
                        }}
                    />
                    {!compact && (
                        <span className="ml-auto hidden pr-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground sm:inline">
                            Markdown live
                        </span>
                    )}
                </div>
            )}
            <EditorContent editor={editor} />
        </div>
    );
}

export function MarkdownContent({ content, className }: { content: string; className?: string }) {
    if (!content.trim()) {
        return <p className={cn('text-sm italic text-muted-foreground/60', className)}>Nessun contenuto</p>;
    }

    return (
        <div className={cn(
            'text-sm leading-6 text-foreground',
            '[&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4',
            '[&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-primary/35 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground',
            '[&_code]:rounded [&_code]:bg-secondary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.88em]',
            '[&_h1]:mb-3 [&_h1]:mt-5 [&_h1]:text-2xl [&_h1]:font-bold',
            '[&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold',
            '[&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-semibold',
            '[&_hr]:my-4 [&_hr]:border-border [&_li]:ml-5 [&_ol]:my-2 [&_ol]:list-decimal',
            '[&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0',
            '[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-950 [&_pre]:p-3 [&_pre]:text-slate-100',
            '[&_pre_code]:bg-transparent [&_pre_code]:p-0',
            '[&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:p-2',
            '[&_th]:border [&_th]:border-border [&_th]:bg-secondary [&_th]:p-2 [&_th]:text-left [&_ul]:my-2 [&_ul]:list-disc',
            className
        )}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    a: ({ ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}
