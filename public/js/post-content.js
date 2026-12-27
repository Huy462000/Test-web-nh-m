/* =========================================================
   post-content.js – hiển thị nội dung bài viết (F34, BR-12), dùng chung cho
   trang đọc bài (/tin-tuc-chi-tiet) và phần xem trước ở trang quản trị.
   Quy ước nhập (văn bản thường, không HTML):
     - Dòng trống        → sang đoạn mới
     - Dòng "## Tiêu đề" → tiêu đề nhỏ
     - Dòng "- Ý"        → gạch đầu dòng (các dòng liền nhau gộp thành 1 danh sách)
   Mọi chữ gắn bằng textContent (không innerHTML) → nhập "<script>" cũng chỉ hiện ra như chữ.
   ========================================================= */
(function (root) {
  /** Chữ → danh sách khối: { type: 'p' | 'h', text } hoặc { type: 'ul', items: [...] } */
  function parsePostContent(text) {
    const blocks = [];
    let para = [];   // các dòng của đoạn đang gom
    let list = null; // danh sách đang gom
    const flushPara = () => {
      if (para.length) blocks.push({ type: 'p', text: para.join(' ') });
      para = [];
    };
    const flushList = () => {
      if (list) blocks.push({ type: 'ul', items: list });
      list = null;
    };
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach((raw) => {
      const line = raw.trim();
      if (!line) { flushPara(); flushList(); return; }
      if (line.startsWith('## ')) {
        flushPara(); flushList();
        const h = line.slice(3).trim();
        if (h) blocks.push({ type: 'h', text: h });
        return;
      }
      if (line.startsWith('- ')) {
        flushPara();
        const item = line.slice(2).trim();
        if (item) (list || (list = [])).push(item);
        return;
      }
      flushList();
      para.push(line);
    });
    flushPara();
    flushList();
    return blocks;
  }

  /** Dựng nội dung vào container bằng createElement/textContent. */
  function renderPostContent(container, text) {
    container.textContent = '';
    parsePostContent(text).forEach((b) => {
      if (b.type === 'ul') {
        const ul = document.createElement('ul');
        b.items.forEach((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          ul.appendChild(li);
        });
        container.appendChild(ul);
        return;
      }
      const node = document.createElement(b.type === 'h' ? 'h2' : 'p');
      node.textContent = b.text;
      container.appendChild(node);
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parsePostContent }; // cho test chạy bằng Node
  } else {
    root.parsePostContent = parsePostContent;
    root.renderPostContent = renderPostContent;
  }
})(this);
