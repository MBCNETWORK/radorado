export function layout(title,body){return `<!doctype html><html><head><meta charset=utf-8><title>${title}</title><link rel=stylesheet href=/style.css></head><body>${body}</body></html>`}
export function home(){return layout('RadoRado','<h1>RadoRado</h1><p>Welcome.</p>')}
export function detail(){return layout('Work','<h1>Work</h1>')}
export function guide(){return layout('Guide','<h1>Guide</h1>')}
export function shop(){return layout('Shop','<h1>Shop</h1>')}
