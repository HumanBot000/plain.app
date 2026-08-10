plain.install({
  id: 'links',
  label: '[links]',
  render(el, store) {
    const links = store.get('data', [
      { label: 'github', url: 'https://github.com' },
      { label: 'reddit', url: 'https://reddit.com' }
    ]);

    el.innerHTML = `
      <style>
        .links-wrap { padding: 1rem 0; font-family: monospace; }
        .links-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 2rem; }
        .link-item { color: #aaa; text-decoration: none; font-size: 16px; border: 1px solid #222; padding: 1.5rem; text-align: center; transition: all 0.2s; }
        .link-item:hover { color: #00FF99; border-color: #00FF99; background: #111; }
        .links-add { margin-top: 4rem; border-top: 1px solid #222; padding-top: 2rem; }
        .links-add input { background: transparent; border: 1px solid #333; color: #888; padding: 0.5rem; font-family: monospace; outline: none; margin-right: 1rem; }
        .links-add button { background: #222; border: none; color: #aaa; padding: 0.5rem 1rem; cursor: pointer; font-family: monospace; }
        .links-add button:hover { background: #333; color: #fff; }
      </style>
      <div class="links-wrap">
        <div class="links-grid">
          ${links.map(l => `<a href="${l.url}" target="_blank" class="link-item">${l.label}</a>`).join('')}
        </div>
        <div class="links-add">
          <input type="text" id="link-label" placeholder="label">
          <input type="text" id="link-url" placeholder="url">
          <button id="add-btn">[add link]</button>
        </div>
      </div>
    `;

    el.querySelector('#add-btn').onclick = () => {
      const label = el.querySelector('#link-label').value;
      let url = el.querySelector('#link-url').value.trim();
      
      if (label && url) {
        if (!/^https?:\/\//i.test(url)) {
          url = 'https://' + url;
        }
        
        links.push({ label, url });
        store.set('data', links);
        this.render(el, store);
      }
    };
  }
});
