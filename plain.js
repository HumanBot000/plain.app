(function() {
    'use strict';

    const AUTOSAVE_DEBOUNCE_MS = 600;
    const STORAGE_PREFIX = 'plain:';

    const createStore = (moduleId) => ({
        get(key, fallback) {
            const val = localStorage.getItem(`${STORAGE_PREFIX}${moduleId}:${key}`);
            try {
                return val ? JSON.parse(val) : fallback;
            } catch (e) {
                return fallback;
            }
        },
        set(key, value) {
            localStorage.setItem(`${STORAGE_PREFIX}${moduleId}:${key}`, JSON.stringify(value));
        },
        del(key) {
            localStorage.removeItem(`${STORAGE_PREFIX}${moduleId}:${key}`);
        },
        clear() {
            const prefix = `${STORAGE_PREFIX}${moduleId}:`;
            Object.keys(localStorage).forEach(k => {
                if (k.startsWith(prefix)) localStorage.removeItem(k);
            });
        }
    });

    const registry = new Map();
    let activeModuleId = null;

    const engine = {
        register(mod) {
            if (!mod.id || !mod.render) {
                console.error('Plain: Module missing id or render', mod);
                return;
            }
            registry.set(mod.id, mod);
            console.log(`Plain: Registered module '${mod.id}'`);
            this.buildNav();
        },

        install(mod) {
            if (!mod.id || !mod.render) {
                console.error('Plain: Invalid module shape for install');
                return;
            }
            let renderSource = mod.render.toString();
            if (!renderSource.startsWith('function') && !renderSource.startsWith('(') && !renderSource.includes('=>')) {
                renderSource = 'function ' + renderSource;
            }

            localStorage.setItem(`${STORAGE_PREFIX}modules:${mod.id}`, JSON.stringify({
                label: mod.label || `[${mod.id}]`,
                renderSource: renderSource
            }));
            this.register(mod);
            console.log(`Plain: Module '${mod.id}' installed and saved.`);
        },

        uninstall(id) {
            if (registry.has(id)) {
                registry.delete(id);
                localStorage.removeItem(`${STORAGE_PREFIX}modules:${id}`);
                const dataPrefix = `${STORAGE_PREFIX}${id}:`;
                Object.keys(localStorage).forEach(k => {
                    if (k.startsWith(dataPrefix)) localStorage.removeItem(k);
                });
                this.buildNav();
                if (activeModuleId === id) {
                    this.route(Array.from(registry.keys())[0] || 'scratch');
                }
                console.log(`Plain: Module '${id}' uninstalled.`);
            }
        },

        list() {
            const data = Array.from(registry.values()).map(m => ({
                id: m.id,
                label: m.label,
                type: localStorage.getItem(`${STORAGE_PREFIX}modules:${m.id}`) ? 'user' : 'built-in'
            }));
            console.table(data);
        },

        buildNav() {
            const nav = document.querySelector('nav');
            if (!nav) return;
            nav.innerHTML = '';
            registry.forEach(mod => {
                const a = document.createElement('a');
                a.href = `#${mod.id}`;
                a.textContent = mod.label || `[${mod.id}]`;
                if (mod.id === activeModuleId) a.classList.add('active');
                a.onclick = (e) => {
                    e.preventDefault();
                    this.route(mod.id);
                };
                nav.appendChild(a);
            });
        },

        route(id) {
            const targetId = registry.has(id) ? id : (Array.from(registry.keys())[0] || 'scratch');
            activeModuleId = targetId;
            window.location.hash = targetId;
            
            this.buildNav();

            const main = document.getElementById('view-content');
            if (!main) return;
            main.innerHTML = '';
            
            const mod = registry.get(targetId);
            if (mod) {
                const store = createStore(targetId);
                try {
                    mod.render(main, store);
                } catch (e) {
                    console.error(`Plain: Render error in module '${targetId}':`, e);
                    main.innerHTML = `<div style="color: #ff5555; padding: 2rem;">Render Error: ${e.message}</div>`;
                }
            }
        }
    };

    window.plain = engine;

    // Built-in: Scratch
    const scratchModule = {
        id: 'scratch',
        label: '[scratch]',
        render(el, store) {
            const text = store.get('text', '');
            const container = document.createElement('div');
            container.className = 'scratch-wrap';
            container.innerHTML = `
                <textarea placeholder="Type something..." spellcheck="false"></textarea>
                <div class="scratch-footer">
                    <span class="status">ready</span>
                    <span class="word-count">0 words</span>
                </div>
            `;
            
            const textarea = container.querySelector('textarea');
            textarea.value = text;
            
            const status = container.querySelector('.status');
            const wordCount = container.querySelector('.word-count');

            const updateMeta = () => {
                const words = textarea.value.trim() ? textarea.value.trim().split(/\s+/).length : 0;
                wordCount.textContent = `${words} words`;
            };

            let debounceTimer;
            const save = () => {
                store.set('text', textarea.value);
                status.textContent = 'saved';
                status.classList.add('saved');
                setTimeout(() => status.classList.remove('saved'), 2000);
            };

            textarea.oninput = () => {
                status.textContent = 'typing...';
                updateMeta();
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(save, AUTOSAVE_DEBOUNCE_MS);
            };

            textarea.onkeydown = (e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                    e.preventDefault();
                    clearTimeout(debounceTimer);
                    save();
                }
            };

            el.appendChild(container);
            updateMeta();
            textarea.focus();
        }
    };

    const boot = () => {
        console.log('Plain: Booting...');
        engine.register(scratchModule);
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
            if (key.startsWith(`${STORAGE_PREFIX}modules:`)) {
                const id = key.replace(`${STORAGE_PREFIX}modules:`, '');
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    let fnSource = data.renderSource;
                    
                    // Reconstruction logic
                    if (!fnSource.startsWith('function') && !fnSource.startsWith('(') && !fnSource.includes('=>')) {
                        fnSource = 'function ' + fnSource;
                    }

                    const renderFn = new Function('el', 'store', `return (${fnSource}).call(this, el, store)`);
                    
                    engine.register({
                        id,
                        label: data.label,
                        render: function(el, store) {
                            return renderFn.call(this, el, store);
                        }
                    });
                    console.log(`Plain: Successfully loaded module '${id}'`);
                } catch (e) {
                    console.error(`Plain: Failed to load module '${id}':`, e);
                }
            }
        });

        window.addEventListener('keydown', (e) => {
            if (e.altKey) {
                const ids = Array.from(registry.keys());
                const currentIdx = ids.indexOf(activeModuleId);
                if (e.key >= '1' && e.key <= '9') {
                    const idx = parseInt(e.key) - 1;
                    if (ids[idx]) engine.route(ids[idx]);
                } else if (e.key === 'ArrowLeft') {
                    const prev = (currentIdx - 1 + ids.length) % ids.length;
                    engine.route(ids[prev]);
                } else if (e.key === 'ArrowRight') {
                    const next = (currentIdx + 1) % ids.length;
                    engine.route(ids[next]);
                }
            }
        });

        const hash = window.location.hash.slice(1);
        engine.route(hash || 'scratch');
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

})();
