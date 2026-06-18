// Data helper for products stored in localStorage
(function(global){
  const STORAGE_KEY = 'modcore_products_v1';

  const initialProducts = [
    {sku:'audifonos-pro', title:'Audífonos Gaming RGB Pro', cat:'audifonos', price:'$89.99', img:'https://www.dreiztgamer.com/cdn/shop/files/2_280c0f6d-cdb4-4582-977d-9b140a113330.webp?v=1752602871&width=1500', desc:'Audífonos con drivers de alta fidelidad y iluminación RGB.'},
    {sku:'teclado-rgb', title:'Teclado Mecánico RGB', cat:'perifericos', price:'$65.99', img:'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1400&q=80', desc:'Switches mecánicos y retroiluminación RGB programable.'},
    {sku:'silla-elite', title:'Silla Gamer Elite', cat:'sillas', price:'$199.99', img:'https://m.media-amazon.com/images/I/41iWCRdgAhL.jpg', desc:'Silla ergonómica con soporte lumbar y reposabrazos ajustable.'},
    {sku:'ventilador-120', title:'Ventilador RGB 120mm', cat:'accesorios', price:'$24.99', img:'https://m.media-amazon.com/images/I/71UHFuhm66L._UF350,350_QL80_.jpg', desc:'Ventilador silencioso con iluminación RGB.'}
  ];

  function load(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) return initialProducts.slice();
      return JSON.parse(raw);
    }catch(e){ return initialProducts.slice(); }
  }

  function save(products){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  }

  function getProducts(){ return load(); }
  function getProductBySku(sku){ return load().find(p=>p.sku===sku); }

  function addProduct(product){
    const list = load();
    // ensure unique sku
    if(list.find(p=>p.sku===product.sku)) throw new Error('Producto Existente');
    list.push(product);
    save(list);
  }

  function updateProduct(sku, updates){
    const list = load();
    const idx = list.findIndex(p=>p.sku===sku);
    if(idx===-1) throw new Error('Producto no encontrado');
    list[idx] = Object.assign({}, list[idx], updates);
    save(list);
  }

  function deleteProduct(sku){
    let list = load();
    list = list.filter(p=>p.sku!==sku);
    save(list);
  }

  // Remove initial seeded products (useful from admin to clean defaults)
  function removeSeedProducts(){
    const seedSkus = initialProducts.map(p=>p.sku);
    let list = load();
    const filtered = list.filter(p => !seedSkus.includes(p.sku));
    save(filtered);
    return filtered;
  }

  global.ModCoreData = {
    getProducts, getProductBySku, addProduct, updateProduct, deleteProduct, save
    , removeSeedProducts
  };
})(window);
