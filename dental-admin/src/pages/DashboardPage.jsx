import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Calendar, AlertTriangle, Activity, Clock, Package, CheckCircle, X, User, Phone, Stethoscope } from 'lucide-react';

// IMPORT FIREBASE
import { db } from '../firebase';
import { collection, getDocs, collectionGroup, query } from 'firebase/firestore';

const DashboardPage = () => {
  const navigate = useNavigate();
  
  // State dữ liệu
  const [stats, setStats] = useState({
    appointmentsToday: 0,
    totalPatients: 0,
    lowStockCount: 0,
    activeDoctors: 0
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]); 
  const [loading, setLoading] = useState(true);

  // State Modal Chi tiết
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // --- 1. TẢI DỮ LIỆU THAM CHIẾU (Users, Staffs, Services) ---
        
        // A. Lấy Bệnh nhân -> Tạo Map { id: data }
        const usersSnapshot = await getDocs(collection(db, "users"));
        const userMap = {};
        usersSnapshot.docs.forEach(doc => { userMap[doc.id] = doc.data(); });
        const patientsCount = usersSnapshot.docs.filter(doc => doc.data().role === 'patient').length;

        // B. Lấy Nhân sự (Bác sĩ) -> Tạo Map { id: data }
        const staffsSnapshot = await getDocs(query(collectionGroup(db, 'staffs')));
        const staffMap = {};
        let activeDoctorsCount = 0;
        staffsSnapshot.docs.forEach(doc => { 
            const d = doc.data();
            staffMap[doc.id] = d;
            if ((d.type === 'dentist' || d.role === 'dentist') && d.isActive) activeDoctorsCount++;
        });

        // C. Lấy Dịch vụ -> Tạo Map { id: name }
        // (Nếu bạn chưa có bảng services thì code vẫn chạy bình thường)
        const serviceMap = {};
        try {
            const servicesSnapshot = await getDocs(collection(db, "services"));
            servicesSnapshot.docs.forEach(doc => { serviceMap[doc.id] = doc.data().name; });
        } catch (e) { console.log("Chưa có bảng services, dùng ID thay thế."); }

        // --- 2. TẢI SẢN PHẨM & TỒN KHO ---
        const productsSnapshot = await getDocs(query(collectionGroup(db, 'products')));
        const allProducts = productsSnapshot.docs.map(doc => ({ 
            id: doc.id, ...doc.data(), 
            amount: Number(doc.data().amount) || 0, 
            imageUrl: doc.data().imageUrl || doc.data().image || '' 
        }));
        const lowStock = allProducts.filter(p => p.amount <= 10);

        // --- 3. TẢI & XỬ LÝ LỊCH HẸN ---
        const apmSnapshot = await getDocs(collection(db, "appointments"));
        const today = new Date().toLocaleDateString('vi-VN');
        
        const appointments = apmSnapshot.docs.map(doc => {
            const d = doc.data();
            // --- ÁNH XẠ DỮ LIỆU TẠI ĐÂY ---
            const patientInfo = userMap[d.patientId] || {};
            const doctorInfo = staffMap[d.dentistId] || {};
            const serviceName = serviceMap[d.serviceId] || d.serviceId || 'Dịch vụ chung';

            return { 
                id: doc.id, ...d,
                // Thêm các trường hiển thị đẹp
                patientName: patientInfo.fullName || patientInfo.name || 'Khách vãng lai',
                patientPhone: patientInfo.phone || '',
                doctorName: doctorInfo.name || 'Chưa phân công',
                serviceName: serviceName
            };
        });

        const todayCount = appointments.filter(a => {
            if (!a.startAt) return false;
            const date = a.startAt.seconds ? new Date(a.startAt.seconds * 1000) : new Date(a.startAt);
            return date.toLocaleDateString('vi-VN') === today;
        }).length;

        // Sắp xếp mới nhất
        const recent = appointments
            .sort((a, b) => {
                const tA = a.createdAt?.seconds || 0;
                const tB = b.createdAt?.seconds || 0;
                return tB - tA; 
            })
            .slice(0, 5);

        // CẬP NHẬT STATE
        setStats({
            appointmentsToday: todayCount,
            totalPatients: patientsCount,
            lowStockCount: lowStock.length,
            activeDoctors: activeDoctorsCount
        });
        setLowStockProducts(lowStock.slice(0, 5));
        setRecentAppointments(recent);

      } catch (error) {
        console.error("Lỗi Dashboard:", error);
      }
      setLoading(false);
    };

    fetchData();
  }, []);

  // --- HELPER FUNCTIONS ---
  const formatMoney = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  
  const formatTime = (timestamp) => {
      if (!timestamp) return '--:--';
      const date = timestamp.seconds ? new Date(timestamp.seconds * 1000) : new Date(timestamp);
      return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp) => {
      if (!timestamp) return '';
      const date = timestamp.seconds ? new Date(timestamp.seconds * 1000) : new Date(timestamp);
      return date.toLocaleDateString('vi-VN');
  };

  const getStatusColor = (status) => {
      switch(status) {
          case 'completed': return 'bg-green-100 text-green-700 border-green-200';
          case 'cancelled': return 'bg-red-100 text-red-700 border-red-200';
          case 'confirmed': return 'bg-blue-100 text-blue-700 border-blue-200';
          default: return 'bg-orange-100 text-orange-700 border-orange-200'; 
      }
  };

  const getStatusLabel = (status) => {
      const labels = { completed: 'Hoàn thành', cancelled: 'Đã hủy', confirmed: 'Đã xác nhận', pending: 'Chờ duyệt' };
      return labels[status] || 'Mới';
  };

  const handleCardClick = (type) => {
      switch(type) {
          case 'DOCTOR': navigate('/users', { state: { filterRole: 'dentist', tab: 'staff' } }); break;
          case 'PATIENT': navigate('/users', { state: { filterRole: 'patient', tab: 'patient' } }); break;
          case 'STOCK': navigate('/products', { state: { filterStock: 'low' } }); break;
          default: break;
      }
  };

  const StatCard = ({ title, value, icon: Icon, color, subtext, type }) => (
    <div onClick={() => handleCardClick(type)} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex items-start justify-between group cursor-pointer">
      <div>
        <p className="text-slate-500 text-sm font-medium mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-slate-800">{loading ? '...' : value}</h3>
        <p className="text-xs mt-2 font-medium text-slate-400">{subtext}</p>
      </div>
      <div className={`p-4 rounded-xl ${color} text-white group-hover:scale-110 transition-transform`}><Icon size={24} /></div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Tổng quan</h2>
        <p className="text-slate-500">Tình hình hoạt động phòng khám hôm nay.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Lịch hẹn hôm nay" value={stats.appointmentsToday} icon={Calendar} color="bg-blue-500" subtext="Lịch trình trong ngày" type="APPOINTMENT" />
        <StatCard title="Tổng bệnh nhân" value={stats.totalPatients} icon={Users} color="bg-emerald-500" subtext="Đã đăng ký" type="PATIENT" />
        <StatCard title="Cảnh báo kho" value={stats.lowStockCount} icon={AlertTriangle} color="bg-orange-500" subtext={stats.lowStockCount > 0 ? "Cần nhập hàng" : "Ổn định"} type="STOCK" />
        <StatCard title="Bác sĩ trực" value={stats.activeDoctors} icon={Activity} color="bg-purple-500" subtext="Đang hoạt động" type="DOCTOR" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* --- DANH SÁCH LỊCH HẸN (GIAO DIỆN MỚI) --- */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2"><Clock size={20} className="text-blue-500"/> Lịch hẹn mới đặt</h3>
            </div>
            <div className="divide-y divide-slate-50">
                {recentAppointments.length === 0 ? (
                    <p className="p-6 text-slate-500 text-center">Chưa có lịch hẹn nào.</p>
                ) : (
                    recentAppointments.map((apm) => (
                        <div key={apm.id} onClick={() => setSelectedAppointment(apm)} className="p-4 hover:bg-slate-50 cursor-pointer transition flex items-center justify-between group">
                            <div className="flex items-center gap-4">
                                {/* Avatar Tên */}
                                <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg border border-blue-100 shrink-0">
                                    {apm.patientName.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    {/* Tên Bệnh nhân & SĐT */}
                                    <div className="flex items-center gap-2">
                                        <p className="font-bold text-slate-800 text-sm">{apm.patientName}</p>
                                        {apm.patientPhone && <span className="text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">{apm.patientPhone}</span>}
                                    </div>
                                    
                                    {/* Dịch vụ & Thời gian */}
                                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                                        <span className="font-medium text-blue-600">{apm.serviceName}</span>
                                        <span>• {formatTime(apm.startAt)} - {formatDate(apm.startAt)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="text-right">
                                {/* Trạng thái */}
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border ${getStatusColor(apm.status)}`}>
                                    {getStatusLabel(apm.status)}
                                </span>
                                {/* Bác sĩ phụ trách */}
                                <div className="text-xs text-slate-400 mt-1.5 flex items-center justify-end gap-1">
                                    <Stethoscope size={12}/> {apm.doctorName}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>

        {/* CỘT PHẢI: CẢNH BÁO KHO */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-fit">
            <div className="p-6 border-b border-slate-100">
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2"><Package size={20} className="text-orange-500"/> Cần nhập hàng</h3>
            </div>
            <div className="p-2">
                {lowStockProducts.length === 0 ? (
                    <div className="p-8 text-center">
                        <CheckCircle size={40} className="mx-auto text-emerald-300 mb-2"/>
                        <p className="text-slate-500 text-sm">Kho hàng đang ổn định.</p>
                    </div>
                ) : (
                    lowStockProducts.map((product) => (
                        <div key={product.id} onClick={() => setSelectedProduct(product)} className="flex items-center justify-between p-3 rounded-xl hover:bg-orange-50/50 cursor-pointer transition mb-1">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0 border border-slate-200">
                                    {product.imageUrl ? <img src={product.imageUrl} className="w-full h-full object-cover"/> : <Package size={20} className="m-auto mt-2 text-slate-400"/>}
                                </div>
                                <div className="overflow-hidden">
                                    <p className="font-medium text-slate-800 text-sm truncate w-32">{product.name}</p>
                                    <p className="text-xs text-slate-500 font-mono">{product.unit}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-lg font-bold text-orange-600">{product.amount}</p>
                                <p className="text-[10px] text-slate-400 uppercase">Còn lại</p>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
      </div>

      {/* --- MODAL CHI TIẾT LỊCH HẸN (NÂNG CẤP) --- */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 relative">
                <button onClick={() => setSelectedAppointment(null)} className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-full text-slate-400"><X size={20}/></button>
                <h3 className="text-xl font-bold text-slate-800 mb-6">Chi tiết lịch hẹn</h3>

                <div className="space-y-5">
                    {/* Thời gian */}
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-blue-600 shadow-sm"><Clock size={24}/></div>
                        <div>
                            <p className="text-xs text-blue-600 uppercase font-bold mb-0.5">Thời gian khám</p>
                            <p className="text-lg font-bold text-slate-800">{formatTime(selectedAppointment.startAt)} - {formatDate(selectedAppointment.startAt)}</p>
                        </div>
                    </div>

                    {/* Thông tin Bệnh nhân */}
                    <div className="flex items-center gap-4 p-3 border border-slate-100 rounded-xl">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"><User size={20}/></div>
                        <div>
                            <p className="text-xs text-slate-400">Bệnh nhân</p>
                            <p className="font-bold text-slate-800">{selectedAppointment.patientName}</p>
                            {selectedAppointment.patientPhone && <p className="text-xs text-slate-500">{selectedAppointment.patientPhone}</p>}
                        </div>
                    </div>

                    {/* Thông tin Bác sĩ & Dịch vụ */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 border border-slate-100 rounded-xl">
                            <p className="text-xs text-slate-400 mb-1">Bác sĩ phụ trách</p>
                            <div className="flex items-center gap-2">
                                <Stethoscope size={14} className="text-slate-400"/>
                                <p className="font-medium text-sm text-slate-700">{selectedAppointment.doctorName}</p>
                            </div>
                        </div>
                        <div className="p-3 border border-slate-100 rounded-xl">
                            <p className="text-xs text-slate-400 mb-1">Dịch vụ</p>
                            <p className="font-medium text-sm text-blue-600">{selectedAppointment.serviceName}</p>
                        </div>
                    </div>

                    {/* Ghi chú */}
                    {selectedAppointment.notes && (
                        <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100 text-sm text-yellow-800">
                            <span className="font-bold block mb-1 flex items-center gap-2"><AlertTriangle size={14}/> Ghi chú:</span>
                            {selectedAppointment.notes}
                        </div>
                    )}
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
                    <button onClick={() => setSelectedAppointment(null)} className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl">Đóng</button>
                </div>
            </div>
        </div>
      )}

      {/* Modal Sản phẩm (Giữ nguyên) */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 relative">
                <button onClick={() => setSelectedProduct(null)} className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-full text-slate-400"><X size={20}/></button>
                <h3 className="text-xl font-bold text-slate-800 mb-4">Thông tin sản phẩm</h3>
                <div className="flex flex-col items-center mb-4">
                    <div className="w-32 h-32 bg-white rounded-xl border border-slate-200 overflow-hidden mb-3">
                         {selectedProduct.imageUrl ? <img src={selectedProduct.imageUrl} className="w-full h-full object-cover"/> : <Package size={48} className="text-slate-300 m-auto mt-8"/>}
                    </div>
                    <h4 className="font-bold text-lg text-center">{selectedProduct.name}</h4>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-orange-50 p-4 rounded-xl text-center border border-orange-100">
                        <p className="text-xs text-orange-600 font-bold uppercase">Tồn kho</p>
                        <p className="text-3xl font-bold text-orange-700">{selectedProduct.amount}</p>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-xl text-center border border-blue-100">
                        <p className="text-xs text-blue-600 font-bold uppercase">Giá bán</p>
                        <p className="text-lg font-bold text-blue-700">{formatMoney(selectedProduct.price)}</p>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;