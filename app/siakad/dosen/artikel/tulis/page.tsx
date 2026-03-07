'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '../../../contexts/AuthContext';
import {
    getDosenByNidn,
    getCategories,
    createArticle,
    updateArticle,
    getArticleBySlug,
    uploadFile,
    getStrapiMediaUrl
} from '../../../lib/api';
import { showToast } from '../../../components/Toast';
import {
    ArrowLeft,
    Save,
    Image as ImageIcon,
    Type,
    AlignLeft,
    Tag as TagIcon,
    Loader2,
    Eye,
    Send,
    AlertCircle,
    Bold,
    Italic,
    Underline,
    List,
    ListOrdered,
    Link as LinkIcon,
    Quote as QuoteIcon,
    Type as TypeIcon,
    Heading1,
    Heading2,
    Heading3,
    Code,
    Languages,
    Undo2,
    Redo2,
    AlignCenter,
    AlignRight,
    Minus,
    Eraser,
    Highlighter
} from 'lucide-react';
import Link from 'next/link';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function TulisArtikelPage() {
    const { user, token } = useAuth();
    const router = useRouter();
    const params = useParams();
    const isEdit = !!params.slug;

    const [dosen, setDosen] = useState<any>(null);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [coverImage, setCoverImage] = useState<string>('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [status, setStatus] = useState<'draft' | 'published'>('draft');
    const [articleId, setArticleId] = useState<string | number | null>(null);
    const [previewMode, setPreviewMode] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        async function init() {
            if (!token || !user?.username) return;

            try {
                const [d, cats] = await Promise.all([
                    getDosenByNidn(user.username, token),
                    getCategories(token)
                ]);

                setDosen(d);
                setCategories(cats.data || []);

                if (isEdit) {
                    const article = await getArticleBySlug(params.slug as string, token);
                    if (article) {
                        setArticleId(article.documentId);
                        setTitle(article.title || '');
                        setContent(article.content || '');
                        setSelectedCategories(article.categories?.map((c: any) => c.documentId) || []);
                        setCoverImage(article.coverImage || '');
                        setStatus(article.publishedAt ? 'published' : 'draft');
                    }
                }
            } catch (err) {
                showToast('Gagal memuat data', 'error');
            } finally {
                setLoading(false);
            }
        }
        init();
    }, [token, user?.username, isEdit, params.slug]);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setCoverImage(reader.result as string);
        };
        reader.readAsDataURL(file);
        setImageFile(file);
    };

    const generateSlug = (text: string) => {
        return text
            .toLowerCase()
            .replace(/[^\w ]+/g, '')
            .replace(/ +/g, '-');
    };

    const handleSubmit = async (e: React.FormEvent, targetStatus?: 'draft' | 'published') => {
        e.preventDefault();
        if (!dosen || !token) return;

        if (!title.trim()) {
            showToast('Judul wajib diisi', 'error');
            return;
        }

        setSubmitting(true);
        try {
            let finalCoverImage = coverImage;
            if (imageFile) {
                const up = await uploadFile(imageFile, token);
                finalCoverImage = up.url;
            }

            const slug = generateSlug(title);

            const articleData = {
                title,
                slug,
                content,
                author: `dosen:${dosen.nidn}`,
                categories: selectedCategories,
                coverImage: finalCoverImage,
                publishedAt: (targetStatus || status) === 'published' ? new Date().toISOString() : null
            };

            if (isEdit && articleId) {
                // Return to simple array for categories as it works for create in Strapi 5
                console.log('Updating article with payload:', articleData);
                await updateArticle(articleId, token, articleData);
                showToast('Artikel berhasil diperbarui', 'success');
            } else {
                await createArticle(token, articleData);
                showToast('Artikel berhasil dibuat', 'success');
            }

            router.push('/siakad/dosen/artikel');
        } catch (error: any) {
            showToast(error.message || 'Gagal menyimpan artikel', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const editorRef = useRef<HTMLDivElement>(null);

    // Sync content state with editor div
    const handleEditorChange = () => {
        if (editorRef.current) {
            setContent(editorRef.current.innerHTML);
        }
    };

    const execCommand = (command: string, value?: string) => {
        if (editorRef.current) {
            editorRef.current.focus();
        }
        document.execCommand(command, false, value);
        handleEditorChange();
    };

    // Helper for heading and other block formats with toggle support
    const applyBlockFormat = (tag: string) => {
        if (editorRef.current) {
            editorRef.current.focus();
        }

        // Get the current block element at the selection
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;

        let parentNode = selection.anchorNode as Node | null;
        while (parentNode && parentNode !== editorRef.current) {
            if (parentNode.nodeName.toLowerCase() === tag.toLowerCase()) {
                // If already this tag, toggle back to paragraph
                document.execCommand('formatBlock', false, 'p');
                handleEditorChange();
                return;
            }
            parentNode = parentNode.parentNode;
        }

        // Otherwise apply the format
        document.execCommand('formatBlock', false, tag);
        handleEditorChange();
    };

    const insertLink = () => {
        const url = prompt('Masukkan URL:');
        if (url) {
            execCommand('createLink', url);
        }
    };

    const contentImageInputRef = useRef<HTMLInputElement>(null);

    const handleContentImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !token) return;

        try {
            showToast('Mengunggah gambar...', 'success');
            const up = await uploadFile(file, token);
            const imageUrl = up.url.startsWith('http') ? up.url : `${STRAPI_URL}${up.url}`;

            if (editorRef.current) {
                editorRef.current.focus();
                // Wrap image in a figure for better compatibility with Strapi (CKEditor)
                const imageHtml = `
                    <p><br></p>
                    <figure class="image">
                        <img src="${imageUrl}" alt="Gambar Artikel" style="max-width: 100%; border-radius: 12px; margin: 10px auto; display: block;">
                    </figure>
                    <p><br></p>
                `;
                document.execCommand('insertHTML', false, imageHtml);
                handleEditorChange();
            }
        } catch (error) {
            showToast('Gagal mengunggah gambar', 'error');
        }
    };

    const triggerImageUpload = () => {
        contentImageInputRef.current?.click();
    };

    // Initial content load for editor when mounting or switching back from preview
    useEffect(() => {
        if (!loading && !previewMode && editorRef.current) {
            const timer = setTimeout(() => {
                if (editorRef.current && editorRef.current.innerHTML !== content) {
                    // Ensure content has at least a paragraph if empty to help browser commands
                    const safeContent = content || '<p><br></p>';
                    editorRef.current.innerHTML = safeContent;
                }
            }, 50);
            return () => clearTimeout(timer);
        }
    }, [loading, previewMode]);



    const insertHorizontalRule = () => {
        execCommand('insertHorizontalRule');
    };

    const clearFormatting = () => {
        execCommand('removeFormat');
        // Also resets block formatting
        document.execCommand('formatBlock', false, 'p');
        handleEditorChange();
    };

    // Keyboard Shortcuts Handler
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key.toLowerCase()) {
                case 'b':
                    e.preventDefault();
                    execCommand('bold');
                    break;
                case 'i':
                    e.preventDefault();
                    execCommand('italic');
                    break;
                case 'u':
                    e.preventDefault();
                    execCommand('underline');
                    break;
                case 'z':
                    e.preventDefault();
                    if (e.shiftKey) {
                        execCommand('redo');
                    } else {
                        execCommand('undo');
                    }
                    break;
                case 'y':
                    e.preventDefault();
                    execCommand('redo');
                    break;
            }
        }
    };

    return (
        <div className="min-h-screen pb-20">
            <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link
                        href="/siakad/dosen/artikel"
                        className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit Artikel' : 'Tulis Artikel Baru'}</h1>
                        <p className="text-slate-500 text-sm">Bagikan pengetahuan Anda kepada komunitas.</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={(e) => handleSubmit(e, 'draft')}
                        disabled={submitting}
                        className="px-5 py-2.5 border border-slate-200 bg-white text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-all flex items-center gap-2"
                    >
                        {submitting && status === 'draft' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Save Draft
                    </button>
                    <button
                        onClick={(e) => handleSubmit(e, 'published')}
                        disabled={submitting}
                        className="px-5 py-2.5 bg-teal-500 text-white rounded-xl font-bold hover:bg-teal-600 shadow-lg shadow-teal-500/25 transition-all flex items-center gap-2"
                    >
                        {submitting && status === 'published' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                        {isEdit ? 'Update Article' : 'Publish Now'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <div className="space-y-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                    <Type className="h-3 w-3" /> Judul Artikel
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Masukkan judul yang menarik..."
                                    className="w-full px-0 py-2 border-0 border-b-2 border-slate-100 focus:border-teal-500 text-2xl font-bold text-slate-900 outline-none transition-all placeholder:text-slate-200"
                                />
                                {title && (
                                    <p className="text-[10px] text-slate-400 mt-2 font-mono">
                                        Slug: <span className="text-teal-600">/blog/{generateSlug(title)}</span>
                                    </p>
                                )}
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                        <AlignLeft className="h-3 w-3" /> Konten Utama
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setPreviewMode(!previewMode)}
                                        className={`text-xs font-bold px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${previewMode ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                                    >
                                        <Eye className="h-3 w-3" />
                                        {previewMode ? 'Edit Mode' : 'Live Preview'}
                                    </button>
                                </div>

                                {!previewMode ? (
                                    <div className="space-y-4">
                                        {/* Toolbar */}
                                        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 p-1.5 bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                                            {/* Undo/Redo */}
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('undo'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Undo (Ctrl+Z)">
                                                <Undo2 className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('redo'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Redo (Ctrl+Y)">
                                                <Redo2 className="h-4 w-4" />
                                            </button>
                                            <div className="w-px h-4 bg-slate-200 mx-1" />

                                            {/* Basic Formatting */}
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('bold'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Bold (Ctrl+B)">
                                                <Bold className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('italic'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Italic (Ctrl+I)">
                                                <Italic className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('underline'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Underline (Ctrl+U)">
                                                <Underline className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('hiliteColor', 'yellow'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Highlight">
                                                <Highlighter className="h-4 w-4" />
                                            </button>
                                            <div className="w-px h-4 bg-slate-200 mx-1" />

                                            {/* Headings */}
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); applyBlockFormat('h2'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Heading 1">
                                                <Heading1 className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); applyBlockFormat('h3'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Heading 2">
                                                <Heading2 className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); applyBlockFormat('h4'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Heading 3">
                                                <Heading3 className="h-4 w-4" />
                                            </button>
                                            <div className="w-px h-4 bg-slate-200 mx-1" />

                                            {/* Alignment */}
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('justifyLeft'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Align Left">
                                                <AlignLeft className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('justifyCenter'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Align Center">
                                                <AlignCenter className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('justifyRight'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Align Right">
                                                <AlignRight className="h-4 w-4" />
                                            </button>
                                            <div className="w-px h-4 bg-slate-200 mx-1" />

                                            {/* Lists & Extra */}
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('insertUnorderedList'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Bullet List">
                                                <List className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); execCommand('insertOrderedList'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Numbered List">
                                                <ListOrdered className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); insertHorizontalRule(); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Horizontal Line">
                                                <Minus className="h-4 w-4" />
                                            </button>
                                            <div className="w-px h-4 bg-slate-200 mx-1" />

                                            {/* Block & Link */}
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); applyBlockFormat('blockquote'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Quote">
                                                <QuoteIcon className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); applyBlockFormat('pre'); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Code Block">
                                                <Code className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); insertLink(); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Insert Link">
                                                <LinkIcon className="h-4 w-4" />
                                            </button>
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); triggerImageUpload(); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-teal-600 transition-all" title="Insert Image">
                                                <ImageIcon className="h-4 w-4" />
                                            </button>
                                            <input
                                                type="file"
                                                ref={contentImageInputRef}
                                                className="hidden"
                                                accept="image/*"
                                                onChange={handleContentImageUpload}
                                            />
                                            <div className="w-px h-4 bg-slate-200 mx-1" />

                                            {/* Clear */}
                                            <button type="button" onMouseDown={(e) => { e.preventDefault(); clearFormatting(); }} className="p-2 rounded-lg hover:bg-slate-100 hover:text-red-500 transition-all text-slate-400" title="Clear All Formatting">
                                                <Eraser className="h-4 w-4" />
                                            </button>
                                        </div>

                                        {/* Rich Text Editor */}
                                        <div
                                            ref={editorRef}
                                            contentEditable
                                            onInput={handleEditorChange}
                                            onBlur={handleEditorChange}
                                            onKeyDown={handleKeyDown}
                                            onClick={(e) => {
                                                const target = e.target as HTMLElement;
                                                if (target.tagName === 'IMG' || target.tagName === 'FIGURE') {
                                                    const selection = window.getSelection();
                                                    const range = document.createRange();
                                                    range.selectNode(target);
                                                    selection?.removeAllRanges();
                                                    selection?.addRange(range);
                                                }
                                            }}
                                            className="w-full px-6 py-6 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-teal-500/20 focus:bg-white outline-none transition-all font-serif text-lg leading-relaxed text-slate-700 min-h-[500px] prose prose-teal max-w-none before:content-[attr(data-placeholder)] before:text-slate-400 before:italic empty:before:block before:hidden [&_ul]:list-disc [&_ul]:ml-6 [&_ol]:list-decimal [&_ol]:ml-6 [&_li]:pl-1 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-4 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-3 [&_h4]:text-lg [&_h4]:font-bold [&_h4]:mt-2 [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-4 [&_pre]:bg-slate-800 [&_pre]:text-slate-100 [&_pre]:p-4 [&_pre]:rounded-lg [&_pre]:font-mono [&_pre]:text-sm [&_img]:rounded-xl [&_img]:shadow-lg [&_img]:my-6 [&_img]:mx-auto [&_img]:max-w-full [&_img]:cursor-pointer [&_img]:min-h-[50px] [&_img]:bg-slate-200/50 [&_figure]:cursor-pointer"
                                            data-placeholder="Mulai menulis artikel Anda yang luar biasa..."
                                        />
                                    </div>
                                ) : (
                                    <div className="w-full p-8 rounded-xl bg-slate-50 border border-slate-100 min-h-[400px]">
                                        <article className="prose prose-teal max-w-none prose-slate">
                                            {content ? (
                                                <div dangerouslySetInnerHTML={{ __html: content }} />
                                            ) : (
                                                <p className="text-slate-400 italic">Belum ada konten untuk dipratinjau.</p>
                                            )}
                                        </article>
                                    </div>
                                )}
                                <div className="flex items-center justify-between mt-2">
                                    <p className="text-[10px] text-slate-400 italic">
                                        * Mendukung format teks biasa atau tag HTML dasar.
                                    </p>
                                    <p className="text-[10px] text-slate-400 font-mono">
                                        {content.length} Karakter
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar Settings */}
                <div className="space-y-6">
                    {/* Cover Image */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <ImageIcon className="h-3 w-3" /> Cover Image
                        </label>

                        <div className="relative aspect-video rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 overflow-hidden group">
                            {coverImage ? (
                                <>
                                    <img
                                        src={coverImage.startsWith('data:') ? coverImage : getStrapiMediaUrl(coverImage)}
                                        alt="Preview"
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <label className="px-4 py-2 bg-white text-slate-900 rounded-lg font-bold text-sm cursor-pointer hover:bg-slate-100 transition-all">
                                            Ganti Gambar
                                            <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                        </label>
                                    </div>
                                </>
                            ) : (
                                <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-100 transition-all">
                                    <ImageIcon className="h-10 w-10 text-slate-300 mb-2" />
                                    <span className="text-xs font-bold text-slate-400">Pilih Gambar Sampul</span>
                                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                </label>
                            )}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-3 italic text-center">
                            Rekomendasi ukuran: 1200 x 630 px (Aspek 16:9)
                        </p>
                    </div>

                    {/* Categories */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <TagIcon className="h-3 w-3" /> Kategori
                        </label>

                        <div className="flex flex-wrap gap-2">
                            {categories.map((cat) => {
                                const isSelected = selectedCategories.includes(cat.documentId);
                                return (
                                    <button
                                        key={cat.documentId}
                                        onClick={() => {
                                            setSelectedCategories(prev =>
                                                isSelected ? prev.filter(id => id !== cat.documentId) : [...prev, cat.documentId]
                                            );
                                        }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${isSelected
                                            ? 'bg-teal-500 border-teal-500 text-white shadow-md shadow-teal-500/20'
                                            : 'bg-white border-slate-200 text-slate-600 hover:border-teal-200 hover:text-teal-600'
                                            }`}
                                    >
                                        {cat.name}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Tips */}
                    <div className="bg-teal-50 rounded-2xl border border-teal-100 p-6">
                        <h4 className="flex items-center gap-2 text-teal-700 font-bold text-sm mb-3">
                            <AlertCircle className="h-4 w-4" /> Tips Menulis
                        </h4>
                        <ul className="text-xs text-teal-600/80 space-y-2 leading-relaxed italic">
                            <li>• Gunakan judul yang kuat dan deskriptif.</li>
                            <li>• Berikan excerpt yang menggugah rasa penasaran.</li>
                            <li>• Sisipkan gambar cover yang berkualitas tinggi.</li>
                            <li>• Bagikan ke mahasiswa Anda setelah diterbitkan!</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
