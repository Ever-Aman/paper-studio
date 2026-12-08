# Paper Studio

Website: https://ever-aman.github.io/paper-studio/

A browser-only tool for formatting a Score Checker question view as a clean question paper.

Open `index.html` in a current desktop Chrome, Edge, or Firefox browser. No install, account, server, or API key is required. Keep `index.html`, `app.js`, and `style.css` together.

1. On the Score Checker question view, select all and copy.
2. Click the paste area and paste normally. Do not use “paste as plain text”.
3. Enter the subject name, term, year and exam. All four are required to enable downloads.
4. Compare the paper with the source. Edit question or option text as needed. Attach diagram/formula screenshots where something is missing.
5. Use **Download PDF** for a direct A4 PDF download. No print dialog is needed. Or download the paper as a portable HTML file with embedded images.

Questions, options, marks and passages are extracted. Options explicitly marked correct by Score Checker are highlighted in the preview, PDF and HTML. Multiple correct options are supported. Student identifiers, response selections and score columns are excluded. Unmarked correct answers are not inferred. Paper text remains editable until export.

## Media and mathematics

- Native MathML and supported inline SVG are preserved. KaTeX / MathJax containers that include MathML use that MathML to avoid duplicate formula text.
- Embedded PNG, JPEG, WebP and GIF images are supported. Local image attachments are embedded into the paper.
- External images, authenticated image URLs, unresolved SVG references and copied canvas elements become placeholders. Attach a screenshot to replace them. Export is disabled while placeholders remain.
- Raw LaTeX is detected but not typeset. Attach a rendered formula image, or correct the formula manually. Copying may silently omit an image or a CSS-only formula, so a source comparison is always needed.
- A question or passage with missing content is never automatically reconstructed. Tables, subscripts and superscripts are retained where present in the pasted HTML.

## Privacy and limitations

Processing takes place in the browser. The application has no network requests, analytics, storage or backend. The app rejects remote image loading; it never requests a source-page login. Reloading or closing loses the current paper. Export before closing.

This version targets the inspected **New UI** Score Checker question table. It has not been verified against every subject or the Previous UI. Clipboard content varies by browser. Plain-text-only input is rejected to avoid accidentally printing student data or response columns.

This tool formats material the user can access. It does not verify permission to redistribute question papers.

## Hosting

The site is hosted with GitHub Pages from the main branch. All parsing runs in the visitor’s browser. Real math-heavy and diagram-heavy pages, and browser PDF pagination, still need broader testing.

## Checks

To run the browser self-checks, serve this folder locally, then open `tests.html`. The checks cover extraction, privacy filtering, MathML/SVG preservation, script removal, missing media and passages. The sample questions are synthetic.

UI reference: [21st Preview Toolbar](https://21st.dev/@aadixc0de/components/preview-toolbar). The implementation uses native browser controls and no fetched component code.

PDF export uses bundled jsPDF and html-to-image. Pages contain rendered images to preserve formulas and diagrams; PDF text is not selectable or searchable. Longer content is split at available whitespace. Third-party licenses are in `vendor/`.

## Import a saved page with diagrams

On the source page use Ctrl+S and choose **Webpage, Complete**. Save it in a new folder. The HTML file and its companion `_files` folder must remain together. In Paper Studio select **Open page + images**, then choose that parent folder. Only files in the folder you select are read, locally. Referenced PNG, JPEG, GIF, WebP and standalone SVG diagrams are embedded before extraction. Ambiguous filenames are not guessed. If the browser did not save an image, attach it or a screenshot manually.
