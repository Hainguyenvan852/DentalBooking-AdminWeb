import React, { useState, useEffect } from 'react';
import { Package, Plus, Edit3, Trash2, Search, Eye, X, RefreshCw, Image as ImageIcon, CheckCircle, Filter, Folder } from 'lucide-react';

// IMPORT FIREBASE
import { db } from '../firebase';
import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc,
  collectionGroup,
  query,
  where
} from 'firebase/firestore';

const ProductPage = () => {
  const [products, setProducts] = useState([]);
  const [catalogs, setCatalogs] = useState([]); // Danh sách danh mục để lọc
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');

  // --- STATE BỘ LỌC ---
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStock, setFilterStock] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all'); // <--- State lọc danh mục

  // Form dữ liệu
  const [formData, setFormData] = useState({ 
    id: null, 
    name: '', price: 0, amount: 0, unit: 'Cái', imageUrl: '', description: '',
    parentRef: null 
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Lấy danh sách Danh mục cha (để đưa vào bộ lọc và modal thêm mới)
      const catalogSnapshot = await getDocs(collection(db, "products_catalog"));
      const catalogList = catalogSnapshot.docs.map(doc => ({ 
          id: doc.id, 
          // Nếu danh mục có trường tên thì lấy, không thì lấy ID làm tên
          name: doc.data().name || doc.id 
      }));
      setCatalogs(catalogList);

      // 2. Lấy tất cả sản phẩm
      // const q = query(collectionGroup(db, 'products'));
      // const querySnapshot = await getDocs(q);
      const q = query(
        collectionGroup(db, 'products'), 
        where('isActive', '==', true)
      );
      
      const querySnapshot = await getDocs(q);

      const listData = querySnapshot.docs.map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          refPath: doc.ref.path, // Lưu đường dẫn (VD: products_catalog/KEM_DANH_RANG/products/SP01)
          
          name: d.name || 'Chưa đặt tên',
          price: Number(d.price) || 0,
          amount: Number(d.amount) || 0,
          unit: d.unit || 'Cái',
          imageUrl: d.imageUrl || '',
          description: d.description || '',
          ...d
        };
      });
      setProducts(listData);

    } catch (error) {
      console.error("Lỗi lấy dữ liệu:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- LOGIC LỌC DỮ LIỆU (ĐÃ CẬP NHẬT) ---
  const filteredProducts = products.filter(product => {
    // 1. Tìm kiếm
    const name = (product.name || '').toString().toLowerCase();
    const search = searchTerm.toLowerCase();
    const matchesSearch = name.includes(search);
    
    // 2. Lọc tồn kho
    let matchesStock = true;
    if (filterStock === 'low') matchesStock = (product.amount || 0) <= 10;
    if (filterStock === 'out') matchesStock = (product.amount || 0) === 0;

    // 3. Lọc danh mục (Mới khôi phục)
    let matchesCategory = true;
    if (filterCategory !== 'all') {
        // Kiểm tra xem đường dẫn của sản phẩm có chứa ID của danh mục đang chọn không
        // VD: product.refPath = "products_catalog/ID_DANH_MUC/products/..."
        matchesCategory = product.refPath.includes(filterCategory);
    }

    return matchesSearch && matchesStock && matchesCategory;
  });

  // --- XỬ LÝ FORM ---
  const handleOpenAdd = () => {
    if (catalogs.length === 0) return alert("Cần tạo ít nhất 1 danh mục cha trong products_catalog trước!");
    setModalMode('add');
    // Mặc định chọn danh mục đầu tiên
    setFormData({ 
      id: null, name: '', price: 0, amount: 0, unit: 'Cái', imageUrl: '', description: '',
      parentRef: catalogs[0].id 
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (product) => {
    setModalMode('edit');
    setFormData({
        id: product.id,
        refPath: product.refPath,
        name: product.name,
        price: product.price,
        amount: product.amount,
        unit: product.unit,
        imageUrl: product.imageUrl,
        description: product.description
    });
    setIsModalOpen(true);
  };

  const handleOpenView = (product) => {
    setModalMode('view');
    setFormData(product);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name) return alert("Vui lòng nhập tên sản phẩm!");

    try {
      const payload = {
        name: formData.name,
        price: Number(formData.price) || 0,
        amount: Number(formData.amount) || 0,
        unit: formData.unit || 'Cái',
        imageUrl: formData.imageUrl || '',
        description: formData.description || '',
        updatedAt: new Date()
      };

      if (modalMode === 'add') {
        const parentId = formData.parentRef; 
        const subColRef = collection(db, "products_catalog", parentId, "products");
        
        await addDoc(subColRef, { 
            ...payload, 
            createdAt: new Date(),
            isActive: true
        });
        
        alert("✅ Thêm mới thành công!");
      } else if (modalMode === 'edit') {
        const productDoc = doc(db, formData.refPath);
        await updateDoc(productDoc, payload);
        alert("✅ Cập nhật thành công!");
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error("Lỗi lưu:", error);
      alert(`❌ Lỗi: ${error.message}`);
    }
  };

  const handleDelete = async (product) => {
    if (window.confirm(`Bạn có chắc muốn xóa sản phẩm "${product.name}"?`)) {
      try {
        const productDoc = doc(db, product.refPath);
        
        await updateDoc(productDoc, {
            isActive: false, 
            updatedAt: new Date()
        });

        fetchData();
        alert("Đã xóa sản phẩm thành công!");
      } catch (error) { 
        console.error("Lỗi xóa sản phẩm:", error);
        alert("Có lỗi xảy ra khi xóa.");
      }
    }
  };

  const formatMoney = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Kho & Sản phẩm</h2>
        </div>
        <div className="flex gap-2">
            <button onClick={fetchData} className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500" title="Tải lại">
                <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
            </button>
            <button onClick={handleOpenAdd} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 font-medium shadow-lg shadow-blue-200 transition-all hover:-translate-y-0.5">
                <Plus size={20} /> Nhập hàng mới
            </button>
        </div>
      </div>

      {/* --- TOOLBAR ĐẦY ĐỦ --- */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
        {/* Tìm kiếm */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Tìm kiếm tên sản phẩm..." 
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Cụm Bộ lọc */}
        <div className="flex gap-3 overflow-x-auto pb-1 md:pb-0">
            {/* Lọc Danh mục (ĐÃ KHÔI PHỤC) */}
            <div className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl bg-white min-w-[200px]">
                <Folder size={18} className="text-slate-400"/>
                <select 
                    className="w-full outline-none bg-transparent text-slate-600 text-sm cursor-pointer"
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                >
                    <option value="all">Tất cả danh mục</option>
                    {catalogs.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                </select>
            </div>

            {/* Lọc Tồn kho */}
            <div className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl bg-white min-w-[180px]">
                <Filter size={18} className="text-slate-400"/>
                <select 
                    className="w-full outline-none bg-transparent text-slate-600 text-sm cursor-pointer"
                    value={filterStock}
                    onChange={(e) => setFilterStock(e.target.value)}
                >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="low">⚠️ Sắp hết (&lt;10)</option>
                    <option value="out">❌ Hết hàng (0)</option>
                </select>
            </div>
        </div>
      </div>

      {/* Grid danh sách */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredProducts.map(product => (
          <div key={product.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden group">
            <div className="h-48 bg-slate-50 relative overflow-hidden flex items-center justify-center">
                {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                         onError={(e) => {e.target.onerror = null; e.target.src="https://placehold.co/400x300?text=No+Image"}}/>
                ) : (
                    <div className="flex flex-col items-center text-slate-300">
                        <ImageIcon size={48} />
                        <span className="text-xs mt-2">Không có ảnh</span>
                    </div>
                )}
                <div className="absolute top-3 right-3">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase shadow-sm
                        ${product.amount === 0 ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                        {product.amount > 0 ? 'Còn hàng' : 'Hết hàng'}
                    </span>
                </div>
            </div>

            <div className="p-4 flex-1 flex flex-col">
                <h3 className="font-bold text-slate-800 text-lg line-clamp-2 mb-2 min-h-[3.5rem]">{product.name}</h3>
                <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-lg font-bold text-blue-600">{formatMoney(product.price)}</span>
                    <span className="text-sm text-slate-500">Kho: <b>{product.amount}</b></span>
                </div>
            </div>

            <div className="grid grid-cols-3 border-t border-slate-100 divide-x divide-slate-100 bg-slate-50">
              <button onClick={() => handleOpenView(product)} className="py-3 flex justify-center text-slate-500 hover:text-blue-600 hover:bg-white transition"><Eye size={18}/></button>
              <button onClick={() => handleOpenEdit(product)} className="py-3 flex justify-center text-slate-500 hover:text-orange-600 hover:bg-white transition"><Edit3 size={18}/></button>
              <button onClick={() => handleDelete(product)} className="py-3 flex justify-center text-slate-500 hover:text-red-600 hover:bg-white transition"><Trash2 size={18}/></button>
            </div>
          </div>
        ))}
      </div>

      {!loading && filteredProducts.length === 0 && (
          <div className="text-center py-12 text-slate-500">Không tìm thấy sản phẩm nào.</div>
      )}

      {/* MODAL FORM */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">
                {modalMode === 'add' ? 'Thêm mới' : modalMode === 'edit' ? 'Cập nhật' : 'Chi tiết'}
              </h3>
              <button onClick={() => setIsModalOpen(false)}><X size={20} className="text-slate-400 hover:text-slate-600"/></button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5">
              
              {/* PHẦN CHỌN DANH MỤC CHA (Chỉ hiện khi Thêm mới) */}
              {modalMode === 'add' && (
                  <div>
                      <label className="block text-sm font-medium mb-1 text-blue-600">Chọn Danh mục (Catalog)</label>
                      <select 
                        className="w-full p-2.5 border border-blue-200 bg-blue-50 rounded-xl outline-none"
                        value={formData.parentRef}
                        onChange={(e) => setFormData({...formData, parentRef: e.target.value})}
                      >
                          {catalogs.map(cat => (
                              <option key={cat.id} value={cat.id}>
                                  {cat.name} ({cat.id})
                              </option>
                          ))}
                      </select>
                      <p className="text-xs text-slate-400 mt-1">Sản phẩm sẽ được thêm vào bảng 'products' của danh mục này.</p>
                  </div>
              )}

              {modalMode === 'view' ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center h-64 overflow-hidden">
                        {formData.imageUrl ? <img src={formData.imageUrl} className="w-full h-full object-contain"/> : <ImageIcon size={64} className="text-slate-300"/>}
                    </div>
                    <div className="space-y-4">
                        <h2 className="text-2xl font-bold text-slate-800 mt-2">{formData.name}</h2>
                        <div className="text-3xl font-bold text-blue-600">{formatMoney(formData.price)}</div>
                        <p className="text-slate-600 bg-slate-50 p-3 rounded border border-slate-100">{formData.description || "Không có mô tả."}</p>
                    </div>
                 </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <div className="md:col-span-2">
                      <label className="block text-sm font-medium mb-1">Tên sản phẩm <span className="text-red-500">*</span></label>
                      <input className="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" 
                        value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="VD: Kem đánh răng Ngọc Châu"/>
                   </div>
                   
                   <div>
                      <label className="block text-sm font-medium mb-1">Giá bán (VNĐ)</label>
                      <input type="number" className="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" 
                        value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
                   </div>
                   <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-sm font-medium mb-1">Số lượng (Amount)</label>
                            <input type="number" className="w-full p-2.5 border rounded-xl outline-none" 
                                value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Đơn vị</label>
                            <input type="text" className="w-full p-2.5 border rounded-xl outline-none" 
                                value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} placeholder="Tuýp"/>
                        </div>
                   </div>

                   <div className="md:col-span-2">
                      <label className="block text-sm font-medium mb-1">Link hình ảnh (imageUrl)</label>
                      <input className="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm" 
                        value={formData.imageUrl} onChange={e => setFormData({...formData, imageUrl: e.target.value})} placeholder="Dán link ảnh vào đây..."/>
                   </div>

                   <div className="md:col-span-2">
                      <label className="block text-sm font-medium mb-1">Mô tả (Description)</label>
                      <textarea className="w-full p-2.5 border rounded-xl h-24 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}></textarea>
                   </div>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
                {modalMode !== 'view' && <button onClick={handleSave} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl shadow-lg flex items-center gap-2"><CheckCircle size={18}/> Lưu lại</button>}
                 <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 bg-slate-200 text-slate-700 font-medium rounded-xl">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductPage;