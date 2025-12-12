import React, { useState, useEffect } from 'react';
import { Building, Plus, Edit2, Trash2, MapPin, Phone, Search, X, CheckCircle, RefreshCw, Settings, Clock, Users, Power } from 'lucide-react';

// IMPORT FIREBASE
import { db } from '../firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';

const FacilityPage = () => {
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Modal Thêm/Sửa thông tin chung
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Modal Cấu hình Slot (Mới)
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [selectedClinic, setSelectedClinic] = useState(null);

  // Form dữ liệu cơ bản
  const [formData, setFormData] = useState({ 
    name: '', address: '', phone: '', description: '', isActive: true 
  });

  const clinicsCollection = collection(db, "clinics");

  // --- 1. TẢI DỮ LIỆU ---
  const fetchFacilities = async () => {
    setLoading(true);
    try {
      const data = await getDocs(clinicsCollection);
      const listData = data.docs.map((doc) => {
          const d = doc.data();
          return { 
              id: doc.id, 
              ...d,
              // Đảm bảo slotConfig luôn có cấu trúc chuẩn để không lỗi
              slotConfig: d.slotConfig || { intervalMinutes: 60, slot: [] }
          };
      });
      setFacilities(listData);
    } catch (error) { console.error("Lỗi lấy dữ liệu:", error); }
    setLoading(false);
  };

  useEffect(() => { fetchFacilities(); }, []);

  // --- 2. XỬ LÝ FORM CƠ BẢN ---
  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({ name: '', address: '', phone: '', description: '', isActive: true });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (clinic) => {
    setEditingId(clinic.id);
    setFormData({
      name: clinic.name || '',
      address: clinic.address || '',
      phone: clinic.phone || '',
      description: clinic.description || '',
      isActive: clinic.isActive !== undefined ? clinic.isActive : true
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name) return alert("Vui lòng nhập tên cơ sở!");
    try {
      // Nếu thêm mới, tạo slotConfig mặc định (từ 8:30 đến 17:30)
      const defaultSlots = [];
      if (!editingId) {
          const startHour = 8; 
          const endHour = 17;
          for(let i = startHour; i <= endHour; i++) {
              defaultSlots.push({
                  id: `${i}:30-${i+1}:30`,
                  start: `${i}:30`,
                  end: `${i+1}:30`,
                  capacity: 5 // Mặc định 5 khách
              });
          }
      }

      const payload = {
        name: formData.name,
        address: formData.address || '',
        phone: formData.phone || '',
        description: formData.description || '',
        isActive: formData.isActive,
        updatedAt: new Date()
      };

      if (editingId) {
        await updateDoc(doc(db, "clinics", editingId), payload);
        alert("✅ Cập nhật thành công!");
      } else {
        await addDoc(clinicsCollection, { 
            ...payload, 
            createdAt: new Date(),
            slotConfig: { intervalMinutes: 60, slot: defaultSlots } // Tạo lịch mặc định
        });
        alert("✅ Thêm cơ sở mới thành công!");
      }
      setIsModalOpen(false); fetchFacilities();
    } catch (error) { console.error("Lỗi lưu:", error); alert("Lỗi khi lưu dữ liệu!"); }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bạn có chắc muốn NGƯNG HOẠT ĐỘNG cơ sở này không?')) {
      try { 
        await updateDoc(doc(db, "clinics", id), {
            isActive: false,
            updatedAt: new Date()
        }); 
        
        fetchFacilities();
      } catch (error) { 
        console.error("Lỗi khi cập nhật:", error); 
        alert("Có lỗi xảy ra, vui lòng thử lại.");
      }
    }
  };

  const handleOpenSlotConfig = (clinic) => {
      setSelectedClinic(JSON.parse(JSON.stringify(clinic))); // Deep copy để sửa không ảnh hưởng list gốc ngay
      setIsSlotModalOpen(true);
  };

  const handleChangeCapacity = (index, newCapacity) => {
      const updatedClinic = { ...selectedClinic };
      updatedClinic.slotConfig.slot[index].capacity = Number(newCapacity);
      setSelectedClinic(updatedClinic);
  };

  const handleSaveSlots = async () => {
      try {
          const clinicDoc = doc(db, "clinics", selectedClinic.id);
          await updateDoc(clinicDoc, {
              slotConfig: selectedClinic.slotConfig
          });
          alert("✅ Đã cập nhật cấu hình lịch khám!");
          setIsSlotModalOpen(false);
          fetchFacilities();
      } catch (error) {
          console.error("Lỗi lưu slot:", error);
          alert("Lỗi khi lưu cấu hình slot.");
      }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Quản lý cơ sở</h2>
          <p className="text-slate-500">Danh sách phòng khám và cấu hình lịch làm việc.</p>
        </div>
        <div className="flex gap-2">
            <button onClick={fetchFacilities} className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500"><RefreshCw size={20} className={loading ? "animate-spin" : ""} /></button>
            <button onClick={handleOpenAdd} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 font-medium shadow-lg"><Plus size={20} /> Thêm cơ sở</button>
        </div>
      </div>

      {/* Grid Danh sách Cơ sở */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {facilities.map((clinic) => (
          <div key={clinic.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all group relative flex flex-col">
            
            <div className="flex items-start justify-between mb-4">
               <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${clinic.isActive ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-400'}`}>
                  <Building size={24} />
               </div>
               <span className={`px-2.5 py-1 rounded text-xs font-bold uppercase ${clinic.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                   {clinic.isActive ? 'Hoạt động' : 'Đóng cửa'}
               </span>
            </div>

            <h3 className="text-xl font-bold text-slate-800 mb-2">{clinic.name}</h3>
            
            <div className="space-y-2 text-sm text-slate-600 flex-1">
               <div className="flex items-start gap-2"><MapPin size={16} className="text-slate-400 mt-0.5 shrink-0"/><span>{clinic.address || 'Chưa cập nhật địa chỉ'}</span></div>
               <div className="flex items-center gap-2"><Phone size={16} className="text-slate-400 shrink-0"/><span>{clinic.phone || 'Chưa có SĐT'}</span></div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2">
                <button onClick={() => handleOpenSlotConfig(clinic)} className="flex items-center justify-center gap-1 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100 transition" title="Cấu hình Lịch">
                    <Settings size={16}/> Lịch
                </button>
                <button onClick={() => handleOpenEdit(clinic)} className="flex items-center justify-center gap-1 py-2 bg-slate-50 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-100 transition">
                    <Edit2 size={16}/> Sửa
                </button>
                <button onClick={() => handleDelete(clinic.id)} className="flex items-center justify-center gap-1 py-2 bg-white border border-slate-200 text-slate-400 rounded-lg text-sm font-medium hover:text-red-600 hover:border-red-200 transition">
                    <Trash2 size={16}/>
                </button>
            </div>
          </div>
        ))}
      </div>

      {!loading && facilities.length === 0 && <div className="text-center py-12 text-slate-500">Chưa có cơ sở nào.</div>}

      {/* --- MODAL 1: THÊM / SỬA THÔNG TIN CƠ BẢN --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">{editingId ? 'Cập nhật cơ sở' : 'Thêm cơ sở mới'}</h3>
              <button onClick={() => setIsModalOpen(false)}><X size={20} className="text-slate-400 hover:text-slate-600"/></button>
            </div>
            <div className="p-6 space-y-4">
              <div><label className="block text-sm font-medium mb-1">Tên cơ sở <span className="text-red-500">*</span></label><input className="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="VD: Nha khoa Sài Gòn - CN1" /></div>
              <div><label className="block text-sm font-medium mb-1">Địa chỉ</label><input className="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} /></div>
              <div><label className="block text-sm font-medium mb-1">Hotline</label><input className="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
              <div className="flex items-center gap-2 mt-2">
                  <input type="checkbox" id="isActive" checked={formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} className="w-5 h-5 accent-blue-600"/>
                  <label htmlFor="isActive" className="text-sm font-medium text-slate-700 cursor-pointer">Đang hoạt động (Cho phép đặt lịch)</label>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
                <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 hover:bg-slate-200 rounded-xl font-medium">Hủy</button>
                <button onClick={handleSave} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl shadow-lg">Lưu lại</button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 2: CẤU HÌNH SLOT (LỊCH KHÁM) --- */}
      {isSlotModalOpen && selectedClinic && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Settings size={20} className="text-blue-600"/> Cấu hình Lịch khám</h3>
                  <p className="text-sm text-slate-500">{selectedClinic.name}</p>
              </div>
              <button onClick={() => setIsSlotModalOpen(false)}><X size={20} className="text-slate-400 hover:text-slate-600"/></button>
            </div>
            
            <div className="p-6 overflow-y-auto">
                <div className="flex justify-between items-center bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6">
                    <div className="flex items-center gap-3">
                        <Clock size={24} className="text-blue-600"/>
                        <div>
                            <p className="font-bold text-slate-800">Thời lượng mỗi ca khám</p>
                            <p className="text-xs text-slate-500">Khoảng cách giữa các slot</p>
                        </div>
                    </div>
                    <div className="text-xl font-bold text-blue-700">{selectedClinic.slotConfig?.intervalMinutes || 60} phút</div>
                </div>

                <h4 className="font-bold text-slate-700 mb-3 flex items-center gap-2"><Users size={18}/> Danh sách Khung giờ & Sức chứa</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {selectedClinic.slotConfig?.slot?.map((slot, index) => (
                        <div key={index} className="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:border-blue-400 transition bg-white">
                            <div className="flex items-center gap-3">
                                <div className="bg-slate-100 text-slate-600 font-mono text-sm font-bold px-3 py-1.5 rounded-lg">
                                    {slot.start} - {slot.end}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-400">Khách tối đa:</span>
                                <input 
                                    type="number" 
                                    className="w-16 p-1.5 border border-slate-300 rounded-lg text-center font-bold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                                    value={slot.capacity}
                                    onChange={(e) => handleChangeCapacity(index, e.target.value)}
                                />
                            </div>
                        </div>
                    ))}
                    {(!selectedClinic.slotConfig?.slot || selectedClinic.slotConfig.slot.length === 0) && (
                        <p className="text-slate-500 col-span-2 text-center py-4">Chưa có khung giờ nào được tạo.</p>
                    )}
                </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
                <button onClick={() => setIsSlotModalOpen(false)} className="px-5 py-2.5 text-slate-600 hover:bg-slate-200 rounded-xl font-medium">Hủy bỏ</button>
                <button onClick={handleSaveSlots} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl shadow-lg flex items-center gap-2"><CheckCircle size={18}/> Lưu cấu hình</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacilityPage;