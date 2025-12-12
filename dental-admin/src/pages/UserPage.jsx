import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Search, Plus, Edit2, Trash2, Lock, Unlock, X, RefreshCw, 
  User, Phone, MapPin, Calendar, Filter, Building, 
  Eye, Award, CheckCircle, Stethoscope, Users 
} from 'lucide-react';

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

const UserPage = () => {
  const location = useLocation();

  // --- STATE QUẢN LÝ TAB ---
  const [activeTab, setActiveTab] = useState('staff'); // 'staff' | 'patient'
  const [users, setUsers] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // State Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);

  // State Bộ lọc
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterClinic, setFilterClinic] = useState('all');

  // State nhập chứng chỉ
  const [certInput, setCertInput] = useState('');

  // Form dữ liệu
  const [formData, setFormData] = useState({ 
    id: null, refPath: null, 
    name: '', email: '', phone: '', address: '', dob: '', 
    role: 'dentist', description: '', parentRef: '',
    sex: true, 
    specialized: '', 
    certificate: [] 
  });

  // --- LẮNG NGHE TÍN HIỆU TỪ DASHBOARD ---
  useEffect(() => {
    if (location.state) {
        if (location.state.tab) setActiveTab(location.state.tab);
        if (location.state.filterRole) setFilterRole(location.state.filterRole);
        window.history.replaceState({}, document.title);
    }
  }, [location]);

  // --- 1. TẢI DỮ LIỆU ---
  const fetchData = async () => {
    setLoading(true);
    try {
      // Lấy danh sách cơ sở
      const clinicsSnapshot = await getDocs(collection(db, "clinics"));
      const clinicList = clinicsSnapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name || doc.id }));
      setClinics(clinicList);
      const clinicMap = {};
      clinicList.forEach(c => clinicMap[c.id] = c.name);

      let listData = [];

      if (activeTab === 'staff') {
        // === LOGIC LẤY NHÂN SỰ (Chỉ Bác sĩ & Nhân viên) ===
        const q = query(collectionGroup(db, 'staffs'));
        const querySnapshot = await getDocs(q);
        
        listData = querySnapshot.docs.map((doc) => {
          const d = doc.data();
          const parentClinicId = doc.ref.parent.parent?.id; 
          
          return {
            id: doc.id,
            refPath: doc.ref.path,
            type: 'staff',
            
            name: d.name || d.fullName || 'Chưa đặt tên',
            email: d.email || '',
            phone: d.phone || '',
            address: d.address || '',
            dob: d.dob || '',
            role: d.type || d.role || 'staff', // Ưu tiên lấy type
            isActive: d.isActive !== undefined ? d.isActive : true,
            
            sex: d.sex,
            specialized: d.specialized || '', 
            description: d.description || '',
            certificate: Array.isArray(d.certificate) ? d.certificate : [],
            
            facilityId: parentClinicId,
            facilityName: clinicMap[parentClinicId] || 'Không xác định'
          };
        });

      } else {
        // === LOGIC LẤY BỆNH NHÂN ===
        const usersRef = collection(db, 'users');
        
        const q = query(usersRef, where('role', '==', 'patient'));
        
        const querySnapshot = await getDocs(q);

        listData = querySnapshot.docs.map((doc) => {
          const d = doc.data();
          return {
            id: doc.id,
            refPath: doc.ref.path,
            type: 'patient',

            name: d.fullName || d.name || 'Bệnh nhân mới',
            email: d.email || '',
            phone: d.phone || '',
            address: d.address || '',
            dob: d.dob || '',
            role: 'patient', 
            isActive: d.isActive !== undefined ? d.isActive : true,
            sex: d.sex,
            
            description: '',
            certificate: [],
            facilityName: '---',
            specialized: ''
          };
        });
      }
      setUsers(listData);
    } catch (error) { console.error("Lỗi dữ liệu:", error); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [activeTab]);

  // --- 2. LỌC DỮ LIỆU ---
  const filteredUsers = users.filter(user => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = (user.name || '').toLowerCase().includes(term) || (user.phone || '').includes(term);
    
    if (activeTab === 'staff') {
        const matchesRole = filterRole === 'all' || user.role === filterRole;
        const matchesClinic = filterClinic === 'all' || user.facilityId === filterClinic;
        return matchesSearch && matchesRole && matchesClinic;
    }
    return matchesSearch;
  });

  // --- 3. XỬ LÝ CHỨNG CHỈ ---
  const handleAddCert = (e) => {
    e.preventDefault();
    if (!certInput.trim()) return;
    setFormData({ ...formData, certificate: [...(formData.certificate || []), certInput.trim()] });
    setCertInput('');
  };
  const handleRemoveCert = (index) => {
    const newCerts = [...formData.certificate];
    newCerts.splice(index, 1);
    setFormData({ ...formData, certificate: newCerts });
  };

  // --- 4. XỬ LÝ FORM ---
  const handleOpenAdd = () => {
    setEditingUser(null);
    setCertInput('');
    
    if (activeTab === 'staff') {
        if (clinics.length === 0) return alert("Chưa có cơ sở nào! Hãy tạo cơ sở trước.");
        setFormData({ 
            id: null, refPath: null, 
            name: '', email: '', phone: '', address: '', dob: '', 
            role: 'dentist', description: '', parentRef: clinics[0].id, 
            sex: true, specialized: 'general', certificate: [] 
        });
    } else {
        // Form Bệnh nhân
        setFormData({
            id: null, refPath: null,
            name: '', email: '', phone: '', address: '', dob: '',
            role: 'patient', description: '', parentRef: '', 
            sex: true, specialized: '', certificate: []
        });
    }
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user) => {
    setEditingUser(user);
    setCertInput('');
    setFormData({
        id: user.id, refPath: user.refPath,
        name: user.name, email: user.email, phone: user.phone, address: user.address,
        dob: user.dob, role: user.role, description: user.description,
        sex: user.sex !== undefined ? user.sex : true,
        specialized: user.specialized || 'general',
        certificate: user.certificate || []
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name) return alert("Vui lòng nhập tên!");
    try {
      const commonPayload = {
        email: formData.email, phone: formData.phone, 
        address: formData.address, dob: formData.dob, 
        isActive: true, updatedAt: new Date(),
        sex: formData.sex === 'true' || formData.sex === true,
      };

      if (activeTab === 'staff') {
         const staffPayload = {
             ...commonPayload,
             name: formData.name, 
             type: formData.role, role: formData.role,
             description: formData.description,
             specialized: formData.specialized,
             certificate: formData.certificate
         };

         if (editingUser) await updateDoc(doc(db, formData.refPath), staffPayload);
         else await addDoc(collection(db, "clinics", formData.parentRef, "staffs"), { ...staffPayload, createdAt: new Date() });

      } else {
         const patientPayload = {
             ...commonPayload,
             fullName: formData.name,
             role: 'patient'
         };
         if (editingUser) await updateDoc(doc(db, formData.refPath), patientPayload);
         else await addDoc(collection(db, "users"), { ...patientPayload, createdAt: new Date() });
      }

      alert("✅ Thành công!");
      setIsModalOpen(false); fetchData(); 
    } catch (error) { console.error("Lỗi lưu:", error); alert("Lỗi khi lưu: " + error.message); }
  };

  const handleDelete = async (user) => {
    if (window.confirm(`Bạn có chắc muốn xóa người dùng ${user.name} khỏi hệ thống?`)) {
      try { 
        await updateDoc(doc(db, user.refPath), { 
            isActive: false,
            deletedAt: new Date() 
        }); 
        
        fetchData();
      } catch (error) { 
        console.error("Lỗi khi xóa:", error);
        alert("Có lỗi xảy ra khi xóa người dùng.");
      }
    }
  };

  const toggleStatus = async (user) => {
    try {
        const newStatus = !user.isActive;
        setUsers(users.map(u => u.id === user.id ? { ...u, isActive: newStatus } : u));
        await updateDoc(doc(db, user.refPath), { isActive: newStatus });
    } catch (error) { fetchData(); }
  };

  // --- HELPER FUNCTIONS ---
  const getRoleLabel = (role) => {
    const roles = { 
        dentist: 'Bác sĩ', 
        staff: 'Nhân viên', 
        patient: 'Bệnh nhân' 
    };
    return roles[role] || role;
  };

  const getSpecializedLabel = (spec) => {
      const specs = {
          general: 'Nha khoa tổng quát', orthodontist: 'Chỉnh nha (Niềng răng)', surgeon: 'Phẫu thuật hàm mặt', 
          pediatric: 'Nha khoa trẻ em', prosthodontist: 'Phục hình', implant: 'Cấy ghép Implant', 
          periodontist: 'Nha chu', endodontist: 'Nội nha'
      };
      return specs[spec] || spec;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* TAB SWITCHER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div><h2 className="text-3xl font-bold text-slate-800 tracking-tight">Quản lý người dùng</h2><p className="text-slate-500">Quản lý nhân sự và hồ sơ bệnh nhân.</p></div>
        <div className="flex bg-slate-100 p-1 rounded-xl">
            <button onClick={() => setActiveTab('staff')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'staff' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Stethoscope size={18}/> Nhân sự</button>
            <button onClick={() => setActiveTab('patient')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'patient' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Users size={18}/> Bệnh nhân</button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} /><input type="text" placeholder="Tìm theo tên, sđt..." className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}/></div>
        
        {/* CHỈ CÒN 2 LỰA CHỌN TRONG BỘ LỌC VAI TRÒ */}
        {activeTab === 'staff' && (
            <div className="flex gap-3 overflow-x-auto pb-1 md:pb-0">
                <div className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl bg-white min-w-[150px]"><Filter size={18} className="text-slate-400"/><select className="w-full outline-none bg-transparent text-slate-600 text-sm cursor-pointer" value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
                    <option value="all">Tất cả vai trò</option>
                    <option value="dentist">Bác sĩ</option>
                    <option value="staff">Nhân viên</option>
                </select></div>
                <div className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl bg-white min-w-[180px]"><Building size={18} className="text-slate-400"/><select className="w-full outline-none bg-transparent text-slate-600 text-sm cursor-pointer" value={filterClinic} onChange={(e) => setFilterClinic(e.target.value)}><option value="all">Tất cả cơ sở</option>{clinics.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            </div>
        )}
        
        <div className="flex gap-2">
            <button onClick={fetchData} className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500"><RefreshCw size={20} className={loading ? "animate-spin" : ""} /></button>
            <button onClick={handleOpenAdd} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 font-medium shadow-lg"><Plus size={20} /> Thêm mới</button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
              <tr>
                <th className="px-6 py-4">Họ tên</th>
                <th className="px-6 py-4">Liên hệ</th>
                <th className="px-6 py-4">Vai trò</th>
                {activeTab === 'staff' && <th className="px-6 py-4">Cơ sở</th>}
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4 text-right">Tác vụ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${activeTab === 'staff' ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'}`}>{user.name.charAt(0).toUpperCase()}</div>
                      <div>
                        <div className="font-semibold text-slate-800">{user.name}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1">{user.specialized && <span className="bg-orange-100 text-orange-700 px-1.5 rounded text-[10px] uppercase font-bold">{getSpecializedLabel(user.specialized)}</span>}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <div className="text-sm text-slate-700 flex items-center gap-1.5"><Phone size={14} className="text-slate-400"/> {user.phone || '---'}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[150px]" title={user.address}><MapPin size={14} className="inline mr-1 text-slate-400"/>{user.address || '...'}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4"><span className={`px-2.5 py-1 rounded-md text-xs font-medium border ${user.role === 'patient' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>{getRoleLabel(user.role)}</span></td>
                  {activeTab === 'staff' && <td className="px-6 py-4 text-sm text-slate-600 font-medium">{user.facilityName}</td>}
                  <td className="px-6 py-4">
                    <button onClick={() => toggleStatus(user)} className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all ${user.isActive ? 'bg-green-50 text-green-600 border-green-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200' : 'bg-red-50 text-red-600 border-red-200 hover:bg-green-50 hover:text-green-600 hover:border-green-200'}`}>{user.isActive ? <Unlock size={14}/> : <Lock size={14}/>}{user.isActive ? 'Hoạt động' : 'Đã khóa'}</button>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setViewingUser(user)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Xem chi tiết"><Eye size={18}/></button>
                      <button onClick={() => handleOpenEdit(user)} className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg"><Edit2 size={18}/></button>
                      <button onClick={() => handleDelete(user)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={18}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && filteredUsers.length === 0 && <div className="text-center py-12 text-slate-500">Không có dữ liệu.</div>}
      </div>

      {/* Modal Xem Chi Tiết */}
      {viewingUser && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2"><User size={20} className="text-blue-600"/> Hồ sơ {activeTab === 'staff' ? 'nhân sự' : 'bệnh nhân'}</h3>
                    <button onClick={() => setViewingUser(null)}><X size={20} className="text-slate-400 hover:text-slate-600"/></button>
                </div>
                <div className="p-6 overflow-y-auto">
                    <div className="flex items-start gap-5 mb-6">
                        <div className="w-20 h-20 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-3xl shrink-0">{viewingUser.name.charAt(0).toUpperCase()}</div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800">{viewingUser.name}</h2>
                            <p className="text-slate-500 font-medium">{getRoleLabel(viewingUser.role)} {viewingUser.specialized ? `• ${getSpecializedLabel(viewingUser.specialized)}` : ''}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                <span className={`px-2 py-0.5 rounded text-xs font-bold border ${viewingUser.isActive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>{viewingUser.isActive ? 'Đang hoạt động' : 'Đã khóa'}</span>
                                <span className="px-2 py-0.5 rounded text-xs font-bold border bg-slate-50 text-slate-600 border-slate-200">Giới tính: {viewingUser.sex === false ? 'Nữ' : 'Nam'}</span>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <h4 className="font-bold text-slate-700 border-b pb-1 mb-2">Thông tin liên hệ</h4>
                            <div className="flex items-center gap-3 text-sm text-slate-600"><Phone size={16} className="text-slate-400"/> {viewingUser.phone || 'Chưa cập nhật'}</div>
                            <div className="flex items-center gap-3 text-sm text-slate-600"><span className="w-4 h-4 flex items-center justify-center font-bold text-slate-400">@</span> {viewingUser.email || 'Chưa cập nhật'}</div>
                            <div className="flex items-start gap-3 text-sm text-slate-600"><MapPin size={16} className="text-slate-400 mt-0.5"/> {viewingUser.address || 'Chưa cập nhật'}</div>
                            {activeTab === 'staff' && <div className="flex items-center gap-3 text-sm text-slate-600"><Building size={16} className="text-slate-400"/> {viewingUser.facilityName}</div>}
                        </div>
                        {viewingUser.description && <div className="space-y-3"><h4 className="font-bold text-slate-700 border-b pb-1 mb-2">Giới thiệu</h4><p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">{viewingUser.description}</p></div>}
                    </div>
                    {viewingUser.certificate && viewingUser.certificate.length > 0 && (<div className="mt-6"><h4 className="font-bold text-slate-700 border-b pb-1 mb-3 flex items-center gap-2"><Award size={18} className="text-orange-500"/> Chứng chỉ & Bằng cấp</h4><ul className="space-y-2">{viewingUser.certificate.map((cert, index) => (<li key={index} className="flex items-start gap-2 text-sm text-slate-700 bg-orange-50/50 p-2 rounded-lg"><CheckCircle size={16} className="text-orange-500 mt-0.5 shrink-0"/><span>{cert}</span></li>))}</ul></div>)}
                </div>
                <div className="p-5 border-t border-slate-100 flex justify-end bg-slate-50"><button onClick={() => setViewingUser(null)} className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium rounded-xl">Đóng</button></div>
            </div>
        </div>
      )}

      {/* --- MODAL THÊM / SỬA --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800">{editingUser ? 'Cập nhật' : 'Thêm mới'} ({activeTab === 'staff' ? 'Nhân sự' : 'Bệnh nhân'})</h3>
              <button onClick={() => setIsModalOpen(false)}><X size={20} className="text-slate-400 hover:text-slate-600"/></button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">Họ và tên</label><input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" /></div>
                <div><label className="block text-sm font-medium mb-1">Email</label><input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" /></div>
                <div><label className="block text-sm font-medium mb-1">Số điện thoại</label><input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-3 py-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" /></div>
                
                {activeTab === 'staff' && (
                    <>
                        {/* CHỈ CÒN 2 VAI TRÒ ĐỂ CHỌN */}
                        <div>
                            <label className="block text-sm font-medium mb-1">Vai trò</label>
                            <select className="w-full px-3 py-2.5 border rounded-xl outline-none bg-white" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                                <option value="dentist">Bác sĩ</option>
                                <option value="staff">Nhân viên</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Chuyên môn</label>
                            <select className="w-full px-3 py-2.5 border rounded-xl outline-none bg-white" value={formData.specialized} onChange={e => setFormData({...formData, specialized: e.target.value})}>
                                <option value="">-- Chọn chuyên môn --</option>
                                <option value="general">Nha khoa tổng quát</option>
                                <option value="orthodontist">Chỉnh nha (Niềng răng)</option>
                                <option value="surgeon">Phẫu thuật hàm mặt</option>
                                <option value="pediatric">Nha khoa trẻ em</option>
                                <option value="prosthodontist">Phục hình</option>
                                <option value="implant">Cấy ghép Implant</option>
                                <option value="periodontist">Nha chu</option>
                                <option value="endodontist">Nội nha</option>
                            </select>
                        </div>
                        {!editingUser && (<div><label className="block text-sm font-medium mb-1">Cơ sở làm việc</label><select className="w-full px-3 py-2.5 border rounded-xl outline-none bg-white" value={formData.parentRef} onChange={e => setFormData({...formData, parentRef: e.target.value})}>{clinics.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>)}
                    </>
                )}

                <div>
                    <label className="block text-sm font-medium mb-1">Giới tính</label>
                    <select className="w-full px-3 py-2.5 border rounded-xl outline-none bg-white" value={formData.sex} onChange={e => setFormData({...formData, sex: e.target.value === 'true'})}>
                        <option value="true">Nam</option>
                        <option value="false">Nữ</option>
                    </select>
                </div>
                <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">Địa chỉ</label><input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full px-3 py-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" /></div>
                
                {activeTab === 'staff' && (
                    <>
                        <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">Mô tả / Giới thiệu</label><textarea className="w-full px-3 py-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 h-24" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}></textarea></div>
                        <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2"><Award size={16}/> Chứng chỉ & Bằng cấp</label>
                            <div className="flex gap-2 mb-3">
                                <input type="text" className="flex-1 px-3 py-2 border rounded-lg outline-none focus:border-blue-500 text-sm" placeholder="Nhập tên bằng cấp và bấm Thêm..." value={certInput} onChange={(e) => setCertInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddCert(e)}/>
                                <button onClick={handleAddCert} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 font-medium">Thêm</button>
                            </div>
                            <ul className="space-y-2 max-h-32 overflow-y-auto">
                                {formData.certificate.map((cert, index) => (<li key={index} className="flex justify-between items-center bg-white p-2 rounded border border-slate-200 text-sm group"><span className="flex items-center gap-2"><CheckCircle size={14} className="text-green-500"/> {cert}</span><button onClick={() => handleRemoveCert(index)} className="text-slate-400 hover:text-red-500"><X size={16}/></button></li>))}
                                {formData.certificate.length === 0 && <p className="text-xs text-slate-400 italic">Chưa có chứng chỉ nào.</p>}
                            </ul>
                        </div>
                    </>
                )}
              </div>
            </div>
            <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
              <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 hover:bg-slate-200 rounded-xl font-medium">Hủy bỏ</button>
              <button onClick={handleSave} className="px-5 py-2.5 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-medium shadow-lg">{editingUser ? 'Lưu thay đổi' : 'Thêm mới'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserPage;