// Simple cart helper
(function(global){
  const CART_KEY = 'modcore_cart_v1';
  function load(){
    try{return JSON.parse(localStorage.getItem(CART_KEY)||'[]');}catch(e){return []}
  }
  function save(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart));
    if (typeof document !== 'undefined') {
      document.dispatchEvent(new Event('cart-updated'));
    }
  }
  function add(sku, qty=1){ const c=load(); const idx=c.findIndex(i=>i.sku===sku); if(idx>-1){c[idx].qty+=qty}else c.push({sku,qty}); save(c); }
  function remove(sku){ let c=load(); c=c.filter(i=>i.sku!==sku); save(c); }
  function clear(){ localStorage.removeItem(CART_KEY); if (typeof document !== 'undefined') { document.dispatchEvent(new Event('cart-updated')); } }
  function list(){ return load(); }
  global.ModCoreCart = {add,remove,clear,list,save}
})(window);
