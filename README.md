# Paper Studio

Website: https://paper-studio-three.vercel.app/

A tool for formatting a Score Checker question view as a clean question paper.

Open the website in a current desktop Chrome, Edge, or Firefox browser. Students need no install, account or API key. Vercel provides the image service; extraction and PDF generation run in the browser.

1. On the Score Checker question view, select all and copy.
2. Click the paste area and paste normally. Do not use “paste as plain text”.
3. Enter the subject name, term, year and exam. All four are required to enable downloads.
4. Compare the paper with the source. Edit question or option text as needed. Attach diagram/formula screenshots where something is missing.
5. Use **Save searchable PDF**, then choose **Save as PDF** in the browser's print dialog. For a direct download using the original image-based layout, choose **Download image PDF**. **Download HTML** saves a portable page with embedded images.

Questions, options, marks and passages are extracted. Options explicitly marked correct by Score Checker are collected in an answer key at the end of the preview, PDF and HTML. The PDF answer key starts on a separate page. Question pages have no answer highlights. SA, NAT and NUMERIC answer values appear only in the final key, labelled “Answer:” rather than as lettered options. Multiple correct options are supported. Student identifiers, response selections and score columns are excluded. Unmarked correct answers are not inferred. Paper text remains editable until export.

## Media and mathematics

- Native MathML and supported inline SVG are preserved. KaTeX / MathJax containers that include MathML use that MathML to avoid duplicate formula text.
- Embedded PNG, JPEG, WebP and GIF images are supported. Local image attachments are embedded into the paper.
- Signed Score Checker PNG, JPEG, GIF and WebP diagram URLs are fetched by the image service and embedded automatically. Expired links require a fresh copy from Score Checker. Other external images, unresolved SVG references and copied canvas elements require a saved-page folder or attachment. Export is disabled while any diagram is not embedded.
- Raw LaTeX is detected but not typeset. Attach a rendered formula image, or correct the formula manually. Copying may silently omit an image or a CSS-only formula, so a source comparison is always needed.
- A question or passage with missing content is never automatically reconstructed. Tables, subscripts and superscripts are retained where present in the pasted HTML.

## Privacy and limitations

Question extraction takes place in the browser. Score Checker diagram links are sent to the image service, which downloads the image and returns it for embedding. The service does not persist image URLs or image bytes. Student responses, scores and login passwords are not sent. Saved-page-folder imports remain local. Reloading or closing loses the current paper. Export before closing.

This version targets the inspected **New UI** Score Checker question table. It has not been verified against every subject or the Previous UI. Clipboard content varies by browser. Plain-text-only input is rejected to avoid accidentally printing student data or response columns.

This tool formats material the user can access. It does not verify permission to redistribute question papers.

## Hosting

Vercel hosts the static site and the Node image endpoint at `/api/image`. The endpoint accepts only signed Google Cloud Storage URLs under the Score Checker question-image bucket path. It bounds response size to 4 MB and does not cache or deliberately log signed links. Real math-heavy and diagram-heavy pages still need broader testing.

## Checks

To run the browser self-checks, serve this folder locally, then open `tests.html`. The checks cover extraction, privacy filtering, MathML/SVG preservation, script removal, missing media and passages. The sample questions are synthetic.

UI reference: [21st Preview Toolbar](https://21st.dev/@aadixc0de/components/preview-toolbar). The implementation uses native browser controls and no fetched component code.

Searchable PDF export uses the browser's A4 print layout so question text, options, and answers stay selectable, copyable, and searchable. Existing image diagrams and equation screenshots stay images. The direct image PDF uses bundled jsPDF and html-to-image and splits longer content at available whitespace. Third-party licenses are in `vendor/`.

## Import a saved page with diagrams

On the source page use Ctrl+S and choose **Webpage, Complete**. Save it in a new folder. The HTML file and its companion `_files` folder must remain together. In Paper Studio select **Open page + images**, then choose that parent folder. If you select only the HTML through **Open saved HTML**, the importer detects separately saved question images and prompts **Choose image folder**. Select the companion `_files` folder or their parent folder to finish importing. Your current paper remains in place until the required local images are found. Only files in the folder you select are read, locally. Referenced PNG, JPEG, GIF, WebP and standalone SVG diagrams are embedded before extraction. Ambiguous filenames are not guessed. If the browser did not save an image, attach it or a screenshot manually.

## Document design

The editor uses a compact neutral workspace, separate from the printed document. The preview, PDF and downloadable HTML share `paper.css`: a textbook worksheet layout with black serif text, balanced option spacing, question numbers aligned with the first line, normal text at 0.95× its original size and formulas at 1.1× the surrounding text size, large centered diagrams, a centered paper heading, term and exam details, question count and total marks where every mark is known, and a final answer key. Missing source answers are labelled rather than guessed. The direct image PDF adds page numbers and a running subject header on subsequent pages. Editing controls are excluded from exports.

Design reference: [21st Rich Text Editor](https://21st.dev/@mohammadshehadeh/components/rich-text-editor), for the compact editor workspace. The implementation keeps native controls and adds no editor dependencies.
