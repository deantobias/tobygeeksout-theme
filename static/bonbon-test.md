# BonBon HTML test

A test page for Toby Geeks Out! (Dec 2, 2026). Each numbered section tries one kind of HTML. Open this page in BonBon and note which numbers look clean and which show code or look broken.

Photo used in the tests: Dark Star Park.

---

## 1. Plain Markdown photo (should be fine)

![Dark Star Park](https://cdn.uploads.micro.blog/95313/2026/5576.jpg)

## 2. Photo as an img tag

<img src="https://cdn.uploads.micro.blog/95313/2026/5576.jpg" alt="Dark Star Park" width="600">

## 3. Markdown photo inside a centering div, blank lines around it

<div style="text-align:center;">

![Dark Star Park](https://cdn.uploads.micro.blog/95313/2026/5576.jpg)

</div>

## 4. img tag inside a centering div

<div style="text-align:center;"><img src="https://cdn.uploads.micro.blog/95313/2026/5576.jpg" alt="Dark Star Park" width="600"></div>

## 5. Figure with a caption

<figure>
<img src="https://cdn.uploads.micro.blog/95313/2026/5576.jpg" alt="Dark Star Park" width="600">
<figcaption>Dark Star Park in the fall.</figcaption>
</figure>

## 6. Link tag inside a sentence

This sentence has a <a href="https://tobygeeksout.micro.blog/">link tag</a> in the middle.

## 7. Bold and italic tags

This has <strong>strong</strong>, <b>b</b>, <em>em</em> and <i>i</i> tags.

## 8. Span with a color

This has a <span style="color:#A65326;">colored span</span> in it.

## 9. Paragraph tag

<p>This whole line is wrapped in a p tag.</p>

## 10. Line break tag (already checked: fine)

Line one<br>Line two

## 11. Small, mark, underline, sup and sub

This has <small>small</small>, <mark>mark</mark>, <u>underline</u>, x<sup>2</sup> and H<sub>2</sub>O.

## 12. Blockquote tag

<blockquote>A quote written with a blockquote tag.</blockquote>

## 13. List written in HTML

<ul>
<li>First item</li>
<li>Second item</li>
</ul>

## 14. Details (tap to open)

<details>
<summary>Tap to open</summary>
Hidden text inside details.
</details>

## 15. HTML comment (should be invisible)

Before the comment. <!-- a hidden note --> After the comment.

## 16. Horizontal rule tag

<hr>

## 17. Heading tag

<h3>A heading written as an h3 tag</h3>

---

End of test.
